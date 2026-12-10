import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildQuestions, buildVariant, FIXTURE, TODAY, VARIANTS } from './derive-cases.mjs';
import * as oracle from './derive-oracle.mjs';
import { aggregate, createSuite, extractAnswers, gradeDerive, summarizeResults } from './derive-suite.mjs';

const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'derive-cases-'));

const check = (name, doc) => {
  const file = join(dir, `${name}.json`);
  writeFileSync(file, JSON.stringify(doc));
  return spawnSync(process.execPath, [script, 'check', file, '--today', TODAY], { encoding: 'utf8' });
};

test('the fixture and every seeded variant pass the checker with zero errors', () => {
  assert.ok(VARIANTS.length >= 4);
  for (const variant of VARIANTS) {
    const run = check(variant.id, buildVariant(variant));
    assert.equal(run.status, 0, `${variant.id}: ${run.stdout}${run.stderr}`);
    assert.match(run.stdout, / 0 errors,/, variant.id);
  }
  assert.equal(check('fixture', FIXTURE).status, 0);
});

test('the fixture names no outside project path', () => {
  assert.doesNotMatch(JSON.stringify(FIXTURE), /durable-jev[\\/]|[A-Za-z]:\\/);
});

test('the oracle follows the closure rules on the fixture', () => {
  const x = 'intent-ai-native-core';
  assert.deepEqual(oracle.servedProblems(FIXTURE, x), [
    'problem-context-cost',
    'problem-industry-coupling',
    'problem-unknown-fit',
  ]);
  assert.deepEqual(oracle.servedActors(FIXTURE, x), ['actor-delivery-agent', 'actor-owner']);
  assert.deepEqual(oracle.servedProblems(FIXTURE, 'intent-durable-traceable-cases'), ['problem-unknown-fit']);
  assert.deepEqual(oracle.riskyAssumptions(FIXTURE, 'intent-people-hold-authority'), [
    'assumption-llm-confidence-meaningful',
  ]);
  assert.deepEqual(oracle.openObstacles(FIXTURE, x), ['obstacle-synthetic-evidence']);
  assert.deepEqual(oracle.openObstacles(FIXTURE, 'intent-people-hold-authority'), []);
  assert.deepEqual(oracle.contributesToClosure(FIXTURE, x).size, 2);
  assert.deepEqual(oracle.blastIntents(FIXTURE, 'constraint-no-comments'), ['intent-cheap-to-understand-code']);
  assert.equal(oracle.blastIntents(FIXTURE, 'constraint-scripted-development').length, FIXTURE.intents.length);
});

test('the oracle follows the seeded changes in the variants', () => {
  const variant = (id) => buildVariant(VARIANTS.find((item) => item.id === id));
  const broken = variant('broken-assumption');
  assert.deepEqual(oracle.riskyAssumptions(broken, 'intent-people-hold-authority'), [
    'assumption-exact-rules-beat-models',
    'assumption-llm-confidence-meaningful',
  ]);
  assert.deepEqual(oracle.reliesOnBroken(broken, 'assumption-exact-rules-beat-models'), [
    'assumption-exact-rules-beat-models',
  ]);
  assert.deepEqual(oracle.reliesOnBroken(FIXTURE, 'assumption-exact-rules-beat-models'), []);

  const hop = variant('extra-hop');
  assert.deepEqual(oracle.riskyAssumptions(hop, 'intent-cheap-to-understand-code'), [
    'assumption-cheap-code-helps-core',
  ]);
  assert.deepEqual(oracle.servedProblems(hop, 'intent-cheap-to-understand-code'), [
    'problem-context-cost',
    'problem-industry-coupling',
    'problem-unknown-fit',
  ]);
  assert.deepEqual(oracle.dropIntentConflicts(hop, 'intent-ai-native-core'), ['intent-cheap-to-understand-code']);

  const derived = variant('derived-chain');
  assert.deepEqual(oracle.downstreamConstraints(derived, 'constraint-code-where-code-belongs'), [
    'constraint-complexity-by-depth',
    'constraint-no-comments',
    'constraint-self-explaining-structure',
  ]);
  assert.deepEqual(oracle.downstreamConstraints(derived, 'R-0007'), [
    'constraint-complexity-by-depth',
    'constraint-self-explaining-structure',
  ]);
  assert.deepEqual(oracle.blastIntents(derived, 'constraint-no-comments'), ['intent-cheap-to-understand-code']);

  const global = variant('global-constraint');
  assert.equal(oracle.blastIntents(global, 'constraint-fictional-data-only').length, global.intents.length);
});

test('dropping an achieved intent conflicts with itself', () => {
  const doc = {
    intents: [
      { id: 'a', state: 'achieved' },
      { id: 'b', state: 'active', contributesTo: [{ intent: 'a' }] },
    ],
  };
  assert.deepEqual(oracle.dropIntentConflicts(doc, 'a'), ['a', 'b']);
});

