import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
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
import { makeGrid, routeEdges } from '../candidate/architecture-diagram/scripts/ortho-layout.mjs';
import { createSuite } from './suite.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const catalog = JSON.parse(read('../candidate/architecture-diagram/assets/catalog.json'));
const vendorIcons = loadVendorIcons(
  new URL('../candidate/architecture-diagram/assets/vendor-icons.json', import.meta.url),
);
const usableEntries = iconEntries(catalog, vendorIcons).filter((e) => e.usable);

test('a route that reaches a boundary grid line does not pass through an unrelated region', () => {
  const spec = JSON.parse(read('./fixtures/boundary-endpoint.spec.json'));
  assert.equal(validateSpec(spec, usableEntries).ok, true);
  const report = checkLayout(compileSpine(spec).xml);
  assert.deepEqual(
    report.checks.filter((message) => /Connector e5 passes through (eu|eu-vpc),/.test(message)),
    [],
  );
});

test('validation rejects an empty or incorrectly nested seed', () => {
  assert.ok(
    validateSpec({ spec_fields: { nodes: [{ id: 'a', cell: [0, 0] }] } }, usableEntries).errors.some(
      (e) => e.code === 'EMPTY_NODES',
    ),
  );
});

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
  const node = { id: 'queue', label: 'Orders', vendor: queue.match.vendor, iconTitle: queue.match.title, cell: [0, 0] };
  const { xml } = compileSpine({ title: 'Orders', nodes: [node], edges: [] });
  const box = readDiagram(xml).find(({ id }) => id === 'queue');
  assert.equal(box.value, 'Orders');
  assert.equal(box.style.shape, 'mxgraph.aws4.resourceIcon');
  assert.equal(box.style.resIcon, 'mxgraph.aws4.sqs');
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
      { id: 'staff', label: 'Employees', boundary: 'sub', cell: [0, 1] },
      { id: 'dev', label: 'Developers', boundary: 'aks', cell: [1, 0] },
      { id: 'ext', label: 'Customers', boundary: null, cell: [-1, 1] },
      { id: 'app', label: 'Web App', boundary: 'sub', cell: [1, 1] },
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

