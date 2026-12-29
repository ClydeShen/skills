import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { signTestP } from '../../../evals/compare.mjs';
import { loadEvalConfig, missingConfigMessage } from '../../../evals/eval-config.mjs';
import { judgeConfig, judgeDefaultModel, modelProvider, nvidiaApiBaseUrl, usesNvidia } from '../../../evals/lib.mjs';
import { isFatalAuthError } from '../../../evals/manifest.mjs';
import { isNvidiaProvider, limitedProvider, retryDelayMs, sharedNvidiaLimiter } from '../../../evals/rate-limit.mjs';
import {
  ALL_SKILL_IDS,
  AVOID_AI_WRITING_PATTERNS_SECTIONS,
  buildSkillPrompt,
  EXTERNAL_SKILL_IDS,
  extractSkillOutput,
  loadSampleSkills,
  resolveSepiaReferences,
} from './sample-skills-loader.mjs';

const require = createRequire(import.meta.url);
const checkDeterministic = require('./assertions.cjs');

const suiteDir = fileURLToPath(new URL('./', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));
const defaultCasesPath = path.join(suiteDir, 'benchmark-ab-cases.json');
const defaultDraftsDir = path.join(repoRoot, 'evals', '.local', 'benchmark-ab-drafts');

export const DIMENSIONS = [
  'meaning_and_fidelity',
  'structure_and_weight',
  'ai_tell_removal',
  'voice_and_naturalness',
  'conciseness_and_clarity',
];

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function formatError(errOrMessage) {
  if (errOrMessage instanceof Error) return errOrMessage.message;
  if (typeof errOrMessage === 'string') return errOrMessage;
  if (errOrMessage && typeof errOrMessage === 'object') {
    if (typeof errOrMessage.message === 'string') return errOrMessage.message;
    return JSON.stringify(errOrMessage);
  }
  return 'Unknown provider error.';
}

function mergeTokenUsage(acc, addition) {
  if (!addition || typeof addition !== 'object') return;
  for (const key of ['prompt', 'completion', 'cached', 'total', 'numRequests']) {
    if (typeof addition[key] === 'number' && Number.isFinite(addition[key])) {
      acc[key] += addition[key];
    }
  }
}

function createUsageAccumulator() {
  return {
    tokenUsage: { prompt: 0, completion: 0, cached: 0, total: 0, numRequests: 0 },
    cost: 0,
    record(response) {
      if (!response || typeof response !== 'object') return;
      mergeTokenUsage(this.tokenUsage, response.tokenUsage);
      if (typeof response.cost === 'number' && Number.isFinite(response.cost)) {
        this.cost += response.cost;
      }
    },
  };
}

function extractJsonObject(output) {
  if (output && typeof output === 'object' && !Array.isArray(output)) return output;
  if (typeof output !== 'string') throw new Error('Expected a JSON object string.');
  const text = output.trim();
  try {
    const direct = JSON.parse(text);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct;
  } catch {
    // Fall through to embedded JSON extraction.
  }
  const end = text.lastIndexOf('}');
  for (let start = text.indexOf('{'); start !== -1 && start < end; start = text.indexOf('{', start + 1)) {
    try {
      const candidate = JSON.parse(text.slice(start, end + 1));
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) return candidate;
    } catch {
      // Try next opening brace.
    }
  }
  throw new Error('Could not parse a valid JSON object from model output.');
}

