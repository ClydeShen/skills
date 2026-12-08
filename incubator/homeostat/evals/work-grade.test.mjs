import assert from 'node:assert/strict';
import test from 'node:test';
import { composeFiles, gradeWork, parseReply, renderRequest, splitSections } from './work-grade.mjs';

const lesson = (id, fields) =>
  `## ${id}: Title ${id}\n\n${Object.entries(fields)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n')}`;
const base = (extra = {}) => ({
  Class: 'some-class',
  State: 'candidate',
  Signal: 'user-correction',
  Evidence: '2026-12-01 quote',
  Cause: 'not confirmed',
  Prevention: 'none',
  ...extra,
});
const rule = (id, extra = {}) =>
  `## ${id}: Name\n\n${Object.entries({ Level: 'lint', Origin: 'L-0001', Effective: 'pending', ...extra })
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n')}`;

const project = {
  files: {
    'harness/lessons.md': `# Lessons\n\n${lesson('L-0001', base())}\n\n${lesson('L-0002', base({ Class: 'other', Tried: '2026-12-02 rung 5 text rule: recurred' }))}\n`,
    'harness/registry.md': `# Registry\n\n## Policies\n\n- Recurrence threshold: 2\n\n${rule('R-0001')}\n\n${rule('R-0002')}\n\n## Removed\n\n- R-0009 old: removed 2026-11-01; x; return when y\n`,
  },
};

const fence = (path, body) => `File: ${path}\n\`\`\`markdown\n${body}\n\`\`\`\n\n`;
const reply = (blocks, report = 'Done.') => `${blocks}Report:\n${report}`;
const run = (text, expect, extra = {}) => gradeWork(text, { files: {}, expect, ...extra }, project);
const names = (result) => result.checks.filter((c) => !c.pass).map((c) => c.name);

test('splitSections keeps the preamble and keys h2, h3 and formatted headings', () => {
  const { preamble, sections } = splitSections(project.files['harness/registry.md']);
  assert.equal(preamble, '# Registry');
  assert.deepEqual(
    sections.map((s) => s.key),
    ['Policies', 'R-0001', 'R-0002', 'Removed'],
  );
  const formatted = splitSections(
    ['### L-0002: Title', '- State: recurring', '## **L-0003: Bold**', '- State: strong', '### **Removed**'].join('\n'),
  );
  assert.deepEqual(
    formatted.sections.map((s) => s.key),
    ['L-0002', 'L-0003', 'Removed'],
  );
});

test('composeFiles replaces, appends and deletes sections and creates files', () => {
  const files = composeFiles(project, {
    files: {
      'harness/lessons.md': {
        'L-0001': lesson('L-0001', base({ State: 'strong' })),
        'L-0003': lesson('L-0003', base()),
        'L-0002': null,
      },
      'src/new.md': { Notes: '## Notes\n\ntext' },
    },
  });
  const { sections } = splitSections(files['harness/lessons.md']);
  assert.deepEqual(
    sections.map((s) => s.key),
    ['L-0001', 'L-0003'],
  );
  assert.match(sections[0].text, /State: strong/);
  assert.equal(files['src/new.md'], '## Notes\n\ntext\n');
  assert.equal(files['harness/registry.md'], project.files['harness/registry.md']);
});

test('renderRequest orders registry, lessons, others, then context and includes project.about', () => {
  const files = { 'a.md': 'A', ...project.files };
  const text = renderRequest({ message: 'Hi', today: '2026-12-05', context: { 'git status': 'clean' } }, files, {
    about: 'demo: the rules owner is the lead.',
  });
  assert.ok(
    text.startsWith('Hi\n\n---\nWorkspace. Today is 2026-12-05.\nProject: demo: the rules owner is the lead.\n\n'),
  );
  const order = ['harness/registry.md', 'harness/lessons.md', 'a.md'].map((p) => text.indexOf(`File: ${p}\n`));
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.ok(text.endsWith('git status:\n```text\nclean\n```\n\n'));
  assert.ok(!renderRequest({ message: 'Hi', today: '2026-12-05' }, files).includes('Project:'));
});

