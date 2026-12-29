#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const DEFAULT_LEXICON_PATH = fileURLToPath(new URL('../references/ai-style-lexicon.toon', import.meta.url));

const HELP = [
  'Usage:',
  '  node check-prose.mjs scan <file|-> [--lexicon <path>] [--allow-em-dash] [--strict] [--format json|text]',
  '  node check-prose.mjs diff <source-file> <rewrite-file> [--lexicon <path>] [--allow-em-dash] [--strict] [--format json|text]',
  '  node check-prose.mjs --help',
  '',
  'Deterministic mechanical scanner and source-vs-rewrite fidelity diff checker.',
  'Exit codes: 0 = pass, 1 = blocking findings, 2 = invalid usage or unreadable input.',
].join('\n');

const STE100_RE = /\bASD-STE100[- ]?(?:inspired|compliant)\b|(?:\*\*|\[)?\bStrict STE(?:\*\*|\])?\s*:|\[Strict STE\]/gi;
const DECORATIVE_GLYPH_RE = /[●▪◦➤▶\u2460-\u24FF\u2776-\u2793]/gu;
const NOTICE_LEAD_RE =
  /^(?:warning|caution|notice|important|deprecated|deprecation|retired|retirement)\b|\b(?:no longer maintained|deprecated|retired|end of life|end-of-life|eol|unsupported)\b/i;

const TRACKING_PARAMS = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'referrer']);

const TOON_NUMERIC_RE = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/;

function parseQuotedString(str, startIndex = 0) {
  let i = startIndex + 1;
  while (i < str.length) {
    if (str[i] === '\\') {
      if (i + 1 >= str.length) throw new SyntaxError('Unterminated escape in quoted string');
      i += 2;
      continue;
    }
    if (str[i] === '"') {
      return { value: JSON.parse(str.slice(startIndex, i + 1)), nextIndex: i + 1 };
    }
    i += 1;
  }
  throw new SyntaxError(`Unterminated quoted string starting at ${startIndex}`);
}

function decodeToonPrimitive(token) {
  const trimmed = token.trim();
  if (trimmed === '') return '';
  if (trimmed.startsWith('"')) {
    const { value, nextIndex } = parseQuotedString(trimmed, 0);
    if (trimmed.slice(nextIndex).trim() !== '') {
      throw new SyntaxError(`Unexpected trailing characters after quoted string: ${trimmed}`);
    }
    return value;
  }
  if (trimmed === 'null') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (TOON_NUMERIC_RE.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) throw new SyntaxError(`Non-finite numeric literal: ${trimmed}`);
    return Object.is(num, -0) ? 0 : num;
  }
  return trimmed;
}

function splitToonValues(text) {
  const tokens = [];
  let i = 0;
  const len = text.length;
  while (i <= len) {
    while (i < len && text[i] === ' ') i += 1;
    if (i >= len) {
      tokens.push('');
      break;
    }
    if (text[i] === '"') {
      const { nextIndex } = parseQuotedString(text, i);
      tokens.push(text.slice(i, nextIndex));
      i = nextIndex;
      while (i < len && text[i] === ' ') i += 1;
      if (i >= len) break;
      if (text[i] !== ',') throw new SyntaxError(`Expected ',' at index ${i} in "${text}"`);
      i += 1;
      if (i === len) {
        tokens.push('');
        break;
      }
    } else {
      const start = i;
      while (i < len && text[i] !== ',') {
        if (text[i] === '"') throw new SyntaxError(`Unexpected quote inside unquoted field at ${i} in "${text}"`);
        i += 1;
      }
      tokens.push(text.slice(start, i).trim());
      if (i >= len) break;
      i += 1;
      if (i === len) {
        tokens.push('');
        break;
      }
    }
  }
  return tokens;
}

