import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compactRanks, TRACK } from '../candidate/architecture-diagram/scripts/cell-layout.mjs';
import { iconEntries, loadVendorIcons } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { buildHierarchy, makeGrid } from '../candidate/architecture-diagram/scripts/ortho-layout.mjs';

const catalog = JSON.parse(
  readFileSync(new URL('../candidate/architecture-diagram/assets/catalog.json', import.meta.url)),
);
const entries = iconEntries(catalog, loadVendorIcons()).filter((e) => e.usable);
const g = makeGrid(4);

const scope = (id, parent = null) => ({ id, label: id, parent, kind: 'logical', level: 'minor' });
const node = (id, c, r, boundary = null) => ({ id, label: id, cell: [c, r], boundary, role: 'service' });
const spec = {
  boundaries: [scope('a'), scope('b')],
  nodes: [
    node('a1', 0, 0, 'a'),
    node('a2', 1, 0, 'a'),
    node('b1', 0, 1, 'b'),
    { ...node('b2', 1, 1, 'b'), label: 'A much wider caption than the sibling' },
    node('x', 2, 0),
  ],
  edges: [{ id: 'e', from: 'a1', to: 'x', kind: 'main' }],
};
const lay = (demand) => {
  const hierarchy = buildHierarchy(spec, entries, g, { compact: true });
  return { hierarchy, layout: compactRanks(spec, hierarchy, g, demand) };
};
const snapshot = ({ hierarchy, layout }) => [
  ...hierarchy.nodes.map((n) => [n.id, n.absX, n.absY]),
  ...hierarchy.boundaries.map((b) => [b.id, b.absX, b.absY, b.absW, b.absH]),
  layout.ranks,
];
const colX = ({ layout }, c) => layout.ranks.cols[c];

test('compactRanks without demand equals an empty demand', () => {
  assert.deepEqual(snapshot(lay()), snapshot(lay({ cols: new Map(), rows: new Map(), walls: new Map() })));
});

test('two tracks in a column gap grow a tight gap to hold them and leave a roomy one alone', () => {
  const base = lay();
  const wide = lay({ cols: new Map([[1, { tracks: 8, label: 0 }]]) });
  const gap = (l) => colX(l, 1) - colX(l, 0);
  // The free channel between the icons' extents must hold the tracks, so a tight gap grows by the shortfall.
  assert.ok(gap(wide) - gap(base) >= 8 * TRACK - (gap(base) - 112));
  const rows = lay({ rows: new Map([[1, { tracks: 8, label: 10 }]]) });
  const rowGap = (l) => l.layout.ranks.rows[1] - l.layout.ranks.rows[0];
  assert.ok(rowGap(rows) > rowGap(base) && rowGap(rows) >= 8 * TRACK + 10);
  const roomy = lay({ cols: new Map([[1, { tracks: 1, label: 0 }]]) });
  assert.equal(gap(roomy), gap(base));
});

test('wall demand widens the padding between a boundary wall and its content', () => {
  const inset = (l) => {
    const box = l.layout.absBox.get('a');
    const a1 = l.hierarchy.nodes.find((n) => n.id === 'a1');
    const a2 = l.hierarchy.nodes.find((n) => n.id === 'a2');
    return { left: a1.extLeft - box.x, right: box.x + box.w - a2.extRight, top: a1.absY - a1.above - box.y };
  };
  const base = inset(lay());
  const wall = inset(lay({ walls: new Map([['a', { left: 1, right: 2, top: 1 }]]) }));
  // The 16-unit side padding already hosts one tight track; a wall grows to tracks x TRACK, the title band never counts.
  assert.equal(wall.left - base.left, TRACK - 16);
  assert.ok(wall.right - base.right >= 2 * TRACK - 16);
  assert.equal(wall.top - base.top, TRACK);
});

test('stacked sibling boundaries ending in the same column share the right edge', () => {
  const { layout } = lay();
  const [a, b] = ['a', 'b'].map((id) => layout.absBox.get(id));
  assert.equal(a.x + a.w, b.x + b.w);
  assert.equal(a.x, b.x);
});

test('evening out aligns stacked areas of similar size, but not over a component or a large void', () => {
  const row = (scopeId, r, from, to) =>
    Array.from({ length: to - from + 1 }, (_, i) => node(`${scopeId}${from + i}`, from + i, r, scopeId));
  const boxes = (nodes, even) => {
    const areas = { boundaries: [scope('a'), scope('b')], nodes, edges: [] };
    const hierarchy = buildHierarchy(areas, entries, g, { compact: true });
    const { absBox } = compactRanks(areas, hierarchy, g, null, 1, even);
    return ['a', 'b'].map((id) => absBox.get(id));
  };
  const aligned = ([a, b]) => a.x === b.x && a.w === b.w;
  const similar = [...row('a', 0, 0, 3), ...row('b', 1, 1, 3)];
  assert.ok(!aligned(boxes(similar, false)));
  assert.ok(aligned(boxes(similar, true)));
  assert.ok(!aligned(boxes([...similar, node('outside', 0, 1)], true)), 'an outside component stays outside');
  assert.ok(!aligned(boxes([...row('a', 0, 0, 3), ...row('b', 1, 3, 3)], true)), 'no large void');
});
