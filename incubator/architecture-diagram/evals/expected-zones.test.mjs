import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compileSpine, getSchemaDoc } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { expectedZones } from '../candidate/architecture-diagram/scripts/expected-zones.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { diagramProperties } from '../candidate/architecture-diagram/scripts/properties.mjs';
import { normalizeSeed } from '../candidate/architecture-diagram/scripts/seed.mjs';
import { zoneModel } from '../candidate/architecture-diagram/scripts/zones.mjs';

const scopes = [
  { id: 'cloud', parent: null },
  { id: 'vpc', parent: 'cloud' },
  { id: 'pub', parent: 'vpc' },
  { id: 'priv', parent: 'vpc' },
  { id: 'deep', parent: 'priv' },
  { id: 'other', parent: null },
];
const components = [
  { id: 'web', inside: 'pub' },
  { id: 'app', inside: 'priv' },
  { id: 'db', inside: 'deep' },
  { id: 'user', inside: null },
  { id: 'far', inside: 'other' },
];
const rel = (id, from, to, extra = {}) => ({ id, from, to, ...extra });
const derive = (relationships) => expectedZones({ scopes, components, relationships }).paths;

// Hand-computed from the contract, never from zoneModel.
const cases = [
  ['sibling subnets under one VPC', rel('r', 'web', 'app'), [['pub', 'vpc', 'priv']]],
  ['deep nesting up to an ancestor scope member', rel('r', 'db', 'web'), [['deep', 'priv', 'vpc', 'pub']]],
  ['exterior endpoint', rel('r', 'user', 'web'), [[null, 'cloud', 'vpc', 'pub']]],
  ['exterior to exterior across scopes', rel('r', 'far', 'user'), [['other', null]]],
  ['scope endpoint on the caller side (outside)', rel('r', 'user', 'vpc'), [[null, 'cloud']]],
  ['scope endpoint containing the caller (inside)', rel('r', 'app', 'vpc'), [['priv', 'vpc']]],
  ['scope endpoint, caller is a sibling subnet', rel('r', 'web', 'priv'), [['pub', 'vpc']]],
  [
    'via splits into hops',
    rel('r', 'user', 'db', { via: ['web', 'app'] }),
    [
      [null, 'cloud', 'vpc', 'pub'],
      ['pub', 'vpc', 'priv'],
      ['priv', 'deep'],
    ],
  ],
  [
    'zones exception replaces the default',
    rel('r', 'web', 'app', { zones: ['pub', 'vpc', 'cloud', 'vpc', 'priv'] }),
    [['pub', 'vpc', 'cloud', 'vpc', 'priv']],
  ],
];
for (const [name, relationship, want] of cases) {
  if (!want) continue;
  test(`independent expectation: ${name}`, () => {
    assert.deepEqual(derive([relationship]).get('r'), want);
  });
}

test('independent expectation agrees with the normalizer on every endpoint pair', () => {
  const ids = [...scopes, ...components].map(({ id }) => id);
  const spec = {
    boundaries: scopes,
    nodes: components.map(({ id, inside }) => ({ id, boundary: inside })),
  };
  const model = zoneModel(spec);
  const pairs = ids.flatMap((a) => ids.filter((b) => b !== a).map((b) => rel(`${a}>${b}`, a, b)));
  const paths = derive(pairs);
  for (const edge of pairs) assert.deepEqual(paths.get(edge.id)[0], model.directPath(edge), edge.id);
});

test('independent expectation agrees with the normalizer on the shipped example', () => {
  const seed = getSchemaDoc().example;
  const drawing = normalizeSeed(seed);
  const paths = expectedZones(seed).paths;
  const hops = [...paths.entries()].flatMap(([, list]) => list);
  assert.deepEqual(
    hops,
    drawing.edges.map((edge) => zoneModel(drawing).directPath(edge)),
  );
});

const catalog = JSON.parse(
  readFileSync(new URL('../candidate/architecture-diagram/assets/catalog.json', import.meta.url)),
);
const vendorIcons = loadVendorIcons(
  new URL('../candidate/architecture-diagram/assets/vendor-icons.json', import.meta.url),
);
const assets = { entries: iconEntries(catalog, vendorIcons).filter((e) => e.usable), vendorIcons };

test('the verifier reports EXPECTATION_MISMATCH when the normalizer disagrees', () => {
  const seed = getSchemaDoc().example;
  const { xml } = compileSpine(seed);
  const drawing = normalizeSeed(seed);
  const honest = diagramProperties(drawing, assets)(xml);
  // The bare normalized drawing carries no resolved icons; only zone codes matter here.
  assert.deepEqual(
    honest.violations.filter((v) => ['EXPECTATION_MISMATCH', 'ZONE_PATH', 'MEMBERSHIP'].includes(v.code)),
    [],
  );
  const real = zoneModel(drawing);
  const corrupted = {
    ...real,
    directPath: (edge) => (edge.id === 'request' ? [...real.directPath(edge), 'bogus'] : real.directPath(edge)),
  };
  const result = diagramProperties(drawing, assets, { zones: corrupted })(xml);
  const found = result.violations.find((v) => v.code === 'EXPECTATION_MISMATCH' && v.id === 'request');
  assert.ok(found, JSON.stringify(result.violations));
  assert.deepEqual(found.normalizer.at(-1), 'bogus');
  assert.deepEqual(
    found.independent,
    real.directPath({ id: 'request', ...drawing.edges.find((e) => e.id === 'request') }),
  );
  const chain = diagramProperties(drawing, assets, { zones: { ...real, ancestry: (id) => [id] } })(xml);
  assert.ok(chain.violations.some((v) => v.code === 'EXPECTATION_MISMATCH'));
});
