import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const format = read('../candidate/intent-modeling/references/intent-format.md');

test('both skills use the same INTENT format', () => {
  assert.equal(
    read('../../homeostat/candidate/homeostat/references/intent-format.md'),
    format,
    'Change both copies of intent-format.md together.',
  );
});

test('the format example passes intent-check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'intent-format-'));
  const file = join(dir, 'INTENT.json');
  writeFileSync(file, format.match(/```json\n([\s\S]*?)\n```/)[1]);
  const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, 'check', file, '--today', '2026-02-01'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout);
  assert.deepEqual(
    result.stdout.split('\n').filter((line) => line.startsWith('error\t')),
    [],
  );
});

test('the knowledge INTENT.json passes intent-check', () => {
  const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
  const file = fileURLToPath(new URL('../../../knowledge/intent-model/INTENT.json', import.meta.url));
  const result = spawnSync(process.execPath, [script, 'check', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout);
  assert.deepEqual(
    result.stdout.split('\n').filter((line) => line.startsWith('error\t')),
    [],
  );
});
