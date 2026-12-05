import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../candidate/homeostat/assets/context-window.mjs', import.meta.url));

function withLog(check) {
  const folder = mkdtempSync(join(tmpdir(), 'context-window-'));
  const log = join(folder, 'usage.jsonl');
  const run = (mode, input) =>
    spawnSync(process.execPath, [script, mode], {
      input: JSON.stringify(input),
      encoding: 'utf8',
      env: { ...process.env, AGENT_CONTEXT_LOG: log },
    });
  try {
    check({ run, log, records: () => readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse) });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('the status line warns at 75%, and the agent is warned once until the use falls', () =>
  withLog(({ run }) => {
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

test('the log has one line per change in use, and each warning', () =>
  withLog(({ run, records }) => {
    for (const used_percentage of [10, 10, 20, 20, 80])
      run('status', { session_id: 'A', context_window: { used_percentage } });
    run('warn', { session_id: 'A', hook_event_name: 'UserPromptSubmit' });
    assert.deepEqual(
      records().map(({ session, usedPercent, agentWarnedAt }) => [session, usedPercent ?? `warned ${agentWarnedAt}`]),
      [
        ['A', 10],
        ['A', 20],
        ['A', 80],
        ['A', 'warned 80'],
      ],
    );
    assert.ok(records().every(({ at }) => !Number.isNaN(Date.parse(at))));
  }));

test('prune keeps the last 7 days, and a broken line is skipped', () =>
  withLog(({ run, log, records }) => {
    const old = JSON.stringify({ session: 'old', usedPercent: 50, at: '2020-01-01T00:00:00Z' });
    writeFileSync(log, `${old}\n{broken\n`);
    run('status', { session_id: 'A', context_window: { used_percentage: 5 } });
    assert.equal(readFileSync(log, 'utf8').trim().split('\n').length, 3);
    assert.equal(run('prune', {}).stdout.trim(), 'kept 1 of 2 records from the last 7 days');
    assert.deepEqual(
      records().map(({ session }) => session),
      ['A'],
    );
  }));

test('missing data gives 0% and no warning', () =>
  withLog(({ run }) => {
    assert.equal(run('status', { context_window: { used_percentage: null } }).stdout.trim(), 'context 0%');
    const empty = run('warn', {});
    assert.deepEqual([empty.status, empty.stdout], [0, '']);
  }));
