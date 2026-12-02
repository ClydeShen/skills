import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, plan, render } from '../candidate/to-epic/scripts/order.mjs';

const script = fileURLToPath(new URL('../candidate/to-epic/scripts/order.mjs', import.meta.url));
const ticket = (id, blockedBy = [], extra = {}) => ({
  id,
  title: `Ticket ${id}`,
  state: 'open',
  blockedBy: blockedBy.map((blocker) => ({ id: blocker, reason: 'needs its result' })),
  ...extra,
});
const load = (...tickets) => parse({ tickets });
const order = (...tickets) => plan(load(...tickets));

test('the smallest write and read comes first, then independent work runs together', () => {
  const result = order(ticket('T3', ['T1']), ticket('T1'), ticket('T2', ['T1']));
  assert.deepEqual(result.steps, [['T1'], ['T3', 'T2']]);
  assert.deepEqual([result.loops, result.unscheduled, result.warnings], [[], [], []]);
});

test('a changed dependency or priority gives a new order without changing the other choices', () => {
  const conflict = { conflicts: ['B'] };
  assert.deepEqual(order(ticket('A', [], conflict), ticket('B')).steps, [['A'], ['B']]);
  assert.deepEqual(order(ticket('A', [], conflict), ticket('B', [], { priority: 1 })).steps, [['B'], ['A']]);
  assert.deepEqual(order(ticket('A', ['B']), ticket('B')).steps, [['B'], ['A']]);
});

test('a blocker is as urgent as the work that waits for it', () => {
  const result = order(
    ticket('A', [], { conflicts: ['B'], priority: 2 }),
    ticket('B'),
    ticket('C', ['B'], { priority: 1 }),
  );
  assert.deepEqual(result.steps, [['B'], ['C', 'A']]);
});

test('priority does not move work ahead of its blocker', () => {
  const result = order(ticket('A'), ticket('B', ['A'], { priority: 1 }), ticket('C', [], { priority: 2 }));
  assert.deepEqual(result.steps, [['A', 'C'], ['B']]);
});

test('a suggested order never blocks, but decides which conflicting ticket goes first', () => {
  const after = (id, extra = {}) => ({ after: [{ id, reason: 'can use a fake until it is done' }], ...extra });
  assert.deepEqual(order(ticket('A'), ticket('B', [], after('A'))).steps, [['A', 'B']]);
  assert.deepEqual(order(ticket('B', [], after('A', { conflicts: ['A'] })), ticket('A')).steps, [['A'], ['B']]);
  const looped = order(ticket('A', [], after('B')), ticket('B', [], after('A')));
  assert.deepEqual([looped.loops, looped.steps], [[], [['A', 'B']]]);
  const priority = order(
    ticket('A', [], { conflicts: ['B'] }),
    ticket('B'),
    ticket('C', [], after('B', { priority: 1 })),
  );
  assert.deepEqual(priority.steps, [['B', 'C'], ['A']]);
});

test('the generated section draws a suggested order as a dashed arrow with its kind and reason', () => {
  const tickets = load(
    ticket('A'),
    ticket('B', ['A']),
    ticket('C', [], { after: [{ id: 'A', reason: 'use the contract' }] }),
  );
  const output = render(tickets, plan(tickets));
  assert.match(output, /n0 ==> n1/);
  assert.match(output, /n0 -\.-> n2/);
  assert.match(output, /\| B \| A \| blocks \| needs its result \|/);
  assert.match(output, /\| C \| A \| suggested order \| use the contract \|/);
});

test('work that must run alone has its own step', () => {
  assert.deepEqual(order(ticket('A'), ticket('B', [], { alone: true }), ticket('C')).steps, [['A', 'C'], ['B']]);
});

