// Cell layout: the agent places every node in an integer grid cell; this module turns cells into page geometry.
// Each row and column takes only the space its content needs: icon and caption extents, every boundary edge
// that opens or closes there, a connector label crossing the gap, and the length a dashed connector needs to
// show its dashes.
import { renderedTextSize } from './ortho-layout.mjs';

const SIDE = 16;
const COL_CLEAR = 16;
const ROW_CLEAR = 24;
const ROW_LABEL_CLEAR = 40;
// check-layout asks for 73; one 16-unit grid step of headroom absorbs snapping of nodes and outlines.
const DASH_MIN = 96;
const PAGE_LEFT = 40;
const PAGE_TOP = 72;

/** Boxes of each boundary in cells, from its members and its child boundaries' members. */
export function cellBoxes(hierarchy) {
  const { nodes, boundaryMap } = hierarchy;
  const boxes = new Map();
  for (const n of nodes) {
    for (let b = n.boundary ? boundaryMap.get(n.boundary) : null; b; b = b.parent ? boundaryMap.get(b.parent) : null) {
      const box = boxes.get(b.id) ?? { c0: n.c, c1: n.c, r0: n.r, r1: n.r };
      boxes.set(b.id, {
        c0: Math.min(box.c0, n.c),
        c1: Math.max(box.c1, n.c),
        r0: Math.min(box.r0, n.r),
        r1: Math.max(box.r1, n.r),
      });
    }
  }
  return boxes;
}

