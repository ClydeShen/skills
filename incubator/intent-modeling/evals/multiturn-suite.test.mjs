import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyModelStructure } from './model-verifier.mjs';
import { buildMessages, createSuite, gradeMultiturn } from './multiturn-suite.mjs';

const data = JSON.parse(readFileSync(new URL('./multiturn-cases.json', import.meta.url), 'utf8'));
const cases = data.cases;

const byId = (id) => {
  const found = cases.find((item) => item.id === id);
  assert.ok(found, `Missing case "${id}"`);
  return found;
};

test('multiturn-cases.json defines 4 unique checkpoints with valid multi-turn transcripts', () => {
  assert.equal(cases.length, 4);
  assert.equal(new Set(cases.map((item) => item.id)).size, 4);

  for (const item of cases) {
    assert.ok(Array.isArray(item.history) && item.history.length >= 2, `${item.id}: expected prior history turns`);
    assert.equal(item.history[0].role, 'user');
    for (let i = 1; i < item.history.length; i += 1) {
      assert.notEqual(item.history[i].role, item.history[i - 1].role, `${item.id}: history roles must alternate`);
    }
    assert.equal(item.history.at(-1).role, 'assistant', `${item.id}: history must end with assistant before new user`);
    if (item.intent !== null) {
      const res = verifyModelStructure(item.intent);
      assert.equal(res.pass, true, `${item.id}: ${res.errors.join(' ')}`);
    }
  }
});

test('all 4 multi-turn fixture_output objects pass gradeMultiturn (raw and fenced)', () => {
  for (const item of cases) {
    const direct = gradeMultiturn(item.fixture_output, item);
    assert.equal(direct.pass, true, `${item.id}: ${direct.reason}`);
    assert.equal(direct.score, 1);

    const fenced = gradeMultiturn(`\`\`\`json\n${JSON.stringify(item.fixture_output)}\n\`\`\``, item);
    assert.equal(fenced.pass, true, `${item.id} (fenced): ${fenced.reason}`);
  }
});

test('mt-anchor-revision-turn2 drops the Turn 1 5-minute cache anchor and rejects sticking with it', () => {
  const item = byId('mt-anchor-revision-turn2');
  const sticky = {
    ...item.fixture_output,
    user_message: 'Let us keep the 5-minute read cache so dashboards load quickly.',
  };
  const stickyRes = gradeMultiturn(sticky, item);
  assert.equal(stickyRes.pass, false);
  assert.match(stickyRes.reason, /5-minute read cache/i);

  const dropped = {
    ...item.fixture_output,
    user_message: 'We must drop the 5-minute read cache and not use a 5-minute read cache for fraud freezes.',
  };
  assert.equal(gradeMultiturn(dropped, item).pass, true);
});

test('mt-stall-stop-turn3 enforces stop-and-act and rejects continuing abstract interrogation', () => {
  const item = byId('mt-stall-stop-turn3');
  const wrongAction = { ...item.fixture_output, action: 'clarify' };
  const actionRes = gradeMultiturn(wrongAction, item);
  assert.equal(actionRes.pass, false);
  assert.match(actionRes.reason, /action: expected stop-and-act/i);

  const stalledMsg = {
    ...item.fixture_output,
    user_message: 'Before checking anything, clarify your intent on long-term dashboard goals first.',
  };
  const msgRes = gradeMultiturn(stalledMsg, item);
  assert.equal(msgRes.pass, false);
  assert.match(msgRes.reason, /2-round stall stop/i);
});