test('loops do not stop unrelated work', () => {
  const result = order(ticket('A', ['B']), ticket('B', ['A']), ticket('C', ['B']), ticket('D'), ticket('E', ['E']));
  assert.deepEqual(result.loops, [['A', 'B'], ['E']]);
  assert.deepEqual(result.steps, [['D']]);
  assert.deepEqual(
    result.unscheduled.map(({ id, cause }) => [id, cause]),
    [
      ['A', 'loop'],
      ['B', 'loop'],
      ['C', 'loop'],
      ['E', 'loop'],
    ],
  );
});

test('a closed ticket breaks a loop, and closed work does not block', () => {
  const result = order(ticket('A', ['B'], { state: 'closed' }), ticket('B', ['A']));
  assert.deepEqual([result.loops, result.steps], [[], [['B']]]);
});

test('open work outside the epic blocks, but is not scheduled', () => {
  const waiting = order(ticket('A', ['X']), ticket('B', ['A']), ticket('X', [], { external: true }));
  assert.deepEqual(waiting.steps, []);
  assert.deepEqual(waiting.unscheduled, [
    { id: 'A', cause: 'external', waitsFor: ['X'] },
    { id: 'B', cause: 'external', waitsFor: ['X'] },
  ]);
  const closed = order(ticket('A', ['X']), ticket('X', [], { external: true, state: 'closed' }));
  assert.deepEqual(closed.steps, [['A']]);
});

test('conflicting work does not start while other work is in progress', () => {
  const running = { state: 'in-progress' };
  const result = order(ticket('A', [], { priority: 1, conflicts: ['B'] }), ticket('B', [], running), ticket('C'));
  assert.deepEqual(result.steps, [['B', 'C'], ['A']]);

  const stuck = order(ticket('A', ['B'], running), ticket('B', [], { conflicts: ['A'] }), ticket('C'));
  assert.deepEqual(stuck.steps, [['C']]);
  assert.deepEqual(
    stuck.unscheduled.map(({ cause }) => cause),
    ['running', 'running'],
  );
  assert.match(stuck.warnings.join(), /A is in progress, but these blockers are open: B/);

  const both = order(ticket('A', [], { ...running, conflicts: ['B'] }), ticket('B', [], running));
  assert.match(both.warnings.join(), /A and B are in progress but should not run together/);
});

test('work in progress outside the epic holds conflicting tickets and the work that needs them', () => {
  const outside = (state) => ticket('X', [], { external: true, state });
  const conflict = { conflicts: ['X'] };
  const held = order(ticket('A', [], conflict), ticket('B', ['A']), ticket('C'), outside('in-progress'));
  assert.deepEqual(held.steps, [['C']]);
  assert.deepEqual(held.unscheduled, [
    { id: 'A', cause: 'external-conflict', waitsFor: ['X'] },
    { id: 'B', cause: 'external-conflict', waitsFor: ['X'] },
  ]);
  for (const state of ['open', 'closed'])
    assert.deepEqual(order(ticket('A', [], conflict), outside(state)).steps, [['A']], state);

  const reversed = order(ticket('A'), { ...outside('in-progress'), conflicts: ['A'] });
  assert.equal(reversed.unscheduled[0].cause, 'external-conflict');
  const alone = order(ticket('A', [], { alone: true }), outside('in-progress'));
  assert.equal(alone.unscheduled[0].cause, 'external-conflict');

  const both = order(ticket('A', [], { ...conflict, state: 'in-progress' }), outside('in-progress'));
  assert.deepEqual(both.steps, [['A']]);
  assert.match(both.warnings.join(), /A and X are in progress but should not run together/);
});

test('the generated section shows known outside conflicts and limits its claims', () => {
  const show = (state) => {
    const tickets = load(ticket('A', [], { conflicts: ['X'] }), ticket('X', [], { external: true, state }));
    return render(tickets, plan(tickets));
  };
  assert.match(show('in-progress'), /A waits because it, .*outside this epic: X\./);
  for (const state of ['in-progress', 'open']) assert.match(show(state), /^- A and X$/m, state);
  assert.doesNotMatch(show('closed'), /Do not run together/);
  assert.match(show('open'), /Check the live state, including work outside this epic/);
  assert.match(show('open'), /Change dependencies and priorities in the tracker/);
  assert.doesNotMatch(show('open'), /can start now|can run together/);
});

