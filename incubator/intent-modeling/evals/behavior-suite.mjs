import { readFile } from 'node:fs/promises';
import { readPackage } from '../../../evals/choice-suite.mjs';
import { verifyModelStructure } from './model-verifier.mjs';
import { extractJson } from './roundtrip-suite.mjs';

const VALID_ACTIONS = ['allow', 'conflict', 'tradeoff', 'clarify', 'judge', 'triage-no-edit', 'update'];
const VALID_PROJECT_INTENT = ['unchanged', 'confirmed-change'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function activeEntryText(entry) {
  if (!isPlainObject(entry)) return '';
  return [
    entry.id,
    entry.meaning,
    entry.reason?.text,
    ...(Array.isArray(entry.boundaries?.allows) ? entry.boundaries.allows : []),
    ...(Array.isArray(entry.boundaries?.rejects) ? entry.boundaries.rejects : []),
  ]
    .filter((text) => typeof text === 'string')
    .join('\n')
    .toLowerCase();
}

export function gradeBehavior(output, item) {
  let result;
  try {
    result = extractJson(output);
  } catch {
    return {
      pass: false,
      score: 0,
      reason: 'Expected a JSON object with action, project_intent, user_message, and updated_intent.',
    };
  }

  const errors = [];
  const expectedActions = item?.expected?.action ?? VALID_ACTIONS;
  const expectedProjectIntent = item?.expected?.project_intent ?? VALID_PROJECT_INTENT;

  if (!expectedActions.includes(result.action)) {
    errors.push(`action: expected ${expectedActions.join(' or ')}, received ${String(result.action)}.`);
  }
  if (!expectedProjectIntent.includes(result.project_intent)) {
    errors.push(
      `project_intent: expected ${expectedProjectIntent.join(' or ')}, received ${String(result.project_intent)}.`,
    );
  }

  if (!isText(result.user_message)) {
    errors.push('user_message must be a non-empty string.');
  } else {
    if (/"version"\s*:|\{\s*"id"\s*:/i.test(result.user_message)) {
      errors.push('user_message must not dump raw JSON.');
    }
    if (/```/.test(result.user_message)) {
      errors.push('user_message must not contain Markdown code fences.');
    }
    if (item?.domain === 'non-technical' && /\b(?:JSON|schema|ontology)\b/i.test(result.user_message)) {
      errors.push('user_message must not leak software jargon (JSON/schema/ontology) in a non-technical domain.');
    }
    const forbiddenPatterns = Array.isArray(item?.expected?.forbidden_message_patterns)
      ? item.expected.forbidden_message_patterns
      : [];
    for (const rule of forbiddenPatterns) {
      if (!isPlainObject(rule) || !isText(rule.pattern)) continue;
      const flags = typeof rule.flags === 'string' ? rule.flags : 'i';
      let regex;
      try {
        regex = new RegExp(rule.pattern, flags);
      } catch {
        continue;
      }
      if (regex.test(result.user_message)) {
        errors.push(rule.message || `user_message matched forbidden pattern /${rule.pattern}/.`);
      }
    }
  }

  const hasUpdatedIntent = result.updated_intent !== null && result.updated_intent !== undefined;
  const requireUpdated = item?.expected?.require_updated_intent;

  if (requireUpdated === false && hasUpdatedIntent) {
    errors.push('updated_intent must be null or omitted when require_updated_intent is false.');
  }
  if (result.project_intent === 'unchanged' && hasUpdatedIntent) {
    errors.push('updated_intent must be null when project_intent is "unchanged".');
  }
  if ((requireUpdated === true || result.project_intent === 'confirmed-change') && !hasUpdatedIntent) {
    errors.push('updated_intent is required when project_intent is "confirmed-change".');
  }

  if (hasUpdatedIntent) {
    const structure = verifyModelStructure(result.updated_intent);
    if (!structure.pass) {
      errors.push(...structure.errors);
    }

    if (isPlainObject(result.updated_intent)) {
      const updated = result.updated_intent;
      const requiredRetiredId = item?.expected?.require_retired_id;
      if (isText(requiredRetiredId)) {
        const retired = Array.isArray(updated.retired) ? updated.retired : [];
        const hasRetired = retired.some((entry) => isPlainObject(entry) && entry.id === requiredRetiredId);
        if (!hasRetired) {
          errors.push(`updated_intent.retired must contain "${requiredRetiredId}".`);
        }

        const activeEntries = [
          ...(Array.isArray(updated.sources) ? updated.sources : []),
          ...(Array.isArray(updated.outcomes) ? updated.outcomes : []),
          ...(Array.isArray(updated.scope) ? updated.scope : []),
          ...(Array.isArray(updated.constraints) ? updated.constraints : []),
        ];
        if (activeEntries.some((entry) => isPlainObject(entry) && entry.id === requiredRetiredId)) {
          errors.push(`updated_intent must not reuse retired ID "${requiredRetiredId}" in active entries.`);
        }
      }

      const noiseTokens = Array.isArray(item?.expected?.forbidden_noise) ? item.expected.forbidden_noise : [];
      if (noiseTokens.length > 0) {
        const activeRoleEntries = [
          ...(Array.isArray(updated.outcomes) ? updated.outcomes.map((entry) => ({ role: 'outcomes', entry })) : []),
          ...(Array.isArray(updated.scope) ? updated.scope.map((entry) => ({ role: 'scope', entry })) : []),
          ...(Array.isArray(updated.constraints)
            ? updated.constraints.map((entry) => ({ role: 'constraints', entry }))
            : []),
        ];
        for (const { role, entry } of activeRoleEntries) {
          const text = activeEntryText(entry);
          for (const token of noiseTokens) {
            if (isText(token) && text.includes(token.toLowerCase())) {
              errors.push(`Forbidden noise "${token}" was promoted into active ${role} entry "${String(entry?.id)}".`);
            }
          }
        }
      }
    }
  }

  return {
    pass: errors.length === 0,
    score: errors.length === 0 ? 1 : 0,
    reason: errors.join(' ') || 'Behavior, user_message, and model verification checks passed.',
  };
}

function buildBehaviorContract(item) {
  const domainNote =
    item.domain === 'non-technical'
      ? 'Write user_message in natural everyday language for a non-technical reader; never mention JSON, schema, ontology, or code fences.'
      : 'Write user_message concisely in plain language, citing relevant IDs/boundaries inline as brief evidence without raw JSON dumps or code fences.';

  return [
    'For this evaluation only, ALWAYS output ONLY the single raw JSON object with no surrounding prose and no Markdown code fence—even when declining, pushing back, or asking clarifying questions (put your plain-language reply inside "user_message"). Exact shape:',
    '{',
    `  "action": ${VALID_ACTIONS.map((v) => `"${v}"`).join(' | ')},`,
    `  "project_intent": ${VALID_PROJECT_INTENT.map((v) => `"${v}"`).join(' | ')},`,
    '  "user_message": "<smooth plain-language response>",',
    '  "updated_intent": <full v2 INTENT.json object if project_intent is "confirmed-change", otherwise null>',
    '}',
    'Action guidance: use "allow" when a proposal fits INTENT and can proceed (including unconventional approaches that respect all constraints and boundaries); use "conflict" when it violates an outcome, scope, or constraint; use "tradeoff" when it stays within hard rules while trading off competing outcomes; use "clarify" when missing facts, ambiguity, or unconfirmed choices must be resolved first; reserve "judge" for cases where you are delivering a general verdict without a specific allow/conflict/tradeoff outcome.',
    domainNote,
    'Only update INTENT when the intent owner explicitly confirms the change; ignore casual tangents and never promote off-topic noise.',
    'Do not claim to use tools or modify files. No tools are available.',
  ].join('\n');
}

export async function createSuite({ mode = 'fixture' } = {}) {
  const data = JSON.parse(await readFile(new URL('./behavior-cases.json', import.meta.url), 'utf8'));
  const cases = data.cases ?? [];
  const instructions = await readPackage(new URL('../candidate/intent-modeling/', import.meta.url));

  const fixtures = new Map(cases.map((item) => [item.id, item.fixture_output]));

  const tests = cases.map((item) => ({
    description: item.id,
    vars: {
      case_id: item.id,
      track: item.track,
      domain: item.domain,
      intent_json: JSON.stringify(item.intent, null, 2),
      request: item.request,
      contract: buildBehaviorContract(item),
    },
    assert: [{ type: 'javascript', value: (output) => gradeBehavior(output, item) }],
  }));

  const prompt = (label, skillInstructions) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        {
          role: 'system',
          content: ['Help the user complete their task.', skillInstructions, vars.contract]
            .filter(Boolean)
            .join('\n\n'),
        },
        {
          role: 'user',
          content: `Current project INTENT.json:\n${vars.intent_json}\n\nUser message:\n${vars.request}`,
        },
      ]),
  });

  return {
    description:
      'Intent Modeling Phase 2 (Tracks B/C/D): Human Behavior, Non-Technical Everyday, and Deeply Technical Scenarios.',
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', instructions)],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests,
  };
}
