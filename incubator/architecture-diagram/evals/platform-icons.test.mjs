import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileSpine, verifyDiagram } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { sha256 } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { getStyleMap, makeGrid, routeEdges } from '../candidate/architecture-diagram/scripts/ortho-layout.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';

const singleCloudActor = (vendor) => ({
  version: 2,
  view: { title: `${vendor} actor` },
  scopes: [{ id: 'cloud', label: vendor, parent: null, kind: 'cloud', vendor }],
  components: [
    { id: 'user', label: 'User', role: 'actor', inside: null },
    { id: 'app', label: 'App', role: 'workload', inside: 'cloud', icon: null },
  ],
  relationships: [{ id: 'e1', from: 'user', to: 'app', kind: 'main', label: 'calls' }],
  flows: [],
});

test('single-cloud actors get Users icon and multi-cloud actors stay boxes', () => {
  const awsUser = readDiagram(compileSpine(singleCloudActor('AWS')).xml).find((c) => c.id === 'user');
  assert.equal(awsUser.style.shape, 'mxgraph.aws4.users');

  const azureUser = readDiagram(compileSpine(singleCloudActor('Azure')).xml).find((c) => c.id === 'user');
  assert.equal(azureUser.style.image, 'img/lib/azure2/identity/Users.svg');

  const multiCloud = {
    version: 2,
    view: { title: 'Multi-cloud actor' },
    scopes: [
      { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
      { id: 'az', label: 'Azure', parent: null, kind: 'cloud', vendor: 'Azure' },
    ],
    components: [
      { id: 'user', label: 'User', role: 'actor', inside: null },
      { id: 'a1', label: 'AWS App', role: 'workload', inside: 'aws', icon: null },
      { id: 'a2', label: 'Azure App', role: 'workload', inside: 'az', icon: null },
    ],
    relationships: [
      { id: 'e1', from: 'user', to: 'a1', kind: 'main', label: 'calls' },
      { id: 'e2', from: 'user', to: 'a2', kind: 'main', label: 'calls' },
    ],
    flows: [],
  };
  const multiUser = readDiagram(compileSpine(multiCloud).xml).find((c) => c.id === 'user');
  assert.equal(multiUser.style.shape, undefined);
  assert.equal(multiUser.style.image, undefined);
  assert.equal(multiUser.style.rounded, '0');

  const awsGcp = {
    ...multiCloud,
    scopes: [
      { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
      { id: 'gcp', label: 'Google Cloud', parent: null, kind: 'cloud', vendor: 'Google Cloud' },
    ],
    components: multiCloud.components.map((c) => (c.inside === 'az' ? { ...c, inside: 'gcp' } : c)),
  };
  const awsGcpUser = readDiagram(compileSpine(awsGcp).xml).find((c) => c.id === 'user');
  assert.equal(awsGcpUser.style.shape, undefined);
  assert.equal(awsGcpUser.style.image, undefined);
  assert.equal(awsGcpUser.style.rounded, '0');
});

test('workloads in Lambda, Function Apps, and App Services get host icons while Kubernetes stays boxes', () => {
  const compileHost = (vendor, icon) => {
    const spec = {
      version: 2,
      view: { title: `Host ${icon}` },
      scopes: [{ id: 'host', label: icon, parent: null, kind: 'cluster', vendor, icon }],
      components: [
        { id: 'w', label: 'Handler', role: 'workload', inside: 'host', icon: null },
        { id: 'db', label: 'Store', role: 'data', inside: null, icon: null },
      ],
      relationships: [{ id: 'e1', from: 'w', to: 'db', kind: 'main', label: 'writes' }],
      flows: [],
    };
    return readDiagram(compileSpine(spec).xml).find((c) => c.id === 'w');
  };

  assert.equal(compileHost('AWS', 'Lambda').style.resIcon, 'mxgraph.aws4.lambda');
  assert.equal(compileHost('Azure', 'Function Apps').style.image, 'img/lib/azure2/compute/Function_Apps.svg');
  assert.equal(compileHost('Azure', 'App Services').style.image, 'img/lib/azure2/compute/App_Services.svg');

  const k8s = compileHost('Kubernetes', 'Kubernetes');
  assert.equal(k8s.style.shape, undefined);
  assert.equal(k8s.style.image, undefined);
  assert.equal(k8s.style.vendorIcon, undefined);
  assert.equal(k8s.style.rounded, '0');
});

test('redrawnWithPlatformIcons reverts an icon back to a box when keeping it would add a crossing or bend', () => {
  const spec = {
    version: 2,
    view: { title: 'Revert icon', spine: ['u', 'gw', 'fn', 'db'] },
    scopes: [
      { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
      { id: 'lam', label: 'Lambda', parent: 'aws', kind: 'cluster', vendor: 'AWS', icon: 'Lambda' },
    ],
    components: [
      { id: 'u', label: 'Customer with a longer caption line', role: 'actor', inside: null },
      { id: 'gw', label: 'API Gateway', role: 'entry', inside: 'aws', vendor: 'AWS', icon: 'API Gateway' },
      { id: 'fn', label: 'Order processor service function', role: 'workload', inside: 'lam', icon: null },
      { id: 'db', label: 'DynamoDB', role: 'data', inside: 'aws', vendor: 'AWS', icon: 'DynamoDB' },
      { id: 'q', label: 'SQS', role: 'messaging', inside: 'aws', vendor: 'AWS', icon: 'Simple Queue Service' },
      { id: 'mon', label: 'CloudWatch', role: 'operations', inside: 'aws', vendor: 'AWS', icon: 'CloudWatch' },
    ],
    relationships: [
      { id: 'r1', from: 'u', to: 'gw', kind: 'main', label: 'request' },
      { id: 'r2', from: 'gw', to: 'fn', kind: 'main', label: 'invoke' },
      { id: 'r3', from: 'fn', to: 'db', kind: 'main', label: 'save' },
      { id: 'r4', from: 'fn', to: 'q', kind: 'support', label: 'enqueue' },
      { id: 'r5', from: 'u', to: 'q', kind: 'support', label: 'poll' },
      { id: 'r6', from: 'fn', to: 'mon', kind: 'support', label: 'logs' },
      { id: 'r7', from: 'gw', to: 'mon', kind: 'support', label: 'logs' },
    ],
    flows: [],
  };

  const result = compileSpine(spec);
  assert.ok(result.keptBoxes.length > 0);
  const cells = readDiagram(result.xml);
  for (const id of result.keptBoxes) {
    const cell = cells.find((c) => c.id === id);
    assert.equal(cell.style.shape, undefined);
    assert.equal(cell.style.image, undefined);
    assert.equal(cell.style.rounded, '0');
  }
});

test('input order and ID renaming yield the same icon or box outcome', () => {
  const base = {
    version: 2,
    view: { title: 'Order independence' },
    scopes: [
      { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
      { id: 'lam', label: 'Lambda', parent: 'aws', kind: 'cluster', vendor: 'AWS', icon: 'Lambda' },
      { id: 'k8s', label: 'Kubernetes', parent: 'aws', kind: 'cluster', vendor: 'Kubernetes', icon: 'Kubernetes' },
    ],
    components: [
      { id: 'u', label: 'User', role: 'actor', inside: null },
      { id: 'fn', label: 'Worker', role: 'workload', inside: 'lam', icon: null },
      { id: 'pod', label: 'Pod', role: 'workload', inside: 'k8s', icon: null },
      { id: 'db', label: 'Database', role: 'data', inside: 'aws', icon: null },
    ],
    relationships: [
      { id: 'e1', from: 'u', to: 'fn', kind: 'main', label: 'call' },
      { id: 'e2', from: 'fn', to: 'pod', kind: 'main', label: 'forward' },
      { id: 'e3', from: 'pod', to: 'db', kind: 'main', label: 'write' },
    ],
    flows: [],
  };

  const iconOutcome = (spec, mapId = (x) => x) => {
    const cells = readDiagram(compileSpine(spec).xml);
    return Object.fromEntries(
      spec.components.map((c) => {
        const cell = cells.find((x) => x.id === c.id);
        return [mapId(c.id), Boolean(cell.style.shape || cell.style.image)];
      }),
    );
  };

  const reversed = {
    ...base,
    scopes: [...base.scopes].reverse(),
    components: [...base.components].reverse(),
    relationships: [...base.relationships].reverse(),
  };

  const idMap = {
    aws: 'z_cloud',
    lam: 'a_lam',
    k8s: 'm_k8s',
    u: 'z_user',
    fn: 'a_fn',
    pod: 'm_pod',
    db: 'b_db',
    e1: 'r_1',
    e2: 'r_2',
    e3: 'r_3',
  };
  const backMap = Object.fromEntries(Object.entries(idMap).map(([k, v]) => [v, k]));
  const renamed = {
    ...base,
    scopes: base.scopes.map((s) => ({ ...s, id: idMap[s.id], parent: s.parent ? idMap[s.parent] : null })),
    components: base.components.map((c) => ({ ...c, id: idMap[c.id], inside: c.inside ? idMap[c.inside] : null })),
    relationships: base.relationships.map((r) => ({
      ...r,
      id: idMap[r.id],
      from: idMap[r.from],
      to: idMap[r.to],
    })),
  };

  const expected = { u: true, fn: true, pod: false, db: false };
  assert.deepEqual(iconOutcome(base), expected);
  assert.deepEqual(iconOutcome(reversed), expected);
  assert.deepEqual(
    iconOutcome(renamed, (id) => backMap[id]),
    expected,
  );
});

test('compileSpine inspect fallback passes candidate to confirm and redraws with platform icons', () => {
  const spec = {
    version: 2,
    view: { title: 'Inspect fallback' },
    scopes: [
      { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
      { id: 'lam', label: 'Lambda', parent: 'aws', kind: 'cluster', vendor: 'AWS', icon: 'Lambda' },
    ],
    components: [
      { id: 'u', label: 'User', role: 'actor', inside: null },
      { id: 'fn', label: 'Handler', role: 'workload', inside: 'lam', icon: null },
      { id: 'db', label: 'DynamoDB', role: 'data', inside: 'aws', vendor: 'AWS', icon: 'DynamoDB' },
    ],
    relationships: [
      { id: 'e1', from: 'u', to: 'fn', kind: 'main', label: 'invoke' },
      { id: 'e2', from: 'fn', to: 'db', kind: 'main', label: 'store' },
    ],
    flows: [],
  };

  const offered = [];
  const result = compileSpine(spec, {
    inspect: (xml) => {
      offered.push(xml);
      if (offered.length <= 2) return { xml: xml.replace(/<mxCell[^>]*edge="1"[\s\S]*?<\/mxCell>/g, '') };
      return { xml };
    },
  });

  assert.equal(offered.length, 3);
  assert.equal(result.properties.ok, true);
  assert.equal(result.xml, offered[2]);
  const cells = readDiagram(result.xml);
  assert.equal(cells.find((c) => c.id === 'u').style.shape, 'mxgraph.aws4.users');
  assert.equal(cells.find((c) => c.id === 'fn').style.resIcon, 'mxgraph.aws4.lambda');
});

test('routeEdges uses levelSide even slots when redrawn and offers WALL_RAIL ports beside endpoints on boundaries', () => {
  const absBoxLevel = new Map([
    ['a', { x: 40, y: 100, w: 80, h: 64 }],
    ['b', { x: 240, y: 100, w: 80, h: 64 }],
  ]);
  const levelRoutes = routeEdges(
    {
      redrawn: true,
      edges: [
        { id: 'e1', from: 'a', to: 'b', kind: 'main' },
        { id: 'e2', from: 'a', to: 'b', kind: 'support' },
      ],
    },
    {
      absBox: absBoxLevel,
      nodes: [
        { id: 'a', capH: 0 },
        { id: 'b', capH: 0 },
      ],
      boundaries: [],
    },
    {},
    makeGrid(16),
  );
  assert.deepEqual(
    levelRoutes
      .map((r) => {
        const s = getStyleMap(r.style);
        return [Number(s.exitX), Number(s.exitY), Number(s.entryX), Number(s.entryY)];
      })
      .sort((p, q) => p[1] - q[1]),
    [
      [1, 0.3, 0, 0.3],
      [1, 0.7, 0, 0.7],
    ],
  );

  const absBoxWall = new Map([
    ['zone', { x: 40, y: 0, w: 160, h: 400 }],
    ['member', { x: 80, y: 180, w: 60, h: 40 }],
    ['ext', { x: 300, y: 180, w: 64, h: 40 }],
    ['blocker', { x: 232, y: 180, w: 40, h: 40 }],
  ]);
  const wallRoutes = routeEdges(
    {
      edges: [{ id: 'z1', from: 'zone', to: 'ext', kind: 'main' }],
    },
    {
      absBox: absBoxWall,
      nodes: [
        { id: 'member', boundary: 'zone', capH: 0 },
        { id: 'ext', capH: 0 },
        { id: 'blocker', capH: 0 },
      ],
      boundaries: [
        {
          id: 'zone',
          parent: null,
          labelHtml: 'Zone',
          fontSize: 14,
          spacingLeft: 8,
          style: 'rounded=0;container=1;',
          marker: null,
        },
      ],
    },
    {},
    makeGrid(16),
  );
  assert.equal(wallRoutes.length, 1);
  const exitY = wallRoutes[0].route[0].y;
  assert.ok(
    Math.abs(exitY - (180 - 24)) < 1 || Math.abs(exitY - (180 + 40 + 24)) < 1,
    `expected boundary exit near WALL_RAIL beside ext, got y=${exitY}`,
  );
});

const revertIconSpec = () => ({
  version: 2,
  view: { title: 'Revert icon', spine: ['u', 'gw', 'fn', 'db'] },
  scopes: [
    { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
    { id: 'lam', label: 'Lambda', parent: 'aws', kind: 'cluster', vendor: 'AWS', icon: 'Lambda' },
  ],
  components: [
    { id: 'u', label: 'Customer with a longer caption line', role: 'actor', inside: null },
    { id: 'gw', label: 'API Gateway', role: 'entry', inside: 'aws', vendor: 'AWS', icon: 'API Gateway' },
    { id: 'fn', label: 'Order processor service function', role: 'workload', inside: 'lam', icon: null },
    { id: 'db', label: 'DynamoDB', role: 'data', inside: 'aws', vendor: 'AWS', icon: 'DynamoDB' },
    { id: 'q', label: 'SQS', role: 'messaging', inside: 'aws', vendor: 'AWS', icon: 'Simple Queue Service' },
    { id: 'mon', label: 'CloudWatch', role: 'operations', inside: 'aws', vendor: 'AWS', icon: 'CloudWatch' },
  ],
  relationships: [
    { id: 'r1', from: 'u', to: 'gw', kind: 'main', label: 'request' },
    { id: 'r2', from: 'gw', to: 'fn', kind: 'main', label: 'invoke' },
    { id: 'r3', from: 'fn', to: 'db', kind: 'main', label: 'save' },
    { id: 'r4', from: 'fn', to: 'q', kind: 'support', label: 'enqueue' },
    { id: 'r5', from: 'u', to: 'q', kind: 'support', label: 'poll' },
    { id: 'r6', from: 'fn', to: 'mon', kind: 'support', label: 'logs' },
    { id: 'r7', from: 'gw', to: 'mon', kind: 'support', label: 'logs' },
  ],
  flows: [],
});

test('verifyDiagram accepts platform icons and kept boxes, and rejects injected unrelated icons', () => {
  const iconSpec = singleCloudActor('AWS');
  const iconCompiled = compileSpine(iconSpec);
  assert.equal(verifyDiagram(iconSpec, iconCompiled.xml).ok, true);
  assert.equal(verifyDiagram(iconSpec, iconCompiled.xml.replace('mxgraph.aws4.users', 'mxgraph.aws4.s3')).ok, false);

  const keptSpec = revertIconSpec();
  const keptCompiled = compileSpine(keptSpec);
  assert.ok(keptCompiled.keptBoxes.length > 0);
  assert.equal(verifyDiagram(keptSpec, keptCompiled.xml).ok, true);

  const keptId = keptCompiled.keptBoxes[0];
  const tampered = keptCompiled.xml.replace(
    new RegExp(`(<mxCell id="${keptId}"[^>]*style=")([^"]*)(")`),
    '$1shape=mxgraph.aws4.s3;$2$3',
  );
  const report = verifyDiagram(keptSpec, tampered);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => e.includes('icon differs from the seed')));
});

test('compileSpine inspect succeeds with keptBoxes and confirmRedrawn preserves rendered: true', () => {
  const keptSpec = revertIconSpec();
  const keptResult = compileSpine(keptSpec, { inspect: (xml) => ({ xml }) });
  assert.ok(keptResult.keptBoxes.length > 0);
  assert.equal(keptResult.properties.ok, true);

  const fallbackSpec = {
    version: 2,
    view: { title: 'Confirm redrawn render' },
    scopes: [
      { id: 'aws', label: 'AWS', parent: null, kind: 'cloud', vendor: 'AWS' },
      { id: 'lam', label: 'Lambda', parent: 'aws', kind: 'cluster', vendor: 'AWS', icon: 'Lambda' },
    ],
    components: [
      { id: 'u', label: 'User', role: 'actor', inside: null },
      { id: 'fn', label: 'Handler', role: 'workload', inside: 'lam', icon: null },
      { id: 'db', label: 'DynamoDB', role: 'data', inside: 'aws', vendor: 'AWS', icon: 'DynamoDB' },
    ],
    relationships: [
      { id: 'e1', from: 'u', to: 'fn', kind: 'main', label: 'invoke' },
      { id: 'e2', from: 'fn', to: 'db', kind: 'main', label: 'store' },
    ],
    flows: [],
  };

  const buildRender = (xml) => {
    const { byId, boxes } = absolute(readDiagram(xml));
    const ids = [
      ...fallbackSpec.scopes.map((s) => s.id),
      ...fallbackSpec.components.map((c) => c.id),
      ...fallbackSpec.relationships.map((r) => r.id),
    ];
    const metrics = ids.map((id, idx) => {
      const cell = byId.get(id);
      const bounds = boxes.get(id);
      return {
        id,
        bounds,
        text: bounds ? { x: bounds.x, y: bounds.y, w: 2, h: 2 } : { x: -10 * (idx + 1), y: -10, w: 2, h: 2 },
        parent: cell.parent,
        source: cell.source,
        target: cell.target,
        points: cell.edge && edgeRoute(cell, boxes),
      };
    });
    return { input_sha256: sha256(xml), metrics };
  };

  const offered = [];
  const result = compileSpine(fallbackSpec, {
    inspect: (xml) => {
      offered.push(xml);
      if (offered.length <= 3) return { xml: xml.replace(/<mxCell[^>]*edge="1"[\s\S]*?<\/mxCell>/g, '') };
      return { xml, render: buildRender(xml) };
    },
  });

  assert.equal(offered.length, 4);
  assert.equal(result.properties.ok, true);
  assert.equal(result.properties.rendered, true);
  assert.equal(result.xml, offered[3]);
});

test('tied revert order produces the same keptBoxes when component order is shuffled', () => {
  const base = revertIconSpec();
  const shuffled = {
    ...base,
    scopes: [...base.scopes].reverse(),
    components: [...base.components].reverse(),
    relationships: [...base.relationships].reverse(),
  };
  assert.deepEqual(compileSpine(shuffled).keptBoxes, compileSpine(base).keptBoxes);
});

test('levelSide when dx === 0 or obstructed does not throw RouteConflict', () => {
  const baseNodes = [
    { id: 'a', capH: 0 },
    { id: 'b', capH: 0 },
  ];
  const twoEdges = [
    { id: 'e1', from: 'a', to: 'b', kind: 'main' },
    { id: 'e2', from: 'a', to: 'b', kind: 'support' },
  ];

  const zeroDxBoxes = new Map([
    ['a', { x: 100, y: 100, w: 80, h: 64 }],
    ['b', { x: 100, y: 100, w: 80, h: 64 }],
  ]);
  const zeroDxRoutes = routeEdges(
    { redrawn: true, edges: twoEdges },
    { absBox: zeroDxBoxes, nodes: baseNodes, boundaries: [] },
    {},
    makeGrid(16),
    { strict: true },
  );
  assert.equal(zeroDxRoutes.length, 2);

  const blockedBoxes = new Map([
    ['a', { x: 40, y: 100, w: 80, h: 64 }],
    ['b', { x: 240, y: 100, w: 80, h: 64 }],
    ['blocker', { x: 124, y: 90, w: 20, h: 84 }],
  ]);
  const blockedRoutes = routeEdges(
    { redrawn: true, edges: twoEdges },
    {
      absBox: blockedBoxes,
      nodes: [...baseNodes, { id: 'blocker', capH: 0 }],
      boundaries: [],
    },
    {},
    makeGrid(16),
    { strict: true },
  );
  assert.equal(blockedRoutes.length, 2);
});
