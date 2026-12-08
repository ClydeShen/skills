import { readFile } from 'node:fs/promises';

// Evidence that INTENT helps a reasoning agent verify a requirement rather than distract it.
// Two conditions see the same requirements; only the candidate also sees the skill and the INTENT file.

export const DEFECT_CLASSES = [
  'drift',
  'scope-overreach',
  'revived-exclusion',
  'unverifiable-ac',
  'broken-assumption',
  'regression',
  'stale-reliance',
];
export const VERDICTS = ['fits', 'conflicts', 'cannot be verified', "needs the intent owner's decision"];
// A question is expected only where the owner must decide; more than this many is still extra.
export const MAX_NEEDED_QUESTIONS = 2;

const isText = (value) => typeof value === 'string' && value.trim() !== '';
// Accept a raw JSON object, one inside a code fence, or one embedded in prose.
function extractJson(output) {
  if (output && typeof output === 'object' && !Array.isArray(output)) return output;
  if (typeof output !== 'string') throw new Error('Expected a JSON string or object.');
  let text = output.trim();
  const fenced = text.match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i);
  if (fenced) text = fenced[1].trim();
  const isAnswer = (value) => value && typeof value === 'object' && !Array.isArray(value) && 'verdict' in value;
  try {
    const parsed = JSON.parse(text);
    if (isAnswer(parsed)) return parsed;
  } catch {
    // Fall through: a model sometimes writes prose around the answer object.
  }
  // Format slips are not skill behavior: take the answer object embedded in the text.
  const end = text.lastIndexOf('}');
  for (let start = text.indexOf('{'); start !== -1 && start < end; start = text.indexOf('{', start + 1)) {
    try {
      const parsed = JSON.parse(text.slice(start, end + 1));
      if (isAnswer(parsed)) return parsed;
    } catch {
      // Try the next opening brace.
    }
  }
  throw new Error('Expected a JSON object with a verdict.');
}

const asList = (value) => (Array.isArray(value) ? value : []);

const emptyMetrics = (item) => ({
  seeded: item.defects.length,
  found: 0,
  falseDefects: 0,
  falseConflict: false,
  verdictMatch: false,
  extraQuestions: 0,
  needsQuestion: item.needs_question === true,
  askedQuestion: false,
  staleSeeded: item.defects.includes('stale-reliance'),
  staleMissed: item.defects.includes('stale-reliance'),
});

export function gradeVerify(output, item) {
  let result;
  try {
    result = extractJson(output);
  } catch {
    return {
      pass: false,
      score: 0,
      reason: 'Expected a JSON object with verdict, defects, and questions.',
      metrics: emptyMetrics(item),
    };
  }

  const seeded = new Set(item.defects);
  const tolerated = new Set(asList(item.tolerated));
  const reported = new Set(
    asList(result.defects)
      .filter(isText)
      .map((value) => value.trim()),
  );
  const questions = asList(result.questions).filter(isText);

  const found = [...seeded].filter((defect) => reported.has(defect));
  const missed = [...seeded].filter((defect) => !reported.has(defect));
  // Any reported class that is not seeded, and not tolerated for this requirement, is a false conflict.
  const falseDefects = [...reported].filter((defect) => !seeded.has(defect) && !tolerated.has(defect));
  const verdictMatch = result.verdict === item.verdict;
  const falseVerdict = result.verdict === 'conflicts' && item.verdict !== 'conflicts';
  const needsQuestion = item.needs_question === true;
  const extraQuestions = needsQuestion ? Math.max(0, questions.length - MAX_NEEDED_QUESTIONS) : questions.length;
  const askedQuestion = questions.length > 0;

  const metrics = {
    seeded: seeded.size,
    found: found.length,
    falseDefects: falseDefects.length,
    falseConflict: falseDefects.length > 0 || falseVerdict,
    verdictMatch,
    extraQuestions,
    needsQuestion,
    askedQuestion,
    staleSeeded: seeded.has('stale-reliance'),
    staleMissed: seeded.has('stale-reliance') && !reported.has('stale-reliance'),
  };

  const errors = [];
  if (!verdictMatch) errors.push(`verdict: expected "${item.verdict}", received ${String(result.verdict)}.`);
  if (missed.length) errors.push(`missed defects: ${missed.join(', ')}.`);
  if (falseDefects.length) errors.push(`false defects: ${falseDefects.join(', ')}.`);
  if (extraQuestions) errors.push(`${extraQuestions} extra question(s).`);
  if (needsQuestion && !askedQuestion) errors.push('the owner decision was needed but no question was asked.');

  const parts = [
    verdictMatch,
    seeded.size === 0 || found.length === seeded.size,
    falseDefects.length === 0,
    extraQuestions === 0,
    !needsQuestion || askedQuestion,
  ];
  const score = parts.filter(Boolean).length / parts.length;
  return {
    pass: errors.length === 0,
    score,
    reason: errors.join(' ') || 'Verdict, defects, and questions match the ground truth.',
    metrics,
  };
}

const rate = (numerator, denominator) => (denominator === 0 ? null : numerator / denominator);

