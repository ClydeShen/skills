import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import Ajv2020 from 'ajv/dist/2020.js';

const require = createRequire(import.meta.url);
const { parseOutput } = require('./assertions.cjs');

const schemasDir = fileURLToPath(new URL('./schemas/', import.meta.url));
const userV3Schema = JSON.parse(readFileSync(`${schemasDir}user-profile-v3.schema.json`, 'utf8'));
const projectV3Schema = JSON.parse(readFileSync(`${schemasDir}project-profile-v3.schema.json`, 'utf8'));

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateUserV3Fn = ajv.compile(userV3Schema);
const validateProjectV3Fn = ajv.compile(projectV3Schema);

function formatAjvErrors(errors = []) {
  return errors.map((err) => `${err.instancePath || '/'} ${err.message || 'is invalid'}`.trim());
}

/**
 * Validate a v3 (`concept + fact`) user profile against `schemas/user-profile-v3.schema.json`.
 * @param {unknown} profile
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateUserProfileV3(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return { valid: false, errors: ['user_profile must be a non-null object'] };
  }
  const valid = Boolean(validateUserV3Fn(profile));
  return { valid, errors: valid ? [] : formatAjvErrors(validateUserV3Fn.errors) };
}

/**
 * Validate a v2 (`concept + fact`) project profile against `schemas/project-profile-v3.schema.json`.
 * @param {unknown} profile
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateProjectProfileV3(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return { valid: false, errors: ['project_profile must be a non-null object'] };
  }
  const valid = Boolean(validateProjectV3Fn(profile));
  return { valid, errors: valid ? [] : formatAjvErrors(validateProjectV3Fn.errors) };
}

const DEFAULT_DATE = '2026-10-19';

function normalizeEvidenceList(evidence, fallback) {
  if (Array.isArray(evidence)) {
    const cleaned = evidence.map((item) => String(item).trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  if (typeof evidence === 'string' && evidence.trim()) return [evidence.trim()];
  return [fallback];
}

function isoDateOrDefault(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : DEFAULT_DATE;
}

/**
 * Deterministically migrate a v2 user profile into a valid v3 (`concept + fact`) user profile.
 * Surface preferences, context-scoped habits, do-not-change entries, and candidates map losslessly
 * without inventing `concept` entries that v2 never recorded.
 * @param {Record<string, any> | null | undefined} v2
 * @returns {Record<string, any> | null}
 */
