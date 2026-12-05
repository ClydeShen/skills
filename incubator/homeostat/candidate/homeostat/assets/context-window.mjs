#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const WARN_AT_PERCENT = 75;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const STATE_FILE = process.env.AGENT_CONTEXT_STATE ?? join(homedir(), '.agents', 'context-window', 'state.json');

// The state holds only the latest value per session: { "<session>": { usedPercent, warned, at } }.
function readState() {
  try {
    const state = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
    return state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  } catch {
    return {};
  }
}
function writeState(state) {
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(state));
}

function showStatus(statusLine) {
  const usedPercent = Math.floor(statusLine.context_window?.used_percentage ?? 0);
  const session = statusLine.session_id;
  if (session) {
    const state = readState();
    const before = JSON.stringify(state);
    for (const [id, entry] of Object.entries(state))
      if (!(Date.now() - Date.parse(entry?.at) < MAX_AGE_MS)) delete state[id];
    const dropped = JSON.stringify(state) !== before;
    if (dropped || state[session]?.usedPercent !== usedPercent) {
      const warned = usedPercent >= WARN_AT_PERCENT && state[session]?.warned === true;
      state[session] = { usedPercent, warned, at: new Date().toISOString() };
      writeState(state);
    }
  }
  const handoffAdvice = usedPercent >= WARN_AT_PERCENT ? ' - stop at a natural point and write the handoff' : '';
  console.log(`context ${usedPercent}%${handoffAdvice}`);
}

function warnAgent(hook) {
  const state = readState();
  const entry = state[hook.session_id];
  if (!entry || !(entry.usedPercent >= WARN_AT_PERCENT) || entry.warned === true) return;
  writeState({ ...state, [hook.session_id]: { ...entry, warned: true } });
  const additionalContext = `This session has used ${entry.usedPercent}% of its context window. Finish the current verified step, write the handoff, and suggest a new session.`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: hook.hook_event_name, additionalContext } }));
}

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  const data = JSON.parse(input || '{}');
  if (process.argv[2] === 'warn') warnAgent(data);
  else showStatus(data);
});
