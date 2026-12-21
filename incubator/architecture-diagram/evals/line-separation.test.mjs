import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkLayout, lineSeparation } from '../candidate/architecture-diagram/scripts/check-layout.mjs';
import { routeContact } from '../candidate/architecture-diagram/scripts/crossings.mjs';
import { formatDrawio } from '../candidate/architecture-diagram/scripts/drawio-format.mjs';
import { NUDGE, nudgeRoutes } from '../candidate/architecture-diagram/scripts/ortho-layout.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';
import { routeZones } from '../candidate/architecture-diagram/scripts/zones.mjs';

const page = (cells) =>
  formatDrawio(`<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel>`);
const box = (id, x, y, w, h, style = '') =>
  `<mxCell id="${id}" value="${id}" vertex="1" parent="1" style="${style}"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;
const line = (id, source, target, exitY, entryY) =>
  `<mxCell id="${id}" edge="1" parent="1" source="${source}" target="${target}" style="edgeStyle=orthogonalEdgeStyle;exitX=1;exitY=${exitY};entryX=0;entryY=${entryY};"><mxGeometry relative="1" as="geometry"/></mxCell>`;

test('the separation measure flags parallel runs that sit close and not those that sit apart', () => {
  const pair = (offset) =>
    page(
      box('a', 0, 0, 72, 200) +
        box('b', 400, 0, 72, 200) +
        line('e1', 'a', 'b', 0.5, 0.5) +
        line('e2', 'a', 'b', 0.5 + offset / 200, 0.5 + offset / 200),
    );
  const near = lineSeparation(pair(8));
  assert.equal(Math.round(near.minEdgeGap), 8);
  assert.equal(near.closePairs, 1);
  assert.match(checkLayout(pair(8)).checks.join('\n'), /Connectors e1 and e2 run 8 apart/);
  const far = lineSeparation(pair(30));
  assert.equal(Math.round(far.minEdgeGap), 30);
  assert.equal(far.closePairs, 0);
  assert.doesNotMatch(checkLayout(pair(30)).checks.join('\n'), /run \d+ apart/);
});

test('the separation measure flags a run beside an outline and skips the stub at its own element', () => {
  const hug = (gap) =>
    page(
      box('zone', 100, 0, 200, 400, 'container=1;align=left;verticalAlign=top;') +
        box('a', 0, 100, 40, 40) +
        box('b', 400, 300, 40, 40) +
        `<mxCell id="e" edge="1" parent="1" source="a" target="b" style="edgeStyle=orthogonalEdgeStyle;exitX=1;exitY=0.5;entryX=0;entryY=0.5;"><mxGeometry relative="1" as="geometry"><Array as="points"><mxPoint x="${300 - gap}" y="120"/><mxPoint x="${300 - gap}" y="320"/></Array></mxGeometry></mxCell>`,
    );
  assert.equal(Math.round(lineSeparation(hug(8)).minWallGap), 8);
  assert.match(checkLayout(hug(8)).checks.join('\n'), /Connector e runs 8 from the side of zone/);
  assert.equal(Math.round(lineSeparation(hug(40)).minWallGap), 40);
  assert.equal(lineSeparation(hug(40)).closeWalls, 0);
});

// A scene of two icons with connectors that leave a and enter b through one vertical channel.
function scene({ channels, walls = [] }) {
  const absBox = new Map([
    ['a', { x: 0, y: 0, w: 72, h: 72 }],
    ['b', { x: 400, y: 200, w: 72, h: 72 }],
    ...walls.map((w) => [w.id, w.box]),
  ]);
  const routes = channels.map(({ x, exitY, entryY }, i) => {
    const r = { id: `e${i}`, from: 'a', to: 'b', exitX: 1, exitY, entryX: 0, entryY, labelBox: null };
    r.points = [
      { x, y: exitY * 72 },
      { x, y: 200 + entryY * 72 },
    ];
    r.route = edgeRoute({ source: 'a', target: 'b', style: r, points: r.points }, absBox);
    return r;
  });
  const ctx = {
    absBox,
    boundaryBoxes: walls,
    solidIcons: [
      { id: 'a', box: absBox.get('a') },
      { id: 'b', box: absBox.get('b') },
    ],
    textObstacles: [],
    nodeMap: new Map([
      ['a', {}],
      ['b', {}],
    ]),
    boundaryIds: new Set(walls.map((w) => w.id)),
    strict: false,
  };
  return { routes, ctx };
}
const channelOf = (r) => r.route[1].x;
const crossings = (routes) =>
  routes.reduce((n, r, i) => n + routes.slice(i + 1).filter((o) => routeContact(r.route, o.route).crossed).length, 0);
const gaps = (routes) => {
  const xs = routes.map(channelOf).sort((p, q) => p - q);
  return xs.slice(1).map((x, i) => x - xs[i]);
};

test('nudging spreads two and three runs of one channel to the target gap', () => {
  const two = scene({
    channels: [
      { x: 238, exitY: 20 / 72, entryY: 20 / 72 },
      { x: 230, exitY: 40 / 72, entryY: 40 / 72 },
    ],
  });
  assert.ok(Math.min(...gaps(two.routes)) < 10);
  const before = crossings(two.routes);
  assert.ok(nudgeRoutes(two.routes, two.ctx) > 0);
  assert.ok(Math.min(...gaps(two.routes)) >= NUDGE.close, `gaps ${gaps(two.routes)}`);
  assert.equal(crossings(two.routes), before);

  const three = scene({
    channels: [
      { x: 246, exitY: 0.2, entryY: 0.2 },
      { x: 238, exitY: 0.4, entryY: 0.4 },
      { x: 230, exitY: 0.6, entryY: 0.6 },
    ],
  });
  assert.equal(crossings(three.routes), 0);
  nudgeRoutes(three.routes, three.ctx);
  assert.ok(Math.min(...gaps(three.routes)) >= NUDGE.close, `gaps ${gaps(three.routes)}`);
  assert.equal(crossings(three.routes), 0);
  for (const r of three.routes) assert.ok(channelOf(r) > 72 + 16 && channelOf(r) < 400 - 16);
});

test('nudging never adds a crossing or changes the outlines a route crosses', () => {
  // Routes that already cross stay no more tangled, and each keeps the outlines it crosses.
  const zone = { id: 'zone', box: { x: 100, y: -50, w: 130, h: 400 } };
  const tangled = scene({
    walls: [zone],
    channels: [
      { x: 222, exitY: 20 / 72, entryY: 40 / 72 },
      { x: 214, exitY: 40 / 72, entryY: 20 / 72 },
    ],
  });
  const before = crossings(tangled.routes);
  const zonesBefore = tangled.routes.map((r) => routeZones(r.route, [zone]));
  nudgeRoutes(tangled.routes, tangled.ctx);
  assert.ok(crossings(tangled.routes) <= before);
  assert.deepEqual(
    tangled.routes.map((r) => routeZones(r.route, [zone])),
    zonesBefore,
  );
});

test('nudging moves a run that hugs an outline off it, inside the same outline', () => {
  const zone = { id: 'zone', box: { x: 100, y: -50, w: 130, h: 400 } };
  const { routes, ctx } = scene({ walls: [zone], channels: [{ x: 222, exitY: 0.3, entryY: 0.3 }] });
  const zonesBefore = routeZones(routes[0].route, [zone]);
  assert.equal(230 - channelOf(routes[0]), 8);
  nudgeRoutes(routes, ctx);
  assert.ok(230 - channelOf(routes[0]) >= NUDGE.hug, `now ${230 - channelOf(routes[0])} from the wall`);
  assert.deepEqual(routeZones(routes[0].route, [zone]), zonesBefore);
});

test('a run in a channel too narrow to gain room is left where it is', () => {
  const zone = { id: 'zone', box: { x: 218, y: -50, w: 20, h: 400 } };
  const { routes, ctx } = scene({ walls: [zone], channels: [{ x: 228, exitY: 0.3, entryY: 0.3 }] });
  const before = JSON.stringify(routes[0].route);
  assert.equal(nudgeRoutes(routes, ctx), 0);
  assert.equal(JSON.stringify(routes[0].route), before);
});
