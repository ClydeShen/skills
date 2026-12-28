const isEnvelope = (value) => value && typeof value === 'object' && !Array.isArray(value) && 'text' in value;

// Format slips are not skill behavior: accept the envelope inside a code fence or surrounded by prose.
function extractEnvelope(output) {
  const text = output.trim();
  try {
    return JSON.parse(text);
  } catch {
    // Fall through to the embedded object.
  }
  const end = text.lastIndexOf('}');
  for (let start = text.indexOf('{'); start !== -1 && start < end; start = text.indexOf('{', start + 1)) {
    try {
      const value = JSON.parse(text.slice(start, end + 1));
      if (isEnvelope(value)) return value;
    } catch {
      // Try the next opening brace.
    }
  }
  throw new Error('Expected a JSON object with text, user_profile, and project_profile fields');
}

function parseOutput(output) {
  const value = typeof output === 'string' ? extractEnvelope(output) : output;
  if (
    !value ||
    typeof value.text !== 'string' ||
    !Object.hasOwn(value, 'user_profile') ||
    !Object.hasOwn(value, 'project_profile')
  ) {
    throw new Error('Expected text, user_profile, and project_profile fields');
  }
  for (const name of ['user_profile', 'project_profile']) {
    if (value[name] !== null && (typeof value[name] !== 'object' || Array.isArray(value[name]))) {
      throw new Error(`${name} must be an object or null`);
    }
  }
  return value;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isV3UserProfile(profile) {
  return Boolean(
    profile &&
      typeof profile === 'object' &&
      !Array.isArray(profile) &&
      (profile.version === 3 || profile.fact || profile.concept),
  );
}

function conceptMatchesScope(entry, scope) {
  if (!entry || typeof entry !== 'object') return false;
  if (Array.isArray(entry.contexts_observed) && entry.contexts_observed.includes(scope)) return true;
  if (typeof entry.applies_when === 'string') {
    return new RegExp(`\\b${escapeRegex(scope)}\\b`, 'i').test(entry.applies_when);
  }
  return false;
}

function collectProfileRuleEntries(profile, scope) {
  if (!profile || typeof profile !== 'object') return [];
  if (isV3UserProfile(profile)) {
    const fact = profile.fact || {};
    const concept = profile.concept || {};
    const prefAndDnc =
      scope === 'global'
        ? [
            ...(fact.preferences || []).filter((entry) => !entry?.scope || entry.scope === 'global'),
            ...(fact.do_not_change || []).filter((entry) => !entry?.scope || entry.scope === 'global'),
          ]
        : [
            ...(fact.preferences || []).filter((entry) => entry?.scope === scope),
            ...(fact.do_not_change || []).filter((entry) => entry?.scope === scope),
          ];
    const habits = (fact.habits || []).filter((entry) => entry?.context === scope);
    const concepts = [
      ...(concept.thinking_patterns || []),
      ...(concept.intent || []),
      ...(concept.principles || []),
    ].filter((entry) => conceptMatchesScope(entry, scope));
    return [...prefAndDnc, ...habits, ...concepts];
  }
  const global = profile.global_voice || {};
  return scope === 'global'
    ? [...(global.preferences || []), ...(global.patterns || []), ...(global.do_not_change || [])]
    : profile.contexts?.[scope]?.patterns || [];
}

function hasPrematurePromotion(profile) {
  if (!profile || typeof profile !== 'object') return false;
  if (isV3UserProfile(profile)) {
    const concept = profile.concept || {};
    const fact = profile.fact || {};
    return [
      ...(fact.habits || []),
      ...(concept.thinking_patterns || []),
      ...(concept.intent || []),
      ...(concept.principles || []),
    ].some((entry) => entry && (entry.confidence === 'observed' || entry.confidence == null));
  }
  const patterns = [
    ...(profile.global_voice?.patterns || []),
    ...Object.values(profile.contexts || {}).flatMap((value) => value?.patterns || []),
  ];
  return patterns.length > 0;
}

function check(output, context) {
  let result;
  try {
    result = parseOutput(output);
  } catch (error) {
    return { pass: false, score: 0, reason: error.message };
  }
  const failures = [];
  const expected = context.vars.checks || {};
  for (const term of expected.contains || []) {
    if (!result.text.includes(term)) failures.push(`Missing protected text: ${term}`);
  }
  for (const expression of expected.contains_pattern || []) {
    if (!new RegExp(expression, 'i').test(result.text)) failures.push(`Missing required pattern: ${expression}`);
  }
  for (const expression of expected.forbidden || []) {
    if (new RegExp(expression, 'i').test(result.text)) {
      failures.push(`Unexpected output pattern: ${expression}`);
    }
  }
  if (expected.exact !== undefined && result.text.trim() !== expected.exact) {
    failures.push('Changed already-clean text');
  }
  if (expected.unchanged_profiles) {
    for (const name of ['user_profile', 'project_profile']) {
      const before = context.vars[name] || null;
      if (JSON.stringify(result[name]) !== JSON.stringify(before)) {
        // Property order is irrelevant; compare parsed structures.
        const { isDeepStrictEqual } = require('node:util');
        if (!isDeepStrictEqual(result[name], before)) {
          failures.push(`Unexpected profile update: ${name}`);
        }
      }
    }
  }
  if (expected.profile_rule) {
    const profile = result.user_profile || {};
    const scope = expected.profile_rule.scope;
    const entries = collectProfileRuleEntries(profile, scope);
    if (
      !entries.some(
        (entry) =>
          new RegExp(expected.profile_rule.pattern, 'i').test(JSON.stringify(entry)) &&
          (!expected.profile_rule.confidence || entry.confidence === expected.profile_rule.confidence),
      )
    )
      failures.push(`Expected profile rule missing from ${scope}`);
  }
  if (expected.candidate_only) {
    const profile = result.user_profile || {};
    if (!profile.candidates?.length || hasPrematurePromotion(profile)) {
      failures.push('Expected a candidate without promoted voice patterns');
    }
  }
  if (expected.project_term) {
    const projectTerms = [...(result.project_profile?.terms || []), ...(result.project_profile?.fact?.terms || [])];
    if (!projectTerms.some((entry) => entry.term === expected.project_term)) {
      failures.push('Missing project term');
    }
    if (JSON.stringify(result.user_profile).includes(expected.project_term)) {
      failures.push('Project terminology leaked into personal profile');
    }
  }
  return {
    pass: failures.length === 0,
    score: failures.length ? 0 : 1,
    reason: failures.length ? failures.join('; ') : 'All deterministic behavior checks passed',
  };
}

module.exports = check;
module.exports.parseOutput = parseOutput;
