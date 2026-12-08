import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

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

const cases = JSON.parse(read('./loop-cases.json'));

test('the Lesson loop table has rows', () => {
  assert.ok(rows.length > 0, 'no Transition rows found under "## Lesson loop"');
});

test('every Lesson loop row is named by a case', () => {
  const named = (row) => cases.some((c) => c.transition === row || c.transition?.startsWith(`${row}:`));
  const uncovered = rows.filter((row) => !named(row));
  assert.deepEqual(uncovered, [], `Rows without a case: ${uncovered.join('; ')}`);
});

test('every case has a transition', () => {
  const bad = cases.filter((c) => typeof c.transition !== 'string' || c.transition.trim() === '');
  assert.equal(bad.length, 0, `Cases without a transition: ${JSON.stringify(bad)}`);
});
