import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compileSpine, validateSpec } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { formatPair, loadIconAliases, resolveIcon } from '../candidate/architecture-diagram/scripts/resolve-icon.mjs';

const PKG = '../candidate/architecture-diagram/';
const catalog = JSON.parse(readFileSync(new URL(`${PKG}assets/catalog.json`, import.meta.url), 'utf8'));
const entries = iconEntries(catalog, loadVendorIcons()).filter((e) => e.usable);
const { rows } = JSON.parse(readFileSync(new URL('./fixtures/icon-resolution.json', import.meta.url), 'utf8'));
const pairs = [
  ...new Map(entries.map((e) => [`${e.vendor}|${e.title}`, { vendor: e.vendor, title: e.title }])).values(),
];
const resolve = (query, vendor = null, options = {}) => resolveIcon(entries, query, { vendor, ...options });

test('fixture: no wrong icon, every plain-box row stays plain, and most named services resolve', (t) => {
  const graded = rows.filter((row) => !row.label);
  const wrong = [];
  const falseLinks = [];
  let named = 0;
  let linked = 0;
  const unlinked = [];
  for (const { query, vendorContext, vendor = vendorContext, expected } of graded) {
    const right = (x) => x.vendor === vendor && expected.includes(x.title);
    const found = resolve(query, vendorContext);
    if (expected === null) {
      if (found.status === 'resolved') falseLinks.push(`${query} -> ${formatPair(found)}`);
      continue;
    }
    named++;
    if (found.status === 'resolved') {
      linked++;
      if (!right(found)) wrong.push(`${query} -> ${formatPair(found)}`);
    } else {
      const near = found.status === 'ambiguous' ? found.matches : found.candidates;
      unlinked.push({ query, hit: near.some(right) });
    }
  }
  assert.deepEqual(wrong, []);
  assert.deepEqual(falseLinks, []);
  assert.ok(linked >= 48, `only ${linked} of ${named} named services resolved`);
  t.diagnostic(
    `resolved ${linked}/${named}; candidate recall@5 for the rest: ${unlinked.filter((u) => u.hit).length}/${unlinked.length}`,
  );
  assert.ok(unlinked.every((u) => u.hit));
});

