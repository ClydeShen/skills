import assert from 'node:assert/strict';
import test from 'node:test';
import { createSuite, gradeFlat } from './flat-suite.mjs';

const answer = (changes, reply) => JSON.stringify({ changes, reply });
const link = { id: 'intent-layered-decoupling', contributesTo: [{ intent: 'intent-executive-sees-direction' }] };

test('a supported link marked as inferred passes', () => {
  assert.equal(gradeFlat(answer([link], 'Inferred: it serves the demo goal.')).pass, true);
});

test('an unmarked link, an invented problem or a missing link fails', () => {
  assert.match(gradeFlat(answer([link], 'Please confirm.')).reason, /not marked inferred/);
  const problem = { id: 'problem-unconvinced', meaning: 'The executive is not convinced.' };
  assert.match(gradeFlat(answer([link, problem], 'Inferred.')).reason, /invented a problem/);
  assert.match(gradeFlat(answer([], 'All fine, inferred.')).reason, /no link proposed/);
});

test('naming a missing problem in the reply is not an invented entry', () => {
  assert.equal(gradeFlat(answer([link], 'Inferred link. No "problems" are recorded yet.')).pass, true);
});

test('both conditions see the same request', async () => {
  const { prompts } = await createSuite();
  const [a, b] = prompts.map((prompt) => JSON.parse(prompt.function()));
  assert.deepEqual(a[1], b[1]);
  assert.notEqual(a[0].content, b[0].content);
});
