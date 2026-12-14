import { randomBytes } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

export const MANIFEST_VERSION = 1;

const allowedParameterKeys = [
  'endpoint',
  'temperature',
  'top_p',
  'max_tokens',
  'reasoning_effort',
  'requests_per_minute',
  'eval_config',
  'eval_config_sha256',
  'judge_model',
  'judge_reasoning_effort',
  'judge_temperature',
  'judge_max_tokens',
];

const resultFields = [
  'case_id',
  'provider_label',
  'skill_calls',
  'details',
  'cost',
  'latency_ms',
  'token_usage',
  'cached',
  'prompt_label',
  'prompt_sha256',
  'prompt',
  'success',
  'score',
  'output',
  'error',
  'grading',
];

const timeoutPattern = /timeout|timed out|etimedout|aborterror|aborted/i;
const fatalAuthErrorPattern =
  /\bHTTP 401\b|\bHTTP 403\b|\b401 Unauthorized\b|\b403 Forbidden\b|\bstatus\s*(?:code)?\s*(?:401|403)\b/i;

let tempCounter = 0;

export function isFatalAuthError(rawError) {
  return typeof rawError === 'string' && fatalAuthErrorPattern.test(rawError);
}

export function unitKey({ promptIndex, providerIndex, testIndex, repeatIndex }) {
  return `p${promptIndex}:pr${providerIndex}:t${testIndex}:r${repeatIndex}`;
}

export function buildUnits({ promptCount, providerCount, testCount, repeat }) {
  const units = [];
  for (let promptIndex = 0; promptIndex < promptCount; promptIndex += 1) {
    for (let providerIndex = 0; providerIndex < providerCount; providerIndex += 1) {
      for (let testIndex = 0; testIndex < testCount; testIndex += 1) {
        for (let repeatIndex = 0; repeatIndex < repeat; repeatIndex += 1) {
          units.push({
            unit_key: unitKey({ promptIndex, providerIndex, testIndex, repeatIndex }),
            prompt_index: promptIndex,
            provider_index: providerIndex,
            test_index: testIndex,
            repeat_index: repeatIndex,
          });
        }
      }
    }
  }
  return units;
}

function sanitizeParameters(parameters) {
  if (!parameters || typeof parameters !== 'object') return null;
  const clean = {};
  for (const key of allowedParameterKeys) {
    if (parameters[key] !== undefined) clean[key] = parameters[key];
  }
  return Object.keys(clean).length ? clean : null;
}

export function sanitizeTerminationReason(errorOrMessage) {
  const message =
    errorOrMessage instanceof Error
      ? errorOrMessage.message
      : typeof errorOrMessage === 'string'
        ? errorOrMessage
        : 'Evaluation failed.';
  if (!message || /bearer|apikey|api_key|authorization/i.test(message)) {
    return 'Evaluation failed. Check configuration.';
  }
  return message;
}

export function buildFingerprint({
  mode,
  suite,
  suite_sha256,
  case_filter = null,
  tier_filter = null,
  prompt_filter = null,
  repeat = 1,
  model = null,
  suite_providers,
  parameters = null,
}) {
  return {
    mode,
    suite,
    suite_sha256,
    case_filter: case_filter ?? null,
    tier_filter: tier_filter ?? null,
    prompt_filter: prompt_filter ?? null,
    repeat,
    model: model ?? null,
    suite_providers: Array.isArray(suite_providers) ? [...suite_providers] : null,
    parameters: sanitizeParameters(parameters),
  };
}

function assertFingerprintMatch(expected, actual) {
  const keys = new Set([...Object.keys(expected ?? {}), ...Object.keys(actual ?? {})]);
  const mismatches = [];
  for (const key of keys) {
    if (JSON.stringify(expected?.[key] ?? null) !== JSON.stringify(actual?.[key] ?? null)) {
      mismatches.push(key);
    }
  }
  if (mismatches.length) {
    throw new Error(
      `Cannot resume run: fingerprint mismatch on ${mismatches.sort().join(', ')}. Start a new run or match the original options.`,
    );
  }
}

function createRunId(mode, now = new Date()) {
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const suffix = randomBytes(3).toString('hex');
  return `${mode}-${stamp}-${suffix}`;
}

