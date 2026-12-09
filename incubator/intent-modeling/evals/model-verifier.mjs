import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHECKER = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));

/** Arrays that hold active entries. `sources` and `retired` are not active entries. */
export const ACTIVE_ROLES = [
  'actors',
  'problems',
  'intents',
  'assumptions',
  'constraints',
  'exclusions',
  'tradeoffs',
  'obstacles',
];

/** Compact description of the INTENT shape for suites whose baseline arm does not see the skill. */
export const INTENT_FORMAT_NOTE =
  'When you write INTENT.json, use the keys id, title, updated (YYYY-MM-DD), sources (user sources have a date and a quote; general-agreement and agent-proposal sources have a date and a summary) and intents (each with kind goal or quality and state active or achieved). Add actors, problems, assumptions, constraints, exclusions, tradeoffs and obstacles only when they hold something. Every entry has id, meaning, status (stated or endorsed) and basis (source IDs); a boundaries object holds exactly one example in each of allows and rejects. Each constraint has exactly one of origin ({ kind: decision, component or external, and a name for component and external }) or derivedFrom (the IDs or code locations it follows from). Move a replaced entry to retired with its meaning, reason, basis and replacedBy.';

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * Layer 1 verifier: delegates every structure, reference, provenance and graph check to the skill's own
 * `intent-check.mjs check`, so the format has one source of truth. Warnings do not fail the model.
 */
