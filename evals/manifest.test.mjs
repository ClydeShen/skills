import assert from 'node:assert/strict';
import { appendFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest, parseArgs } from './lib.mjs';
import {
  aggregateStats,
  buildFingerprint,
  buildUnits,
  classifyOutcome,
  createRunSession,
  executeUnits,
  formatPromptSummary,
  isFatalAuthError,
  MANIFEST_VERSION,
  normalizeResult,
  readResultsJsonl,
  resolveManifestPath,
  sanitizeTerminationReason,
  unitKey,
} from './manifest.mjs';
import { findLatestManifest, formatDuration, formatStatus, isPidAlive, parseStatusArgs } from './status.mjs';

async function withTempDir(fn) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'eval-manifest-test-'));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function sampleFingerprint(overrides = {}) {
  return buildFingerprint({
    mode: 'model',
    suite: 'incubator/meta-thinking/evals/suite.mjs',
    suite_sha256: 'abc123',
    case_filter: null,
    repeat: 2,
    model: 'example/model',
    suite_providers: undefined,
    parameters: {
      endpoint: 'http://127.0.0.1:11434/v1',
      temperature: 0,
      max_tokens: 2048,
    },
    ...overrides,
  });
}

function makeNormalized(unit, overrides = {}) {
  return {
    case_id: `C${unit.test_index + 1}`,
    provider_label: `prov-${unit.provider_index}`,
    cost: 0,
    latency_ms: 100,
    token_usage: { prompt: 10, completion: 5, total: 15, numRequests: 1 },
    cached: false,
    prompt_label: `prompt-${unit.prompt_index}`,
    prompt_sha256: digest(`prompt-${unit.prompt_index}`),
    prompt: `prompt-${unit.prompt_index}`,
    success: true,
    score: 1,
    output: '{"ok":true}',
    error: undefined,
    outcome: 'passed',
    grading: { pass: true, score: 1, reason: 'ok' },
    ...overrides,
  };
}

test('parseArgs supports --resume and --retry-errors without breaking existing flags', () => {
  assert.equal(parseArgs([]).retryErrors, false);
  assert.equal(parseArgs([]).resume, undefined);
  const resumed = parseArgs(['--mode', 'model', '--resume', 'model-2026-run', '--retry-errors', '--repeat', '3']);
  assert.equal(resumed.mode, 'model');
  assert.equal(resumed.resume, 'model-2026-run');
  assert.equal(resumed.retryErrors, true);
  assert.equal(resumed.repeat, 3);
  assert.throws(() => parseArgs(['--retry-errors']), /requires --resume/);
  assert.throws(() => parseArgs(['--resume', '--retry-errors']), /Usage:/);
  assert.throws(() => parseArgs(['--resume']), /Usage:/);
});

test('provider-agnostic unit execution persists live manifest and results across prompts, providers, tests, and repeats', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 2, providerCount: 2, testCount: 2, repeat: 2 });
    assert.equal(units.length, 16);
    assert.equal(units[0].unit_key, unitKey({ promptIndex: 0, providerIndex: 0, testIndex: 0, repeatIndex: 0 }));
    assert.equal(units[15].unit_key, 'p1:pr1:t1:r1');

    const fp = sampleFingerprint({ repeat: 2 });
    const session = await createRunSession({ runsDir, fingerprint: fp, total: units.length });
    assert.equal(session.manifest.version, MANIFEST_VERSION);
    assert.equal(session.manifest.status, 'starting');
    assert.equal(session.manifest.pid, process.pid);
    assert.equal(session.manifest.pending, 16);
    assert.equal(session.manifest.ended_at, null);

    const observedDuringRun = [];
    await executeUnits({
      units,
      session,
      describeUnit: (u) => ({ case_id: `C${u.test_index + 1}`, prompt_label: `prompt-${u.prompt_index}` }),
      runUnit: async (u) => {
        const live = JSON.parse(await readFile(session.manifestPath, 'utf8'));
        observedDuringRun.push({ status: live.status, currentKey: live.current_unit?.unit_key });
        return makeNormalized(u, { latency_ms: 50 + u.repeat_index * 50 });
      },
    });

    assert.equal(observedDuringRun.length, 16);
    assert.equal(observedDuringRun[0].status, 'in_progress');
    assert.equal(observedDuringRun[0].currentKey, 'p0:pr0:t0:r0');

    const reportPath = path.join(runsDir, 'final-report.json');
    await session.complete(reportPath);

    const finalManifest = JSON.parse(await readFile(session.manifestPath, 'utf8'));
    assert.equal(finalManifest.status, 'completed');
    assert.equal(finalManifest.completed, 16);
    assert.equal(finalManifest.pending, 0);
    assert.equal(finalManifest.passed, 16);
    assert.equal(finalManifest.failed, 0);
    assert.equal(finalManifest.timeouts, 0);
    assert.equal(finalManifest.errors, 0);
    assert.equal(finalManifest.mean_latency_ms, 75);
    assert.equal(finalManifest.eta_ms, 0);
    assert.equal(finalManifest.current_unit, null);
    assert.ok(finalManifest.ended_at);
    assert.equal(finalManifest.report_file, reportPath);

    const results = session.assembleResults(units);
    assert.equal(results.length, 16);
    assert.equal('unit_key' in results[0], false);
    assert.equal('outcome' in results[0], false);
    const stats = aggregateStats(results);
    assert.equal(stats.successes, 16);
    assert.equal(stats.failures, 0);
    assert.equal(stats.errors, 0);
    assert.equal(stats.tokenUsage.total, 240);
    assert.equal(stats.tokenUsage.numRequests, 16);
  });
});

