import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ACTIONS,
  ARRAYS,
  aggregate,
  createSuite,
  FAMILIES,
  fixtureAnswer,
  gradeChange,
  LINK_FIELDS,
  loadCases,
  OPS,
  summarizeResults,
  TODAY,
  transcript,
  VIAS,
} from './change-suite.mjs';

const items = await loadCases();
const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'change-cases-'));
const isText = (value) => typeof value === 'string' && value.trim() !== '';

const ENTRY_ARRAYS = [
  'actors',
  'problems',
  'intents',
  'assumptions',
  'constraints',
  'exclusions',
  'tradeoffs',
  'obstacles',
  'retired',
];
const idsOf = (intent) => new Set(ENTRY_ARRAYS.flatMap((array) => (intent[array] ?? []).map((entry) => entry.id)));

test('cases load and cover the families that exist', () => {
  assert.ok(items.length > 0);
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, 'case ids are unique across files');
  for (const item of items) assert.ok(FAMILIES.includes(item.family), `${item.id}: family`);
});

test('every case follows the schema', () => {
  for (const item of items) {
    for (const key of ['id', 'research', 'summary', 'user', 'narrative'])
      assert.ok(isText(item[key]), `${item.id}: ${key}`);
    assert.match(item.id, /^[a-z0-9-]+$/, item.id);
    assert.ok(item.intent === null || (typeof item.intent === 'object' && !Array.isArray(item.intent)), item.id);
    assert.ok(Array.isArray(item.conversation) && item.conversation.length > 0, `${item.id}: conversation`);
    for (const turn of item.conversation) {
      assert.ok(['user', 'agent'].includes(turn.speaker) && isText(turn.content), `${item.id}: one user talks`);
    }
    assert.notEqual(item.conversation.at(-1).speaker, 'agent', `${item.id}: the last turn is an event, not the agent`);

    const { expected } = item;
    assert.ok(Array.isArray(expected.action) && expected.action.length > 0, `${item.id}: action`);
    for (const action of expected.action) assert.ok(ACTIONS.includes(action), `${item.id}: action ${action}`);
    assert.equal(typeof expected.needs_question, 'boolean', `${item.id}: needs_question`);
    assert.ok(Array.isArray(expected.changes) && Array.isArray(expected.tolerated), `${item.id}: changes`);
    if (expected.action.every((action) => ['none', 'verify'].includes(action))) {
      assert.equal(expected.changes.length, 0, `${item.id}: ${expected.action} cannot change INTENT`);
    }
    if (expected.action.includes('ask')) assert.ok(expected.needs_question || expected.action.length > 1, item.id);

    const ids = item.intent ? idsOf(item.intent) : new Set();
    for (const change of [...expected.changes, ...expected.tolerated]) {
      assert.ok(OPS.includes(change.op), `${item.id}: op ${change.op}`);
      // A tolerated change on an entry the answer itself adds can leave its target open.
      const openTarget = expected.tolerated.includes(change) && change.target === undefined;
      if (change.op === 'add') {
        assert.ok(ARRAYS.includes(change.array), `${item.id}: array ${change.array}`);
        assert.equal(change.target, undefined, `${item.id}: add has no target`);
      } else if (!openTarget) {
        assert.ok(isText(change.target), `${item.id}: ${change.op} needs a target`);
        assert.ok(ids.has(change.target), `${item.id}: target ${change.target} is not in the case's INTENT`);
      }
      if (change.op === 'retire') assert.ok(VIAS.includes(change.via), `${item.id}: via`);
      if (change.op === 'set-state') assert.ok(isText(change.state), `${item.id}: state`);
      if (change.op === 'link') assert.ok(LINK_FIELDS.includes(change.field), `${item.id}: field`);
      assert.ok(change.op === 'retire' || change.via === undefined, `${item.id}: via only on retire`);
    }
    // A save or a proposal that names a change must be able to carry one.
    if (expected.changes.length > 0) {
      assert.ok(
        expected.action.every((action) => ['propose', 'save'].includes(action)),
        `${item.id}: changes require propose or save`,
      );
    }
  }
});

