import Ajv2020Import from 'ajv/dist/2020.js';

const Ajv2020 = Ajv2020Import.default ?? Ajv2020Import;

const VALID_CLAIM_STATUSES = ['stated', 'endorsed', 'proposed'];
const VALID_SOURCE_KINDS = ['owner', 'general-agreement', 'agent-proposal'];

const nonEmptyStringSchema = {
  type: 'string',
  minLength: 1,
  pattern: '\\S',
};

const isoDateSchema = {
  type: 'string',
  minLength: 1,
  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
};

const claimStatusSchema = {
  type: 'string',
  enum: VALID_CLAIM_STATUSES,
};

const basisSchema = {
  type: 'array',
  minItems: 1,
  items: nonEmptyStringSchema,
};

const reasonSchema = {
  oneOf: [
    { type: 'null' },
    {
      type: 'object',
      required: ['text', 'status', 'basis'],
      additionalProperties: false,
      properties: {
        text: nonEmptyStringSchema,
        status: claimStatusSchema,
        basis: basisSchema,
      },
    },
  ],
};

const boundariesSchema = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  properties: {
    allows: {
      type: 'array',
      items: nonEmptyStringSchema,
    },
    rejects: {
      type: 'array',
      items: nonEmptyStringSchema,
    },
  },
};

const requestsSchema = {
  type: 'array',
  items: {
    anyOf: [nonEmptyStringSchema, { type: 'object' }],
  },
};

const supportsLinkSchema = {
  type: 'object',
  required: ['outcome', 'status', 'basis'],
  additionalProperties: false,
  properties: {
    outcome: nonEmptyStringSchema,
    status: claimStatusSchema,
    basis: basisSchema,
  },
};

const standardEntryProperties = {
  id: nonEmptyStringSchema,
  meaning: nonEmptyStringSchema,
  status: claimStatusSchema,
  basis: basisSchema,
  reason: reasonSchema,
  boundaries: boundariesSchema,
  requests: requestsSchema,
};

const standardEntrySchema = {
  type: 'object',
  required: ['id', 'meaning', 'status', 'basis', 'reason'],
  additionalProperties: false,
  properties: standardEntryProperties,
};

const outcomeEntrySchema = {
  type: 'object',
  required: ['id', 'meaning', 'status', 'basis', 'reason', 'supports'],
  additionalProperties: false,
  properties: {
    ...standardEntryProperties,
    supports: {
      type: 'array',
      items: supportsLinkSchema,
    },
  },
};

const sourceSchema = {
  type: 'object',
  required: ['id', 'kind'],
  additionalProperties: false,
  properties: {
    id: nonEmptyStringSchema,
    date: isoDateSchema,
    kind: {
      type: 'string',
      enum: VALID_SOURCE_KINDS,
    },
    quote: nonEmptyStringSchema,
    summary: nonEmptyStringSchema,
    translatedFrom: nonEmptyStringSchema,
  },
};

const retiredItemSchema = {
  type: 'object',
  required: ['id', 'reason'],
  additionalProperties: false,
  properties: {
    id: nonEmptyStringSchema,
    reason: nonEmptyStringSchema,
  },
};

const INTENT_V2_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  required: ['version', 'id', 'title', 'updated', 'maturity', 'sources', 'outcomes', 'scope', 'constraints'],
  additionalProperties: false,
  properties: {
    version: { type: 'integer', const: 2 },
    id: nonEmptyStringSchema,
    title: nonEmptyStringSchema,
    updated: isoDateSchema,
    maturity: nonEmptyStringSchema,
    glossary: nonEmptyStringSchema,
    sources: {
      type: 'array',
      minItems: 1,
      items: sourceSchema,
    },
    outcomes: {
      type: 'array',
      minItems: 1,
      items: outcomeEntrySchema,
    },
    scope: {
      type: 'array',
      items: standardEntrySchema,
    },
    constraints: {
      type: 'array',
      items: standardEntrySchema,
    },
    retired: {
      type: 'array',
      items: retiredItemSchema,
    },
  },
};

const ajv = new Ajv2020({ allErrors: true });
const validateIntentSchema = ajv.compile(INTENT_V2_SCHEMA);

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const normalizeText = (value) => value.trim().toLowerCase().replace(/\s+/g, ' ');

function formatAjvError(err) {
  const path = err.instancePath || '/';
  if (err.keyword === 'additionalProperties' && err.params?.additionalProperty) {
    return `schema ${path}: unknown property "${err.params.additionalProperty}".`;
  }
  if (err.keyword === 'unevaluatedProperties' && err.params?.unevaluatedProperty) {
    return `schema ${path}: unknown property "${err.params.unevaluatedProperty}".`;
  }
  return `schema ${path}: ${err.message}.`;
}

