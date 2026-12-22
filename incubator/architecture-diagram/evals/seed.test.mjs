import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  compileSpine,
  getSchemaDoc,
  validateSpec,
  verifyDiagram,
} from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';
import { normalizeSeed, SeedError } from '../candidate/architecture-diagram/scripts/seed.mjs';
import { routeZones } from '../candidate/architecture-diagram/scripts/zones.mjs';

const catalog = JSON.parse(
  readFileSync(new URL('../candidate/architecture-diagram/assets/catalog.json', import.meta.url)),
);
const entries = iconEntries(catalog, loadVendorIcons()).filter((e) => e.usable);
const source = readFileSync(new URL('./scenarios/c.md', import.meta.url), 'utf8')
  .split(/\r?\n/)
  .find((line) => line.startsWith('3. '));
const payment = () => getSchemaDoc().example;

test('the v2 payment example derives exactly one step and the three visible hops through NAT', () => {
  const seed = payment();
  assert.equal(seed.version, 2);
  assert.ok(getSchemaDoc().commands.includes('node scripts/deliver.mjs spec.json diagram.drawio --source scenario.md'));
  const original = structuredClone(seed);
  const { xml } = compileSpine(seed, { source });
  const { boxes, byId } = absolute(readDiagram(xml));
  const walls = seed.scopes.map(({ id }) => ({ id, box: boxes.get(id) }));
  assert.equal([...byId.values()].filter((cell) => cell.source && cell.target).length, 3);
  const hops = ['request', 'charge', 'charge-hop-2'].map((id) => byId.get(id));
  assert.deepEqual(
    hops.map(({ source, target, value }) => [source, target, value]),
    [
      ['checkout', 'payments', '3 request'],
      ['payments', 'nat', 'charge'],
      ['nat', 'stripe', ''],
    ],
  );
  assert.deepEqual(
    hops.map((hop) => routeZones(edgeRoute(hop, boxes), walls)),
    [['eks'], ['eks', 'private', 'vpc', 'public'], ['public', 'vpc', null]],
  );
  assert.equal(verifyDiagram(seed, xml, undefined, { source }).ok, true);
  const bypass = xml.replace('source="payments" target="nat"', 'source="payments" target="stripe"');
  assert.match(verifyDiagram(seed, bypass).errors.join('\n'), /payments to nat/);
  assert.deepEqual(seed, original);
});

test('v2 rejects unsupported fields, missing references and unresolved membership before placement', () => {
  for (const [modify, expected] of [
    [(seed) => (seed.version = '2.0'), /version/i],
    [(seed) => (seed.edges = []), /edges/],
    [(seed) => (seed.constraints = []), /constraints/],
    [(seed) => (seed.scopes[0].level = 'major'), /scopes.*level/],
    [(seed) => (seed.components[0].iconTitle = 'EKS'), /components.*iconTitle/],
    [(seed) => (seed.components[0].cell = [1, 2]), /cell/],
    [(seed) => (seed.components[0].id = 'check\nout'), /components.*id/],
    [(seed) => (seed.components[0].inside = 'missing'), /checkout.*missing/],
    [(seed) => (seed.components[0].outside = ['vpc']), /checkout.*vpc/],
    [(seed) => (seed.components[0].unknown = ['public']), /checkout.*public.*(?:resolve|coarsen)/i],
    [(seed) => (seed.components[0].outside = ['missing']), /checkout.*missing/],
    [(seed) => seed.components.splice(2, 1), /nat/],
    [(seed) => (seed.relationships[1].via = ['vpc']), /vpc.*component/i],
    [(seed) => (seed.relationships[1].flow = 'main'), /relationships.*flow/],
    [(seed) => (seed.relationships[0].zones = ['eks', 'missing', 'eks']), /unknown zone.*missing/i],
    [(seed) => seed.flows.push({ step: 3, sequence: ['charge'] }), /step 3/],
    [(seed) => (seed.flows[0].sequence = ['missing']), /missing/],
  ]) {
    const seed = payment();
    modify(seed);
    const checked = validateSpec(seed, entries, { source });
    assert.equal(checked.ok, false);
    assert.match(checked.errors.map((error) => error.message).join('\n'), expected);
  }
});

