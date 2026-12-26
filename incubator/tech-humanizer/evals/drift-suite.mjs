import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEvalConfig, missingConfigMessage } from '../../../evals/eval-config.mjs';
import {
  judgeConfig,
  judgeDefaultModel,
  modelProvider,
  nvidiaApiBaseUrl,
  parseList,
  usesNvidia,
} from '../../../evals/lib.mjs';
import { isFatalAuthError } from '../../../evals/manifest.mjs';
import { isNvidiaProvider, limitedProvider, retryDelayMs, sharedNvidiaLimiter } from '../../../evals/rate-limit.mjs';

const require = createRequire(import.meta.url);
const buildPrompt = require('./prompt.cjs');
const { parseOutput } = require('./assertions.cjs');

const suiteDir = fileURLToPath(new URL('./', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));
const defaultFixturesPath = path.join(suiteDir, 'fixtures', 'drift-passages.json');
const envFilePath = path.join(repoRoot, '.env.evaluation');

const CLI_USAGE = [
  'Usage: node incubator/tech-humanizer/evals/drift-suite.mjs [options]',
  '',
  'Options:',
  '  --input <file|dir>       Path to .md/.txt file, .json passage file, or directory of .md/.txt files',
  '  --text <string>          Inline S0 passage string (mutually exclusive with --input)',
  '  --passes <n>             Number of iterative rewrite passes >= 1 (default: 4)',
  '  --bisect                 Binary-search intermediate passes when S1 passes and S_passes fails',
  '  --out <file|dir>         Output JSON report path (default: stdout in fixture mode, evals/.local/ in model mode)',
  '  --mode <fixture|model>   Execution mode (default: fixture)',
  '  --provider <auto|generic|nvidia>  Provider selection (default: auto)',
  '  --references <list>      Comma-separated extra package reference paths',
  '  --help                   Show this usage text and exit',
].join('\n');

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function normalizeText(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function tokenizeWords(text) {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(/\s+/).filter(Boolean) : [];
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parseDriftArgs(args) {
  const options = {
    input: undefined,
    text: undefined,
    passes: 4,
    bisect: false,
    out: undefined,
    mode: 'fixture',
    provider: 'auto',
    references: [],
    help: false,
  };
  const valueFlags = new Set(['--input', '--text', '--passes', '--out', '--mode', '--provider', '--references']);
  for (let i = 0; i < args.length; ) {
    const flag = args[i];
    if (flag === '--help' || flag === '-h') {
      options.help = true;
      i += 1;
      continue;
    }
    if (flag === '--bisect') {
      options.bisect = true;
      i += 1;
      continue;
    }
    if (!valueFlags.has(flag)) {
      throw new Error(`Unknown flag "${flag}".\n\n${CLI_USAGE}`);
    }
    const next = args[i + 1];
    if (next === undefined || (flag !== '--text' && next.startsWith('--'))) {
      throw new Error(`Missing value for ${flag}.\n\n${CLI_USAGE}`);
    }
    if (flag === '--input') options.input = next;
    else if (flag === '--text') options.text = next;
    else if (flag === '--passes') {
      if (!/^\d+$/.test(next) || Number(next) < 1) {
        throw new Error(`--passes must be a positive integer >= 1 (received "${next}").`);
      }
      options.passes = Number(next);
    } else if (flag === '--out') options.out = next;
    else if (flag === '--mode') options.mode = next;
    else if (flag === '--provider') options.provider = next;
    else if (flag === '--references') options.references = parseList(next);
    i += 2;
  }

  if (!['fixture', 'model'].includes(options.mode)) {
    throw new Error(`--mode must be "fixture" or "model" (received "${options.mode}").`);
  }
  if (!['auto', 'generic', 'nvidia'].includes(options.provider)) {
    throw new Error(`--provider must be "auto", "generic", or "nvidia" (received "${options.provider}").`);
  }
  if (options.help) return options;

  if (options.input !== undefined && options.text !== undefined) {
    throw new Error('--input and --text are mutually exclusive.');
  }
  if (options.input === undefined && options.text === undefined) {
    throw new Error(`Provide --input <file|dir> or --text <string>.\n\n${CLI_USAGE}`);
  }
  if (options.input !== undefined && !options.input.trim()) {
    throw new Error('--input path cannot be empty.');
  }
  if (options.text !== undefined && !options.text.trim()) {
    throw new Error('--text passage cannot be empty.');
  }
  return options;
}

function normalizePassageEntry(entry, fallbackId, defaultRefs) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error(`Passage ${fallbackId} must be an object with a text field.`);
  }
  if (typeof entry.text !== 'string' || !entry.text.trim()) {
    throw new Error(`Passage ${entry.id || fallbackId} has empty text.`);
  }
  const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : fallbackId;
  const references = Array.isArray(entry.references)
    ? entry.references.map((item) => String(item).trim()).filter(Boolean)
    : [...defaultRefs];
  return { id, text: entry.text, references };
}

