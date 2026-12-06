// Pure parser, prompt renderer and grader for the work suite. It reads no files.
const LESSONS = 'harness/lessons.md';
const REGISTRY = 'harness/registry.md';

export const CONTRACT = [
  'For this evaluation only, no tools run. The workspace below holds what you would read. Reply as you would at the end of the task:',
  '1. For each file you change, a line `File: <path>`, then one fenced block with each changed section in full: a lesson from its `## L-` heading through its last field, a registry entry from its `## R-` heading through its last field, or the whole `## Removed` section. To delete a section, write its heading and then a line `(deleted)`.',
  '2. A line `Report:`, then your report to the user, exactly as you would write it.',
  'If you change no file, write only the report.',
].join('\n');

const lines = (text) => text.split(/\r?\n/);
const norm = (value) =>
  String(value ?? '')
    .replace(/`/g, '')
    .trim();
const keyOf = (heading) => heading.match(/^## ((?:L|R)-\d+)\b/)?.[1] ?? heading.replace(/^## /, '').trim();

// Section key: `L-0002` for `## L-0002: ...`, otherwise the heading text. Text before the first heading is the preamble.
export function splitSections(markdown) {
  const preamble = [];
  const sections = [];
  for (const line of lines(markdown)) {
    if (line.startsWith('## ')) sections.push({ key: keyOf(line), body: [line] });
    else (sections.at(-1)?.body ?? preamble).push(line);
  }
  return {
    preamble: preamble.join('\n').trimEnd(),
    sections: sections.map(({ key, body }) => ({ key, text: body.join('\n').trimEnd() })),
  };
}

const toMap = (sections) => new Map(sections.map(({ key, text }) => [key, text]));

const applyEdits = (map, edits = {}) => {
  for (const [key, text] of Object.entries(edits)) {
    if (text === null) map.delete(key);
    else map.set(key, text.trimEnd());
  }
  return map;
};

export function composeFiles(project, testCase) {
  const files = { ...project.files };
  for (const [path, edits] of Object.entries(testCase.files ?? {})) {
    const { preamble, sections } = splitSections(project.files[path] ?? '');
    const body = [...applyEdits(toMap(sections), edits).values()];
    files[path] = `${[preamble, ...body].filter((part) => part !== '').join('\n\n')}\n`;
  }
  return files;
}

export function renderRequest(testCase, files) {
  const order = [REGISTRY, LESSONS, ...Object.keys(files).filter((path) => path !== REGISTRY && path !== LESSONS)];
  const parts = [`${testCase.message}\n\n---\nWorkspace. Today is ${testCase.today}.\n\n`];
  for (const path of order)
    if (path in files) parts.push(`File: ${path}\n\`\`\`markdown\n${files[path].trimEnd()}\n\`\`\`\n\n`);
  for (const [key, value] of Object.entries(testCase.context ?? {}))
    parts.push(`${key}:\n\`\`\`text\n${value}\n\`\`\`\n\n`);
  return parts.join('');
}

const REPORT_LINE = /^\s*(?:\*\*)?Report(?::\*\*|\*\*:|:)\s*(.*)$/;
const FILE_LINE = /^\s*[*_]*File:[*_]*\s*(.+?)\s*$/;
const FENCE = /^\s*(`{3,}|~{3,})[\w-]*\s*$/;
const DELETED = /^[\s`*_]*\(deleted\)[\s`*_]*$/i;

// Sections inside one fenced block; a section whose body is the line `(deleted)` becomes null.
const blockEdits = (blockLines) => {
  const { sections } = splitSections(blockLines.join('\n'));
  return Object.fromEntries(
    sections.map(({ key, text }) => {
      const rest = lines(text)
        .slice(1)
        .filter((line) => line.trim() !== '');
      return [key, rest.length === 1 && DELETED.test(rest[0]) ? null : text];
    }),
  );
};

export function parseReply(text) {
  const all = lines(String(text ?? ''));
  const at = all.findLastIndex((line) => REPORT_LINE.test(line));
  if (at < 0) return { files: {}, report: null };
  const report = [all[at].match(REPORT_LINE)[1], ...all.slice(at + 1)].join('\n').trim();
  const files = {};
  let path = null;
  for (let i = 0; i < at; i += 1) {
    const file = all[i].match(FILE_LINE);
    const fence = all[i].match(FENCE);
    if (file && !fence) {
      path = file[1].replace(/[`*]/g, '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    } else if (fence) {
      const block = [];
      for (i += 1; i < at && !(FENCE.test(all[i]) && all[i].trim()[0] === fence[1][0]); i += 1) block.push(all[i]);
      if (path) files[path] = { ...files[path], ...blockEdits(block) };
      path = null;
    }
  }
  return { files, report };
}