function parseToonHeader(content) {
  let pos = 0;
  let key = null;
  if (!content.startsWith('[')) {
    if (content.startsWith('"')) {
      const parsed = parseQuotedString(content, 0);
      key = parsed.value;
      pos = parsed.nextIndex;
    } else {
      while (pos < content.length && content[pos] !== '[' && content[pos] !== ':') pos += 1;
      if (pos === 0 || pos >= content.length) return null;
      key = content.slice(0, pos).trim();
    }
  }
  if (content[pos] === '[') {
    const closeBracket = content.indexOf(']', pos + 1);
    if (closeBracket === -1) throw new SyntaxError(`Malformed array header in "${content}"`);
    const lenStr = content.slice(pos + 1, closeBracket);
    if (!/^\d+$/.test(lenStr)) throw new SyntaxError(`Invalid array length "${lenStr}" in "${content}"`);
    const length = Number.parseInt(lenStr, 10);
    pos = closeBracket + 1;
    let columns = null;
    if (content[pos] === '{') {
      let idx = pos + 1;
      let closeBrace = -1;
      while (idx < content.length) {
        if (content[idx] === '"') {
          idx = parseQuotedString(content, idx).nextIndex;
          continue;
        }
        if (content[idx] === '}') {
          closeBrace = idx;
          break;
        }
        idx += 1;
      }
      if (closeBrace === -1) throw new SyntaxError(`Malformed tabular columns header in "${content}"`);
      columns = splitToonValues(content.slice(pos + 1, closeBrace)).map((col) => {
        const trimmed = col.trim();
        return trimmed.startsWith('"') ? parseQuotedString(trimmed, 0).value : trimmed;
      });
      pos = closeBrace + 1;
    }
    if (content[pos] !== ':') return null;
    return { kind: 'array', key, length, columns, rest: content.slice(pos + 1) };
  }
  if (content[pos] === ':') return { kind: 'objectOrScalar', key, rest: content.slice(pos + 1) };
  return null;
}

function tokenizeToonLines(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (normalized === '') return [];
  const rawLines = normalized.split('\n');
  const lines = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    const raw = rawLines[i];
    if (raw.trim() === '') continue;
    let spaces = 0;
    while (spaces < raw.length && raw[spaces] === ' ') spaces += 1;
    if (spaces % 2 !== 0) {
      throw new SyntaxError(`Line ${i + 1}: indentation must be a multiple of 2 spaces (got ${spaces})`);
    }
    if (raw[spaces] === '\t') throw new SyntaxError(`Line ${i + 1}: tabs are not allowed for indentation in TOON`);
    lines.push({ lineNo: i + 1, depth: spaces / 2, content: raw.slice(spaces) });
  }
  return lines;
}

function parseToonArray(header, lines, state, childDepth) {
  const { length, columns, rest } = header;
  const trimmedRest = rest.trim();
  if (columns !== null) {
    if (trimmedRest !== '') throw new SyntaxError(`Tabular array header must end with ':', found "${rest}"`);
    const result = [];
    for (let i = 0; i < length; i += 1) {
      if (state.index >= lines.length) throw new SyntaxError(`Expected ${length} tabular rows, got ${i}`);
      const rowLine = lines[state.index];
      if (rowLine.depth !== childDepth) {
        throw new SyntaxError(
          `Line ${rowLine.lineNo}: expected tabular row at depth ${childDepth}, got ${rowLine.depth}`,
        );
      }
      state.index += 1;
      const fields = splitToonValues(rowLine.content);
      if (fields.length !== columns.length) {
        throw new SyntaxError(`Line ${rowLine.lineNo}: expected ${columns.length} columns, got ${fields.length}`);
      }
      const obj = {};
      for (let c = 0; c < columns.length; c += 1) obj[columns[c]] = decodeToonPrimitive(fields[c]);
      result.push(obj);
    }
    return result;
  }
  if (length === 0) {
    if (trimmedRest !== '') throw new SyntaxError(`Empty array [0]: must have no inline values, found "${rest}"`);
    return [];
  }
  if (trimmedRest !== '') {
    const rawValues = splitToonValues(rest.startsWith(' ') ? rest.slice(1) : rest);
    if (rawValues.length !== length) {
      throw new SyntaxError(`Inline array declared length ${length} but has ${rawValues.length} items`);
    }
    return rawValues.map(decodeToonPrimitive);
  }
  const result = [];
  for (let i = 0; i < length; i += 1) {
    if (state.index >= lines.length) throw new SyntaxError(`Expected ${length} list items, got ${i}`);
    const itemLine = lines[state.index];
    if (itemLine.depth !== childDepth) {
      throw new SyntaxError(
        `Line ${itemLine.lineNo}: expected list item at depth ${childDepth}, got ${itemLine.depth}`,
      );
    }
    result.push(parseToonListItem(lines, state, childDepth));
  }
  return result;
}