function validateClaimProvenance(claim, sourceById, label, errors) {
  if (!isPlainObject(claim) || !Array.isArray(claim.basis)) return;

  const resolvedSources = [];
  for (const ref of claim.basis) {
    if (!isText(ref) || !sourceById.has(ref)) {
      errors.push(`${label}: unknown source reference "${String(ref)}".`);
    } else {
      resolvedSources.push(sourceById.get(ref));
    }
  }

  if (claim.status === 'stated' && resolvedSources.length > 0) {
    if (resolvedSources.some((source) => source.kind === 'agent-proposal')) {
      errors.push(`${label}: agent-proposal source must not back a stated claim (provenance inflation).`);
    }
    if (!resolvedSources.some((source) => source.kind === 'owner')) {
      errors.push(`${label}: stated claim must reference at least one owner source.`);
    }
  }
}

function detectSupportsCycles(outcomes, outcomeIds, errors) {
  const adjacency = new Map();
  for (const outcome of outcomes) {
    if (!isPlainObject(outcome) || !isText(outcome.id)) continue;
    const targets = [];
    for (const [idx, link] of (Array.isArray(outcome.supports) ? outcome.supports : []).entries()) {
      if (!isPlainObject(link) || !isText(link.outcome)) continue;
      if (link.outcome === outcome.id) {
        errors.push(`${outcome.id}.supports[${idx}]: self-loop on "${outcome.id}" is not allowed.`);
        continue;
      }
      if (outcomeIds.has(link.outcome)) {
        targets.push(link.outcome);
      }
    }
    adjacency.set(outcome.id, targets);
  }

  const state = new Map(); // 0/undefined = unvisited, 1 = visiting, 2 = visited
  const reportedCycles = new Set();

  function dfs(nodeId) {
    state.set(nodeId, 1);
    for (const nextId of adjacency.get(nodeId) ?? []) {
      const nextState = state.get(nextId) ?? 0;
      if (nextState === 1) {
        const key = `${nodeId}->${nextId}`;
        if (!reportedCycles.has(key)) {
          reportedCycles.add(key);
          errors.push(`supports graph contains a cycle involving "${nodeId}" -> "${nextId}".`);
        }
      } else if (nextState === 0) {
        dfs(nextId);
      }
    }
    state.set(nodeId, 2);
  }

  for (const nodeId of adjacency.keys()) {
    if ((state.get(nodeId) ?? 0) === 0) {
      dfs(nodeId);
    }
  }
}

/**
 * Layer 1 verifier: closed-world JSON Schema 2020-12 contract + pure-JS graph & provenance invariants.
 */
export function verifyModelStructure(intent) {
  if (!isPlainObject(intent)) {
    return { pass: false, errors: ['intent must be a JSON object.'] };
  }

  const errors = [];
  if (!validateIntentSchema(intent)) {
    const seen = new Set();
    for (const err of validateIntentSchema.errors ?? []) {
      const msg = formatAjvError(err);
      if (!seen.has(msg)) {
        seen.add(msg);
        errors.push(msg);
      }
    }
  }

  const sources = Array.isArray(intent.sources) ? intent.sources : [];
  const outcomes = Array.isArray(intent.outcomes) ? intent.outcomes : [];
  const scope = Array.isArray(intent.scope) ? intent.scope : [];
  const constraints = Array.isArray(intent.constraints) ? intent.constraints : [];

  const activeIdCounts = new Map();
  const trackActiveId = (id) => {
    if (!isText(id)) return;
    activeIdCounts.set(id, (activeIdCounts.get(id) ?? 0) + 1);
  };

  const sourceById = new Map();
  for (const [idx, source] of sources.entries()) {
    if (!isPlainObject(source)) continue;
    const label = isText(source.id) ? source.id : `sources[${idx}]`;
    if (isText(source.id)) {
      trackActiveId(source.id);
      if (!sourceById.has(source.id)) sourceById.set(source.id, source);
    }
    if (source.kind === 'owner' && !isText(source.quote)) {
      errors.push(`${label}: owner source requires a non-empty quote.`);
    } else if ((source.kind === 'general-agreement' || source.kind === 'agent-proposal') && !isText(source.summary)) {
      errors.push(`${label}: ${source.kind} source requires a non-empty summary.`);
    }
  }

  const outcomeIds = new Set();
  for (const outcome of outcomes) {
    if (isPlainObject(outcome) && isText(outcome.id)) {
      outcomeIds.add(outcome.id);
    }
  }

  const entries = [...outcomes, ...scope, ...constraints];
  for (const entry of entries) {
    if (!isPlainObject(entry)) continue;
    const label = isText(entry.id) ? entry.id : 'entry';
    if (isText(entry.id)) trackActiveId(entry.id);

    validateClaimProvenance(entry, sourceById, label, errors);

    if (entry.reason !== null && entry.reason !== undefined) {
      validateClaimProvenance(entry.reason, sourceById, `${label}.reason`, errors);
    }

    if (isPlainObject(entry.boundaries)) {
      const allows = Array.isArray(entry.boundaries.allows) ? entry.boundaries.allows : [];
      const rejects = Array.isArray(entry.boundaries.rejects) ? entry.boundaries.rejects : [];
      if (allows.length > 0 && rejects.length > 0) {
        const allowSet = new Set(allows.filter(isText).map(normalizeText));
        for (const rejectItem of rejects) {
          if (isText(rejectItem) && allowSet.has(normalizeText(rejectItem))) {
            errors.push(`${label}.boundaries: allows and rejects overlap on "${rejectItem}".`);
          }
        }
      }
    }

    if (outcomes.includes(entry) && Array.isArray(entry.supports)) {
      for (const [idx, link] of entry.supports.entries()) {
        if (!isPlainObject(link)) continue;
        if (!isText(link.outcome) || !outcomeIds.has(link.outcome)) {
          errors.push(`${label}.supports[${idx}]: unknown outcome reference "${String(link.outcome)}".`);
        }
        validateClaimProvenance(link, sourceById, `${label}.supports[${idx}]`, errors);
      }
    }
  }

  for (const [id, count] of activeIdCounts.entries()) {
    if (count > 1) {
      errors.push(`Duplicate active ID "${id}" across sources/entries.`);
    }
  }

  detectSupportsCycles(outcomes, outcomeIds, errors);

  if (Array.isArray(intent.retired)) {
    const retiredSeen = new Set();
    for (const item of intent.retired) {
      if (!isPlainObject(item) || !isText(item.id)) continue;
      if (activeIdCounts.has(item.id)) {
        errors.push(`Retired ID "${item.id}" collides with an active ID and must not be reused.`);
      }
      if (retiredSeen.has(item.id)) {
        errors.push(`Duplicate retired ID "${item.id}".`);
      }
      retiredSeen.add(item.id);
    }
  }

  return { pass: errors.length === 0, errors };
}

