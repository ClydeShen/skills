import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkLayout } from '../candidate/architecture-diagram/scripts/check-layout.mjs';
import { compileSpine, validateSpec } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { routeContact } from '../candidate/architecture-diagram/scripts/crossings.mjs';
import { absolute, overlaps, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { batchResolveIcons, findIcons } from '../candidate/architecture-diagram/scripts/find-icon.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { optimizePlacement } from '../candidate/architecture-diagram/scripts/optimize-placement.mjs';
import { makeGrid, routeEdges } from '../candidate/architecture-diagram/scripts/ortho-layout.mjs';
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

test('batch lookup resolves provider aliases without borrowing artwork across providers', () => {
  const [scoped, ambiguous, brand, unavailable] = [
    batchResolveIcons(usableEntries, ['Azure OpenAI'])[0],
    batchResolveIcons(usableEntries, ['OpenAI'])[0],
    batchResolveIcons(usableEntries, ['OpenAI'], { vendor: 'OpenAI' })[0],
    batchResolveIcons(usableEntries, ['Azure OpenAI'], { vendor: 'AWS' })[0],
  ];
  assert.equal(scoped.match.vendor, 'Azure');
  assert.equal(scoped.match.title, 'OpenAI');
  assert.equal(ambiguous.match, null);
  assert.equal(brand.match.vendor, 'OpenAI');
  assert.equal(unavailable.match, null);
  assert.ok(!unavailable.did_you_mean.includes('OpenAI'));
  const [fabric] = batchResolveIcons(usableEntries, ['Microsoft Fabric']);
  assert.equal(fabric.match.vendor, 'Microsoft Fabric');
  const [azure] = batchResolveIcons(usableEntries, ['Azure'], { boundary: true });
  assert.equal(azure.match.title, 'Microsoft Azure');

  const [queue] = batchResolveIcons(usableEntries, ['Amazon SQS'], { vendor: 'AWS' });
  const node = { id: 'queue', label: 'Orders', vendor: queue.match.vendor, iconTitle: queue.match.title };
  const { xml } = compileSpine({ title: 'Orders', nodes: [node], edges: [] });
  const box = readDiagram(xml).find(({ id }) => id === 'queue');
  assert.equal(box.value, 'Orders');
  assert.equal(box.style.shape, 'mxgraph.aws4.resourceIcon');
  assert.equal(box.style.resIcon, 'mxgraph.aws4.sqs');
});

test('placement search moves supporting nodes to clear crossings and keeps the main flow in place', () => {
  const placed = [
    ['m0', 'spine', 0],
    ['m1', 'spine', 1],
    ['m2', 'spine', 2],
    ['m3', 'spine', 3],
    ['s0', 'lower', 0],
    ['s1', 'upper', 0],
    ['s2', 'upper', 1],
  ];
  const links = ['m0-m1', 'm1-m2', 'm2-m3', 's0-m1', 's1-m0', 's1-m2', 's2-m3', 's2-m0'];
  const spec = {
    title: 'Placement',
    nodes: placed.map(([id, lane, col]) => ({ id, label: id, boundary: null, lane, col })),
    edges: links.map((link) => {
      const [from, to] = link.split('-');
      return { id: link, from, to, kind: from.startsWith('m') ? 'main' : 'support' };
    }),
    key: [
      { kind: 'main', label: 'Solid: request' },
      { kind: 'support', label: 'Dashed: support' },
    ],
  };
  const result = optimizePlacement(spec, compileSpine, { trials: 12 });
  assert.ok(result.before.crossings >= 1);
  assert.equal(result.after.crossings, 0);
  assert.ok(result.after.collisions <= result.before.collisions);
  assert.ok(result.after.errors <= result.before.errors);
  assert.ok(result.after.area <= result.before.area * 1.1);
  const fixed = ({ nodes, ...rest }) => ({
    ...rest,
    nodes: nodes.map(({ id, lane, col, ...node }) =>
      id.startsWith('m') ? { id, lane, col, ...node } : { id, ...node },
    ),
  });
  assert.deepEqual(fixed(result.spec), fixed(spec));
});

test('a committed connector can be rerouted to avoid an intersection with a later connector', () => {
  const absBox = new Map(
    [10, 2, 1, 3, 7, 9].map((slot, i) => [
      `n${i}`,
      { x: 40 + (slot % 4) * 156, y: 56 + Math.floor(slot / 4) * 112, w: 80, h: 56 },
    ]),
  );
  const nodes = [...absBox.keys()].map((id) => ({ id, capH: 0 }));
  const edges = [
    { id: 'e0', from: 'n0', to: 'n5', kind: 'main' },
    { id: 'e1', from: 'n2', to: 'n3', kind: 'main' },
    { id: 'e2', from: 'n5', to: 'n0', kind: 'main' },
    { id: 'e3', from: 'n2', to: 'n4', kind: 'main' },
    { id: 'e4', from: 'n0', to: 'n2', kind: 'main' },
  ];
  const routes = routeEdges({ edges }, { absBox, nodes, boundaries: [] }, {}, makeGrid(16));
  assert.deepEqual(
    routes.flatMap((a, i) => routes.slice(i + 1).filter((b) => routeContact(a.route, b.route).crossed)),
    [],
  );
  assert.deepEqual(
    new Map(routes.map(({ id, from, to }) => [id, [from, to]])),
    new Map(edges.map(({ id, from, to }) => [id, [from, to]])),
  );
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

test('an external service connected below the spine does not cross the primary flow', () => {
  const spec = {
    title: 'Order processing and alert delivery',
    boundaries: [{ id: 'platform', label: 'Order platform', kind: 'logical', level: 'major', parent: null }],
    nodes: [
      { id: 'intake', label: 'Order intake', boundary: 'platform', lane: 'spine', col: 0 },
      { id: 'dispatch', label: 'Order dispatcher', boundary: 'platform', lane: 'spine', col: 1 },
      { id: 'store', label: 'Order store', boundary: 'platform', lane: 'spine', col: 2 },
      { id: 'audit', label: 'Audit policy', boundary: 'platform', lane: 'upper', col: 1 },
      { id: 'alerts', label: 'Alert publisher', boundary: 'platform', lane: 'lower', col: 1 },
      { id: 'vendor', label: 'Notification provider', boundary: null, lane: 'spine', col: 1 },
    ],
    edges: [
      { id: 'submit', from: 'intake', to: 'dispatch', kind: 'main', label: 'Submit' },
      { id: 'save', from: 'dispatch', to: 'store', kind: 'main', label: 'Save' },
      { id: 'policy', from: 'audit', to: 'dispatch', kind: 'support', label: 'Policy' },
      { id: 'publish', from: 'dispatch', to: 'alerts', kind: 'support', label: 'Publish' },
      { id: 'deliver', from: 'alerts', to: 'vendor', kind: 'support', label: 'Deliver' },
    ],
    key: [
      { kind: 'main', label: 'Solid: order flow' },
      { kind: 'support', label: 'Dashed: policy and alerts' },
    ],
  };
  const { xml } = compileSpine(spec);
  const { errors, checks } = checkLayout(xml);
  assert.deepEqual(errors, []);
  assert.deepEqual(
    checks.filter((check) => /\bdeliver\b.*\bcross\b/.test(check)),
    [],
  );
  assert.ok(!checks.some((check) => check.startsWith('Dashed connector deliver ')));
  const { boxes } = absolute(readDiagram(xml));
  const platform = boxes.get('platform');
  assert.ok(boxes.get('vendor').y > platform.y + platform.h);

  // The upper lane must not move a primary flow below the boundary.
  const primary = compileSpine({
    ...spec,
    nodes: spec.nodes.filter((node) => node.id !== 'alerts'),
    edges: [
      ...spec.edges.filter((edge) => edge.from !== 'alerts' && edge.to !== 'alerts'),
      { id: 'notification-request', from: 'vendor', to: 'dispatch', kind: 'main' },
    ],
  });
  const primaryBoxes = absolute(readDiagram(primary.xml)).boxes;
  assert.ok(primaryBoxes.get('vendor').y < primaryBoxes.get('platform').y);
});

test('spine ordering avoids crossings between short and long column spans', () => {
  const spec = {
    title: 'Layered order paths',
    nodes: [
      { id: 'n0', label: 'Intake', boundary: null, lane: 'spine', col: 0 },
      { id: 'n1', label: 'Gateway', boundary: null, lane: 'spine', col: 0 },
      { id: 'n2', label: 'Client', boundary: null, lane: 'spine', col: 0 },
      { id: 'n3', label: 'Cache', boundary: null, lane: 'spine', col: 1 },
      { id: 'n4', label: 'Worker', boundary: null, lane: 'spine', col: 1 },
      { id: 'n5', label: 'Queue', boundary: null, lane: 'spine', col: 2 },
      { id: 'n6', label: 'Ledger', boundary: null, lane: 'spine', col: 2 },
      { id: 'n7', label: 'Archive', boundary: null, lane: 'spine', col: 3 },
    ],
    edges: [
      { id: 'e0', from: 'n4', to: 'n5', kind: 'main' },
      { id: 'e1', from: 'n1', to: 'n6', kind: 'main' },
      { id: 'e2', from: 'n3', to: 'n5', kind: 'main' },
      { id: 'e3', from: 'n1', to: 'n7', kind: 'main' },
      { id: 'e4', from: 'n1', to: 'n4', kind: 'main' },
      { id: 'e5', from: 'n6', to: 'n7', kind: 'main' },
    ],
  };
  for (const columns of [
    [0, 1, 2, 3],
    [0, 3, 4, 5],
  ]) {
    const nodes = spec.nodes.map((node) => ({ ...node, col: columns[node.col] }));
    const { xml } = compileSpine({ ...spec, nodes });
    const { errors, checks } = checkLayout(xml);
    assert.deepEqual(errors, []);
    assert.deepEqual(
      checks.filter((check) => /^Connectors .* cross\./.test(check)),
      [],
    );
  }
});
