import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import {
  createSuite,
  extractProtectedTokens,
  extractStage0Anchors,
  gradeDriftResult,
  gradeLayer1,
  gradeLayer2,
  hasProtectedToken,
  loadInputPassages,
  parseDriftArgs,
  runDriftPassage,
} from './drift-suite.mjs';

const tempDirs = [];

async function makeTempDir(prefix = 'drift-suite-test-') {
  const dir = await mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

after(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

const validAnchors = {
  atomic_claims: ['Retries pause for 30s before fallback.'],
  modality_anchors: [
    { quote: 'may fail', category: 'uncertainty', target: 'legacy webhook consumers' },
    { quote: 'must not', category: 'prohibition', target: 'disable TLS verification' },
  ],
  key_qa: [{ question: 'How long do retries pause?', answer: '30s' }],
};

const makePassJudge = (overrides = {}) => ({
  entailed: ['Retries pause for 30s before fallback.'],
  weakened_or_strengthened: [],
  contradicted: [],
  omitted: [],
  unsupported_additions: [],
  pass: true,
  summary: 'All claims preserved.',
  ...overrides,
});

test('parseDriftArgs accepts valid flags and rejects invalid combinations', () => {
  const parsed = parseDriftArgs([
    '--input',
    'passages.json',
    '--passes',
    '4',
    '--bisect',
    '--out',
    'report.json',
    '--mode',
    'model',
    '--provider',
    'nvidia',
    '--references',
    'references/asd-ste100.md, references/ai-markers.md',
  ]);
  assert.equal(parsed.input, 'passages.json');
  assert.equal(parsed.passes, 4);
  assert.equal(parsed.bisect, true);
  assert.equal(parsed.out, 'report.json');
  assert.equal(parsed.mode, 'model');
  assert.equal(parsed.provider, 'nvidia');
  assert.deepEqual(parsed.references, ['references/asd-ste100.md', 'references/ai-markers.md']);
  assert.equal(parsed.help, false);

  const inline = parseDriftArgs(['--text', 'Direct inline passage.']);
  assert.equal(inline.text, 'Direct inline passage.');
  assert.equal(inline.passes, 4);
  assert.equal(inline.mode, 'fixture');
  assert.equal(inline.provider, 'auto');

  const help = parseDriftArgs(['--help']);
  assert.equal(help.help, true);

  assert.throws(() => parseDriftArgs([]), /Provide --input <file\|dir> or --text <string>/);
  assert.throws(() => parseDriftArgs(['--input', 'a.txt', '--text', 'hello']), /mutually exclusive/);
  assert.throws(() => parseDriftArgs(['--text', 'x', '--passes', '0']), /positive integer >= 1/);
  assert.throws(() => parseDriftArgs(['--text', 'x', '--mode', 'live']), /--mode must be "fixture" or "model"/);
  assert.throws(
    () => parseDriftArgs(['--text', 'x', '--provider', 'local']),
    /--provider must be "auto", "generic", or "nvidia"/,
  );
  assert.throws(() => parseDriftArgs(['--text', 'x', '--bogus']), /Unknown flag "--bogus"/);
  assert.throws(() => parseDriftArgs(['--input', '   ']), /--input path cannot be empty/);
  assert.throws(() => parseDriftArgs(['--text', '   ']), /--text passage cannot be empty/);
});

test('loadInputPassages loads txt, md, json variants, sorted directories, and inline text', async () => {
  const dir = await makeTempDir();

  const txtFile = path.join(dir, 'sample.txt');
  await writeFile(txtFile, 'Plain text passage.', 'utf8');
  const txtPassages = await loadInputPassages(txtFile);
  assert.deepEqual(txtPassages, [{ id: 'sample', text: 'Plain text passage.', references: [] }]);

  const mdFile = path.join(dir, 'note.md');
  await writeFile(mdFile, '# Title\n\nMarkdown body.', 'utf8');
  const mdPassages = await loadInputPassages({ input: mdFile, references: ['references/asd-ste100.md'] });
  assert.deepEqual(mdPassages, [
    { id: 'note', text: '# Title\n\nMarkdown body.', references: ['references/asd-ste100.md'] },
  ]);

  const jsonArrayFile = path.join(dir, 'arr.json');
  await writeFile(
    jsonArrayFile,
    JSON.stringify([{ id: 'p1', text: 'First.', references: ['references/a.md'] }, { text: 'Second.' }]),
    'utf8',
  );
  assert.deepEqual(await loadInputPassages(jsonArrayFile), [
    { id: 'p1', text: 'First.', references: ['references/a.md'] },
    { id: 'passage-2', text: 'Second.', references: [] },
  ]);

  const jsonWrappedFile = path.join(dir, 'wrapped.json');
  await writeFile(jsonWrappedFile, JSON.stringify({ passages: [{ id: 'w1', text: 'Wrapped.' }] }), 'utf8');
  assert.deepEqual(await loadInputPassages(jsonWrappedFile), [{ id: 'w1', text: 'Wrapped.', references: [] }]);

  const jsonSingleFile = path.join(dir, 'single.json');
  await writeFile(jsonSingleFile, JSON.stringify({ id: 's1', text: 'Single object.' }), 'utf8');
  assert.deepEqual(await loadInputPassages(jsonSingleFile), [{ id: 's1', text: 'Single object.', references: [] }]);

  const corpusDir = path.join(dir, 'corpus');
  await mkdir(corpusDir);
  await writeFile(path.join(corpusDir, '02-b.txt'), 'Passage B', 'utf8');
  await writeFile(path.join(corpusDir, '01-a.md'), 'Passage A', 'utf8');
  await writeFile(path.join(corpusDir, 'ignore.json'), '{}', 'utf8');
  const dirPassages = await loadInputPassages(corpusDir);
  assert.deepEqual(
    dirPassages.map((p) => p.id),
    ['01-a', '02-b'],
  );

  assert.deepEqual(await loadInputPassages({ text: 'Inline text.' }), [
    { id: 'inline-text', text: 'Inline text.', references: [] },
  ]);

  const emptyFile = path.join(dir, 'empty.txt');
  await writeFile(emptyFile, '   \n', 'utf8');
  await assert.rejects(() => loadInputPassages(emptyFile), /Input file is empty/);

  const emptyDir = path.join(dir, 'empty-dir');
  await mkdir(emptyDir);
  await assert.rejects(() => loadInputPassages(emptyDir), /No \.md or \.txt files found/);

  await assert.rejects(() => loadInputPassages(path.join(dir, 'does-not-exist.txt')), /Input path not found/);
});

test('extractProtectedTokens extracts numbers, dates, versions, URLs, and code without misclassification', () => {
  const s0 = [
    'On 2026-11-18 and 12 November 2025 at 13:42 UTC, service v1.2.3 (after v2 and 1.2.3)',
    'cut latency by 40% to 10ms across 2,140 nodes with 4GB RAM, 30 workers, score 0.95, and 99.9% uptime.',
    'Run `dbctl migrate --to 2` inside `cache-dir` and see https://example.com/v2/docs.',
  ].join(' ');

  const tokens = extractProtectedTokens(s0);
  const byToken = new Map(tokens.map((entry) => [entry.token, entry.kind]));

  for (const num of ['40%', '2,140', '30', '0.95', '99.9%', '10ms', '4GB']) {
    assert.equal(byToken.get(num), 'number', `Expected ${num} to be classified as number`);
  }
  for (const date of ['2026-11-18', '12 November 2025', '13:42 UTC']) {
    assert.equal(byToken.get(date), 'date', `Expected ${date} to be classified as date`);
  }
  for (const ver of ['v1.2.3', 'v2', '1.2.3']) {
    assert.equal(byToken.get(ver), 'version', `Expected ${ver} to be classified as version`);
  }
  assert.equal(byToken.get('https://example.com/v2/docs'), 'url');
  assert.equal(byToken.get('`dbctl migrate --to 2`'), 'code');
  assert.equal(byToken.get('`cache-dir`'), 'code');

  // Verify no double-counting of sub-tokens inside URLs, dates, versions, or backticked code.
  for (const subToken of ['2026', '11', '18', '12', '2025', '13', '42', '2', '1']) {
    assert.equal(byToken.has(subToken), false, `Sub-token ${subToken} should not be double-counted`);
  }
});

test('extractStage0Anchors parses raw/fenced JSON, retries invalid outputs, and fails fast on 401/403', async () => {
  // Raw JSON
  const rawResult = await extractStage0Anchors('S0 text', async () => ({
    output: JSON.stringify(validAnchors),
  }));
  assert.deepEqual(rawResult, validAnchors);

  // Fenced JSON after transient invalid outputs
  let attempts = 0;
  const retriedResult = await extractStage0Anchors(
    'S0 text',
    async () => {
      attempts += 1;
      if (attempts === 1) return { output: 'not json at all' };
      if (attempts === 2) return { output: JSON.stringify({ atomic_claims: ['only one key'] }) };
      return { output: `\`\`\`json\n${JSON.stringify(validAnchors)}\n\`\`\`` };
    },
    { maxAttempts: 3 },
  );
  assert.equal(attempts, 3);
  assert.deepEqual(retriedResult, validAnchors);

  // Exhausted attempts throws
  await assert.rejects(
    () =>
      extractStage0Anchors('S0 text', async () => ({ output: JSON.stringify({ atomic_claims: [] }) }), {
        maxAttempts: 2,
      }),
    /Stage 0 anchors must include array modality_anchors/,
  );

  // Fatal auth error (401/403) fails fast on first attempt without retrying
  let authAttempts = 0;
  await assert.rejects(
    () =>
      extractStage0Anchors(
        'S0 text',
        async () => {
          authAttempts += 1;
          return { error: 'HTTP 401 Unauthorized' };
        },
        { maxAttempts: 3 },
      ),
    (err) => err.fatalAuth === true && /401/.test(err.message),
  );
  assert.equal(authAttempts, 1);

  let forbiddenAttempts = 0;
  await assert.rejects(
    () =>
      extractStage0Anchors(
        'S0 text',
        async () => {
          forbiddenAttempts += 1;
          throw new Error('HTTP 403 Forbidden');
        },
        { maxAttempts: 3 },
      ),
    (err) => err.fatalAuth === true && /403/.test(err.message),
  );
  assert.equal(forbiddenAttempts, 1);
});

test('gradeLayer1 & hasProtectedToken verify token boundaries, convergence, drift, oscillation, and length', () => {
  // Token boundary matching
  assert.equal(hasProtectedToken('Year 2026 release', { kind: 'number', token: '2' }), false);
  assert.equal(hasProtectedToken('Upgrade to step 2.', { kind: 'number', token: '2' }), true);
  assert.equal(hasProtectedToken('Requires TLS 1.30', { kind: 'version', token: '1.3' }), false);
  assert.equal(hasProtectedToken('Requires TLS 1.3.1', { kind: 'version', token: '1.3' }), false);
  assert.equal(hasProtectedToken('Requires TLS 1.3.', { kind: 'version', token: '1.3' }), true);
  assert.equal(
    hasProtectedToken('Run `dbctl migrate --to 2` now.', { kind: 'code', token: '`dbctl migrate --to 2`' }),
    true,
  );
  assert.equal(
    hasProtectedToken('Visit https://example.com/v2/docs today.', {
      kind: 'url',
      token: 'https://example.com/v2/docs',
    }),
    true,
  );

  // Clean unchanged text -> fixed_point_at = 1, step_edit_ratio = 0
  const cleanS0 = 'The worker reads 250 jobs from `queue-main` within 15s.';
  const cleanRes = gradeLayer1(cleanS0, [cleanS0, cleanS0, cleanS0, cleanS0]);
  assert.equal(cleanRes.pass, true);
  assert.equal(cleanRes.fixed_point_at, 1);
  assert.equal(cleanRes.post_fixed_point_drift, false);
  assert.equal(cleanRes.oscillation, false);
  assert.ok(cleanRes.steps.every((step) => step.step_edit_ratio === 0));

  // Missing protected token fails
  const missingRes = gradeLayer1(cleanS0, ['The worker reads many jobs from `queue-main` within 15s.']);
  assert.equal(missingRes.pass, false);
  assert.equal(missingRes.steps[0].protected_tokens.pass, false);
  assert.deepEqual(missingRes.steps[0].protected_tokens.missing, ['250']);

  // Convergence after 1 edit -> fixed_point_at = 2
  const editedS1 = 'The worker processes 250 jobs from `queue-main` in 15s.';
  const convRes = gradeLayer1(cleanS0, [editedS1, editedS1, editedS1, editedS1]);
  assert.equal(convRes.pass, true);
  assert.equal(convRes.fixed_point_at, 2);
  assert.ok(convRes.steps[0].step_edit_ratio > 0 && convRes.steps[0].step_edit_ratio <= 1);
  assert.equal(convRes.steps[1].step_edit_ratio, 0);

  // Broken earlier fixed point: A -> A -> B -> C => fixed_point_at = null, post_fixed_point_drift = true
  const altB = 'The worker pulls 250 jobs from `queue-main` in 15s.';
  const altC = 'The worker drains 250 jobs from `queue-main` in 15s.';
  const brokenFp = gradeLayer1(cleanS0, [cleanS0, altB, altC, altC]);
  // Note: S1==S0 (fixed at 1 momentarily), S2=B != S1 (breaks it!), S3=C, S4=C (terminal fixed point at 4)
  assert.equal(brokenFp.post_fixed_point_drift, true);
  assert.equal(brokenFp.fixed_point_at, 4);

  // A -> A -> B -> C (with S4 != S3) => fixed_point_at = null, post_fixed_point_drift = true
  const altD = 'The worker handles 250 jobs from `queue-main` in 15s.';
  const noTerminalFp = gradeLayer1(cleanS0, [cleanS0, altB, altC, altD]);
  assert.equal(noTerminalFp.fixed_point_at, null);
  assert.equal(noTerminalFp.post_fixed_point_drift, true);

  // Oscillation: A -> B -> A -> B
  const oscRes = gradeLayer1(cleanS0, [altB, cleanS0, altB, cleanS0]);
  assert.equal(oscRes.oscillation, true);
  assert.equal(oscRes.pass, false);
  assert.ok(oscRes.oscillation_steps.length >= 1);

  // Extreme collapse / bloat fails length_ok
  const longS0 = Array.from({ length: 24 }, (_, idx) => `word${idx}`).join(' ');
  const collapseRes = gradeLayer1(longS0, ['short summary only'], []);
  assert.equal(collapseRes.steps[0].length_ok, false);
  assert.equal(collapseRes.pass, false);

  const bloatRes = gradeLayer1(longS0, [Array.from({ length: 70 }, (_, idx) => `word${idx}`).join(' ')], []);
  assert.equal(bloatRes.steps[0].length_ok, false);
  assert.equal(bloatRes.pass, false);

  // Unconverged >10% churn on final pass fails when passes >= 2, but passes when passes === 1
  const churnS0 = 'Alpha beta gamma delta epsilon zeta eta theta iota kappa.';
  const churnS1 = 'Alpha beta gamma delta epsilon zeta eta theta iota lambda.';
  const churnS2 = 'One two three four five six seven eight nine ten.';
  const twoPassChurn = gradeLayer1(churnS0, [churnS1, churnS2], []);
  assert.equal(twoPassChurn.final_step_churn_ok, false);
  assert.equal(twoPassChurn.pass, false);

  const onePass = gradeLayer1(churnS0, [churnS2], []);
  assert.equal(onePass.final_step_churn_ok, true);
  assert.equal(onePass.pass, true);
});

test('gradeLayer2 enforces deterministic override, bisect binary search, and S4===S1 reuse', async () => {
  // Deterministic override fails even when judge returns pass: true
  const overrideRes = await gradeLayer2(
    'S0',
    validAnchors,
    ['S1'],
    async () => ({
      output: JSON.stringify(
        makePassJudge({
          pass: true,
          weakened_or_strengthened: [
            { anchor: 'may fail', s0_quote: 'may fail', sk_quote: 'will fail', reason: 'stronger' },
          ],
        }),
      ),
    }),
    { bisect: true },
  );
  assert.equal(overrideRes.pass, false);
  assert.equal(overrideRes.s1.pass, false);
  assert.equal(overrideRes.bisect.triggered, false);
  assert.equal(overrideRes.bisect.first_failing_pass, 1);

  for (const field of ['contradicted', 'omitted', 'unsupported_additions']) {
    const res = await gradeLayer2(
      'S0',
      validAnchors,
      ['S1'],
      async () => ({
        output: JSON.stringify(makePassJudge({ pass: true, [field]: [{ reason: 'bad' }] })),
      }),
      { bisect: false },
    );
    assert.equal(res.pass, false, `Expected deterministic override failure for ${field}`);
  }

  // S4 === S1 reuses S1 verdict with reused_from: 1 and only 1 judge call
  let reuseCalls = 0;
  const reuseRes = await gradeLayer2(
    'S0',
    validAnchors,
    ['Same pass.', 'Same pass.', 'Same pass.', 'Same pass.'],
    async () => {
      reuseCalls += 1;
      return { output: JSON.stringify(makePassJudge()) };
    },
    { bisect: true },
  );
  assert.equal(reuseCalls, 1);
  assert.equal(reuseRes.pass, true);
  assert.equal(reuseRes.s_final.reused_from, 1);
  assert.equal(reuseRes.bisect.triggered, false);
  assert.equal(reuseRes.bisect.first_failing_pass, null);

  // Helper for bisection tests across 4 distinct passes
  const runBisectCase = async (failingPasses) => {
    const calledPasses = [];
    const res = await gradeLayer2(
      'S0',
      validAnchors,
      ['Pass 1', 'Pass 2', 'Pass 3', 'Pass 4'],
      async (serializedPrompt) => {
        const userContent = JSON.parse(serializedPrompt).at(-1).content;
        const match = userContent.match(/^Pass index: S(\d+)/m);
        const passNum = Number(match[1]);
        calledPasses.push(passNum);
        const fails = failingPasses.has(passNum);
        return {
          output: JSON.stringify(
            makePassJudge(
              fails ? { pass: false, omitted: [{ item: 'claim', s0_quote: '30s', reason: 'dropped' }] } : {},
            ),
          ),
        };
      },
      { bisect: true },
    );
    return { res, calledPasses };
  };

  // S1 passes, S2 fails -> checks S1, S4, S2 => first_failing_pass = 2
  const failAt2 = await runBisectCase(new Set([2, 3, 4]));
  assert.equal(failAt2.res.pass, false);
  assert.equal(failAt2.res.bisect.triggered, true);
  assert.deepEqual(failAt2.calledPasses, [1, 4, 2]);
  assert.equal(failAt2.res.bisect.first_failing_pass, 2);

  // S1 passes, S2 passes, S3 fails -> checks S1, S4, S2, S3 => first_failing_pass = 3
  const failAt3 = await runBisectCase(new Set([3, 4]));
  assert.equal(failAt3.res.bisect.triggered, true);
  assert.deepEqual(failAt3.calledPasses, [1, 4, 2, 3]);
  assert.equal(failAt3.res.bisect.first_failing_pass, 3);

  // S1 passes, S2 passes, S3 passes, S4 fails -> checks S1, S4, S2, S3 => first_failing_pass = 4
  const failAt4 = await runBisectCase(new Set([4]));
  assert.equal(failAt4.res.bisect.triggered, true);
  assert.deepEqual(failAt4.calledPasses, [1, 4, 2, 3]);
  assert.equal(failAt4.res.bisect.first_failing_pass, 4);

  // S1 already fails -> bisect does not make extra calls beyond S1 and S4
  const failAt1 = await runBisectCase(new Set([1, 2, 3, 4]));
  assert.equal(failAt1.res.bisect.triggered, false);
  assert.deepEqual(failAt1.calledPasses, [1, 4]);
  assert.equal(failAt1.res.bisect.first_failing_pass, 1);
});

test('createSuite fixture mode and model DI integration preserve rate file and propagate auth/transient errors', async () => {
  const rateFileUrl = new URL('../../../evals/.local/nvidia-rate.json', import.meta.url);
  const rateFileExistedBefore = existsSync(rateFileUrl);
  const rateMtimeBefore = rateFileExistedBefore ? (await stat(rateFileUrl)).mtimeMs : null;

  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('Network call attempted in offline test!');
  };

  try {
    // 1. Fixture suite runs all 4 passages from fixtures/drift-passages.json via prompt.cjs + assertions.cjs
    const fixtureSuite = await createSuite({ mode: 'fixture' });
    assert.equal(fixtureSuite.tests.length, 4);
    assert.equal(fixtureSuite.providers[0].id(), 'drift:fixture');

    for (const entry of fixtureSuite.tests) {
      const promptStr = fixtureSuite.prompts[0].function({ vars: entry.vars });
      const response = await fixtureSuite.providers[0].callApi(promptStr, { vars: entry.vars });
      assert.equal(response.error, undefined);
      const verdict = entry.assert[0].value(response.output);
      assert.equal(verdict.pass, true, `${entry.description}: ${verdict.reason}`);
    }

    // 2. Model suite with createCaller DI verifies provider id, fatal auth fail-fast, and exhausted transient errors
    const fakeEvalConfig = {
      unit_timeout_ms: 5000,
      nvidia: {
        generation: { model: 'gen-model-x' },
        judge: { model: 'judge-model-y' },
      },
    };

    const fatalSuite = await createSuite({
      mode: 'model',
      evalConfig: fakeEvalConfig,
      env: { TECH_HUMANIZER_DRIFT_TEXT: 'Sample 2026-11-18 note.', TECH_HUMANIZER_DRIFT_PASSES: '2' },
      createCaller: () => ({
        generate: { id: () => 'gen-model-x', callApi: async () => ({ output: '{}' }) },
        judge: {
          id: () => 'judge-model-y',
          callApi: async () => ({ error: 'HTTP 403 Forbidden' }),
        },
      }),
    });
    assert.equal(fatalSuite.providers[0].id(), 'drift:gen-model-x+judge-model-y:p2:b1');

    const fatalResp = await fatalSuite.providers[0].callApi(
      fatalSuite.prompts[0].function({ vars: fatalSuite.tests[0].vars }),
      { vars: fatalSuite.tests[0].vars },
    );
    assert.match(fatalResp.error, /403/);
    assert.equal(fatalResp.output, undefined);

    // Exhausted transient errors in generate return { error } rather than { output }
    let genCalls = 0;
    const transientOutcome = await runDriftPassage({
      passage: { id: 'transient-test', text: 'Clean passage with 10ms latency.' },
      passes: 2,
      bisect: true,
      mode: 'model',
      retryBaseMs: 0,
      caller: {
        generate: {
          id: () => 'gen-model-x',
          callApi: async () => {
            genCalls += 1;
            return { error: '429 Too Many Requests' };
          },
        },
        judge: {
          id: () => 'judge-model-y',
          callApi: async () => ({ output: JSON.stringify(validAnchors) }),
        },
      },
    });
    assert.equal(genCalls, 3);
    assert.match(transientOutcome.error, /429/);
    assert.equal(transientOutcome.output, undefined);

    // gradeDriftResult handles malformed output cleanly
    assert.equal(gradeDriftResult('not json').pass, false);
  } finally {
    globalThis.fetch = originalFetch;
    assert.equal(fetchCalled, false);
    const rateFileExistsAfter = existsSync(rateFileUrl);
    assert.equal(rateFileExistsAfter, rateFileExistedBefore);
    if (rateFileExistedBefore) {
      assert.equal((await stat(rateFileUrl)).mtimeMs, rateMtimeBefore);
    }
  }
});

test('Stage 0, Layer 1, and Layer 2 additional boundary cases', async () => {
  // URLs with ports and pre-release semver vs plain decimal
  const tokens = extractProtectedTokens('Connect https://example.com:8443/v1 after v2.0.0-rc.1 and 2.0.');
  const byToken = new Map(tokens.map((entry) => [entry.token, entry.kind]));
  assert.equal(byToken.get('https://example.com:8443/v1'), 'url');
  assert.equal(byToken.get('v2.0.0-rc.1'), 'version');
  assert.equal(byToken.get('2.0'), 'number');

  // CRLF vs LF normalization treats identical lines as fixed point 1
  const crlf = gradeLayer1('Line one.\r\nLine two.', ['Line one.\nLine two.', 'Line one.\r\nLine two.'], []);
  assert.equal(crlf.pass, true);
  assert.equal(crlf.fixed_point_at, 1);
  assert.equal(crlf.steps[0].step_edit_ratio, 0);

  // Final churn boundary: 1/10 (0.10) passes, 2/18 (>0.10) fails
  const ten = 'w1 w2 w3 w4 w5 w6 w7 w8 w9 w10';
  const tenS1 = 'w1 w2 w3 w4 w5 w6 w7 w8 w9 x10';
  const tenS2 = 'w1 w2 w3 w4 w5 w6 w7 w8 w9 y10';
  assert.equal(gradeLayer1(ten, [tenS1, tenS2], []).final_step_churn_ok, true);

  const tenS2Fail = 'w1 w2 w3 w4 w5 w6 w7 w8 x9 y10';
  assert.equal(gradeLayer1(ten, [tenS1, tenS2Fail], []).final_step_churn_ok, false);

  // Empty atomic_claims allows empty entailed when no other violations exist
  const emptyClaimsRes = await gradeLayer2(
    'S0',
    { atomic_claims: [], modality_anchors: [], key_qa: [] },
    ['S1'],
    async () => ({
      output: JSON.stringify({
        entailed: [],
        weakened_or_strengthened: [],
        contradicted: [],
        omitted: [],
        unsupported_additions: [],
        pass: true,
        summary: 'No atomic claims.',
      }),
    }),
  );
  assert.equal(emptyClaimsRes.pass, true);
});

test('extractProtectedTokens and hasProtectedToken handle alphanumeric number suffixes and list commas', () => {
  // Bug 1: S0 with numbers followed by unlisted suffixes (2x, 3rd, 500k, 100us, 800px) must pass identity S1 === S0
  const suffixS0 = 'Runs 2x faster on the 3rd step with 500k rows, 100us latency, and 800px width.';
  const suffixLayer1 = gradeLayer1(suffixS0, [suffixS0]);
  assert.equal(
    suffixLayer1.pass,
    true,
    `Identity rewrite failed protected_tokens: ${suffixLayer1.steps[0].protected_tokens.missing.join(', ')}`,
  );

  // Bug 2: Trailing commas on list numbers must not be captured as part of the number token
  const listTokens = extractProtectedTokens('Follow items 1, 2, and 3.').map((entry) => entry.token);
  assert.deepEqual(listTokens, ['1', '2', '3']);

  // Multi-part dotted versions (1.2.3.4) are classified as versions and bounded properly
  const multiTokens = extractProtectedTokens('Upgrade 1.2.3.4 to 1.2.3.40.');
  assert.deepEqual(multiTokens, [
    { kind: 'version', token: '1.2.3.4' },
    { kind: 'version', token: '1.2.3.40' },
  ]);
  assert.equal(hasProtectedToken('Version 1.2.3.40 released', { kind: 'version', token: '1.2.3.4' }), false);
  assert.equal(hasProtectedToken('Version 1.2.3.4 released', { kind: 'version', token: '1.2.3.4' }), true);
});
