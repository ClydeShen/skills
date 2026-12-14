import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { configParameters, loadEvalConfig, resolveSkill, validateEvalConfig } from './eval-config.mjs';
import { judgeProvider, stubJudge } from './judge-provider.mjs';
import { judgeConfig, modelProvider } from './lib.mjs';
import { buildFingerprint } from './manifest.mjs';
import { createConfiguredVisionJudge } from './vision-judge.mjs';

const repo = new URL('../', import.meta.url);
const schema = JSON.parse(await readFile(new URL('evals/eval-config.schema.json', repo), 'utf8'));
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);

const config = {
  nvidia: {
    generation: { model: 'gen/m', reasoning_effort: 'low', max_tokens: 1000, temperature: 0.5, top_p: 0.9 },
    judge: { model: 'judge/m', reasoning_effort: 'none', temperature: 0.2, max_tokens: 512 },
  },
  notes: 'test',
};

test('every incubator skill with evals has a valid eval-config.json that names the schema', async () => {
  const skills = (await readdir(new URL('incubator/', repo), { withFileTypes: true })).filter((entry) =>
    entry.isDirectory(),
  );
  let checked = 0;
  for (const { name } of skills) {
    const dir = new URL(`incubator/${name}/evals/`, repo);
    if (!(await readdir(dir).catch(() => null))) continue;
    const data = JSON.parse(await readFile(new URL('eval-config.json', dir), 'utf8'));
    assert.equal(data.$schema, '../../../evals/eval-config.schema.json', name);
    assert.ok(validate(data), `${name}: ${JSON.stringify(validate.errors)}`);
    validateEvalConfig(data, name);
    checked += 1;
  }
  assert.ok(checked >= 6);
});

test('the schema rejects unknown keys and out-of-range values', () => {
  assert.ok(validate(config));
  assert.ok(!validate({ ...config, extra: 1 }));
  assert.ok(!validate({ ...config, nvidia: { generation: { model: 'a', top_p: 2 } } }));
  assert.ok(!validate({ ...config, nvidia: { judge: { model: 'a' } } }));
  assert.throws(() => validateEvalConfig({ ...config, extra: 1 }), /not allowed/);
  assert.throws(() => validateEvalConfig({ ...config, nvidia: { generation: { model: 'a', top_p: 2 } } }), /top_p/);
  assert.throws(() => validateEvalConfig({ ...config, notes: '' }), /notes/);
});

test('the skill comes from --skill, else from an incubator suite path', () => {
  assert.equal(resolveSkill({ skill: 'to-epic', suite: 'evals/scenario-suite.mjs' }), 'to-epic');
  assert.equal(resolveSkill({ suite: 'incubator/tech-humanizer/evals/suite.mjs' }), 'tech-humanizer');
  assert.equal(resolveSkill({ suite: 'evals/scenario-suite.mjs' }), null);
  assert.throws(() => resolveSkill({ skill: '../x' }), /Invalid skill/);
});

test('loading returns null when the file is absent and refuses an invalid file', async () => {
  const base = await mkdtemp(join(tmpdir(), 'evalcfg-'));
  assert.equal(await loadEvalConfig('a', base), null);
  await mkdir(join(base, 'incubator/a/evals'), { recursive: true });
  await writeFile(join(base, 'incubator/a/evals/eval-config.json'), JSON.stringify({ notes: 'x' }));
  await assert.rejects(loadEvalConfig('a', base), /incubator\/a\/evals\/eval-config.json: nvidia/);
  await writeFile(join(base, 'incubator/a/evals/eval-config.json'), JSON.stringify(config));
  const loaded = await loadEvalConfig('a', base);
  assert.match(loaded.sha256, /^[0-9a-f]{64}$/);
  assert.equal(loaded.path, 'incubator/a/evals/eval-config.json');
});

test('the config overrides the NVIDIA model environment values', () => {
  const env = {
    NVIDIA_API_KEY: 'k',
    NVIDIA_MODEL: 'env/m',
    NVIDIA_REASONING_EFFORT: 'high',
    NVIDIA_MAX_TOKENS: '99',
  };
  const provider = modelProvider(env, 'nvidia', config.nvidia.generation);
  assert.equal(provider.id, 'openai:chat:gen/m');
  assert.equal(provider.config.max_tokens, 1000);
  assert.equal(provider.config.temperature, 0.5);
  assert.equal(provider.config.top_p, 0.9);
  assert.equal(provider.config.passthrough.reasoning_effort, 'low');
  assert.equal(modelProvider(env, 'nvidia').id, 'openai:chat:env/m');
  const bare = modelProvider(env, 'nvidia', { model: 'gen/m' });
  assert.equal(bare.config.passthrough.reasoning_effort, undefined);
});