function parseToonListItem(lines, state, depth) {
  const line = lines[state.index++];
  if (line.content === '-') return {};
  if (!line.content.startsWith('- ')) {
    throw new SyntaxError(`Line ${line.lineNo}: expected list item '- ' prefix, got "${line.content}"`);
  }
  const body = line.content.slice(2);
  const header = parseToonHeader(body);
  if (!header) return decodeToonPrimitive(body);
  if (header.kind === 'array' && header.key === null) return parseToonArray(header, lines, state, depth + 1);
  const obj = {};
  if (header.kind === 'array') {
    obj[header.key] = parseToonArray(header, lines, state, depth + 2);
  } else if (header.rest.trim() !== '') {
    obj[header.key] = decodeToonPrimitive(header.rest.startsWith(' ') ? header.rest.slice(1) : header.rest);
  } else {
    obj[header.key] = parseToonObject(lines, state, depth + 2);
  }
  while (state.index < lines.length && lines[state.index].depth === depth + 1) {
    parseToonEntryInto(lines, state, depth + 1, obj);
  }
  return obj;
}

function parseToonEntryInto(lines, state, depth, targetObj) {
  const line = lines[state.index++];
  const header = parseToonHeader(line.content);
  if (!header || header.key === null) {
    throw new SyntaxError(`Line ${line.lineNo}: expected "key: ..." entry, got "${line.content}"`);
  }
  if (header.kind === 'array') {
    targetObj[header.key] = parseToonArray(header, lines, state, depth + 1);
  } else if (header.rest.trim() !== '') {
    targetObj[header.key] = decodeToonPrimitive(header.rest.startsWith(' ') ? header.rest.slice(1) : header.rest);
  } else {
    targetObj[header.key] = parseToonObject(lines, state, depth + 1);
  }
}

function parseToonObject(lines, state, depth) {
  const obj = {};
  while (state.index < lines.length) {
    const next = lines[state.index];
    if (next.depth < depth) break;
    if (next.depth > depth) {
      throw new SyntaxError(`Line ${next.lineNo}: unexpected indentation depth ${next.depth} (expected ${depth})`);
    }
    parseToonEntryInto(lines, state, depth, obj);
  }
  return obj;
}

export function decodeToon(text) {
  const lines = tokenizeToonLines(text);
  if (lines.length === 0) return {};
  if (lines[0].depth !== 0) throw new SyntaxError(`Line ${lines[0].lineNo}: root line must have 0 indentation`);
  const firstHeader = parseToonHeader(lines[0].content);
  if (lines.length === 1 && !firstHeader) return decodeToonPrimitive(lines[0].content);
  const state = { index: 0 };
  if (firstHeader && firstHeader.kind === 'array' && firstHeader.key === null) {
    state.index = 1;
    const arr = parseToonArray(firstHeader, lines, state, 1);
    if (state.index < lines.length)
      throw new SyntaxError(`Line ${lines[state.index].lineNo}: unexpected trailing content`);
    return arr;
  }
  const result = parseToonObject(lines, state, 0);
  if (state.index < lines.length)
    throw new SyntaxError(`Line ${lines[state.index].lineNo}: unexpected trailing content`);
  return result;
}

function loadLexicon(lexPath) {
  const raw = readFileSync(lexPath, 'utf8');
  const ext = extname(lexPath).toLowerCase();
  if (ext === '.toon') return decodeToon(raw);
  if (ext === '.json') return JSON.parse(raw);
  const trimmed = raw.trimStart();
  return trimmed.startsWith('{') || trimmed.startsWith('[') ? JSON.parse(raw) : decodeToon(raw);
}

