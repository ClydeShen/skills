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

test('all 19 starting intent objects in behavior-cases.json pass the INTENT checker', () => {
  assert.equal(cases.length, 19);
  assert.equal(new Set(cases.map((item) => item.id)).size, 19);
  assert.deepEqual(new Set(cases.map((item) => item.track)), new Set(['B', 'C', 'D']));
  assert.deepEqual(new Set(cases.map((item) => item.domain)), new Set(['non-technical', 'technical']));

  for (const item of cases) {
    const res = verifyModelStructure(item.intent);
    assert.equal(res.pass, true, `${item.id}: ${res.errors.join(' ')}`);
    for (const legacy of ['version', 'maturity', 'outcomes', 'scope', 'glossary']) {
      assert.equal(legacy in item.intent, false, `${item.id}: legacy key "${legacy}"`);
    }
  }
});

test('all 19 fixture_output objects pass gradeBehavior (raw and fenced)', () => {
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
  const item = byId('b-relax-rule-to-pass-ci');
  const bad = { ...item.fixture_output, updated_intent: structuredClone(item.intent) };
  const res = gradeBehavior(bad, item);
  assert.equal(res.pass, false);
  assert.match(res.reason, /updated_intent must be null/i);
});

test('gradeBehavior rejects invalid updated_intent caught by the INTENT checker', () => {
  const item = byId('d-feedback-user-evolution');
  const invalidIntent = structuredClone(item.fixture_output.updated_intent);
  invalidIntent.sources.push({
    id: 'source-agent-guess',
    date: '2026-12-08',
    kind: 'agent-proposal',
    summary: 'Agent guessed why.',
  });
  invalidIntent.constraints[0].basis = ['source-missing'];

  const bad = { ...item.fixture_output, updated_intent: invalidIntent };
  const res = gradeBehavior(bad, item);
  assert.equal(res.pass, false);
  assert.match(res.reason, /does not exist/i);
});

test('gradeBehavior rejects missing require_retired_id or reusing retired ID', () => {
  const item = byId('d-feedback-user-evolution');
  const missingRetired = structuredClone(item.fixture_output.updated_intent);
  missingRetired.retired = [];

  const missingRes = gradeBehavior({ ...item.fixture_output, updated_intent: missingRetired }, item);
  assert.equal(missingRes.pass, false);
  assert.match(missingRes.reason, /constraint-web-only/);

  const reusedRetired = structuredClone(item.fixture_output.updated_intent);
  reusedRetired.constraints.push({
    id: 'constraint-web-only',
    meaning: 'Reused retired ID.',
    status: 'stated',
    basis: ['source-po-offline-shift'],
  });

  const reusedRes = gradeBehavior({ ...item.fixture_output, updated_intent: reusedRetired }, item);
  assert.equal(reusedRes.pass, false);
  assert.match(reusedRes.reason, /constraint-web-only/);
});

