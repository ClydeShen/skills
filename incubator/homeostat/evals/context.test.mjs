import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../candidate/homeostat/assets/context-window.mjs', import.meta.url));

function withState(check) {
  const folder = mkdtempSync(join(tmpdir(), 'context-window-'));
  const state = join(folder, 'state.json');
  const run = (mode, input) =>
    spawnSync(process.execPath, [script, mode], {
      input: JSON.stringify(input),
      encoding: 'utf8',
      env: { ...process.env, AGENT_CONTEXT_STATE: state },
    });
  try {
    check({ run, state, read: () => JSON.parse(readFileSync(state, 'utf8')) });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('the status line warns at 75%, and the agent is warned once until the use falls', () =>
  withState(({ run }) => {
    const status = (used_percentage, session_id = 'A') =>
      run('status', { session_id, context_window: { used_percentage } }).stdout.trim();
    const warn = (session_id = 'A') => run('warn', { session_id, hook_event_name: 'PostToolUse' }).stdout;

    assert.equal(status(42.7), 'context 42%');
    assert.equal(warn(), '');
    assert.equal(status(76.2), 'context 76% - stop at a natural point and write the handoff');
    const told = JSON.parse(warn()).hookSpecificOutput;
    assert.deepEqual(told.hookEventName, 'PostToolUse');
    assert.match(told.additionalContext, /used 76% of its context window/);
    assert.equal(warn(), '');
    status(30);
    assert.equal(warn(), '');
    status(80);
    assert.match(warn(), /used 80%/);
    status(10, 'B');
    assert.equal(warn('B'), '');
  }));

test('the state keeps only the latest value per session', () =>
  withState(({ run, read }) => {
    for (const used_percentage of [10, 20, 80]) run('status', { session_id: 'A', context_window: { used_percentage } });
    run('status', { session_id: 'B', context_window: { used_percentage: 5 } });
    run('warn', { session_id: 'A', hook_event_name: 'UserPromptSubmit' });
    const state = read();
    assert.deepEqual(Object.keys(state).sort(), ['A', 'B']);
    assert.deepEqual([state.A.usedPercent, state.A.warned, state.B.usedPercent, state.B.warned], [80, true, 5, false]);
    assert.ok(Object.values(state).every(({ at }) => !Number.isNaN(Date.parse(at))));
  }));

test('a session older than 24 hours is dropped on the next status write, and a broken file counts as empty', () =>
  withState(({ run, state, read }) => {
    writeFileSync(state, JSON.stringify({ old: { usedPercent: 50, warned: false, at: '2020-01-01T00:00:00Z' } }));
    run('status', { session_id: 'A', context_window: { used_percentage: 5 } });
    assert.deepEqual(Object.keys(read()), ['A']);
    writeFileSync(state, '{broken');
    assert.equal(run('warn', { session_id: 'A' }).stdout, '');
    run('status', { session_id: 'A', context_window: { used_percentage: 6 } });
    assert.deepEqual(Object.keys(read()), ['A']);
  }));

test('missing data gives 0% and no warning', () =>
  withState(({ run }) => {
    assert.equal(run('status', { context_window: { used_percentage: null } }).stdout.trim(), 'context 0%');
    const empty = run('warn', {});
    assert.deepEqual([empty.status, empty.stdout], [0, '']);
  }));