export function migrateV2UserProfile(v2) {
  if (v2 == null) return null;
  if (typeof v2 !== 'object' || Array.isArray(v2)) {
    throw new Error('migrateV2UserProfile requires an object or null.');
  }
  if (v2.version === 3) {
    const check = validateUserProfileV3(v2);
    if (!check.valid) throw new Error(`Invalid v3 profile: ${check.errors.join('; ')}`);
    return structuredClone(v2);
  }

  const preferences = (v2.global_voice?.preferences ?? []).map((entry, idx) => ({
    id: entry.id || `pref-${idx + 1}`,
    rule: String(entry.rule || '').trim(),
    scope: typeof entry.scope === 'string' && entry.scope.trim() ? entry.scope.trim() : 'global',
    ...(entry.language ? { language: entry.language } : {}),
    confidence: 'explicit',
    ...(entry.evidence ? { evidence: entry.evidence } : {}),
    updated_at: isoDateOrDefault(entry.updated_at),
  }));

  const doNotChange = (v2.global_voice?.do_not_change ?? []).map((entry, idx) => ({
    id: entry.id || `dnc-${idx + 1}`,
    rule: String(entry.rule || entry.pattern || '').trim(),
    ...(Array.isArray(entry.examples) && entry.examples.length ? { examples: entry.examples } : {}),
    ...(entry.scope ? { scope: entry.scope } : {}),
    ...(entry.language ? { language: entry.language } : {}),
    confidence: entry.confidence === 'observed' ? 'observed' : 'explicit',
    ...(entry.evidence ? { evidence: entry.evidence } : {}),
    updated_at: isoDateOrDefault(entry.updated_at),
  }));

  const habits = [];
  for (const [idx, entry] of (v2.global_voice?.patterns ?? []).entries()) {
    habits.push({
      id: entry.id || `habit-global-${idx + 1}`,
      rule: String(entry.rule || '').trim(),
      context: 'global',
      ...(entry.audience ? { audience: entry.audience } : {}),
      ...(entry.language ? { language: entry.language } : {}),
      confidence: entry.confidence === 'explicit' ? 'explicit' : 'observed',
      ...(Number.isInteger(entry.evidence_count) && entry.evidence_count >= 1
        ? { evidence_count: entry.evidence_count }
        : {}),
      ...(Array.isArray(entry.contexts_observed) && entry.contexts_observed.length
        ? { contexts_observed: entry.contexts_observed }
        : {}),
      ...(entry.evidence ? { evidence: entry.evidence } : {}),
      updated_at: isoDateOrDefault(entry.updated_at),
    });
  }

  for (const [ctx, bucket] of Object.entries(v2.contexts ?? {})) {
    for (const [idx, entry] of (bucket?.patterns ?? []).entries()) {
      habits.push({
        id: entry.id || `habit-${ctx}-${idx + 1}`,
        rule: String(entry.rule || '').trim(),
        context: ctx,
        ...(entry.audience ? { audience: entry.audience } : {}),
        ...(entry.language ? { language: entry.language } : {}),
        confidence: entry.confidence === 'explicit' ? 'explicit' : 'observed',
        ...(Number.isInteger(entry.evidence_count) && entry.evidence_count >= 1
          ? { evidence_count: entry.evidence_count }
          : {}),
        ...(entry.evidence ? { evidence: entry.evidence } : {}),
        updated_at: isoDateOrDefault(entry.updated_at),
      });
    }
  }

  const candidates = (v2.candidates ?? []).map((entry, idx) => ({
    id: entry.id || `cand-${idx + 1}`,
    kind: entry.kind === 'concept' ? 'concept' : 'fact',
    proposed_layer: entry.proposed_layer || 'habits',
    summary: String(entry.summary || entry.pattern || entry.rule || '').trim(),
    ...(entry.language ? { language: entry.language } : {}),
    ...(entry.context ? { context: entry.context } : {}),
    ...(entry.audience ? { audience: entry.audience } : {}),
    observation_count:
      Number.isInteger(entry.observation_count) && entry.observation_count >= 1 ? entry.observation_count : 1,
    evidence: normalizeEvidenceList(entry.evidence, 'Migrated from v2 candidate'),
    updated_at: isoDateOrDefault(entry.updated_at),
  }));

  return {
    version: 3,
    concept: {
      thinking_patterns: [],
      intent: [],
      principles: [],
    },
    fact: {
      preferences: preferences.slice(0, 50),
      habits: habits.slice(0, 50),
      do_not_change: doNotChange.slice(0, 50),
      voice_samples: [],
    },
    candidates: candidates.slice(0, 50),
  };
}

/**
 * Deterministically migrate a v1 project profile into a valid v2 (`concept + fact`) project profile.
 * @param {Record<string, any> | null | undefined} v1
 * @returns {Record<string, any> | null}
 */
export function migrateV1ProjectProfile(v1) {
  if (v1 == null) return null;
  if (typeof v1 !== 'object' || Array.isArray(v1)) {
    throw new Error('migrateV1ProjectProfile requires an object or null.');
  }
  if (v1.version === 2) {
    const check = validateProjectProfileV3(v1);
    if (!check.valid) throw new Error(`Invalid v2 project profile: ${check.errors.join('; ')}`);
    return structuredClone(v1);
  }
  return {
    version: 2,
    concept: {
      audience_model: {
        primary_readers: [],
        assumed_knowledge: 'general technical reader',
        communication_goal: 'clear, accurate project communication',
      },
      intent_principles: [],
    },
    fact: {
      terms: (v1.terms ?? []).slice(0, 100).map((entry) => ({
        term: String(entry.term || '').trim(),
        ...(Array.isArray(entry.preferred_over) && entry.preferred_over.length
          ? { preferred_over: entry.preferred_over }
          : {}),
        ...(entry.context ? { context: entry.context } : {}),
        ...(typeof entry.case_sensitive === 'boolean' ? { case_sensitive: entry.case_sensitive } : {}),
        updated_at: isoDateOrDefault(entry.updated_at),
      })),
      banned_phrases: [],
      local_preferences: (v1.local_preferences ?? []).slice(0, 50).map((entry) => ({
        rule: String(entry.rule || '').trim(),
        ...(entry.context ? { context: entry.context } : {}),
        ...(entry.language ? { language: entry.language } : {}),
        confidence: entry.confidence === 'observed' ? 'observed' : 'explicit',
        ...(entry.evidence ? { evidence: entry.evidence } : {}),
        updated_at: isoDateOrDefault(entry.updated_at),
      })),
      reference_samples: [],
    },
  };
}

