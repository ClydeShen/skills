#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const CATEGORIES = [
  'Content',
  'Language',
  'Style and formatting',
  'Communication intent',
  'Markup, citations, and sources',
  'Comment-style residue',
  'Code',
];

const HELP = [
  'Usage:',
  '  node format-report.mjs render <findings.json|-> [--total-sentences <n>] [--include-density]',
  '  node format-report.mjs check <report-file|->',
  '  node format-report.mjs --help',
  '',
  'Deterministic detection-report renderer and validator aligned with assets/detection-report-template.txt.',
  'Exit codes: 0 = valid/rendered, 1 = validation error, 2 = invalid usage or unreadable/invalid input.',
].join('\n');

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const normalizeInline = (v) => String(v).replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
const quoteText = (v) => `"${normalizeInline(v).replaceAll('"', '\\"')}"`;

export function renderReport(data, options = {}) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Input must be a JSON object with a "findings" array.');
  }
  if (!Array.isArray(data.findings)) {
    throw new Error('Input JSON must include a "findings" array.');
  }

  const grouped = new Map(CATEGORIES.map((cat) => [cat, []]));
  const flaggedLocations = new Set();

  for (let i = 0; i < data.findings.length; i++) {
    const item = data.findings[i];
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`findings[${i}] must be an object.`);
    }
    if (!CATEGORIES.includes(item.category)) {
      throw new Error(`findings[${i}].category "${item.category}" is not a canonical category.`);
    }
    if (!isNonEmptyString(item.location)) {
      throw new Error(`findings[${i}].location must be a non-empty string.`);
    }
    if (typeof item.fragment !== 'string' || !item.fragment.trim()) {
      throw new Error(`findings[${i}].fragment must be a non-empty string.`);
    }
    if (!isNonEmptyString(item.issue)) {
      throw new Error(`findings[${i}].issue must be a non-empty string.`);
    }
    if (typeof item.rewrite_example !== 'string') {
      throw new Error(`findings[${i}].rewrite_example must be a string.`);
    }
    const marker = isNonEmptyString(item.marker) ? normalizeInline(item.marker) : 'none';
    const location = normalizeInline(item.location);
    flaggedLocations.add(location);
    grouped.get(item.category).push({
      location,
      fragment: item.fragment,
      marker,
      issue: normalizeInline(item.issue),
      rewrite_example: item.rewrite_example,
    });
  }

  const lines = [];
  if (options.includeDensity) {
    const total = options.totalSentences ?? data.total_sentences;
    if (!Number.isInteger(total) || total < 1) {
      throw new Error('--include-density requires a positive integer --total-sentences or data.total_sentences.');
    }
    const flagged = flaggedLocations.size;
    const pct = Math.round((flagged / total) * 100);
    lines.push(`Marker density (when requested): ${flagged}/${total} (${pct}%)`, '');
  }

  for (let idx = 0; idx < CATEGORIES.length; idx++) {
    const category = CATEGORIES[idx];
    const items = grouped.get(category);
    lines.push(`${category}: ${items.length}`);
    for (const item of items) {
      lines.push(
        `- Location: ${item.location}`,
        `  Fragment: ${quoteText(item.fragment)}`,
        `  Marker: ${item.marker}`,
        `  Issue: ${item.issue}`,
        `  Rewrite example: ${quoteText(item.rewrite_example)}`,
      );
    }
    if (idx < CATEGORIES.length - 1) lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

export function checkReport(reportText) {
  const errors = [];
  const rawLines = reportText.split(/\r?\n/);
  const lines = rawLines.map((l) => l.trimEnd());

  let idx = 0;
  while (idx < lines.length && lines[idx] === '') idx++;

  if (idx < lines.length && lines[idx].startsWith('Marker density')) {
    if (!/^Marker density \(when requested\): \d+\/\d+ \(\d+%\)$/.test(lines[idx])) {
      errors.push(`L${idx + 1}: invalid Marker density header syntax`);
    }
    idx++;
    while (idx < lines.length && lines[idx] === '') idx++;
  }

  let expectedCatIndex = 0;

  while (idx < lines.length) {
    if (lines[idx] === '') {
      idx++;
      continue;
    }

    const headerMatch = lines[idx].match(/^([^:]+): (\d+)$/);
    if (!headerMatch) {
      errors.push(`L${idx + 1}: expected "<Category>: <count>" heading, got "${lines[idx]}"`);
      break;
    }

    const [, categoryName, countText] = headerMatch;
    const declaredCount = Number.parseInt(countText, 10);
    const expectedCategory = CATEGORIES[expectedCatIndex];
    if (categoryName !== expectedCategory) {
      if (CATEGORIES.includes(categoryName)) {
        errors.push(
          `L${idx + 1}: category "${categoryName}" is out of order (expected "${expectedCategory ?? 'end of report'}")`,
        );
      } else {
        errors.push(`L${idx + 1}: unknown category "${categoryName}"`);
      }
      break;
    }
    expectedCatIndex++;
    idx++;

    let actualCount = 0;
    while (idx < lines.length && lines[idx] !== '') {
      if (!lines[idx].startsWith('- Location: ')) {
        errors.push(`L${idx + 1}: expected "- Location: <text>" under ${categoryName}, got "${lines[idx]}"`);
        idx++;
        continue;
      }
      const locVal = lines[idx].slice('- Location: '.length).trim();
      if (!locVal) errors.push(`L${idx + 1}: Location value cannot be empty`);
      actualCount++;
      idx++;

      const expectedFields = [
        { prefix: '  Fragment: ', quoted: true, label: 'Fragment' },
        { prefix: '  Marker: ', quoted: false, label: 'Marker' },
        { prefix: '  Issue: ', quoted: false, label: 'Issue' },
        { prefix: '  Rewrite example: ', quoted: true, label: 'Rewrite example' },
      ];
      for (const field of expectedFields) {
        if (idx >= lines.length || !lines[idx].startsWith(field.prefix)) {
          errors.push(`L${idx + 1}: expected "${field.prefix.trim()}" field for ${categoryName} item #${actualCount}`);
          break;
        }
        const val = lines[idx].slice(field.prefix.length).trim();
        if (!val) {
          errors.push(`L${idx + 1}: ${field.label} value cannot be empty`);
        } else if (field.quoted && !(val.startsWith('"') && val.endsWith('"') && val.length >= 2)) {
          errors.push(`L${idx + 1}: ${field.label} must be wrapped in double quotes`);
        }
        idx++;
      }
    }

    if (actualCount !== declaredCount) {
      errors.push(`${categoryName}: declared count ${declaredCount} does not match ${actualCount} item(s)`);
    }
  }

  if (expectedCatIndex < CATEGORIES.length) {
    errors.push(`Missing canonical categories: ${CATEGORIES.slice(expectedCatIndex).join(', ')}`);
  }

  return { ok: errors.length === 0, errors };
}

function main() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        'total-sentences': { type: 'string' },
        'include-density': { type: 'boolean', default: false },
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

  const [command, target, extra] = positionals;
  if (!['render', 'check'].includes(command) || !target || extra !== undefined) {
    process.stderr.write(`${HELP}\n`);
    return 2;
  }

  let totalSentences;
  if (values['total-sentences'] !== undefined) {
    totalSentences = Number(values['total-sentences']);
    if (!Number.isInteger(totalSentences) || totalSentences < 1) {
      process.stderr.write('--total-sentences must be a positive integer.\n');
      return 2;
    }
  }

  let raw;
  try {
    raw = target === '-' ? readFileSync(0, 'utf8') : readFileSync(target, 'utf8');
  } catch (error) {
    process.stderr.write(`Cannot read input: ${error.message}\n`);
    return 2;
  }

  if (command === 'render') {
    let data;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      process.stderr.write(`Invalid JSON: ${error.message}\n`);
      return 2;
    }
    try {
      const rendered = renderReport(data, {
        includeDensity: values['include-density'],
        totalSentences,
      });
      process.stdout.write(rendered);
      return 0;
    } catch (error) {
      process.stderr.write(`Validation error: ${error.message}\n`);
      return 1;
    }
  }

  const checkResult = checkReport(raw);
  if (!checkResult.ok) {
    for (const err of checkResult.errors) process.stderr.write(`error\t${err}\n`);
    return 1;
  }
  process.stdout.write('ok\t7 categories valid\n');
  return 0;
}

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  process.exitCode = main();
}
