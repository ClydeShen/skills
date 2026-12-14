import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const efforts = ['none', 'low', 'high', 'max'];
const modelKeys = ['model', 'reasoning_effort', 'max_tokens', 'temperature', 'top_p'];

// The skill whose evaluation configuration applies: --skill wins, else the incubator folder of the suite path.
export function resolveSkill({ skill, suite }, base = root) {
  if (skill) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(skill)) throw new Error(`Invalid skill name "${skill}".`);
    return skill;
  }
  const path = relative(base, resolve(base, suite ?? '')).replaceAll('\\', '/');
  return path.match(/^incubator\/([^/]+)\//)?.[1] ?? null;
}

const evalConfigPath = (skill) => `incubator/${skill}/evals/eval-config.json`;

function checkModel(value, where) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${where} must be an object.`);
  for (const key of Object.keys(value))
    if (!modelKeys.includes(key)) throw new Error(`${where}.${key} is not allowed.`);
  if (typeof value.model !== 'string' || !value.model) throw new Error(`${where}.model must be a non-empty string.`);
  if (value.reasoning_effort !== undefined && !efforts.includes(value.reasoning_effort))
    throw new Error(`${where}.reasoning_effort must be ${efforts.join(', ')}.`);
  const { max_tokens: max, temperature, top_p: topP } = value;
  if (max !== undefined && !(Number.isInteger(max) && max >= 1 && max <= 131072))
    throw new Error(`${where}.max_tokens must be an integer from 1 to 131072.`);
  if (temperature !== undefined && !(typeof temperature === 'number' && temperature >= 0 && temperature <= 2))
    throw new Error(`${where}.temperature must be a number from 0 to 2.`);
  if (topP !== undefined && !(typeof topP === 'number' && topP >= 0 && topP <= 1))
    throw new Error(`${where}.top_p must be a number from 0 to 1.`);
}

// Lightweight check at run time; the schema next to this file is validated by the repository tests.
export function validateEvalConfig(config, path = 'eval-config.json') {
  const fail = (message) => {
    throw new Error(`${path}: ${message}`);
  };
  if (!config || typeof config !== 'object' || Array.isArray(config)) fail('must be an object.');
  for (const key of Object.keys(config))
    if (!['$schema', 'nvidia', 'unit_timeout_ms', 'notes'].includes(key)) fail(`${key} is not allowed.`);
  if (typeof config.notes !== 'string' || !config.notes) fail('notes must be a non-empty string.');
  if (config.unit_timeout_ms !== undefined && !(Number.isInteger(config.unit_timeout_ms) && config.unit_timeout_ms > 0))
    fail('unit_timeout_ms must be a positive integer.');
  const nvidia = config.nvidia;
  if (!nvidia || typeof nvidia !== 'object' || Array.isArray(nvidia)) fail('nvidia must be an object.');
  for (const key of Object.keys(nvidia))
    if (!['generation', 'judge'].includes(key)) fail(`nvidia.${key} is not allowed.`);
  try {
    checkModel(nvidia.generation, 'nvidia.generation');
    if (nvidia.judge !== undefined) checkModel(nvidia.judge, 'nvidia.judge');
  } catch (error) {
    fail(error.message);
  }
  return config;
}

// Returns { skill, path, sha256, config }, or null when the skill has no file. A present file must be valid.
export async function loadEvalConfig(skill, base = root) {
  if (!skill) return null;
  const path = evalConfigPath(skill);
  const file = resolve(base, path);
  if (!existsSync(file)) return null;
  const source = await readFile(file, 'utf8');
  let config;
  try {
    config = JSON.parse(source);
  } catch (error) {
    throw new Error(`${path}: invalid JSON: ${error.message}`);
  }
  validateEvalConfig(config, path);
  return { skill, path, sha256: createHash('sha256').update(source).digest('hex'), config };
}

export function missingConfigMessage(skill) {
  return `Model mode on the NVIDIA provider for skill "${skill}" needs ${evalConfigPath(skill)}; create it (see docs/prompt-evaluation.md#per-skill-evaluation-configuration).`;
}

export function describeModels(loaded) {
  const { generation, judge } = loaded.config.nvidia;
  return `Models from ${loaded.path}: generation ${generation.model}, judge ${judge ? judge.model : 'none'}`;
}

// Settings recorded in the run fingerprint and the report, so a changed model or file refuses --resume.
export function configParameters(loaded) {
  const judge = loaded.config.nvidia.judge;
  return {
    eval_config: loaded.path,
    eval_config_sha256: loaded.sha256,
    ...(judge
      ? {
          judge_model: judge.model,
          judge_reasoning_effort: judge.reasoning_effort,
          judge_temperature: judge.temperature,
          judge_max_tokens: judge.max_tokens,
        }
      : {}),
  };
}