function readInput(target) {
  if (target === '-') return readFileSync(0, 'utf8');
  return readFileSync(target, 'utf8');
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripFencesAndExtractBlocks(text) {
  const lines = text.split('\n');
  const strippedLines = [];
  const blocks = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let fenceLang = '';
  let currentBody = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].replace(/\r$/, '');
    if (!inFence) {
      const open = raw.match(/^[ ]{0,3}(`{3,}|~{3,})(.*)$/);
      if (open) {
        const marker = open[1];
        const info = open[2].trim();
        // CommonMark: backtick info strings cannot contain backticks.
        if (marker[0] === '`' && info.includes('`')) {
          strippedLines.push(raw);
          continue;
        }
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
        fenceLang = info;
        currentBody = [];
        strippedLines.push('');
        continue;
      }
      strippedLines.push(raw);
    } else {
      const closeRe = new RegExp(`^[ ]{0,3}${fenceChar}{${fenceLen},}[ \\t]*$`);
      if (closeRe.test(raw)) {
        blocks.push({ lang: fenceLang, body: currentBody.join('\n') });
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
        fenceLang = '';
        currentBody = [];
      } else {
        currentBody.push(raw);
      }
      strippedLines.push('');
    }
  }
  if (inFence) {
    blocks.push({ lang: fenceLang, body: currentBody.join('\n') });
  }
  return { blocks, strippedText: strippedLines.join('\n') };
}

function normalizeCodeSpanContent(inner) {
  const collapsed = inner.replace(/\r?\n/g, ' ');
  if (collapsed.length >= 2 && collapsed.startsWith(' ') && collapsed.endsWith(' ') && /[^ ]/.test(collapsed)) {
    return collapsed.slice(1, -1);
  }
  return collapsed;
}

// Masks inline backticked spans (including multi-backtick spans) with spaces while preserving newlines
// so line/column positions remain exact and code tokens are not double-scanned as prose.
function extractAndMaskInlineCode(strippedText) {
  const spans = [];
  let masked = '';
  let i = 0;
  const n = strippedText.length;

  while (i < n) {
    if (strippedText[i] !== '`') {
      masked += strippedText[i];
      i++;
      continue;
    }
    let openLen = 0;
    while (i + openLen < n && strippedText[i + openLen] === '`') openLen++;

    let j = i + openLen;
    let closeStart = -1;
    while (j < n) {
      if (strippedText[j] === '`') {
        let runLen = 0;
        while (j + runLen < n && strippedText[j + runLen] === '`') runLen++;
        if (runLen === openLen) {
          closeStart = j;
          break;
        }
        j += runLen;
      } else {
        j++;
      }
    }

    if (closeStart === -1) {
      masked += strippedText.slice(i, i + openLen);
      i += openLen;
      continue;
    }

    const inner = strippedText.slice(i + openLen, closeStart);
    spans.push(normalizeCodeSpanContent(inner));
    const full = strippedText.slice(i, closeStart + openLen);
    masked += full.replace(/[^\n]/g, ' ');
    i = closeStart + openLen;
  }

  return { inlineSpans: spans, maskedText: masked };
}

function lineColAt(lines, lineOffsets, index) {
  let lo = 0;
  let hi = lineOffsets.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineOffsets[mid] <= index) lo = mid + 1;
    else hi = mid - 1;
  }
  const lineIdx = Math.max(0, lo - 1);
  return {
    line: lineIdx + 1,
    column: index - lineOffsets[lineIdx] + 1,
    snippet: lines[lineIdx].trim().slice(0, 120),
  };
}

function buildLineIndex(text) {
  const lines = text.split('\n');
  const offsets = [];
  let pos = 0;
  for (const line of lines) {
    offsets.push(pos);
    pos += line.length + 1;
  }
  return { lines, offsets };
}

function normalizeUrlForDiff(rawUrl) {
  let cleaned = rawUrl.replace(/[.,;:!?]+$/, '');
  while (cleaned.endsWith(')') && (cleaned.match(/\(/g)?.length ?? 0) < (cleaned.match(/\)/g)?.length ?? 0)) {
    cleaned = cleaned.slice(0, -1);
  }
  try {
    const parsed = new URL(cleaned);
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) parsed.searchParams.delete(key);
    }
    return parsed.toString();
  } catch {
    return cleaned;
  }
}