test('simulated interruption and --resume skips completed units and recovers from cancelled and failed states', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 2, providerCount: 1, testCount: 2, repeat: 1 });
    const fp = sampleFingerprint({ repeat: 1 });
    const session1 = await createRunSession({ runsDir, fingerprint: fp, total: units.length });

    const calledFirst = [];
    await executeUnits({
      units,
      session: session1,
      shouldStop: () => calledFirst.length >= 2,
      runUnit: async (u) => {
        calledFirst.push(u.unit_key);
        return makeNormalized(u);
      },
    });
    await session1.cancel('Cancelled by SIGINT.');

    const cancelledManifest = JSON.parse(await readFile(session1.manifestPath, 'utf8'));
    assert.equal(cancelledManifest.status, 'cancelled');
    assert.equal(cancelledManifest.termination_reason, 'Cancelled by SIGINT.');
    assert.ok(cancelledManifest.ended_at);
    assert.equal(cancelledManifest.completed, 2);
    assert.equal(cancelledManifest.pending, 2);

    // Resume from cancelled, fail on unit 3
    const session2 = await createRunSession({
      runsDir,
      fingerprint: fp,
      total: units.length,
      resume: session1.runId,
    });
    assert.equal(session2.resumedFromCount, 2);
    assert.equal(session2.manifest.resumed_count, 1);
    assert.ok(session2.manifest.last_resumed_at);

    const calledSecond = [];
    await assert.rejects(
      executeUnits({
        units,
        session: session2,
        runUnit: async (u) => {
          calledSecond.push(u.unit_key);
          if (u.unit_key === 'p1:pr0:t0:r0') throw new Error('Quota exhausted');
          return makeNormalized(u);
        },
      }),
      /Quota exhausted/,
    );
    await session2.fail(new Error('Quota exhausted'));
    assert.deepEqual(calledSecond, ['p1:pr0:t0:r0']);

    const failedManifest = JSON.parse(await readFile(session2.manifestPath, 'utf8'));
    assert.equal(failedManifest.status, 'failed');
    assert.equal(failedManifest.termination_reason, 'Quota exhausted');

    // Resume from failed using manifest path directly and complete remaining units
    const session3 = await createRunSession({
      runsDir,
      fingerprint: fp,
      total: units.length,
      resume: session1.manifestPath,
    });
    assert.equal(session3.manifest.resumed_count, 2);
    const calledThird = [];
    await executeUnits({
      units,
      session: session3,
      runUnit: async (u) => {
        calledThird.push(u.unit_key);
        return makeNormalized(u);
      },
    });
    await session3.complete(path.join(runsDir, 'done.json'));

    assert.deepEqual(calledThird, ['p1:pr0:t0:r0', 'p1:pr0:t1:r0']);
    assert.equal(session3.manifest.status, 'completed');
    assert.equal(session3.manifest.completed, 4);
    assert.equal(session3.assembleResults(units).length, 4);
  });
});