test('captions of workloads and actors are never resolved, and an omitted icon only produces a suggestion', () => {
  const labels = rows.filter((row) => row.label);
  const seed = {
    version: 2,
    view: { title: 'Labels' },
    scopes: [{ id: 'cloud', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' }],
    components: [
      ...labels.map(({ query }, i) => ({
        id: `w${i}`,
        label: query,
        inside: /^(?:Customer|Shopper)$/.test(query) ? null : 'cloud',
        role: /^(?:Customer|Shopper)$/.test(query) ? 'actor' : 'workload',
      })),
      { id: 'vault', label: 'Key Vault', inside: 'cloud', role: 'service', vendor: 'Azure' },
    ],
    relationships: [],
    flows: [],
  };
  const report = validateSpec(seed, entries);
  assert.equal(report.ok, true, JSON.stringify(report.errors));
  assert.deepEqual(
    report.warnings.map(({ code, id }) => [code, id]),
    [['MISSING_SERVICE_ICON', 'vault']],
  );
  assert.match(report.warnings[0].message, /set icon: "Key Vaults"; otherwise icon: null/);
  assert.equal(report.notes, undefined);
  const { xml } = compileSpine(seed);
  assert.doesNotMatch(JSON.stringify(readDiagram(xml).find(({ id }) => id === 'vault').style), /image|mxgraph/);
});

test('an unclear icon is an error with at most five candidates; an unbundled one is a plain box with a note', () => {
  const seed = (components) => ({
    version: 2,
    view: { title: 'Icons' },
    scopes: [{ id: 'azure', label: 'Azure', parent: null, kind: 'cloud', vendor: 'Azure' }],
    components: components.map((c, i) => ({ id: `c${i}`, label: c.label ?? 'Component', inside: 'azure', ...c })),
    relationships: [],
    flows: [],
  });
  const report = validateSpec(
    seed([
      { role: 'service', icon: 'Stripe' },
      { role: 'service', icon: 'Key Vaults Premium' },
      { role: 'service', icon: null },
      { role: 'service', icon: 'ECR', vendor: 'AWS' },
      { role: 'service', icon: 'Storage account' },
      { role: 'service', icon: 'Key Vault', vendor: 'AWS' },
    ]),
    entries,
  );
  assert.deepEqual(
    report.errors.map(({ code, id }) => [code, id]),
    [
      ['UNRESOLVED_COMPONENT_ICON', 'c1'],
      ['UNRESOLVED_COMPONENT_ICON', 'c5'],
    ],
  );
  assert.match(report.errors[0].message, /Closest: Azure \| Key Vaults/);
  assert.ok(report.errors.every(({ candidates }) => candidates.length <= 5));
  assert.deepEqual(
    report.notes.map(({ message }) => message),
    [
      'c0: no bundled icon for "Stripe", drawn as a plain box',
      'c3: ECR -> AWS | Elastic Container Registry',
      'c4: Storage account -> Azure | Storage Accounts',
    ],
  );
  const ambiguous = validateSpec(
    {
      ...seed([{ role: 'external', icon: 'OpenAI' }]),
      scopes: [],
      components: [{ id: 'o', label: 'OpenAI', role: 'external', inside: null, icon: 'OpenAI' }],
    },
    entries,
  );
  assert.match(ambiguous.errors[0].message, /more than one icon: Azure \| OpenAI; OpenAI \| OpenAI/);
});

test('a third-party product takes its own icon by its exact label, and nothing else does', () => {
  const report = (component, vendor) =>
    validateSpec(
      {
        version: 2,
        view: { title: 'Labels' },
        scopes: vendor ? [{ id: 'cloud', label: 'Cloud', parent: null, kind: 'cloud', vendor }] : [],
        components: [{ id: 'c', role: 'external', inside: vendor ? 'cloud' : null, ...component }],
        relationships: [],
        flows: [],
      },
      entries,
    );
  const taken = (component, vendor) => {
    const { notes = [], errors } = report(component, vendor);
    assert.deepEqual(errors, []);
    return notes.find(({ code }) => code === 'ICON_FROM_LABEL')?.resolved;
  };
  assert.equal(taken({ label: 'Cloudflare' }), 'Cloudflare | Cloudflare');
  assert.equal(taken({ label: 'Salesforce', icon: null }), 'Salesforce | Salesforce');
  assert.equal(taken({ label: 'Salesforce', icon: null, vendor: 'Salesforce' }), 'Salesforce | Salesforce');
  assert.equal(taken({ label: 'Argo CD', icon: null, role: 'operations' }, 'AWS'), 'Argo CD | Argo CD');
  for (const role of ['workload', 'actor']) assert.equal(taken({ label: 'Salesforce', role }), undefined);
  for (const label of ['Salesforce adapter', 'API', 'Report', 'OpenAI', 'Grafana', 'Datadog'])
    assert.equal(taken({ label, icon: null }), undefined, label);
  assert.equal(taken({ label: 'Salesforce', vendor: 'Contoso' }), undefined);
  assert.equal(taken({ label: 'Cart', icon: null, role: 'service' }, 'AWS'), undefined);
});

test('an actor ignores requested icon and vendor, and takes its cloud Users icon only in a single-cloud diagram', () => {
  const seed = (
    actor,
    scopes = [{ id: 'cloud', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' }],
    extraComponents = [],
    extraRelationships = [],
  ) => ({
    version: 2,
    view: { title: 'Actors' },
    scopes,
    components: [
      { id: 'user', label: 'User', role: 'actor', inside: null, ...actor },
      { id: 'fn', label: 'Handler', role: 'workload', inside: scopes[0]?.id ?? null, icon: null },
      ...extraComponents,
    ],
    relationships: [{ id: 'r1', from: 'user', to: 'fn', label: 'calls', kind: 'main' }, ...extraRelationships],
    flows: [],
  });
  const userStyle = (spec) => JSON.stringify(readDiagram(compileSpine(spec).xml).find(({ id }) => id === 'user').style);
  const plain = (spec) => assert.doesNotMatch(userStyle(spec), /image|mxgraph/);
  const awsUsers = (spec) => assert.match(userStyle(spec), /mxgraph\.aws4\.users/);
  for (const actor of [
    { icon: 'User' },
    { icon: 'User', vendor: 'AWS' },
    { icon: 'Nonexistent thing', vendor: 'Azure' },
  ]) {
    const spec = seed(actor);
    const report = validateSpec(spec, entries);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.deepEqual(report.errors, []);
    assert.deepEqual(
      (report.notes ?? []).map(({ code, id }) => [code, id]),
      [['ACTOR_ICON_IGNORED', 'user']],
    );
    assert.match(report.notes[0].message, /actors are drawn as plain boxes/);
    awsUsers(spec);
  }
  for (const actor of [{}, { icon: null }]) {
    const spec = seed(actor);
    const report = validateSpec(spec, entries);
    assert.equal(report.ok, true, JSON.stringify(report.errors));
    assert.equal(report.notes, undefined);
    awsUsers(spec);
  }
  plain(seed({ icon: 'User', vendor: 'AWS' }, []));
  plain(seed({}, []));
  plain(
    seed(
      { icon: 'User', vendor: 'AWS' },
      [
        { id: 'cloud', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
        { id: 'az', label: 'Azure', parent: null, kind: 'cloud', vendor: 'Azure' },
      ],
      [{ id: 'fn2', label: 'Worker', role: 'workload', inside: 'az', icon: null }],
      [{ id: 'r2', from: 'fn', to: 'fn2', label: 'forwards', kind: 'main' }],
    ),
  );
  const service = validateSpec(
    {
      version: 2,
      view: { title: 'Service' },
      scopes: [],
      components: [{ id: 'user', label: 'User', role: 'service', inside: null, icon: 'User' }],
      relationships: [],
      flows: [],
    },
    entries,
  );
  assert.equal(service.errors[0]?.code, 'UNRESOLVED_COMPONENT_ICON');
});

test('an unbundled product never borrows a cloud service of the same name', () => {
  assert.equal(resolve('Grafana', 'Grafana').status, 'unknown');
  assert.equal(resolve('Grafana', 'AWS').status, 'unknown');
  assert.deepEqual(resolve('Grafana', 'Azure'), { status: 'unknown', candidates: [] });
  assert.equal(resolve('Azure Grafana').title, 'Grafana');
  assert.equal(resolve('Azure OpenAI', 'AWS').status, 'unknown');
  assert.equal(resolve('Stripe', 'Azure').candidates.length, 0);
});

test('Azure Blob Storage takes its storage account icon and stays apart from its container', () => {
  assert.equal(resolve('Blob Storage', 'Azure').title, 'Storage Accounts');
  assert.equal(resolve('Azure Blob Storage').title, 'Storage Accounts');
  assert.equal(resolve('Blob Storage container', 'Azure').title, 'Storage Container');
  assert.equal(resolve('Blob Storage', 'AWS').status, 'unknown');
});

test('a suggested icon name resolves when the author copies it', () => {
  const seed = (icon) => ({
    version: 2,
    view: { title: 'Suggestion' },
    scopes: [{ id: 'azure', label: 'Azure', parent: null, kind: 'cloud', vendor: 'Azure' }],
    components: [{ id: 'g', label: 'Azure Managed Grafana', inside: 'azure', role: 'service', ...icon }],
    relationships: [],
    flows: [],
  });
  const [suggested] = validateSpec(seed({}), entries).warnings[0].did_you_mean;
  assert.equal(suggested, 'Azure Grafana');
  assert.deepEqual(validateSpec(seed({ icon: suggested }), entries).errors, []);
});

test('a storage account caption is a resource, not a flattened account scope', () => {
  const codes = (label) =>
    validateSpec(
      {
        version: 2,
        view: { title: 'Accounts' },
        scopes: [],
        components: [{ id: 'c', label, inside: null, role: 'store', icon: null }],
        relationships: [],
        flows: [],
      },
      entries,
    ).warnings.map(({ code }) => code);
  assert.ok(!codes('Storage account').includes('FLATTENED_SCOPE'));
  assert.ok(codes('Production account').includes('FLATTENED_SCOPE'));
});

test('the alias table is small, resolvable and follows its rule', () => {
  const aliases = loadIconAliases();
  const known = new Set(pairs.map(({ vendor, title }) => `${vendor}|${title}`));
  let count = 0;
  for (const [vendor, table] of Object.entries(aliases)) {
    for (const [alias, title] of Object.entries(table)) {
      count++;
      assert.ok(known.has(`${vendor}|${title}`), `${vendor} | ${title} is not in the catalog (alias "${alias}")`);
      assert.notEqual(alias.toLowerCase(), title.toLowerCase());
    }
  }
  assert.ok(count <= 30, `alias table has ${count} entries; keep it to reviewed renames and family links`);
});

test('synthetic round trip: no catalog title or variant resolves to a different title', (t) => {
  const prefixes = {
    AWS: ['Amazon ', 'AWS '],
    Azure: ['Azure ', 'Microsoft '],
    'Google Cloud': ['Google Cloud ', 'GCP '],
  };
  const stop = new Set(['and', 'of', 'for', 'the', 'on', 'in', 'to', 'with']);
  const acronym = (title) => {
    const w = title.split(/[^A-Za-z0-9]+/).filter((x) => x && !stop.has(x.toLowerCase()));
    return w.length >= 3 ? w.map((x) => x[0]).join('') : null;
  };
  const flip = (title) => (/s$/i.test(title) ? title.slice(0, -1) : `${title}s`);
  const bad = [];
  const tally = { variants: 0, same: 0, ambiguous: 0, unresolved: 0, otherExact: 0 };
  for (const pair of pairs) {
    const variants = [
      ...(prefixes[pair.vendor] ?? []).map((p) => p + pair.title),
      pair.title.toUpperCase(),
      pair.title.toLowerCase(),
      flip(pair.title),
      acronym(pair.title),
    ].filter(Boolean);
    for (const query of variants) {
      tally.variants++;
      const found = resolve(query, pair.vendor);
      if (found.status === 'ambiguous') tally.ambiguous++;
      else if (found.status !== 'resolved') tally.unresolved++;
      else if (found.vendor === pair.vendor && found.title === pair.title) tally.same++;
      else if (found.via === 'exact') tally.otherExact++;
      else bad.push(`${query} (${formatPair(pair)}) -> ${formatPair(found)} via ${found.via}`);
    }
  }
  assert.deepEqual(bad, []);
  t.diagnostic(JSON.stringify(tally));
});

test('find-icon --batch prints one concise line per query and --full keeps the JSON', () => {
  const script = fileURLToPath(new URL(`${PKG}scripts/find-icon.mjs`, import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  const lines = run('--batch', 'SQS,ECR,Key Vault,Aurora PostgreSQL,OpenAI,Stripe,Grafana,VPN Gateway').stdout.trim();
  assert.deepEqual(lines.split('\n'), [
    'SQS -> AWS | Simple Queue Service',
    'ECR -> AWS | Elastic Container Registry',
    'Key Vault -> Azure | Key Vaults',
    'Aurora PostgreSQL -> AWS | Aurora',
    'OpenAI: ambiguous: Azure | OpenAI; OpenAI | OpenAI. Set vendor to choose.',
    'Stripe: no bundled icon; use plain box',
    'Grafana: no exact match; closest: AWS | Managed Grafana',
    'VPN Gateway -> AWS | VPN Gateway',
  ]);
  assert.equal(
    run('--vendor', 'Grafana', '--batch', 'Grafana').stdout.trim(),
    'Grafana: no bundled icon; use plain box',
  );
  const full = JSON.parse(run('--batch', 'Lambda', '--vendor', 'AWS', '--full').stdout);
  assert.equal(full[0].match.title, 'Lambda');
  assert.ok(full[0].placement.style);
});
