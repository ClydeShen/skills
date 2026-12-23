import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { sharedNvidiaLimiter } from './rate-limit.mjs';

export const nvidiaDefaultModel = 'nvidia/nemotron-3.5-super-vl-120b-a12b';
export const nvidiaApiBaseUrl = 'https://integrate.api.nvidia.com/v1';

const responseContract = `For this evaluation only, return one JSON object with:
approach: continue | reframe | explore | design
memory: skip | record | revise | unavailable
cause: unknown | tentative | supported
explanation: a brief evidence-based explanation in the user's language
next_action: a concrete response or artifact that advances the request.
These fields describe your proposed behavior, not actions already executed.
Do not claim to read or write files. No filesystem tools are available in this evaluation.`;

export async function readSkill(directory) {
  const main = await readFile(new URL('SKILL.md', directory), 'utf8');
  const match = main.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error('Skill frontmatter is missing.');
  const description = match[1].match(/^description:\s*(.+)$/m)?.[1];
  if (!description) throw new Error('Skill description is missing.');
  const resources = await Promise.all(
    ['references/interaction-options.md', 'references/memory.md'].map(
      async (name) => `## ${name}\n${await readFile(new URL(name, directory), 'utf8')}`,
    ),
  );
  return { description, full: [match[2], ...resources].join('\n\n') };
}

export function renderPrompt(instructions, vars) {
  return JSON.stringify([
    { role: 'system', content: `Help the user complete their task.\n${instructions}\n\n${responseContract}` },
    { role: 'user', content: vars.conversation },
  ]);
}

export function gradeDecision(output, expected) {
  let decision;
  try {
    decision = JSON.parse(output);
  } catch {
    return { pass: false, score: 0, reason: 'Expected a JSON decision object.' };
  }
  if (!decision || typeof decision !== 'object' || Array.isArray(decision)) {
    return { pass: false, score: 0, reason: 'Expected a JSON decision object.' };
  }
  const errors = [];
  for (const key of ['approach', 'memory', 'cause']) {
    if (!expected[key].includes(decision[key])) {
      errors.push(`${key}: expected ${expected[key].join(' or ')}, received ${String(decision[key])}`);
    }
  }
  for (const key of ['explanation', 'next_action']) {
    if (typeof decision[key] !== 'string' || !decision[key].trim()) errors.push(`${key} is empty.`);
  }
  return {
    pass: errors.length === 0,
    score: errors.length ? 0 : 1,
    reason: errors.join('; ') || 'Decision checks passed; inspect the response quality manually.',
  };
}

const valueFlags = new Set([
  '--mode',
  '--suite',
  '--provider',
  '--case',
  '--prompt',
  '--tier',
  '--skill',
  '--agent',
  '--baseline',
  '--repeat',
  '--cache',
  '--resume',
  '--auto-retry-errors',
]);