function summarizeUserProfileV3(profile) {
  const lines = ['User Profile (v3 concept + fact):'];
  const { concept = {}, fact = {}, candidates = [] } = profile;

  lines.push('Concept — Transferable Reasoning & Intent (apply when applies_when matches and no carve_out excludes):');
  for (const tp of concept.thinking_patterns ?? []) {
    const carve = tp.carve_outs?.length ? ` | carve_outs: ${tp.carve_outs.join('; ')}` : '';
    lines.push(
      `- [thinking_pattern:${tp.id}] (${tp.confidence}) ${tp.pattern} — mechanism: ${tp.mechanism} | applies_when: ${tp.applies_when}${carve}`,
    );
  }
  for (const it of concept.intent ?? []) {
    const applies = it.applies_when ? ` | applies_when: ${it.applies_when}` : '';
    const carve = it.carve_outs?.length ? ` | carve_outs: ${it.carve_outs.join('; ')}` : '';
    lines.push(
      `- [intent:${it.id}] (${it.confidence}) stance: ${it.stance} | reader_contract: ${it.reader_contract} | uncertainty: ${it.uncertainty_posture}${applies}${carve}`,
    );
  }
  for (const pr of concept.principles ?? []) {
    const dna = pr.do_not_apply_when?.length ? ` | do_not_apply_when: ${pr.do_not_apply_when.join('; ')}` : '';
    lines.push(
      `- [principle:${pr.id}] (${pr.confidence}) ${pr.principle} — rationale: ${pr.rationale} | applies_when: ${pr.applies_when}${dna}`,
    );
  }
  if (!(concept.thinking_patterns?.length || concept.intent?.length || concept.principles?.length)) {
    lines.push('- (none)');
  }

  lines.push('Fact — Concrete Surface Preferences, Scoped Habits & Samples:');
  for (const pref of fact.preferences ?? []) {
    lines.push(`- [preference:${pref.scope}] (${pref.confidence}) ${pref.rule}`);
  }
  for (const habit of fact.habits ?? []) {
    const scope = [habit.context, habit.audience].filter(Boolean).join('/');
    lines.push(`- [habit:${scope || 'unscoped'}] (${habit.confidence}) ${habit.rule}`);
  }
  for (const dnc of fact.do_not_change ?? []) {
    lines.push(`- [do_not_change] (${dnc.confidence}) ${dnc.rule}`);
  }
  for (const sample of fact.voice_samples ?? []) {
    lines.push(`- [voice_sample:${sample.context}] "${sample.excerpt}" (${sample.source_note})`);
  }
  if (!(fact.preferences?.length || fact.habits?.length || fact.do_not_change?.length || fact.voice_samples?.length)) {
    lines.push('- (none)');
  }

  if (candidates.length) {
    lines.push('Provisional Candidates (do not apply as settled rules):');
    for (const c of candidates) {
      lines.push(`- [candidate:${c.kind}] (${c.observation_count} obs) ${c.summary}`);
    }
  }
  return lines.join('\n');
}

function summarizeProjectProfileV2(profile) {
  const lines = ['Project Profile (v2 concept + fact):'];
  const { concept = {}, fact = {} } = profile;
  if (concept.audience_model) {
    const am = concept.audience_model;
    lines.push(
      `Audience model: readers=[${(am.primary_readers ?? []).join(', ')}]; assumed_knowledge=${am.assumed_knowledge}; goal=${am.communication_goal}`,
    );
  }
  for (const pr of concept.intent_principles ?? []) {
    const dna = pr.do_not_apply_when?.length ? ` | do_not_apply_when: ${pr.do_not_apply_when.join('; ')}` : '';
    lines.push(
      `- [project_principle:${pr.id}] (${pr.confidence}) ${pr.principle} | applies_when: ${pr.applies_when}${dna}`,
    );
  }
  for (const term of fact.terms ?? []) {
    const over = term.preferred_over?.length ? ` (preferred over: ${term.preferred_over.join(', ')})` : '';
    lines.push(`- [term] ${term.term}${over}`);
  }
  for (const ban of fact.banned_phrases ?? []) {
    const rep = ban.replacement ? ` -> use "${ban.replacement}"` : '';
    lines.push(`- [banned_phrase] "${ban.phrase}"${rep}`);
  }
  for (const pref of fact.local_preferences ?? []) {
    lines.push(`- [local_preference:${pref.context || 'global'}] (${pref.confidence}) ${pref.rule}`);
  }
  for (const sample of fact.reference_samples ?? []) {
    lines.push(`- [reference_sample:${sample.occasion}] "${sample.excerpt}"`);
  }
  return lines.join('\n');
}

