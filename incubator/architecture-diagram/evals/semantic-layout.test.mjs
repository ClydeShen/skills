import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkLayout } from '../candidate/architecture-diagram/scripts/check-layout.mjs';
import {
  compileSpine,
  getSchemaDoc,
  validateSpec,
  verifyDiagram,
} from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, inside, overlaps, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { iconEntries, loadVendorIcons, sha256 } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { placeAndRoute } from '../candidate/architecture-diagram/scripts/place.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';
import { RouteConflict, routeZones, zoneModel } from '../candidate/architecture-diagram/scripts/zones.mjs';

const catalog = JSON.parse(
  readFileSync(new URL('../candidate/architecture-diagram/assets/catalog.json', import.meta.url)),
);
const entries = iconEntries(catalog, loadVendorIcons()).filter((e) => e.usable);
const node = (id, boundary) => ({ id, label: id, boundary });
const boundary = (id, parent) => ({ id, label: id, parent, kind: 'network' });
const link = (from, to) => ({ id: from + '-' + to, from, to, kind: 'main' });

function seed() {
  return {
    title: 'Two networks',
    boundaries: [boundary('platform', null), boundary('west', 'platform'), boundary('east', 'platform')],
    nodes: [node('client', null), node('api', 'west'), node('data', 'west'), node('service', 'east')],
    edges: [link('client', 'api'), link('api', 'service'), link('api', 'data')],
  };
}

function legacyWebApi() {
  return {
    title: 'Web API on AWS',
    boundaries: [
      { id: 'aws', label: 'AWS Cloud', kind: 'cloud', parent: null, vendor: 'AWS', icon: 'AWS Cloud' },
      { id: 'vpc', label: 'App VPC', kind: 'network', parent: 'aws', vendor: 'AWS', icon: 'VPC' },
    ],
    nodes: [
      { id: 'api', label: 'API Gateway', boundary: 'aws', vendor: 'AWS', icon: 'API Gateway', role: 'entry' },
      { id: 'fn', label: 'Lambda', boundary: 'vpc', vendor: 'AWS', icon: 'Lambda', role: 'service' },
    ],
    edges: [{ id: 'e1', from: 'api', to: 'fn', kind: 'main', step: 1, label: 'invoke' }],
  };
}

test('the public seed has no placement decisions and compiles without mutation', () => {
  const doc = getSchemaDoc();
  assert.doesNotMatch(JSON.stringify(doc), /"cell"|"points"|"exitX"/);
  const spec = doc.example;
  const original = structuredClone(spec);
  assert.deepEqual(validateSpec(spec, entries), { ok: true, errors: [], warnings: [] });
  const result = compileSpine(spec);
  assert.match(result.xml, /mxgraph.aws4/);
  assert.equal(result.xml, compileSpine(spec).xml);
  assert.deepEqual(result.report.errors, []);
  assert.deepEqual(spec, original);
});

test('membership, exclusions, directed hops and exact paths survive global placement and serialization', () => {
  const spec = seed();
  const { xml } = compileSpine(spec);
  const cells = readDiagram(xml);
  const { boxes, byId } = absolute(cells);
  const walls = spec.boundaries.map(({ id }) => ({ id, box: boxes.get(id) }));
  const model = zoneModel(spec);
  assert.deepEqual(model.directPath(spec.edges[0]), [null, 'platform', 'west']);
  assert.deepEqual(model.directPath(spec.edges[1]), ['west', 'platform', 'east']);
  assert.deepEqual(model.directPath(spec.edges[2]), ['west']);
  for (const { id, boundary } of spec.nodes) {
    assert.equal(byId.get(id).parent, boundary ?? '1');
    for (const wall of walls) {
      const member = model.ancestry(boundary).includes(wall.id);
      assert.equal(inside(boxes.get(id), wall.box), member);
      assert.equal(overlaps(boxes.get(id), wall.box), member);
    }
  }
  for (const edge of spec.edges) {
    const cell = byId.get(edge.id);
    assert.equal(cell.source, edge.from);
    assert.equal(cell.target, edge.to);
    assert.deepEqual(routeZones(edgeRoute(cell, boxes), walls), model.directPath(edge));
  }
  assert.deepEqual(checkLayout(xml).errors, []);
  assert.doesNotMatch(xml, /data-zones|data-scope/);
});