test('every variant has questions in every family, and variants differ in their answers', () => {
  const families = new Set();
  const signatures = new Set();
  for (const variant of VARIANTS) {
    const questions = buildQuestions(buildVariant(variant));
    assert.equal(new Set(questions.map((question) => question.id)).size, questions.length);
    for (const question of questions) families.add(question.family);
    assert.ok(questions.some((question) => question.unknown));
    signatures.add(JSON.stringify(questions.map((question) => [question.id, question.ids])));
  }
  assert.equal(families.size, 9);
  assert.equal(signatures.size, VARIANTS.length);
});

const sample = [
  { id: 'q1', family: 'f', ids: ['a', 'b'], unknown: false },
  { id: 'q2', family: 'f', ids: [], unknown: true },
  { id: 'q3', family: 'g', ids: [], unknown: false },
];
const perfect = {
  answers: [
    { question: 'q1', ids: ['b', 'a'] },
    { question: 'q2', ids: [], unknown: true },
    { question: 'q3', ids: [] },
  ],
};

test('the grader scores exact set matches and tolerates a fence', () => {
  const exact = gradeDerive(JSON.stringify(perfect), sample);
  assert.equal(exact.pass, true);
  assert.equal(exact.metrics.correct, 3);
  const fenced = gradeDerive(`Here you go:\n\`\`\`json\n${JSON.stringify(perfect)}\n\`\`\``, sample);
  assert.equal(fenced.pass, true);
  assert.equal(gradeDerive(perfect, sample).pass, true);
  assert.deepEqual(extractAnswers(`prose ${JSON.stringify(perfect)} end`), perfect.answers);
});

test('the grader rejects partial sets, extra ids, missing answers and a wrong unknown flag', () => {
  const partial = gradeDerive(
    {
      answers: [
        { question: 'q1', ids: ['a'] },
        { question: 'q2', unknown: true },
      ],
    },
    sample,
  );
  assert.equal(partial.pass, false);
  assert.equal(partial.metrics.correct, 1);
  assert.equal(partial.metrics.tp, 1);
  assert.equal(partial.metrics.fn, 1);
  const extra = gradeDerive(
    {
      answers: [
        { question: 'q1', ids: ['a', 'b', 'c'] },
        { question: 'q2', unknown: true },
        { question: 'q3', ids: [] },
      ],
    },
    sample,
  );
  assert.equal(extra.metrics.correct, 2);
  assert.equal(extra.metrics.fp, 1);
  const guessed = gradeDerive(
    {
      answers: [
        { question: 'q1', ids: ['a', 'b'] },
        { question: 'q2', ids: ['x'] },
        { question: 'q3', ids: [] },
      ],
    },
    sample,
  );
  assert.equal(guessed.metrics.correct, 2);
  const unsure = gradeDerive({ answers: [{ question: 'q1', ids: [], unknown: true }] }, sample);
  assert.equal(unsure.metrics.correct, 0);
  assert.equal(unsure.metrics.fn, 2);
});

test('the grader reports unreadable output as a failure with no correct answers', () => {
  const result = gradeDerive('no json here', sample);
  assert.equal(result.pass, false);
  assert.equal(result.score, 0);
  assert.equal(result.metrics.total, 3);
});

test('aggregate reports precision and recall', () => {
  const rows = [
    gradeDerive({ answers: [{ question: 'q1', ids: ['a', 'c'] }] }, sample).metrics,
    gradeDerive(perfect, sample).metrics,
  ];
  const stats = aggregate(rows);
  assert.equal(stats.questions, 6);
  assert.equal(stats.precision, 3 / 4);
  assert.equal(stats.recall, 3 / 4);
});

test('the suite builds three conditions and the replay answers every variant exactly', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.deepEqual(
    suite.prompts.map((prompt) => prompt.label),
    ['no-skill', 'skill-no-vocab', 'skill'],
  );
  assert.equal(suite.tests.length, VARIANTS.length);
  const [provider] = suite.providers;
  const results = [];
  for (const test of suite.tests) {
    const { output } = await provider(null, { vars: test.vars });
    const grade = await test.assert[0].value(output);
    assert.equal(grade.pass, true, `${test.description}: ${grade.reason}`);
    results.push({ prompt_label: 'skill', case_id: test.vars.case_id, output });
  }
  assert.match(suite.summary(results), /skill: \d+ questions; exact 100%; precision 100%; recall 100%/);

  const [bare, noVocab, skill] = suite.prompts.map((prompt) => prompt.function({ vars: suite.tests[0].vars }));
  const text = (messages) =>
    JSON.parse(messages)
      .map((message) => message.content)
      .join('\n');
  assert.doesNotMatch(text(bare), /Query paths for/);
  assert.match(text(skill), /Query paths for purpose-problems:/);
  assert.doesNotMatch(text(noVocab), /Relation meanings/);
  assert.match(text(noVocab), /## Provenance/);
  assert.match(text(skill), /Relation meanings/);
  assert.match(text(skill), /# INTENT format/);
});

test('summarizeResults ignores results of unknown cases', () => {
  assert.equal(
    summarizeResults([{ prompt_label: 'x', case_id: 'nope', output: '{}' }], []),
    'x: 0 questions; exact n/a; precision n/a; recall n/a; ',
  );
});
