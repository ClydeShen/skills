#!/usr/bin/env node
// Claude Code hook for UserPromptSubmit or PostToolUse. It tells the agent once when the
// share that context-status.mjs saved reaches WARN, and again after the share falls, such as
// after compaction. It never blocks.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WARN = 75;
let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  const data = JSON.parse(input || '{}');
  if (!data.session_id) return;
  const file = join(tmpdir(), `context-${data.session_id}.txt`);
  const used = existsSync(file) ? Number(readFileSync(file, 'utf8')) : 0;
  const told = `${file}.warned`;
  if (used < WARN) return rmSync(told, { force: true });
  if (existsSync(told)) return;
  writeFileSync(told, '');
  const additionalContext = `This session has used ${used}% of its context window. Finish the current verified step, write the handoff, and suggest a new session.`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: data.hook_event_name, additionalContext } }));
});