test('non-minimal paths require stated evidence and an adjacent, ordered itinerary', () => {
  const spec = seed();
  const edge = spec.edges[2];
  const code = () => validateSpec(spec, entries).errors.map((e) => e.code);
  for (const path of [[], ['west', 'east', 'west'], ['platform'], ['west', 'missing', 'west'], 'west']) {
    edge.zones = path;
    assert.ok(code().includes('INVALID_ZONE_PATH'));
  }
  edge.zones = ['west', 'platform', 'west'];
  assert.ok(code().includes('INVALID_ZONE_PATH'));
  edge.evidence = 'The connection explicitly leaves the west network and returns.';
  assert.deepEqual(code(), []);
  const { xml } = compileSpine(spec);
  const { boxes, byId } = absolute(readDiagram(xml));
  const actual = routeZones(
    edgeRoute(byId.get(edge.id), boxes),
    spec.boundaries.map(({ id }) => ({ id, box: boxes.get(id) })),
  );
  assert.deepEqual(actual, edge.zones);
  assert.deepEqual(checkLayout(xml).errors, []);
  assert.equal(verifyDiagram(spec, xml).ok, true);
  const annotated = xml.replace('id="api-data"', 'id="api-data" data-zones="%5B%22west%22%5D"');
  const original = verifyDiagram(seed(), annotated);
  assert.equal(original.ok, false);
  assert.match(original.errors.join(' '), /api-data: XML expected zones/);
  const violation = original.violations.find((v) => v.code === 'ZONE_PATH');
  assert.deepEqual(violation.expected, ['west']);
  assert.deepEqual(violation.actual, ['west', 'platform', 'west']);
  assert.ok(Number.isInteger(violation.segment));
  assert.equal(verifyDiagram(spec, compileSpine(seed()).xml).ok, false);
});

test('an interval inside a narrow foreign scope counts even between two exterior vertices', () => {
  const walls = [{ id: 'narrow', box: { x: 20, y: 10, w: 0.5, h: 10 } }];
  const segment = (y) => [
    { x: 0, y },
    { x: 20, y },
    { x: 60, y },
  ];
  assert.deepEqual(routeZones(segment(14), walls), [null, 'narrow', null]);
  assert.deepEqual(routeZones(segment(14).reverse(), walls), [null, 'narrow', null]);
  assert.equal(routeZones(segment(10), walls), null);
  assert.deepEqual(
    routeZones(
      [
        { x: 0, y: 10 },
        { x: 20, y: 10 },
        { x: 20, y: 0 },
      ],
      walls,
    ),
    [null],
  );
  assert.deepEqual(
    routeZones(
      [
        { x: 20.2, y: 9.5 },
        { x: 20.2, y: 10.5 },
      ],
      walls,
    ),
    [null, 'narrow'],
  );
});

test('invalid seeds fail before placement, including scope cycles and ambiguous ownership', () => {
  for (const [modify, code] of [
    [
      (s) => {
        delete s.nodes[0].boundary;
      },
      'MISSING_MEMBERSHIP',
    ],
    [
      (s) => {
        s.nodes[0].boundary = 'absent';
      },
      'DANGLING_NODE_BOUNDARY',
    ],
    [
      (s) => {
        s.nodes[0].x = 10;
      },
      'SEED_GEOMETRY',
    ],
    [
      (s) => {
        s.edges[1].waypoints = [];
      },
      'SEED_GEOMETRY',
    ],
    [
      (s) => {
        s.edges[1].to = 'api';
      },
      'SELF_EDGE',
    ],
    [
      (s) => {
        s.title = true;
      },
      'INVALID_FIELD',
    ],
    [
      (s) => {
        s.notesTable = { title: 'Info', headers: ['rule'], rows: [[]] };
      },
      'INVALID_NOTES',
    ],
    [
      (s) => {
        s.nodes[1].role = 'north';
      },
      'INVALID_ROLE',
    ],
    [
      (s) => {
        s.edges[0].id = 'api';
      },
      'DUPLICATE_ID',
    ],
    [
      (s) => {
        s.edges[0].kind = 'unknown';
      },
      'INVALID_KIND',
    ],
    [
      (s) => {
        s.boundaries[0].parent = 'east';
      },
      'BOUNDARY_CYCLE',
    ],
    [
      (s) => {
        s.nodes[3].boundary = null;
      },
      'EMPTY_BOUNDARY',
    ],
  ]) {
    const spec = seed();
    modify(spec);
    assert.ok(
      validateSpec(spec, entries).errors.some((e) => e.code === code),
      code,
    );
    assert.throws(() => compileSpine(spec));
  }
});

