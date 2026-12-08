import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../candidate/homeostat/assets/decision-trail.mjs', import.meta.url));

function inProject(check) {
  const folder = mkdtempSync(join(tmpdir(), 'decision-trail-'));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: folder, encoding: 'utf8' });
  try {
    check({ folder, run, rows: (task) => readFileSync(join(folder, '.audit', `${task}.tsv`), 'utf8').split('\n') });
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
    for (const args of [['../x', 'a', 'b', 'c', 'd', 'e'], ['task', 'a', 'b'], ['--root'], ['--root=']]) {
      const result = run(...args);
      assert.equal(result.status, 2);
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /^usage:/);
    }
  }));

test('zero arguments print the row format and usage to stdout and exit 0', () =>
  inProject(({ run }) => {
    const result = run();
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.match(result.stdout, /^usage:/);
    assert.match(result.stdout, /ts\tphase\tdecision\twhy\tevidence\tresult/);
  }));

test('--root writes to the target folder instead of cwd', () =>
  inProject(({ folder, run }) => {
    const target = mkdtempSync(join(tmpdir(), 'decision-trail-root-'));
    try {
      assert.equal(run('--root', target, 'login', 'frame', 'one table', 'simpler', 'spec 1', 'open').status, 0);
      assert.equal(run(`--root=${target}`, 'login', 'build', 'kept', 'ok', 'PR 2', 'pass').status, 0);
      const rows = readFileSync(join(target, '.audit', 'login.tsv'), 'utf8').split('\n');
      assert.equal(rows[0], 'ts\tphase\tdecision\twhy\tevidence\tresult');
      assert.match(rows[1], /\tframe\tone table\tsimpler\tspec 1\topen$/);
      assert.match(rows[2], /\tbuild\tkept\tok\tPR 2\tpass$/);
      assert.equal(existsSync(join(folder, '.audit')), false);
    } finally {
      rmSync(target, { recursive: true, force: true });
    }
    const checkCwd = run('--root', target);
    assert.equal(checkCwd.status, 2);
    assert.match(checkCwd.stderr, /^usage:/);
  }));
