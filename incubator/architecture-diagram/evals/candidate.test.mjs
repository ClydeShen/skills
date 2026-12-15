import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkLayout } from '../candidate/architecture-diagram/scripts/check-layout.mjs';
import { compileSpine, validateSpec } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, overlaps, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { findIcons } from '../candidate/architecture-diagram/scripts/find-icon.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { createSuite } from './suite.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const catalog = JSON.parse(read('../candidate/architecture-diagram/assets/catalog.json'));
const vendorIcons = loadVendorIcons(
  new URL('../candidate/architecture-diagram/assets/vendor-icons.json', import.meta.url),
);
const usableEntries = iconEntries(catalog, vendorIcons).filter((e) => e.usable);

test('candidate helpers work from an isolated relocated package with exact, vendor-safe icon lookup', () => {
  const entry = findIcons(catalog, { vendor: 'AWS', title: 'Lambda' });
  assert.equal(entry.length, 1);
  assert.deepEqual(findIcons(catalog, { vendor: 'Azure', id: entry[0].id }), []);
  assert.deepEqual(findIcons(catalog, { vendor: 'AWS', title: 'lambda' }), []);
  const bad = catalog.entries.find((e) => !e.usable);
  assert.deepEqual(findIcons(catalog, { vendor: bad.vendor, id: bad.id }), []);
  assert.throws(() => findIcons(catalog, { vendor: 'AWS', title: 'Lambda', id: entry[0].id }));
  const ambiguous = { entries: [entry[0], { ...entry[0], id: 'another-id' }] };
  assert.equal(findIcons(ambiguous, { vendor: 'AWS', title: 'Lambda' }).length, 2);
  const dir = mkdtempSync(join(tmpdir(), 'architecture-package-'));
  try {
    const moved = join(dir, 'skills', 'diagrams', 'architecture-diagram');
    cpSync(fileURLToPath(new URL('../candidate/architecture-diagram', import.meta.url)), moved, { recursive: true });
    const result = spawnSync(
      process.execPath,
      [join(moved, 'scripts', 'find-icon.mjs'), '--vendor', 'AWS', '--title', 'Lambda'],
      { cwd: dir, encoding: 'utf8' },
    );
    assert.equal(result.status, 0, result.error?.message || result.stderr);
    const { placement, ...match } = JSON.parse(result.stdout).matches[0];
    assert.deepEqual([match], entry);
    assert.deepEqual([placement.width, placement.height, placement.kind], [72, 72, 'symbol']);
    const module = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        'const m = await import(process.argv[1]); console.log(m.upstreamVersion);',
        pathToFileURL(join(moved, 'scripts', 'catalog.mjs')).href,
      ],
      { cwd: dir, encoding: 'utf8' },
    );
    assert.equal(module.status, 0, module.error?.message || module.stderr);
    assert.equal(module.stdout.trim(), catalog.drawio_version);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('clarification evaluation loads the active standard package and its notation', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  const messages = JSON.parse(suite.prompts[0].function({ vars: suite.tests[0].vars }));
  assert.ok(messages[0].content.startsWith(read('../candidate/architecture-diagram/SKILL.md')));
  assert.ok(messages[0].content.includes(read('../candidate/architecture-diagram/references/notation.md')));
  assert.equal(messages[1].content, suite.tests[0].vars.input);
});

test('validateSpec warns with ACTOR_INSIDE_BOUNDARY when actor nodes sit inside deployment boundaries', () => {
  const spec = {
    title: 'Actor check',
    boundaries: [
      {
        id: 'azure',
        label: 'Microsoft Azure',
        parent: null,
        kind: 'cloud',
        vendor: 'Azure',
        iconTitle: 'Microsoft Azure',
        level: 'major',
      },
      {
        id: 'sub',
        label: 'Azure Subscription',
        parent: 'azure',
        kind: 'account',
        vendor: 'Azure',
        iconTitle: 'Subscriptions',
        level: 'minor',
      },
      { id: 'aks', label: 'AKS', parent: 'sub', kind: 'logical', level: 'minor' },
    ],
    nodes: [
      { id: 'staff', label: 'Employees', boundary: 'sub', lane: 'spine', col: 0 },
      { id: 'dev', label: 'Developers', boundary: 'aks', lane: 'upper', col: 1 },
      { id: 'ext', label: 'Customers', boundary: null, lane: 'spine', col: 0 },
      { id: 'app', label: 'Web App', boundary: 'sub', lane: 'spine', col: 1 },
    ],
    edges: [{ id: 'e1', from: 'staff', to: 'app', kind: 'main', label: 'uses' }],
  };
  const report = validateSpec(spec, usableEntries);
  assert.equal(report.ok, true);
  const actorWarnings = report.warnings.filter((w) => w.code === 'ACTOR_INSIDE_BOUNDARY');
  assert.deepEqual(
    actorWarnings.map((w) => w.id),
    ['staff', 'dev'],
  );
  assert.match(
    actorWarnings[0].message,
    /Actor\/person node "staff" \("Employees"\) is placed inside deployment boundary "sub"/,
  );
});