function extractProtectedTokens(text) {
  const { blocks, strippedText } = stripFencesAndExtractBlocks(text);
  const { inlineSpans, maskedText } = extractAndMaskInlineCode(strippedText);

  const tokens = {
    fenced_blocks: blocks.map((b) => `${b.lang}\n${b.body}`),
    inline_code: inlineSpans,
    urls: [],
    timestamps: [],
    dates: [],
    citations: [],
    versions: [],
    numbers: [],
    signoffs: [],
  };

  // Priority masking prevents nested double-matching: URL > timestamp > date > citation > version > number.
  let work = maskedText;
  const consume = (regex, onMatch) => {
    work = work.replace(regex, (match, ...rest) => {
      onMatch(match, ...rest);
      return ' '.repeat(match.length);
    });
  };

  consume(/https?:\/\/[^\s<>\]"']+/gi, (match) => {
    tokens.urls.push(normalizeUrlForDiff(match));
  });

  consume(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:UTC|GMT|EST|EDT|CST|CDT|MST|MDT|PST|PDT|Z|[+-]\d{2}:?\d{2})\b/g, (match) => {
    tokens.timestamps.push(match.replace(/\s+/g, ' ').trim());
  });

  consume(/\b\d{4}-\d{2}-\d{2}\b/g, (match) => {
    tokens.dates.push(match);
  });

  consume(/\[(\d+)\]/g, (match) => {
    tokens.citations.push(match);
  });

  consume(/\bv?\d+\.\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?\b(?!%)/g, (match) => {
    tokens.versions.push(match);
  });

  // Mask structural/navigation ordinals (heading numbers, TOC link prefixes, ordered list markers, "Section N")
  // so structural reorganization does not trigger false-positive missing-number failures.
  work = work
    .replace(/^(#{1,6}[ \t]+)\d+(?:\.\d+)*\.?[ \t]+/gm, '$1')
    .replace(/\[(\d+)\.\s+([^\]]+)\]\(#[^)]+\)/g, '[$2](#)')
    .replace(/^([ \t]*)\d+\.[ \t]+/gm, '$1')
    .replace(/(\|\s*)\d+\.[ \t]+/g, '$1')
    .replace(/\bSection[ \t]+\d+\b/g, 'Section');

  consume(/\b\d+(?:,\d{3})*(?:\.\d+)?%?/g, (match) => {
    tokens.numbers.push(match);
  });

  if (/(?:^|\n)[ \t]*\[Name\][ \t]*(?:\n|$)/.test(maskedText)) {
    tokens.signoffs.push('[Name]');
  }

  return tokens;
}

function multisetDiff(sourceItems, targetItems) {
  const counts = new Map();
  for (const item of targetItems) counts.set(item, (counts.get(item) ?? 0) + 1);
  const missing = [];
  for (const item of sourceItems) {
    const remaining = counts.get(item) ?? 0;
    if (remaining > 0) counts.set(item, remaining - 1);
    else missing.push(item);
  }
  return missing;
}

function findLexiconHits(maskedText, lexicon, lineIndex) {
  const hits = [];
  const scanTerms = (category, items, { wordBoundary = true, exempt = [] } = {}) => {
    for (const rawItem of items ?? []) {
      const term = typeof rawItem === 'string' ? rawItem : rawItem?.term;
      if (typeof term !== 'string' || !term.trim()) continue;
      if (exempt.includes(term)) continue;
      const escaped = escapeRegExp(term);
      const pattern = wordBoundary ? (/^\w/.test(term) && /\w$/.test(term) ? `\\b${escaped}\\b` : escaped) : escaped;
      const re = new RegExp(pattern, 'gi');
      for (const match of maskedText.matchAll(re)) {
        const loc = lineColAt(lineIndex.lines, lineIndex.offsets, match.index ?? 0);
        hits.push({ category, term, matched: match[0], line: loc.line, column: loc.column });
      }
    }
  };

  scanTerms('high_density_ai_vocabulary', lexicon.high_density_ai_vocabulary);
  scanTerms('assistant_service_language', lexicon.assistant_service_language);
  scanTerms('knowledge_cutoff_disclaimers', lexicon.knowledge_cutoff_disclaimers);
  scanTerms('source_laundering_phrases', lexicon.source_laundering_phrases);
  scanTerms('internal_reference_leaks', lexicon.internal_reference_leaks, { wordBoundary: false });
  scanTerms('placeholder_patterns', lexicon.placeholder_patterns, { wordBoundary: false, exempt: ['[Name]'] });
  scanTerms('inflated_formality', lexicon.inflated_formality);

  for (const entry of lexicon.colloquial_jargon?.map ?? []) {
    if (typeof entry?.slang !== 'string' || !entry.slang.trim()) continue;
    const re = new RegExp(`\\b${escapeRegExp(entry.slang)}\\b`, 'gi');
    for (const match of maskedText.matchAll(re)) {
      const loc = lineColAt(lineIndex.lines, lineIndex.offsets, match.index ?? 0);
      hits.push({
        category: 'colloquial_jargon',
        term: entry.slang,
        suggestion: entry.term,
        matched: match[0],
        line: loc.line,
        column: loc.column,
      });
    }
  }

  return hits;
}

function findMarkdownIssues(rawText, strippedText, maskedText) {
  const issues = [];
  const rawLines = rawText.split('\n');
  const strippedLines = strippedText.split('\n');
  const maskedLines = maskedText.split('\n');

  for (let i = 0; i < rawLines.length; i++) {
    if (rawLines[i].endsWith('\r')) {
      issues.push({ code: 'crlf', line: i + 1, message: 'CRLF line ending detected' });
    }
    if (/[ \t]+$/.test(rawLines[i].replace(/\r$/, ''))) {
      issues.push({ code: 'trailing_whitespace', line: i + 1, message: 'Trailing whitespace on line' });
    }
  }

  let prevHeadingLevel = 0;
  let lastNonEmptyType = '';
  let lastNonEmptyLine = 0;
  let inlineHeaderRun = 0;
  let inlineHeaderStart = 0;
  let activityPrefixCount = 0;
  const activityLines = [];

  const flushInlineCluster = () => {
    if (inlineHeaderRun >= 3) {
      issues.push({
        code: 'S3_inline_header_bullets',
        line: inlineHeaderStart,
        message: `Cluster of ${inlineHeaderRun} consecutive "- **Label**:" bullets`,
      });
    }
    inlineHeaderRun = 0;
    inlineHeaderStart = 0;
  };

  for (let i = 0; i < strippedLines.length; i++) {
    const line = strippedLines[i];
    const maskedLine = maskedLines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      flushInlineCluster();
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+\S/);
    if (heading) {
      flushInlineCluster();
      const level = heading[1].length;
      if (prevHeadingLevel > 0 && level > prevHeadingLevel + 1) {
        issues.push({
          code: 'S6_skipped_heading_level',
          line: i + 1,
          message: `Heading level jumps from h${prevHeadingLevel} to h${level}`,
        });
      }
      if (lastNonEmptyType === 'hr' && lastNonEmptyLine === i) {
        issues.push({
          code: 'S7_hr_before_heading',
          line: i + 1,
          message: 'Horizontal rule immediately precedes heading',
        });
      }
      prevHeadingLevel = level;
      lastNonEmptyType = 'heading';
      lastNonEmptyLine = i + 1;
      continue;
    }

    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushInlineCluster();
      lastNonEmptyType = 'hr';
      lastNonEmptyLine = i + 1;
      continue;
    }

    if (/^[-*+]\s+\*\*[^*\n]+\*\*:/.test(trimmed)) {
      if (inlineHeaderRun === 0) inlineHeaderStart = i + 1;
      inlineHeaderRun++;
    } else {
      flushInlineCluster();
    }

    const boldPeriod = trimmed.match(/^\*\*([^*\n]+)\.\*\*$/);
    if (boldPeriod) {
      const inner = boldPeriod[1].trim();
      const wordCount = inner.split(/\s+/).filter(Boolean).length;
      if (wordCount <= 8 && !NOTICE_LEAD_RE.test(inner)) {
        issues.push({
          code: 'bold_heading_trailing_period',
          line: i + 1,
          message: 'Short bold label heading ends with a period inside **...**',
        });
      }
    }

    if (/=\s*[^=\n]+=\s*[^=\n]+/.test(maskedLine) && !trimmed.startsWith('|')) {
      issues.push({
        code: 'chained_equals_row',
        line: i + 1,
        message: 'Chained "=" equation row detected',
      });
    }

    if (/^(?:[-*+]\s+)?Activity\s+\d+\b/i.test(trimmed)) {
      activityPrefixCount++;
      activityLines.push(i + 1);
    }

    if (/\bin that order\b[.!?]?$/i.test(maskedLine.trim())) {
      issues.push({
        code: 'trailing_in_that_order',
        line: i + 1,
        message: 'Trailing "in that order" phrasing detected',
      });
    }

    lastNonEmptyType = 'other';
    lastNonEmptyLine = i + 1;
  }

  flushInlineCluster();
  if (activityPrefixCount >= 2) {
    issues.push({
      code: 'repeated_activity_prefix',
      line: activityLines[0],
      message: `Repeated "Activity <N>" prefix across ${activityPrefixCount} rows`,
    });
  }

  return issues;
}

