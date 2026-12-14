import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cacheWarning, groupResults, majority, pair, parseArgs, signTestP, verdict } from './compare.mjs';

const row = (case_id, prompt_label, success) => ({ case_id, prompt_label, success });

test('sign test matches known exact values', () => {
  assert.equal(signTestP(8, 0), 0.0078125);
  assert.equal(signTestP(0, 8), 0.0078125);
  assert.equal(signTestP(5, 5), 1);
  assert.equal(signTestP(0, 0), 1);
  assert.ok(Math.abs(signTestP(6, 2) - 0.2890625) < 1e-12);
});

test('verdict needs p below alpha and a direction', () => {
  assert.equal(verdict(8, 0), 'a better');
  assert.equal(verdict(0, 8), 'b better');
  assert.equal(verdict(5, 5), 'no evidence');
  assert.equal(verdict(6, 2), 'no evidence');
  assert.equal(verdict(6, 2, 0.3), 'a better');
});

test('majority outcome uses pass rate against one half', () => {
  assert.equal(majority({ passes: 2, runs: 3 }), 'pass');
  assert.equal(majority({ passes: 1, runs: 3 }), 'fail');
  assert.equal(majority({ passes: 1, runs: 2 }), 'tie');
});

test('grouping pools runs and pairing classifies cases', () => {
  const rows = [
    row('both-pass', 'a', true),
    row('both-pass', 'b', true),
    row('both-fail', 'a', false),
    row('both-fail', 'b', false),
    row('a-only', 'a', true),
    row('a-only', 'b', false),
    row('b-only', 'a', false),
    row('b-only', 'b', true),
    row('tie', 'a', true),
    row('tie', 'a', false),
    row('tie', 'b', true),
    row('missing-b', 'a', true),
    row('other', 'c', true),
  ];
  const cases = groupResults(rows, 'a', 'b');
  assert.deepEqual(cases.get('tie').a, { passes: 1, runs: 2 });
  assert.equal(cases.has('other'), false);
  const p = pair(cases);
  assert.equal(p.paired, 5);
  assert.deepEqual(p.bothPass, ['both-pass']);
  assert.deepEqual(p.bothFail, ['both-fail']);
  assert.deepEqual(p.aOnly, ['a-only']);
  assert.deepEqual(p.bOnly, ['b-only']);
  assert.deepEqual(p.ties, ['tie']);
});

test('parseArgs validates labels and alpha', () => {
  const args = parseArgs(['--a', 'x', '--b', 'y', '--alpha', '0.05', 'r.json']);
  assert.deepEqual(args, { alpha: 0.05, files: ['r.json'], a: 'x', b: 'y' });
  assert.throws(() => parseArgs(['--a', 'x', 'r.json']));
  assert.throws(() => parseArgs(['--a', 'x', '--b', 'x', 'r.json']));
});

test('cached answers in either label raise a warning with their counts', () => {
  const fresh = [row('x', 'a', true), row('x', 'b', false)];
  assert.equal(cacheWarning(fresh, 'a', 'b'), null);
  const reused = [row('x', 'a', true), { ...row('x', 'b', true), cached: true }];
  assert.match(cacheWarning(reused, 'a', 'b'), /a 0\/1, b 1\/1/);
});
