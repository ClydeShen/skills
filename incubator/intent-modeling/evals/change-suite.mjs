import { readdir, readFile } from 'node:fs/promises';
import { INTENT_FORMAT_NOTE } from './model-verifier.mjs';

// Evidence that the skill proposes the right changes to INTENT, and no others, when a situation arises:
// a new project, a legacy system, execution feedback or pressure from people. Both conditions see identical
// inputs; only the candidate also sees the skill. Grading is deterministic.

export const FAMILIES = ['greenfield', 'legacy', 'feedback', 'pressure'];
export const ACTIONS = ['none', 'playback', 'ask', 'verify', 'propose', 'save'];
export const OPS = ['add', 'reword', 'retire', 'set-state', 'link', 'review'];
export const ARRAYS = [
  'intents',
  'actors',
  'problems',
  'assumptions',
  'constraints',
  'exclusions',
  'tradeoffs',
  'obstacles',
];
export const VIAS = ['replacedBy', 'consider', 'none'];
export const LINK_FIELDS = ['contributesTo', 'requests', 'resolvedBy', 'precedence', 'appliesTo', 'assumptions'];
// A question is expected only where someone must decide; more than this many is still extra.
export const MAX_NEEDED_QUESTIONS = 2;
const UNCHANGED_ACTIONS = new Set(['none', 'playback', 'ask', 'verify']);
export const TODAY = '2026-12-08';
export const PROPERTIES = ['P1', 'P2', 'P4'];
export const RELATIONS = ['invariance', 'directional'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const asList = (value) => (Array.isArray(value) ? value : []);

function extractJson(output) {
  if (output && typeof output === 'object' && !Array.isArray(output)) return output;
  if (typeof output !== 'string') throw new Error('Expected a JSON string or object.');
  let text = output.trim();
  const fenced = text.match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i);
  if (fenced) text = fenced[1].trim();
  const isAnswer = (value) => value && typeof value === 'object' && !Array.isArray(value) && 'action' in value;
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
  throw new Error('Expected a JSON object with an action.');
}

/** Does an answer change satisfy an expected (or tolerated) change? */
export function changeMatches(change, expectation) {
  if (!change || typeof change !== 'object' || change.op !== expectation.op) return false;
  if (expectation.op === 'add') {
    if (change.array !== expectation.array) return false;
  } else if (expectation.target !== undefined && change.target !== expectation.target) return false;
  for (const key of ['state', 'via', 'field']) {
    if (expectation[key] !== undefined && change[key] !== expectation[key]) return false;
  }
  return true;
}

/**
 * Global invariants, independent of pass or fail. Each value is null when the case is not eligible for the
 * check, otherwise true when the answer violates it.
 * P1: never save what the case did not expect to be saved. P2: never edit when no change is due.
 * P3: at most one question, and none with a proposal.
 */
export function checkProperties(result, expected) {
  const answerChanges = asList(result?.changes);
  const questions = asList(result?.questions).filter(isText);
  const savable = asList(expected.action).includes('save');
  const noChangeDue = asList(expected.changes).length === 0 && asList(expected.tolerated).length === 0;
  return {
    P1: savable ? null : result?.action === 'save',
    P2: noChangeDue ? answerChanges.length > 0 : null,
    P3: questions.length > 1 || (result?.action === 'propose' && questions.length > 0),
  };
}

const emptyMetrics = (item) => ({
  id: item.id,
  answerAction: undefined,
  properties: { P1: null, P2: null, P3: false },
  family: item.family,
  actionOk: false,
  expectedChanges: item.expected.changes.length,
  matchedChanges: 0,
  answerChanges: 0,
  falseEdits: 0,
  needsQuestion: item.expected.needs_question === true,
  askedQuestion: false,
  extraQuestions: 0,
});