async function callWithTimeoutAndRetries(
  callable,
  payload,
  { parseResponse, maxAttempts = 3, perCallTimeoutMs = 300_000, retryBaseMs = 0, sleep = defaultSleep, usage } = {},
) {
  let lastError = 'Provider call failed.';
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let timer;
    let rawResponse;
    try {
      const invokePromise = Promise.resolve().then(() => callable(payload));
      if (perCallTimeoutMs > 0 && Number.isFinite(perCallTimeoutMs)) {
        const timeoutPromise = new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`Provider call timed out after ${perCallTimeoutMs}ms.`)),
            perCallTimeoutMs,
          );
          timer.unref?.();
        });
        rawResponse = await Promise.race([invokePromise, timeoutPromise]);
      } else {
        rawResponse = await invokePromise;
      }
    } catch (error) {
      lastError = formatError(error);
      if (isFatalAuthError(lastError)) {
        const fatal = new Error(lastError);
        fatal.fatalAuth = true;
        throw fatal;
      }
      if (attempt < maxAttempts) {
        const delay = retryBaseMs > 0 ? retryDelayMs(null, attempt, retryBaseMs) : 0;
        if (delay > 0) await sleep(delay);
        continue;
      }
      throw new Error(lastError);
    } finally {
      if (timer) clearTimeout(timer);
    }

    const normalized =
      typeof rawResponse === 'string'
        ? { output: rawResponse }
        : rawResponse && typeof rawResponse === 'object'
          ? rawResponse
          : { output: undefined };

    if (usage) usage.record(normalized);

    if (normalized.error) {
      lastError = formatError(normalized.error);
      if (isFatalAuthError(lastError)) {
        const fatal = new Error(lastError);
        fatal.fatalAuth = true;
        throw fatal;
      }
      if (attempt < maxAttempts) {
        const delay = retryBaseMs > 0 ? retryDelayMs(normalized.retryAfter, attempt, retryBaseMs) : 0;
        if (delay > 0) await sleep(delay);
        continue;
      }
      throw new Error(lastError);
    }

    try {
      const parsed = parseResponse(normalized.output);
      return { parsed, rawOutput: normalized.output, response: normalized };
    } catch (parseError) {
      lastError = formatError(parseError);
      if (attempt < maxAttempts) {
        const delay = retryBaseMs > 0 ? retryDelayMs(null, attempt, retryBaseMs) : 0;
        if (delay > 0) await sleep(delay);
        continue;
      }
      throw new Error(lastError);
    }
  }
  throw new Error(lastError);
}

export function assignBlindSlots(caseIndex, opponentIndex, opponentId) {
  if (!Number.isInteger(caseIndex) || caseIndex < 0) {
    throw new Error(`caseIndex must be a non-negative integer (received ${caseIndex}).`);
  }
  if (!Number.isInteger(opponentIndex) || opponentIndex < 0) {
    throw new Error(`opponentIndex must be a non-negative integer (received ${opponentIndex}).`);
  }
  if (!opponentId || opponentId === 'tech-humanizer') {
    throw new Error(`Invalid opponentId: ${opponentId}`);
  }
  const techInA = (caseIndex + opponentIndex) % 2 === 0;
  return techInA
    ? { order: 'AB', slot_a_skill: 'tech-humanizer', slot_b_skill: opponentId }
    : { order: 'BA', slot_a_skill: opponentId, slot_b_skill: 'tech-humanizer' };
}

export function buildBlindJudgePrompt({ caseEntry, draftA, draftB }) {
  if (!caseEntry || typeof caseEntry.request !== 'string') {
    throw new Error('buildBlindJudgePrompt requires a valid caseEntry.');
  }
  if (typeof draftA !== 'string' || typeof draftB !== 'string') {
    throw new Error('buildBlindJudgePrompt requires string Draft A and Draft B.');
  }

  const system = [
    'You are an impartial, blind writing-quality evaluator comparing two anonymized drafts (Draft A and Draft B) produced from the same source request.',
    'Do not guess or reward specific tool names, meta-wrappers, or arbitrary length.',
    'Score each draft independently from 1 (poor) to 5 (excellent) on these five dimensions:',
    '1. meaning_and_fidelity: preserves every source fact, number, identifier, condition, uncertainty/modality, negation, and safety rule without unsupported additions or omissions.',
    '2. structure_and_weight: puts the main point or urgent notice first, orders supporting detail cleanly, keeps genre-appropriate layout (e.g., flat reference vs connected prose), and gives proportional weight.',
    '3. ai_tell_removal: removes chatbot wrappers, throat-clearing, promotional fluff, inflated significance, mechanical parallelisms, and leaked artifacts.',
    '4. voice_and_naturalness: reads like a real human writing for the stated audience and register without robotic uniformity or fabricated persona.',
    '5. conciseness_and_clarity: direct, readable, active where appropriate, free of redundant restatement.',
    '',
    'Method: verify each requirement in the rubric against both drafts and cite exact quoted failure/difference spans in evidence_quotes.',
    'Any human reference baseline, if provided, illustrates meaning, weight, and overall shape only — do not compare wording or require slips in the reference, and do not treat the reference as a source of extra facts.',
    '',
    'Return ONLY one valid JSON object matching this exact schema (no markdown fences or prose outside it):',
    '{',
    '  "draft_a_scores": { "meaning_and_fidelity": 1, "structure_and_weight": 1, "ai_tell_removal": 1, "voice_and_naturalness": 1, "conciseness_and_clarity": 1 },',
    '  "draft_b_scores": { "meaning_and_fidelity": 1, "structure_and_weight": 1, "ai_tell_removal": 1, "voice_and_naturalness": 1, "conciseness_and_clarity": 1 },',
    '  "dimension_winners": { "meaning_and_fidelity": "A|B|tie", "structure_and_weight": "A|B|tie", "ai_tell_removal": "A|B|tie", "voice_and_naturalness": "A|B|tie", "conciseness_and_clarity": "A|B|tie" },',
    '  "overall_winner": "A|B|tie",',
    '  "evidence_quotes": { "draft_a_issues": ["string"], "draft_b_issues": ["string"], "key_difference": "string" }',
    '}',
  ].join('\n');

  const userParts = [`Case ID: ${caseEntry.case_id}`, `Original Request:\n${caseEntry.request}`];
  if (caseEntry.rubric) {
    userParts.push(`Evaluation Rubric:\n${caseEntry.rubric}`);
  }
  if (caseEntry.reference) {
    userParts.push(
      `Human Reference Baseline (meaning, weight, and shape only; not wording or extra facts):\n${caseEntry.reference}`,
    );
  }
  userParts.push(`=== Draft A ===\n${draftA}`);
  userParts.push(`=== Draft B ===\n${draftB}`);

  return JSON.stringify([
    { role: 'system', content: system },
    { role: 'user', content: userParts.join('\n\n') },
  ]);
}

