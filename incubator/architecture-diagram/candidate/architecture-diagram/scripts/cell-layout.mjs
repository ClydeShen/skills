// Saved grid seeds use fixed cells. Semantic seeds use the same containment tree and inferred ranks.
// Each row and column takes only the space its content needs: icon and caption extents, every boundary edge
// that opens or closes there, a connector label crossing the gap, and the length a dashed connector needs to
// show its dashes.
import { renderedTextSize, setStyleKey } from './ortho-layout.mjs';
import { LABEL_ROOM } from './routes.mjs';

const SIDE = 16;
// Room for one connector track in a rank gap or along a boundary wall, matching the router's track pitch.
export const TRACK = 24;
const COL_CLEAR = 16;
const ROW_CLEAR = 24;
const ROW_LABEL_CLEAR = 40;
// check-layout asks for 73; one 16-unit grid step of headroom absorbs snapping of nodes and outlines.
const DASH_MIN = 96;
// Share of the common span that both neighbours must already cover before they are stretched to it.
const EVEN_SHARE = 0.6;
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
//
// `channels` (optional) is the demand that routing measured on a first pass, see `measureDemand`. It only widens:
// the free channel between two ranks grows to hold its parallel tracks and labels, and a boundary wall grows to
// hold the connectors running along its inside. A channel that is already roomy stays as it is.
//
// `labelRoom` scales the line kept beside each label along the columns; a page at its width limit gives it up first.
// `even` stretches a boundary to the edges of a neighbour of similar size, see `evenOut`.
export function compactRanks(spec, hierarchy, g, channels = null, labelRoom = 1, even = false) {
  const { nodes, boundaries, boundaryMap, postOrder } = hierarchy;
  // Extra padding beyond today's: the SIDE padding already hosts one tight track; the title band is never free.
  const wallPad = (b, side) => {
    const tracks = channels?.walls?.get(b.id)?.[side] ?? 0;
    return side === 'top' ? tracks * TRACK : Math.max(0, tracks * TRACK - SIDE);
  };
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
        (horizontal ? SIDE + wallPad(b, 'left') : b.padTop + wallPad(b, 'top')) +
        Math.max(...kids.filter((k) => spans.get(k.id)[first] === s[first]).map((k) => extents.get(k.id).before));
      let after =
        SIDE +
        wallPad(b, horizontal ? 'right' : 'bottom') +
        Math.max(...kids.filter((k) => spans.get(k.id)[last] === s[last]).map((k) => extents.get(k.id).after));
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
    // disjoint scopes on the path. Adjacent dashed ports need three dashes, and
    // a labelled line needs room beside its label.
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
      const support = e.kind === 'support';
      const beside = 2 * (support ? LABEL_ROOM.dashed : LABEL_ROOM.solid);
      const room = !label ? 0 : horizontal ? (labelRoom ? label.w + beside * labelRoom : 0) : label.h + beside;
      if (support || label) {
        const extra = (item) =>
          boundaryMap.has(item.id)
            ? 0
            : horizontal
              ? item.extHalfW - item.iconW / 2
              : item === a
                ? item.totalH - item.iconH - item.above
                : item.above;
        separate(a, b, Math.max(support ? 80 : 0, room) - extra(a) - extra(b));
      }
    }
    const resolve = () => {
      const at = positions.slice();
      for (let j = 0; j < count; j++) {
        for (const [i, gap] of gaps[j]) at[j] = Math.max(at[j], at[i] + gap);
        at[j] = g.ceil(at[j]);
      }
      return at;
    };
    // Measured demand is a minimum for the free channel between the content of neighbouring ranks (their
    // icon and caption extents), so one more constraint `previous rank + extents + demand` is enough: it never
    // shrinks a gap and leaves multi-rank constraints intact.
    const axisDemand = horizontal ? channels?.cols : channels?.rows;
    if (axisDemand?.size) {
      const reach = (rank, key) =>
        Math.max(0, ...nodes.filter((n) => (horizontal ? n.c : n.r) === rank).map((n) => extents.get(n.id)[key]));
      for (const [j, d] of axisDemand) {
        const need = (d.tracks ?? 0) * TRACK + (d.label ?? 0);
        if (j > 0 && j < count && need > 0) gaps[j].push([j - 1, reach(j - 1, 'after') + need + reach(j, 'before')]);
      }
    }
    const resolved = resolve();
    return resolved;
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
  // Sibling boundaries stacked along one axis that open or close on the same rank share that outer edge.
  const align = (group) => {
    const box = (b) => absBox.get(b.id);
    const set = (b, x0, y0, x1, y1) => {
      Object.assign(b, { absX: x0, absY: y0, absW: x1 - x0, absH: y1 - y0 });
      absBox.set(b.id, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    };
    for (let pass = 0, changed = true; changed && pass <= group.length; pass++) {
      changed = false;
      for (const a of group) {
        for (const b of group) {
          if (a === b) continue;
          const s = spans.get(a.id),
            t = spans.get(b.id);
          const across = s.c0 <= t.c1 && t.c0 <= s.c1;
          const down = s.r0 <= t.r1 && t.r0 <= s.r1;
          if (across === down) continue;
          const [p, q] = [box(a), box(b)];
          let [x0, y0, x1, y1] = [p.x, p.y, p.x + p.w, p.y + p.h];
          if (across) {
            if (s.c1 === t.c1) x1 = Math.max(x1, q.x + q.w);
            if (s.c0 === t.c0) x0 = Math.min(x0, q.x);
          } else {
            if (s.r1 === t.r1) y1 = Math.max(y1, q.y + q.h);
            if (s.r0 === t.r0) y0 = Math.min(y0, q.y);
          }
          if (x0 === p.x && y0 === p.y && x1 === p.x + p.w && y1 === p.y + p.h) continue;
          set(a, x0, y0, x1, y1);
          changed = true;
        }
      }
    }
  };
  // Areas of nearly the same size with edges out of line look unplanned. Stretch both to their common edges when
  // each already covers most of that span and only empty space is taken; a bigger stretch would add a void.
  const evenOut = (group, nodes) => {
    const taken = new Map([
      ...group.map((b) => [b, absBox.get(b.id)]),
      ...nodes.map((n) => [n, { x: n.extLeft, y: n.absY - n.above, w: n.extRight - n.extLeft, h: n.totalH }]),
    ]);
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const pair = [group[i], group[j]];
        const [p, q] = pair.map((b) => taken.get(b));
        const across = p.x < q.x + q.w && q.x < p.x + p.w;
        const down = p.y < q.y + q.h && q.y < p.y + p.h;
        if (across === down) continue;
        const [at, size] = across ? ['x', 'w'] : ['y', 'h'];
        const lo = Math.min(p[at], q[at]);
        const span = Math.max(p[at] + p[size], q[at] + q[size]) - lo;
        if (Math.min(p[size], q[size]) < EVEN_SHARE * span) continue;
        const next = [p, q].map((box) => ({ ...box, [at]: lo, [size]: span }));
        const free = [...taken].every(
          ([item, box]) =>
            pair.includes(item) ||
            next.every(
              (b) =>
                b.x >= box.x + box.w + ROW_CLEAR ||
                box.x >= b.x + b.w + ROW_CLEAR ||
                b.y >= box.y + box.h + ROW_CLEAR ||
                box.y >= b.y + b.h + ROW_CLEAR,
            ),
        );
        if (!free) continue;
        pair.forEach((b, k) => {
          const { x, y, w, h } = next[k];
          Object.assign(b, { absX: x, absY: y, absW: w, absH: h });
          absBox.set(b.id, next[k]);
          taken.set(b, next[k]);
        });
      }
    }
  };
  for (const b of postOrder) {
    align(b.childBoundaries);
    if (even) evenOut(b.childBoundaries, b.childNodes);
    const kids = [
      ...b.childNodes.map((n) => ({ x: n.extLeft, y: n.absY - n.above, w: n.extRight - n.extLeft, h: n.totalH })),
      ...b.childBoundaries.map((c) => absBox.get(c.id)),
    ];
    b.absX = g.floor(Math.min(...kids.map((k) => k.x)) - SIDE - wallPad(b, 'left'));
    b.absY = g.floor(Math.min(...kids.map((k) => k.y)) - b.padTop - wallPad(b, 'top'));
    b.absW = g.ceil(
      Math.max(b.minTitleBoxW + 8, Math.max(...kids.map((k) => k.x + k.w)) + SIDE + wallPad(b, 'right') - b.absX),
    );
    b.absH = g.ceil(Math.max(...kids.map((k) => k.y + k.h)) + SIDE + wallPad(b, 'bottom') - b.absY);
    absBox.set(b.id, { x: b.absX, y: b.absY, w: b.absW, h: b.absH });
  }
  align(hierarchy.rootBoundaries);
  if (even) evenOut(hierarchy.rootBoundaries, hierarchy.rootNodes);
  const layout = relativePositions(absBox, hierarchy);
  layout.ranks = { cols, rows };
  return layout;
}