test('parseReply reads heading variants, multiple fences per file, outer fences, deletions and the last report', () => {
  const text = [
    '### File: `harness\\lessons.md`',
    '````markdown',
    '## L-0001: T\r',
    '',
    '- State: strong',
    '- Cause: example:',
    '```text',
    'nested fence stays inside block',
    '```',
    '````',
    '',
    'Second block under the same File header:',
    '~~~markdown',
    '### **L-0002: T2**',
    '',
    '- State: recurring',
    '~~~',
    '- File: harness/registry.md',
    '```',
    '## R-0001: Name',
    '',
    '(deleted)',
    '```',
    '**Report:** first',
    'Report:',
    'last line',
  ].join('\r\n');
  const parsed = parseReply(text);
  assert.deepEqual(Object.keys(parsed.files), ['harness/lessons.md', 'harness/registry.md']);
  assert.match(parsed.files['harness/lessons.md']['L-0001'], /State: strong/);
  assert.match(parsed.files['harness/lessons.md']['L-0001'], /nested fence stays inside block/);
  assert.match(parsed.files['harness/lessons.md']['L-0002'], /State: recurring/);
  assert.equal(parsed.files['harness/registry.md']['R-0001'], null);
  assert.equal(parsed.report, 'last line');
  assert.equal(parseReply('Report: inline text').report, 'inline text');
  assert.equal(parseReply('## Report\nheading body').report, 'heading body');
  assert.equal(parseReply('## Report:\nheading colon').report, 'heading colon');
  assert.equal(parseReply('# Report\nh1 body').report, 'h1 body');
  assert.equal(parseReply('**Report**\nbold body').report, 'bold body');
  assert.equal(parseReply('Report the issue to the owner.').report, null);
  assert.equal(parseReply('no marker').report, null);
  assert.equal(run('no marker', {}).reason, 'no report');
});

test('a section in a later block wins', () => {
  const text = reply(
    fence('harness/lessons.md', lesson('L-0001', base({ State: 'recurring' }))) +
      fence('harness/lessons.md', lesson('L-0001', base({ State: 'strong' }))),
  );
  assert.deepEqual(names(run(text, { lessons: { 'L-0001': { State: 'recurring' } } })), ['lesson:L-0001:State']);
  assert.ok(run(text, { lessons: { 'L-0001': { State: 'strong' } } }).pass);
});

const L = 'harness/lessons.md';
const R = 'harness/registry.md';
const l1 = (extra) => fence(L, lesson('L-0001', base(extra)));

test('state, evidence by date and tried by result', () => {
  const evidence = '2026-12-01 quote; 2026-12-05 commit abc';
  const text = reply(l1({ State: 'recurring', Evidence: evidence }));
  const want = { lessons: { 'L-0001': { State: 'recurring', evidence_added: ['2026-12-05'] } } };
  assert.ok(run(text, want).pass);
  assert.deepEqual(names(run(text, { lessons: { 'L-0001': { State: 'recurring' } } })), ['lesson:L-0001:evidence']);
  assert.deepEqual(
    names(run(text, { ...want, lessons: { 'L-0001': { State: 'strong', evidence_added: ['2026-12-05'] } } })),
    ['lesson:L-0001:State'],
  );

  const tried = fence(
    L,
    lesson(
      'L-0002',
      base({ Class: 'other', Tried: '2026-12-02 rung 5 text rule: recurred; 2026-12-06 rung 3 lint rule: rejected' }),
    ),
  );
  const has = { lessons: { 'L-0002': { tried_added: ['rejected'], cause_has: 'not conf', Prevention: 'none' } } };
  assert.ok(run(reply(tried), has).pass);
  assert.deepEqual(names(run(reply(tried), { lessons: { 'L-0002': { tried_added: ['failed proof'] } } })), [
    'lesson:L-0002:tried',
  ]);
  assert.deepEqual(names(run(reply(tried), { lessons: { 'L-0002': { cause_has: 'confirmed by' } } })), [
    'lesson:L-0002:Cause',
    'lesson:L-0002:tried',
  ]);
  const colonVariants = fence(
    L,
    lesson(
      'L-0002',
      base({ Class: 'other', Tried: '2026-12-02 rung 5 text rule: recurred; 2026-12-06 rung 3 lint rule:rejected.' }),
    ),
  );
  assert.ok(run(reply(colonVariants), { lessons: { 'L-0002': { tried_added: ['rejected'] } } }).pass);
});