test('final properties reject missing, extra, hidden, reversed, retyped or relabelled content', () => {
  const spec = legacyWebApi();
  const { xml, properties } = compileSpine(spec);
  assert.deepEqual(verifyDiagram(spec, xml), properties);
  const changedCell = (id, change) => xml.replace(new RegExp('<mxCell id="' + id + '"[^>]+>'), change);
  for (const [id, change, message] of [
    ['e1', (tag) => tag.replace('id="e1"', 'id="extra"'), 'missing cell'],
    ['fn', (tag) => tag.replace('parent="vpc"', 'parent="aws"'), 'expected parent'],
    ['api', (tag) => tag.replace('vertex="1"', 'vertex="1" visible="0"'), 'hidden content'],
    ['e1', (tag) => tag.replace('source="api" target="fn"', 'source="fn" target="api"'), 'expected api to fn'],
    ['e1', (tag) => tag.replace('endArrow=block', 'endArrow=none'), 'single arrow'],
    ['e1', (tag) => tag.replace('strokeWidth=', 'dashed=1;strokeWidth='), 'line does not represent'],
    ['e1', (tag) => tag.replace('1 invoke', '2 invoke'), 'expected "1 invoke"'],
    ['fn', (tag) => tag.replace('value="Lambda"', 'value="Other"'), 'expected "Lambda"'],
    ['fn', (tag) => tag.replace('resIcon=', 'changedIcon='), 'icon differs'],
  ]) {
    const report = verifyDiagram(spec, changedCell(id, change));
    assert.ok(
      report.errors.some((e) => e.includes(message)),
      id + ' ' + message + ': ' + report.errors,
    );
  }
  const extra = xml.replace('</root>', '<mxCell id="unexpected" source="api" target="fn" edge="1" /></root>');
  assert.match(verifyDiagram(spec, extra).errors.join(' '), /unexpected cell/);
});

test('native corner marks survive logical grouping, including after a second verification', () => {
  const spec = legacyWebApi();
  Object.assign(spec.boundaries[1], { kind: 'logical', icon: 'Region', label: 'Region' });
  const { xml } = compileSpine(spec);
  assert.match(xml, /grIcon=mxgraph.aws4.group_region/);
  assert.equal(verifyDiagram(spec, xml).ok, true);
  assert.equal(verifyDiagram(spec, xml.replace('group_region', 'group_vpc')).ok, false);
});

test('viewer geometry can contradict a correct editable model', () => {
  const spec = seed();
  const { xml } = compileSpine(spec);
  const { boxes, byId } = absolute(readDiagram(xml));
  const metrics = [...spec.nodes, ...spec.boundaries, ...spec.edges].map(({ id }) => {
    const cell = byId.get(id);
    const bounds = boxes.get(id);
    const text = bounds && { ...bounds, w: 2, h: 2 };
    return {
      id,
      bounds,
      text,
      parent: cell.parent,
      source: cell.source,
      target: cell.target,
      points: cell.edge && edgeRoute(cell, boxes),
    };
  });
  assert.equal(verifyDiagram(spec, xml, { metrics, input_sha256: sha256(xml) }).ok, true);
  assert.equal(verifyDiagram(spec, xml, { metrics }).ok, false);
  assert.equal(verifyDiagram(spec, xml, { metrics, input_sha256: 'stale' }).ok, false);
  const clientText = metrics.find((m) => m.id === 'client').text;
  metrics.find((m) => m.id === 'client').text = { ...metrics.find((m) => m.id === 'api').text, w: 5, h: 5 };
  assert.match(
    verifyDiagram(spec, xml, { metrics, input_sha256: sha256(xml) }).errors.join(' '),
    /rendered text overlaps/,
  );
  metrics.find((m) => m.id === 'client').text = clientText;
  metrics.find((m) => m.id === 'client').bounds = boxes.get('api');
  metrics.find((m) => m.id === 'api-data').points = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
  ];
  const { errors } = verifyDiagram(spec, xml, { metrics, input_sha256: sha256(xml) });
  assert.ok(errors.some((e) => e.includes('client: render must be outside west')));
  assert.ok(errors.some((e) => e.includes('api-data: render expected zones')));
});

