#!/usr/bin/env node
// Optional cross-check, not part of npm test: HermiT, via ROBOT, against the oracle.
// Usage: node derive-hermit.mjs <robot.jar>   (or set ROBOT_JAR). Needs java on PATH.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildVariant, VARIANTS } from '../evals/derive-cases.mjs';
import { contributesToClosure, servedProblems } from '../evals/derive-oracle.mjs';

const exporter = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-export.mjs', import.meta.url));
const jar = process.argv[2] ?? process.env.ROBOT_JAR;
if (!jar) {
  console.error('Usage: node derive-hermit.mjs <robot.jar>');
  process.exit(2);
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.stderr || result.stdout}`);
  return result.stdout;
}

// Facts of one property in the reasoned output: subject local name -> set of object local names.
function factsOf(ofn, property) {
  const facts = new Map();
  const pattern = new RegExp(`ObjectPropertyAssertion\\(im:${property} <[^>]*:([^:>]+)> <[^>]*:([^:>]+)>\\)`, 'g');
  for (const [, subject, object] of ofn.matchAll(pattern)) {
    if (!facts.has(subject)) facts.set(subject, new Set());
    facts.get(subject).add(object);
  }
  return facts;
}

const sameSet = (left, right) => left.size === right.size && [...left].every((item) => right.has(item));

function compare(doc, ofn) {
  const serves = factsOf(ofn, 'servesProblem');
  const chains = factsOf(ofn, 'contributesToTransitively');
  const counts = { serves: [0, 0], chain: [0, 0] };
  for (const { id } of doc.intents) {
    const oracleServes = new Set(servedProblems(doc, id));
    const oracleChain = contributesToClosure(doc, id);
    counts.serves[0] += sameSet(oracleServes, serves.get(id) ?? new Set()) ? 1 : 0;
    counts.chain[0] += sameSet(oracleChain, chains.get(id) ?? new Set()) ? 1 : 0;
    counts.serves[1] += 1;
    counts.chain[1] += 1;
  }
  return counts;
}

function reason(variant, directory) {
  const doc = buildVariant(variant);
  const json = join(directory, `${variant.id}.json`);
  const turtle = join(directory, `${variant.id}.ttl`);
  const reasoned = join(directory, `${variant.id}.ofn`);
  writeFileSync(json, JSON.stringify(doc));
  run(process.execPath, [exporter, json, '--out', turtle]);
  run('java', [
    '-jar',
    jar,
    'reason',
    '--reasoner',
    'HermiT',
    '--axiom-generators',
    'PropertyAssertion',
    '--exclude-tautologies',
    'structural',
    '--input',
    turtle,
    '--output',
    reasoned,
  ]);
  return compare(doc, readFileSync(reasoned, 'utf8'));
}

const directory = mkdtempSync(join(tmpdir(), 'derive-hermit-'));
let mismatches = 0;
for (const variant of VARIANTS) {
  const { serves, chain } = reason(variant, directory);
  mismatches += serves[1] - serves[0] + chain[1] - chain[0];
  console.log(
    `${variant.id}: servesProblem ${serves[0]}/${serves[1]} intents match; contributesToTransitively ${chain[0]}/${chain[1]} match`,
  );
}
console.log(mismatches === 0 ? 'HermiT and the oracle agree.' : `${mismatches} mismatches.`);
process.exit(mismatches === 0 ? 0 : 1);
