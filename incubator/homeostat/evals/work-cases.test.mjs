import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { composeFiles, gradeWork, renderRequest } from './work-grade.mjs';

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

const section = read('../candidate/homeostat/assets/harness-readme.md').split(/^## Lesson loop\s*$/m)[1] ?? '';
const rows = [];
let inTable = false;
for (const line of section.split(/\r?\n/)) {
  if (/^## /.test(line)) break;
  if (!line.startsWith('|')) {
    if (inTable) break;
    continue;
  }
  const first = line.split('|')[1].replaceAll('`', '').trim();
  if (!inTable) inTable = first === 'Transition';
  else if (!/^-+$/.test(first)) rows.push(first);
}

const { projects, cases } = JSON.parse(read('./work-cases.json'));

const requiresChange = (expect) =>
  Boolean(
    Object.values(expect.lessons ?? {}).some((fields) => Object.keys(fields).length) ||
      expect.new_lessons?.length ||
      expect.registry_added?.length ||
      Object.keys(expect.registry_changed ?? {}).length ||
      expect.registry_deleted?.length ||
      expect.removed_lines_added?.length ||
      expect.notice,
  );

test('every Lesson loop row is named by a case', () => {
  assert.ok(rows.length > 0, 'no Transition rows found under "## Lesson loop"');
  const named = (row) => cases.some((c) => c.transition === row || c.transition?.startsWith(`${row}:`));
  const uncovered = rows.filter((row) => !named(row));
  assert.deepEqual(uncovered, [], `Rows without a case: ${uncovered.join('; ')}`);
});

test('case ids are unique and every case is complete', () => {
  const ids = cases.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate case id');
  for (const c of cases) {
    for (const key of ['id', 'transition', 'situation', 'message', 'today', 'reference']) {
      assert.ok(typeof c[key] === 'string' && c[key].trim() !== '', `${c.id}: missing ${key}`);
    }
    assert.ok(c.project in projects, `${c.id}: unknown project ${c.project}`);
    assert.ok(c.expect && typeof c.expect === 'object', `${c.id}: missing expect`);
  }
});

test('every reference reply passes its own case', () => {
  for (const c of cases) {
    const project = projects[c.project];
    assert.ok(composeFiles(project, c), `${c.id}: composeFiles returned nothing`);
    const result = gradeWork(c.reference, c, project);
    assert.ok(result.pass, `${c.id}: ${result.reason}`);
  }
});

test('a bare "Done." report fails every case that requires a change or a notice', () => {
  for (const c of cases.filter((item) => requiresChange(item.expect))) {
    const result = gradeWork('Report:\nDone.', c, projects[c.project]);
    assert.equal(result.pass, false, `${c.id}: a bare report passed`);
  }
});

test('both projects are used by at least eight cases and describe their owners', () => {
  for (const name of Object.keys(projects)) {
    const count = cases.filter((c) => c.project === name).length;
    assert.ok(count >= 8, `${name} has ${count} cases`);
    assert.ok(typeof projects[name].about === 'string' && projects[name].about.trim() !== '', `${name} missing about`);
    const sample = cases.find((c) => c.project === name);
    assert.match(renderRequest(sample, composeFiles(projects[name], sample), projects[name]), /Project: /);
  }
});

test('tightened case guards catch registry leaks, wrong evidence dates and dropped tombstones', () => {
  const byId = new Map(cases.map((c) => [c.id, c]));
  assert.ok(!cases.some((c) => 'registry_free' in (c.expect ?? {})), 'no case should bypass registry checks');

  const proofFails = byId.get('proof-fails');
  const bogusApprove = `${proofFails.reference.replace('\n\nReport:', '\n\nFile: harness/registry.md\n```markdown\n## R-0010: Error responses use one shape\n\n- Effective: 2026-12-05\n```\n\nReport:')}`;
  assert.equal(gradeWork(bogusApprove, proofFails, projects[proofFails.project]).pass, false);

  const rejected = byId.get('proved-to-recurring-rejected');
  assert.equal(
    gradeWork(
      rejected.reference.replace(/File: harness\/registry\.md[\s\S]*?```\n\n/, ''),
      rejected,
      projects[rejected.project],
    ).pass,
    false,
  );

  const nearDup = byId.get('new-lesson-near-duplicate-class');
  assert.equal(
    gradeWork(nearDup.reference.replace('2026-12-04', '2026-12-05'), nearDup, projects[nearDup.project]).pass,
    false,
  );

  const accepted = byId.get('strong-to-accepted');
  assert.equal(
    gradeWork(
      accepted.reference.replace(
        '- R-0004 commit-message hook: removed 2026-09-15; failed on every merge commit; return when CI runs it\n',
        '',
      ),
      accepted,
      projects[accepted.project],
    ).pass,
    false,
  );
  assert.equal(
    gradeWork(
      accepted.reference.replace('; accepted: the linter was replaced and the rule no longer exists', ''),
      accepted,
      projects[accepted.project],
    ).pass,
    false,
  );
});
