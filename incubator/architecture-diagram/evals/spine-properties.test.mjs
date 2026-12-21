import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compileSpine, getSchemaDoc } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { diagramProperties } from '../candidate/architecture-diagram/scripts/properties.mjs';
import { normalizeSeed } from '../candidate/architecture-diagram/scripts/seed.mjs';

const catalog = JSON.parse(
  readFileSync(new URL('../candidate/architecture-diagram/assets/catalog.json', import.meta.url)),
);
const vendorIcons = loadVendorIcons(
  new URL('../candidate/architecture-diagram/assets/vendor-icons.json', import.meta.url),
);
const assets = { entries: iconEntries(catalog, vendorIcons).filter((e) => e.usable), vendorIcons };

const seed = getSchemaDoc().example;
const { xml } = compileSpine(seed);
const drawing = normalizeSeed(seed);
const spineCodes = ['SPINE_BACKWARD'];
const spineIssues = (result) =>
  result.violations.filter((v) => spineCodes.includes(v.code) || (v.code === 'EXPECTATION_MISMATCH' && v.spine));
const run = (spec, doc = xml, render) => diagramProperties(spec, assets)(doc, render);

// Read a node's geometry attribute and replace one coordinate in the XML.
function move(doc, id, attribute, value) {
  const pattern = new RegExp(`(<mxCell id="${id}"[^>]*>\\s*<mxGeometry[^>]*?\\b${attribute}=")[^"]*"`);
  assert.match(doc, pattern);
  return doc.replace(pattern, `$1${value}"`);
}

// Absolute ordering is forced by moving both nodes far apart in their own parent frame.
const forward = move(move(xml, 'checkout', 'x', -3000), 'payments', 'x', 3000);
const forwardY = move(move(xml, 'checkout', 'y', -3000), 'payments', 'y', 3000);
const spec = (extra) => ({ ...drawing, ...extra });

test('no spine leaves the result unchanged', () => {
  const plain = run(drawing);
  assert.deepEqual(run(spec({ spine: [] })), plain);
  assert.deepEqual(run(spec({ spine: ['checkout'] })), plain);
  assert.deepEqual(run(spec({ direction: 'tb' })), plain);
});

test('a spine consistent with the geometry reports nothing', () => {
  const lr = run(spec({ spine: ['checkout', 'payments'], direction: 'lr' }), forward);
  assert.deepEqual(spineIssues(lr), []);
  const tb = run(spec({ spine: ['checkout', 'payments'], direction: 'tb' }), forwardY);
  assert.deepEqual(spineIssues(tb), []);
});

test('a spine step that points backward is reported with id and other', () => {
  const flipped = move(move(xml, 'checkout', 'x', 3000), 'payments', 'x', -3000);
  const result = run(spec({ spine: ['checkout', 'payments'] }), flipped);
  const found = result.violations.filter((v) => v.code === 'SPINE_BACKWARD');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 'payments');
  assert.equal(found[0].other, 'checkout');
  assert.match(found[0].reason, /checkout .* payments .*backward.*left to right/i);
  assert.equal(result.ok, false);
});

test('the top-to-bottom direction checks the y axis', () => {
  const flipped = move(move(xml, 'checkout', 'y', 3000), 'payments', 'y', -3000);
  const result = run(spec({ spine: ['checkout', 'payments'], direction: 'tb' }), flipped);
  const found = result.violations.filter((v) => v.code === 'SPINE_BACKWARD');
  assert.deepEqual(
    found.map((v) => [v.id, v.other]),
    [['payments', 'checkout']],
  );
  assert.match(found[0].reason, /top to bottom/);
  // The same geometry is fine when the view reads left to right and x is ordered.
  const lr = run(spec({ spine: ['checkout', 'payments'], direction: 'lr' }), forward);
  assert.deepEqual(spineIssues(lr), []);
});

test('a spine pair without a main edge is an expectation mismatch', () => {
  const result = run(spec({ spine: ['checkout', 'stripe'] }), forward);
  const found = result.violations.find((v) => v.code === 'EXPECTATION_MISMATCH' && v.spine);
  assert.ok(found, JSON.stringify(result.violations));
  assert.equal(found.id, 'stripe');
  assert.equal(found.other, 'checkout');
  assert.match(found.reason, /no main edge/);
});