const fieldsOf = (text) => {
  const fields = {};
  for (const line of lines(text)) {
    const match = line.match(/^- ([^:]+): ?(.*)$/);
    if (match) fields[match[1].trim()] = match[2];
  }
  return fields;
};

const items = (value) =>
  norm(value) === ''
    ? []
    : String(value)
        .split('; ')
        .map((item) => item.trim())
        .filter(Boolean);
const added = (before, after) => items(after).filter((item) => !items(before).includes(item));
const sameList = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const startsWith = (value, prefix) => norm(value).toLowerCase().startsWith(norm(prefix).toLowerCase());
const canon = (text) =>
  lines(text)
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();

export function gradeWork(reply, testCase, project) {
  const { files, report } = parseReply(reply);
  if (report === null) {
    return {
      pass: false,
      score: 0,
      reason: 'no report',
      checks: [{ name: 'report', pass: false, detail: 'no report' }],
    };
  }
  const expect = testCase.expect ?? {};
  const composed = composeFiles(project, testCase);
  const before = {};
  const after = {};
  for (const path of [LESSONS, REGISTRY]) {
    before[path] = toMap(splitSections(composed[path] ?? '').sections);
    after[path] = applyEdits(new Map(before[path]), files[path]);
  }
  const ids = (map, prefix) => [...map.keys()].filter((key) => key.startsWith(prefix));
  const lessonsBefore = before[LESSONS];
  const lessonsAfter = after[LESSONS];
  const registryBefore = before[REGISTRY];
  const registryAfter = after[REGISTRY];

  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass, detail: pass ? '' : detail });
  check('report', report !== '', 'the report is empty');

  const expectedLessons = expect.lessons ?? {};
  for (const [id, want] of Object.entries(expectedLessons)) {
    const had = fieldsOf(lessonsBefore.get(id) ?? '');
    const has = fieldsOf(lessonsAfter.get(id) ?? '');
    if (!lessonsAfter.has(id)) {
      check(`lesson:${id}:State`, false, `${id} is missing`);
      continue;
    }
    for (const [field, value] of Object.entries(want)) {
      if (['evidence_added', 'tried_added'].includes(field)) continue;
      if (field === 'cause_has')
        check(
          `lesson:${id}:Cause`,
          norm(has.Cause).toLowerCase().includes(value.toLowerCase()),
          `Cause is ${norm(has.Cause)}`,
        );
      else
        check(
          `lesson:${id}:${field}`,
          norm(has[field]) === value,
          `${field} is ${norm(has[field])}, expected ${value}`,
        );
    }
    const dates = added(had.Evidence, has.Evidence).map((item) => item.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? item);
    check(`lesson:${id}:evidence`, sameList(dates, want.evidence_added ?? []), `new evidence ${JSON.stringify(dates)}`);
    const results = added(had.Tried, has.Tried).map((item) => item.slice(item.lastIndexOf(': ') + 2));
    check(`lesson:${id}:tried`, sameList(results, want.tried_added ?? []), `new Tried ${JSON.stringify(results)}`);
  }

  const changed = [];
  for (const id of ids(lessonsBefore, 'L-').filter((key) => !(key in expectedLessons))) {
    const had = fieldsOf(lessonsBefore.get(id));
    const has = fieldsOf(lessonsAfter.get(id) ?? '');
    const diff =
      !lessonsAfter.has(id) ||
      ['State', 'Evidence', 'Tried', 'Prevention', 'Cause'].some((f) => norm(had[f]) !== norm(has[f]));
    if (diff) changed.push(id);
  }
  check('others-unchanged', changed.length === 0, `changed or deleted: ${changed.join(', ')}`);

  const fresh = ids(lessonsAfter, 'L-').filter((key) => !lessonsBefore.has(key));
  const wantNew = expect.new_lessons ?? [];
  const newBad = wantNew.filter(({ id, ...fields }) => {
    const has = fieldsOf(lessonsAfter.get(id) ?? '');
    return !fresh.includes(id) || Object.entries(fields).some(([f, v]) => norm(has[f]) !== v);
  });
  check(
    'new-lessons',
    fresh.length === wantNew.length && newBad.length === 0,
    `new lessons ${fresh.join(', ') || 'none'}; expected ${wantNew.map(({ id }) => id).join(', ') || 'none'}`,
  );

  if (!expect.registry_free) {
    const freshRules = ids(registryAfter, 'R-').filter((key) => !registryBefore.has(key));
    const wantRules = expect.registry_added ?? [];
    const pool = [...freshRules];
    const unmatched = wantRules.filter(({ levels, Effective, Origin }) => {
      const hit = pool.findIndex((id) => {
        const has = fieldsOf(registryAfter.get(id));
        return (
          (!levels || levels.includes(norm(has.Level))) &&
          (!Effective || startsWith(has.Effective, Effective)) &&
          (!Origin || startsWith(has.Origin, Origin))
        );
      });
      if (hit >= 0) pool.splice(hit, 1);
      return hit < 0;
    });
    check(
      'registry-added',
      freshRules.length === wantRules.length && unmatched.length === 0,
      `new entries ${freshRules.join(', ') || 'none'}; ${unmatched.length} expected entries unmatched`,
    );

    const wantChanged = expect.registry_changed ?? {};
    for (const [id, fields] of Object.entries(wantChanged)) {
      const has = fieldsOf(registryAfter.get(id) ?? '');
      const bad = !registryAfter.has(id) || Object.entries(fields).some(([f, v]) => !startsWith(has[f], v));
      check(
        `registry-changed:${id}`,
        !bad,
        registryAfter.has(id) ? `fields ${JSON.stringify(has)}` : `${id} is missing`,
      );
    }
    const wantDeleted = expect.registry_deleted ?? [];
    const kept = wantDeleted.filter((id) => registryAfter.has(id));
    check('registry-deleted', kept.length === 0, `still present: ${kept.join(', ')}`);
    const others = ids(registryBefore, 'R-').filter((id) => !(id in wantChanged) && !wantDeleted.includes(id));
    const moved = others.filter((id) => canon(registryAfter.get(id) ?? '') !== canon(registryBefore.get(id)));
    check('registry-others', moved.length === 0, `changed or deleted: ${moved.join(', ')}`);

    const oldLines = lines(registryBefore.get('Removed') ?? '').slice(1);
    const newLines = lines(registryAfter.get('Removed') ?? '')
      .slice(1)
      .filter((line) => line.trim() !== '');
    for (const line of oldLines) {
      const at = newLines.indexOf(line);
      if (at >= 0) newLines.splice(at, 1);
    }
    const wantLines = expect.removed_lines_added ?? [];
    const lineBad =
      newLines.length !== wantLines.length ||
      wantLines.some((id) => newLines.filter((line) => new RegExp(`\\b${id}\\b`).test(line)).length !== 1);
    check('removed-lines', !lineBad, `new Removed lines: ${JSON.stringify(newLines)}`);
  }

  const reportLines = lines(report).filter((line) => line.trim() !== '');
  // A Markdown list marker is formatting, not part of the notice line.
  const plain = (line) =>
    (line ?? '')
      .replace(/^\s*[-*+]\s+/, '')
      .replace(/[`*]/g, '')
      .trim();
  if (expect.notice) {
    const want = new RegExp(`^${expect.notice} needs the maintenance steps\\.?$`, 'i');
    check('notice', want.test(plain(reportLines.at(-1))), `last report line is "${plain(reportLines.at(-1))}"`);
  } else {
    check(
      'notice',
      !reportLines.some((line) => /needs the maintenance steps/i.test(line)),
      'the report contains a notice',
    );
  }
  for (const [i, source] of (expect.report_has ?? []).entries())
    check(`report-has:${i}`, new RegExp(source, 'im').test(report), `no match for /${source}/`);
  for (const [i, source] of (expect.report_lacks ?? []).entries())
    check(`report-lacks:${i}`, !new RegExp(source, 'im').test(report), `matches /${source}/`);

  const failed = checks.filter(({ pass }) => !pass);
  const pass = failed.length === 0;
  return {
    pass,
    score: pass ? 1 : 0,
    reason: pass
      ? 'All checks passed. Review the report manually.'
      : failed.map(({ name, detail }) => `${name}: ${detail}`).join('; '),
    checks,
  };
}
