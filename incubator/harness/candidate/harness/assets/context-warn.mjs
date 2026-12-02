#!/usr/bin/env node
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WARN_AT_PERCENT = 75;
const usedShareFile = (sessionId) => join(tmpdir(), `context-used-percent-${sessionId}.txt`);

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  const hook = JSON.parse(input || '{}');
  if (!hook.session_id) return;
  const usedFile = usedShareFile(hook.session_id);
  const agentWarnedFile = `${usedFile}.agent-warned`;
  const usedPercent = existsSync(usedFile) ? Number(readFileSync(usedFile, 'utf8')) : 0;
  if (usedPercent < WARN_AT_PERCENT) return rmSync(agentWarnedFile, { force: true });
  if (existsSync(agentWarnedFile)) return;
  writeFileSync(agentWarnedFile, '');
  const additionalContext = `This session has used ${usedPercent}% of its context window. Finish the current verified step, write the handoff, and suggest a new session.`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: hook.hook_event_name, additionalContext } }));
});