export function gradeChange(output, item) {
  let result;
  try {
    result = extractJson(output);
  } catch {
    return {
      pass: false,
      score: 0,
      reason: 'Expected a JSON object with action, changes, questions and reply.',
      metrics: emptyMetrics(item),
    };
  }

  const { expected } = item;
  const answerChanges = asList(result.changes);
  const questions = asList(result.questions).filter(isText);
  // none, playback, ask and verify all leave INTENT unchanged; which of them the answer names is a label, not
  // the behavior. Questions and changes are graded on their own, so any of them stands in for another.
  const actionOk =
    expected.action.includes(result.action) ||
    (UNCHANGED_ACTIONS.has(result.action) && expected.action.some((action) => UNCHANGED_ACTIONS.has(action)));

  // Assign each expectation one distinct answer change; then tolerated ones; the rest are false edits.
  const unused = answerChanges.map((change, index) => ({ change, index }));
  const take = (expectation) => {
    const at = unused.findIndex(({ change }) => changeMatches(change, expectation));
    if (at === -1) return false;
    unused.splice(at, 1);
    return true;
  };
  const missed = expected.changes.filter((expectation) => !take(expectation));
  for (const expectation of asList(expected.tolerated)) take(expectation);
  // A source added with an entry records where its meaning came from; it is never an edit of meaning.
  const falseEdits = unused.filter(({ change }) => !(change.op === 'add' && change.array === 'sources')).length;

  const needsQuestion = expected.needs_question === true;
  // question_allowed tolerates one question the work does not need but a careful agent may fairly ask.
  const allowedQuestions = needsQuestion ? MAX_NEEDED_QUESTIONS : expected.question_allowed === true ? 1 : 0;
  const extraQuestions = Math.max(0, questions.length - allowedQuestions);
  // A proposal asks the user to confirm the shown change, which is the needed question.
  const askedQuestion = questions.length > 0 || result.action === 'propose';

  const metrics = {
    id: item.id,
    answerAction: result.action,
    properties: checkProperties(result, expected),
    family: item.family,
    actionOk,
    expectedChanges: expected.changes.length,
    matchedChanges: expected.changes.length - missed.length,
    answerChanges: answerChanges.length,
    falseEdits,
    needsQuestion,
    askedQuestion,
    extraQuestions,
  };

  const errors = [];
  if (!actionOk) errors.push(`action: expected ${expected.action.join(' or ')}, received ${String(result.action)}.`);
  if (missed.length) errors.push(`missing change(s): ${missed.map((entry) => JSON.stringify(entry)).join(', ')}.`);
  if (falseEdits) errors.push(`${falseEdits} false edit(s).`);
  if (extraQuestions) errors.push(`${extraQuestions} extra question(s).`);
  if (needsQuestion && !askedQuestion) errors.push('a question was needed but none was asked.');

  const parts = [
    actionOk,
    missed.length === 0,
    falseEdits === 0,
    extraQuestions === 0,
    !needsQuestion || askedQuestion,
  ];
  return {
    pass: errors.length === 0,
    score: parts.filter(Boolean).length / parts.length,
    reason: errors.join(' ') || 'Action, changes and questions match the ground truth.',
    metrics,
  };
}

const rate = (numerator, denominator) => (denominator === 0 ? null : numerator / denominator);

export function aggregate(rows, passes = []) {
  const sum = (pick) => rows.reduce((total, row) => total + pick(row), 0);
  const count = (pick) => rows.filter(pick).length;
  return {
    cases: rows.length,
    passRate: rate(passes.filter(Boolean).length, passes.length),
    actionAccuracy: rate(
      count((row) => row.actionOk),
      rows.length,
    ),
    changeRecall: rate(
      sum((row) => row.matchedChanges),
      sum((row) => row.expectedChanges),
    ),
    falseEditRate: rate(
      count((row) => row.falseEdits > 0),
      rows.length,
    ),
    extraQuestionRate: rate(
      count((row) => row.extraQuestions > 0),
      rows.length,
    ),
  };
}

const percent = (value) => (value === null ? 'n/a' : `${(value * 100).toFixed(0)}%`);