test('source-backed semantic validation requires v2 relationships and checks the supplied step numbers', () => {
  const seed = payment();
  const legacy = { title: 'Payment', nodes: [{ id: 'a', label: 'Service', boundary: null }], edges: [] };
  const validate = (spec, text = source) => validateSpec(spec, entries, { semanticOnly: true, source: text });
  assert.equal(validate(legacy).errors[0].code, 'INVALID_VERSION');
  const { xml } = compileSpine(legacy, { source });
  assert.equal(verifyDiagram(legacy, xml, undefined, { source }).ok, true);
  assert.equal(validate({ ...seed, relationships: [], flows: [] }).errors[0].code, 'EMPTY_RELATIONSHIPS');
  assert.equal(validate(seed).ok, true);
  assert.equal(validate({ ...seed, flows: [] }, 'There are (3) components in this view.').ok, true);
  const twoSteps = `${source}\n4. Record the charge.`;
  assert.match(validate(seed, twoSteps).errors[0].message, /source steps 4/);
  assert.match(validate(seed, 'Payment uses Stripe.').errors[0].message, /absent from the source \(3\)/);
  seed.flows = [
    { step: 3, sequence: ['request'] },
    { step: 4, sequence: ['charge'] },
  ];
  assert.equal(validate(seed, twoSteps).ok, true);
});

test('flow errors preserve actionable scope and component icon diagnostics', () => {
  const seed = payment();
  seed.scopes[0].icon = 'Missing scope icon';
  seed.components[2].icon = 'Missing service icon';
  seed.flows.push({ sequence: ['request'] });
  assert.throws(
    () => normalizeSeed(seed),
    (error) => error instanceof SeedError && error.code === 'INVALID_FLOW',
  );
  const { errors, warnings } = validateSpec(seed, entries, { source });
  assert.match(
    errors.find(({ code }) => code === 'INVALID_FLOW').message,
    /flows\[1\]\.sequence.*first new interaction/,
  );
  assert.deepEqual(
    errors.filter(({ code }) => code !== 'INVALID_FLOW').map(({ code, id, icon }) => [code, id, icon]),
    [['UNRESOLVED_COMPONENT_ICON', 'nat', 'Missing service icon']],
  );
  assert.deepEqual(
    warnings.map(({ code, id, icon }) => [code, id, icon]),
    [['UNRESOLVED_SCOPE_ICON', 'vpc', 'Missing scope icon']],
  );
  assert.doesNotMatch(JSON.stringify([errors, warnings]), /iconTitle|"node"|"boundary"/);
});

test('Azure region scopes stay text-only and provider markers stay on their cloud', () => {
  const seed = {
    version: 2,
    view: { title: 'Document Q&A' },
    scopes: [
      { id: 'azure', label: 'Azure', parent: null, kind: 'cloud', vendor: 'Azure' },
      { id: 'west', label: 'West Europe', parent: 'azure', kind: 'region' },
    ],
    components: [{ id: 'app', label: 'Answer app', inside: 'west', role: 'workload', icon: null }],
    relationships: [],
    flows: [],
  };
  const [, west] = seed.scopes;
  for (const icon of ['Region', 'Subscriptions', 'Microsoft Azure']) {
    west.icon = icon;
    const report = validateSpec(seed, entries);
    assert.equal(report.ok, false);
    assert.deepEqual(report.warnings, []);
    assert.equal(report.errors[0].code, 'AZURE_REGION_ICON');
    assert.match(report.errors[0].message, /omit icon.*west.*text-only/i);
    assert.equal(report.errors[0].did_you_mean, undefined);
  }
  delete west.icon;
  assert.deepEqual(validateSpec(seed, entries), { ok: true, errors: [], warnings: [] });
  const { xml } = compileSpine(seed);
  const { byId } = absolute(readDiagram(xml));
  assert.equal(byId.has('west-mark'), false);
  assert.equal(byId.has('azure-mark'), true);
  west.kind = 'network';
  west.icon = 'Microsoft Azure';
  assert.equal(validateSpec(seed, entries).errors[0].code, 'CLOUD_MARKER_ON_SCOPE');
});

test('an unknown icon is an error that offers a plain box; a variant of a bundled name resolves and is reported', () => {
  const seed = payment();
  seed.components[0].icon = 'Unlisted component artwork';
  seed.components[2].vendor = 'Azure';
  seed.components[2].label = 'Storage account';
  seed.components[2].icon = 'Storage account';
  const report = validateSpec(seed, entries);
  const checkout = report.errors.find(({ id }) => id === 'checkout');
  assert.equal(checkout.code, 'UNRESOLVED_COMPONENT_ICON');
  assert.match(checkout.message, /no bundled icon.*icon: null for a plain box/);
  assert.deepEqual(checkout.candidates, []);
  assert.equal(
    report.errors.some(({ id }) => id === 'nat'),
    false,
  );
  assert.deepEqual(
    report.notes.map(({ message }) => message),
    ['nat: Storage account -> Azure | Storage Accounts'],
  );
});