test('timeout vs general error classification and --resume --retry-errors retries both while preserving passed and failed units', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 1, providerCount: 1, testCount: 4, repeat: 1 });
    const fp = sampleFingerprint({ repeat: 1 });
    const session1 = await createRunSession({ runsDir, fingerprint: fp, total: units.length });

    await executeUnits({
      units,
      session: session1,
      runUnit: async (u) => {
        if (u.test_index === 0) {
          return normalizeResult(
            {
              vars: { case_id: 'C1' },
              prompt: { label: 'p', raw: 'r' },
              success: true,
              score: 1,
              latencyMs: 40,
              response: { output: 'ok' },
            },
            digest,
          );
        }
        if (u.test_index === 1) {
          return normalizeResult(
            {
              vars: { case_id: 'C2' },
              prompt: { label: 'p', raw: 'r' },
              success: false,
              score: 0,
              latencyMs: 50,
              response: { output: 'wrong' },
            },
            digest,
          );
        }
        if (u.test_index === 2) {
          return normalizeResult(
            {
              vars: { case_id: 'C3' },
              prompt: { label: 'p', raw: 'r' },
              success: false,
              score: 0,
              latencyMs: 30000,
              response: { error: 'Request timed out (ETIMEDOUT)' },
            },
            digest,
          );
        }
        return normalizeResult(
          {
            vars: { case_id: 'C4' },
            prompt: { label: 'p', raw: 'r' },
            success: false,
            score: 0,
            latencyMs: 80,
            response: { error: 'HTTP 429 rate limit exceeded with Bearer secret-token' },
          },
          digest,
        );
      },
    });
    await session1.complete(path.join(runsDir, 'first.json'));

    assert.equal(session1.manifest.passed, 1);
    assert.equal(session1.manifest.failed, 1);
    assert.equal(session1.manifest.timeouts, 1);
    assert.equal(session1.manifest.errors, 1);

    // Retry errors: should re-run ONLY test_index 2 (timeout) and 3 (error)
    const session2 = await createRunSession({
      runsDir,
      fingerprint: fp,
      total: units.length,
      resume: session1.runId,
      retryErrors: true,
    });
    assert.equal(session2.resumedFromCount, 2);
    assert.equal(session2.retriedErrorCount, 2);

    const retried = [];
    await executeUnits({
      units,
      session: session2,
      runUnit: async (u) => {
        retried.push({ key: u.unit_key, attempt: session2.nextAttempt(u.unit_key) });
        return makeNormalized(u, { output: `retried-${u.test_index}`, latency_ms: 60 });
      },
    });
    await session2.complete(path.join(runsDir, 'retried.json'));

    assert.deepEqual(retried, [
      { key: 'p0:pr0:t2:r0', attempt: 2 },
      { key: 'p0:pr0:t3:r0', attempt: 2 },
    ]);
    assert.equal(session2.manifest.passed, 3);
    assert.equal(session2.manifest.failed, 1);
    assert.equal(session2.manifest.timeouts, 0);
    assert.equal(session2.manifest.errors, 0);

    const finalResults = session2.assembleResults(units);
    assert.equal(finalResults[0].output, 'ok');
    assert.equal(finalResults[1].output, 'wrong');
    assert.equal(finalResults[2].output, 'retried-2');
    assert.equal(finalResults[3].output, 'retried-3');

    // Verify results.jsonl retained full append-only attempt history
    const rawLines = (await readFile(session2.resultsPath, 'utf8')).trim().split(/\r?\n/);
    assert.equal(rawLines.length, 6);
    assert.equal(JSON.parse(rawLines[4]).attempt, 2);
    assert.equal(classifyOutcome(JSON.parse(rawLines[2])), 'timeout');
    assert.equal(classifyOutcome(JSON.parse(rawLines[3])), 'error');
  });
});

