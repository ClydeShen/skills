import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  configParameters,
  describeModels,
  loadEvalConfig,
  missingConfigMessage,
  resolveSkill,
} from './eval-config.mjs';
import {
  armSummary,
  digest,
  evaluationCache,
  modelProvider,
  nvidiaApiBaseUrl,
  parseArgs,
  parseList,
  selectByKey,
  usesNvidia,
} from './lib.mjs';
import {
  aggregateStats,
  buildFingerprint,
  buildUnits,
  createRunSession,
  executeUnits,
  formatPromptSummary,
  isFatalAuthError,
  normalizeResult,
} from './manifest.mjs';
import { isNvidiaProvider, limitedProvider, requestsPerMinute, sharedNvidiaLimiter } from './rate-limit.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const local = resolve(root, 'evals/.local');
const runsDir = resolve(local, 'runs');
const envFile = resolve(root, '.env.evaluation');

function providerLabelOf(p) {
  if (!p) return undefined;
  if (typeof p.label === 'string' && p.label) return p.label;
  if (typeof p.id === 'function') return p.id();
  if (typeof p.id === 'string') return p.id.replace(/^openai:chat:/, '');
  return undefined;
}

async function main() {
  const {
    mode,
    provider: providerOption,
    suite: suitePath,
    case: caseId,
    prompt: promptOption,
    tier,
    skill,
    agent,
    baseline,
    repeat,
    cache,
    resume,
    retryErrors,
    autoRetryErrors,
  } = parseArgs(process.argv.slice(2));
  const caseIds = parseList(caseId);
  const promptLabels = parseList(promptOption);
  const caseFilter = caseIds.join(',') || null;
  const promptFilter = promptLabels.join(',') || null;
  // Offline repository gates must not load the user's model credentials.
  if (mode === 'model' && existsSync(envFile)) process.loadEnvFile(envFile);
  // --provider wins; otherwise EVAL_PROVIDER from the environment or .env.evaluation selects the endpoint.
  const selection = providerOption ?? process.env.EVAL_PROVIDER ?? 'auto';
  process.env.PROMPTFOO_DISABLE_TELEMETRY = '1';
  process.env.PROMPTFOO_DISABLE_UPDATE = '1';
  process.env.PROMPTFOO_CONFIG_DIR = resolve(local, 'promptfoo');
  // One evaluation configuration per skill sets the NVIDIA models and parameters; the environment keeps credentials.
  const configSkill = resolveSkill({ skill, suite: suitePath }, root);
  const loaded = await loadEvalConfig(configSkill, root);
  if (loaded && agent !== 'local') console.log(describeModels(loaded));
  if (agent === 'local') {
    const judge =
      process.env.EVAL_LOCAL_ONLY === 'true'
        ? 'none'
        : (loaded?.config.nvidia.judge.model ?? 'configured NVIDIA judge');
    console.log(`Models: generation ${process.env.EVAL_MODEL || 'configured generic model'}; judge ${judge}`);
  }
  const { createSuite } = await import(pathToFileURL(resolve(root, suitePath)).href);
  // A suite may add a summary of its results, printed after the run; Promptfoo does not receive it.
  const { summary: summarize, ...suite } = await createSuite({
    mode,
    env: process.env,
    options: { skill, agent, baseline, case: caseId, tier, provider: selection },
    evalConfig: loaded?.config,
  });
  // A suite that supplies its own providers, such as the image judge or a real agent, keeps them in model mode.
  const suiteProviders = Boolean(suite.providers?.length);
  const useCache = evaluationCache({ mode, repeat, cache, suiteProviders });
  process.env.PROMPTFOO_CACHE_ENABLED = String(useCache);
  if (mode === 'model' && !suiteProviders && configSkill && !loaded && usesNvidia(process.env, selection))
    throw new Error(missingConfigMessage(configSkill));
  const provider =
    mode === 'model' && !suiteProviders
      ? modelProvider(process.env, selection, loaded?.config.nvidia.generation)
      : null;
  if (caseIds.length) suite.tests = selectByKey(suite.tests, (test) => test.vars?.case_id, caseIds, 'test for case ID');
  if (tier) {
    suite.tests = suite.tests.filter((test) => test.vars?.tier === tier);
    if (!suite.tests.length) throw new Error('No test matches the requested tier.');
  }
  if (promptLabels.length) {
    suite.prompts = selectByKey(
      Array.isArray(suite.prompts) ? suite.prompts : [suite.prompts],
      (prompt) => prompt?.label,
      promptLabels,
      'prompt with label',
    );
  }
  const { default: promptfoo } = await import('promptfoo');
  // Every request to the NVIDIA endpoint takes its start time from the schedule shared by all processes.
  const nvidia = isNvidiaProvider(provider, nvidiaApiBaseUrl);
  const limited = nvidia
    ? limitedProvider(
        await promptfoo.loadApiProvider(provider.id, { options: { config: provider.config } }),
        sharedNvidiaLimiter(process.env),
      )
    : null;
  const prompts = Array.isArray(suite.prompts) ? suite.prompts : [suite.prompts];
  const providers = provider && !suiteProviders ? [limited ?? provider] : (suite.providers ?? []);
  const tests = suite.tests ?? [];
  const units = buildUnits({
    promptCount: prompts.length,
    providerCount: providers.length,
    testCount: tests.length,
    repeat,
  });
  const suiteSha256 = digest(await readFile(resolve(root, suitePath), 'utf8'));
  const model = provider && !suiteProviders ? provider.id.replace(/^openai:chat:/, '') : null;
  const suiteProviderIds =
    mode === 'model' && suiteProviders
      ? suite.providers.map((p) => (typeof p.id === 'function' ? p.id() : null)).filter(Boolean)
      : undefined;
  const parameters =
    provider && !suiteProviders
      ? {
          endpoint: provider.config.apiBaseUrl,
          temperature: provider.config.temperature,
          top_p: provider.config.top_p,
          max_tokens: provider.config.max_tokens,
          reasoning_effort: provider.config.passthrough?.reasoning_effort,
          requests_per_minute: nvidia ? requestsPerMinute(process.env) : undefined,
          ...(nvidia && loaded ? configParameters(loaded) : {}),
        }
      : null;
  const fingerprint = buildFingerprint({
    mode,
    suite: suitePath,
    suite_sha256: suiteSha256,
    case_filter: caseFilter,
    tier_filter: tier || null,
    prompt_filter: promptFilter,
    repeat,
    model,
    suite_providers: suiteProviderIds,
    parameters,
  });
  const session = await createRunSession({
    runsDir,
    fingerprint,
    total: units.length,
    resume,
    retryErrors,
  });
  console.log(`Run ID: ${session.runId}\nManifest: ${session.manifestPath}`);
  if (resume) {
    console.log(
      `Resumed: ${session.resumedFromCount}/${units.length} units already completed${
        retryErrors ? ` (${session.retriedErrorCount} error/timeout unit(s) queued for retry)` : ''
      }.`,
    );
  }

  let abortSignal = null;
  let cancelPromise = null;
  const onSignal = (signal) => {
    if (abortSignal) return;
    abortSignal = signal;
    cancelPromise = session
      .cancel(`Cancelled by ${signal}.`)
      .catch(() => {})
      .finally(() => {
        console.error(`\nRun cancelled (${signal}). Resume with: --resume ${session.runId}`);
        process.exit(signal === 'SIGINT' ? 130 : 143);
      });
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  const unitTimeoutMs = suite.unitTimeoutMs ?? loaded?.config.unit_timeout_ms;
  const executionConfig = {
    units,
    session,
    shouldStop: () => Boolean(abortSignal),
    describeUnit: (unit) => ({
      case_id: tests[unit.test_index]?.vars?.case_id,
      prompt_label: prompts[unit.prompt_index]?.label,
      provider_label: providerLabelOf(providers[unit.provider_index]),
    }),
    runUnit: async (unit) => {
      const record = await promptfoo.evaluate(
        {
          ...suite,
          prompts: [prompts[unit.prompt_index]],
          providers: [providers[unit.provider_index]],
          tests: [tests[unit.test_index]],
          writeLatestResults: false,
          sharing: false,
        },
        // A suite of agent runs sets a wall-clock limit per unit; a hung session then ends as a retryable timeout.
        {
          cache: useCache,
          maxConcurrency: 1,
          repeat: 1,
          ...(unitTimeoutMs ? { timeoutMs: unitTimeoutMs } : {}),
        },
      );
      const summary = await record.toEvaluateSummary();
      const [raw] = summary.results;
      if (!raw) throw new Error(`Evaluation unit ${unit.unit_key} produced no result.`);
      const rawErr = raw?.response?.error ?? raw?.error;
      if (isFatalAuthError(rawErr)) {
        throw new Error('Fatal authentication error (HTTP 401/403). Check API key and endpoint configuration.');
      }
      return normalizeResult(raw, digest);
    },
  };

  let finishedAll = false;
  try {
    finishedAll = await executeUnits(executionConfig);
    if (finishedAll && autoRetryErrors > 0) {
      for (let round = 1; round <= autoRetryErrors; round += 1) {
        const queued = await session.requeueErrors();
        if (!queued) break;
        console.log(`Auto-retry round ${round}/${autoRetryErrors}: retrying ${queued} error/timeout unit(s)...`);
        finishedAll = await executeUnits(executionConfig);
        if (!finishedAll) break;
      }
    }
  } catch (error) {
    if (!abortSignal) await session.fail(error);
    throw error;
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }

  if (!finishedAll) {
    if (cancelPromise) await cancelPromise;
    return;
  }

  const results = session.assembleResults(units);
  const stats = aggregateStats(results);
  const packageInfo = JSON.parse(await readFile(resolve(root, 'node_modules/promptfoo/package.json'), 'utf8'));
  // Select report fields: SDK configs may contain provider credentials.
  const report = {
    created_at: new Date().toISOString(),
    mode,
    scope:
      mode === 'fixture'
        ? 'Synthetic replay: harness and assertions only; no model was evaluated.'
        : suiteProviders && suite.description
          ? suite.description
          : 'Prompt decision checks; no agent tools or persistent memory execution.',
    suite: suitePath,
    case_filter: caseFilter,
    tier_filter: tier || null,
    prompt_filter: promptFilter,
    cache: { requested: cache, enabled: useCache, repeat },
    suite_sha256: suiteSha256,
    framework: { name: 'promptfoo', version: packageInfo.version },
    runtime: { node: process.version, platform: process.platform, arch: process.arch },
    model,
    suite_providers: suiteProviderIds,
    parameters,
    eval_config: loaded ? { path: loaded.path, sha256: loaded.sha256 } : undefined,
    stats,
    results,
  };
  const file = resolve(local, `${mode}-${report.created_at.replace(/[:.]/g, '-')}.json`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
  await session.complete(file);
  const failures = report.results.filter((r) => !r.success).length;
  console.log(
    `\n${report.scope}\n${report.results.length - failures}/${report.results.length} checks passed.\nReport: ${file}`,
  );
  const promptSummary = formatPromptSummary(report.results);
  if (promptSummary) console.log(promptSummary);
  if (suiteProviders && mode === 'model') console.log(armSummary(report.results));
  if (summarize) console.log(summarize(report.results));
  process.exitCode = failures ? 1 : 0;
}

main().catch((error) => {
  // Do not echo provider request bodies or credentials on an SDK error.
  console.error(
    error instanceof Error && !error.message.includes('Bearer')
      ? error.message
      : 'Evaluation failed. Check configuration.',
  );
  process.exitCode = 1;
});