export function layoutCells(spec, hierarchy, g) {
  const { boundaries, boundaryMap, rootBoundaries, nodes, rootNodes, postOrder } = hierarchy;
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const edges = spec.edges ?? [];
  const boxes = cellBoxes(hierarchy);
  const cols = [...new Set(nodes.map((n) => n.c))].sort((a, b) => a - b);
  const rows = [...new Set(nodes.map((n) => n.r))].sort((a, b) => a - b);
  const inCol = (c) => nodes.filter((n) => n.c === c);
  const inRow = (r) => nodes.filter((n) => n.r === r);
  const halfW = (c) => Math.max(...inCol(c).map((n) => n.extHalfW));
  const maxIconW = (c) => Math.max(...inCol(c).map((n) => n.iconW));
  const up = (r) => Math.max(...inRow(r).map((n) => n.iconH / 2));
  const down = (r) => Math.max(...inRow(r).map((n) => n.iconH / 2 + n.capH));
  const edgesAt = (key, value, size) =>
    [...boxes].filter(([, box]) => box[key] === value).reduce((s, [id]) => s + size(boundaryMap.get(id)), 0);
  const labelOf = (e) => (e.step != null ? `${e.step} ${e.label ?? ''}` : e.label || '');

  // Connectors between two nodes in neighbouring rows of one column, or neighbouring columns of one row.
  const between = (axis, a, b) =>
    edges.filter((e) => {
      const [p, q] = [nodeById.get(e.from), nodeById.get(e.to)];
      if (!p || !q) return false;
      const [same, along] = axis === 'row' ? ['c', 'r'] : ['r', 'c'];
      return p[same] === q[same] && ((p[along] === a && q[along] === b) || (p[along] === b && q[along] === a));
    });
  // A dashed connector from a boundary outline to a node in the next row or column.
  const outlineDashed = (axis, a, b) =>
    edges.some((e) => {
      if (e.kind !== 'support') return false;
      const bid = [e.from, e.to].find((id) => boxes.has(id));
      const n = nodeById.get([e.from, e.to].find((id) => nodeById.has(id)));
      if (!bid || !n) return false;
      const box = boxes.get(bid);
      const [lo, hi, at] = axis === 'row' ? ['r0', 'r1', n.r] : ['c0', 'c1', n.c];
      return (box[hi] === a && at === b) || (at === a && box[lo] === b);
    });

  // Outlines round outward to the grid on both sides, so a gap that holds a boundary edge keeps one grid step of
  // headroom; `extra` widens the gap before a column when a boundary title is wider than its own columns.
  const placeColumns = (extra) => {
    const colX = new Map();
    let x = PAGE_LEFT + edgesAt('c0', cols[0], () => SIDE) + halfW(cols[0]);
    cols.forEach((c, i) => {
      if (i) {
        const prev = cols[i - 1];
        const iconHalves = (maxIconW(prev) + maxIconW(c)) / 2;
        const captions = halfW(prev) + halfW(c);
        const sides = edgesAt('c1', prev, () => SIDE) + edgesAt('c0', c, () => SIDE);
        const links = between('col', prev, c);
        const label = Math.max(0, ...links.map((e) => renderedTextSize(labelOf(e), 13, 400).w + 48));
        const dashed = links.some((e) => e.kind === 'support') ? DASH_MIN : 0;
        const content = Math.max(COL_CLEAR, Math.max(label, dashed) + iconHalves - captions);
        const outline = outlineDashed('col', prev, c) ? DASH_MIN + sides : 0;
        x += captions + Math.max(sides + (sides ? g.size : 0) + content, outline) + (extra.get(c) ?? 0);
      }
      colX.set(c, x);
    });
    return colX;
  };

  const rowY = new Map();
  let y = PAGE_TOP + edgesAt('r0', rows[0], (b) => b.padTop) + up(rows[0]);
  rows.forEach((r, i) => {
    if (i) {
      const prev = rows[i - 1];
      const sides = edgesAt('r1', prev, () => SIDE) + edgesAt('r0', r, (b) => b.padTop);
      const links = between('row', prev, r);
      const clear = links.some((e) => e.label || e.step != null) ? ROW_LABEL_CLEAR : ROW_CLEAR;
      const captionBelow = down(prev) - up(prev);
      const dashed = links.some((e) => e.kind === 'support') ? DASH_MIN - captionBelow : 0;
      const outline = outlineDashed('row', prev, r) ? sides + DASH_MIN : 0;
      y += down(prev) + up(r) + Math.max(sides + (sides ? g.size : 0) + clear, dashed, outline);
    }
    rowY.set(r, y);
  });

  const absBox = new Map();
  const place = (colX) => {
    const overflow = new Map();
    for (const n of nodes) {
      const cx = colX.get(n.c);
      n.absX = g.snap(cx - n.iconW / 2);
      n.absY = g.snap(rowY.get(n.r) - n.iconH / 2);
      n.extLeft = cx - n.extHalfW;
      n.extRight = cx + n.extHalfW;
      absBox.set(n.id, { x: n.absX, y: n.absY, w: n.iconW, h: n.iconH });
    }
    for (const b of postOrder) {
      const kids = [
        ...b.childNodes.map((n) => ({ x: n.extLeft, y: n.absY, w: n.extRight - n.extLeft, h: n.totalH })),
        ...b.childBoundaries.map((c) => absBox.get(c.id)),
      ];
      const x0 = Math.min(...kids.map((k) => k.x));
      const y0 = Math.min(...kids.map((k) => k.y));
      const x1 = Math.max(...kids.map((k) => k.x + k.w));
      const y1 = Math.max(...kids.map((k) => k.y + k.h));
      b.absX = g.floor(x0 - SIDE);
      b.absY = g.floor(y0 - b.padTop);
      const contentW = g.ceil(x1 + SIDE - b.absX);
      b.absW = g.ceil(Math.max(contentW, b.minTitleBoxW + 8));
      b.absH = g.ceil(y1 + SIDE - b.absY);
      absBox.set(b.id, { x: b.absX, y: b.absY, w: b.absW, h: b.absH });
      const next = cols.find((c) => c > boxes.get(b.id).c1);
      if (b.absW > contentW && next !== undefined)
        overflow.set(next, Math.max(overflow.get(next) ?? 0, b.absW - contentW));
    }
    return overflow;
  };
  // A title wider than its columns pushes the following columns right until no boundary overflows its gap.
  const extra = new Map();
  for (let round = 0; round <= boundaries.length; round++) {
    const overflow = place(placeColumns(extra));
    let grew = false;
    for (const [c, need] of overflow) {
      if ((extra.get(c) ?? 0) >= need) continue;
      extra.set(c, need);
      grew = true;
    }
    if (!grew) break;
  }
  for (const b of boundaries) {
    const parent = b.parent ? absBox.get(b.parent) : { x: 0, y: 0 };
    b.relX = b.absX - parent.x;
    b.relY = b.absY - parent.y;
  }
  for (const n of nodes) {
    const parent = n.boundary ? absBox.get(n.boundary) : { x: 0, y: 0 };
    n.relX = n.absX - parent.x;
    n.relY = n.absY - parent.y;
  }
  return { absBox, boundaries, boundaryMap, rootBoundaries, nodes, rootNodes };
}