test('corrupt or truncated trailing line in results.jsonl is skipped with warning on --resume', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 1, providerCount: 1, testCount: 2, repeat: 1 });
    const fp = sampleFingerprint({ repeat: 1 });
    const session1 = await createRunSession({ runsDir, fingerprint: fp, total: units.length });
    await session1.recordUnit(units[0], makeNormalized(units[0]));

    // Simulate power loss mid-write of second line
    await appendFile(session1.resultsPath, '{"unit_key":"p0:pr0:t1:r0","output":"trun', 'utf8');

    const warnings = [];
    const session2 = await createRunSession({
      runsDir,
      fingerprint: fp,
      total: units.length,
      resume: session1.runId,
      onWarning: (msg) => warnings.push(msg),
    });
    assert.equal(session2.skippedCorruptTrailingLine, true);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /skipped truncated or corrupt trailing line/i);
    assert.equal(session2.resumedFromCount, 1);

    const called = [];
    await executeUnits({
      units,
      session: session2,
      runUnit: async (u) => {
        called.push(u.unit_key);
        return makeNormalized(u);
      },
    });
    assert.deepEqual(called, ['p0:pr0:t1:r0']);

    // Mid-file corruption (not the trailing line) still throws
    const badPath = path.join(runsDir, 'bad.jsonl');
    await writeFile(badPath, '{"not valid\n{"unit_key":"p0:pr0:t0:r0"}\n', 'utf8');
    await assert.rejects(readResultsJsonl(badPath), /Corrupt JSONL line 1/);
  });
});

test('fingerprint mismatch is rejected on --resume', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 1, providerCount: 1, testCount: 1, repeat: 1 });
    const fp = sampleFingerprint({ repeat: 1 });
    const session = await createRunSession({ runsDir, fingerprint: fp, total: units.length });

    await assert.rejects(
      createRunSession({
        runsDir,
        fingerprint: sampleFingerprint({ repeat: 1, model: 'other/model' }),
        total: units.length,
        resume: session.runId,
      }),
      /fingerprint mismatch on model/,
    );
    await assert.rejects(
      createRunSession({
        runsDir,
        fingerprint: sampleFingerprint({ repeat: 1, suite_sha256: 'different-hash' }),
        total: units.length,
        resume: session.runId,
      }),
      /fingerprint mismatch on suite_sha256/,
    );
    await assert.rejects(
      createRunSession({
        runsDir,
        fingerprint: sampleFingerprint({ repeat: 1, tier_filter: 'hard' }),
        total: units.length,
        resume: session.runId,
      }),
      /fingerprint mismatch on tier_filter/,
    );
    await assert.rejects(
      createRunSession({
        runsDir,
        fingerprint: sampleFingerprint({ repeat: 1, prompt_filter: 'candidate' }),
        total: units.length,
        resume: session.runId,
      }),
      /fingerprint mismatch on prompt_filter/,
    );
    assert.equal(sampleFingerprint({ prompt_filter: 'a,b' }).prompt_filter, 'a,b');
    assert.equal(sampleFingerprint().prompt_filter, null);
    assert.equal(parseArgs(['--tier', 'light']).tier, 'light');
    assert.throws(() => resolveManifestPath('does-not-exist', runsDir), /Run manifest not found/);
  });
});

test('no credentials or secret strings are written to manifest.json or results.jsonl', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 1, providerCount: 1, testCount: 1, repeat: 1 });
    const fp = buildFingerprint({
      mode: 'model',
      suite: 'incubator/meta-thinking/evals/suite.mjs',
      suite_sha256: 'hash1',
      repeat: 1,
      model: 'test-model',
      parameters: {
        endpoint: 'https://integrate.api.nvidia.com/v1',
        temperature: 1,
        apiKey: 'nvapi-SUPER-SECRET-KEY',
        authorization: 'Bearer SECRET-TOKEN',
        passthrough: { headers: { Authorization: 'Bearer SECRET-TOKEN' } },
      },
    });

    const session = await createRunSession({ runsDir, fingerprint: fp, total: units.length });
    const normalized = normalizeResult(
      {
        vars: { case_id: 'C1' },
        prompt: { label: 'p', raw: 'prompt' },
        success: false,
        score: 0,
        latencyMs: 20,
        response: { error: '401 Unauthorized: Bearer SECRET-TOKEN apiKey=nvapi-SUPER-SECRET-KEY' },
      },
      digest,
    );
    await session.recordUnit(units[0], normalized);
    await session.fail(new Error('Request failed with Bearer SECRET-TOKEN'));

    const manifestText = await readFile(session.manifestPath, 'utf8');
    const resultsText = await readFile(session.resultsPath, 'utf8');
    for (const secret of ['nvapi-SUPER-SECRET-KEY', 'SECRET-TOKEN', 'Bearer', 'apiKey']) {
      assert.equal(manifestText.includes(secret), false, `manifest leaked ${secret}`);
      assert.equal(resultsText.includes(secret), false, `results leaked ${secret}`);
    }
    assert.equal(sanitizeTerminationReason('Bearer xyz'), 'Evaluation failed. Check configuration.');
  });
});

