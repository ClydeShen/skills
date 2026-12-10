import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildQuestions, buildVariant, TODAY, VARIANTS } from './derive-cases.mjs';

// Evidence about derivation: can an agent answer closure questions from an INTENT model, and does the skill help?
// Expected answers come from derive-oracle.mjs; grading is an exact set match per question.

const packageRoot = new URL('../candidate/intent-modeling/', import.meta.url);
const checkScript = fileURLToPath(new URL('scripts/intent-check.mjs', packageRoot));

const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value);
const hasAnswers = (value) => isRecord(value) && Array.isArray(value.answers);

// Accept a raw JSON object, one inside a code fence, or one embedded in prose.
export function extractAnswers(output) {
  if (hasAnswers(output)) return output.answers;
  if (typeof output !== 'string') throw new Error('Expected a JSON string or object.');
  let text = output.trim();
  const fenced = text.match(/```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```/i);
  if (fenced) text = fenced[1].trim();
  const end = text.lastIndexOf('}');
  for (let start = text.indexOf('{'); start !== -1 && start < end; start = text.indexOf('{', start + 1)) {
    try {
      const parsed = JSON.parse(text.slice(start, end + 1));
      if (hasAnswers(parsed)) return parsed.answers;
    } catch {
      // Try the next opening brace.
    }
  }
  throw new Error('Expected a JSON object with an answers array.');
}

const idSet = (answer) =>
  new Set((Array.isArray(answer?.ids) ? answer.ids : []).filter((id) => typeof id === 'string'));

function gradeQuestion(question, answer) {
  const given = idSet(answer);
  const expected = new Set(question.ids);
  const unknown = answer?.unknown === true;
  const tp = [...given].filter((id) => expected.has(id)).length;
  const exact =
    isRecord(answer) &&
    unknown === question.unknown &&
    (unknown || (given.size === expected.size && tp === expected.size));
  return {
    exact,
    tp: unknown ? 0 : tp,
    fp: unknown ? 0 : given.size - tp,
    fn: unknown ? expected.size : expected.size - tp,
  };
}

const emptyMetrics = (questions) => ({
  total: questions.length,
  correct: 0,
  tp: 0,
  fp: 0,
  fn: questions.reduce((sum, question) => sum + question.ids.length, 0),
  families: Object.fromEntries(
    [...new Set(questions.map((question) => question.family))].map((family) => [
      family,
      { total: questions.filter((question) => question.family === family).length, correct: 0 },
    ]),
  ),
});

export function gradeDerive(output, questions) {
  let answers;
  try {
    answers = extractAnswers(output);
  } catch (error) {
    return { pass: false, score: 0, reason: error.message, metrics: emptyMetrics(questions) };
  }
  const byQuestion = new Map(answers.filter(isRecord).map((answer) => [answer.question, answer]));
  const metrics = { ...emptyMetrics(questions), fn: 0 };
  const wrong = [];
  for (const question of questions) {
    const result = gradeQuestion(question, byQuestion.get(question.id));
    metrics.tp += result.tp;
    metrics.fp += result.fp;
    metrics.fn += result.fn;
    if (result.exact) {
      metrics.correct += 1;
      metrics.families[question.family].correct += 1;
    } else wrong.push(question.id);
  }
  return {
    pass: wrong.length === 0,
    score: metrics.correct / questions.length,
    reason: wrong.length ? `wrong or missing: ${wrong.join(', ')}.` : 'Every answer matches the oracle.',
    metrics,
  };
}

const rate = (numerator, denominator) => (denominator === 0 ? null : numerator / denominator);
const percent = (value) => (value === null ? 'n/a' : `${(value * 100).toFixed(0)}%`);

export function aggregate(rows) {
  const sum = (pick) => rows.reduce((total, row) => total + pick(row), 0);
  const families = {};
  for (const row of rows)
    for (const [family, counts] of Object.entries(row.families)) {
      families[family] ??= { total: 0, correct: 0 };
      families[family].total += counts.total;
      families[family].correct += counts.correct;
    }
  return {
    questions: sum((row) => row.total),
    exact: rate(
      sum((row) => row.correct),
      sum((row) => row.total),
    ),
    precision: rate(
      sum((row) => row.tp),
      sum((row) => row.tp + row.fp),
    ),
    recall: rate(
      sum((row) => row.tp),
      sum((row) => row.tp + row.fn),
    ),
    families,
  };
}

export function formatAggregate(label, stats) {
  const byFamily = Object.entries(stats.families)
    .map(([family, counts]) => `${family} ${counts.correct}/${counts.total}`)
    .join(', ');
  return [
    `${label}: ${stats.questions} questions`,
    `exact ${percent(stats.exact)}`,
    `precision ${percent(stats.precision)}`,
    `recall ${percent(stats.recall)}`,
    byFamily,
  ].join('; ');
}

