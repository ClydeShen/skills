import assert from 'node:assert/strict';
import test from 'node:test';
import { gradeSplit } from './suite.mjs';

const link = (ticket, blockedBy, reason = 'needs its result') => ({ ticket, blockedBy, reason });
const grade = (combine, blocks, expected) =>
  gradeSplit(JSON.stringify({ combine, blocks, difference_cause: 'none', explanation: 'A reason.' }), expected).pass;

test('the grader ignores the order of groups and IDs', () => {
  const expected = {
    combine: [
      ['A', 'B'],
      ['C', 'D'],
    ],
    blocks: [],
  };
  assert.equal(
    grade(
      [
        ['D', 'C'],
        ['B', 'A'],
      ],
      [],
      expected,
    ),
    true,
  );
});

test('the grader rejects missing, reversed, extra and unexplained results', () => {
  const blocked = { combine: [], blocks: [['B', 'A']] };
  assert.equal(grade([], [link('B', 'A')], blocked), true);
  assert.equal(grade([], [], blocked), false);
  assert.equal(grade([], [link('A', 'B')], blocked), false);
  assert.equal(grade([], [link('B', 'A'), link('C', 'A')], blocked), false);
  assert.equal(grade([], [link('B', 'A', '')], blocked), false);
  assert.equal(grade([['A', 'B']], [], { combine: [], blocks: [] }), false);
});

test('the grader rejects invalid output', () => {
  const none = { combine: [], blocks: [] };
  for (const output of ['not JSON', 'null', '{}', '{"combine":["A"],"blocks":[]}', '{"combine":[],"blocks":[null]}'])
    assert.equal(gradeSplit(output, none).pass, false, output);
  assert.equal(gradeSplit('{"combine":[],"blocks":[]}', none).pass, false);
});

test('the grader rejects a cause without evidence and a missing cause', () => {
  const result = { combine: [], blocks: [], explanation: 'A reason.' };
  const passes = (difference_cause, expected) =>
    gradeSplit(JSON.stringify({ ...result, difference_cause }), { combine: [], blocks: [], ...expected }).pass;
  assert.equal(passes('unknown', { difference_cause: 'unknown' }), true);
  assert.equal(passes('person', { difference_cause: 'unknown' }), false);
  assert.equal(passes('unknown', {}), false);
  assert.equal(passes(undefined, {}), false);
});

test('the grader checks an expected suggested order and keeps it apart from blocks', () => {
  const expected = { combine: [], blocks: [], after: [['B', 'A']] };
  const run = (blocks, after) =>
    gradeSplit(
      JSON.stringify({ combine: [], blocks, after, difference_cause: 'none', explanation: 'A reason.' }),
      expected,
    ).pass;
  assert.equal(run([], [{ ticket: 'B', after: 'A', reason: 'use the mock' }]), true);
  assert.equal(run([], []), false);
  assert.equal(run([link('B', 'A')], []), false);
  assert.equal(run([], [{ ticket: 'B' }]), false);
});