// Measure what the routed connectors need from the grid: for every rank gap and boundary wall, how many
// connectors run parallel to it at the same time (a sweep over their extents, so lines in different stretches
// share a track) and how wide or tall the labels sitting in a gap are.
export function measureDemand(edges, layout, hierarchy) {
  const { cols, rows } = layout.ranks;
  const { nodes, boundaries } = hierarchy;
  const spanOf = (items, lo, hi) => {
    const out = Array.from({ length: items.reduce((m, n) => Math.max(m, n.rank + 1), 0) }, () => ({
      lo: Infinity,
      hi: -Infinity,
    }));
    for (const n of items) {
      out[n.rank].lo = Math.min(out[n.rank].lo, lo(n));
      out[n.rank].hi = Math.max(out[n.rank].hi, hi(n));
    }
    return out;
  };
  const cellX = spanOf(
    nodes.map((n) => ({ rank: n.c, n })),
    (i) => i.n.extLeft,
    (i) => i.n.extRight,
  );
  const cellY = spanOf(
    nodes.map((n) => ({ rank: n.r, n })),
    (i) => i.n.absY - i.n.above,
    (i) => i.n.absY - i.n.above + i.n.totalH,
  );
  const gapOf = (v, pos, ext) => {
    for (let j = 1; j < pos.length; j++) {
      const lo = ext[j - 1]?.hi ?? pos[j - 1];
      const hi = ext[j]?.lo ?? pos[j];
      if (v > Math.max(lo, pos[j - 1]) && v < Math.min(hi, pos[j])) return j;
    }
    return -1;
  };
  const runs = { cols: new Map(), rows: new Map() };
  const walls = new Map();
  const inner = new Map(
    boundaries.map((b) => {
      const kids = [
        ...b.childNodes.map((n) => ({
          x0: n.extLeft,
          x1: n.extRight,
          y0: n.absY - n.above,
          y1: n.absY - n.above + n.totalH,
        })),
        ...b.childBoundaries.map((c) => {
          const k = layout.absBox.get(c.id);
          return { x0: k.x, x1: k.x + k.w, y0: k.y, y1: k.y + k.h };
        }),
      ];
      return [
        b.id,
        {
          left: Math.min(...kids.map((k) => k.x0)),
          right: Math.max(...kids.map((k) => k.x1)),
          top: Math.min(...kids.map((k) => k.y0)),
          bottom: Math.max(...kids.map((k) => k.y1)),
        },
      ];
    }),
  );
  const add = (map, key, id, lo, hi) => {
    if (!map.has(key)) map.set(key, new Map());
    const m = map.get(key);
    const r = m.get(id);
    if (r) [r.lo, r.hi] = [Math.min(r.lo, lo), Math.max(r.hi, hi)];
    else m.set(id, { lo, hi });
  };
  for (const e of edges) {
    const route = e.route ?? [];
    for (let k = 1; k < route.length; k++) {
      const [p, q] = [route[k - 1], route[k]];
      const vertical = Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) > 8;
      const horizontal = Math.abs(p.y - q.y) < 0.5 && Math.abs(p.x - q.x) > 8;
      if (!vertical && !horizontal) continue;
      const [along, across] = vertical ? [[p.y, q.y], p.x] : [[p.x, q.x], p.y];
      const [lo, hi] = [Math.min(...along), Math.max(...along)];
      const j = gapOf(across, vertical ? cols : rows, vertical ? cellX : cellY);
      if (j > 0) add(vertical ? runs.cols : runs.rows, j, e.id, lo, hi);
      for (const b of boundaries) {
        const box = layout.absBox.get(b.id);
        const wall = inner.get(b.id);
        const [a0, a1, side0, side1, in0, in1, lo0, hi0] = vertical
          ? [box.x, box.x + box.w, 'left', 'right', wall.left, wall.right, box.y, box.y + box.h]
          : [box.y, box.y + box.h, 'top', 'bottom', wall.top, wall.bottom, box.x, box.x + box.w];
        if (hi <= lo0 || lo >= hi0) continue;
        const side = across > a0 && across < in0 ? side0 : across < a1 && across > in1 ? side1 : null;
        if (side) add(walls, `${b.id}|${side}`, e.id, lo, hi);
      }
    }
  }
  const depth = (m) => {
    const events = [...m.values()].flatMap(({ lo, hi }) => [
      [lo, 1],
      [hi - 1, -1],
    ]);
    events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let now = 0,
      best = 0;
    for (const [, d] of events) {
      now += d;
      best = Math.max(best, now);
    }
    return best;
  };
  const demand = { cols: new Map(), rows: new Map(), walls: new Map() };
  for (const axis of ['cols', 'rows']) {
    for (const [j, m] of runs[axis]) demand[axis].set(j, { tracks: depth(m), label: 0 });
  }
  for (const [key, m] of walls) {
    const [id, side] = key.split('|');
    demand.walls.set(id, { ...demand.walls.get(id), [side]: depth(m) });
  }
  for (const e of edges) {
    const box = e.labelBox;
    if (!box) continue;
    for (const [axis, pos, ext, mid, size] of [
      ['cols', cols, cellX, box.x + box.w / 2, box.w],
      ['rows', rows, cellY, box.y + box.h / 2, box.h],
    ]) {
      const j = gapOf(mid, pos, ext);
      if (j <= 0) continue;
      const d = demand[axis].get(j) ?? { tracks: 0, label: 0 };
      demand[axis].set(j, { ...d, label: Math.max(d.label, size) });
    }
  }
  return demand;
}