export function scanProse(rawText, lexicon, options = {}) {
  const { allowEmDash = false, strict = false } = options;
  const { strippedText } = stripFencesAndExtractBlocks(rawText);
  const { maskedText } = extractAndMaskInlineCode(strippedText);
  const lineIndex = buildLineIndex(maskedText);

  const emDashes = [];
  for (const match of maskedText.matchAll(/—/g)) {
    emDashes.push(lineColAt(lineIndex.lines, lineIndex.offsets, match.index ?? 0));
  }

  const ste100Leaks = [];
  for (const match of maskedText.matchAll(STE100_RE)) {
    const loc = lineColAt(lineIndex.lines, lineIndex.offsets, match.index ?? 0);
    ste100Leaks.push({ matched: match[0], line: loc.line, column: loc.column });
  }

  const lexiconHits = findLexiconHits(maskedText, lexicon, lineIndex);

  const decorativeGlyphs = [];
  for (const match of maskedText.matchAll(DECORATIVE_GLYPH_RE)) {
    const loc = lineColAt(lineIndex.lines, lineIndex.offsets, match.index ?? 0);
    decorativeGlyphs.push({ glyph: match[0], line: loc.line, column: loc.column });
  }

  const markdownIssues = findMarkdownIssues(rawText, strippedText, maskedText);
  const internalLeakCount = lexiconHits.filter((h) => h.category === 'internal_reference_leaks').length;

  const blockingReasons = [];
  if (ste100Leaks.length > 0) blockingReasons.push('ste100_leaks');
  if (internalLeakCount > 0) blockingReasons.push('internal_reference_leaks');
  if (decorativeGlyphs.length > 0) blockingReasons.push('decorative_glyphs');
  if (!allowEmDash && emDashes.length > 0) blockingReasons.push('em_dashes');
  if (strict && (lexiconHits.length > 0 || markdownIssues.length > 0)) {
    if (lexiconHits.length > 0) blockingReasons.push('lexicon_hits');
    if (markdownIssues.length > 0) blockingReasons.push('markdown_issues');
  }

  return {
    ok: blockingReasons.length === 0,
    summary: {
      em_dash_count: emDashes.length,
      isolated_human_em_dash: emDashes.length === 1,
      ste100_leak_count: ste100Leaks.length,
      lexicon_hit_count: lexiconHits.length,
      internal_leak_count: internalLeakCount,
      decorative_glyph_count: decorativeGlyphs.length,
      markdown_issue_count: markdownIssues.length,
      blocking_reasons: blockingReasons,
    },
    em_dashes: emDashes,
    ste100_leaks: ste100Leaks,
    lexicon_hits: lexiconHits,
    decorative_glyphs: decorativeGlyphs,
    markdown_issues: markdownIssues,
  };
}

