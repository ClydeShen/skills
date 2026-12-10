import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Parser } from 'n3';

const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-export.mjs', import.meta.url));
const format = readFileSync(
  new URL('../candidate/intent-modeling/references/intent-format.md', import.meta.url),
  'utf8',
);
const example = JSON.parse(format.match(/```json\n([\s\S]*?)\n```/)[1]);
const dir = mkdtempSync(join(tmpdir(), 'intent-export-dir-'));
const cleanup = [dir];
let counter = 0;

const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type';
const IM = 'urn:intent-modeling:vocab:';
const PROV = 'http://www.w3.org/ns/prov#';
const RDFS_LABEL = 'http://www.w3.org/2000/01/rdf-schema#label';
const model = (doc) => `urn:intent-modeling:model:${encodeURIComponent(doc.id)}:`;

after(() => {
  for (const path of cleanup) rmSync(path, { recursive: true, force: true });
});

const write = (content) => {
  const path = join(dir, `intent-export-${process.pid}-${counter++}-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
};
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const exportDoc = (doc) => {
  const file = write(doc);
  const result = run(file);
  assert.equal(result.status, 0, result.stderr);
  const path = result.stdout.trim();
  cleanup.push(path);
  const text = readFileSync(path, 'utf8');
  return { file, path, text, quads: new Parser().parse(text) };
};
const has = (quads, subject, predicate, object) =>
  quads.some(
    (quad) =>
      quad.subject.value === subject &&
      quad.predicate.value === predicate &&
      (object === undefined || quad.object.value === object),
  );
const objects = (quads, subject, predicate) =>
  quads
    .filter((quad) => quad.subject.value === subject && quad.predicate.value === predicate)
    .map((quad) => quad.object);
const mutate = (fn) => {
  const doc = structuredClone(example);
  fn(doc);
  return doc;
};

test('default run writes <tmpdir>/<name>.ttl and prints only that path', () => {
  const { file, path, text } = exportDoc(example);
  assert.equal(path, join(tmpdir(), `${basename(file, extname(file))}.ttl`));
  assert.ok(text.startsWith('@prefix rdf:'));
  assert.equal(run(file).stdout, `${path}\n`);
});

test('every entry becomes a subject with its class', () => {
  const { quads } = exportDoc(example);
  const base = model(example);
  const classes = {
    sources: 'Source',
    actors: 'Actor',
    problems: 'Problem',
    intents: 'Intent',
    assumptions: 'Assumption',
    constraints: 'Constraint',
    exclusions: 'Exclusion',
    obstacles: 'Obstacle',
  };
  for (const [array, className] of Object.entries(classes)) {
    for (const entry of example[array]) {
      assert.ok(has(quads, base + entry.id, RDF_TYPE, IM + className), `${entry.id} is not an ${className}`);
    }
    const typed = quads.filter(
      (quad) =>
        quad.predicate.value === RDF_TYPE &&
        quad.object.value === IM + className &&
        quad.subject.value.startsWith(base),
    );
    assert.equal(typed.length, example[array].length, className);
  }
  for (const intent of example.intents) {
    assert.ok(has(quads, base + intent.id, RDF_TYPE, IM + (intent.kind === 'quality' ? 'Quality' : 'Goal')));
  }
  assert.ok(has(quads, `${IM}Goal`, 'http://www.w3.org/2000/01/rdf-schema#subClassOf', `${IM}Intent`));
});

test('links, provenance and the contribution node are exported', () => {
  const { quads } = exportDoc(example);
  const base = model(example);
  const from = `${base}intent-customers-self-check`;
  const to = `${base}intent-less-status-work`;
  const node = `${base}intent-customers-self-check--contributes--intent-less-status-work`;
  assert.ok(has(quads, from, `${IM}contributesTo`, to));
  assert.ok(has(quads, from, `${IM}hasContribution`, node));
  assert.ok(has(quads, node, RDF_TYPE, `${IM}Contribution`));
  assert.ok(has(quads, node, `${IM}target`, to));
  assert.ok(has(quads, node, `${IM}status`, undefined));
  assert.ok(has(quads, node, `${IM}reliesOn`, `${base}assumption-status-trusted`));
  assert.ok(has(quads, node, `${PROV}wasDerivedFrom`, `${base}source-support-talk`));
  assert.ok(has(quads, to, `${IM}addresses`, `${base}problem-status-questions`));
  assert.ok(has(quads, `${base}obstacle-late-orders`, `${IM}obstructs`, to));
  assert.ok(has(quads, to, `${PROV}wasDerivedFrom`, `${base}source-agreed-details`));
  assert.ok(has(quads, to, `${IM}signalThreshold`, undefined));
  assert.ok(has(quads, `${base}constraint-no-address-to-strangers`, `${IM}rejects`, undefined));
});

test('derivedFrom becomes an IRI for an entry and a literal for a registry ID or code location', () => {
  const doc = mutate((d) => {
    d.constraints.push({
      id: 'constraint-limits',
      meaning: 'Limits follow other rules.',
      derivedFrom: ['constraint-gateway-https', 'R-0007', 'db/schema.sql#comments.body'],
      status: 'stated',
      basis: ['source-platform-rule'],
    });
  });
  const { quads } = exportDoc(doc);
  const subject = `${model(doc)}constraint-limits`;
  assert.deepEqual(
    objects(quads, subject, `${IM}derivedFrom`).map((term) => term.value),
    [`${model(doc)}constraint-gateway-https`],
  );
  const refs = objects(quads, subject, `${IM}derivedFromRef`);
  assert.deepEqual(refs.map((term) => term.value).sort(), ['R-0007', 'db/schema.sql#comments.body']);
  assert.ok(refs.every((term) => term.termType === 'Literal'));
});

test('escaping round-trips through a parser', () => {
  const meaning = 'He said "stop" at C:\\temp\nthen\r\tleft: caf\u00e9 \u4e2d\u6587 \u{1f600}';
  const doc = mutate((d) => {
    d.actors[0].meaning = meaning;
  });
  const { quads } = exportDoc(doc);
  const labels = objects(quads, `${model(doc)}actor-customer`, RDFS_LABEL);
  assert.deepEqual(
    labels.map((term) => term.value),
    [meaning],
  );
});

test('an id that is not a valid local name round-trips through a full IRI', () => {
  const odd = 'intent-2026/q1';
  const doc = mutate((d) => {
    d.intents.push({
      id: odd,
      kind: 'quality',
      meaning: 'Odd id.',
      state: 'active',
      contributesTo: [{ intent: 'intent-less-status-work', status: 'stated', basis: ['source-support-talk'] }],
      status: 'stated',
      basis: ['source-support-talk'],
    });
  });
  const { quads } = exportDoc(doc);
  const subject = model(doc) + encodeURIComponent(odd);
  assert.ok(has(quads, subject, RDF_TYPE, `${IM}Quality`));
  assert.deepEqual(
    objects(quads, subject, RDFS_LABEL).map((term) => term.value),
    ['Odd id.'],
  );
  assert.ok(
    has(
      quads,
      subject,
      `${IM}hasContribution`,
      model(doc) + encodeURIComponent(`${odd}--contributes--intent-less-status-work`),
    ),
  );
});

test('--out writes the same bytes as the default and runs are deterministic', () => {
  const { file, text } = exportDoc(example);
  const out = join(dir, 'custom.ttl');
  const result = run(file, '--out', out);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `${out}\n`);
  assert.equal(readFileSync(out, 'utf8'), text);
  assert.equal(run(file, '--out', out).status, 0);
  assert.equal(readFileSync(out, 'utf8'), text);
});

test('a missing file and invalid JSON exit 1 with a message', () => {
  const missing = run(join(dir, 'does-not-exist.json'));
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Cannot read/);
  const invalid = run(write('{ not json'));
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Cannot read/);
});

test('--help prints usage', () => {
  const result = run('--help');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Usage:/);
});