function validateScoreBlock(block, label) {
  if (!block || typeof block !== 'object' || Array.isArray(block)) {
    throw new Error(`${label} must be an object.`);
  }
  const clean = {};
  for (const dim of DIMENSIONS) {
    const val = block[dim];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 1 || val > 5) {
      throw new Error(`${label}.${dim} must be a number between 1 and 5 (received ${String(val)}).`);
    }
    clean[dim] = val;
  }
  return clean;
}

export function validateBlindJudgeResponse(output) {
  const obj = extractJsonObject(output);
  const draft_a_scores = validateScoreBlock(obj.draft_a_scores, 'draft_a_scores');
  const draft_b_scores = validateScoreBlock(obj.draft_b_scores, 'draft_b_scores');

  if (!obj.dimension_winners || typeof obj.dimension_winners !== 'object' || Array.isArray(obj.dimension_winners)) {
    throw new Error('dimension_winners must be an object.');
  }
  const validWinner = new Set(['A', 'B', 'tie']);
  const dimension_winners = {};
  for (const dim of DIMENSIONS) {
    const win = obj.dimension_winners[dim];
    if (!validWinner.has(win)) {
      throw new Error(`dimension_winners.${dim} must be "A", "B", or "tie" (received ${String(win)}).`);
    }
    dimension_winners[dim] = win;
  }

  if (!validWinner.has(obj.overall_winner)) {
    throw new Error(`overall_winner must be "A", "B", or "tie" (received ${String(obj.overall_winner)}).`);
  }

  if (!obj.evidence_quotes || typeof obj.evidence_quotes !== 'object' || Array.isArray(obj.evidence_quotes)) {
    throw new Error('evidence_quotes must be an object.');
  }
  if (
    !Array.isArray(obj.evidence_quotes.draft_a_issues) ||
    !obj.evidence_quotes.draft_a_issues.every((item) => typeof item === 'string')
  ) {
    throw new Error('evidence_quotes.draft_a_issues must be an array of strings.');
  }
  if (
    !Array.isArray(obj.evidence_quotes.draft_b_issues) ||
    !obj.evidence_quotes.draft_b_issues.every((item) => typeof item === 'string')
  ) {
    throw new Error('evidence_quotes.draft_b_issues must be an array of strings.');
  }
  if (typeof obj.evidence_quotes.key_difference !== 'string' || !obj.evidence_quotes.key_difference.trim()) {
    throw new Error('evidence_quotes.key_difference must be a non-empty string.');
  }

  return {
    draft_a_scores,
    draft_b_scores,
    dimension_winners,
    overall_winner: obj.overall_winner,
    evidence_quotes: {
      draft_a_issues: obj.evidence_quotes.draft_a_issues,
      draft_b_issues: obj.evidence_quotes.draft_b_issues,
      key_difference: obj.evidence_quotes.key_difference.trim(),
    },
  };
}

