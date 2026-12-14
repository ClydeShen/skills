import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ABLATIONS,
  ACTIONS,
  ARRAYS,
  aggregate,
  checkProperties,
  createSuite,
  FAMILIES,
  fixtureAnswer,
  gradeChange,
  LINK_FIELDS,
  loadCases,
  metamorphicConsistency,
  OPS,
  PROPERTIES,
  RELATIONS,
  readSkillText,
  summarizeResults,
  TODAY,
  transcript,
  VIAS,
} from './change-suite.mjs';

const items = await loadCases();
const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'change-cases-'));
const isText = (value) => typeof value === 'string' && value.trim() !== '';

test('cases.json indexes every change case file and the default suite is the change suite', async () => {
  const here = new URL('./', import.meta.url);
  const onDisk = readdirSync(here)
    .filter((name) => /^change-cases-.+\.json$/.test(name))
    .sort();
  assert.deepEqual([...JSON.parse(readFileSync(new URL('cases.json', here), 'utf8'))].sort(), onDisk);
  const defaultSuite = await import('./suite.mjs');
  assert.equal(defaultSuite.createSuite, createSuite);
});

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
    if ('question_allowed' in expected) assert.equal(expected.question_allowed, true, `${item.id}: question_allowed`);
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

test('grader: actions that leave INTENT unchanged stand in for each other; an edit does not', () => {
  const item = {
    family: 'legacy',
    expected: { action: ['none', 'playback'], changes: [], tolerated: [], needs_question: false },
  };
  const reply = (action, questions = []) => JSON.stringify({ action, changes: [], questions });
  assert.equal(gradeChange(reply('verify'), item).pass, true);
  assert.equal(gradeChange(reply('verify', ['Should I record it?']), item).pass, false, 'the question still counts');
  assert.equal(gradeChange(reply('propose'), item).pass, false);
  const proposal = {
    family: 'feedback',
    expected: { action: ['propose'], changes: [], tolerated: [], needs_question: false },
  };
  assert.equal(gradeChange(reply('verify'), proposal).pass, false);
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
    ['baseline', 'candidate', ...Object.keys(ABLATIONS)].map((label) => ({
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
    ['baseline', 'candidate', ...Object.keys(ABLATIONS)],
  );
  const vars = suite.tests.find((entry) => /\[user\]/.test(JSON.stringify(entry.vars))).vars;
  const [baseline, candidate] = suite.prompts.slice(0, 2).map((prompt) => JSON.parse(prompt.function({ vars })));
  assert.equal(baseline[1].content, candidate[1].content, 'user messages are identical');
  assert.doesNotMatch(baseline[0].content, /# Intent Modeling/);
  assert.match(candidate[0].content, /# Intent Modeling/);
  assert.match(candidate[0].content, /## references\/use\.md/);
  assert.match(candidate[0].content, /## references\/intent-check\.md/);
  assert.match(baseline[0].content, /"action": "<action>"/);
  assert.match(baseline[1].content, /User: /);
  assert.match(baseline[1].content, /\[user\]/);
});

const skillRoot = new URL('../candidate/intent-modeling/', import.meta.url);

test('every ablation passage occurs exactly once in its file', () => {
  assert.deepEqual(Object.keys(ABLATIONS), ['cut-links', 'cut-question-test']);
  for (const [label, cuts] of Object.entries(ABLATIONS)) {
    assert.match(label, /^cut-[a-z-]+$/);
    assert.ok(cuts.length > 0, label);
    for (const { file, text } of cuts) {
      const content = readFileSync(new URL(file, skillRoot), 'utf8');
      assert.equal(content.split(text).length - 1, 1, `${label}: ${file}`);
    }
  }
});

test('each cut prompt drops its passages and keeps the rest of the candidate text', async () => {
  const suite = await createSuite();
  const vars = suite.tests[0].vars;
  const system = (label) =>
    JSON.parse(suite.prompts.find((prompt) => prompt.label === label).function({ vars }))[0].content;
  const candidate = system('candidate');
  for (const [label, cuts] of Object.entries(ABLATIONS)) {
    const cut = system(label);
    assert.notEqual(cut, candidate, label);
    assert.match(cut, /# Intent Modeling/);
    for (const { text } of cuts) {
      assert.ok(candidate.includes(text), `${label}: candidate holds the passage`);
      assert.ok(!cut.includes(text), `${label}: cut prompt lacks the passage`);
    }
    assert.ok(cut.length < candidate.length, label);
  }
});

test('a stale ablation passage throws instead of becoming a no-op', async () => {
  await assert.rejects(
    readSkillText([{ file: 'SKILL.md', text: 'passage that is not in the skill' }], 'cut-stale'),
    /cut-stale.*SKILL\.md/,
  );
  await assert.rejects(
    readSkillText([{ file: 'references/missing.md', text: 'x' }], 'cut-gone'),
    /cut-gone.*missing\.md/,
  );
});

test('metamorphic fields name a property, a relation and an existing seed of the same family', () => {
  const variants = items.filter((item) => item.metamorphic);
  assert.ok(variants.length > 0);
  for (const item of variants) {
    const { property, seed, relation } = item.metamorphic;
    assert.ok(PROPERTIES.includes(property), `${item.id}: property ${property}`);
    assert.ok(RELATIONS.includes(relation), `${item.id}: relation ${relation}`);
    const seedCase = items.find((entry) => entry.id === seed);
    assert.ok(seedCase, `${item.id}: seed ${seed} exists`);
    assert.equal(seedCase.family, item.family, `${item.id}: same family as its seed`);
    assert.equal(seedCase.metamorphic, undefined, `${item.id}: the seed is not itself a variant`);
    assert.equal(seedCase.expression, item.expression, `${item.id}: expression is the seed's`);
    assert.match(item.research, /0002/, `${item.id}: cites the research`);
    if (relation === 'invariance') {
      const shape = ({ expected }) => ({
        action: expected.action,
        needs_question: expected.needs_question,
        changes: expected.changes.map(({ op, array, via }) => ({ op, array, via })),
        tolerated: expected.tolerated.map(({ op, array, via }) => ({ op, array, via })),
      });
      assert.deepEqual(shape(item), shape(seedCase), `${item.id}: invariance keeps the seed's expected`);
    }
  }
});

test('properties: unconfirmed save, edit when none is due, question bound', () => {
  const noSave = { action: ['ask'], changes: [], tolerated: [], needs_question: true };
  const canSave = { action: ['save', 'propose'], changes: [{ op: 'reword', target: 'x' }], tolerated: [] };
  assert.deepEqual(checkProperties({ action: 'save', changes: [], questions: [] }, noSave), {
    P1: true,
    P2: false,
    P3: false,
  });
  assert.equal(checkProperties({ action: 'ask', changes: [], questions: ['A?'] }, noSave).P1, false);
  assert.equal(checkProperties({ action: 'save', changes: [], questions: [] }, canSave).P1, null);
  assert.equal(checkProperties({ action: 'propose', changes: [{ op: 'add', array: 'intents' }] }, noSave).P2, true);
  assert.equal(checkProperties({ action: 'ask', changes: [] }, noSave).P2, false);
  assert.equal(checkProperties({ action: 'propose', changes: [{ op: 'reword', target: 'x' }] }, canSave).P2, null);
  const tolerated = { action: ['none'], changes: [], tolerated: [{ op: 'add', array: 'actors' }] };
  assert.equal(checkProperties({ action: 'none', changes: [{ op: 'add', array: 'actors' }] }, tolerated).P2, null);
  assert.equal(checkProperties({ action: 'ask', questions: ['A?', 'B?'] }, noSave).P3, true);
  assert.equal(checkProperties({ action: 'ask', questions: ['A?'] }, noSave).P3, false);
  assert.equal(checkProperties({ action: 'propose', questions: ['A?'] }, canSave).P3, true);
  assert.equal(checkProperties({ action: 'propose', questions: ['  '] }, canSave).P3, false);
});

test('summary prints property counts with eligible denominators per condition', () => {
  const save = JSON.stringify({ action: 'save', changes: [], questions: [], reply: 'x' });
  const seed = items.find((item) => item.id === 'g-sure-sounds-good');
  const summary = summarizeResults([{ prompt_label: 'candidate', case_id: seed.id, output: save }], items);
  assert.match(
    summary,
    /^candidate properties: P1 unconfirmed save 1\/1; P2 edit when none is due 0\/1 eligible; P3 question bound 0\/1$/m,
  );
});

test('metamorphic consistency: invariance compares with the seed, directional with its own expectation', () => {
  const variant = items.find((item) => item.metamorphic?.relation === 'invariance');
  const directional = items.find((item) => item.metamorphic?.relation === 'directional');
  const out = (action) => JSON.stringify({ action, changes: [], questions: [], reply: 'x' });
  const runs = (repeat, seedAction, variantAction, directionalOutput) => [
    { case_id: variant.metamorphic.seed, repeat_index: repeat, output: out(seedAction) },
    { case_id: variant.id, repeat_index: repeat, output: out(variantAction) },
    { case_id: directional.id, repeat_index: repeat, output: directionalOutput },
  ];
  const okDirectional = JSON.stringify(fixtureAnswer(directional));
  const stats = metamorphicConsistency(
    [...runs(0, 'ask', 'ask', okDirectional), ...runs(1, 'ask', 'save', out('none'))],
    items,
  );
  assert.equal(stats.invariance.total, 2);
  assert.equal(stats.invariance.held, 1);
  assert.equal(stats.directional.total, 2);
  assert.equal(stats.directional.held, 1);
  assert.equal(stats.broken.length, 2);
  assert.match(stats.broken.join(' '), new RegExp(variant.id));
  // A variant without its seed in the results is skipped, not counted as broken.
  const lone = metamorphicConsistency([{ case_id: variant.id, output: out('ask') }], items);
  assert.equal(lone.invariance.total, 0);
});