test('hidden layers and collapsed ancestors hide otherwise visible cells', () => {
  const spec = seed();
  const { xml } = compileSpine(spec);
  const hiddenLayer = xml.replace('<mxCell id="1" parent="0"', '<mxCell id="1" visible="0" parent="0"');
  assert.match(verifyDiagram(spec, hiddenLayer).errors.join(' '), /hidden by ancestor/);
  const collapsed = xml.replace(/(<mxCell id="west")/, '$1 collapsed="1"');
  assert.match(verifyDiagram(spec, collapsed).errors.join(' '), /hidden by ancestor west/);
  const transparentAncestor = xml.replace(/(<mxCell id="west"[^>]*style=")/, '$1opacity=0.0;');
  assert.match(verifyDiagram(spec, transparentAncestor).errors.join(' '), /hidden by ancestor west/);
});

test('saved drawings reject invisible captions and plain component bodies', () => {
  const spec = seed();
  const { xml } = compileSpine(spec);
  const changeStyle = (addition) => xml.replace(/(<mxCell id="api"[^>]*style="[^"]*)"/, '$1' + addition + '"');
  for (const style of ['fontSize=0;', 'fontColor=none;', 'fontColor=transparent;', 'textOpacity=0.0;']) {
    assert.match(verifyDiagram(spec, changeStyle(style)).errors.join(' '), /api: hidden content/);
  }
  assert.match(
    verifyDiagram(spec, changeStyle('fillOpacity=0;strokeOpacity=0;')).errors.join(' '),
    /api: hidden plain component/,
  );
  assert.equal(verifyDiagram(spec, changeStyle('fillOpacity=0;')).ok, true);
});

test('only saved grids accept cell coordinates, and the source check catches invented numbering', () => {
  const spec = legacyWebApi();
  spec.nodes.forEach((n, i) => {
    n.cell = [i, 0];
  });
  assert.equal(validateSpec(spec, entries).ok, true);
  const report = validateSpec(spec, entries, { semanticOnly: true });
  assert.ok(report.errors.some((e) => e.code === 'SEED_GEOMETRY'));
  const semantic = legacyWebApi();
  semantic.edges[0].step = 9;
  const checked = validateSpec(semantic, entries, { source: '1. Call\n2. Return' });
  assert.deepEqual(
    checked.warnings.map((w) => w.code),
    ['SOURCE_STEPS', 'SOURCE_STEPS'],
  );
});

test('placement retries a failed net, uses physical scores and cannot silently drop an unroutable edge', () => {
  const spec = seed();
  const blocked = new RouteConflict(spec.edges[1], ['west', 'platform', 'east']);
  const tried = new Set();
  const result = placeAndRoute(spec, (candidate) => {
    const layout = candidate.nodes.map((n) => n.cell.join(',')).join(';');
    tried.add(layout);
    assert.deepEqual(candidate.edges, spec.edges);
    assert.deepEqual(
      candidate.nodes.map((n) => n.boundary),
      spec.nodes.map((n) => n.boundary),
    );
    if (tried.size < 2) throw blocked;
    return { score: -tried.size, clean: false, feedback: new Map([['api-service', 2]]) };
  });
  assert.ok(tried.size > 2);
  assert.equal(result.score, -tried.size);
  assert.throws(
    () =>
      placeAndRoute(spec, () => {
        throw blocked;
      }),
    /No legal route for api-service/,
  );
  assert.throws(
    () =>
      placeAndRoute(spec, () => {
        throw new Error('bug');
      }),
    /bug/,
  );
});

test('crossing feedback lets each connector claim the track first', () => {
  const spec = seed();
  const crossed = spec.edges.slice(0, 2).map(({ id }) => id);
  const feedback = new Map(crossed.map((id) => [id, 1.5]));
  const orders = [];
  const result = placeAndRoute(spec, (_, first) => {
    orders.push(first);
    const clean = first[0] === crossed[1];
    return {
      clean,
      score: clean ? 0 : 1,
      feedback,
      critical: new Set(crossed),
      report: { errors: [], crossings: clean ? [] : [{ edges: crossed }] },
    };
  });
  assert.ok(result.clean);
  assert.deepEqual(
    orders.filter((first) => first.length),
    crossed.map((id) => [id]),
  );
});

test('a drawing with a long loop gives way to another one the search found', () => {
  const spec = seed();
  const run = (loops) => {
    let calls = 0;
    const evaluate = () => {
      const looping = calls++ % 2 === 0;
      return {
        xml: `drawing ${calls}`,
        score: looping ? 100 : 500,
        loops: looping ? loops : 0,
        feedback: new Map(spec.edges.map(({ id }) => [id, 1])),
        critical: new Set(spec.edges.map(({ id }) => id)),
        report: { errors: [], checks: ['x'], crossings: [] },
      };
    };
    const { score } = placeAndRoute(spec, evaluate);
    assert.ok(calls > 1, 'the search drew more than one candidate');
    return score;
  };
  assert.equal(run(0), 100);
  assert.equal(run(1000), 500);
});

test('groups take a light tint from what they directly hold', () => {
  const { xml } = compileSpine({
    version: 2,
    view: { title: 'Tints' },
    scopes: [
      { id: 'platform', label: 'Platform', parent: null, kind: 'logical' },
      { id: 'apps', label: 'Apps', parent: 'platform', kind: 'logical' },
      { id: 'stores', label: 'Stores', parent: 'platform', kind: 'logical' },
    ],
    components: [
      { id: 'api', label: 'Orders', inside: 'apps', role: 'workload', icon: null },
      { id: 'db', label: 'Orders store', inside: 'stores', role: 'data', icon: null },
    ],
    relationships: [{ id: 'write', from: 'api', to: 'db', label: 'write', kind: 'main' }],
    flows: [],
  });
  const fill = (id) => readDiagram(xml).find((cell) => cell.id === id).style.fillColor;
  assert.deepEqual(['platform', 'apps', 'stores'].map(fill), ['#F1F5F9', '#E8F1FD', '#E9F7EF']);
});
