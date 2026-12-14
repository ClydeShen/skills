import { judgeConfig } from './lib.mjs';
import { limitedProvider } from './rate-limit.mjs';

// Fixture mode grades with this stub so the assertion wiring runs offline; no grader is called.
export const stubJudge = {
  id: () => 'stub-judge',
  callApi: async () => ({
    output: JSON.stringify({ pass: true, score: 1, reason: 'Synthetic replay: no grader was called.' }),
  }),
};

// A judge sometimes answers without a usable verdict. That says nothing about the output under test, so ask again.
const judgeAttempts = 3;
function hasVerdict(output) {
  if (typeof output !== 'string') return typeof output?.pass === 'boolean';
  try {
    return typeof JSON.parse(output.slice(output.indexOf('{'), output.lastIndexOf('}') + 1)).pass === 'boolean';
  } catch {
    return false;
  }
}

// The grader for promptfoo model-graded assertions (`provider:` of llm-rubric). Every suite gets it here, with its
// skill's nvidia.judge settings: one slot in the shared NVIDIA schedule per request, judge model recorded on each row.
export async function judgeProvider({ mode, env = process.env, judge, load } = {}) {
  if (mode === 'fixture') return stubJudge;
  const { model, apiBaseUrl, apiKey, temperature, maxTokens, extraBody, limiter } = judgeConfig(env, judge);
  const loadApiProvider = load ?? (async (...args) => (await import('promptfoo')).default.loadApiProvider(...args));
  const inner = await loadApiProvider(`openai:chat:${model}`, {
    options: {
      config: {
        apiBaseUrl,
        apiKey,
        useDefaultApiKey: false,
        temperature,
        max_tokens: maxTokens,
        showThinking: false,
        passthrough: extraBody,
      },
    },
  });
  const limited = limitedProvider(inner, limiter);
  return {
    ...limited,
    async callApi(prompt, context, options) {
      let response;
      for (let attempt = 1; attempt <= judgeAttempts; attempt += 1) {
        response = await limited.callApi(prompt, context, options);
        if (response?.error || hasVerdict(response?.output)) break;
      }
      return { ...response, metadata: { ...response?.metadata, judge_model: model } };
    },
  };
}
