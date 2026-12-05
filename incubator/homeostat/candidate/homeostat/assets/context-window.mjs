#!/usr/bin/env node
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const WARN_AT_PERCENT = 75;
const USAGE_LOG = process.env.AGENT_CONTEXT_LOG ?? join(homedir(), '.agents', 'context-window', 'usage.jsonl');
const KEEP_DAYS = 7;

const parseLine = (line) => {
  try {
    return [JSON.parse(line)];
  } catch {
    return [];
  }
};
const readLog = () => (existsSync(USAGE_LOG) ? readFileSync(USAGE_LOG, 'utf8').split('\n').flatMap(parseLine) : []);
const toLines = (records) => records.map((record) => `${JSON.stringify(record)}\n`).join('');
const append = (record) => {
  mkdirSync(dirname(USAGE_LOG), { recursive: true });
  appendFileSync(USAGE_LOG, toLines([{ ...record, at: new Date().toISOString() }]));
};
const sessionRecords = (records, session) => records.filter((record) => record.session === session);
const lastUsedPercent = (records) => records.findLast((record) => 'usedPercent' in record)?.usedPercent;

function pruneOldSessions() {
  const records = readLog();
  const keepSince = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  const kept = records.filter((record) => Date.parse(record.at) >= keepSince);
  if (existsSync(USAGE_LOG)) writeFileSync(USAGE_LOG, toLines(kept));
  console.log(`kept ${kept.length} of ${records.length} records from the last ${KEEP_DAYS} days`);
}

function agentWarnedSinceUseFell(records) {
  for (const record of [...records].reverse()) {
    if ('agentWarnedAt' in record) return true;
    if (record.usedPercent < WARN_AT_PERCENT) return false;
  }
  return false;
}

function showStatus(statusLine) {
  const usedPercent = Math.floor(statusLine.context_window?.used_percentage ?? 0);
  const session = statusLine.session_id;
  if (session) {
    const records = readLog();
    if (lastUsedPercent(sessionRecords(records, session)) !== usedPercent) append({ session, usedPercent });
  }
  const handoffAdvice = usedPercent >= WARN_AT_PERCENT ? ' - stop at a natural point and write the handoff' : '';
  console.log(`context ${usedPercent}%${handoffAdvice}`);
}

function warnAgent(hook) {
  const session = hook.session_id;
  if (!session) return;
  const records = sessionRecords(readLog(), session);
  const usedPercent = lastUsedPercent(records) ?? 0;
  if (usedPercent < WARN_AT_PERCENT || agentWarnedSinceUseFell(records)) return;
  append({ session, agentWarnedAt: usedPercent });
  const additionalContext = `This session has used ${usedPercent}% of its context window. Finish the current verified step, write the handoff, and suggest a new session.`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: hook.hook_event_name, additionalContext } }));
}

let input = '';
const mode = process.argv[2];
if (mode === 'prune') pruneOldSessions();
else {
  process.stdin.on('data', (chunk) => (input += chunk));
  process.stdin.on('end', () => {
    const data = JSON.parse(input || '{}');
    if (mode === 'warn') warnAgent(data);
    else showStatus(data);
  });
}