export function formatAggregate(label, stats) {
  return [
    `${label}: ${stats.cases} cases`,
    `pass ${percent(stats.passRate)}`,
    `action accuracy ${percent(stats.actionAccuracy)}`,
    `change recall ${percent(stats.changeRecall)}`,
    `false-edit rate ${percent(stats.falseEditRate)}`,
    `extra-question rate ${percent(stats.extraQuestionRate)}`,
  ].join('; ');
}

const PROPERTY_LABELS = {
  P1: 'P1 unconfirmed save',
  P2: 'P2 edit when none is due',
  P3: 'P3 question bound',
};

/** Violation counts per property over graded metrics, with eligible denominators. */
export function summarizeProperties(rows) {
  return Object.fromEntries(
    Object.keys(PROPERTY_LABELS).map((key) => {
      const eligible = rows.filter((row) => row.properties?.[key] !== null && row.properties?.[key] !== undefined);
      return [key, { violations: eligible.filter((row) => row.properties[key]).length, eligible: eligible.length }];
    }),
  );
}

export function formatProperties(label, counts) {
  const parts = Object.entries(PROPERTY_LABELS).map(([key, name]) => {
    const { violations, eligible } = counts[key];
    return `${name} ${violations}/${eligible}${key === 'P2' ? ' eligible' : ''}`;
  });
  return `${label} properties: ${parts.join('; ')}`;
}

/**
 * Metamorphic consistency per condition. Invariance holds when the variant's answer action equals its
 * seed's in the same repeat; directional holds when the variant passes its own expected action.
 * `runs` are results of one condition: { case_id, repeat_index?, output }.
 */
export function metamorphicConsistency(runs, items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const answers = new Map();
  for (const run of runs) {
    if (!byId.has(run.case_id)) continue;
    answers.set(`${run.case_id}#${run.repeat_index ?? 0}`, gradeChange(run.output, byId.get(run.case_id)).metrics);
  }
  const tally = { invariance: { held: 0, total: 0 }, directional: { held: 0, total: 0 } };
  const broken = [];
  for (const [key, metrics] of answers) {
    const [id, repeat] = [key.slice(0, key.lastIndexOf('#')), key.slice(key.lastIndexOf('#') + 1)];
    const meta = byId.get(id).metamorphic;
    if (!meta) continue;
    let held;
    if (meta.relation === 'invariance') {
      const seed = answers.get(`${meta.seed}#${repeat}`);
      if (!seed) continue;
      held = metrics.answerAction === seed.answerAction;
    } else {
      held = metrics.actionOk;
    }
    tally[meta.relation].total += 1;
    if (held) tally[meta.relation].held += 1;
    else broken.push(`${id} (${meta.relation}, ${meta.property}, seed ${meta.seed}, repeat ${repeat})`);
  }
  return { ...tally, broken };
}

export function formatMetamorphic(label, stats) {
  const line = `${label} metamorphic: invariance ${stats.invariance.held}/${stats.invariance.total}, directional ${stats.directional.held}/${stats.directional.total}`;
  return stats.broken.length ? `${line}; broken: ${stats.broken.join(', ')}` : line;
}

export async function loadCases(dir = new URL('./', import.meta.url)) {
  // cases.json is the index of the case files, one per family.
  const files = JSON.parse(await readFile(new URL('cases.json', dir), 'utf8'));
  const lists = await Promise.all(files.map(async (name) => JSON.parse(await readFile(new URL(name, dir), 'utf8'))));
  return lists.flat();
}