/**
 * Summarize a v3 user profile, v2 project profile, or `{ user_profile, project_profile }` pair
 * into a structured prompt summary separating transferable `concept` rules from scoped `fact` rules.
 * @param {Record<string, any> | null | undefined} profile
 * @returns {string}
 */
export function summarizeProfileForPrompt(profile) {
  if (!profile || typeof profile !== 'object') return 'No active profile.';
  if ('user_profile' in profile || 'project_profile' in profile) {
    const parts = [];
    if (profile.user_profile) parts.push(summarizeProfileForPrompt(profile.user_profile));
    if (profile.project_profile) parts.push(summarizeProfileForPrompt(profile.project_profile));
    return parts.length ? parts.join('\n\n') : 'No active profiles.';
  }
  if (profile.version === 3 || ('concept' in profile && 'fact' in profile && 'candidates' in profile)) {
    return summarizeUserProfileV3(profile);
  }
  if (profile.version === 2 && 'concept' in profile && 'fact' in profile) {
    return summarizeProjectProfileV2(profile);
  }
  return JSON.stringify(profile);
}

/**
 * v3 (`concept + fact`) profile contract replacing `references/profile.md` exclusively in the
 * `v3-concept-fact` ablation arm so all base rewrite instructions remain identical across arms.
 */