test('v2 keeps noncontiguous branches and generates a Key for their line kinds', () => {
  const seed = payment();
  seed.relationships.push(
    { id: 'audit', from: 'checkout', to: 'stripe', kind: 'main', label: 'audit' },
    { id: 'notice', from: 'nat', to: 'stripe', kind: 'support', label: 'notice' },
  );
  seed.flows[0].sequence.push('audit');
  seed.flows.push({ step: 4, sequence: ['notice'] });
  const { xml } = compileSpine(seed);
  const byId = absolute(readDiagram(xml)).byId;
  assert.equal(byId.get('audit').value, 'audit');
  assert.equal(byId.get('notice').source, 'nat');
  assert.equal(byId.get('notice').value, '4 notice');
  assert.equal(byId.get('notice').style.dashed, '1');
  assert.match(xml, /Solid: .*Dashed: /s);
  assert.equal(verifyDiagram(seed, xml).ok, true);
});

test('ordered intermediaries keep distinct connector ids and can terminate at a scope', () => {
  const seed = {
    version: 2,
    view: { title: 'Ingress' },
    scopes: [{ id: 'network', label: 'Private network', parent: null, kind: 'network' }],
    components: ['client', 'gateway', 'proxy', 'service'].map((id) => ({
      id,
      label: id,
      role: 'service',
      inside: id === 'service' ? 'network' : null,
    })),
    relationships: [
      { id: 'ingress', from: 'client', to: 'network', kind: 'main', label: 'forward', via: ['gateway', 'proxy'] },
      { id: 'ingress-hop-2', from: 'network', to: 'service', kind: 'main' },
    ],
    flows: [{ sequence: ['ingress', 'ingress-hop-2'] }],
  };
  const { xml } = compileSpine(seed);
  const edges = readDiagram(xml).filter((cell) => cell.source && cell.target);
  assert.equal(new Set(edges.map(({ id }) => id)).size, 4);
  const byId = new Map(edges.map((edge) => [edge.id, edge]));
  assert.deepEqual(
    ['ingress', 'ingress-hop-2-2', 'ingress-hop-3', 'ingress-hop-2'].map((id) => {
      const { source, target } = byId.get(id);
      return [source, target];
    }),
    [
      ['client', 'gateway'],
      ['gateway', 'proxy'],
      ['proxy', 'network'],
      ['network', 'service'],
    ],
  );
  assert.equal(verifyDiagram(seed, xml).ok, true);
});

test('an explicit extra border crossing needs verbatim evidence in the supplied source', () => {
  const seed = payment();
  const [request] = seed.relationships;
  request.zones = ['eks', 'private', 'eks'];
  request.evidence = 'Checkout calls Payments through a proxy outside EKS.';
  assert.match(validateSpec(seed, entries).errors[0].message, /supply.*source/i);
  assert.match(validateSpec(seed, entries, { source }).errors[0].message, /evidence.*source/i);
  const supported = `${source}\n${request.evidence}`;
  assert.equal(validateSpec(seed, entries, { source: supported }).ok, true);
  const { xml } = compileSpine(seed, { source: supported });
  assert.equal(verifyDiagram(seed, xml, undefined, { source: supported }).ok, true);
  assert.match(verifyDiagram(seed, xml, undefined, { source }).errors.join('\n'), /evidence.*source/i);
  assert.match(verifyDiagram(payment(), xml).errors.join('\n'), /request: XML expected zones/);

  const legacy = {
    title: 'Proxy call',
    boundaries: [{ id: 'eks', label: 'EKS', parent: null, kind: 'cluster' }],
    nodes: ['a', 'b'].map((id) => ({ id, label: id, boundary: 'eks' })),
    edges: [{ ...request, from: 'a', to: 'b', zones: ['eks', null, 'eks'] }],
  };
  assert.equal(validateSpec(legacy, entries).ok, true);
  assert.match(validateSpec(legacy, entries, { source }).errors[0].message, /evidence.*source/i);
  legacy.edges[0].exactPath = legacy.edges[0].zones;
  assert.match(validateSpec(legacy, entries).errors[0].message, /exactPath/);
});

const chain = (extra = {}) => {
  const comp = (id, role = 'service') => ({ id, label: id, role, inside: null });
  const rel = (id, from, to, kind = 'main', via) => ({ id, from, to, kind, ...(via ? { via } : {}) });
  return {
    version: 2,
    view: { title: 'Spine' },
    scopes: [],
    components: [comp('user', 'actor'), comp('a'), comp('b'), comp('c'), comp('d')],
    relationships: [rel('r1', 'user', 'a'), rel('r2', 'a', 'b'), rel('r3', 'b', 'c'), rel('r4', 'a', 'd', 'support')],
    flows: [],
    ...extra,
  };
};
const spineOf = (seed) => normalizeSeed(seed).spine;
const spineError = (seed) => {
  try {
    normalizeSeed(seed);
  } catch (error) {
    assert.ok(error instanceof SeedError);
    return error;
  }
  assert.fail('expected INVALID_SPINE');
};

test('an explicit view spine is accepted and normalized with a default direction', () => {
  const seed = chain();
  seed.view.spine = ['c', 'b', 'a'];
  const drawing = normalizeSeed(seed);
  assert.deepEqual(drawing.spine, ['c', 'b', 'a']);
  assert.equal(drawing.direction, 'lr');
  seed.view.direction = 'tb';
  assert.equal(normalizeSeed(seed).direction, 'tb');
});

