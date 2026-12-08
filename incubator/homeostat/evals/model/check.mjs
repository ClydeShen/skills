// Runs the optional TLA+ model check for homeostat. See README.md.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const modelDir = dirname(fileURLToPath(import.meta.url));
const cacheDir = join(modelDir, '.cache');
const TLC_VERSION = 'v1.7.4';
const TLC_URL = `https://github.com/tlaplus/tlaplus/releases/download/${TLC_VERSION}/tla2tools.jar`;
const TLC_SHA256 = '936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88';

function findJava() {
  const candidates = [];
  if (process.env.JAVA_HOME) {
    candidates.push(join(process.env.JAVA_HOME, 'bin', 'java'));
  }
  candidates.push('java');
  for (const java of candidates) {
    const probe = spawnSync(java, ['-version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return java;
  }
  return null;
}

async function findJar() {
  if (process.env.TLA2TOOLS_JAR) return process.env.TLA2TOOLS_JAR;
  const jar = join(cacheDir, 'tla2tools.jar');
  if (existsSync(jar)) return jar;
  console.log(`downloading TLC ${TLC_VERSION} to ${jar}`);
  const response = await fetch(TLC_URL);
  if (!response.ok) {
    throw new Error(`download failed: HTTP ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (sha256 !== TLC_SHA256) {
    throw new Error(`downloaded TLC has SHA-256 ${sha256}, expected ${TLC_SHA256}`);
  }
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(jar, bytes);
  return jar;
}

function runTlc(java, jar, config) {
  const metadir = mkdtempSync(join(tmpdir(), 'homeostat-tlc-'));
  try {
    const result = spawnSync(
      java,
      [
        '-XX:+UseParallelGC',
        '-cp',
        jar,
        'tlc2.TLC',
        '-workers',
        'auto',
        '-metadir',
        metadir,
        '-config',
        config,
        'Homeostat.tla',
      ],
      { cwd: modelDir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
    );
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    let verdict = 'error';
    if (output.includes('Model checking completed. No error has been found.')) {
      verdict = 'pass';
    } else if (output.includes('is violated') || output.includes('were violated')) {
      verdict = 'fail';
    }
    return { verdict, output };
  } finally {
    rmSync(metadir, { recursive: true, force: true });
  }
}

const java = findJava();
if (!java) {
  console.log('not checked: Java 11 or later was not found');
  process.exit(2);
}

let jar;
try {
  jar = await findJar();
} catch (error) {
  console.log(`not checked: ${error.message}`);
  process.exit(2);
}

const all = JSON.parse(readFileSync(join(modelDir, 'runs.json'), 'utf8'));
const named = process.argv.slice(2).map((a) => (a.endsWith('.cfg') ? a : `${a}.cfg`));
const runs = named.length ? all.filter((r) => named.includes(r.config)) : all;
for (const name of named) {
  if (!all.some((r) => r.config === name)) {
    console.log(`unknown config: ${name}`);
    process.exit(1);
  }
}

let failed = false;
for (const run of runs) {
  const { verdict, output } = runTlc(java, jar, run.config);
  const matches = verdict === run.expect;
  console.log(`${matches ? 'ok  ' : 'FAIL'} ${run.config}  expected ${run.expect}, got ${verdict}`);
  if (!matches) {
    failed = true;
    mkdirSync(cacheDir, { recursive: true });
    const outFile = join(cacheDir, `${run.config}.out`);
    writeFileSync(outFile, output);
    if (verdict === 'error') {
      console.log(output.trimEnd().split('\n').slice(-20).join('\n'));
    }
    console.log(`  full TLC output: ${outFile}`);
  }
}
process.exit(failed ? 1 : 0);