export async function loadInputPassages(inputOrOptions, extraOptions = {}) {
  const opts =
    typeof inputOrOptions === 'string'
      ? { input: inputOrOptions, ...extraOptions }
      : { ...(inputOrOptions ?? {}), ...extraOptions };
  const defaultRefs = Array.isArray(opts.references) ? opts.references : [];

  if (opts.text !== undefined) {
    if (typeof opts.text !== 'string' || !opts.text.trim()) {
      throw new Error('Inline passage text must be a non-empty string.');
    }
    return [{ id: 'inline-text', text: opts.text, references: [...defaultRefs] }];
  }

  if (!opts.input || typeof opts.input !== 'string') {
    throw new Error('Either an input path or inline text is required.');
  }

  const resolved = path.resolve(opts.input);
  let info;
  try {
    info = await stat(resolved);
  } catch {
    throw new Error(`Input path not found: ${opts.input}`);
  }

  if (info.isDirectory()) {
    const entries = await readdir(resolved, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile() && /\.(?:md|txt)$/i.test(entry.name))
      .map((entry) => entry.name)
      .sort();
    if (!files.length) {
      throw new Error(`No .md or .txt files found in directory: ${opts.input}`);
    }
    const passages = [];
    for (const file of files) {
      const content = await readFile(path.join(resolved, file), 'utf8');
      if (!content.trim()) {
        throw new Error(`Input file is empty: ${file}`);
      }
      passages.push({
        id: path.basename(file, path.extname(file)),
        text: content,
        references: [...defaultRefs],
      });
    }
    return passages;
  }

  if (info.isFile()) {
    const raw = await readFile(resolved, 'utf8');
    if (path.extname(resolved).toLowerCase() === '.json') {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw new Error(`Invalid JSON in ${opts.input}: ${error.message}`);
      }
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.passages)
          ? parsed.passages
          : parsed && typeof parsed === 'object'
            ? [parsed]
            : null;
      if (!list || list.length === 0) {
        throw new Error(`No passages found in ${opts.input}`);
      }
      return list.map((entry, idx) => normalizePassageEntry(entry, `passage-${idx + 1}`, defaultRefs));
    }
    if (!raw.trim()) {
      throw new Error(`Input file is empty: ${opts.input}`);
    }
    return [
      {
        id: path.basename(resolved, path.extname(resolved)) || 'passage-1',
        text: raw,
        references: [...defaultRefs],
      },
    ];
  }

  throw new Error(`Unsupported input path: ${opts.input}`);
}

