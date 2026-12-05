import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../candidate/homeostat/assets/decision-trail.mjs', import.meta.url));

function inProject(check) {
  const folder = mkdtempSync(join(tmpdir(), 'decision-trail-'));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: folder, encoding: 'utf8' });
  try {
    check({ run, rows: (task) => readFileSync(join(folder, '.audit', `${task}.tsv`), 'utf8').split('\n') });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('the first row writes the header, and each row gets a time', () =>
  inProject(({ run, rows }) => {
    assert.equal(run('login', 'frame', 'one session table', 'simpler', 'commit 3a9f1c2', 'open').status, 0);
    run('login', 'build', 'kept the table', 'checks pass', 'PR 12', 'checks pass');
    const [header, first, second, end] = rows('login');
    assert.equal(header, 'ts\tphase\tdecision\twhy\tevidence\tresult');
    assert.match(first, /^\d{4}-\d\d-\d\dT[^\t]+\tframe\tone session table\tsimpler\tcommit 3a9f1c2\topen$/);
    assert.match(second, /\tbuild\t/);
    assert.equal(end, '');
  }));

test('cells stay on one line and cannot run as formulas', () =>
  inProject(({ run, rows }) => {
    run('t', 'fix', 'a\tb\nc', '=1+1', '-rf', '@x');
    assert.deepEqual(rows('t')[1].split('\t').slice(1), ['fix', 'a b c', "'=1+1", "'-rf", "'@x"]);
  }));

test('a wrong slug or a missing cell is refused', () =>
  inProject(({ run }) => {
    assert.equal(run('../x', 'a', 'b', 'c', 'd', 'e').status, 2);
    assert.equal(run('task', 'a', 'b').status, 2);
  }));