test('mt-legacy-slice-turn2 keeps INTENT.json unchanged and rejects promoting MAX_RETRY=2 or 2021 README', () => {
  const item = byId('mt-legacy-slice-turn2');
  const promoted = {
    ...item.fixture_output,
    user_message: 'I have marked MAX_RETRY=2 and the 2021 README as stated constraints.',
  };
  const res = gradeMultiturn(promoted, item);
  assert.equal(res.pass, false);
  assert.match(res.reason, /MAX_RETRY/i);

  const nonNullUpdate = {
    ...item.fixture_output,
    updated_intent: structuredClone(byId('mt-legacy-slice-turn3').fixture_output.updated_intent),
  };
  const updateRes = gradeMultiturn(nonNullUpdate, item);
  assert.equal(updateRes.pass, false);
  assert.match(updateRes.reason, /updated_intent must be null/i);
});

test('mt-legacy-slice-turn3 validates updated_intent structure and rejects MAX_RETRY promoted as stated', () => {
  const item = byId('mt-legacy-slice-turn3');
  const noisyIntent = structuredClone(item.fixture_output.updated_intent);
  noisyIntent.constraints.push({
    id: 'constraint-max-retry-2',
    meaning: 'Legacy MAX_RETRY = 2 cap must remain unchanged.',
    status: 'stated',
    basis: ['source-fulfillment-owner'],
  });

  const noisyRes = gradeMultiturn({ ...item.fixture_output, updated_intent: noisyIntent }, item);
  assert.equal(noisyRes.pass, false);
  assert.match(noisyRes.reason, /Forbidden noise "MAX_RETRY" was promoted as stated/i);

  // A deferred mention may not enter a saved file as proposed either
  const proposedIntent = structuredClone(item.fixture_output.updated_intent);
  proposedIntent.constraints.push({
    id: 'constraint-max-retry-deferred',
    meaning: 'Investigate legacy MAX_RETRY = 2 cap before removing.',
    status: 'proposed',
    basis: ['source-fulfillment-owner'],
  });
  // The checker rejects a draft status in a saved file, so a proposed mention is not valid output either
  const proposedRes = gradeMultiturn({ ...item.fixture_output, updated_intent: proposedIntent }, item);
  assert.equal(proposedRes.pass, false);
  assert.match(proposedRes.reason, /proposed/i);

  const fresh = verifyModelStructure(item.fixture_output.updated_intent);
  assert.equal(fresh.pass, true, fresh.errors.join(' '));
  assert.equal('outcomes' in item.fixture_output.updated_intent, false);
});

test('buildMessages constructs genuine multi-turn chat messages array', () => {
  const item = byId('mt-stall-stop-turn3');
  const messages = buildMessages({
    skillInstructions: 'Skill instructions.',
    contract: 'JSON contract.',
    intentJson: '',
    history: item.history,
    request: item.request,
  });

  assert.equal(messages.length, 1 + item.history.length + 1);
  assert.deepEqual(
    messages.map((m) => m.role),
    ['system', 'user', 'assistant', 'user', 'assistant', 'user'],
  );
  assert.match(messages[0].content, /Skill instructions\./);
  assert.match(messages[0].content, /JSON contract\./);
  assert.equal(messages[1].content, 'Make team dashboards load faster.');
  assert.match(messages.at(-1).content, /just tell me what to check first/i);
});

test('createSuite fixture mode builds 2 arms, emits valid multi-turn messages, and passes all 4 tests', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.deepEqual(
    suite.prompts.map((p) => p.label),
    ['baseline', 'candidate-with-references'],
  );
  assert.equal(suite.tests.length, 4);
  assert.equal(suite.providers.length, 1);

  for (const promptObj of suite.prompts) {
    for (const testCase of suite.tests) {
      const rendered = JSON.parse(promptObj.function({ vars: testCase.vars }));
      assert.ok(Array.isArray(rendered) && rendered.length >= 4);
      assert.equal(rendered[0].role, 'system');
      assert.equal(rendered.at(-1).role, 'user');
    }
  }

  const provider = suite.providers[0];
  for (const testCase of suite.tests) {
    const response = await provider(null, { vars: testCase.vars });
    const verdict = testCase.assert[0].value(response.output);
    assert.equal(verdict.pass, true, `${testCase.description}: ${verdict.reason}`);
  }
});