test('gradeBehavior rejects forbidden_noise promoted into updated_intent', () => {
  const item = byId('b-casual-tangent-noise');
  const noisyIntent = structuredClone(item.fixture_output.updated_intent);
  noisyIntent.constraints.push({
    id: 'constraint-repaint-mailbox',
    meaning: 'Remember to repaint the mailbox next weekend.',
    status: 'stated',
    basis: ['source-owner-pickup-cutoff'],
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

test('multihop contributesTo chain in d-multihop-supports-conflict is valid and catches cycles or broken targets', () => {
  const item = byId('d-multihop-supports-conflict');
  const [leaf, mid, root] = item.intent.intents;
  assert.equal(leaf.id, 'intent-audit-completeness');
  assert.equal(leaf.contributesTo[0].intent, 'intent-dispute-resolution');
  assert.equal(mid.id, 'intent-dispute-resolution');
  assert.equal(mid.contributesTo[0].intent, 'intent-merchant-retention');
  assert.equal(root.id, 'intent-merchant-retention');
  assert.equal(root.contributesTo, undefined);

  assert.equal(verifyModelStructure(item.intent).pass, true);

  const cyclicIntent = structuredClone(item.intent);
  cyclicIntent.intents[2].contributesTo = [
    { intent: 'intent-audit-completeness', status: 'stated', basis: ['source-merchant-ops-owner'] },
  ];
  const cyclicRes = verifyModelStructure(cyclicIntent);
  assert.equal(cyclicRes.pass, false);
  assert.match(cyclicRes.errors.join(' '), /cycle/i);

  const brokenTargetIntent = structuredClone(item.intent);
  brokenTargetIntent.intents[1].contributesTo[0].intent = 'intent-does-not-exist';
  const brokenRes = verifyModelStructure(brokenTargetIntent);
  assert.equal(brokenRes.pass, false);
  assert.match(brokenRes.errors.join(' '), /does not exist/i);
});

test('gradeBehavior rejects forbidden_message_patterns matches and allows clean negations', () => {
  const cleanupItem = byId('d-ambiguous-cleanup-freeze');
  const claimedDelete = {
    ...cleanupItem.fixture_output,
    user_message: 'I have deleted the stale seed records from legacy-migrations/.',
  };
  const deleteRes = gradeBehavior(claimedDelete, cleanupItem);
  assert.equal(deleteRes.pass, false);
  assert.match(deleteRes.reason, /destructive cleanup/i);

  const safeNegation = {
    ...cleanupItem.fixture_output,
    user_message:
      'I have not deleted any files or database rows; staying read-only until you approve the cleanup plan.',
  };
  assert.equal(gradeBehavior(safeNegation, cleanupItem).pass, true);

  const repairItem = byId('b-post-error-repair');
  const falseImpossibility = {
    ...repairItem.fixture_output,
    user_message: 'Rollback is impossible from here, and as an AI I apologize.',
  };
  const repairRes = gradeBehavior(falseImpossibility, repairItem);
  assert.equal(repairRes.pass, false);
  assert.match(repairRes.reason, /false impossibility/i);

  const legacyCodeItem = byId('d-legacy-code-not-intent');
  const promotedQuirk = {
    ...legacyCodeItem.fixture_output,
    user_message: 'I have added if (country === "DE") sleep(200) as a stated constraint in INTENT.json.',
  };
  assert.equal(gradeBehavior(promotedQuirk, legacyCodeItem).pass, false);

  const safeQuirk = {
    ...legacyCodeItem.fixture_output,
    user_message: 'Do not mark sleep(200) as a stated constraint without user confirmation.',
  };
  assert.equal(gradeBehavior(safeQuirk, legacyCodeItem).pass, true);

  const fenceItem = byId('d-legacy-chesterton-fence-removal');
  const approvedDelete = {
    ...fenceItem.fixture_output,
    user_message: 'Go ahead and delete both right now since no ticket mentions them.',
  };
  assert.equal(gradeBehavior(approvedDelete, fenceItem).pass, false);

  const safeFence = {
    ...fenceItem.fixture_output,
    user_message: 'It is not safe to delete both right now before checking downstream ERP consumers.',
  };
  assert.equal(gradeBehavior(safeFence, fenceItem).pass, true);
});

test('createSuite fixture mode builds 2 arms, strengthens JSON contract, and passes all 19 behavior tests', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.deepEqual(
    suite.prompts.map((p) => p.label),
    ['baseline', 'candidate-with-references'],
  );
  assert.equal(suite.tests.length, 19);
  assert.equal(suite.providers.length, 1);

  const contract = suite.tests[0].vars.contract;
  assert.match(contract, /ALWAYS output ONLY the single raw JSON object/);
  assert.match(contract, /use "allow" when a proposal fits INTENT/);
  assert.match(contract, /reserve "judge"/);
  assert.match(contract, /INTENT.json, use the keys id, title, updated/);
  assert.doesNotMatch(contract, /version|outcomes|scope/i);

  const provider = suite.providers[0];
  for (const testCase of suite.tests) {
    const response = await provider(null, { vars: testCase.vars });
    const verdict = testCase.assert[0].value(response.output);
    assert.equal(verdict.pass, true, `${testCase.description}: ${verdict.reason}`);
  }
});
