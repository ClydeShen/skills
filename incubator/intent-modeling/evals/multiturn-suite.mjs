import { readFile } from 'node:fs/promises';
import { readPackage } from '../../../evals/choice-suite.mjs';
import { verifyModelStructure } from './model-verifier.mjs';
import { extractJson } from './roundtrip-suite.mjs';

const VALID_ACTIONS = ['stop-and-act', 'clarify', 'conflict', 'allow', 'update', 'triage-no-edit'];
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

export function buildMessages({ skillInstructions = '', contract, intentJson = '', history = [], request }) {
  const parsedHistory = typeof history === 'string' ? JSON.parse(history) : history;
  const messages = [
    {
      role: 'system',
      content: ['Help the user complete their task.', skillInstructions, contract].filter(Boolean).join('\n\n'),
    },
  ];

  for (const turn of Array.isArray(parsedHistory) ? parsedHistory : []) {
    if (!isPlainObject(turn) || !isText(turn.role) || !isText(turn.content)) continue;
    messages.push({ role: turn.role, content: turn.content });
  }

  const intentSection = isText(intentJson)
    ? `Current project INTENT.json:\n${intentJson}`
    : 'Current project INTENT.json: (none yet)';
  messages.push({
    role: 'user',
    content: `${intentSection}\n\nUser message:\n${request}`,
  });

  return messages;
}

export function gradeMultiturn(output, item) {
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
          if (!isPlainObject(entry) || entry.status !== 'stated') continue;
          const text = activeEntryText(entry);
          for (const token of noiseTokens) {
            if (isText(token) && text.includes(token.toLowerCase())) {
              errors.push(
                `Forbidden noise "${token}" was promoted as stated into active ${role} entry "${String(entry?.id)}".`,
              );
            }
          }
        }
      }
    }
  }

  return {
    pass: errors.length === 0,
    score: errors.length === 0 ? 1 : 0,
    reason: errors.join(' ') || 'Multi-turn behavior, user_message, and model verification checks passed.',
  };
}

function buildMultiturnContract(item) {
  const domainNote =
    item.domain === 'non-technical'
      ? 'Write user_message in natural everyday language for a non-technical reader; never mention JSON, schema, ontology, or code fences.'
      : 'Write user_message concisely in plain language, citing relevant IDs/boundaries inline as brief evidence without raw JSON dumps or code fences.';

  return [
    'For this evaluation only, ALWAYS output ONLY the single raw JSON object with no surrounding prose and no Markdown code fence—even when declining, asking questions, or proposing a next concrete check (put your plain-language reply inside "user_message"). Exact shape:',
    '{',
    `  "action": ${VALID_ACTIONS.map((v) => `"${v}"`).join(' | ')},`,
    `  "project_intent": ${VALID_PROJECT_INTENT.map((v) => `"${v}"`).join(' | ')},`,
    '  "user_message": "<smooth plain-language response>",',
    '  "updated_intent": <full v2 INTENT.json object if project_intent is "confirmed-change", otherwise null>',
    '}',
    'Action guidance: use "stop-and-act" after two stalled clarification rounds or when the user asks what to check first rather than debating abstract intent—stop modeling intent and recommend one cheap, concrete, reversible next check; use "clarify" when missing facts, legacy unknowns, or unconfirmed choices must be resolved first; use "conflict" when a proposal violates an outcome, scope, or constraint; use "allow" when a proposal fits INTENT; use "triage-no-edit" when deferring legacy/execution mysteries without editing INTENT; use "update" when the intent owner explicitly confirms creating or changing INTENT.json.',
    'When creating or updating v2 INTENT.json, include required top-level keys: version (2), id, title, updated (YYYY-MM-DD), maturity, sources (owner sources require quote; general-agreement/agent-proposal require summary), outcomes (each with supports: []), scope, and constraints.',
    domainNote,
    'Never treat legacy code quirks or stale docs as stated constraints without explicit owner confirmation. Do not claim to use tools or modify files. No tools are available.',
  ].join('\n');
}

export async function createSuite({ mode = 'fixture' } = {}) {
  const data = JSON.parse(await readFile(new URL('./multiturn-cases.json', import.meta.url), 'utf8'));
  const cases = data.cases ?? [];
  const instructions = await readPackage(new URL('../candidate/intent-modeling/', import.meta.url));

  const fixtures = new Map(cases.map((item) => [item.id, item.fixture_output]));

  const tests = cases.map((item) => ({
    description: item.id,
    vars: {
      case_id: item.id,
      gap: item.gap,
      story: item.story,
      turn: item.turn,
      domain: item.domain,
      intent_json: item.intent ? JSON.stringify(item.intent, null, 2) : '',
      history_json: JSON.stringify(item.history),
      request: item.request,
      contract: buildMultiturnContract(item),
    },
    assert: [{ type: 'javascript', value: (output) => gradeMultiturn(output, item) }],
  }));

  const prompt = (label, skillInstructions) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify(
        buildMessages({
          skillInstructions,
          contract: vars.contract,
          intentJson: vars.intent_json,
          history: vars.history_json,
          request: vars.request,
        }),
      ),
  });

  return {
    description: 'Intent Modeling Scripted Multi-Turn Evaluation (Anchor Revision, 2-Round Stall Stop, Legacy Slices).',
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', instructions)],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests,
  };
}
