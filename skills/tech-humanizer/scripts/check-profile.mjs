#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';

const HELP = [
  'Usage:',
  '  node check-profile.mjs validate <file|-> --kind user|project [--format json|text]',
  '  node check-profile.mjs unchanged <before-file> <after-file> [--format json|text]',
  '  node check-profile.mjs --help',
  '',
  'Deterministic schema, cap, and rewrite-only immutability validator for user (v3) and project (v2) profiles.',
  'Exit codes: 0 = valid/unchanged, 1 = schema/cap/immutability violation, 2 = invalid usage or unreadable/invalid JSON.',
].join('\n');

const CONFIDENCE = ['explicit', 'observed'];
const CANDIDATE_KINDS = ['concept', 'fact'];
const PROPOSED_LAYERS = [
  'thinking_patterns',
  'intent',
  'principles',
  'preferences',
  'habits',
  'do_not_change',
  'voice_samples',
];

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNonEmptyString = (v) => typeof v === 'string' && v.length >= 1;
const isPositiveInt = (v) => Number.isInteger(v) && v >= 1;
const isIsoDate = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const parsed = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(v);
};

function checkKeys(obj, at, required, optional, errors) {
  const allowed = new Set([...required, ...optional]);
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) errors.push(`${at}: unknown property "${key}"`);
  }
  for (const key of required) {
    if (!Object.hasOwn(obj, key)) errors.push(`${at}: missing required property "${key}"`);
  }
}

function checkString(obj, key, at, errors, maxLength = Infinity) {
  if (!Object.hasOwn(obj, key)) return;
  if (!isNonEmptyString(obj[key])) {
    errors.push(`${at}.${key}: must be a non-empty string`);
  } else if (obj[key].length > maxLength) {
    errors.push(`${at}.${key}: exceeds maxLength ${maxLength}`);
  }
}

function checkStringList(obj, key, at, errors, minItems = 0) {
  if (!Object.hasOwn(obj, key)) return;
  const val = obj[key];
  if (!Array.isArray(val) || val.length < minItems || !val.every(isNonEmptyString)) {
    errors.push(`${at}.${key}: must be an array of${minItems > 0 ? ` at least ${minItems}` : ''} non-empty strings`);
  }
}

function checkStringOrStringList(obj, key, at, errors) {
  if (!Object.hasOwn(obj, key)) return;
  const val = obj[key];
  const valid = isNonEmptyString(val) || (Array.isArray(val) && val.every(isNonEmptyString));
  if (!valid) errors.push(`${at}.${key}: must be a non-empty string or array of non-empty strings`);
}

function checkConfidence(obj, key, at, errors, exactValue = null) {
  if (!Object.hasOwn(obj, key)) return;
  if (exactValue !== null) {
    if (obj[key] !== exactValue) errors.push(`${at}.${key}: must equal "${exactValue}"`);
  } else if (!CONFIDENCE.includes(obj[key])) {
    errors.push(`${at}.${key}: must be one of ${CONFIDENCE.join(', ')}`);
  }
}

function checkPositiveInt(obj, key, at, errors) {
  if (!Object.hasOwn(obj, key)) return;
  if (!isPositiveInt(obj[key])) errors.push(`${at}.${key}: must be an integer >= 1`);
}

function checkIsoDate(obj, key, at, errors) {
  if (!Object.hasOwn(obj, key)) return;
  if (!isIsoDate(obj[key])) errors.push(`${at}.${key}: must be a valid YYYY-MM-DD date`);
}

function checkArray(parent, key, at, maxItems, errors, checkItem) {
  if (!Object.hasOwn(parent, key)) return;
  const list = parent[key];
  if (!Array.isArray(list)) {
    errors.push(`${at}: must be an array`);
    return;
  }
  if (list.length > maxItems) {
    errors.push(`${at}: contains ${list.length} items, exceeding cap of ${maxItems}`);
  }
  for (let i = 0; i < list.length; i++) {
    const itemAt = `${at}[${i}]`;
    if (!isPlainObject(list[i])) {
      errors.push(`${itemAt}: must be an object`);
      continue;
    }
    checkItem(list[i], itemAt);
  }
}

