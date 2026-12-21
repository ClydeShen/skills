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
  assert.match(errors[0].message, /flows\[1\]\.sequence.*first new interaction/);
  assert.deepEqual(
    warnings.map(({ code, id, icon }) => [code, id, icon]),
    [
      ['UNRESOLVED_SCOPE_ICON', 'vpc', 'Missing scope icon'],
      ['UNRESOLVED_COMPONENT_ICON', 'nat', 'Missing service icon'],
    ],
  );
  assert.doesNotMatch(JSON.stringify(warnings), /iconTitle|"node"|"boundary"/);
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

test('explicit icon feedback preserves identity and explains when plain fallback is available', () => {
  const seed = payment();
  seed.components[0].icon = 'Unlisted component artwork';
  seed.components[2].vendor = 'Azure';
  seed.components[2].label = 'Storage account';
  seed.components[2].icon = 'Storage account';
  const report = validateSpec(seed, entries);
  const checkout = report.warnings.find(({ id }) => id === 'checkout');
  const storage = report.warnings.find(({ id }) => id === 'nat');
  assert.match(checkout.message, /omit icon for a plain box/);
  assert.deepEqual(checkout.did_you_mean, []);
  assert.deepEqual(storage.did_you_mean, ['Storage Accounts']);
  assert.doesNotMatch(storage.message, /omit icon/);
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