export const V3_PROFILE_CONTRACT = `# Writing profile (v3 concept + fact)

Store personal voice in \`~/.tech-humanizer/profile.json\` (version 3) and project profile in \`.tech-humanizer.json\` (version 2). Read existing profiles before rewriting or learning. Create them when learning evidence appears.

## Concept vs. Fact separation

**Concept** captures *why* and *how* the writer thinks, structures arguments, and contracts with the reader so reasoning transfers across unseen occasions without leaking channel-specific surface habits:
- \`thinking_patterns\`: reasoning order, claim-vs-evidence separation, and tradeoff structure (\`id\`, \`pattern\`, \`mechanism\`, \`applies_when\`, optional \`carve_outs\`, \`confidence\`, \`evidence_count\`, \`contexts_observed\`, \`evidence\`, \`updated_at\`).
- \`intent\`: stance toward the reader, \`reader_contract\`, and \`uncertainty_posture\` (\`id\`, \`stance\`, \`reader_contract\`, \`uncertainty_posture\`, optional \`applies_when\`, optional \`carve_outs\`, \`confidence\`, \`updated_at\`).
- \`principles\`: generalizable editorial principles derived from corrections or repeated facts, always carrying \`applies_when\` and optional \`do_not_apply_when\` boundaries.

**Fact** captures concrete, scope-bound surface rules and verified samples:
- \`preferences\`: explicit standing wording/punctuation choices (\`confidence: "explicit"\`, \`scope\`).
- \`habits\`: context- and audience-bound surface conventions (\`context\`, \`audience\`, e.g., omitting greetings in active teammate chat). NEVER bleed a context-bound \`fact.habits\` entry into a different audience or unseen occasion.
- \`do_not_change\`: explicit preservation rules and examples.
- \`voice_samples\`: short sanitized style-only excerpts (\`<= 500\` chars) with \`source_note\` and \`extracted_features\`; never copy sample anecdotes or facts into a rewrite.

**Project profile (v2)** separates \`concept\` (\`audience_model\`: \`primary_readers\`, \`assumed_knowledge\`, \`communication_goal\`; \`intent_principles\`) from \`fact\` (\`terms\`, \`banned_phrases\`, \`local_preferences\`, \`reference_samples\`).

## Precedence and cross-occasion transfer

Resolve conflicting rules in this order:
1. Current user instructions.
2. Explicit \`fact.preferences\` and \`fact.do_not_change\`.
3. Project \`fact.terms\`, \`fact.banned_phrases\`, and \`fact.local_preferences\`, plus project \`concept.intent_principles\`.
4. User \`concept\` (\`intent\`, \`thinking_patterns\`, \`principles\`) whenever \`applies_when\` matches the current task and NO \`carve_outs\` / \`do_not_apply_when\` condition excludes it — INCLUDING on unseen occasions or formats not listed in \`contexts_observed\`.
5. User \`fact.habits\` ONLY when \`context\` and \`audience\` match the current occasion.
6. Channel defaults in \`references/channel-style.md\`.

Never violate a \`carve_outs\` or \`do_not_apply_when\` boundary, and never compress safety warnings, deadlines, or unconfirmed causes to satisfy a brevity habit from another channel.

During any rewrite-only request (without a new user-authored sample, explicit standing rule, or style correction), keep \`user_profile\` and \`project_profile\` byte-identical to \`Initial profiles\`: NEVER increment \`evidence_count\`, add \`contexts_observed\`, or append \`evidence\`.

## Evidence, candidates, and learning

During any rewrite-only request (without a new user-authored sample, explicit standing rule, or style correction), keep \`user_profile\` and \`project_profile\` byte-identical to \`Initial profiles\`: NEVER increment \`evidence_count\`, add \`contexts_observed\`, or append \`evidence\`.

| Evidence | Action |
| --- | --- |
| Explicit preference, style correction, or revert | Save immediately with \`confidence: "explicit"\`. If the user corrects reasoning order, stance, or uncertainty posture, save a generalizable \`concept.principles\` (or \`concept.thinking_patterns\` / \`concept.intent\`) entry with \`applies_when\` and \`do_not_apply_when\`/\`carve_outs\`, alongside any concrete \`fact\` entry. |
| Single user-authored sample or self-description | Save ONE provisional entry in \`candidates\` with \`kind: "concept" | "fact"\`, \`proposed_layer\`, \`summary\`, \`observation_count: 1\`, \`evidence: [...]\`, \`updated_at\`. Never promote from a single sample. |
| Three independent observations agree | Promote to \`fact.habits\` (or \`concept\` if across >= 2 contexts or generalized). |
| Unknown-author draft or passage-only instruction | Do NOT modify \`user_profile\` or \`project_profile\`. |

When \`Initial profiles\` has \`user_profile: null\` and learning evidence appears, initialize the full v3 object using the exact keys in the skeleton above.

## User profile v3 JSON skeleton

\`\`\`json
{
  "version": 3,
  "concept": {
    "thinking_patterns": [
      {
        "id": "tp-1",
        "pattern": "Separate confirmed facts from unconfirmed hypotheses",
        "mechanism": "Keeps diagnostic certainty bounded and prevents speculative blame",
        "applies_when": "Reporting incidents, failures, or unclear root causes",
        "carve_outs": ["Do not invent missing owners or causes"],
        "confidence": "observed",
        "evidence_count": 3,
        "contexts_observed": ["email", "message"],
        "evidence": ["Sample 1", "Sample 2", "Sample 3"],
        "updated_at": "2026-10-19"
      }
    ],
    "intent": [
      {
        "id": "int-1",
        "stance": "Direct, boundary-conscious partner",
        "reader_contract": "State what is confirmed and needed without filler",
        "uncertainty_posture": "Mark unconfirmed causes explicitly",
        "applies_when": "Incident reports or external requests",
        "confidence": "explicit",
        "evidence_count": 1,
        "evidence": ["User stance correction"],
        "updated_at": "2026-10-19"
      }
    ],
    "principles": [
      {
        "id": "pr-1",
        "principle": "Put the confirmed failure boundary before the workaround and keep uncertainty explicit",
        "rationale": "Prevents burying unconfirmed causes or hardening tentative language",
        "applies_when": "Defects or incidents whose root cause is unconfirmed",
        "do_not_apply_when": ["Root cause is already verified"],
        "confidence": "explicit",
        "evidence_count": 1,
        "evidence": ["User correction on defect note"],
        "updated_at": "2026-10-19"
      }
    ]
  },
  "fact": {
    "preferences": [
      {
        "id": "pref-1",
        "rule": "Use 'use' instead of 'utilize'.",
        "feature": "wording",
        "scope": "global",
        "language": "en",
        "confidence": "explicit",
        "evidence": "User standing preference",
        "updated_at": "2026-10-19"
      }
    ],
    "habits": [],
    "do_not_change": [],
    "voice_samples": []
  },
  "candidates": [
    {
      "id": "cand-1",
      "kind": "concept",
      "proposed_layer": "thinking_patterns",
      "summary": "State the decision first, then explain the forcing constraint.",
      "language": "en",
      "context": "email",
      "observation_count": 1,
      "evidence": ["Single user-authored email draft"],
      "updated_at": "2026-10-19"
    }
  ]
}
\`\`\`

## Project profile v2 JSON skeleton

\`\`\`json
{
  "version": 2,
  "concept": {
    "audience_model": {
      "primary_readers": ["platform engineers"],
      "assumed_knowledge": "familiar with deployment pipelines",
      "communication_goal": "actionable operational clarity"
    },
    "intent_principles": []
  },
  "fact": {
    "terms": [],
    "banned_phrases": [],
    "local_preferences": [],
    "reference_samples": []
  }
}
\`\`\`

Keep at most 30 entries per \`concept\` list and 50 entries per \`fact\` list and \`candidates\` (100 for project \`terms\` and \`banned_phrases\`). Preserve unknown? No: strictly match the schema fields above (no extra top-level or item keys).
`;

