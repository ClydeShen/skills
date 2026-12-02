#!/usr/bin/env node
// Status line for Claude Code and Antigravity CLI: shows context use and warns at a set share.
// It also saves the share for context-warn.mjs. Change WARN to the project's value.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WARN = 75;
let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  const data = JSON.parse(input || '{}');
  const used = Math.floor(data.context_window?.used_percentage ?? 0);
  if (data.session_id) writeFileSync(join(tmpdir(), `context-${data.session_id}.txt`), String(used));
  const note = used >= WARN ? ' - stop at a natural point and write the handoff' : '';
  console.log(`context ${used}%${note}`);
});