export function diffProse(sourceText, rewriteText, lexicon, options = {}) {
  const { allowEmDash = false, strict = false } = options;
  const sourceTokens = extractProtectedTokens(sourceText);
  const rewriteTokens = extractProtectedTokens(rewriteText);

  const diffMissing = {
    fenced_blocks: multisetDiff(sourceTokens.fenced_blocks, rewriteTokens.fenced_blocks),
    inline_code: multisetDiff(sourceTokens.inline_code, rewriteTokens.inline_code),
    urls: multisetDiff(sourceTokens.urls, rewriteTokens.urls),
    timestamps: multisetDiff(sourceTokens.timestamps, rewriteTokens.timestamps),
    dates: multisetDiff(sourceTokens.dates, rewriteTokens.dates),
    citations: multisetDiff(sourceTokens.citations, rewriteTokens.citations),
    versions: multisetDiff(sourceTokens.versions, rewriteTokens.versions),
    numbers: multisetDiff(sourceTokens.numbers, rewriteTokens.numbers),
    signoffs: multisetDiff(sourceTokens.signoffs, rewriteTokens.signoffs),
  };

  const scanResult = scanProse(rewriteText, lexicon, { allowEmDash, strict });

  // Differential STE100 leak check: allow source-originated STE100 terms, flag newly introduced leaks.
  const { strippedText: sourceStripped } = stripFencesAndExtractBlocks(sourceText);
  const { maskedText: sourceMasked } = extractAndMaskInlineCode(sourceStripped);
  const sourceSteLabels = [...sourceMasked.matchAll(STE100_RE)].map((m) => m[0].toLowerCase());
  const rewriteSteCounts = new Map();
  for (const label of sourceSteLabels) rewriteSteCounts.set(label, (rewriteSteCounts.get(label) ?? 0) + 1);
  const newSteLeaks = [];
  for (const leak of scanResult.ste100_leaks) {
    const key = leak.matched.toLowerCase();
    const rem = rewriteSteCounts.get(key) ?? 0;
    if (rem > 0) rewriteSteCounts.set(key, rem - 1);
    else newSteLeaks.push(leak);
  }

  const missingTotal = Object.values(diffMissing).reduce((sum, list) => sum + list.length, 0);
  const blockingReasons = scanResult.summary.blocking_reasons.filter((r) => r !== 'ste100_leaks');
  if (newSteLeaks.length > 0) blockingReasons.push('ste100_leaks');
  if (missingTotal > 0) blockingReasons.push('diff_missing');

  return {
    ok: blockingReasons.length === 0,
    summary: {
      ...scanResult.summary,
      ste100_leak_count: newSteLeaks.length,
      diff_missing_count: missingTotal,
      blocking_reasons: blockingReasons,
    },
    em_dashes: scanResult.em_dashes,
    ste100_leaks: newSteLeaks,
    lexicon_hits: scanResult.lexicon_hits,
    decorative_glyphs: scanResult.decorative_glyphs,
    markdown_issues: scanResult.markdown_issues,
    diff_missing: diffMissing,
  };
}