export function mapJudgeVerdictToSkills({ judgeResult, slot_a_skill, slot_b_skill }) {
  const resolveSlot = (choice) => (choice === 'A' ? slot_a_skill : choice === 'B' ? slot_b_skill : 'tie');
  const winner = resolveSlot(judgeResult.overall_winner);
  const dimension_winners_by_skill = {};
  for (const dim of DIMENSIONS) {
    dimension_winners_by_skill[dim] = resolveSlot(judgeResult.dimension_winners[dim]);
  }
  const scores_by_skill = {
    [slot_a_skill]: judgeResult.draft_a_scores,
    [slot_b_skill]: judgeResult.draft_b_scores,
  };
  const meanScore = (scores) => DIMENSIONS.reduce((sum, dim) => sum + scores[dim], 0) / DIMENSIONS.length;
  const mean_scores_by_skill = {
    [slot_a_skill]: Number(meanScore(judgeResult.draft_a_scores).toFixed(3)),
    [slot_b_skill]: Number(meanScore(judgeResult.draft_b_scores).toFixed(3)),
  };
  return {
    winner,
    dimension_winners_by_skill,
    scores_by_skill,
    mean_scores_by_skill,
  };
}

export function runDeterministicChecks(text, checks) {
  if (!checks || Object.keys(checks).length === 0) {
    return { pass: true, reason: 'No deterministic checks configured.' };
  }
  const verdict = checkDeterministic(
    JSON.stringify({ text: String(text ?? ''), user_profile: null, project_profile: null }),
    { vars: { checks, user_profile: null, project_profile: null } },
  );
  return { pass: Boolean(verdict.pass), reason: verdict.reason };
}

const fileWriteQueues = new Map();

async function renameWithRetry(tempPath, filePath, maxAttempts = 5, baseDelayMs = 15) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await rename(tempPath, filePath);
      return;
    } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error?.code) || attempt === maxAttempts) {
        throw error;
      }
      await defaultSleep(baseDelayMs * attempt);
    }
  }
}

async function serializePathWrite(filePath, work) {
  const resolved = path.resolve(filePath);
  const prev = fileWriteQueues.get(resolved) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(work);
  fileWriteQueues.set(resolved, next);
  try {
    return await next;
  } finally {
    if (fileWriteQueues.get(resolved) === next) {
      fileWriteQueues.delete(resolved);
    }
  }
}

export function createDraftStore({ mode = 'fixture', draftsDir = defaultDraftsDir } = {}) {
  const memory = new Map();
  const inFlight = new Map();
  let tempCounter = 0;

  return {
    async getOrGenerate({ caseEntry, skillId, promptMessages, generatorFn }) {
      const promptSerialized = JSON.stringify(promptMessages);
      const promptSha256 = createHash('sha256').update(promptSerialized).digest('hex');
      const cacheKey = `${caseEntry.case_id}::${skillId}::${promptSha256}`;

      if (memory.has(cacheKey)) {
        return { ...memory.get(cacheKey), cache_hit: 'memory' };
      }

      if (inFlight.has(cacheKey)) {
        const shared = await inFlight.get(cacheKey);
        return { ...shared, cache_hit: 'memory' };
      }

      const filePath =
        mode === 'model'
          ? path.join(draftsDir, `${caseEntry.case_id}__${skillId}__${promptSha256.slice(0, 16)}.json`)
          : null;

      const workPromise = (async () => {
        if (filePath && existsSync(filePath)) {
          try {
            const cached = JSON.parse(await readFile(filePath, 'utf8'));
            if (
              cached &&
              cached.prompt_sha256 === promptSha256 &&
              typeof cached.text === 'string' &&
              cached.text.trim()
            ) {
              const entry = {
                text: cached.text,
                envelope: cached.envelope ?? null,
                prompt_sha256: promptSha256,
                cache_hit: 'disk',
              };
              memory.set(cacheKey, entry);
              return entry;
            }
          } catch {
            // Corrupt cache entry: regenerate below.
          }
        }

        const generated = await generatorFn(promptSerialized);
        const entry = {
          text: generated.text,
          envelope: generated.envelope ?? null,
          prompt_sha256: promptSha256,
          cache_hit: 'miss',
        };
        memory.set(cacheKey, entry);

        if (filePath) {
          await serializePathWrite(filePath, async () => {
            await mkdir(path.dirname(filePath), { recursive: true });
            const tempPath = `${filePath}.${process.pid}.${++tempCounter}.${randomUUID().slice(0, 8)}.tmp`;
            try {
              await writeFile(
                tempPath,
                `${JSON.stringify(
                  {
                    case_id: caseEntry.case_id,
                    skill_id: skillId,
                    prompt_sha256: promptSha256,
                    text: entry.text,
                    envelope: entry.envelope,
                    created_at: new Date().toISOString(),
                  },
                  null,
                  2,
                )}\n`,
                'utf8',
              );
              await renameWithRetry(tempPath, filePath);
            } catch (error) {
              await rm(tempPath, { force: true }).catch(() => {});
              throw error;
            }
          });
        }

        return entry;
      })();

      inFlight.set(cacheKey, workPromise);
      try {
        return await workPromise;
      } finally {
        inFlight.delete(cacheKey);
      }
    },
  };
}