export function validateUserProfile(doc) {
  const errors = [];
  if (!isPlainObject(doc)) return ['root: must be a JSON object'];

  checkKeys(doc, 'root', ['version', 'concept', 'fact', 'candidates'], [], errors);
  if (Object.hasOwn(doc, 'version') && doc.version !== 3) {
    errors.push('root.version: must equal 3');
  }

  if (Object.hasOwn(doc, 'concept')) {
    if (!isPlainObject(doc.concept)) {
      errors.push('concept: must be an object');
    } else {
      checkKeys(doc.concept, 'concept', ['thinking_patterns', 'intent', 'principles'], [], errors);

      checkArray(doc.concept, 'thinking_patterns', 'concept.thinking_patterns', 30, errors, (item, at) => {
        checkKeys(
          item,
          at,
          [
            'id',
            'pattern',
            'mechanism',
            'applies_when',
            'confidence',
            'evidence_count',
            'contexts_observed',
            'evidence',
            'updated_at',
          ],
          ['carve_outs'],
          errors,
        );
        for (const k of ['id', 'pattern', 'mechanism', 'applies_when']) checkString(item, k, at, errors);
        checkStringList(item, 'carve_outs', at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkPositiveInt(item, 'evidence_count', at, errors);
        checkStringList(item, 'contexts_observed', at, errors);
        checkStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.concept, 'intent', 'concept.intent', 30, errors, (item, at) => {
        checkKeys(
          item,
          at,
          ['id', 'stance', 'reader_contract', 'uncertainty_posture', 'confidence', 'updated_at'],
          ['applies_when', 'carve_outs', 'evidence_count', 'evidence'],
          errors,
        );
        for (const k of ['id', 'stance', 'reader_contract', 'uncertainty_posture', 'applies_when']) {
          checkString(item, k, at, errors);
        }
        checkStringList(item, 'carve_outs', at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkPositiveInt(item, 'evidence_count', at, errors);
        checkStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.concept, 'principles', 'concept.principles', 30, errors, (item, at) => {
        checkKeys(
          item,
          at,
          ['id', 'principle', 'rationale', 'applies_when', 'confidence', 'evidence_count', 'updated_at'],
          ['do_not_apply_when', 'derived_from_fact_ids', 'contexts_observed', 'evidence'],
          errors,
        );
        for (const k of ['id', 'principle', 'rationale', 'applies_when']) checkString(item, k, at, errors);
        checkStringList(item, 'do_not_apply_when', at, errors);
        checkStringList(item, 'derived_from_fact_ids', at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkPositiveInt(item, 'evidence_count', at, errors);
        checkStringList(item, 'contexts_observed', at, errors);
        checkStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });
    }
  }

  if (Object.hasOwn(doc, 'fact')) {
    if (!isPlainObject(doc.fact)) {
      errors.push('fact: must be an object');
    } else {
      checkKeys(doc.fact, 'fact', ['preferences', 'habits', 'do_not_change', 'voice_samples'], [], errors);

      checkArray(doc.fact, 'preferences', 'fact.preferences', 50, errors, (item, at) => {
        checkKeys(
          item,
          at,
          ['rule', 'scope', 'confidence', 'updated_at'],
          ['id', 'feature', 'language', 'evidence'],
          errors,
        );
        for (const k of ['id', 'rule', 'feature', 'scope', 'language']) checkString(item, k, at, errors);
        checkConfidence(item, 'confidence', at, errors, 'explicit');
        checkStringOrStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.fact, 'habits', 'fact.habits', 50, errors, (item, at) => {
        checkKeys(
          item,
          at,
          ['rule', 'confidence', 'updated_at'],
          ['id', 'context', 'audience', 'language', 'evidence_count', 'contexts_observed', 'evidence'],
          errors,
        );
        for (const k of ['id', 'rule', 'context', 'audience', 'language']) checkString(item, k, at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkPositiveInt(item, 'evidence_count', at, errors);
        checkStringList(item, 'contexts_observed', at, errors);
        checkStringOrStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.fact, 'do_not_change', 'fact.do_not_change', 50, errors, (item, at) => {
        checkKeys(
          item,
          at,
          ['rule', 'confidence', 'updated_at'],
          ['id', 'examples', 'scope', 'language', 'evidence'],
          errors,
        );
        for (const k of ['id', 'rule', 'scope', 'language']) checkString(item, k, at, errors);
        checkStringList(item, 'examples', at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkStringOrStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.fact, 'voice_samples', 'fact.voice_samples', 50, errors, (item, at) => {
        checkKeys(item, at, ['context', 'excerpt', 'source_note', 'updated_at'], ['id', 'extracted_features'], errors);
        checkString(item, 'id', at, errors);
        checkString(item, 'context', at, errors);
        checkString(item, 'excerpt', at, errors, 500);
        checkString(item, 'source_note', at, errors);
        checkStringList(item, 'extracted_features', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });
    }
  }

  checkArray(doc, 'candidates', 'candidates', 50, errors, (item, at) => {
    checkKeys(
      item,
      at,
      ['kind', 'summary', 'observation_count', 'evidence', 'updated_at'],
      ['id', 'proposed_layer', 'language', 'context', 'audience'],
      errors,
    );
    checkString(item, 'id', at, errors);
    if (Object.hasOwn(item, 'kind') && !CANDIDATE_KINDS.includes(item.kind)) {
      errors.push(`${at}.kind: must be one of ${CANDIDATE_KINDS.join(', ')}`);
    }
    if (Object.hasOwn(item, 'proposed_layer') && !PROPOSED_LAYERS.includes(item.proposed_layer)) {
      errors.push(`${at}.proposed_layer: must be one of ${PROPOSED_LAYERS.join(', ')}`);
    }
    for (const k of ['summary', 'language', 'context', 'audience']) checkString(item, k, at, errors);
    checkPositiveInt(item, 'observation_count', at, errors);
    checkStringList(item, 'evidence', at, errors, 1);
    checkIsoDate(item, 'updated_at', at, errors);
  });

  return errors;
}

export function validateProjectProfile(doc) {
  const errors = [];
  if (!isPlainObject(doc)) return ['root: must be a JSON object'];

  checkKeys(doc, 'root', ['version', 'concept', 'fact'], [], errors);
  if (Object.hasOwn(doc, 'version') && doc.version !== 2) {
    errors.push('root.version: must equal 2');
  }

  if (Object.hasOwn(doc, 'concept')) {
    if (!isPlainObject(doc.concept)) {
      errors.push('concept: must be an object');
    } else {
      checkKeys(doc.concept, 'concept', ['audience_model', 'intent_principles'], [], errors);

      if (Object.hasOwn(doc.concept, 'audience_model')) {
        const am = doc.concept.audience_model;
        if (!isPlainObject(am)) {
          errors.push('concept.audience_model: must be an object');
        } else {
          checkKeys(
            am,
            'concept.audience_model',
            ['primary_readers', 'assumed_knowledge', 'communication_goal'],
            [],
            errors,
          );
          checkStringList(am, 'primary_readers', 'concept.audience_model', errors);
          checkString(am, 'assumed_knowledge', 'concept.audience_model', errors);
          checkString(am, 'communication_goal', 'concept.audience_model', errors);
        }
      }

      checkArray(doc.concept, 'intent_principles', 'concept.intent_principles', 30, errors, (item, at) => {
        checkKeys(
          item,
          at,
          ['id', 'principle', 'rationale', 'applies_when', 'confidence', 'updated_at'],
          ['do_not_apply_when'],
          errors,
        );
        for (const k of ['id', 'principle', 'rationale', 'applies_when']) checkString(item, k, at, errors);
        checkStringList(item, 'do_not_apply_when', at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });
    }
  }

  if (Object.hasOwn(doc, 'fact')) {
    if (!isPlainObject(doc.fact)) {
      errors.push('fact: must be an object');
    } else {
      checkKeys(doc.fact, 'fact', ['terms', 'banned_phrases', 'local_preferences', 'reference_samples'], [], errors);

      checkArray(doc.fact, 'terms', 'fact.terms', 100, errors, (item, at) => {
        checkKeys(item, at, ['term', 'updated_at'], ['preferred_over', 'context', 'case_sensitive'], errors);
        checkString(item, 'term', at, errors);
        checkStringList(item, 'preferred_over', at, errors);
        checkString(item, 'context', at, errors);
        if (Object.hasOwn(item, 'case_sensitive') && typeof item.case_sensitive !== 'boolean') {
          errors.push(`${at}.case_sensitive: must be a boolean`);
        }
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.fact, 'banned_phrases', 'fact.banned_phrases', 100, errors, (item, at) => {
        checkKeys(item, at, ['phrase', 'updated_at'], ['replacement', 'reason'], errors);
        checkString(item, 'phrase', at, errors);
        if (Object.hasOwn(item, 'replacement') && typeof item.replacement !== 'string') {
          errors.push(`${at}.replacement: must be a string`);
        }
        checkString(item, 'reason', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.fact, 'local_preferences', 'fact.local_preferences', 50, errors, (item, at) => {
        checkKeys(item, at, ['rule', 'confidence', 'updated_at'], ['context', 'language', 'evidence'], errors);
        for (const k of ['rule', 'context', 'language']) checkString(item, k, at, errors);
        checkConfidence(item, 'confidence', at, errors);
        checkStringOrStringList(item, 'evidence', at, errors);
        checkIsoDate(item, 'updated_at', at, errors);
      });

      checkArray(doc.fact, 'reference_samples', 'fact.reference_samples', 30, errors, (item, at) => {
        checkKeys(item, at, ['occasion', 'excerpt', 'updated_at'], ['id'], errors);
        checkString(item, 'id', at, errors);
        checkString(item, 'occasion', at, errors);
        checkString(item, 'excerpt', at, errors, 500);
        checkIsoDate(item, 'updated_at', at, errors);
      });
    }
  }

  return errors;
}

export function checkUnchanged(beforeBuf, afterBuf) {
  const byteEqual = beforeBuf.equals(afterBuf);
  const beforeDoc = JSON.parse(beforeBuf.toString('utf8'));
  const afterDoc = JSON.parse(afterBuf.toString('utf8'));
  const structuralEqual = isDeepStrictEqual(beforeDoc, afterDoc);
  const differences = [];
  if (!byteEqual) {
    differences.push(`Byte content differs (before=${beforeBuf.length}B, after=${afterBuf.length}B)`);
  }
  if (!structuralEqual) {
    differences.push('Parsed JSON structure differs from baseline');
  }
  return {
    ok: byteEqual && structuralEqual,
    byte_equal: byteEqual,
    structural_equal: structuralEqual,
    differences,
  };
}

function main() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        kind: { type: 'string' },
        format: { type: 'string', default: 'text' },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }

  const { values, positionals } = parsed;
  if (values.help) {
    process.stdout.write(`${HELP}\n`);
    return 0;
  }
  if (!['text', 'json'].includes(values.format)) {
    process.stderr.write(`Invalid --format "${values.format}"; expected "text" or "json".\n`);
    return 2;
  }

  const [command, first, second] = positionals;
  if (command === 'validate') {
    if (!first || second !== undefined || !['user', 'project'].includes(values.kind)) {
      process.stderr.write(`${HELP}\n`);
      return 2;
    }
    let doc;
    try {
      const text = first === '-' ? readFileSync(0, 'utf8') : readFileSync(first, 'utf8');
      doc = JSON.parse(text);
    } catch (error) {
      process.stderr.write(`Cannot read or parse profile JSON: ${error.message}\n`);
      return 2;
    }
    const errors = values.kind === 'user' ? validateUserProfile(doc) : validateProjectProfile(doc);
    const result = { ok: errors.length === 0, kind: values.kind, error_count: errors.length, errors };
    if (values.format === 'json') {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      for (const err of errors) process.stdout.write(`error\t${err}\n`);
      process.stdout.write(`${result.ok ? 'ok' : 'fail'}\tkind=${values.kind} errors=${errors.length}\n`);
    }
    return result.ok ? 0 : 1;
  }

  if (command === 'unchanged') {
    if (!first || !second || positionals.length !== 3) {
      process.stderr.write(`${HELP}\n`);
      return 2;
    }
    let result;
    try {
      const beforeBuf = readFileSync(first);
      const afterBuf = readFileSync(second);
      result = checkUnchanged(beforeBuf, afterBuf);
    } catch (error) {
      process.stderr.write(`Cannot read or parse profile JSON: ${error.message}\n`);
      return 2;
    }
    if (values.format === 'json') {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      for (const diff of result.differences) process.stdout.write(`diff\t${diff}\n`);
      process.stdout.write(
        `${result.ok ? 'ok' : 'fail'}\tbyte_equal=${result.byte_equal} structural_equal=${result.structural_equal}\n`,
      );
    }
    return result.ok ? 0 : 1;
  }

  process.stderr.write(`${HELP}\n`);
  return 2;
}

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  process.exitCode = main();
}