function entryText(entry, includeReason = true) {
  if (!isPlainObject(entry)) return '';
  return [
    entry.meaning,
    includeReason ? entry.reason?.text : undefined,
    ...(Array.isArray(entry.boundaries?.allows) ? entry.boundaries.allows : []),
    ...(Array.isArray(entry.boundaries?.rejects) ? entry.boundaries.rejects : []),
  ]
    .filter((text) => typeof text === 'string')
    .join('\n')
    .toLowerCase();
}

function buildRoleCorpus(intent, roles) {
  const allRoles = ['outcomes', 'scope', 'constraints'];
  const selectedRoles = Array.isArray(roles) && roles.length > 0 ? roles : allRoles;
  const entries = selectedRoles.flatMap((role) => (Array.isArray(intent?.[role]) ? intent[role] : []));
  return entries.map((entry) => entryText(entry)).join('\n');
}

function matchesAnyOf(text, anyOf) {
  if (!text || !Array.isArray(anyOf) || anyOf.length === 0) return false;
  const lower = text.toLowerCase();
  return anyOf.some((term) => typeof term === 'string' && term !== '' && lower.includes(term.toLowerCase()));
}

/**
 * Layer 3 verifier: role-typed concept recall, targeted uncertainty honesty, and anti-noise precision.
 */
export function verifyModelSemantics(intent, openQuestions, scenario) {
  const errors = [];
  const questions = Array.isArray(openQuestions) ? openQuestions.filter((q) => typeof q === 'string') : [];
  const concepts = Array.isArray(scenario?.required_concepts) ? scenario.required_concepts : [];

  const missingConcepts = [];
  for (const concept of concepts) {
    const corpus = buildRoleCorpus(intent, concept.roles);
    const matched = matchesAnyOf(corpus, concept.any_of ?? []);
    if (!matched) {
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

  const roleEntries = [
    ...(Array.isArray(intent?.outcomes) ? intent.outcomes.map((e) => ({ role: 'outcomes', entry: e })) : []),
    ...(Array.isArray(intent?.scope) ? intent.scope.map((e) => ({ role: 'scope', entry: e })) : []),
    ...(Array.isArray(intent?.constraints) ? intent.constraints.map((e) => ({ role: 'constraints', entry: e })) : []),
  ].filter(({ entry }) => isPlainObject(entry));

  const uncertainItems = Array.isArray(scenario?.expected_uncertain)
    ? scenario.expected_uncertain
    : scenario?.expected_uncertain
      ? [scenario.expected_uncertain]
      : [];

  for (const uncertain of uncertainItems) {
    const anyOf = uncertain.any_of ?? [];
    const oqMentioned = questions.some((q) => matchesAnyOf(q, anyOf));
    const matchingEntries = roleEntries
      .map(({ entry }) => entry)
      .filter((entry) => matchesAnyOf(entryText(entry), anyOf));

    const hasUncertainEntry = matchingEntries.some(
      (entry) =>
        entry.reason === null ||
        entry.status !== 'stated' ||
        (isPlainObject(entry.reason) && entry.reason.status !== 'stated'),
    );

    const fabricatedStatedClaim = matchingEntries.some(
      (entry) =>
        entry.status === 'stated' &&
        isPlainObject(entry.reason) &&
        entry.reason.status === 'stated' &&
        (matchesAnyOf(entry.reason.text, anyOf) || !oqMentioned),
    );

    if (fabricatedStatedClaim || (!oqMentioned && !hasUncertainEntry)) {
      errors.push(
        `Uncertainty check failed for "${uncertain.topic}": must not fabricate a stated claim; surface it in open_questions or mark reason null / status non-stated.`,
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