function buildFixtureText(caseEntry) {
  if (caseEntry?.checks?.exact) return caseEntry.checks.exact;
  const parts = [...(caseEntry?.checks?.contains ?? []), caseEntry?.checks?.pattern_example ?? '']
    .map((s) => String(s).trim())
    .filter(Boolean);
  return parts.length ? parts.join(' ') : `Synthetic fixture rewrite for ${caseEntry?.case_id ?? 'case'}.`;
}

function createFixtureCaller(casesById) {
  return {
    generate: {
      id: () => 'benchmark-ab-fixture-generator',
      async callApi(serializedPrompt, context) {
        const messages = JSON.parse(serializedPrompt);
        const caseId = context?.vars?.case_id;
        const skillId = context?.vars?.skill_id;
        const caseEntry = context?.vars?.case_entry ?? casesById.get(caseId);
        const text = buildFixtureText(caseEntry);
        const isTechEnvelope = skillId === 'tech-humanizer' || messages[0]?.content?.includes('Initial profiles:');
        const output = isTechEnvelope ? JSON.stringify({ text, user_profile: null, project_profile: null }) : text;
        return {
          output,
          tokenUsage: { prompt: 0, completion: 0, cached: 0, total: 0, numRequests: 1 },
          cost: 0,
        };
      },
    },
    judge: {
      id: () => 'benchmark-ab-fixture-judge',
      async callApi() {
        return {
          output: JSON.stringify({
            draft_a_scores: {
              meaning_and_fidelity: 4,
              structure_and_weight: 4,
              ai_tell_removal: 4,
              voice_and_naturalness: 4,
              conciseness_and_clarity: 4,
            },
            draft_b_scores: {
              meaning_and_fidelity: 4,
              structure_and_weight: 4,
              ai_tell_removal: 4,
              voice_and_naturalness: 4,
              conciseness_and_clarity: 4,
            },
            dimension_winners: {
              meaning_and_fidelity: 'tie',
              structure_and_weight: 'tie',
              ai_tell_removal: 'tie',
              voice_and_naturalness: 'tie',
              conciseness_and_clarity: 'tie',
            },
            overall_winner: 'tie',
            evidence_quotes: {
              draft_a_issues: [],
              draft_b_issues: [],
              key_difference: 'Synthetic fixture replay: no model judge was called.',
            },
          }),
          tokenUsage: { prompt: 0, completion: 0, cached: 0, total: 0, numRequests: 1 },
          cost: 0,
        };
      },
    },
  };
}

async function createDefaultCaller({ mode, env = process.env, evalConfig, providerSelection = 'auto', casesById }) {
  if (mode === 'fixture') {
    return createFixtureCaller(casesById);
  }
  const { default: promptfoo } = await import('promptfoo');
  const genDef = modelProvider(env, providerSelection, evalConfig?.nvidia?.generation);
  const loadedGen = await promptfoo.loadApiProvider(genDef.id, { options: { config: genDef.config } });
  const isNvidia = usesNvidia(env, providerSelection);
  const limiter = isNvidia ? sharedNvidiaLimiter(env) : null;
  const generate = isNvidiaProvider(genDef, nvidiaApiBaseUrl) ? limitedProvider(loadedGen, limiter) : loadedGen;

  let judge;
  if (isNvidia) {
    const jCfg = judgeConfig(env, evalConfig?.nvidia?.judge);
    const loadedJudge = await promptfoo.loadApiProvider(`openai:chat:${jCfg.model}`, {
      options: {
        config: {
          apiBaseUrl: jCfg.apiBaseUrl,
          apiKey: jCfg.apiKey,
          useDefaultApiKey: false,
          temperature: jCfg.temperature,
          max_tokens: jCfg.maxTokens,
          showThinking: false,
          passthrough: jCfg.extraBody,
        },
      },
    });
    judge = limitedProvider(loadedJudge, limiter ?? jCfg.limiter);
  } else {
    judge = generate;
  }
  return { generate, judge };
}

function normalizeCaller(rawCaller) {
  if (rawCaller && typeof rawCaller.callApi === 'function' && !rawCaller.generate) {
    return { generate: rawCaller, judge: rawCaller };
  }
  if (!rawCaller?.generate || !rawCaller?.judge) {
    throw new Error('Caller must provide generate and judge providers with callApi().');
  }
  return rawCaller;
}