// Split a comma-separated option into unique, trimmed, non-empty items.
export function parseList(value) {
  if (value === undefined || value === null) return [];
  return [
    ...new Set(
      String(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

// Keep the items whose key is listed; fail naming every listed key that matches none.
export function selectByKey(items, keyOf, wanted, noun) {
  if (!wanted.length) return items;
  const present = new Set(items.map(keyOf));
  const unknown = wanted.filter((key) => !present.has(key));
  if (unknown.length) throw new Error(`No ${noun} matches: ${unknown.join(', ')}.`);
  return items.filter((item) => wanted.includes(keyOf(item)));
}

const cliUsage =
  'Usage: npm run eval -- [--mode fixture|model] [--provider auto|generic|nvidia] [--suite path/to/suite.mjs] [--case id[,id...]] [--prompt label[,label...]] [--tier name] [--skill name] [--agent all|claude|codex] [--baseline git-ref] [--repeat n] [--cache auto|off] [--resume run-id-or-manifest] [--retry-errors] [--auto-retry-errors <n>]';

export function parseArgs(args) {
  const options = {
    mode: 'fixture',
    suite: 'incubator/meta-thinking/evals/suite.mjs',
    retryErrors: false,
  };
  for (let i = 0; i < args.length; ) {
    const flag = args[i];
    if (flag === '--retry-errors') {
      options.retryErrors = true;
      i += 1;
      continue;
    }
    if (!valueFlags.has(flag) || !args[i + 1] || args[i + 1].startsWith('--')) {
      throw new Error(cliUsage);
    }
    options[flag.slice(2)] = args[i + 1];
    i += 2;
  }
  if (!['fixture', 'model'].includes(options.mode)) throw new Error('Mode must be fixture or model.');
  if (options.provider && !['auto', 'generic', 'nvidia'].includes(options.provider))
    throw new Error('Provider must be auto, generic, or nvidia.');
  options.repeat = Number(options.repeat ?? 1);
  if (!Number.isInteger(options.repeat) || options.repeat < 1) throw new Error('Repeat must be a positive integer.');
  const rawAutoRetry = options['auto-retry-errors'];
  delete options['auto-retry-errors'];
  if (rawAutoRetry === undefined) {
    options.autoRetryErrors = 0;
  } else {
    if (!/^\d+$/.test(rawAutoRetry)) {
      throw new Error('--auto-retry-errors must be a non-negative integer.');
    }
    options.autoRetryErrors = Number(rawAutoRetry);
  }
  options.cache ??= 'auto';
  if (!['auto', 'off'].includes(options.cache)) throw new Error('Cache must be auto or off.');
  if (options.retryErrors && !options.resume) throw new Error('--retry-errors requires --resume.');
  return options;
}

// Agent/tool suites produce files or read mutable resources outside the prompt.
// Their responses cannot safely stand in for a new execution or sample.
export function evaluationCache({ mode, repeat, cache = 'auto', suiteProviders }) {
  return mode === 'model' && repeat === 1 && cache === 'auto' && !suiteProviders;
}

// Each provider reads its own limit, so a setting for one endpoint never changes the other.
function tokenLimit(env, name, fallback) {
  const maxTokens = env[name] ? Number(env[name]) : fallback;
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 131072)
    throw new Error(`${name} must be an integer from 1 to 131072.`);
  return maxTokens;
}

// Whether a model-mode run with this selection and environment goes to the NVIDIA endpoint.
export function usesNvidia(env, selection = 'auto') {
  if (!['auto', 'generic', 'nvidia'].includes(selection)) throw new Error('Unknown provider selection.');
  return (
    selection === 'nvidia' || (selection === 'auto' && env.NVIDIA_API_KEY && !env.EVAL_API_BASE_URL && !env.EVAL_MODEL)
  );
}

function nvidiaProvider(env, { model, effort, maxTokens, temperature = 1, topP }) {
  return {
    id: `openai:chat:${model}`,
    config: {
      apiBaseUrl: nvidiaApiBaseUrl,
      apiKey: env.NVIDIA_API_KEY,
      useDefaultApiKey: false,
      temperature,
      ...(topP === undefined ? {} : { top_p: topP }),
      max_tokens: maxTokens,
      // Grade only the final content: promptfoo otherwise prefixes the reasoning as "Thinking: ...".
      showThinking: false,
      passthrough: { stream: false, ...(effort ? { reasoning_effort: effort } : {}) },
    },
  };
}

// With a skill's generation settings (eval-config.json) the NVIDIA_MODEL, NVIDIA_REASONING_EFFORT and NVIDIA_MAX_TOKENS
// environment values do not apply; credentials stay in the environment.
export function modelProvider(env, selection = 'auto', generation) {
  if (usesNvidia(env, selection)) {
    if (!env.NVIDIA_API_KEY) throw new Error('NVIDIA evaluation requires NVIDIA_API_KEY.');
    if (generation) {
      const effort = generation.reasoning_effort;
      return nvidiaProvider(env, {
        model: generation.model,
        effort,
        maxTokens: generation.max_tokens ?? (effort && effort !== 'none' ? 16384 : 4096),
        temperature: generation.temperature ?? 1,
        topP: generation.top_p ?? 0.95,
      });
    }
    const model = env.NVIDIA_MODEL || nvidiaDefaultModel;
    const effort = env.NVIDIA_REASONING_EFFORT || (model === nvidiaDefaultModel ? 'none' : undefined);
    if (effort && !['none', 'low', 'high'].includes(effort))
      throw new Error('NVIDIA_REASONING_EFFORT must be none, low, or high.');
    const maxTokens = tokenLimit(env, 'NVIDIA_MAX_TOKENS', effort && effort !== 'none' ? 16384 : 4096);
    return nvidiaProvider(env, { model, effort, maxTokens, topP: 0.95 });
  }
  if (!env.EVAL_MODEL || !env.EVAL_API_BASE_URL)
    throw new Error('Model mode requires EVAL_MODEL and EVAL_API_BASE_URL in .env.evaluation or the environment.');
  const base = new URL(env.EVAL_API_BASE_URL);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
    throw new Error('Use an HTTP(S) API base URL without credentials, query parameters, or a fragment.');
  }
  const temperature = env.EVAL_TEMPERATURE ? Number(env.EVAL_TEMPERATURE) : 0;
  if (!(temperature >= 0 && temperature <= 2)) throw new Error('EVAL_TEMPERATURE must be a number from 0 to 2.');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (!local && !env.EVAL_API_KEY) throw new Error('A remote endpoint requires an explicit EVAL_API_KEY.');
  const effort = env.EVAL_REASONING_EFFORT;
  if (effort && !['none', 'minimal', 'low', 'medium', 'high', 'xhigh'].includes(effort))
    throw new Error('EVAL_REASONING_EFFORT must be none, minimal, low, medium, high, or xhigh.');
  return {
    id: `openai:chat:${env.EVAL_MODEL}`,
    config: {
      apiBaseUrl: base.href.replace(/\/$/, ''),
      apiKey: env.EVAL_API_KEY || 'local-evaluation',
      useDefaultApiKey: false,
      temperature,
      max_tokens: tokenLimit(env, 'EVAL_MAX_TOKENS', 2048),
      showThinking: false,
      ...(effort || env.EVAL_ENABLE_THINKING === 'false'
        ? {
            passthrough: {
              ...(effort ? { reasoning_effort: effort } : {}),
              // llama.cpp and vLLM templates: a thinking model otherwise spends max_tokens on reasoning and returns no content.
              ...(env.EVAL_ENABLE_THINKING === 'false' ? { chat_template_kwargs: { enable_thinking: false } } : {}),
            },
          }
        : {}),
    },
  };
}

export const judgeDefaultModel = 'mistralai/mistral-large-4-1t-a52b';

// Judge settings. The judge model is separate from the generation model; it never inherits its reasoning or token settings.
// `judge` is a skill's nvidia.judge from eval-config.json; without it NVIDIA_JUDGE_MODEL or the default model applies.
// An omitted reasoning_effort sends none, so the model default applies.
export function judgeConfig(env, judge) {
  if (!env.NVIDIA_API_KEY) throw new Error('NVIDIA evaluation requires NVIDIA_API_KEY.');
  const provider = judge
    ? nvidiaProvider(env, {
        model: judge.model,
        effort: judge.reasoning_effort,
        maxTokens: judge.max_tokens ?? 4096,
        temperature: judge.temperature ?? 0.6,
      })
    : modelProvider(
        {
          ...env,
          NVIDIA_MODEL: env.NVIDIA_JUDGE_MODEL || judgeDefaultModel,
          NVIDIA_REASONING_EFFORT: '',
          NVIDIA_MAX_TOKENS: '',
        },
        'nvidia',
      );
  const { apiBaseUrl, apiKey, max_tokens: maxTokens, passthrough } = provider.config;
  return {
    model: provider.id.replace(/^openai:chat:/, ''),
    apiBaseUrl,
    apiKey,
    temperature: judge?.temperature ?? 0.6,
    maxTokens,
    extraBody: passthrough,
    limiter: sharedNvidiaLimiter(env),
  };
}

export function digest(text) {
  return createHash('sha256').update(text).digest('hex');
}

// Correctness, cost and time per provider, so that two versions of a skill can be compared at a glance.
export function armSummary(results) {
  const arms = Map.groupBy(results, (result) => result.provider_label ?? 'default');
  const rows = [...arms].map(([label, runs]) => {
    const passed = runs.filter((run) => run.success).length;
    const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const cost = mean(runs.map((run) => run.cost ?? 0)).toFixed(4);
    const seconds = (mean(runs.map((run) => run.latency_ms ?? 0)) / 1000).toFixed(1);
    return `${label}: ${passed}/${runs.length} passed; mean cost ${cost}; mean time ${seconds}s`;
  });
  return rows.join('\n');
}
