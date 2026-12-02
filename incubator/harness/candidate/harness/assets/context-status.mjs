#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WARN_AT_PERCENT = 75;
const usedShareFile = (sessionId) => join(tmpdir(), `context-used-percent-${sessionId}.txt`);

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  const statusLine = JSON.parse(input || '{}');
  const usedPercent = Math.floor(statusLine.context_window?.used_percentage ?? 0);
  if (statusLine.session_id) writeFileSync(usedShareFile(statusLine.session_id), String(usedPercent));
  const handoffAdvice = usedPercent >= WARN_AT_PERCENT ? ' - stop at a natural point and write the handoff' : '';
  console.log(`context ${usedPercent}%${handoffAdvice}`);
});