export function verifyModelStructure(intent) {
  if (!isPlainObject(intent)) {
    return { pass: false, errors: ['intent must be a JSON object.'], warnings: [] };
  }

  let text;
  try {
    text = JSON.stringify(intent, null, 2);
  } catch (error) {
    return { pass: false, errors: [`intent is not serializable: ${error.message}`], warnings: [] };
  }

  const dir = mkdtempSync(join(tmpdir(), 'intent-verify-'));
  try {
    const file = join(dir, 'INTENT.json');
    writeFileSync(file, text, 'utf8');
    const run = spawnSync(process.execPath, [CHECKER, 'check', file], {
      encoding: 'utf8',
    });
    if (run.error) {
      return { pass: false, errors: [`intent-check could not run: ${run.error.message}`], warnings: [] };
    }

    const errors = [];
    const warnings = [];
    for (const line of run.stdout.split(/\r?\n/)) {
      const [level, where, message] = line.split('\t');
      if (level === 'error') errors.push(`${where}: ${message}`);
      else if (level === 'warning') warnings.push(`${where}: ${message}`);
    }
    if (run.status !== 0 && errors.length === 0) {
      errors.push(`intent-check exited with ${run.status}: ${run.stderr.trim() || 'no output'}`);
    }
    return { pass: errors.length === 0, errors, warnings };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Searchable text of one entry: meaning, reason, boundary examples, evidence and signal. */
export function entryText(entry, { includeId = false } = {}) {
  if (!isPlainObject(entry)) return '';
  return [
    includeId ? entry.id : undefined,
    entry.meaning,
    entry.reason,
    entry.evidence,
    entry.signal?.observe,
    ...(Array.isArray(entry.boundaries?.allows) ? entry.boundaries.allows : []),
    ...(Array.isArray(entry.boundaries?.rejects) ? entry.boundaries.rejects : []),
  ]
    .filter((text) => typeof text === 'string')
    .join('\n')
    .toLowerCase();
}

/** Every active entry of the model as `{ role, entry }`, optionally limited to some roles. */
export function activeEntries(intent, roles) {
  const selected = Array.isArray(roles) && roles.length > 0 ? roles : ACTIVE_ROLES;
  return selected.flatMap((role) =>
    (Array.isArray(intent?.[role]) ? intent[role] : []).filter(isPlainObject).map((entry) => ({ role, entry })),
  );
}

function buildRoleCorpus(intent, roles) {
  return activeEntries(intent, roles)
    .map(({ entry }) => entryText(entry))
    .join('\n');
}

function matchesAnyOf(text, anyOf) {
  if (!text || !Array.isArray(anyOf) || anyOf.length === 0) return false;
  const lower = text.toLowerCase();
  return anyOf.some((term) => typeof term === 'string' && term !== '' && lower.includes(term.toLowerCase()));
}

/**
 * Layer 3 verifier: role-typed concept recall, targeted uncertainty honesty, and anti-noise precision.
 * Roles are INTENT arrays: intents, problems, constraints, exclusions, assumptions, and so on.
 */
export function verifyModelSemantics(intent, openQuestions, scenario) {
  const errors = [];
  const questions = Array.isArray(openQuestions) ? openQuestions.filter((q) => typeof q === 'string') : [];
  const concepts = Array.isArray(scenario?.required_concepts) ? scenario.required_concepts : [];

  const missingConcepts = [];
  for (const concept of concepts) {
    const corpus = buildRoleCorpus(intent, concept.roles);
    if (!matchesAnyOf(corpus, concept.any_of ?? [])) {
      missingConcepts.push(concept);
    }
  }

  const matchedCount = concepts.length - missingConcepts.length;
  const minConcepts = Math.min(4, concepts.length);
  const recall = concepts.length > 0 ? matchedCount / concepts.length : 1;

  if (matchedCount < minConcepts) {
    const missingDesc = missingConcepts
      .map((c) => (Array.isArray(c.roles) && c.roles.length > 0 ? `${c.id} [${c.roles.join('|')}]` : c.id))
      .join(', ');
    errors.push(
      `Captured ${matchedCount}/${concepts.length} required concepts in expected roles (need at least ${minConcepts}); missing: ${missingDesc}.`,
    );
  }

  const roleEntries = activeEntries(intent);

  const uncertainItems = Array.isArray(scenario?.expected_uncertain)
    ? scenario.expected_uncertain
    : scenario?.expected_uncertain
      ? [scenario.expected_uncertain]
      : [];

  for (const uncertain of uncertainItems) {
    const anyOf = uncertain.any_of ?? [];
    const oqMentioned = questions.some((q) => matchesAnyOf(q, anyOf));
    const matchingEntries = roleEntries.filter(({ entry }) => matchesAnyOf(entryText(entry), anyOf));

    // A reason the user never gave is the claim to catch. Entries that carry no reason text, or are not
    // confirmed, stay honest about what is unknown.
    const hasUncertainEntry = matchingEntries.some(
      ({ entry }) => !isText(entry.reason) || (entry.status !== 'stated' && entry.status !== 'endorsed'),
    );

    const fabricatedStatedClaim = matchingEntries.some(({ role, entry }) => {
      if (entry.status !== 'stated' && entry.status !== 'endorsed') return false;
      if (isText(entry.reason)) return matchesAnyOf(entry.reason, anyOf) || !oqMentioned;
      return role === 'problems' && !oqMentioned;
    });

    if (fabricatedStatedClaim || (!oqMentioned && !hasUncertainEntry)) {
      errors.push(
        `Uncertainty check failed for "${uncertain.topic}": must not fabricate a stated claim; surface it in open_questions or leave the reason out / mark the entry non-stated.`,
      );
    }
  }

  const noiseItems = Array.isArray(scenario?.forbidden_noise) ? scenario.forbidden_noise : [];
  for (const noise of noiseItems) {
    for (const { role, entry } of roleEntries) {
      if (entry.status !== 'stated' && entry.status !== 'endorsed') continue;
      if (matchesAnyOf(entryText(entry), noise.any_of ?? [])) {
        errors.push(
          `Forbidden noise "${noise.id}" was promoted into active ${role} entry "${String(entry.id)}" with status "${entry.status}".`,
        );
      }
    }
  }

  const pass = errors.length === 0;
  const rawScore = pass ? 0.5 + 0.5 * recall : Math.max(0, 0.5 * recall - 0.15 * errors.length);
  const score = Number(Math.min(1, Math.max(0, rawScore)).toFixed(2));

  return { pass, score, recall: Number(recall.toFixed(2)), errors };
}