test('compileSpine separates overlapping sibling boundaries, cross-boundary same-col nodes, and root actors', () => {
  const spec = {
    title: 'Overlapping columns test',
    boundaries: [
      {
        id: 'aws',
        label: 'AWS Cloud',
        parent: null,
        kind: 'cloud',
        vendor: 'AWS',
        iconTitle: 'AWS Cloud',
        level: 'major',
      },
      {
        id: 'primary',
        label: 'Region: eu-west-1',
        parent: 'aws',
        kind: 'logical',
        vendor: 'AWS',
        iconTitle: 'Region',
        level: 'major',
      },
      {
        id: 'primary-vpc',
        label: 'Primary VPC',
        parent: 'primary',
        kind: 'network',
        vendor: 'AWS',
        iconTitle: 'VPC',
        level: 'minor',
      },
      {
        id: 'standby',
        label: 'Region: us-east-1',
        parent: 'aws',
        kind: 'logical',
        vendor: 'AWS',
        iconTitle: 'Region',
        level: 'major',
      },
      {
        id: 'standby-vpc',
        label: 'Standby VPC',
        parent: 'standby',
        kind: 'network',
        vendor: 'AWS',
        iconTitle: 'VPC',
        level: 'minor',
      },
    ],
    nodes: [
      { id: 'shopper', label: 'Shopper', boundary: null, lane: 'spine', col: 0 },
      {
        id: 'github',
        label: 'GitHub Actions',
        boundary: null,
        vendor: 'GitHub',
        iconTitle: 'GitHub Actions',
        lane: 'upper',
        col: 0,
      },
      { id: 'r53', label: 'Route 53', boundary: 'aws', vendor: 'AWS', iconTitle: 'Route 53', lane: 'upper', col: 0 },
      { id: 'cf', label: 'CloudFront', boundary: 'aws', vendor: 'AWS', iconTitle: 'CloudFront', lane: 'spine', col: 1 },
      {
        id: 'alb1',
        label: 'ALB Primary',
        boundary: 'primary-vpc',
        vendor: 'AWS',
        iconTitle: 'Application Load Balancer',
        lane: 'spine',
        col: 2,
      },
      { id: 'app1', label: 'Storefront', boundary: 'primary-vpc', lane: 'spine', col: 3 },
      {
        id: 'alb2',
        label: 'ALB Standby',
        boundary: 'standby-vpc',
        vendor: 'AWS',
        iconTitle: 'Application Load Balancer',
        lane: 'spine',
        col: 2,
      },
      { id: 'app2', label: 'Standby Stack', boundary: 'standby-vpc', lane: 'spine', col: 3 },
      { id: 'worker', label: 'Fulfilment worker', boundary: 'primary-vpc', lane: 'lower', col: 3 },
      {
        id: 'eb',
        label: 'EventBridge',
        boundary: 'aws',
        vendor: 'AWS',
        iconTitle: 'EventBridge',
        lane: 'lower',
        col: 3,
      },
    ],
    edges: [
      { id: 'e1', from: 'shopper', to: 'cf', kind: 'main', label: 'HTTPS' },
      { id: 'e2', from: 'r53', to: 'cf', kind: 'support', label: 'DNS' },
      { id: 'e3', from: 'cf', to: 'alb1', kind: 'main', label: 'active' },
      { id: 'e4', from: 'cf', to: 'alb2', kind: 'support', label: 'failover' },
      { id: 'e5', from: 'alb1', to: 'app1', kind: 'main', label: 'routes' },
      { id: 'e6', from: 'alb2', to: 'app2', kind: 'main', label: 'routes' },
      { id: 'e7', from: 'app1', to: 'eb', kind: 'main', label: 'events' },
      { id: 'e8', from: 'eb', to: 'worker', kind: 'main', label: 'triggers' },
      { id: 'e9', from: 'github', to: 'r53', kind: 'support', label: 'deploy' },
    ],
    key: [
      { kind: 'main', label: 'Solid: request flow' },
      { kind: 'support', label: 'Dashed: control flow' },
    ],
  };

  const { xml } = compileSpine(spec);
  assert.deepEqual(checkLayout(xml).errors, []);
  const { boxes } = absolute(readDiagram(xml));
  assert.equal(overlaps(boxes.get('primary'), boxes.get('standby')), false);
  assert.equal(overlaps(boxes.get('r53'), boxes.get('github')), false);
  assert.equal(overlaps(boxes.get('eb'), boxes.get('worker')), false);
  assert.equal(overlaps(boxes.get('eb'), boxes.get('primary-vpc')), false);
  assert.equal(overlaps(boxes.get('shopper'), boxes.get('aws')), false);
  assert.equal(overlaps(boxes.get('github'), boxes.get('aws')), false);
});