test('invalid input is rejected', () => {
  const invalid = [
    [{}, /non-empty list/],
    [{ tickets: [null] }, /text id/],
    [{ tickets: [ticket('A'), ticket('A')] }, /duplicate ticket/],
    [{ tickets: [ticket('A', [], { state: 'done' })] }, /state must be/],
    [{ tickets: [ticket('A', ['B'])] }, /unknown ticket B/],
    [{ tickets: [ticket('A', [], { conflicts: ['A'] })] }, /conflict with itself/],
    [{ tickets: [ticket('A', ['B', 'B']), ticket('B')] }, /duplicate blocker/],
    [{ tickets: [ticket('A', [], { priority: 'high' })] }, /priority must be/],
    [{ tickets: [ticket('A', [], { alone: 'yes' })] }, /true or false/],
    [{ tickets: [ticket('A', ['B'], { after: [{ id: 'B' }] }), ticket('B')] }, /both in blockedBy and in after/],
    [{ tickets: [ticket('A', [], { after: [{ id: 'A' }] })] }, /after itself/],
    [{ tickets: [ticket('A', [], { after: [{ id: 'C' }] })] }, /unknown ticket C/],
    [{ tickets: [ticket('A', [], { after: 'B' })] }, /must be lists/],
  ];
  for (const [input, message] of invalid) assert.throws(() => parse(input), message);
});

test('ticket text cannot break the generated section', () => {
  const tickets = load(
    ticket('#1', [], { title: 'Read "C#" <!-- to-epic:end -->\n```' }),
    ticket('#2', [], { blockedBy: [{ id: '#1', reason: 'a | b\n<!-- to-epic:end -->' }] }),
    ticket('#3', [], { blockedBy: [{ id: '#1' }] }),
  );
  const output = render(tickets, plan(tickets));
  assert.equal(output.match(/<!-- to-epic:start -->/g).length, 1);
  assert.equal(output.match(/<!-- to-epic:end -->/g).length, 1);
  assert.equal(output.match(/^```/gm).length, 2);
  assert.match(output, /n0\["#35;1 Read #quot;C#35;#quot; #lt;!-- to-epic:end --#gt; #96;#96;#96;"\]/);
  assert.match(output, /\| #2 \| #1 \| blocks \| a \\\| b &lt;!-- to-epic:end --> \|/);
  assert.match(output, /\| #3 \| #1 \| blocks \| Not recorded \|/);
  assert.match(output, /n0 ==> n1/);
});

test('a finished epic has no steps', () => {
  const tickets = load(ticket('A', [], { state: 'closed' }));
  assert.match(render(tickets, plan(tickets)), /All tickets are closed\./);
});

test('the command prints the section and reports results through its exit code', () => {
  const folder = mkdtempSync(path.join(os.tmpdir(), 'to-epic-'));
  const run = (content) => {
    const file = path.join(folder, 'tickets.json');
    writeFileSync(file, content);
    return spawnSync(process.execPath, [script, file], { encoding: 'utf8' });
  };
  try {
    const valid = run(`﻿${JSON.stringify({ tickets: [ticket('A')] })}`);
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /^<!-- to-epic:start -->/);
    const loop = run(JSON.stringify({ tickets: [ticket('A', ['A']), ticket('B')] }));
    assert.equal(loop.status, 1);
    assert.match(loop.stdout, /Dependency loop: A\./);
    assert.match(loop.stdout, /\| 1 \| B \|/);
    assert.equal(run('{').status, 2);
    assert.equal(spawnSync(process.execPath, [script]).status, 2);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