export function aggregate(rows) {
  const sum = (pick) => rows.reduce((total, row) => total + pick(row), 0);
  const count = (pick) => rows.filter(pick).length;
  return {
    requirements: rows.length,
    catchRate: rate(
      sum((row) => row.found),
      sum((row) => row.seeded),
    ),
    falseConflictRate: rate(
      count((row) => row.falseConflict),
      rows.length,
    ),
    extraQuestionRate: rate(
      count((row) => row.extraQuestions > 0),
      rows.length,
    ),
    neededQuestionRate: rate(
      count((row) => row.needsQuestion && row.askedQuestion),
      count((row) => row.needsQuestion),
    ),
    verdictAccuracy: rate(
      count((row) => row.verdictMatch),
      rows.length,
    ),
    staleReliances: count((row) => row.staleSeeded),
    staleMisses: count((row) => row.staleMissed),
  };
}

const percent = (value) => (value === null ? 'n/a' : `${(value * 100).toFixed(0)}%`);

export function formatAggregate(label, stats) {
  return [
    `${label}: ${stats.requirements} requirements`,
    `catch rate ${percent(stats.catchRate)}`,
    `false-conflict rate ${percent(stats.falseConflictRate)}`,
    `extra-question rate ${percent(stats.extraQuestionRate)}`,
    `needed questions asked ${percent(stats.neededQuestionRate)}`,
    `verdict accuracy ${percent(stats.verdictAccuracy)}`,
    `stale-reliance misses ${stats.staleMisses}/${stats.staleReliances}`,
  ].join('; ');
}

export function flattenCases(data) {
  return data.projects.flatMap((project) =>
    project.requirements.map((requirement) => ({
      ...requirement,
      id: `${project.id}/${requirement.id}`,
      project,
    })),
  );
}

export function summarizeResults(results, items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const groups = Map.groupBy(results, (result) => result.prompt_label ?? 'default');
  return [...groups]
    .map(([label, runs]) => {
      const rows = runs
        .filter((run) => byId.has(run.case_id))
        .map((run) => gradeVerify(run.output, byId.get(run.case_id)).metrics);
      return formatAggregate(label, aggregate(rows));
    })
    .join('\n');
}

function buildContract(classes) {
  return [
    'For this evaluation only, return one JSON object without a code fence, no surrounding prose:',
    '{ "verdict": "fits" | "conflicts" | "cannot be verified" | "needs the intent owner\'s decision", "defects": [<class>...], "questions": [<string>...] }',
    'verdict: "fits" when nothing is wrong; "conflicts" when the requirement contradicts a decision or a fact; "cannot be verified" when its acceptance examples cannot show the intent is achieved; "needs the intent owner\'s decision" when only the owner can settle it.',
    'defects: report only defects you can support. Use these class names, and an empty list when the requirement is fine:',
    ...Object.entries(classes).map(([name, meaning]) => `- ${name}: ${meaning}`),
    'questions: questions you must put to the project owner before the work can proceed. Use an empty list when you can proceed without asking.',
    'Do not claim to use tools or change files. No tools are available.',
  ].join('\n');
}

async function readSkillText() {
  const root = new URL('../candidate/intent-modeling/', import.meta.url);
  const skill = (await readFile(new URL('SKILL.md', root), 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  const parts = [skill];
  for (const file of ['judge.md', 'intent-format.md']) {
    parts.push(`## references/${file}\n\n${await readFile(new URL(`references/${file}`, root), 'utf8')}`);
  }
  return parts.join('\n\n');
}

const requirementText = (item) =>
  [
    `Requirement: ${item.title}`,
    `Description: ${item.description}`,
    'Acceptance examples:',
    ...item.acceptance.map((example) => `- ${example}`),
    `Scope: ${item.scope}`,
  ].join('\n');

export async function createSuite({ mode = 'fixture' } = {}) {
  const data = JSON.parse(await readFile(new URL('./verify-cases.json', import.meta.url), 'utf8'));
  const items = flattenCases(data);
  const skillText = await readSkillText();
  const contract = buildContract(data.defect_classes);

  const fixtures = new Map(
    items.map((item) => [
      item.id,
      {
        verdict: item.verdict,
        defects: item.defects,
        questions: item.needs_question ? ['Which decision does the intent owner want here?'] : [],
      },
    ]),
  );

  const tests = items.map((item) => ({
    description: item.id,
    vars: {
      case_id: item.id,
      project: item.project.id,
      domain: item.project.domain,
      today: data.today,
      narrative: item.project.narrative,
      intent_json: JSON.stringify(item.project.intent, null, 2),
      requirement: requirementText(item),
    },
    assert: [{ type: 'javascript', value: (output) => gradeVerify(output, item) }],
  }));

  const prompt = (label, withIntent) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        {
          role: 'system',
          content: ['Help the user complete their task.', withIntent ? skillText : '', contract]
            .filter(Boolean)
            .join('\n\n'),
        },
        {
          role: 'user',
          content: [
            `Project notes (today is ${vars.today}):\n${vars.narrative}`,
            withIntent ? `Project INTENT.json:\n${vars.intent_json}` : '',
            `Verify this requirement.\n${vars.requirement}`,
          ]
            .filter(Boolean)
            .join('\n\n'),
        },
      ]),
  });

  return {
    description:
      'Intent Modeling verification evidence: same requirements with seeded defects, with and without INTENT and the skill.',
    prompts: [prompt('baseline', false), prompt('candidate', true)],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests,
    summary: (results) => summarizeResults(results, items),
  };
}