test('status module formats active, completed, and stale dead-PID interrupted runs', async () => {
  assert.deepEqual(parseStatusArgs([]), { run: null });
  assert.deepEqual(parseStatusArgs(['--run', 'abc']), { run: 'abc' });
  assert.throws(() => parseStatusArgs(['--unknown', '1']), /Usage:/);
  assert.equal(formatDuration(null), 'n/a');
  assert.equal(formatDuration(450), '450ms');
  assert.equal(formatDuration(12500), '12.5s');
  assert.equal(formatDuration(135000), '2m 15s');
  assert.equal(formatDuration(3661000), '1h 1m 1s');
  assert.equal(isPidAlive(process.pid), true);
  assert.equal(isPidAlive(-1), false);

  const baseManifest = {
    version: 1,
    run_id: 'model-2026-12-06-abc123',
    status: 'in_progress',
    pid: 999999,
    current_unit: { unit_key: 'p0:pr0:t2:r0', case_id: 'C3', prompt_label: 'baseline', attempt: 1 },
    started_at: '2026-12-06T08:00:00.000Z',
    updated_at: '2026-12-06T08:01:00.000Z',
    ended_at: null,
    termination_reason: null,
    resumed_count: 0,
    last_resumed_at: null,
    total: 10,
    completed: 4,
    pending: 6,
    passed: 3,
    failed: 0,
    timeouts: 1,
    errors: 0,
    mean_latency_ms: 2500,
    eta_ms: 15000,
    report_file: null,
    fingerprint: sampleFingerprint({ repeat: 1 }),
  };

  const activeText = formatStatus(baseManifest, { isAlive: () => true });
  assert.match(activeText, /Status:\s+in_progress \(PID 999999\)/);
  assert.match(activeText, /Progress:\s+4\/10 \(40%\)/);
  assert.match(activeText, /3 passed, 0 failed, 1 timeouts, 0 errors, 6 pending/);
  assert.match(activeText, /Current:\s+p0:pr0:t2:r0 case=C3 prompt=baseline/);
  assert.match(activeText, /ETA:\s+15\.0s/);

  const staleText = formatStatus(baseManifest, { isAlive: () => false });
  assert.match(staleText, /unexpectedly interrupted — PID 999999 is not running/);
  assert.match(staleText, /--resume model-2026-12-06-abc123/);
  assert.match(staleText, /ETA:\s+n\/a \(interrupted\)/);

  await withTempDir(async (runsDir) => {
    assert.equal(await findLatestManifest(runsDir), null);
    const s1 = await createRunSession({
      runsDir,
      fingerprint: sampleFingerprint({ repeat: 1 }),
      total: 1,
      now: () => new Date('2026-12-06T08:00:00.000Z'),
    });
    const s2 = await createRunSession({
      runsDir,
      fingerprint: sampleFingerprint({ repeat: 1 }),
      total: 1,
      now: () => new Date('2026-12-06T08:05:00.000Z'),
    });
    assert.equal(await findLatestManifest(runsDir), s2.manifestPath);
    assert.notEqual(s1.manifestPath, s2.manifestPath);
  });
});

test('parseArgs parses --auto-retry-errors without --resume and rejects invalid values', () => {
  assert.equal(parseArgs([]).autoRetryErrors, 0);
  const parsed = parseArgs(['--mode', 'model', '--auto-retry-errors', '2']);
  assert.equal(parsed.autoRetryErrors, 2);
  assert.equal(parsed.resume, undefined);
  assert.equal(parseArgs(['--auto-retry-errors', '0']).autoRetryErrors, 0);
  assert.throws(() => parseArgs(['--auto-retry-errors', '-1']), /non-negative integer/);
  assert.throws(() => parseArgs(['--auto-retry-errors', 'abc']), /non-negative integer/);
  assert.throws(() => parseArgs(['--auto-retry-errors', '1.5']), /non-negative integer/);
  assert.throws(() => parseArgs(['--auto-retry-errors']), /Usage:/);
  assert.throws(() => parseArgs(['--auto-retry-errors', '--mode', 'fixture']), /Usage:/);
});