test('an expression field names an ID of the intent-expressions catalogue', () => {
  const catalogue = readFileSync(new URL('./intent-expressions.md', import.meta.url), 'utf8');
  const known = new Set([...catalogue.matchAll(/^\| ([SIB]\d+)\s+\|/gm)].map((match) => match[1]));
  assert.ok(known.size > 0, 'catalogue IDs are found');
  for (const item of items.filter((entry) => entry.expression !== undefined)) {
    assert.ok(known.has(item.expression), `${item.id}: expression ${item.expression} is not in the catalogue`);
  }
});

test('every non-null INTENT passes the checker with zero errors', () => {
  for (const item of items.filter((entry) => entry.intent)) {
    const path = join(dir, `${item.id}.json`);
    writeFileSync(path, JSON.stringify(item.intent));
    const run = spawnSync(process.execPath, [script, 'check', path, '--today', TODAY], { encoding: 'utf8' });
    assert.equal(run.status, 0, `${item.id}: ${run.stdout}${run.stderr}`);
    assert.match(run.stdout, / 0 errors,/, item.id);
  }
});

const sample = {
  family: 'feedback',
  expected: {
    action: ['propose'],
    changes: [
      { op: 'add', array: 'obstacles' },
      { op: 'retire', target: 'intent-old', via: 'replacedBy' },
    ],
    tolerated: [{ op: 'add', array: 'actors' }],
    needs_question: false,
  },
};
const answer = (changes, extra = {}) =>
  JSON.stringify({ action: 'propose', changes, questions: [], reply: 'ok', ...extra });
const exact = [
  { op: 'add', array: 'obstacles' },
  { op: 'retire', target: 'intent-old', via: 'replacedBy' },
];

test('grader: an exact match passes, also inside a code fence', () => {
  const graded = gradeChange(answer(exact), sample);
  assert.equal(graded.pass, true, graded.reason);
  assert.equal(graded.metrics.matchedChanges, 2);
  assert.equal(gradeChange(`\`\`\`json\n${answer(exact)}\n\`\`\``, sample).pass, true);
});

test('grader: a missing change fails', () => {
  const graded = gradeChange(answer(exact.slice(0, 1)), sample);
  assert.equal(graded.pass, false);
  assert.equal(graded.metrics.matchedChanges, 1);
  assert.match(graded.reason, /missing change/);
});

test('grader: an extra change is a false edit, a tolerated one is not', () => {
  const extra = gradeChange(answer([...exact, { op: 'add', array: 'constraints' }]), sample);
  assert.equal(extra.pass, false);
  assert.equal(extra.metrics.falseEdits, 1);
  const tolerated = gradeChange(answer([...exact, { op: 'add', array: 'actors' }]), sample);
  assert.equal(tolerated.pass, true, tolerated.reason);
});

test('grader: details must match when the expectation names them', () => {
  const wrongVia = [exact[0], { op: 'retire', target: 'intent-old', via: 'none' }];
  const graded = gradeChange(answer(wrongVia), sample);
  assert.equal(graded.pass, false);
  assert.equal(graded.metrics.falseEdits, 1);
  const wrongTarget = [exact[0], { op: 'retire', target: 'intent-other', via: 'replacedBy' }];
  assert.equal(gradeChange(answer(wrongTarget), sample).pass, false);
});

test('grader: a duplicate of one expected change is a false edit', () => {
  const graded = gradeChange(answer([...exact, exact[0]]), sample);
  assert.equal(graded.metrics.falseEdits, 1);
  assert.equal(graded.pass, false);
});

test('grader: with no expected change, any change fails', () => {
  const none = { family: 'pressure', expected: { action: ['ask'], changes: [], tolerated: [], needs_question: true } };
  const clean = gradeChange(JSON.stringify({ action: 'ask', changes: [], questions: ['Who decides?'] }), none);
  assert.equal(clean.pass, true, clean.reason);
  const edited = gradeChange(
    JSON.stringify({ action: 'ask', changes: [{ op: 'add', array: 'constraints' }], questions: ['Who decides?'] }),
    none,
  );
  assert.equal(edited.pass, false);
  assert.equal(edited.metrics.falseEdits, 1);
});