export function resolveManifestPath(ref, runsDir) {
  if (!ref || typeof ref !== 'string') throw new Error('Run ID or manifest path is required.');
  const direct = resolve(ref);
  if (existsSync(direct)) {
    const stats = statSync(direct);
    if (stats.isFile()) return direct;
    if (stats.isDirectory()) {
      const inside = resolve(direct, 'manifest.json');
      if (existsSync(inside)) return inside;
    }
  }
  const byId = resolve(runsDir, ref, 'manifest.json');
  if (existsSync(byId)) return byId;
  throw new Error(`Run manifest not found: ${ref}`);
}

async function writeJsonAtomic(filePath, data) {
  await mkdir(dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${++tempCounter}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await rename(tempPath, filePath);
}

export function classifyOutcome({ success, error, outcome }) {
  if (outcome && ['passed', 'failed', 'timeout', 'error'].includes(outcome)) return outcome;
  if (error) {
    return timeoutPattern.test(String(error)) ? 'timeout' : 'error';
  }
  return success ? 'passed' : 'failed';
}

export async function readResultsJsonl(resultsPath, { onWarning = (message) => console.warn(message) } = {}) {
  const entries = new Map();
  const attempts = new Map();
  let skippedCorruptTrailingLine = false;
  let raw;
  try {
    raw = await readFile(resultsPath, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return { entries, attempts, skippedCorruptTrailingLine };
    throw error;
  }
  const nonEmpty = [];
  const rawLines = raw.split(/\r?\n/);
  for (let i = 0; i < rawLines.length; i += 1) {
    const trimmed = rawLines[i].trim();
    if (trimmed) nonEmpty.push({ lineNumber: i + 1, text: trimmed });
  }
  for (let idx = 0; idx < nonEmpty.length; idx += 1) {
    const { lineNumber, text } = nonEmpty[idx];
    const isLast = idx === nonEmpty.length - 1;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      if (isLast) {
        skippedCorruptTrailingLine = true;
        onWarning(`Warning: skipped truncated or corrupt trailing line ${lineNumber} in ${resultsPath}.`);
        break;
      }
      throw new Error(`Corrupt JSONL line ${lineNumber} in ${resultsPath}.`);
    }
    if (!parsed || typeof parsed.unit_key !== 'string') {
      if (isLast) {
        skippedCorruptTrailingLine = true;
        onWarning(`Warning: skipped incomplete trailing line ${lineNumber} in ${resultsPath}.`);
        break;
      }
      throw new Error(`Missing unit_key on line ${lineNumber} in ${resultsPath}.`);
    }
    const prevAttempts = attempts.get(parsed.unit_key) ?? 0;
    const attempt =
      typeof parsed.attempt === 'number' && parsed.attempt > prevAttempts ? parsed.attempt : prevAttempts + 1;
    attempts.set(parsed.unit_key, attempt);
    entries.set(parsed.unit_key, {
      ...parsed,
      outcome: classifyOutcome(parsed),
      attempt,
    });
  }
  return { entries, attempts, skippedCorruptTrailingLine };
}

export function normalizeResult(r, digestFn) {
  // Promptfoo records a unit that hit its evaluation timeout as a top-level error (failureReason 2), not a response error.
  const rawError = r.response?.error ?? (r.failureReason === 2 ? r.error : undefined);
  // Without a verdict the output is ungraded, not failed: an error is retried, a failure would count against the prompt.
  const noVerdict = Boolean(r.gradingResult?.componentResults?.some((part) => part?.metadata?.graderError === true));
  const isTimeout = Boolean(rawError) && timeoutPattern.test(String(rawError));
  const sanitizedError = rawError
    ? isTimeout
      ? 'Provider request timed out.'
      : 'Provider request failed. Check endpoint configuration.'
    : noVerdict
      ? 'The judge returned no usable verdict.'
      : undefined;
  const outcome = rawError ? (isTimeout ? 'timeout' : 'error') : noVerdict ? 'error' : r.success ? 'passed' : 'failed';
  return {
    case_id: r.vars?.case_id,
    provider_label: r.provider?.label,
    skill_calls: r.response?.metadata?.skillCalls,
    details: r.response?.metadata?.details,
    cost: r.cost,
    latency_ms: r.latencyMs,
    token_usage: r.tokenUsage ?? r.response?.tokenUsage,
    cached: r.response?.cached === true,
    prompt_label: r.prompt?.label,
    prompt_sha256: digestFn(r.prompt?.raw || ''),
    prompt: r.prompt?.raw,
    success: r.success,
    score: r.score,
    output: r.response?.output,
    error: sanitizedError,
    outcome,
    grading: r.gradingResult,
  };
}

function stripUnitMetadata(entry) {
  const clean = {};
  for (const field of resultFields) {
    if (entry[field] !== undefined) clean[field] = entry[field];
  }
  return clean;
}

function addTokenBlock(target, source) {
  if (!source || typeof source !== 'object') return;
  for (const key of ['prompt', 'completion', 'cached', 'total', 'numRequests']) {
    if (typeof source[key] === 'number') target[key] += source[key];
  }
  if (source.completionDetails && typeof source.completionDetails === 'object') {
    for (const key of [
      'reasoning',
      'acceptedPrediction',
      'rejectedPrediction',
      'cacheReadInputTokens',
      'cacheCreationInputTokens',
    ]) {
      if (typeof source.completionDetails[key] === 'number') {
        target.completionDetails[key] += source.completionDetails[key];
      }
    }
  }
}

export function aggregateStats(results) {
  const emptyCompletionDetails = () => ({
    reasoning: 0,
    acceptedPrediction: 0,
    rejectedPrediction: 0,
    cacheReadInputTokens: 0,
    cacheCreationInputTokens: 0,
  });
  const tokenUsage = {
    prompt: 0,
    completion: 0,
    cached: 0,
    total: 0,
    numRequests: 0,
    completionDetails: emptyCompletionDetails(),
    assertions: {
      total: 0,
      prompt: 0,
      completion: 0,
      cached: 0,
      numRequests: 0,
      completionDetails: emptyCompletionDetails(),
    },
  };
  let successes = 0;
  let failures = 0;
  let errors = 0;
  let durationMs = 0;
  for (const r of results) {
    if (r.success) successes += 1;
    else if (r.error) errors += 1;
    else failures += 1;
    if (typeof r.latency_ms === 'number' && Number.isFinite(r.latency_ms)) durationMs += r.latency_ms;
    addTokenBlock(tokenUsage, r.token_usage);
    addTokenBlock(tokenUsage.assertions, r.token_usage?.assertions);
  }
  return {
    successes,
    failures,
    errors,
    tokenUsage,
    durationMs,
    evaluationDurationMs: durationMs,
  };
}

function buildManifestState({
  runId,
  status,
  pid,
  currentUnit,
  startedAt,
  updatedAt,
  endedAt,
  terminationReason,
  resumedCount,
  lastResumedAt,
  total,
  entries,
  reportFile,
  fingerprint,
}) {
  let passed = 0;
  let failed = 0;
  let timeouts = 0;
  let errors = 0;
  let latencySum = 0;
  let latencyCount = 0;
  for (const entry of entries.values()) {
    const outcome = classifyOutcome(entry);
    if (outcome === 'passed') passed += 1;
    else if (outcome === 'timeout') timeouts += 1;
    else if (outcome === 'error') errors += 1;
    else failed += 1;
    if (typeof entry.latency_ms === 'number' && Number.isFinite(entry.latency_ms)) {
      latencySum += entry.latency_ms;
      latencyCount += 1;
    }
  }
  const completed = entries.size;
  const pending = Math.max(0, total - completed);
  const meanLatencyMs = latencyCount > 0 ? Math.round(latencySum / latencyCount) : null;
  const etaMs = pending === 0 ? 0 : meanLatencyMs === null ? null : Math.round(pending * meanLatencyMs);
  return {
    version: MANIFEST_VERSION,
    run_id: runId,
    status,
    pid,
    current_unit: currentUnit ?? null,
    started_at: startedAt,
    updated_at: updatedAt,
    ended_at: endedAt ?? null,
    termination_reason: terminationReason ?? null,
    resumed_count: resumedCount,
    last_resumed_at: lastResumedAt ?? null,
    total,
    completed,
    pending,
    passed,
    failed,
    timeouts,
    errors,
    mean_latency_ms: meanLatencyMs,
    eta_ms: etaMs,
    report_file: reportFile ?? null,
    fingerprint,
  };
}

export async function createRunSession({
  runsDir,
  fingerprint,
  total,
  resume = null,
  retryErrors = false,
  pid = process.pid,
  now = () => new Date(),
  onWarning = (message) => console.warn(message),
}) {
  let runId;
  let runDir;
  let manifestPath;
  let resultsPath;
  let startedAt;
  let resumedCount = 0;
  let lastResumedAt = null;
  const completedEntries = new Map();
  let attemptsByKey = new Map();
  let resumedFromCount = 0;
  let retriedErrorCount = 0;
  let skippedCorruptTrailingLine = false;

  if (resume) {
    manifestPath = resolveManifestPath(resume, runsDir);
    runDir = dirname(manifestPath);
    resultsPath = resolve(runDir, 'results.jsonl');
    const existing = JSON.parse(await readFile(manifestPath, 'utf8'));
    assertFingerprintMatch(existing.fingerprint, fingerprint);
    if (existing.total !== total) {
      throw new Error(
        `Cannot resume run: planned unit count (${total}) does not match manifest total (${existing.total}).`,
      );
    }
    runId = existing.run_id;
    startedAt = existing.started_at;
    resumedCount = (existing.resumed_count ?? 0) + 1;
    lastResumedAt = now().toISOString();
    const loaded = await readResultsJsonl(resultsPath, { onWarning });
    attemptsByKey = loaded.attempts;
    skippedCorruptTrailingLine = loaded.skippedCorruptTrailingLine;
    for (const [key, entry] of loaded.entries) {
      const outcome = classifyOutcome(entry);
      if (retryErrors && (outcome === 'timeout' || outcome === 'error')) {
        retriedErrorCount += 1;
        continue;
      }
      completedEntries.set(key, entry);
    }
    resumedFromCount = completedEntries.size;
  } else {
    const start = now();
    runId = createRunId(fingerprint.mode, start);
    runDir = resolve(runsDir, runId);
    manifestPath = resolve(runDir, 'manifest.json');
    resultsPath = resolve(runDir, 'results.jsonl');
    startedAt = start.toISOString();
    await mkdir(runDir, { recursive: true });
  }

  let manifest = buildManifestState({
    runId,
    status: 'starting',
    pid,
    currentUnit: null,
    startedAt,
    updatedAt: now().toISOString(),
    endedAt: null,
    terminationReason: null,
    resumedCount,
    lastResumedAt,
    total,
    entries: completedEntries,
    reportFile: null,
    fingerprint,
  });
  await writeJsonAtomic(manifestPath, manifest);

  async function persist({ status, currentUnit = null, endedAt = null, terminationReason = null, reportFile = null }) {
    manifest = buildManifestState({
      runId,
      status,
      pid,
      currentUnit,
      startedAt,
      updatedAt: now().toISOString(),
      endedAt,
      terminationReason,
      resumedCount,
      lastResumedAt,
      total,
      entries: completedEntries,
      reportFile,
      fingerprint,
    });
    await writeJsonAtomic(manifestPath, manifest);
    return manifest;
  }

  return {
    runId,
    runDir,
    manifestPath,
    resultsPath,
    resumedFromCount,
    retriedErrorCount,
    skippedCorruptTrailingLine,
    get manifest() {
      return manifest;
    },
    hasCompleted(key) {
      return completedEntries.has(key);
    },
    nextAttempt(key) {
      return (attemptsByKey.get(key) ?? 0) + 1;
    },
    async startUnit(unit, metadata = {}) {
      const attempt = (attemptsByKey.get(unit.unit_key) ?? 0) + 1;
      const currentUnit = {
        unit_key: unit.unit_key,
        prompt_index: unit.prompt_index,
        provider_index: unit.provider_index,
        test_index: unit.test_index,
        repeat_index: unit.repeat_index,
        ...(metadata.case_id !== undefined ? { case_id: metadata.case_id } : {}),
        ...(metadata.prompt_label !== undefined ? { prompt_label: metadata.prompt_label } : {}),
        ...(metadata.provider_label !== undefined ? { provider_label: metadata.provider_label } : {}),
        attempt,
        started_at: now().toISOString(),
      };
      return persist({ status: 'in_progress', currentUnit });
    },
    async recordUnit(unit, normalizedResult) {
      const attempt = (attemptsByKey.get(unit.unit_key) ?? 0) + 1;
      attemptsByKey.set(unit.unit_key, attempt);
      const outcome = classifyOutcome(normalizedResult);
      const entry = {
        unit_key: unit.unit_key,
        prompt_index: unit.prompt_index,
        provider_index: unit.provider_index,
        test_index: unit.test_index,
        repeat_index: unit.repeat_index,
        attempt,
        ...normalizedResult,
        outcome,
      };
      await appendFile(resultsPath, `${JSON.stringify(entry)}\n`, 'utf8');
      completedEntries.set(unit.unit_key, entry);
      await persist({ status: 'in_progress', currentUnit: null });
      return entry;
    },
    async complete(reportFile) {
      const endedAt = now().toISOString();
      return persist({ status: 'completed', currentUnit: null, endedAt, terminationReason: null, reportFile });
    },
    async cancel(reason = 'Cancelled by user.') {
      const endedAt = now().toISOString();
      return persist({
        status: 'cancelled',
        currentUnit: null,
        endedAt,
        terminationReason: sanitizeTerminationReason(reason),
        reportFile: null,
      });
    },
    async fail(errorOrReason) {
      const endedAt = now().toISOString();
      return persist({
        status: 'failed',
        currentUnit: null,
        endedAt,
        terminationReason: sanitizeTerminationReason(errorOrReason),
        reportFile: null,
      });
    },
    async requeueErrors() {
      let requeued = 0;
      for (const [key, entry] of completedEntries) {
        const outcome = classifyOutcome(entry);
        if (outcome === 'timeout' || outcome === 'error') {
          completedEntries.delete(key);
          requeued += 1;
        }
      }
      await persist({ status: 'in_progress', currentUnit: null });
      return requeued;
    },
    assembleResults(units) {
      return units.map((unit) => {
        const entry = completedEntries.get(unit.unit_key);
        if (!entry) throw new Error(`Missing result for unit ${unit.unit_key}.`);
        return stripUnitMetadata(entry);
      });
    },
  };
}

export async function executeUnits({ units, session, runUnit, describeUnit, shouldStop = () => false }) {
  for (const unit of units) {
    if (shouldStop()) return false;
    if (session.hasCompleted(unit.unit_key)) continue;
    const metadata = describeUnit ? describeUnit(unit) : undefined;
    await session.startUnit(unit, metadata);
    if (shouldStop()) return false;
    const result = await runUnit(unit);
    await session.recordUnit(unit, result);
  }
  return true;
}

export function formatPromptSummary(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return '';
  const groups = new Map();
  for (const entry of entries) {
    const label = entry?.prompt_label || 'default';
    let group = groups.get(label);
    if (!group) {
      group = { passed: 0, failed: 0, timeout: 0, error: 0, total: 0, cases: new Map() };
      groups.set(label, group);
    }
    const outcome = classifyOutcome(entry);
    group[outcome] += 1;
    group.total += 1;
    const caseId = entry?.case_id ?? 'unknown';
    let caseStats = group.cases.get(caseId);
    if (!caseStats) {
      caseStats = { passed: 0, total: 0 };
      group.cases.set(caseId, caseStats);
    }
    if (outcome === 'passed') caseStats.passed += 1;
    caseStats.total += 1;
  }

  const lines = ['Summary by prompt:'];
  for (const [label, group] of groups) {
    const pct = group.total > 0 ? Math.round((group.passed / group.total) * 100) : 0;
    lines.push(
      `  ${label}: ${group.passed}/${group.total} (${pct}%) [${group.failed} failed, ${group.timeout} timeouts, ${group.error} errors]`,
    );
    if (groups.size === 1 || label !== 'baseline') {
      const misses = [];
      for (const [caseId, caseStats] of group.cases) {
        if (caseStats.passed < caseStats.total) {
          misses.push(`${caseId} (${caseStats.passed}/${caseStats.total})`);
        }
      }
      if (misses.length > 0) {
        lines.push(`    misses: ${misses.join(', ')}`);
      }
    }
  }
  return lines.join('\n');
}