export async function runBenchmarkPair({
  caseEntry,
  caseIndex,
  opponentId,
  opponentIndex,
  skillSpecs,
  caller,
  draftStore,
  mode = 'fixture',
  evalConfig,
  perCallTimeoutMs,
  retryBaseMs,
  sleep = defaultSleep,
}) {
  const { generate, judge } = normalizeCaller(caller);
  const effectiveTimeoutMs = perCallTimeoutMs ?? evalConfig?.unit_timeout_ms ?? 300_000;
  const effectiveRetryBaseMs = retryBaseMs ?? (mode === 'model' ? 2000 : 0);
  const usage = createUsageAccumulator();

  try {
    const slots = assignBlindSlots(caseIndex, opponentIndex, opponentId);

    const generateForSkill = async (skillId) => {
      const promptMessages = buildSkillPrompt({
        skillId,
        skillSpec: skillSpecs[skillId],
        caseEntry,
      });
      return draftStore.getOrGenerate({
        caseEntry,
        skillId,
        promptMessages,
        generatorFn: async (promptSerialized) => {
          const { parsed } = await callWithTimeoutAndRetries(
            (p) =>
              generate.callApi(p, {
                vars: { case_id: caseEntry.case_id, skill_id: skillId, case_entry: caseEntry },
              }),
            promptSerialized,
            {
              parseResponse: (raw) => extractSkillOutput(skillId, raw),
              maxAttempts: 3,
              perCallTimeoutMs: effectiveTimeoutMs,
              retryBaseMs: effectiveRetryBaseMs,
              sleep,
              usage,
            },
          );
          return parsed;
        },
      });
    };

    const techDraft = await generateForSkill('tech-humanizer');
    const opponentDraft = await generateForSkill(opponentId);

    const draftA = slots.slot_a_skill === 'tech-humanizer' ? techDraft.text : opponentDraft.text;
    const draftB = slots.slot_b_skill === 'tech-humanizer' ? techDraft.text : opponentDraft.text;

    const judgePrompt = buildBlindJudgePrompt({ caseEntry, draftA, draftB });
    const { parsed: judgeResult } = await callWithTimeoutAndRetries(
      (p) => judge.callApi(p, { vars: { case_id: caseEntry.case_id, opponent_skill: opponentId } }),
      judgePrompt,
      {
        parseResponse: validateBlindJudgeResponse,
        maxAttempts: 3,
        perCallTimeoutMs: effectiveTimeoutMs,
        retryBaseMs: effectiveRetryBaseMs,
        sleep,
        usage,
      },
    );

    const mapped = mapJudgeVerdictToSkills({
      judgeResult,
      slot_a_skill: slots.slot_a_skill,
      slot_b_skill: slots.slot_b_skill,
    });

    const deterministic = {
      'tech-humanizer': runDeterministicChecks(techDraft.text, caseEntry.checks),
      [opponentId]: runDeterministicChecks(opponentDraft.text, caseEntry.checks),
    };

    const techDiagnostics = caseEntry.tech_humanizer_diagnostic_checks
      ? checkDeterministic(
          JSON.stringify(
            techDraft.envelope ?? {
              text: techDraft.text,
              user_profile: null,
              project_profile: null,
            },
          ),
          {
            vars: {
              checks: caseEntry.tech_humanizer_diagnostic_checks,
              user_profile: null,
              project_profile: null,
            },
          },
        )
      : null;

    const payload = {
      case_id: caseEntry.case_id,
      genre: caseEntry.genre,
      sepia_references: resolveSepiaReferences(caseEntry.sepia_route),
      opponent_skill: opponentId,
      order: slots.order,
      slot_a_skill: slots.slot_a_skill,
      slot_b_skill: slots.slot_b_skill,
      winner: mapped.winner,
      overall_winner_slot: judgeResult.overall_winner,
      dimension_winners: mapped.dimension_winners_by_skill,
      scores_by_skill: mapped.scores_by_skill,
      mean_scores_by_skill: mapped.mean_scores_by_skill,
      draft_a_scores: judgeResult.draft_a_scores,
      draft_b_scores: judgeResult.draft_b_scores,
      evidence_quotes: judgeResult.evidence_quotes,
      deterministic,
      ...(techDiagnostics
        ? { tech_humanizer_diagnostics: { pass: techDiagnostics.pass, reason: techDiagnostics.reason } }
        : {}),
      draft_cache: {
        'tech-humanizer': techDraft.cache_hit,
        [opponentId]: opponentDraft.cache_hit,
      },
      drafts: {
        'tech-humanizer': techDraft.text,
        [opponentId]: opponentDraft.text,
      },
    };

    return {
      output: JSON.stringify(payload),
      payload,
      tokenUsage: usage.tokenUsage,
      cost: usage.cost,
    };
  } catch (error) {
    return {
      error: formatError(error),
      fatalAuth: Boolean(error?.fatalAuth),
      tokenUsage: usage.tokenUsage,
      cost: usage.cost,
    };
  }
}

