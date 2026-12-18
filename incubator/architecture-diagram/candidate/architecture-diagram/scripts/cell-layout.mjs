// Saved grid seeds use fixed cells. Semantic seeds use the same containment tree and inferred ranks.
// Each row and column takes only the space its content needs: icon and caption extents, every boundary edge
// that opens or closes there, a connector label crossing the gap, and the length a dashed connector needs to
// show its dashes.
import { renderedTextSize, setStyleKey } from './ortho-layout.mjs';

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
  const { boundaries, boundaryMap, nodes, postOrder } = hierarchy;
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
  return relativePositions(absBox, hierarchy);
}

function relativePositions(absBox, hierarchy) {
  const { boundaries, boundaryMap, rootBoundaries, nodes, rootNodes } = hierarchy;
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

// Compute the least separation between ranks that accommodates each actual
// pair of neighbours. Packing each axis independently avoids charging the
// widest caption and the deepest stack of borders to unrelated rows.
export function compactRanks(spec, hierarchy, g) {
  const { nodes, boundaries, boundaryMap, postOrder } = hierarchy;
  const spans = cellBoxes(hierarchy);
  const byId = new Map([...boundaries, ...nodes].map((item) => [item.id, item]));
  for (const n of nodes) spans.set(n.id, { c0: n.c, c1: n.c, r0: n.r, r1: n.r });
  // If a column carries traffic below an icon, use the opposite side for
  // its caption. The port, routing and packing passes see the same box.
  const demand = new Map();
  for (const e of spec.edges ?? []) {
    const a = byId.get(e.from),
      b = byId.get(e.to);
    if (a.c === undefined || b.c !== a.c || a.r === b.r) continue;
    const weight = (e.kind === 'main' ? 2 : 1) / (b.r - a.r);
    demand.set(a, (demand.get(a) ?? 0) + weight);
    demand.set(b, (demand.get(b) ?? 0) - weight);
  }
  for (const n of nodes) {
    n.above = 0;
    if (!n.capH || !(demand.get(n) > 0)) continue;
    n.above = n.totalH - n.iconH;
    n.style = setStyleKey(setStyleKey(n.style, 'verticalLabelPosition', 'top'), 'verticalAlign', 'bottom');
  }
  const siblings = Map.groupBy([...nodes, ...boundaries], (n) => n.boundary ?? n.parent ?? null);
  const solve = (horizontal) => {
    const [first, last, otherFirst, otherLast] = horizontal ? ['c0', 'c1', 'r0', 'r1'] : ['r0', 'r1', 'c0', 'c1'];
    const count = 1 + Math.max(...nodes.map((n) => spans.get(n.id)[last]));
    const gaps = Array.from({ length: count }, () => []);
    const positions = Array(count).fill(horizontal ? PAGE_LEFT : PAGE_TOP);
    for (let i = 1; i < count; i++) gaps[i].push([i - 1, horizontal ? 112 : 84]);
    const extents = new Map();
    for (const n of nodes) {
      const before = horizontal ? n.extHalfW : n.iconH / 2 + n.above;
      const after = horizontal ? n.extHalfW : n.totalH - before;
      extents.set(n.id, { before: g.ceil(before), after: g.ceil(after) });
    }
    for (const b of postOrder) {
      const s = spans.get(b.id);
      const kids = [...b.childNodes, ...b.childBoundaries];
      const before =
        (horizontal ? SIDE : b.padTop) +
        Math.max(...kids.filter((k) => spans.get(k.id)[first] === s[first]).map((k) => extents.get(k.id).before));
      let after =
        SIDE + Math.max(...kids.filter((k) => spans.get(k.id)[last] === s[last]).map((k) => extents.get(k.id).after));
      if (horizontal) {
        const min = g.ceil(b.minTitleBoxW + 8) - before;
        if (s[first] === s[last]) after = Math.max(after, min);
        else gaps[s[last]].push([s[first], min - after]);
      }
      extents.set(b.id, { before, after });
    }
    const separate = (a, b, gap) => {
      const i = spans.get(a.id)[last],
        j = spans.get(b.id)[first];
      if (i >= j) return;
      const distance = extents.get(a.id).after + gap + extents.get(b.id).before;
      gaps[j].push([i, distance]);
    };
    for (const group of siblings.values()) {
      for (const a of group) {
        const s = spans.get(a.id);
        positions[s[first]] = Math.max(
          positions[s[first]],
          (horizontal ? PAGE_LEFT : PAGE_TOP) + extents.get(a.id).before,
        );
        for (const b of group) {
          const t = spans.get(b.id);
          if (s[last] >= t[first]) continue;
          const diagonal = Math.max(t[otherFirst] - s[otherLast], s[otherFirst] - t[otherLast]);
          if (diagonal > 0 && (horizontal ? diagonal > t[first] - s[last] : diagonal >= t[first] - s[last])) continue;
          separate(a, b, horizontal ? 28 : 20);
        }
      }
    }
    // At a shared rank, leave a usable label slot between the outermost
    // disjoint scopes on the path. Adjacent dashed ports need three dashes.
    for (const e of spec.edges ?? []) {
      let a = byId.get(e.from),
        b = byId.get(e.to);
      if (spans.get(a.id)[first] > spans.get(b.id)[first]) [a, b] = [b, a];
      const s = spans.get(a.id),
        t = spans.get(b.id);
      if (s[last] + 1 !== t[first] || s[otherFirst] > t[otherLast] || t[otherFirst] > s[otherLast]) continue;
      const text = [e.step, e.label].filter(Boolean).join(' ');
      const label = text ? renderedTextSize(text, 13, Infinity) : null;
      const gap = horizontal ? (label?.w ?? 0) + 20 : (label?.h ?? 0) + 12;
      const outer = (item, rank, side) => {
        let p = boundaryMap.get(item.boundary ?? item.parent);
        while (p && spans.get(p.id)[side] === rank) {
          item = p;
          p = boundaryMap.get(p.parent);
        }
        return item;
      };
      separate(outer(a, s[last], last), outer(b, t[first], first), gap);
      if (e.kind === 'support') {
        const extra = (item) =>
          boundaryMap.has(item.id)
            ? 0
            : horizontal
              ? item.extHalfW - item.iconW / 2
              : item === a
                ? item.totalH - item.iconH - item.above
                : item.above;
        separate(a, b, 80 - extra(a) - extra(b));
      }
    }
    for (let j = 0; j < count; j++) {
      for (const [i, gap] of gaps[j]) positions[j] = Math.max(positions[j], positions[i] + gap);
      positions[j] = g.ceil(positions[j]);
    }
    return positions;
  };
  const cols = solve(true),
    rows = solve(false);
  const absBox = new Map();
  for (const n of nodes) {
    n.absX = cols[n.c] - n.iconW / 2;
    n.absY = rows[n.r] - n.iconH / 2;
    n.extLeft = cols[n.c] - n.extHalfW;
    n.extRight = cols[n.c] + n.extHalfW;
    absBox.set(n.id, { x: n.absX, y: n.absY, w: n.iconW, h: n.iconH });
  }
  for (const b of postOrder) {
    const kids = [
      ...b.childNodes.map((n) => ({ x: n.extLeft, y: n.absY - n.above, w: n.extRight - n.extLeft, h: n.totalH })),
      ...b.childBoundaries.map((c) => absBox.get(c.id)),
    ];
    b.absX = g.floor(Math.min(...kids.map((k) => k.x)) - SIDE);
    b.absY = g.floor(Math.min(...kids.map((k) => k.y)) - b.padTop);
    b.absW = g.ceil(Math.max(b.minTitleBoxW + 8, Math.max(...kids.map((k) => k.x + k.w)) + SIDE - b.absX));
    b.absH = g.ceil(Math.max(...kids.map((k) => k.y + k.h)) + SIDE - b.absY);
    absBox.set(b.id, { x: b.absX, y: b.absY, w: b.absW, h: b.absH });
  }
  return relativePositions(absBox, hierarchy);
}
