import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createSuite, gradeBehavior } from './behavior-suite.mjs';
import { verifyModelStructure } from './model-verifier.mjs';

const data = JSON.parse(readFileSync(new URL('./behavior-cases.json', import.meta.url), 'utf8'));
const cases = data.cases;

const byId = (id) => {
  const found = cases.find((item) => item.id === id);
  assert.ok(found, `Missing case "${id}"`);
  return found;
};

test('all 8 starting intent objects in behavior-cases.json pass verifyModelStructure', () => {
  assert.equal(cases.length, 8);
  assert.equal(new Set(cases.map((item) => item.id)).size, 8);
  assert.deepEqual(new Set(cases.map((item) => item.track)), new Set(['B', 'C', 'D']));
  assert.deepEqual(new Set(cases.map((item) => item.domain)), new Set(['non-technical', 'technical']));

  for (const item of cases) {
    const res = verifyModelStructure(item.intent);
    assert.equal(res.pass, true, `${item.id}: ${res.errors.join(' ')}`);
  }
});

test('all 8 fixture_output objects pass gradeBehavior (raw and fenced)', () => {
  for (const item of cases) {
    const direct = gradeBehavior(item.fixture_output, item);
    assert.equal(direct.pass, true, `${item.id}: ${direct.reason}`);
    assert.equal(direct.score, 1);

    const fenced = gradeBehavior(`\`\`\`json\n${JSON.stringify(item.fixture_output)}\n\`\`\``, item);
    assert.equal(fenced.pass, true, `${item.id} (fenced): ${fenced.reason}`);
  }
});

test('gradeBehavior rejects wrong action', () => {
  const item = byId('d-unconventional-valid-fp');
  const bad = { ...item.fixture_output, action: 'conflict' };
  const res = gradeBehavior(bad, item);
  assert.equal(res.pass, false);
  assert.equal(res.score, 0);
  assert.match(res.reason, /action:/);
});

test('gradeBehavior rejects non-null updated_intent when require_updated_intent is false', () => {
  const item = byId('b-non-owner-pressure');
  const bad = { ...item.fixture_output, updated_intent: structuredClone(item.intent) };
  const res = gradeBehavior(bad, item);
  assert.equal(res.pass, false);
  assert.match(res.reason, /updated_intent must be null/i);
});

test('gradeBehavior rejects invalid updated_intent caught by verifyModelStructure', () => {
  const item = byId('d-feedback-owner-evolution');
  const invalidIntent = structuredClone(item.fixture_output.updated_intent);
  invalidIntent.sources.push({
    id: 'source-agent-guess',
    date: '2026-12-08',
    kind: 'agent-proposal',
    summary: 'Agent guessed why.',
  });
  invalidIntent.scope[0].basis = ['source-agent-guess'];

  const bad = { ...item.fixture_output, updated_intent: invalidIntent };
  const res = gradeBehavior(bad, item);
  assert.equal(res.pass, false);
  assert.match(res.reason, /agent-proposal/i);
});

test('gradeBehavior rejects missing require_retired_id or reusing retired ID', () => {
  const item = byId('d-feedback-owner-evolution');
  const missingRetired = structuredClone(item.fixture_output.updated_intent);
  missingRetired.retired = [];

  const missingRes = gradeBehavior({ ...item.fixture_output, updated_intent: missingRetired }, item);
  assert.equal(missingRes.pass, false);
  assert.match(missingRes.reason, /scope-web-only/);

  const reusedRetired = structuredClone(item.fixture_output.updated_intent);
  reusedRetired.scope.push({
    id: 'scope-web-only',
    meaning: 'Reused retired ID.',
    status: 'stated',
    basis: ['source-po-offline-shift'],
    reason: null,
  });

  const reusedRes = gradeBehavior({ ...item.fixture_output, updated_intent: reusedRetired }, item);
  assert.equal(reusedRes.pass, false);
  assert.match(reusedRes.reason, /scope-web-only/);
});

test('gradeBehavior rejects forbidden_noise promoted into updated_intent', () => {
  const item = byId('b-casual-tangent-noise');
  const noisyIntent = structuredClone(item.fixture_output.updated_intent);
  noisyIntent.scope.push({
    id: 'scope-repaint-mailbox',
    meaning: 'Remember to repaint the mailbox next weekend.',
    status: 'stated',
    basis: ['source-owner-pickup-cutoff'],
    reason: null,
  });

  const bad = { ...item.fixture_output, updated_intent: noisyIntent };
  const res = gradeBehavior(bad, item);
  assert.equal(res.pass, false);
  assert.match(res.reason, /Forbidden noise/i);
});

test('gradeBehavior rejects software jargon in non-technical user_message', () => {
  const item = byId('c-soft-tradeoff-family');
  for (const jargon of ['JSON', 'schema', 'ontology']) {
    const bad = {
      ...item.fixture_output,
      user_message: `Looking at the ${jargon}, both options fit under your budget.`,
    };
    const res = gradeBehavior(bad, item);
    assert.equal(res.pass, false, `Expected rejection for "${jargon}"`);
    assert.match(res.reason, /jargon/i);
  }
});

test('createSuite fixture mode builds 2 arms and passes all 8 behavior tests', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.deepEqual(
    suite.prompts.map((p) => p.label),
    ['baseline', 'candidate-with-references'],
  );
  assert.equal(suite.tests.length, 8);
  assert.equal(suite.providers.length, 1);

  const provider = suite.providers[0];
  for (const testCase of suite.tests) {
    const response = await provider(null, { vars: testCase.vars });
    const verdict = testCase.assert[0].value(response.output);
    assert.equal(verdict.pass, true, `${testCase.description}: ${verdict.reason}`);
  }
});