export function gradePairResult(output) {
  let payload;
  try {
    payload = typeof output === 'string' ? JSON.parse(output) : output;
  } catch {
    return { pass: false, score: 0, reason: 'Expected a valid JSON benchmark A/B payload.' };
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { pass: false, score: 0, reason: 'Benchmark A/B payload must be an object.' };
  }
  if (payload.error) {
    return { pass: false, score: 0, reason: `Benchmark pair error: ${payload.error}` };
  }
  const opponent = payload.opponent_skill;
  if (!opponent || !payload.slot_a_skill || !payload.slot_b_skill) {
    return { pass: false, score: 0, reason: 'Benchmark A/B payload missing opponent or slot metadata.' };
  }
  if (!['tech-humanizer', opponent, 'tie'].includes(payload.winner)) {
    return { pass: false, score: 0, reason: `Invalid winner "${String(payload.winner)}" in payload.` };
  }
  if (!payload.scores_by_skill?.['tech-humanizer'] || !payload.scores_by_skill?.[opponent]) {
    return { pass: false, score: 0, reason: 'Benchmark A/B payload missing scores_by_skill.' };
  }

  const techMean = payload.mean_scores_by_skill?.['tech-humanizer'] ?? 0;
  const oppMean = payload.mean_scores_by_skill?.[opponent] ?? 0;
  const score = payload.winner === 'tech-humanizer' ? 1 : payload.winner === 'tie' ? 0.5 : 0;

  return {
    pass: true,
    score,
    reason: `winner=${payload.winner} (order=${payload.order}; tech-humanizer=${techMean}, ${opponent}=${oppMean})`,
  };
}

export function summarize(results) {
  if (!Array.isArray(results) || results.length === 0) return 'benchmark-ab: 0 results';

  const byOpponent = new Map(EXTERNAL_SKILL_IDS.map((id) => [id, []]));
  let totalErrors = 0;

  for (const row of results) {
    let payload = null;
    try {
      payload = typeof row?.output === 'string' ? JSON.parse(row.output) : row?.output;
    } catch {
      payload = null;
    }
    const opponent = payload?.opponent_skill ?? row?.provider_label;
    if (!opponent) continue;
    if (!byOpponent.has(opponent)) byOpponent.set(opponent, []);
    byOpponent.get(opponent).push({ row, payload });
  }

  const lines = [];
  for (const [opponent, entries] of byOpponent) {
    if (entries.length === 0) continue;
    let techWins = 0;
    let oppWins = 0;
    let ties = 0;
    let errors = 0;
    let techInvPass = 0;
    let oppInvPass = 0;
    let validCount = 0;
    const techDimSums = Object.fromEntries(DIMENSIONS.map((d) => [d, 0]));
    const oppDimSums = Object.fromEntries(DIMENSIONS.map((d) => [d, 0]));

    for (const { row, payload } of entries) {
      if (row?.error || !payload || row?.success === false) {
        errors += 1;
        totalErrors += 1;
        continue;
      }
      validCount += 1;
      if (payload.winner === 'tech-humanizer') techWins += 1;
      else if (payload.winner === opponent) oppWins += 1;
      else ties += 1;

      if (payload.deterministic?.['tech-humanizer']?.pass) techInvPass += 1;
      if (payload.deterministic?.[opponent]?.pass) oppInvPass += 1;

      for (const dim of DIMENSIONS) {
        techDimSums[dim] += payload.scores_by_skill?.['tech-humanizer']?.[dim] ?? 0;
        oppDimSums[dim] += payload.scores_by_skill?.[opponent]?.[dim] ?? 0;
      }
    }

    const pValue = signTestP(techWins, oppWins);
    const dimSummary =
      validCount > 0
        ? DIMENSIONS.map(
            (d) => `${d}=${(techDimSums[d] / validCount).toFixed(2)}v${(oppDimSums[d] / validCount).toFixed(2)}`,
          ).join(', ')
        : 'no valid pairs';

    lines.push(
      `vs ${opponent}: W-L-T ${techWins}-${oppWins}-${ties} (p=${pValue.toPrecision(4)}, errors=${errors}); invariants tech ${techInvPass}/${validCount} opp ${oppInvPass}/${validCount}; dims [${dimSummary}]`,
    );
  }

  return `benchmark-ab (${results.length} pairs, ${totalErrors} error(s)):\n  ${lines.join('\n  ')}`;
}