test('invalid spines and directions fail with INVALID_SPINE', () => {
  for (const [modify, expected] of [
    [(seed) => (seed.view.spine = 'a'), /at least 2/],
    [(seed) => (seed.view.spine = ['a']), /at least 2/],
    [(seed) => (seed.view.spine = ['a', 'missing']), /missing.*component/],
    [
      (seed) => {
        seed.scopes = [{ id: 'zone', label: 'Zone', parent: null, kind: 'logical' }];
        seed.view.spine = ['a', 'zone'];
      },
      /zone.*scope/,
    ],
    [(seed) => (seed.view.spine = ['a', 'b', 'a']), /at most once/],
    [(seed) => (seed.view.spine = ['a', 'd']), /a has no main path/],
    [
      (seed) => {
        seed.relationships = seed.relationships.filter(({ id }) => id !== 'r2');
        seed.view.spine = ['user', 'a', 'b', 'c'];
      },
      /no main path leads from a to b/,
    ],
    [(seed) => (seed.view.direction = 'rl'), /direction/],
  ]) {
    const seed = chain();
    modify(seed);
    const error = spineError(seed);
    assert.equal(error.code, 'INVALID_SPINE');
    assert.match(error.message, expected);
  }
});

test('a spine gains the intermediaries of a main path that it skips', () => {
  const seed = chain();
  seed.relationships = [{ id: 'call', from: 'a', to: 'c', kind: 'main', via: ['b'] }];
  seed.view.spine = ['a', 'b', 'c'];
  assert.deepEqual(spineOf(seed), ['a', 'b', 'c']);
  seed.view.spine = ['a', 'c'];
  assert.deepEqual(spineOf(seed), ['a', 'b', 'c']);
});

test('a spine leaves out parallel calls of one caller and components with support hops only', () => {
  const seed = chain();
  const call = (id, from, to, kind = 'main') => ({ id, from, to, kind });
  seed.relationships = [call('r1', 'user', 'a'), call('r2', 'a', 'b'), call('r3', 'a', 'c'), call('r4', 'a', 'd')];
  seed.view.spine = ['user', 'a', 'b', 'c', 'd'];
  assert.deepEqual(spineOf(seed), ['user', 'a', 'b']);
  seed.relationships = [call('r1', 'user', 'a'), call('r2', 'a', 'b'), call('r3', 'user', 'd', 'support')];
  seed.view.spine = ['user', 'd', 'a', 'b'];
  assert.deepEqual(spineOf(seed), ['user', 'a', 'b']);
});

test('an omitted spine is the longest main path from an actor', () => {
  const seed = chain();
  seed.relationships.push({ id: 'r5', from: 'a', to: 'd', kind: 'main' });
  assert.deepEqual(spineOf(seed), ['user', 'a', 'b', 'c']);
  seed.relationships.push({ id: 'r6', from: 'c', to: 'd', kind: 'main' });
  assert.deepEqual(spineOf(seed), ['user', 'a', 'b', 'c', 'd']);
});

test('spine ties resolve to the first path in relationship order', () => {
  const seed = chain();
  seed.relationships = [
    { id: 'x', from: 'user', to: 'b', kind: 'main' },
    { id: 'y', from: 'user', to: 'a', kind: 'main' },
  ];
  assert.deepEqual(spineOf(seed), ['user', 'b']);
  seed.relationships.reverse();
  assert.deepEqual(spineOf(seed), ['user', 'a']);
});

test('without actors the spine starts at an entry that has no incoming main hop', () => {
  const seed = chain();
  seed.components[0].role = 'service';
  seed.components[2].role = 'entry';
  seed.relationships = [
    { id: 'r1', from: 'b', to: 'c', kind: 'main' },
    { id: 'r2', from: 'c', to: 'a', kind: 'main' },
    { id: 'r3', from: 'a', to: 'b', kind: 'support' },
  ];
  assert.deepEqual(spineOf(seed), ['b', 'c', 'a']);
  seed.relationships.push({ id: 'r4', from: 'a', to: 'b', kind: 'main' });
  assert.deepEqual(spineOf(seed), []);
});

test('no main path derives an empty spine and the payment example keeps working', () => {
  const seed = chain();
  seed.relationships = [{ id: 'r1', from: 'user', to: 'a', kind: 'support' }];
  assert.deepEqual(spineOf(seed), []);
  assert.deepEqual(normalizeSeed(payment()).spine, []);
  for (const component of seed.components) component.role = 'service';
  seed.relationships = [{ id: 'r1', from: 'a', to: 'b', kind: 'main' }];
  assert.deepEqual(spineOf(seed), []);
});