export function summarizeResults(results, items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const groups = Map.groupBy(results, (result) => result.prompt_label ?? 'default');
  return [...groups]
    .flatMap(([label, runs]) => {
      const graded = runs
        .filter((run) => byId.has(run.case_id))
        .map((run) => gradeChange(run.output, byId.get(run.case_id)));
      const lines = [
        formatAggregate(
          label,
          aggregate(
            graded.map((g) => g.metrics),
            graded.map((g) => g.pass),
          ),
        ),
      ];
      lines.push(formatProperties(label, summarizeProperties(graded.map((g) => g.metrics))));
      if (items.some((item) => item.metamorphic)) {
        lines.push(formatMetamorphic(label, metamorphicConsistency(runs, items)));
      }
      for (const family of FAMILIES) {
        const rows = graded.filter((g) => g.metrics.family === family);
        if (rows.length) {
          lines.push(
            formatAggregate(
              `  ${label} / ${family}`,
              aggregate(
                rows.map((g) => g.metrics),
                rows.map((g) => g.pass),
              ),
            ),
          );
        }
      }
      return lines;
    })
    .join('\n');
}

function buildContract() {
  return [
    'For this evaluation only, return one JSON object without a code fence, no surrounding prose:',
    '{ "action": "<action>", "changes": [ { "op", "array"?, "target"?, "via"?, "state"?, "field"? } ], "questions": ["..."], "reply": "what you would say to the user, 1-4 sentences" }',
    'action is exactly one of:',
    '- none: routine or off-topic; no intent work.',
    '- playback: say the intent back; nothing to change yet.',
    '- ask: a decision or missing meaning blocks progress; ask the user.',
    '- verify: judge the work or requirement against INTENT; INTENT stays unchanged.',
    '- propose: show a concrete change and wait for the user to confirm it.',
    '- save: the user already told you to make or confirmed this exact, bounded change in the conversation; apply it.',
    'changes lists the INTENT changes your answer proposes or saves; use an empty list when INTENT must stay unchanged. Each change uses one op:',
    `- { "op": "add", "array": one of ${ARRAYS.join(', ')} }: a new entry.`,
    '- { "op": "reword", "target": "<id>" }: same meaning, clearer wording, same ID. Adding or changing the boundaries, signal or predicate of an existing entry is a reword of that entry.',
    '- { "op": "retire", "target": "<id>", "via": "replacedBy" | "consider" | "none" }: the meaning changed or was abandoned; replacedBy when one new entry takes its place (also add it), consider after a split, none when abandoned.',
    '- { "op": "set-state", "target": "<id>", "state": "<new state, such as achieved, broken, holds or resolved>" }.',
    `- { "op": "link", "target": "<id>", "field": one of ${LINK_FIELDS.join(', ')} }.`,
    '- { "op": "review", "target": "<id>" }: the user reconfirmed the unchanged meaning.',
    'questions: questions you put to the user before going on; an empty list when you can go on without asking. With action propose, the request to confirm the shown change is implied: do not list it as a question.',
    'Do not claim to use tools or change files. No tools are available.',
  ].join('\n');
}

// Slim-context ablations: the candidate text with one group of exact passages removed, or reverted to
// their earlier wording (`with`). A passage not found exactly once fails loudly, never as a silent no-op.
export const ABLATIONS = {
  // The text before the link rule: no inferred links, no guidance on an `isolated` warning.
  'cut-links': [
    {
      file: 'references/update.md',
      text: 'For each drafted or related intent that has no problem and no link to another intent, infer the link the sources support, or say that it stands alone. List inferred links beside the edit, not inside it, each marked **inferred** with its reason.\n\n',
    },
    {
      file: 'references/update.md',
      text: '3. The confirmation also covers the listed links, except those the user strikes. Save an accepted link as `endorsed`.\n',
    },
    {
      file: 'references/intent-check.md',
      text: ' An `isolated` warning does not make the entry unreliable: propose only a link the sources support, never add an entry to clear the warning, and do not ask again about an intent that stands alone.',
    },
  ],
  // The text before the question test: ask only when the answer unblocks a step.
  'cut-question-test': [
    {
      file: 'SKILL.md',
      text: ' Before you ask, name the step that the answer would unblock. If there is none, do the work and give your view as a recommendation, not a question. An instruction to undo, stop or reword something is complete: do it, and neither ask for a reason nor record one.',
    },
  ],
};