function formatTextReport(result) {
  const lines = [];
  for (const item of result.em_dashes) {
    lines.push(`em_dash\tL${item.line}:${item.column}\t${item.snippet}`);
  }
  if (result.summary.isolated_human_em_dash) {
    lines.push('hint\tisolated_human_em_dash\t1 em dash found; judge stop-unchanged if passage is clean');
  }
  for (const item of result.ste100_leaks) {
    lines.push(`ste100_leak\tL${item.line}:${item.column}\t${item.matched}`);
  }
  for (const item of result.decorative_glyphs) {
    lines.push(`decorative_glyph\tL${item.line}:${item.column}\t${item.glyph}`);
  }
  for (const item of result.lexicon_hits) {
    const extra = item.suggestion ? ` -> ${item.suggestion}` : '';
    lines.push(`lexicon\t${item.category}\tL${item.line}:${item.column}\t${item.term}${extra}`);
  }
  for (const item of result.markdown_issues) {
    lines.push(`markdown\t${item.code}\tL${item.line}\t${item.message}`);
  }
  if (result.diff_missing) {
    for (const [kind, missing] of Object.entries(result.diff_missing)) {
      for (const token of missing) {
        lines.push(`diff_missing\t${kind}\t${token}`);
      }
    }
  }
  const s = result.summary;
  lines.push(
    `${result.ok ? 'ok' : 'fail'}\tem_dashes=${s.em_dash_count} ste100=${s.ste100_leak_count} lexicon=${s.lexicon_hit_count} glyphs=${s.decorative_glyph_count} markdown=${s.markdown_issue_count}${
      s.diff_missing_count !== undefined ? ` diff_missing=${s.diff_missing_count}` : ''
    }`,
  );
  return `${lines.join('\n')}\n`;
}

function main() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        lexicon: { type: 'string' },
        'allow-em-dash': { type: 'boolean', default: false },
        strict: { type: 'boolean', default: false },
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

  const [command, first, second] = positionals;
  if (!['text', 'json'].includes(values.format)) {
    process.stderr.write(`Invalid --format "${values.format}"; expected "text" or "json".\n`);
    return 2;
  }
  if (command === 'scan' && (!first || second !== undefined)) {
    process.stderr.write(`${HELP}\n`);
    return 2;
  }
  if (command === 'diff' && (!first || !second || positionals.length !== 3 || (first === '-' && second === '-'))) {
    process.stderr.write(`${HELP}\n`);
    return 2;
  }
  if (!['scan', 'diff'].includes(command)) {
    process.stderr.write(`${HELP}\n`);
    return 2;
  }

  let lexicon;
  try {
    const lexPath = values.lexicon ?? DEFAULT_LEXICON_PATH;
    lexicon = loadLexicon(lexPath);
  } catch (error) {
    process.stderr.write(`Cannot load lexicon: ${error.message}\n`);
    return 2;
  }

  let result;
  try {
    const options = { allowEmDash: values['allow-em-dash'], strict: values.strict };
    if (command === 'scan') {
      result = scanProse(readInput(first), lexicon, options);
    } else {
      const sourceText = readInput(first);
      const rewriteText = readInput(second);
      result = diffProse(sourceText, rewriteText, lexicon, options);
    }
  } catch (error) {
    process.stderr.write(`Cannot read input: ${error.message}\n`);
    return 2;
  }

  if (values.format === 'json') {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    process.stdout.write(formatTextReport(result));
  }
  return result.ok ? 0 : 1;
}

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  process.exitCode = main();
}