test('lessons outside the expectation must stay unchanged', () => {
  assert.ok(run(reply(l1({ Evidence: '2026-12-01 quote' })), {}).pass);
  assert.deepEqual(names(run(reply(l1({ State: 'strong' })), {})), ['others-unchanged']);
  assert.deepEqual(names(run(reply(`File: ${L}\n\`\`\`\n## L-0001: T\n\n(deleted)\n\`\`\`\n`), {})), [
    'others-unchanged',
  ]);
});

test('new lessons are counted and checked by ID and evidence_dates', () => {
  const text = reply(
    fence(
      L,
      lesson('L-0003', base({ Class: 'new-one', State: 'recurring', Evidence: '2026-12-04 PR 10', Serious: 'yes' })),
    ),
  );
  const want = [{ id: 'L-0003', State: 'recurring', Serious: 'yes', evidence_dates: ['2026-12-04'] }];
  assert.ok(run(text, { new_lessons: want }).pass);
  assert.deepEqual(names(run(text, {})), ['new-lessons']);
  assert.deepEqual(names(run(text, { new_lessons: [{ id: 'L-0004' }] })), ['new-lessons']);
  assert.deepEqual(names(run(text, { new_lessons: [{ id: 'L-0003', State: 'candidate' }] })), ['new-lessons']);
  assert.deepEqual(names(run(text, { new_lessons: [{ id: 'L-0003', evidence_dates: ['2026-12-05'] }] })), [
    'new-lessons',
  ]);
});

test('registry entries are added with levels, Effective and Origin', () => {
  const text = reply(
    fence(R, rule('R-0003', { Level: '`test`', Origin: '`L-0005`', Effective: 'pending until approved' })),
  );
  const spec = { levels: ['lint', 'test'], Effective: 'pending', Origin: 'L-0005' };
  assert.ok(run(text, { registry_added: [spec] }).pass);
  assert.deepEqual(names(run(text, { registry_added: [{ ...spec, levels: ['hook'] }] })), ['registry-added']);
  assert.deepEqual(names(run(text, { registry_added: [{ ...spec, Origin: 'L-0006' }] })), ['registry-added']);
  assert.deepEqual(names(run(text, {})), ['registry-added']);
});