export function summarizeResults(results, variants) {
  const byId = new Map(variants.map((variant) => [variant.id, variant]));
  return [...Map.groupBy(results, (result) => result.prompt_label ?? 'default')]
    .map(([label, runs]) => {
      const rows = runs
        .filter((run) => byId.has(run.case_id))
        .map((run) => gradeDerive(run.output, byId.get(run.case_id).questions).metrics);
      return formatAggregate(label, aggregate(rows));
    })
    .join('\n');
}

const CONTRACT = [
  'For this evaluation only, answer every question from the project INTENT.json. Return one JSON object, no surrounding prose:',
  '{ "answers": [ { "question": "<question id>", "ids": ["<entry id>", ...], "unknown": false } ] }',
  'ids: the IDs of the entries that answer the question, exactly the complete set and nothing else; an empty list when none applies.',
  'unknown: true only when the question names an entry the model does not contain; then ids is an empty list.',
  'Do not claim to use tools or change files. No tools are available.',
].join('\n');

async function readSkillText() {
  const skill = (await readFile(new URL('SKILL.md', packageRoot), 'utf8')).replace(
    /^---\r?\n[\s\S]*?\r?\n---\r?\n/,
    '',
  );
  const names = (await readdir(new URL('references/', packageRoot))).filter((name) => name.endsWith('.md')).sort();
  const parts = [skill];
  for (const name of names)
    parts.push(`## references/${name}\n\n${await readFile(new URL(`references/${name}`, packageRoot), 'utf8')}`);
  return parts.join('\n\n');
}

// The prompt already holds the whole INTENT, so only the retrieved paths are added; without paths, the output is kept.
function compact(text) {
  try {
    const result = JSON.parse(text);
    return JSON.stringify(result.paths ?? result);
  } catch {
    return text.trim();
  }
}

function runQuery(file, seeds) {
  const run = spawnSync(process.execPath, [checkScript, 'query', file, ...seeds], { encoding: 'utf8' });
  return run.status === 0 ? compact(run.stdout) : `query failed: ${run.stderr.trim()}`;
}

function queryNotes(file, questions) {
  const cache = new Map();
  return questions
    .map((question) => {
      const key = question.seeds.join('\u0000');
      if (!cache.has(key)) cache.set(key, runQuery(file, question.seeds));
      return `Query paths for ${question.id} (seed: ${question.seeds.join(', ')}):\n${cache.get(key)}`;
    })
    .join('\n\n');
}

function prepareVariants(directory) {
  return VARIANTS.map((variant) => {
    const doc = buildVariant(variant);
    const file = join(directory, `${variant.id}.json`);
    writeFileSync(file, JSON.stringify(doc, null, 2));
    return { id: variant.id, doc, file, questions: buildQuestions(doc) };
  });
}

const questionList = (questions) => questions.map((question) => `- ${question.id}: ${question.text}`).join('\n');

export async function createSuite({ mode = 'fixture' } = {}) {
  const variants = prepareVariants(mkdtempSync(join(tmpdir(), 'derive-suite-')));
  const skillText = await readSkillText();
  // Ablation: the package text without the format's relation meanings.
  const withoutVocab = skillText.replace(/## Relation meanings\r?\n[\s\S]*?(?=\r?\n## )/, '');
  const notes = new Map(variants.map((variant) => [variant.id, queryNotes(variant.file, variant.questions)]));

  const fixtures = new Map(
    variants.map((variant) => [
      variant.id,
      {
        answers: variant.questions.map((question) => ({
          question: question.id,
          ids: question.ids,
          unknown: question.unknown,
        })),
      },
    ]),
  );

  const tests = variants.map((variant) => ({
    description: variant.id,
    vars: {
      case_id: variant.id,
      today: TODAY,
      intent_json: JSON.stringify(variant.doc, null, 2),
      questions: questionList(variant.questions),
    },
    assert: [{ type: 'javascript', value: (output) => gradeDerive(output, variant.questions) }],
  }));

  const prompt = (label, { skill, vocab }) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        {
          role: 'system',
          content: [skill ? (vocab ? skillText : withoutVocab) : '', CONTRACT].filter(Boolean).join('\n\n'),
        },
        {
          role: 'user',
          content: [
            `Project INTENT.json (today is ${vars.today}):\n${vars.intent_json}`,
            skill ? notes.get(vars.case_id) : '',
            `Questions:\n${vars.questions}`,
          ]
            .filter(Boolean)
            .join('\n\n'),
        },
      ]),
  });

  return {
    description: 'Intent Modeling derivation evidence: closure questions over seeded variants of one INTENT model.',
    prompts: [
      prompt('no-skill', { skill: false, vocab: false }),
      prompt('skill-no-vocab', { skill: true, vocab: false }),
      prompt('skill', { skill: true, vocab: true }),
    ],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests,
    summary: (results) => summarizeResults(results, variants),
  };
}