test('isFatalAuthError detects 401/403 auth errors and ignores non-auth failures', () => {
  for (const raw of [
    'HTTP 401',
    'HTTP 403',
    '401 Unauthorized: Bearer secret-token',
    '403 Forbidden',
    'Request failed with status 401',
    'Upstream status code 403 returned',
  ]) {
    assert.equal(isFatalAuthError(raw), true, raw);
  }
  for (const raw of [
    'Request timed out (ETIMEDOUT)',
    'HTTP 500 Internal Server Error',
    'HTTP 429 rate limit exceeded',
    '',
    null,
    undefined,
    401,
    { status: 401 },
  ]) {
    assert.equal(isFatalAuthError(raw), false, String(raw));
  }
});

test('session.requeueErrors() supports multi-round auto-retry while preserving passed and failed units', async () => {
  await withTempDir(async (runsDir) => {
    const units = buildUnits({ promptCount: 1, providerCount: 1, testCount: 4, repeat: 1 });
    const fp = sampleFingerprint({ repeat: 1 });
    const session = await createRunSession({ runsDir, fingerprint: fp, total: units.length });

    let roundCalls = 0;
    const runUnit = async (u) => {
      roundCalls += 1;
      if (u.test_index === 0) return makeNormalized(u, { output: 'ok' });
      if (u.test_index === 1) {
        return makeNormalized(u, {
          success: false,
          score: 0,
          output: 'wrong',
          outcome: 'failed',
          grading: { pass: false, score: 0, reason: 'bad' },
        });
      }
      if (u.test_index === 2) {
        if (session.nextAttempt(u.unit_key) === 1) {
          return makeNormalized(u, {
            success: false,
            score: 0,
            error: 'Provider request timed out.',
            outcome: 'timeout',
          });
        }
        return makeNormalized(u, { output: 'recovered-timeout' });
      }
      if (session.nextAttempt(u.unit_key) <= 2) {
        return makeNormalized(u, {
          success: false,
          score: 0,
          error: 'Provider request failed. Check endpoint configuration.',
          outcome: 'error',
        });
      }
      return makeNormalized(u, { output: 'recovered-error' });
    };

    const finishedInitial = await executeUnits({ units, session, runUnit });
    assert.equal(finishedInitial, true);
    assert.equal(roundCalls, 4);
    assert.equal(session.manifest.passed, 1);
    assert.equal(session.manifest.failed, 1);
    assert.equal(session.manifest.timeouts, 1);
    assert.equal(session.manifest.errors, 1);

    // Round 1: retries t2 (timeout) -> passes, t3 (error) -> error again
    const queued1 = await session.requeueErrors();
    assert.equal(queued1, 2);
    assert.equal(session.manifest.completed, 2);
    assert.equal(session.manifest.pending, 2);
    assert.equal(session.manifest.timeouts, 0);
    assert.equal(session.manifest.errors, 0);

    await executeUnits({ units, session, runUnit });
    assert.equal(roundCalls, 6);
    assert.equal(session.manifest.passed, 2);
    assert.equal(session.manifest.failed, 1);
    assert.equal(session.manifest.timeouts, 0);
    assert.equal(session.manifest.errors, 1);

    // Round 2: retries t3 (error) -> passes
    const queued2 = await session.requeueErrors();
    assert.equal(queued2, 1);
    await executeUnits({ units, session, runUnit });
    assert.equal(roundCalls, 7);
    assert.equal(session.manifest.passed, 3);
    assert.equal(session.manifest.failed, 1);
    assert.equal(session.manifest.timeouts, 0);
    assert.equal(session.manifest.errors, 0);

    // Round 3: nothing left to requeue
    const queued3 = await session.requeueErrors();
    assert.equal(queued3, 0);

    await session.complete(path.join(runsDir, 'auto-retried.json'));
    const results = session.assembleResults(units);
    assert.equal(results[0].output, 'ok');
    assert.equal(results[1].output, 'wrong');
    assert.equal(results[2].output, 'recovered-timeout');
    assert.equal(results[3].output, 'recovered-error');

    const loaded = await readResultsJsonl(session.resultsPath);
    assert.equal(loaded.attempts.get('p0:pr0:t0:r0'), 1);
    assert.equal(loaded.attempts.get('p0:pr0:t1:r0'), 1);
    assert.equal(loaded.attempts.get('p0:pr0:t2:r0'), 2);
    assert.equal(loaded.attempts.get('p0:pr0:t3:r0'), 3);
  });
});