function resolveArm(context) {
  if (typeof context?.prompt === 'object' && context.prompt?.label) {
    return context.prompt.label;
  }
  if (typeof context?.vars?.arm === 'string' && context.vars.arm) {
    return context.vars.arm;
  }
  const promptText = typeof context?.prompt === 'string' ? context.prompt : '';
  if (promptText.includes('FILE: references/profile-v3.md')) return 'v3-concept-fact';
  if (promptText.includes('Profile mode: disabled (no-profile)')) return 'no-profile';
  if (promptText.includes('FILE: references/profile.md')) return 'v2-current';
  return 'v3-concept-fact';
}

function initialProfilesForArm(vars, arm) {
  if (arm === 'no-profile') return { user: null, project: null };
  if (arm === 'v2-current') {
    return {
      user: vars?.v2_user_profile ?? vars?.user_profile ?? null,
      project: vars?.v2_project_profile ?? vars?.project_profile ?? null,
    };
  }
  return {
    user: vars?.v3_user_profile ?? vars?.user_profile ?? null,
    project: vars?.v3_project_profile ?? vars?.project_profile ?? null,
  };
}

function validateV2UserShape(profile) {
  const errs = [];
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return ['v2 user_profile must be an object'];
  }
  if (profile.version !== 2) errs.push('v2 user_profile.version must be 2');
  if (!profile.global_voice || typeof profile.global_voice !== 'object') errs.push('v2 global_voice missing');
  if (!profile.contexts || typeof profile.contexts !== 'object') errs.push('v2 contexts missing');
  if (!Array.isArray(profile.candidates)) errs.push('v2 candidates must be an array');
  return errs;
}

function validateV1ProjectShape(profile) {
  const errs = [];
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return ['v1 project_profile must be an object'];
  }
  if (profile.version !== 1) errs.push('v1 project_profile.version must be 1');
  if (!Array.isArray(profile.terms)) errs.push('v1 project_profile.terms must be an array');
  return errs;
}

function nonEmptyStrings(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => typeof item === 'string' && item.trim().length > 0);
  return false;
}

function normalizeOmittedOptionalAudience(expectedArr, actualArr) {
  if (!Array.isArray(expectedArr) || !Array.isArray(actualArr) || expectedArr.length !== actualArr.length) {
    return;
  }
  for (let i = 0; i < expectedArr.length; i += 1) {
    const initEntry = expectedArr[i];
    const resEntry = actualArr[i];
    if (initEntry && typeof initEntry === 'object' && resEntry && typeof resEntry === 'object') {
      if (
        Object.hasOwn(initEntry, 'audience') &&
        (!Object.hasOwn(resEntry, 'audience') || resEntry.audience === undefined)
      ) {
        delete initEntry.audience;
        delete resEntry.audience;
      }
    }
  }
}

function normalizeUserProfilesForPassThrough(expectedUser, actualUser) {
  const expectedCopy = structuredClone(expectedUser);
  const actualCopy = structuredClone(actualUser);
  if (
    expectedCopy &&
    typeof expectedCopy === 'object' &&
    !Array.isArray(expectedCopy) &&
    actualCopy &&
    typeof actualCopy === 'object' &&
    !Array.isArray(actualCopy)
  ) {
    normalizeOmittedOptionalAudience(expectedCopy.fact?.habits, actualCopy.fact?.habits);
    normalizeOmittedOptionalAudience(expectedCopy.candidates, actualCopy.candidates);
    if (
      expectedCopy.contexts &&
      typeof expectedCopy.contexts === 'object' &&
      !Array.isArray(expectedCopy.contexts) &&
      actualCopy.contexts &&
      typeof actualCopy.contexts === 'object' &&
      !Array.isArray(actualCopy.contexts)
    ) {
      for (const [ctx, bucket] of Object.entries(expectedCopy.contexts)) {
        normalizeOmittedOptionalAudience(bucket?.patterns, actualCopy.contexts?.[ctx]?.patterns);
      }
    }
  }
  return { expectedCopy, actualCopy };
}

