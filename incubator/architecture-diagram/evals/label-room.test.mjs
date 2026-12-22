import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compactRanks } from '../candidate/architecture-diagram/scripts/cell-layout.mjs';
import { checkLayout } from '../candidate/architecture-diagram/scripts/check-layout.mjs';
import { compileSpine, getSchemaDoc } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { formatDrawio } from '../candidate/architecture-diagram/scripts/drawio-format.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import {
  adjustTablesAndPageAfterRouting,
  buildHierarchy,
  makeGrid,
  renderedTextSize,
} from '../candidate/architecture-diagram/scripts/ortho-layout.mjs';
import { edgeLabelBox, edgeRoute, LABEL_ROOM } from '../candidate/architecture-diagram/scripts/routes.mjs';

const catalog = JSON.parse(
  readFileSync(new URL('../candidate/architecture-diagram/assets/catalog.json', import.meta.url)),
);
const entries = iconEntries(catalog, loadVendorIcons()).filter((e) => e.usable);
const g = makeGrid(4);

// The line between two neighbours, from the side of one to the facing side of the other.
const lineLength = (cell, kind, label, labelRoom) => {
  const spec = {
    boundaries: [],
    nodes: [
      { id: 'a', label: 'a', cell: [0, 0], role: 'service' },
      { id: 'b', label: 'b', cell, role: 'service' },
    ],
    edges: [{ id: 'e', from: 'a', to: 'b', kind, label }],
  };
  const { absBox } = compactRanks(spec, buildHierarchy(spec, entries, g, { compact: true }), g, null, labelRoom);
  const [a, b] = [absBox.get('a'), absBox.get('b')];
  return cell[0] ? b.x - a.x - a.w : b.y - a.y - a.h;
};

test('neighbours stand far enough apart to show the line on both sides of its label', () => {
  const label = 'a rather long label';
  const size = renderedTextSize(label, 13, Infinity);
  assert.ok(lineLength([1, 0], 'main', label) >= size.w + 2 * LABEL_ROOM.solid);
  assert.ok(lineLength([0, 1], 'main', label) >= size.h + 2 * LABEL_ROOM.solid);
  assert.ok(lineLength([1, 0], 'support', label) >= size.w + 2 * LABEL_ROOM.dashed);
  assert.ok(lineLength([0, 1], 'support', label) >= size.h + 2 * LABEL_ROOM.dashed);
});

test('a page at its width limit can give up the room beside labels, but not the rows', () => {
  const label = 'a rather long label';
  assert.ok(lineLength([1, 0], 'support', label, 0) < lineLength([1, 0], 'support', label, 0.5));
  assert.ok(lineLength([1, 0], 'support', label, 0.5) < lineLength([1, 0], 'support', label, 1));
  assert.equal(lineLength([0, 1], 'support', label, 0), lineLength([0, 1], 'support', label, 1));
});

test('a compiled label keeps line on both sides, also on a route with bends', () => {
  const { xml } = compileSpine(getSchemaDoc().example);
  const cells = readDiagram(xml);
  const { boxes } = absolute(cells);
  let measured = 0;
  for (const edge of cells.filter((c) => c.edge === '1')) {
    const route = edgeRoute(edge, boxes);
    const box = edgeLabelBox(edge, route);
    if (!box) continue;
    const [x, y] = [box.x + box.w / 2, box.y + box.h / 2];
    const room = edge.style.dashed === '1' ? LABEL_ROOM.dashed : LABEL_ROOM.solid;
    const sides = route.slice(1).flatMap((q, i) => {
      const p = route[i];
      const vertical = Math.abs(p.x - q.x) < 2;
      const [at, half, from, to, off] = vertical
        ? [y, box.h / 2, p.y, q.y, x - p.x]
        : [x, box.w / 2, p.x, q.x, y - p.y];
      if (Math.abs(off) > 2 || at < Math.min(from, to) || at > Math.max(from, to)) return [];
      return [Math.min(Math.abs(at - from), Math.abs(at - to)) - half];
    });
    // The label steps along the route in hundredths of its length, so allow a few units.
    assert.ok(Math.max(...sides) >= room - 4, `${edge.id} shows ${sides} beside its label`);
    measured++;
  }
  assert.ok(measured > 0);
});

test('a label left of the page moves the whole drawing onto it and keeps relative positions', () => {
  const root = { id: 'r', absX: 40, relX: 40 };
  const child = { id: 'c', absX: 60, relX: 20 };
  const inner = { id: 'n', absX: 80, relX: 20, extLeft: 70, extRight: 162 };
  const outer = { id: 'o', absX: 300, relX: 300, extLeft: 300, extRight: 372 };
  const layout = {
    absBox: new Map([
      ['r', { x: 40, y: 72, w: 200, h: 200 }],
      ['o', { x: 300, y: 72, w: 72, h: 72 }],
    ]),
    boundaries: [root, child],
    rootBoundaries: [root],
    nodes: [inner, outer],
    rootNodes: [outer],
  };
  const tables = { key: null, notes: { x: 40, y: 300, w: 100, h: 40 }, pageWidth: 400, pageHeight: 400 };
  const routed = [
    {
      points: [{ x: 20, y: 90 }],
      route: [
        { x: 40, y: 90 },
        { x: 20, y: 90 },
      ],
      labelBox: { x: -21, y: 80, w: 82, h: 18 },
    },
  ];
  adjustTablesAndPageAfterRouting(tables, routed, layout, g, true);
  const dx = tables.shiftX;
  assert.ok(routed[0].labelBox.x >= 0 && dx >= 21);
  assert.deepEqual([root.relX, child.relX, inner.relX, outer.relX], [40 + dx, 20, 20, 300 + dx]);
  assert.deepEqual([layout.absBox.get('r').x, tables.notes.x, routed[0].points[0].x], [40 + dx, 40 + dx, 20 + dx]);
  assert.ok(tables.pageWidth >= 372 + dx);
});

test('a connector label that leaves the page is reported', () => {
  const box = (id, x) =>
    `<mxCell id="${id}" value="" style="html=1;" vertex="1" parent="1"><mxGeometry x="${x}" y="100" width="40" height="40" as="geometry"/></mxCell>`;
  const drawing = (offset) =>
    formatDrawio(
      `<mxfile><diagram><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${box('a', 0)}${box('b', 300)}<mxCell id="e" value="resolve name" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=13;exitX=1;exitY=0.5;entryX=0;entryY=0.5;" edge="1" parent="1" source="a" target="b"><mxGeometry x="${offset}" relative="1" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>`,
    );
  const clipped = (xml) => checkLayout(xml).checks.filter((c) => /label e leaves the page/.test(c));
  assert.equal(clipped(drawing(-1)).length, 1);
  assert.deepEqual(clipped(drawing(0)), []);
});