test('judge settings come from the skill when given and from the environment otherwise', () => {
  const env = { NVIDIA_API_KEY: 'k', NVIDIA_JUDGE_MODEL: 'env/judge' };
  const set = judgeConfig(env, config.nvidia.judge);
  assert.equal(set.model, 'judge/m');
  assert.equal(set.temperature, 0.2);
  assert.equal(set.maxTokens, 512);
  assert.equal(set.extraBody.reasoning_effort, 'none');
  const omitted = judgeConfig(env, { model: 'judge/m' });
  assert.equal(omitted.extraBody.reasoning_effort, undefined);
  assert.equal(omitted.temperature, 0.6);
  assert.equal(omitted.maxTokens, 4096);
  assert.equal(judgeConfig(env).model, 'env/judge');
  assert.throws(() => judgeConfig({}, config.nvidia.judge), /NVIDIA_API_KEY/);
});

test('the shared judge provider is a stub in fixture mode and records the judge model otherwise', async () => {
  assert.equal(await judgeProvider({ mode: 'fixture' }), stubJudge);
  const seen = [];
  const load = async (id, options) => {
    seen.push({ id, options });
    return { id: () => id, callApi: async () => ({ output: 'ok' }) };
  };
  const judge = await judgeProvider({
    mode: 'model',
    env: { NVIDIA_API_KEY: 'k' },
    judge: config.nvidia.judge,
    load,
  });
  assert.equal(seen[0].id, 'openai:chat:judge/m');
  assert.equal(seen[0].options.options.config.passthrough.reasoning_effort, 'none');
  assert.equal(seen[0].options.options.config.max_tokens, 512);
  const response = await judge.callApi('p', {}, {});
  assert.equal(response.metadata.judge_model, 'judge/m');
});

test('the judge is asked again when it gives no usable verdict, at most three times', async () => {
  const judgeAnswering = async (answers) => {
    let calls = 0;
    const load = async (id) => ({ id: () => id, callApi: async () => ({ output: answers[calls++] }) });
    const env = { NVIDIA_API_KEY: 'k' };
    const judge = await judgeProvider({ mode: 'model', env, judge: config.nvidia.judge, load });
    const { output } = await judge.callApi('p', {}, {});
    return { output, calls };
  };
  const verdict = '{"pass": false, "score": 0, "reason": "r"}';
  assert.deepEqual(await judgeAnswering([verdict]), { output: verdict, calls: 1 });
  assert.deepEqual(await judgeAnswering(['no verdict', verdict]), { output: verdict, calls: 2 });
  assert.equal((await judgeAnswering(['a', 'b', 'c', verdict])).calls, 3);
});

test('the image judge takes the skill judge settings through the same path', () => {
  const env = { NVIDIA_API_KEY: 'k' };
  const instance = createConfiguredVisionJudge({ env, evalConfig: config });
  assert.equal(instance.id(), 'vision-judge:judge/m');
  assert.equal(createConfiguredVisionJudge({ env }).id(), 'vision-judge:mistralai/mistral-large-4-1t-a52b');
});

test('the fingerprint changes when the judge model or the config file changes', () => {
  const loaded = (judgeModel, sha256 = 'a'.repeat(64)) => ({
    path: 'incubator/a/evals/eval-config.json',
    sha256,
    config: { nvidia: { ...config.nvidia, judge: { ...config.nvidia.judge, model: judgeModel } } },
  });
  const print = (item) =>
    JSON.stringify(
      buildFingerprint({ mode: 'model', suite: 's', suite_sha256: 'x', parameters: configParameters(item) }),
    );
  assert.equal(print(loaded('j1')), print(loaded('j1')));
  assert.notEqual(print(loaded('j1')), print(loaded('j2')));
  assert.notEqual(print(loaded('j1')), print(loaded('j1', 'b'.repeat(64))));
});