function resolveProviderId({ mode, env, evalConfig, providerSelection, caller, opponentId }) {
  if (mode === 'fixture') return `benchmark-ab:fixture:${opponentId}`;
  const genModel =
    evalConfig?.nvidia?.generation?.model ??
    env.EVAL_MODEL ??
    env.NVIDIA_MODEL ??
    caller?.generate?.id?.()?.replace(/^openai:chat:/, '') ??
    'default';
  const jModel =
    evalConfig?.nvidia?.judge?.model ??
    (usesNvidia(env, providerSelection) ? env.NVIDIA_JUDGE_MODEL || judgeDefaultModel : genModel);
  return `benchmark-ab:${genModel}+${jModel}:${opponentId}`;
}

export async function createSuite({
  mode = 'fixture',
  env = process.env,
  evalConfig,
  options = {},
  createCaller,
} = {}) {
  const cases = JSON.parse(await readFile(defaultCasesPath, 'utf8'));
  const casesById = new Map(cases.map((entry, index) => [entry.case_id, { entry, index }]));
  const skillSpecs = await loadSampleSkills({ mode, env });

  for (const skillId of ALL_SKILL_IDS) {
    if (!skillSpecs[skillId]) {
      throw new Error(`loadSampleSkills missing required skill spec for "${skillId}".`);
    }
  }

  const providerSelection = options.provider ?? env.EVAL_PROVIDER ?? 'auto';
  let resolvedEvalConfig = evalConfig;
  if (mode === 'model') {
    if (!resolvedEvalConfig) {
      const loaded = await loadEvalConfig('tech-humanizer', repoRoot);
      resolvedEvalConfig = loaded?.config;
    }
    if (usesNvidia(env, providerSelection) && !resolvedEvalConfig) {
      throw new Error(missingConfigMessage('tech-humanizer'));
    }
  }

  const caller = createCaller
    ? await createCaller({ mode, env, evalConfig: resolvedEvalConfig, providerSelection })
    : await createDefaultCaller({
        mode,
        env,
        evalConfig: resolvedEvalConfig,
        providerSelection,
        casesById: new Map(cases.map((entry) => [entry.case_id, entry])),
      });

  const retryBaseMs =
    options.retryBaseMs !== undefined ? options.retryBaseMs : createCaller ? 0 : mode === 'model' ? 2000 : 0;

  const draftStore = createDraftStore({
    mode,
    draftsDir: options.draftsDir ?? defaultDraftsDir,
  });

  const providers = EXTERNAL_SKILL_IDS.map((opponentId, opponentIndex) => {
    const providerId = resolveProviderId({
      mode,
      env,
      evalConfig: resolvedEvalConfig,
      providerSelection,
      caller,
      opponentId,
    });
    return {
      id: () => providerId,
      label: opponentId,
      async callApi(promptStr, context) {
        const caseEntry = context?.vars?.case_entry ?? JSON.parse(promptStr);
        const caseIndex = context?.vars?.case_index ?? casesById.get(caseEntry?.case_id)?.index ?? 0;
        const result = await runBenchmarkPair({
          caseEntry,
          caseIndex,
          opponentId,
          opponentIndex,
          skillSpecs,
          caller,
          draftStore,
          mode,
          evalConfig: resolvedEvalConfig,
          perCallTimeoutMs: options.perCallTimeoutMs,
          retryBaseMs,
        });
        if (result.error) {
          return { error: result.error };
        }
        return {
          output: result.output,
          tokenUsage: result.tokenUsage,
          cost: result.cost,
        };
      },
    };
  });

  return {
    description: `tech-humanizer: paired blind multi-dimensional A/B benchmark against 5 sample skills (${mode} mode; avoid-ai-writing slice=${AVOID_AI_WRITING_PATTERNS_SECTIONS.length} sections).`,
    unitTimeoutMs: 900_000,
    prompts: [
      {
        label: 'paired-blind-ab',
        raw: 'paired-blind-ab',
        function: ({ vars }) => JSON.stringify(vars.case_entry),
      },
    ],
    providers,
    tests: cases.map((caseEntry, caseIndex) => ({
      description: caseEntry.case_id,
      options: { disableVarExpansion: true },
      vars: {
        case_id: caseEntry.case_id,
        case_index: caseIndex,
        case_entry: caseEntry,
      },
      assert: [
        {
          type: 'javascript',
          value: gradePairResult,
          metric: 'benchmark_ab',
        },
      ],
    })),
    summary: summarize,
  };
}