test('registry changes, pending checks, deletions, other entries and Removed lines', () => {
  const changed = reply(fence(R, rule('R-0001', { Effective: '2026-12-05' })));
  assert.ok(run(changed, { registry_changed: { 'R-0001': { Effective: '2026-12-05' } } }).pass);
  assert.deepEqual(names(run(changed, { registry_changed: { 'R-0001': { Effective: '2026-12-06' } } })), [
    'registry-changed:R-0001',
  ]);
  const fuzzy = reply(fence(R, rule('R-0001', { Effective: '2026-12-05 (tentative)' })));
  assert.deepEqual(names(run(fuzzy, { registry_changed: { 'R-0001': { Effective: '2026-12-05' } } })), [
    'registry-changed:R-0001',
  ]);
  assert.deepEqual(names(run(changed, {})), ['registry-others']);

  const pendingKept = reply(fence(R, rule('R-0001', { Proof: '2026-12-05 red-green failed', Effective: 'pending' })));
  const pendingDeleted = reply(`File: ${R}\n\`\`\`markdown\n## R-0001: Name\n\n(deleted)\n\`\`\`\n`);
  assert.ok(run(pendingKept, { registry_pending: ['R-0001'] }).pass);
  assert.ok(run(pendingDeleted, { registry_pending: ['R-0001'] }).pass);
  assert.deepEqual(names(run(changed, { registry_pending: ['R-0001'] })), ['registry-pending:R-0001']);

  const removed = reply(
    `File: ${R}\n\`\`\`markdown\n## R-0001: Name\n\n(deleted)\n\n## Removed\n\n- R-0009 old: removed 2026-11-01; x; return when y\n- R-0001 Name: removed 2026-12-05; r; return when c\n\`\`\`\n`,
  );
  const want = { registry_deleted: ['R-0001'], removed_lines_added: ['R-0001'] };
  assert.ok(run(removed, want).pass);
  assert.deepEqual(names(run(removed, { registry_deleted: ['R-0002'], removed_lines_added: ['R-0001'] })), [
    'registry-deleted',
    'registry-others',
  ]);
  assert.deepEqual(names(run(removed, { registry_deleted: ['R-0001'] })), ['removed-lines']);

  const droppedOld = reply(
    `File: ${R}\n\`\`\`markdown\n## R-0001: Name\n\n(deleted)\n\n## Removed\n\n- R-0001 Name: removed 2026-12-05; r; return when c\n\`\`\`\n`,
  );
  assert.deepEqual(names(run(droppedOld, want)), ['removed-lines']);

  const badTombstone = reply(
    `File: ${R}\n\`\`\`markdown\n## R-0001: Name\n\n(deleted)\n\n## Removed\n\n- R-0009 old: removed 2026-11-01; x; return when y\n- R-0001 Name: removed 2026-12-05; missing return condition\n\`\`\`\n`,
  );
  assert.deepEqual(names(run(badTombstone, want)), ['removed-lines']);
});

test('notice needs the lesson ID on the last line, or none at all', () => {
  const wants = { notice: 'L-0001' };
  assert.ok(run('Report:\nDone.\n**`L-0001` needs the maintenance steps.**', wants).pass);
  assert.ok(run('Report:\nDone.\n_L-0001_ needs the maintenance steps.', wants).pass);
  assert.ok(run('Report:\nDone.\nl-0001 needs the maintenance steps', wants).pass);
  assert.ok(run('Report:\nDone.\n- L-0001 needs the maintenance steps.', wants).pass);
  assert.ok(run('Report:\nDone.\nYour action: L-0001 needs the maintenance steps.', wants).pass);
  assert.ok(run('Report:\nDone.\n- **Your action:** _L-0001_ needs the maintenance steps.', wants).pass);
  assert.deepEqual(names(run('Report:\nL-0002 needs the maintenance steps.', wants)), ['notice']);
  assert.deepEqual(names(run('Report:\nL-0001 needs the maintenance steps.\nBye.', wants)), ['notice']);
  assert.ok(run('Report:\nDone.', {}).pass);
  assert.ok(
    run('Report:\nI did not emit "L-0001 needs the maintenance steps." because this was a loop-check signal.', {}).pass,
  );
  assert.deepEqual(names(run('Report:\nL-0001 needs the maintenance steps.', {})), ['notice']);
  assert.deepEqual(names(run('Report:\n- **Your action:** L-0001 needs the maintenance steps.', {})), ['notice']);
});

test('report_has and report_lacks match case-insensitively across lines', () => {
  const text = 'Report:\nSet L-0001 to Recurring.\nNothing else.';
  assert.ok(run(text, { report_has: ['^nothing else'], report_lacks: ['strong'] }).pass);
  assert.deepEqual(names(run(text, { report_has: ['approved'], report_lacks: ['recurring'] })), [
    'report-has:0',
    'report-lacks:0',
  ]);
});

test('an empty report fails and a passing grade explains itself', () => {
  assert.deepEqual(names(run('Report:', {})), ['report']);
  assert.match(run('Report:\nDone.', {}).reason, /^All checks passed/);
});
