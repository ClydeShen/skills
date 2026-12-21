import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const compile = fileURLToPath(new URL('../candidate/architecture-diagram/scripts/compile.mjs', import.meta.url));
const seed = {
  title: 'Profile',
  boundaries: [],
  nodes: [
    { id: 'a', label: 'A', boundary: null },
    { id: 'b', label: 'B', boundary: null },
  ],
  edges: [{ id: 'a-b', from: 'a', to: 'b', kind: 'main' }],
};

function run(dir, profile) {
  const env = { ...process.env };
  delete env.DIAGRAM_PROFILE;
  if (profile) env.DIAGRAM_PROFILE = profile;
  const result = spawnSync(process.execPath, [compile, path.join(dir, 'seed.json'), path.join(dir, 'out.drawio')], {
    encoding: 'utf8',
    env,
  });
  assert.equal(result.status, 0, result.stderr);
  return result;
}

test('DIAGRAM_PROFILE writes a profile; unset writes nothing and leaves stdout unchanged', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'profile-test-'));
  try {
    writeFileSync(path.join(dir, 'seed.json'), JSON.stringify(seed));
    const profilePath = path.join(dir, 'profile.json');
    const plain = run(dir, null);
    assert.equal(existsSync(profilePath), false);
    const profiled = run(dir, profilePath);
    const normalize = (s) => s.replace(/\d+ ms/, 'N ms');
    assert.equal(normalize(profiled.stdout), normalize(plain.stdout));
    assert.equal(profiled.stderr, plain.stderr);
    const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
    assert.ok(profile.wallMs > 0);
    for (const name of [
      'validateSpec',
      'compileSpine',
      'prepareSpec',
      'search',
      'evaluate',
      'pass1',
      'pass1.routeEdges',
    ])
      assert.ok(profile.spans[name]?.count >= 1, name);
    assert.ok(profile.spans.search.totalMs >= 0 && profile.spans.search.maxMs >= 0);
    assert.ok(profile.counters.evaluate >= 1);
    assert.equal(profile.io.stdoutBytes, Buffer.byteLength(profiled.stdout));
    assert.equal(profile.io.estTokens, Math.ceil((profile.io.stdoutBytes + profile.io.stderrBytes) / 4));
    assert.ok(profile.files[path.join(dir, 'out.drawio')] > 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
