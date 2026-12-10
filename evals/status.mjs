import { existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { formatPromptSummary, readResultsJsonl, resolveManifestPath } from './manifest.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const defaultRunsDir = resolve(root, 'evals/.local/runs');

export function parseStatusArgs(args) {
  const options = { run: null };
  for (let i = 0; i < args.length; i += 2) {
    if (args[i] !== '--run' || !args[i + 1] || args[i + 1].startsWith('--')) {
      throw new Error('Usage: npm run eval:status -- [--run run-id-or-manifest]');
    }
    options.run = args[i + 1];
  }
  return options;
}

export function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

export function formatDuration(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return 'n/a';
  if (ms < 0) return '0ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${(ms / 1000).toFixed(1)}s`;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export async function findLatestManifest(runsDir = defaultRunsDir) {
  if (!existsSync(runsDir)) return null;
  const entries = await readdir(runsDir, { withFileTypes: true });
  let latestPath = null;
  let latestTime = -1;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const manifestPath = resolve(runsDir, entry.name, 'manifest.json');
    if (!existsSync(manifestPath)) continue;
    let timestamp = 0;
    try {
      const data = JSON.parse(await readFile(manifestPath, 'utf8'));
      const parsed = Date.parse(data.updated_at || data.started_at || '');
      if (Number.isFinite(parsed)) timestamp = parsed;
    } catch {
      // Fall back to file mtime if manifest is unreadable.
    }
    if (!timestamp) {
      const info = await stat(manifestPath);
      timestamp = info.mtimeMs;
    }
    if (timestamp > latestTime) {
      latestTime = timestamp;
      latestPath = manifestPath;
    }
  }
  return latestPath;
}

function targetLabel(fingerprint = {}) {
  if (fingerprint.model) return fingerprint.model;
  if (Array.isArray(fingerprint.suite_providers) && fingerprint.suite_providers.length) {
    return fingerprint.suite_providers.join(', ');
  }
  return fingerprint.mode === 'fixture' ? 'fixture (synthetic)' : 'unknown';
}

function currentUnitLabel(current) {
  if (!current) return null;
  const parts = [current.unit_key];
  if (current.case_id) parts.push(`case=${current.case_id}`);
  if (current.prompt_label) parts.push(`prompt=${current.prompt_label}`);
  if (current.provider_label) parts.push(`provider=${current.provider_label}`);
  if (current.attempt && current.attempt > 1) parts.push(`attempt=${current.attempt}`);
  return parts.join(' ');
}

export function formatStatus(manifest, { isAlive = isPidAlive, results = [] } = {}) {
  const fp = manifest.fingerprint ?? {};
  const total = manifest.total ?? 0;
  const completed = manifest.completed ?? 0;
  const pending = manifest.pending ?? Math.max(0, total - completed);
  const pct = total > 0 ? Math.round((completed / total) * 100) : 100;
  const active = manifest.status === 'starting' || manifest.status === 'in_progress';
  const stale = active && manifest.pid != null && !isAlive(manifest.pid);

  let statusLine = manifest.status ?? 'unknown';
  if (stale) {
    statusLine = `${manifest.status} (unexpectedly interrupted — PID ${manifest.pid} is not running; resume with --resume ${manifest.run_id})`;
  } else if (active && manifest.pid != null) {
    statusLine = `${manifest.status} (PID ${manifest.pid})`;
  }

  const lines = [
    `Run ID:     ${manifest.run_id}`,
    `Status:     ${statusLine}`,
    `Suite:      ${fp.suite ?? 'unknown'} (${fp.mode ?? 'unknown'}${fp.case_filter ? `, case=${fp.case_filter}` : ''}${fp.tier_filter ? `, tier=${fp.tier_filter}` : ''}${fp.prompt_filter ? `, prompt=${fp.prompt_filter}` : ''})`,
    `Target:     ${targetLabel(fp)}`,
    `Progress:   ${completed}/${total} (${pct}%)`,
    `Results:    ${manifest.passed ?? 0} passed, ${manifest.failed ?? 0} failed, ${manifest.timeouts ?? 0} timeouts, ${manifest.errors ?? 0} errors, ${pending} pending`,
    `Latency:    ${formatDuration(manifest.mean_latency_ms)}`,
    `ETA:        ${stale ? 'n/a (interrupted)' : formatDuration(manifest.eta_ms)}`,
    `Updated:    ${manifest.updated_at ?? 'n/a'}`,
  ];

  const currentLabel = !stale && active ? currentUnitLabel(manifest.current_unit) : null;
  if (currentLabel) lines.push(`Current:    ${currentLabel}`);
  if (manifest.ended_at) lines.push(`Ended:      ${manifest.ended_at}`);
  if (manifest.termination_reason) lines.push(`Reason:     ${manifest.termination_reason}`);
  if (manifest.resumed_count > 0) {
    lines.push(`Resumed:    ${manifest.resumed_count} (last: ${manifest.last_resumed_at ?? 'n/a'})`);
  }
  if (manifest.report_file) lines.push(`Report:     ${manifest.report_file}`);
  const statusText = lines.join('\n');
  if (results.length > 0) {
    const promptSummary = formatPromptSummary(results);
    if (promptSummary) return `${statusText}\n${promptSummary}`;
  }
  return statusText;
}

async function main() {
  const { run } = parseStatusArgs(process.argv.slice(2));
  const manifestPath = run ? resolveManifestPath(run, defaultRunsDir) : await findLatestManifest(defaultRunsDir);
  if (!manifestPath) {
    throw new Error('No evaluation runs found in evals/.local/runs.');
  }
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const { entries } = await readResultsJsonl(resolve(dirname(manifestPath), 'results.jsonl'));
  console.log(formatStatus(manifest, { results: [...entries.values()] }));
}

const isEntrypoint = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isEntrypoint) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : 'Unable to read evaluation status.');
    process.exitCode = 1;
  });
}