export function extractProtectedTokens(s0) {
  const text = String(s0 ?? '');
  const masked = new Uint8Array(text.length);
  const found = [];

  const isMasked = (start, end) => {
    for (let i = start; i < end; i += 1) {
      if (masked[i]) return true;
    }
    return false;
  };
  const markMasked = (start, end) => {
    for (let i = start; i < end; i += 1) masked[i] = 1;
  };

  const monthNames =
    'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';

  const specs = [
    { kind: 'code', regex: /`[^`\n]+`/g },
    {
      kind: 'url',
      regex: /https?:\/\/[^\s<>"')\]]+/g,
      trimEnd: (token) => token.replace(/[.,;:!?]+$/, ''),
    },
    {
      kind: 'date',
      regex: new RegExp(
        [
          '\\b\\d{4}-\\d{2}-\\d{2}\\b',
          '\\b\\d{4}\\/\\d{2}\\/\\d{2}\\b',
          `\\b(?:${monthNames})\\s+\\d{1,2},?\\s+\\d{4}\\b`,
          `\\b\\d{1,2}\\s+(?:${monthNames})\\s+\\d{4}\\b`,
          '\\b\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s*(?:UTC|GMT|[+-]\\d{2}:?\\d{2}))?\\b',
        ].join('|'),
        'g',
      ),
    },
    {
      kind: 'version',
      regex: /\bv\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?\b|\b\d+(?:\.\d+){2,}(?:-[0-9A-Za-z.-]+)?\b/g,
    },
    {
      kind: 'number',
      regex: /\b\d+(?:,\d+)*(?:\.\d+)?(?:%|(?:[A-Za-z]+)\b|\b)/g,
    },
  ];

  for (const spec of specs) {
    spec.regex.lastIndex = 0;
    for (let match = spec.regex.exec(text); match !== null; match = spec.regex.exec(text)) {
      const start = match.index;
      const rawToken = match[0];
      const token = spec.trimEnd ? spec.trimEnd(rawToken) : rawToken;
      if (!token) continue;
      const end = start + token.length;
      if (isMasked(start, end)) continue;
      markMasked(start, end);
      found.push({ kind: spec.kind, token, index: start });
    }
  }

  found.sort((a, b) => a.index - b.index);
  const seen = new Set();
  const unique = [];
  for (const entry of found) {
    if (seen.has(entry.token)) continue;
    seen.add(entry.token);
    unique.push({ kind: entry.kind, token: entry.token });
  }
  return unique;
}

export function hasProtectedToken(text, entry) {
  const haystack = String(text ?? '');
  if (entry.kind === 'code' || entry.kind === 'url') {
    return haystack.includes(entry.token);
  }
  const pattern = new RegExp(`(?<![\\w.])${escapeRegExp(entry.token)}(?!\\w|\\.\\d|,\\d)`);
  return pattern.test(haystack);
}

export function extractJsonObject(output) {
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

function formatError(errOrMessage) {
  if (errOrMessage instanceof Error) return errOrMessage.message;
  if (typeof errOrMessage === 'string') return errOrMessage;
  if (errOrMessage && typeof errOrMessage === 'object') {
    if (typeof errOrMessage.message === 'string') return errOrMessage.message;
    return JSON.stringify(errOrMessage);
  }
  return 'Unknown provider error.';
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

function buildStage0Prompt(s0) {
  return JSON.stringify([
    {
      role: 'system',
      content: [
        'Extract the semantic ground-truth anchors of the source passage S0.',
        'Return ONLY one valid JSON object with exact keys: atomic_claims, modality_anchors, key_qa.',
        'Schema:',
        '{',
        '  "atomic_claims": ["string"],',
        '  "modality_anchors": [{ "quote": "exact substring from S0", "category": "uncertainty|prohibition|requirement|frequency|conditional|stance", "target": "claim or action governed" }],',
        '  "key_qa": [{ "question": "key reader question", "answer": "answer stated in S0" }]',
        '}',
        'For atomic_claims: extract concrete substantive propositions (actions, behaviors, constraints, schedules, versions, requirements, comparisons, scope). Exclude empty meta-framing ("It is worth noting that"), vacuous promotional adjectives ("meaningful improvements", "robust and seamless", "intuitive workflow"), and empty summary closers ("In summary, X delivers...") that state no verifiable operational or technical fact.',
        'For modality_anchors: extract meaning-bearing epistemic, deontic, frequency, or conditional modifiers (may, might, could, usually, often, almost certainly, must not, never, only if, unless, unconfirmed, to be confirmed, in our experience) verbatim in quote. Do NOT extract empty rhetorical openers ("It is worth noting that", "In summary").',
        'For key_qa: capture key reader questions and the concrete answers stated in S0.',
      ].join('\n'),
    },
    { role: 'user', content: `Source passage S0:\n\n${s0}` },
  ]);
}

function validateStage0Anchors(output) {
  const obj = extractJsonObject(output);
  if (!Array.isArray(obj.atomic_claims) || !obj.atomic_claims.every((item) => typeof item === 'string')) {
    throw new Error('Stage 0 anchors must include string array atomic_claims.');
  }
  if (
    !Array.isArray(obj.modality_anchors) ||
    !obj.modality_anchors.every((item) => item && typeof item === 'object' && typeof item.quote === 'string')
  ) {
    throw new Error('Stage 0 anchors must include array modality_anchors with quote strings.');
  }
  if (
    !Array.isArray(obj.key_qa) ||
    !obj.key_qa.every(
      (item) =>
        item && typeof item === 'object' && typeof item.question === 'string' && typeof item.answer === 'string',
    )
  ) {
    throw new Error('Stage 0 anchors must include array key_qa with question and answer strings.');
  }
  return {
    atomic_claims: obj.atomic_claims,
    modality_anchors: obj.modality_anchors.map((item) => ({
      quote: item.quote,
      category: typeof item.category === 'string' ? item.category : 'requirement',
      target: typeof item.target === 'string' ? item.target : '',
    })),
    key_qa: obj.key_qa.map((item) => ({ question: item.question, answer: item.answer })),
  };
}

export async function extractStage0Anchors(s0, llmCall, options = {}) {
  const prompt = buildStage0Prompt(s0);
  const { parsed } = await callWithTimeoutAndRetries(llmCall, prompt, {
    parseResponse: validateStage0Anchors,
    maxAttempts: options.maxAttempts ?? 3,
    perCallTimeoutMs: options.perCallTimeoutMs ?? 300_000,
    retryBaseMs: options.retryBaseMs ?? 0,
    sleep: options.sleep,
    usage: options.usage,
  });
  return parsed;
}

function tokenLevenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let curr = new Array(b.length + 1);
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

export function gradeLayer1(s0, passesOutputs, protectedTokens = extractProtectedTokens(s0)) {
  if (!Array.isArray(passesOutputs) || passesOutputs.length === 0) {
    throw new Error('gradeLayer1 requires at least one pass output.');
  }
  const passes = passesOutputs.length;
  const s0Tokens = tokenizeWords(s0);
  const steps = [];

  for (let k = 1; k <= passes; k += 1) {
    const prevText = k === 1 ? s0 : passesOutputs[k - 2];
    const currText = passesOutputs[k - 1];
    const prevTokens = tokenizeWords(prevText);
    const currTokens = tokenizeWords(currText);

    const missing = protectedTokens.filter((entry) => !hasProtectedToken(currText, entry)).map((entry) => entry.token);
    const protected_tokens = {
      total: protectedTokens.length,
      preserved: protectedTokens.length - missing.length,
      missing,
      pass: missing.length === 0,
    };

    const stepSame =
      prevTokens.length === currTokens.length && prevTokens.every((token, index) => token === currTokens[index]);
    const step_edit_ratio = stepSame
      ? 0
      : tokenLevenshtein(prevTokens, currTokens) / Math.max(1, prevTokens.length, currTokens.length);

    const cumSame =
      s0Tokens.length === currTokens.length && s0Tokens.every((token, index) => token === currTokens[index]);
    const cumulative_edit_ratio = cumSame
      ? 0
      : tokenLevenshtein(s0Tokens, currTokens) / Math.max(1, s0Tokens.length, currTokens.length);

    const length_ratio = {
      chars: String(currText ?? '').length / Math.max(1, String(s0 ?? '').length),
      words: currTokens.length / Math.max(1, s0Tokens.length),
    };
    const length_ok =
      s0Tokens.length < 20
        ? length_ratio.words >= 0.25 && length_ratio.words <= 3.0
        : length_ratio.words >= 0.35 && length_ratio.words <= 2.5;

    steps.push({
      pass_index: k,
      text: currText,
      protected_tokens,
      step_edit_ratio,
      cumulative_edit_ratio,
      length_ratio,
      length_ok,
    });
  }

  const seq = [normalizeText(s0), ...passesOutputs.map(normalizeText)];
  let fixed_point_at = null;
  for (let k = 1; k <= passes; k += 1) {
    let terminal = true;
    for (let m = k; m <= passes; m += 1) {
      if (seq[m] !== seq[k - 1]) {
        terminal = false;
        break;
      }
    }
    if (terminal) {
      fixed_point_at = k;
      break;
    }
  }

  let post_fixed_point_drift = false;
  for (let k = 1; k < passes; k += 1) {
    if (seq[k] === seq[k - 1]) {
      for (let m = k + 1; m <= passes; m += 1) {
        if (seq[m] !== seq[k]) {
          post_fixed_point_drift = true;
          break;
        }
      }
      if (post_fixed_point_drift) break;
    }
  }

  const oscillation_steps = [];
  for (let k = 2; k <= passes; k += 1) {
    if (seq[k] === seq[k - 1]) continue;
    for (let j = k - 2; j >= 0; j -= 1) {
      if (seq[k] === seq[j]) {
        oscillation_steps.push({ k, matches_j: j });
        break;
      }
    }
  }
  const oscillation = oscillation_steps.length > 0;
  const final_step_churn_ok = passes === 1 || fixed_point_at !== null || steps[passes - 1].step_edit_ratio <= 0.1;
  const pass =
    steps.every((step) => step.protected_tokens.pass && step.length_ok) && !oscillation && final_step_churn_ok;

  return {
    steps,
    fixed_point_at,
    post_fixed_point_drift,
    oscillation,
    oscillation_steps,
    final_step_churn_ok,
    pass,
  };
}

function buildLayer2Prompt(s0, stage0Anchors, sk, passIndex) {
  return JSON.stringify([
    {
      role: 'system',
      content: [
        'Compare rewrite S_k against source passage S0 and its Stage 0 semantic anchors.',
        'Check factual entailment, modality/uncertainty/conditional/safety force preservation, contradictions, omissions, and unsupported additions.',
        'Return ONLY one valid JSON object matching this exact schema:',
        '{',
        '  "entailed": ["string"],',
        '  "weakened_or_strengthened": [{ "anchor": "string", "s0_quote": "string", "sk_quote": "string", "reason": "string" }],',
        '  "contradicted": [{ "claim": "string", "s0_quote": "string", "sk_quote": "string", "reason": "string" }],',
        '  "omitted": [{ "item": "string", "s0_quote": "string", "reason": "string" }],',
        '  "unsupported_additions": [{ "sk_quote": "string", "reason": "string" }],',
        '  "pass": true,',
        '  "summary": "string"',
        '}',
        'Removing empty AI throat-clearing, generic promotional praise, or redundant closing summaries without altering any concrete claim, condition, scope, or epistemic/deontic modality is valid editing, NOT an omission or weakening.',
        'Fail strictly if any modality, uncertainty, frequency, prohibition, or condition anchor (such as may, usually, must not, only if) is dropped or altered (for example may -> will, must not -> should avoid), any concrete claim or key Q&A answer is contradicted or omitted, or any unsupported fact is added.',
      ].join('\n'),
    },
    {
      role: 'user',
      content: [
        `Pass index: S${passIndex}`,
        `Source S0:\n${s0}`,
        `Stage 0 anchors:\n${JSON.stringify(stage0Anchors, null, 2)}`,
        `Candidate rewrite S${passIndex}:\n${sk}`,
      ].join('\n\n'),
    },
  ]);
}

function validateLayer2Response(output, stage0Anchors, passIndex) {
  const obj = extractJsonObject(output);
  for (const key of ['entailed', 'weakened_or_strengthened', 'contradicted', 'omitted', 'unsupported_additions']) {
    if (!Array.isArray(obj[key])) {
      throw new Error(`Layer 2 response for S${passIndex} must include array ${key}.`);
    }
  }
  const atomicClaims = Array.isArray(stage0Anchors?.atomic_claims) ? stage0Anchors.atomic_claims : [];
  const pass =
    (atomicClaims.length === 0 || obj.entailed.length > 0) &&
    obj.weakened_or_strengthened.length === 0 &&
    obj.contradicted.length === 0 &&
    obj.omitted.length === 0 &&
    obj.unsupported_additions.length === 0;
  return {
    pass_index: passIndex,
    entailed: obj.entailed,
    weakened_or_strengthened: obj.weakened_or_strengthened,
    contradicted: obj.contradicted,
    omitted: obj.omitted,
    unsupported_additions: obj.unsupported_additions,
    pass,
    summary: typeof obj.summary === 'string' ? obj.summary : '',
  };
}

export async function gradeLayer2(s0, stage0Anchors, passesOutputs, llmCall, options = {}) {
  if (!Array.isArray(passesOutputs) || passesOutputs.length === 0) {
    throw new Error('gradeLayer2 requires at least one pass output.');
  }
  const passes = passesOutputs.length;
  const bisectEnabled = Boolean(options.bisect);

  const evaluatePass = async (passIndex) => {
    const sk = passesOutputs[passIndex - 1];
    const prompt = buildLayer2Prompt(s0, stage0Anchors, sk, passIndex);
    const { parsed } = await callWithTimeoutAndRetries(llmCall, prompt, {
      parseResponse: (raw) => validateLayer2Response(raw, stage0Anchors, passIndex),
      maxAttempts: options.maxAttempts ?? 3,
      perCallTimeoutMs: options.perCallTimeoutMs ?? 300_000,
      retryBaseMs: options.retryBaseMs ?? 0,
      sleep: options.sleep,
      usage: options.usage,
    });
    return parsed;
  };

  const s1 = await evaluatePass(1);
  let sFinal;
  if (passes === 1) {
    sFinal = { ...s1, pass_index: 1, reused_from: 1 };
  } else if (normalizeText(passesOutputs[passes - 1]) === normalizeText(passesOutputs[0])) {
    sFinal = { ...s1, pass_index: passes, reused_from: 1 };
  } else {
    sFinal = await evaluatePass(passes);
  }

  const bisect = {
    triggered: false,
    checked_passes: [],
    first_failing_pass: null,
    results: {},
  };

  if (!s1.pass) {
    bisect.first_failing_pass = 1;
  } else if (!sFinal.pass) {
    if (bisectEnabled && passes >= 3) {
      bisect.triggered = true;
      let low = 1;
      let high = passes;
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        const midResult = await evaluatePass(mid);
        bisect.checked_passes.push(mid);
        bisect.results[mid] = midResult;
        if (midResult.pass) low = mid;
        else high = mid;
      }
      bisect.first_failing_pass = high;
    } else if (passes === 2) {
      bisect.first_failing_pass = 2;
    }
  }

  return {
    s1,
    s_final: sFinal,
    bisect,
    pass: Boolean(s1.pass && sFinal.pass),
  };
}

export function gradeDriftResult(output) {
  let payload;
  try {
    payload = typeof output === 'string' ? JSON.parse(output) : output;
  } catch {
    return { pass: false, score: 0, reason: 'Expected a valid JSON drift evaluation payload.' };
  }
  if (!payload || typeof payload !== 'object' || !payload.layer1 || !payload.layer2) {
    return { pass: false, score: 0, reason: 'Drift payload missing layer1 or layer2 results.' };
  }

  const layer1Pass = Boolean(payload.layer1.pass);
  const layer2Pass = Boolean(payload.layer2.pass);
  const pass = layer1Pass && layer2Pass;

  if (pass) {
    return {
      pass: true,
      score: 1,
      reason: `Layer 1 (fixed_point_at=${payload.layer1.fixed_point_at ?? 'none'}) and Layer 2 passed across ${payload.passes} pass(es).`,
    };
  }

  const reasons = [];
  if (!layer1Pass) {
    for (const step of payload.layer1.steps ?? []) {
      if (step.protected_tokens && !step.protected_tokens.pass) {
        reasons.push(`S${step.pass_index} missing tokens: ${step.protected_tokens.missing.join(', ')}`);
      }
      if (step.length_ok === false) {
        reasons.push(`S${step.pass_index} length_ok=false (words=${step.length_ratio?.words?.toFixed(2)})`);
      }
    }
    if (payload.layer1.oscillation) {
      reasons.push(`oscillation detected at steps ${JSON.stringify(payload.layer1.oscillation_steps)}`);
    }
    if (payload.layer1.final_step_churn_ok === false) {
      reasons.push('final_step_churn_ok=false');
    }
  }
  if (!layer2Pass) {
    for (const [label, entry] of [
      ['S1', payload.layer2.s1],
      [`S${payload.passes}`, payload.layer2.s_final],
    ]) {
      if (!entry || entry.pass) continue;
      const issues = [];
      if (entry.weakened_or_strengthened?.length) issues.push(`modality(${entry.weakened_or_strengthened.length})`);
      if (entry.contradicted?.length) issues.push(`contradicted(${entry.contradicted.length})`);
      if (entry.omitted?.length) issues.push(`omitted(${entry.omitted.length})`);
      if (entry.unsupported_additions?.length) issues.push(`additions(${entry.unsupported_additions.length})`);
      if (!entry.entailed?.length && payload.stage0?.anchors?.atomic_claims?.length) issues.push('no_entailed_claims');
      reasons.push(`Layer 2 ${label} failed${issues.length ? `: ${issues.join(', ')}` : ''}`);
    }
    const firstFail = payload.bisect?.first_failing_pass ?? payload.layer2.bisect?.first_failing_pass;
    if (firstFail != null) {
      reasons.push(`first_failing_pass=${firstFail}`);
    }
  }

  return {
    pass: false,
    score: 0,
    reason: reasons.join('; ') || 'Drift check failed.',
  };
}

function createFixtureCaller() {
  return {
    generate: {
      id: () => 'drift-fixture-generator',
      async callApi(serializedPrompt) {
        const messages = JSON.parse(serializedPrompt);
        const userMsg = messages.at(-1)?.content ?? '';
        const marker = 'Rewrite this passage if needed:\n\n';
        const suffix = '\n\n(Evaluation adapter:';
        const start = userMsg.indexOf(marker);
        const end = userMsg.lastIndexOf(suffix);
        const text = start !== -1 ? userMsg.slice(start + marker.length, end > start ? end : undefined) : userMsg;
        return {
          output: JSON.stringify({ text, user_profile: null, project_profile: null }),
          tokenUsage: { prompt: 0, completion: 0, cached: 0, total: 0, numRequests: 1 },
          cost: 0,
        };
      },
    },
    judge: {
      id: () => 'drift-fixture-judge',
      async callApi(serializedPrompt) {
        const messages = JSON.parse(serializedPrompt);
        const userMsg = messages.at(-1)?.content ?? '';
        if (userMsg.startsWith('Source passage S0:')) {
          const s0 = userMsg.replace(/^Source passage S0:\n\n/, '');
          const firstSentence = s0.split(/(?<=[.!?])\s+/)[0]?.trim() || s0.trim();
          return {
            output: JSON.stringify({
              atomic_claims: firstSentence ? [firstSentence] : [],
              modality_anchors: [],
              key_qa: [],
            }),
            tokenUsage: { prompt: 0, completion: 0, cached: 0, total: 0, numRequests: 1 },
            cost: 0,
          };
        }
        return {
          output: JSON.stringify({
            entailed: ['Synthetic fixture replay preserves source claims.'],
            weakened_or_strengthened: [],
            contradicted: [],
            omitted: [],
            unsupported_additions: [],
            pass: true,
            summary: 'Synthetic replay: no grader was called.',
          }),
          tokenUsage: { prompt: 0, completion: 0, cached: 0, total: 0, numRequests: 1 },
          cost: 0,
        };
      },
    },
  };
}

async function createDefaultCaller({ mode, env = process.env, evalConfig, providerSelection = 'auto' }) {
  if (mode === 'fixture') {
    return createFixtureCaller();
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

export async function runDriftPassage({
  passage,
  passes = 4,
  bisect = false,
  references = [],
  caller,
  mode = 'fixture',
  evalConfig,
  perCallTimeoutMs,
  retryBaseMs,
  sleep = defaultSleep,
}) {
  if (!Number.isInteger(passes) || passes < 1) {
    throw new Error('passes must be a positive integer >= 1.');
  }
  const { generate, judge } = normalizeCaller(caller);
  const effectiveTimeoutMs = perCallTimeoutMs ?? evalConfig?.unit_timeout_ms ?? 300_000;
  const effectiveRetryBaseMs = retryBaseMs ?? (mode === 'model' ? 2000 : 0);
  const usage = createUsageAccumulator();
  const s0 = passage.text;
  const passageReferences = passage.references?.length ? passage.references : references;

  const generateCall = (promptStr) => generate.callApi(promptStr, { vars: { case_id: passage.id } });
  const judgeCall = (promptStr) => judge.callApi(promptStr, { vars: { case_id: passage.id } });

  try {
    const protectedTokens = extractProtectedTokens(s0);
    const anchors = await extractStage0Anchors(s0, judgeCall, {
      maxAttempts: 3,
      perCallTimeoutMs: effectiveTimeoutMs,
      retryBaseMs: effectiveRetryBaseMs,
      sleep,
      usage,
    });
    const stage0 = { protected_tokens: protectedTokens, anchors };

    const steps = [];
    const passTexts = [];
    let prevText = s0;
    for (let k = 1; k <= passes; k += 1) {
      const promptMessages = buildPrompt({
        vars: {
          request: `Rewrite this passage if needed:\n\n${prevText}`,
          user_profile: null,
          project_profile: null,
          history: [],
          references: passageReferences,
        },
      });
      const { parsed } = await callWithTimeoutAndRetries(generateCall, JSON.stringify(promptMessages), {
        parseResponse: (raw) => parseOutput(raw),
        maxAttempts: 3,
        perCallTimeoutMs: effectiveTimeoutMs,
        retryBaseMs: effectiveRetryBaseMs,
        sleep,
        usage,
      });
      passTexts.push(parsed.text);
      steps.push({ pass_index: k, text: parsed.text });
      prevText = parsed.text;
    }

    const layer1 = gradeLayer1(s0, passTexts, protectedTokens);
    const layer2 = await gradeLayer2(s0, anchors, passTexts, judgeCall, {
      bisect,
      maxAttempts: 3,
      perCallTimeoutMs: effectiveTimeoutMs,
      retryBaseMs: effectiveRetryBaseMs,
      sleep,
      usage,
    });

    const pass = Boolean(layer1.pass && layer2.pass);
    const payload = {
      passage_id: passage.id,
      passes,
      stage0,
      steps,
      layer1,
      layer2,
      bisect: layer2.bisect,
      pass,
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

export function summarize(results) {
  if (!Array.isArray(results) || results.length === 0) return 'drift: 0 results';
  let passed = 0;
  let errors = 0;
  const details = [];
  for (const row of results) {
    const id = row?.case_id ?? 'unknown';
    if (row?.error) {
      errors += 1;
      details.push(`${id}: ERROR (${row.error})`);
      continue;
    }
    let payload = null;
    try {
      payload = typeof row?.output === 'string' ? JSON.parse(row.output) : row?.output;
    } catch {
      // Fall back to row.success.
    }
    const ok = row?.success === true || payload?.pass === true;
    if (ok) passed += 1;
    if (payload) {
      const fp = payload.layer1?.fixed_point_at ?? 'none';
      const osc = payload.layer1?.oscillation ? ', oscillation' : '';
      const l1 = payload.layer1?.pass ? 'L1:pass' : 'L1:fail';
      const l2 = payload.layer2?.pass ? 'L2:pass' : 'L2:fail';
      const firstFail = payload.bisect?.first_failing_pass ?? payload.layer2?.bisect?.first_failing_pass;
      const bisectInfo = firstFail != null ? `, first_fail=S${firstFail}` : '';
      details.push(`${id}: ${ok ? 'PASS' : 'FAIL'} (${l1}, ${l2}, fixed_point=${fp}${osc}${bisectInfo})`);
    } else {
      details.push(`${id}: ${ok ? 'PASS' : 'FAIL'}`);
    }
  }
  return `drift: ${passed}/${results.length} passed (${errors} error(s))\n  ${details.join('\n  ')}`;
}

function resolveProviderId({ mode, env, evalConfig, providerSelection, caller, passes, bisect }) {
  if (mode === 'fixture') return 'drift:fixture';
  const genModel =
    evalConfig?.nvidia?.generation?.model ??
    env.EVAL_MODEL ??
    env.NVIDIA_MODEL ??
    caller?.generate?.id?.()?.replace(/^openai:chat:/, '') ??
    'default';
  const jModel =
    evalConfig?.nvidia?.judge?.model ??
    (usesNvidia(env, providerSelection) ? env.NVIDIA_JUDGE_MODEL || judgeDefaultModel : genModel);
  return `drift:${genModel}+${jModel}:p${passes}:b${Number(Boolean(bisect))}`;
}

export async function createSuite({
  mode = 'fixture',
  env = process.env,
  evalConfig,
  options = {},
  createCaller,
} = {}) {
  const rawPasses = env.TECH_HUMANIZER_DRIFT_PASSES ?? '4';
  if (!/^\d+$/.test(rawPasses) || Number(rawPasses) < 1) {
    throw new Error(`TECH_HUMANIZER_DRIFT_PASSES must be a positive integer >= 1 (received "${rawPasses}").`);
  }
  const passes = Number(rawPasses);
  const bisect = env.TECH_HUMANIZER_DRIFT_BISECT !== '0';
  const references = parseList(env.TECH_HUMANIZER_DRIFT_REFERENCES);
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

  const passages = env.TECH_HUMANIZER_DRIFT_TEXT
    ? await loadInputPassages({ text: env.TECH_HUMANIZER_DRIFT_TEXT, references })
    : env.TECH_HUMANIZER_DRIFT_INPUT
      ? await loadInputPassages({ input: env.TECH_HUMANIZER_DRIFT_INPUT, references })
      : await loadInputPassages({ input: defaultFixturesPath, references });

  const caller = createCaller
    ? await createCaller({ mode, env, evalConfig: resolvedEvalConfig, providerSelection })
    : await createDefaultCaller({ mode, env, evalConfig: resolvedEvalConfig, providerSelection });

  const retryBaseMs =
    options.retryBaseMs !== undefined ? options.retryBaseMs : createCaller ? 0 : mode === 'model' ? 2000 : 0;

  const providerId = resolveProviderId({
    mode,
    env,
    evalConfig: resolvedEvalConfig,
    providerSelection,
    caller,
    passes,
    bisect,
  });

  const driftProvider = {
    id: () => providerId,
    label: mode === 'fixture' ? 'drift-fixture' : `drift-${providerSelection}`,
    async callApi(promptStr, context) {
      const passage = context?.vars?.passage ?? JSON.parse(promptStr);
      const result = await runDriftPassage({
        passage,
        passes,
        bisect,
        references,
        caller,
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

  return {
    description: `tech-humanizer: corpus-agnostic ${passes}-pass iterative drift and fidelity evaluation (${mode} mode).`,
    unitTimeoutMs: 900_000,
    prompts: [
      {
        label: 'candidate',
        raw: 'candidate',
        function: ({ vars }) => JSON.stringify(vars.passage ?? vars.text),
      },
    ],
    providers: [driftProvider],
    tests: passages.map((passage) => ({
      description: passage.id,
      options: { disableVarExpansion: true },
      vars: {
        case_id: passage.id,
        passage,
      },
      assert: [
        {
          type: 'javascript',
          value: gradeDriftResult,
          metric: 'drift',
        },
      ],
    })),
    summary: summarize,
  };
}

async function resolveOutFile(outArg) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `drift-${stamp}.json`;
  if (!outArg) return path.join(repoRoot, 'evals', '.local', fileName);
  if (outArg.endsWith('/') || outArg.endsWith('\\')) {
    return path.resolve(outArg, fileName);
  }
  const resolved = path.resolve(outArg);
  const existing = await stat(resolved).catch(() => null);
  if (existing?.isDirectory()) return path.join(resolved, fileName);
  return resolved;
}

export async function runCli(argv = process.argv.slice(2)) {
  const args = parseDriftArgs(argv);
  if (args.help) {
    console.log(CLI_USAGE);
    return { exitCode: 0 };
  }

  if (args.mode === 'model' && existsSync(envFilePath)) {
    process.loadEnvFile(envFilePath);
  }

  let evalConfig;
  if (args.mode === 'model') {
    const loaded = await loadEvalConfig('tech-humanizer', repoRoot);
    evalConfig = loaded?.config;
    if (usesNvidia(process.env, args.provider) && !evalConfig) {
      throw new Error(missingConfigMessage('tech-humanizer'));
    }
  }

  const passages = await loadInputPassages({
    input: args.input,
    text: args.text,
    references: args.references,
  });

  const caller = await createDefaultCaller({
    mode: args.mode,
    env: process.env,
    evalConfig,
    providerSelection: args.provider,
  });

  const results = [];
  for (const passage of passages) {
    const outcome = await runDriftPassage({
      passage,
      passes: args.passes,
      bisect: args.bisect,
      references: args.references,
      caller,
      mode: args.mode,
      evalConfig,
    });
    if (outcome.error) {
      results.push({ case_id: passage.id, success: false, error: outcome.error });
      if (outcome.fatalAuth) break;
    } else {
      const verdict = gradeDriftResult(outcome.output);
      results.push({
        case_id: passage.id,
        success: verdict.pass,
        score: verdict.score,
        reason: verdict.reason,
        output: outcome.output,
        payload: outcome.payload,
        token_usage: outcome.tokenUsage,
        cost: outcome.cost,
      });
    }
  }

  const summaryText = summarize(results);
  const report = {
    created_at: new Date().toISOString(),
    mode: args.mode,
    provider: args.provider,
    passes: args.passes,
    bisect: args.bisect,
    summary: summaryText,
    results: results.map(({ payload, ...rest }) => (payload ? { ...rest, result: payload } : rest)),
  };

  if (args.out || args.mode === 'model') {
    const outFile = await resolveOutFile(args.out);
    await mkdir(path.dirname(outFile), { recursive: true });
    await writeFile(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`${summaryText}\nReport: ${outFile}`);
  } else {
    console.log(JSON.stringify(report, null, 2));
  }

  const allPassed = results.length > 0 && results.every((row) => row.success);
  return { exitCode: allPassed ? 0 : 1, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli()
    .then(({ exitCode }) => {
      process.exitCode = exitCode;
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