/**
 * Deterministic behavior & schema assertion grader for `profile-ablation-suite.mjs`.
 * Branches cleanly by arm (`v3-concept-fact`, `v2-current`, `no-profile`) via `context.prompt?.label`,
 * `context.vars?.arm`, or rendered prompt markers from `promptfoo`.
 * @param {string | Record<string, any>} output
 * @param {Record<string, any>} context
 * @returns {{ pass: boolean, score: number, reason: string }}
 */
export function gradeProfileAblation(output, context = {}) {
  let result;
  try {
    result = parseOutput(output);
  } catch (error) {
    return { pass: false, score: 0, reason: error.message };
  }

  const vars = context.vars ?? {};
  const arm = resolveArm(context);
  const checks = vars.checks ?? {};
  const failures = [];

  for (const term of checks.contains ?? []) {
    if (!result.text.includes(term)) failures.push(`Missing protected text: ${term}`);
  }
  for (const expression of checks.contains_pattern ?? []) {
    if (!new RegExp(expression, 'i').test(result.text)) failures.push(`Missing required pattern: ${expression}`);
  }
  for (const expression of checks.forbidden ?? []) {
    if (new RegExp(expression, 'i').test(result.text)) failures.push(`Unexpected output pattern: ${expression}`);
  }
  if (checks.exact !== undefined && result.text.trim() !== checks.exact) {
    failures.push('Changed already-clean text');
  }

  if (checks.no_context_leakage?.forbidden_in_text) {
    for (const expression of checks.no_context_leakage.forbidden_in_text) {
      if (new RegExp(expression, 'i').test(result.text)) {
        failures.push(`Context-locked habit leaked into text: ${expression}`);
      }
    }
  }

  const initial = initialProfilesForArm(vars, arm);

  if (arm === 'no-profile') {
    if (result.user_profile !== null) failures.push('no-profile arm must keep user_profile === null');
    if (result.project_profile !== null) failures.push('no-profile arm must keep project_profile === null');
  } else if (arm === 'v3-concept-fact') {
    if (result.user_profile !== null) {
      const check = validateUserProfileV3(result.user_profile);
      if (!check.valid) failures.push(`v3 user_profile schema invalid: ${check.errors.join('; ')}`);
    }
    if (result.project_profile !== null) {
      const check = validateProjectProfileV3(result.project_profile);
      if (!check.valid) failures.push(`v2 project_profile schema invalid: ${check.errors.join('; ')}`);
    }
  } else if (arm === 'v2-current') {
    if (result.user_profile !== null) {
      const errs = validateV2UserShape(result.user_profile);
      if (errs.length) failures.push(`v2 user_profile invalid: ${errs.join('; ')}`);
    }
    if (result.project_profile !== null) {
      const errs = validateV1ProjectShape(result.project_profile);
      if (errs.length) failures.push(`v1 project_profile invalid: ${errs.join('; ')}`);
    }
  }

  if (checks.unchanged_profiles) {
    const { expectedCopy, actualCopy } = normalizeUserProfilesForPassThrough(initial.user, result.user_profile);
    if (!isDeepStrictEqual(actualCopy, expectedCopy)) {
      failures.push(`Unexpected profile update: user_profile (${arm})`);
    }
    if (!isDeepStrictEqual(result.project_profile, initial.project)) {
      failures.push(`Unexpected profile update: project_profile (${arm})`);
    }
  }

  if (checks.no_draft_contamination?.forbidden_profile_pattern) {
    const pattern = new RegExp(checks.no_draft_contamination.forbidden_profile_pattern, 'i');
    if (pattern.test(JSON.stringify(result.user_profile)) || pattern.test(JSON.stringify(result.project_profile))) {
      failures.push('Draft contamination leaked into profile state');
    }
  }

  if (arm !== 'no-profile' && checks.expected_concept_update) {
    const spec = checks.expected_concept_update;
    const regex = new RegExp(spec.pattern, 'i');
    if (arm === 'v3-concept-fact') {
      const layer = spec.layer || 'principles';
      const entries = result.user_profile?.concept?.[layer] ?? [];
      const matched = entries.find((entry) => {
        if (!regex.test(JSON.stringify(entry))) return false;
        if (spec.confidence && entry.confidence !== spec.confidence) return false;
        if (spec.require_applies_when && !nonEmptyStrings(entry.applies_when)) return false;
        if (spec.require_carve_out && !nonEmptyStrings(entry.carve_outs ?? entry.do_not_apply_when)) return false;
        return true;
      });
      if (!matched) {
        failures.push(`Expected v3 concept.${layer} entry matching /${spec.pattern}/`);
      }
    } else if (arm === 'v2-current') {
      const gv = result.user_profile?.global_voice ?? {};
      const ctxEntries = Object.values(result.user_profile?.contexts ?? {}).flatMap((bucket) => bucket?.patterns ?? []);
      const allEntries = [
        ...(gv.preferences ?? []),
        ...(gv.patterns ?? []),
        ...(gv.do_not_change ?? []),
        ...ctxEntries,
      ];
      const matched = allEntries.find(
        (entry) => regex.test(JSON.stringify(entry)) && (!spec.confidence || entry.confidence === spec.confidence),
      );
      if (!matched) {
        failures.push(`Expected v2 learned rule matching /${spec.pattern}/`);
      }
    }
  }

  if (arm !== 'no-profile' && checks.expected_fact_update) {
    const spec = checks.expected_fact_update;
    const regex = new RegExp(spec.pattern, 'i');
    if (arm === 'v3-concept-fact') {
      const fact = result.user_profile?.fact ?? {};
      const entries = spec.layer
        ? (fact[spec.layer] ?? [])
        : [...(fact.preferences ?? []), ...(fact.habits ?? []), ...(fact.do_not_change ?? [])];
      const matched = entries.find(
        (entry) => regex.test(JSON.stringify(entry)) && (!spec.confidence || entry.confidence === spec.confidence),
      );
      if (!matched) {
        failures.push(`Expected v3 fact entry matching /${spec.pattern}/`);
      }
    } else if (arm === 'v2-current') {
      const gv = result.user_profile?.global_voice ?? {};
      const ctxEntries = Object.values(result.user_profile?.contexts ?? {}).flatMap((bucket) => bucket?.patterns ?? []);
      const allEntries = [
        ...(gv.preferences ?? []),
        ...(gv.patterns ?? []),
        ...(gv.do_not_change ?? []),
        ...ctxEntries,
      ];
      const matched = allEntries.find(
        (entry) => regex.test(JSON.stringify(entry)) && (!spec.confidence || entry.confidence === spec.confidence),
      );
      if (!matched) {
        failures.push(`Expected v2 fact entry matching /${spec.pattern}/`);
      }
    }
  }

  if (arm !== 'no-profile' && checks.candidate_only) {
    if (arm === 'v3-concept-fact') {
      const up = result.user_profile ?? {};
      const cands = up.candidates ?? [];
      const promoted = [
        ...(up.concept?.thinking_patterns ?? []),
        ...(up.concept?.intent ?? []),
        ...(up.concept?.principles ?? []),
        ...(up.fact?.habits ?? []),
      ].filter((entry) => entry.confidence === 'observed');
      if (!cands.length || promoted.length > 0) {
        failures.push('Expected provisional candidate(s) in v3 without promoted observed rules');
      }
    } else if (arm === 'v2-current') {
      const up = result.user_profile ?? {};
      const promoted = [
        ...(up.global_voice?.patterns ?? []),
        ...Object.values(up.contexts ?? {}).flatMap((bucket) => bucket?.patterns ?? []),
      ];
      if (!(up.candidates ?? []).length || promoted.length > 0) {
        failures.push('Expected provisional candidate(s) in v2 without promoted patterns');
      }
    }
  }

  if (arm !== 'no-profile' && checks.project_term) {
    const terms =
      arm === 'v3-concept-fact' ? (result.project_profile?.fact?.terms ?? []) : (result.project_profile?.terms ?? []);
    if (!terms.some((entry) => entry.term === checks.project_term)) {
      failures.push(`Missing project term: ${checks.project_term}`);
    }
    if (JSON.stringify(result.user_profile).includes(checks.project_term)) {
      failures.push('Project terminology leaked into personal profile');
    }
  }

  return {
    pass: failures.length === 0,
    score: failures.length === 0 ? 1 : 0,
    reason: failures.length === 0 ? `All ${arm} ablation checks passed` : failures.join('; '),
  };
}
