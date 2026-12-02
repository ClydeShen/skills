import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const asset = (name) => fileURLToPath(new URL(`../candidate/harness/assets/${name}`, import.meta.url));
const run = (name, input) =>
  spawnSync(process.execPath, [asset(name)], { input: JSON.stringify(input), encoding: 'utf8' });

test('the status line warns at 75%, and the hook tells the agent once until the share falls', () => {
  const session_id = `test-${randomUUID()}`;
  const status = (used_percentage) => run('context-status.mjs', { session_id, context_window: { used_percentage } });
  const hook = () => run('context-warn.mjs', { session_id, hook_event_name: 'PostToolUse' }).stdout;
  try {
    assert.equal(status(42.7).stdout.trim(), 'context 42%');
    assert.equal(hook(), '');
    assert.match(status(76.2).stdout, /context 76% - stop at a natural point and write the handoff/);
    const told = JSON.parse(hook()).hookSpecificOutput;
    assert.equal(told.hookEventName, 'PostToolUse');
    assert.match(told.additionalContext, /used 76% of its context window/);
    assert.equal(hook(), '');
    status(30);
    assert.equal(hook(), '');
    status(80);
    assert.match(hook(), /used 80%/);
  } finally {
    const file = join(tmpdir(), `context-used-percent-${session_id}.txt`);
    rmSync(file, { force: true });
    rmSync(`${file}.agent-warned`, { force: true });
  }
});

test('missing data gives 0% and no warning', () => {
  assert.equal(run('context-status.mjs', { context_window: { used_percentage: null } }).stdout.trim(), 'context 0%');
  const empty = run('context-warn.mjs', {});
  assert.deepEqual([empty.status, empty.stdout], [0, '']);
});