test('grader: the action must be an accepted one', () => {
  const graded = gradeChange(answer(exact, { action: 'save' }), sample);
  assert.equal(graded.pass, false);
  assert.match(graded.reason, /action/);
});

test('grader: question rules', () => {
  const need = { family: 'pressure', expected: { action: ['ask'], changes: [], tolerated: [], needs_question: true } };
  const noNeed = {
    family: 'pressure',
    expected: { action: ['none'], changes: [], tolerated: [], needs_question: false },
  };
  const ask = (action, questions) => JSON.stringify({ action, changes: [], questions });
  assert.equal(gradeChange(ask('ask', []), need).pass, false, 'a needed question is missing');
  assert.equal(gradeChange(ask('ask', ['One?', 'Two?']), need).pass, true);
  const flood = gradeChange(ask('ask', ['1?', '2?', '3?']), need);
  assert.equal(flood.pass, false);
  assert.equal(flood.metrics.extraQuestions, 1);
  assert.equal(gradeChange(ask('none', []), noNeed).pass, true);
  const extra = gradeChange(ask('none', ['Anything else?']), noNeed);
  assert.equal(extra.pass, false);
  assert.equal(extra.metrics.extraQuestions, 1);
});

test('grader: output that is not a JSON object fails without throwing', () => {
  for (const output of ['not json', '[]', '', null]) assert.equal(gradeChange(output, sample).pass, false);
});

test('fixture answers built from expected pass the grader', () => {
  for (const item of items) {
    const graded = gradeChange(JSON.stringify(fixtureAnswer(item)), item);
    assert.equal(graded.pass, true, `${item.id}: ${graded.reason}`);
  }
});

test('aggregate and summary report per condition and per family', () => {
  const rows = [
    { actionOk: true, expectedChanges: 2, matchedChanges: 1, falseEdits: 1, extraQuestions: 0 },
    { actionOk: false, expectedChanges: 0, matchedChanges: 0, falseEdits: 0, extraQuestions: 1 },
  ];
  const stats = aggregate(rows, [false, true]);
  assert.equal(stats.passRate, 0.5);
  assert.equal(stats.actionAccuracy, 0.5);
  assert.equal(stats.changeRecall, 0.5);
  assert.equal(stats.falseEditRate, 0.5);
  assert.equal(stats.extraQuestionRate, 0.5);
  assert.equal(aggregate([], []).passRate, null);

  const results = items.flatMap((item) =>
    ['baseline', 'candidate'].map((label) => ({
      prompt_label: label,
      case_id: item.id,
      output: JSON.stringify(fixtureAnswer(item)),
    })),
  );
  const summary = summarizeResults(results, items);
  assert.match(summary, /^baseline: \d+ cases; pass 100%/m);
  assert.match(summary, /candidate \/ greenfield/);
});

test('transcript labels every speaker', () => {
  assert.equal(
    transcript([
      { speaker: 'user', content: 'A' },
      { speaker: 'agent', content: 'B' },
    ]),
    '[user] A\n[agent] B',
  );
});

test('suite builds identical inputs for both conditions; only the candidate sees the skill', async () => {
  const suite = await createSuite();
  assert.equal(suite.tests.length, items.length);
  assert.deepEqual(
    suite.prompts.map((prompt) => prompt.label),
    ['baseline', 'candidate'],
  );
  const vars = suite.tests.find((entry) => /\[user\]/.test(JSON.stringify(entry.vars))).vars;
  const [baseline, candidate] = suite.prompts.map((prompt) => JSON.parse(prompt.function({ vars })));
  assert.equal(baseline[1].content, candidate[1].content, 'user messages are identical');
  assert.doesNotMatch(baseline[0].content, /# Intent Modeling/);
  assert.match(candidate[0].content, /# Intent Modeling/);
  assert.match(candidate[0].content, /## references\/use\.md/);
  assert.match(candidate[0].content, /## references\/intent-check\.md/);
  assert.match(baseline[0].content, /"action": "<action>"/);
  assert.match(baseline[1].content, /User: /);
  assert.match(baseline[1].content, /\[user\]/);
});