test('formatPromptSummary and formatStatus summarize per-prompt outcomes and non-perfect candidate cases', () => {
  assert.equal(formatPromptSummary([]), '');

  const singlePrompt = [
    { case_id: 'C1', prompt_label: 'baseline', success: true, outcome: 'passed' },
    { case_id: 'C2', prompt_label: 'baseline', success: false, outcome: 'failed' },
  ];
  assert.equal(
    formatPromptSummary(singlePrompt),
    ['Summary by prompt:', '  baseline: 1/2 (50%) [1 failed, 0 timeouts, 0 errors]', '    misses: C2 (0/1)'].join('\n'),
  );

  const multiPrompt = [
    { case_id: 'C1', prompt_label: 'baseline', success: false, outcome: 'failed' },
    { case_id: 'C2', prompt_label: 'baseline', success: true, outcome: 'passed' },
    { case_id: 'C1', prompt_label: 'full', success: true, outcome: 'passed' },
    { case_id: 'C1', prompt_label: 'full', success: false, outcome: 'failed' },
    { case_id: 'C2', prompt_label: 'full', success: false, error: 'Provider request timed out.' },
    { case_id: 'C3', prompt_label: 'full', success: true, outcome: 'passed' },
    { case_id: 'C4', success: false, error: 'Provider request failed.' },
  ];
  assert.equal(
    formatPromptSummary(multiPrompt),
    [
      'Summary by prompt:',
      '  baseline: 1/2 (50%) [1 failed, 0 timeouts, 0 errors]',
      '  full: 2/4 (50%) [1 failed, 1 timeouts, 0 errors]',
      '    misses: C1 (1/2), C2 (0/1)',
      '  default: 0/1 (0%) [0 failed, 0 timeouts, 1 errors]',
      '    misses: C4 (0/1)',
    ].join('\n'),
  );

  const manifest = {
    version: 1,
    run_id: 'model-2026-12-07-xyz',
    status: 'completed',
    pid: 12345,
    current_unit: null,
    started_at: '2026-12-07T08:00:00.000Z',
    updated_at: '2026-12-07T08:02:00.000Z',
    ended_at: '2026-12-07T08:02:00.000Z',
    termination_reason: null,
    resumed_count: 0,
    last_resumed_at: null,
    total: 7,
    completed: 7,
    pending: 0,
    passed: 3,
    failed: 2,
    timeouts: 1,
    errors: 1,
    mean_latency_ms: 1000,
    eta_ms: 0,
    report_file: 'report.json',
    fingerprint: sampleFingerprint({ repeat: 1 }),
  };

  const withoutResults = formatStatus(manifest, { isAlive: () => false });
  assert.equal(withoutResults.includes('Summary by prompt:'), false);
  const withResults = formatStatus(manifest, { isAlive: () => false, results: multiPrompt });
  assert.equal(withResults, `${withoutResults}\n${formatPromptSummary(multiPrompt)}`);
});

test('a unit that hit the evaluation timeout is a retryable timeout, and an assertion failure stays failed', () => {
  const base = { vars: { case_id: 'C1' }, prompt: { label: 'p', raw: 'r' }, success: false, score: 0 };
  const timedOut = { ...base, error: 'Evaluation timed out after 3000ms: Error', failureReason: 2 };
  assert.equal(normalizeResult(timedOut, digest).outcome, 'timeout');
  const asserted = { ...base, error: 'Expected output to contain X', failureReason: 1, response: { output: 'Y' } };
  assert.equal(normalizeResult(asserted, digest).outcome, 'failed');
});

test('a unit the judge could not grade is an error to retry, not a failure', () => {
  const graded = (metadata) =>
    normalizeResult(
      {
        vars: { case_id: 'C1' },
        prompt: { label: 'p', raw: 'r' },
        success: false,
        score: 0,
        response: { output: 'ok' },
        gradingResult: { pass: false, componentResults: [{ pass: true }, { pass: false, metadata }] },
      },
      digest,
    );
  assert.equal(graded({ graderError: true }).outcome, 'error');
  assert.equal(graded({ judge_model: 'm' }).outcome, 'failed');
});