test('compileSpine keeps sibling boundaries, nested members and root actors apart', () => {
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
      { id: 'shopper', label: 'Shopper', boundary: null, cell: [0, 1] },
      {
        id: 'github',
        label: 'GitHub Actions',
        boundary: null,
        vendor: 'GitHub',
        iconTitle: 'GitHub Actions',
        cell: [0, 0],
      },
      { id: 'r53', label: 'Route 53', boundary: 'aws', vendor: 'AWS', iconTitle: 'Route 53', cell: [1, 0] },
      { id: 'cf', label: 'CloudFront', boundary: 'aws', vendor: 'AWS', iconTitle: 'CloudFront', cell: [1, 1] },
      {
        id: 'alb1',
        label: 'ALB Primary',
        boundary: 'primary-vpc',
        vendor: 'AWS',
        iconTitle: 'Application Load Balancer',
        cell: [2, 1],
      },
      { id: 'app1', label: 'Storefront', boundary: 'primary-vpc', cell: [3, 1] },
      {
        id: 'alb2',
        label: 'ALB Standby',
        boundary: 'standby-vpc',
        vendor: 'AWS',
        iconTitle: 'Application Load Balancer',
        cell: [2, 4],
      },
      { id: 'app2', label: 'Standby Stack', boundary: 'standby-vpc', cell: [3, 4] },
      { id: 'worker', label: 'Fulfilment worker', boundary: 'primary-vpc', cell: [3, 2] },
      {
        id: 'eb',
        label: 'EventBridge',
        boundary: 'aws',
        vendor: 'AWS',
        iconTitle: 'EventBridge',
        cell: [4, 2],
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

test('validateSpec names cells that break the grid contract', () => {
  const spec = {
    title: 'Cells',
    boundaries: [
      { id: 'a', label: 'Network A', parent: null, kind: 'logical', level: 'major' },
      { id: 'b', label: 'Network B', parent: null, kind: 'logical', level: 'major' },
      { id: 'empty', label: 'Empty', parent: null, kind: 'logical', level: 'major' },
    ],
    nodes: [
      { id: 'a1', label: 'A one', boundary: 'a', cell: [0, 0] },
      { id: 'a2', label: 'A two', boundary: 'a', cell: [2, 0] },
      { id: 'out', label: 'Outside', boundary: null, cell: [1, 0] },
      { id: 'b1', label: 'B one', boundary: 'b', cell: [1, 1] },
      { id: 'b2', label: 'B two', boundary: 'b', cell: [1, -1] },
      { id: 'twin', label: 'Twin', boundary: null, cell: [1, 0] },
      { id: 'nocell', label: 'No cell', boundary: null },
    ],
    edges: [],
  };
  const codes = validateSpec(spec, usableEntries).errors.map(({ code, id, node, other }) => [code, id, node ?? other]);
  assert.deepEqual(
    codes.filter(([code]) => /CELL|BOUNDARY_(NOT|OVERLAP)|EMPTY/.test(code)),
    [
      ['DUPLICATE_CELL', 'twin', 'out'],
      ['INVALID_CELL', 'nocell', undefined],
      ['BOUNDARY_NOT_RECTANGLE', 'a', 'out'],
      ['BOUNDARY_NOT_RECTANGLE', 'a', 'twin'],
      ['BOUNDARY_NOT_RECTANGLE', 'b', 'out'],
      ['BOUNDARY_NOT_RECTANGLE', 'b', 'twin'],
      ['EMPTY_BOUNDARY', 'empty', undefined],
      ['BOUNDARY_OVERLAP', 'a', 'b'],
    ],
  );
});

test('compact spacing keeps every dashed connector long enough to show its dashes', () => {
  const spec = {
    title: 'Dashed links next to a boundary',
    boundaries: [{ id: 'region', label: 'Region', parent: null, kind: 'logical', level: 'major' }],
    nodes: [
      { id: 'tool', label: 'Provisioning tool with a long caption', boundary: null, cell: [0, 1] },
      { id: 'api', label: 'API', boundary: 'region', cell: [1, 1] },
      { id: 'db', label: 'Database', boundary: 'region', cell: [2, 1] },
      { id: 'metrics', label: 'Metrics', boundary: null, cell: [1, 2] },
      { id: 'logs', label: 'Logs', boundary: 'region', cell: [2, 0] },
    ],
    edges: [
      { id: 'manage', from: 'tool', to: 'region', kind: 'support', label: 'manage' },
      { id: 'query', from: 'api', to: 'db', kind: 'main', label: 'query' },
      { id: 'scrape', from: 'region', to: 'metrics', kind: 'support', label: 'metrics' },
      { id: 'ship', from: 'db', to: 'logs', kind: 'support' },
    ],
    key: [
      { kind: 'main', label: 'Solid: request' },
      { kind: 'support', label: 'Dashed: operations' },
    ],
  };
  const { errors, checks } = checkLayout(compileSpine(spec).xml);
  assert.deepEqual(errors, []);
  assert.deepEqual(
    checks.filter((check) => check.startsWith('Dashed connector')),
    [],
  );
});

test('compact spacing keeps outlines apart and wide titles off the next column', () => {
  const gap = (a, b) => b.x - (a.x + a.w);
  const siblings = absolute(
    readDiagram(
      compileSpine({
        title: 'Siblings',
        boundaries: [
          { id: 'r', label: 'R', parent: null, kind: 'logical', level: 'major' },
          { id: 's', label: 'S', parent: null, kind: 'logical', level: 'major' },
        ],
        nodes: [
          { id: 'a', label: 'A', boundary: 'r', cell: [0, 0] },
          { id: 'b', label: 'B', boundary: 's', cell: [1, 0] },
        ],
        edges: [],
      }).xml,
    ),
  ).boxes;
  assert.ok(gap(siblings.get('r'), siblings.get('s')) >= 16);

  const titled = compileSpine({
    title: 'Wide title',
    boundaries: [
      {
        id: 'acct',
        label: 'Production account for the payments platform team',
        parent: null,
        kind: 'logical',
        level: 'major',
      },
    ],
    nodes: [
      { id: 'a', label: 'A', boundary: 'acct', cell: [0, 0] },
      { id: 'b', label: 'B', boundary: 'acct', cell: [1, 0] },
      { id: 'c', label: 'C', boundary: null, cell: [2, 0] },
    ],
    edges: [{ id: 'e', from: 'b', to: 'c', kind: 'main' }],
  }).xml;
  const boxes = absolute(readDiagram(titled)).boxes;
  assert.ok(gap(boxes.get('acct'), boxes.get('c')) >= 16);
  assert.deepEqual(checkLayout(titled).errors, []);
});

test('the code carries no comments; reasons belong in names, tests or research note 0012', () => {
  const found = ['../candidate/architecture-diagram/scripts/', './'].flatMap((folder) => {
    const url = new URL(folder, import.meta.url);
    return readdirSync(url)
      .filter((file) => file.endsWith('.mjs'))
      .flatMap((file) =>
        readFileSync(new URL(file, url), 'utf8')
          .split('\n')
          .flatMap((line, i) =>
            /^\s*(?:\/\/|\/\*)|[;,{})\]]\s+\/\/ /.test(line) && !line.includes('biome-ignore')
              ? [`${file}:${i + 1}`]
              : [],
          ),
      );
  });
  assert.deepEqual(found, []);
});