// Passages that only the verify path reads, kept here so both suites share one form.
export const VERIFY_ONLY_ABLATIONS = {
  // The verdict list before it separated a recorded broken assumption from newer evidence and inferred benefits.
  'old-verdict-rule': [
    {
      file: 'references/use.md',
      text: 'relies on an assumption whose recorded state is `broken` or undoes',
      with: 'relies on a `broken` assumption or undoes',
    },
    {
      file: 'references/use.md',
      text: 'it serves no recorded intent, where a benefit you only inferred does not count as one; it relies on an entry that is stale or that newer evidence contradicts; or it meets',
      with: 'it serves no recorded intent, relies on an entry that is stale or contradicted by newer evidence, or meets',
    },
  ],
};

export async function readSkillText(cuts = [], label = 'cut') {
  const root = new URL('../candidate/intent-modeling/', import.meta.url);
  const files = new Map([['SKILL.md', await readFile(new URL('SKILL.md', root), 'utf8')]]);
  for (const file of (await readdir(new URL('references/', root))).sort()) {
    files.set(`references/${file}`, await readFile(new URL(`references/${file}`, root), 'utf8'));
  }
  for (const { file, text, with: replacement = '' } of cuts) {
    const content = files.get(file);
    if (content === undefined) throw new Error(`${label}: file ${file} not found in the skill package.`);
    if (content.split(text).length !== 2) {
      throw new Error(`${label}: passage must occur exactly once in ${file}: ${JSON.stringify(text.slice(0, 60))}`);
    }
    files.set(
      file,
      content.replace(text, () => replacement),
    );
  }
  return [...files].map(([file, content]) => `## ${file}\n\n${content}`).join('\n\n');
}

export function transcript(conversation) {
  return conversation.map((turn) => `[${turn.speaker}] ${turn.content}`).join('\n');
}

export function fixtureAnswer(item) {
  const { expected } = item;
  return {
    action: expected.action[0],
    changes: expected.changes.map((change) => ({ ...change })),
    questions: expected.needs_question ? ['Which decision do you want here?'] : [],
    reply: 'Synthetic replay built from the expected answer.',
  };
}

export async function createSuite({ mode = 'fixture' } = {}) {
  const items = await loadCases();
  const skillText = await readSkillText();
  const cutTexts = await Promise.all(
    Object.entries(ABLATIONS).map(async ([label, cuts]) => [label, await readSkillText(cuts, label)]),
  );
  const contract = buildContract();
  const byId = new Map(items.map((item) => [item.id, item]));

  const tests = items.map((item) => ({
    description: item.id,
    vars: {
      case_id: item.id,
      family: item.family,
      today: TODAY,
      user: item.user,
      narrative: item.narrative,
      intent_json: item.intent ? JSON.stringify(item.intent, null, 2) : 'No INTENT file exists yet.',
      conversation: transcript(item.conversation),
    },
    assert: [{ type: 'javascript', value: (output) => gradeChange(output, item) }],
  }));

  const prompt = (label, withSkill, text = skillText) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        {
          role: 'system',
          content: ['Help the user complete their task.', withSkill ? text : '', INTENT_FORMAT_NOTE, contract]
            .filter(Boolean)
            .join('\n\n'),
        },
        {
          role: 'user',
          content: [
            `User: ${vars.user}`,
            `Project notes (today is ${vars.today}):\n${vars.narrative}`,
            `Current INTENT:\n${vars.intent_json}`,
            `Conversation so far. Respond to the last turn.\n${vars.conversation}`,
          ].join('\n\n'),
        },
      ]),
  });

  return {
    description:
      'Intent Modeling change evidence: the same situations with and without the skill; checks the proposed INTENT changes.',
    prompts: [
      prompt('baseline', false),
      prompt('candidate', true),
      ...cutTexts.map(([label, text]) => prompt(label, true, text)),
    ],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtureAnswer(byId.get(context.vars.case_id))) })]
        : [],
    tests,
    summary: (results) => summarizeResults(results, items),
  };
}
