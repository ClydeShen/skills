// Deterministic multistart placement. The annealer works on ranks, before
// measuring text or assigning ports. Each scope moves as a unit or rearranges
// its own children. A move can never reparent an element.

import { TRACK } from './cell-layout.mjs';
import { SPACING } from './design-tokens.mjs';
import { count as bump, span } from './profile.mjs';
import { PlacementConflict } from './zones.mjs';

// Spine band: the main path stays on one cross-axis band. Each cross-axis rank
// a consecutive spine pair is apart costs SPINE_STEP, and each rank the whole
// spine spans costs SPINE_SPAN. A rank of wire costs ~10-14 and a crossing 36-65,
// so a step (30) outweighs a wire rank but a single crossing still outweighs one
// step; nesting that forces a step simply pays it.
const SPINE_STEP = 30;
const SPINE_SPAN = 20;
// The routed score is ~10x the placement cost; the final choice among routed
// candidates counts the same band cost at this multiple.
const ROUTED_BAND = 3;

// Experiment A (DIAGRAM_PLACE_DEMAND=1): RUDY-style routing demand per rank gap. Each edge puts one track of
// demand on the column gaps its vertical leg can use (spread over the dx gaps of its bounding box) and one on
// the row gaps its horizontal leg can use (spread over the dy gaps). A gap carries DEMAND_FREE tracks inside
// the node margins; the gap width the page cost already estimates adds one track per TRACK beyond the 24 base.
// Each track over capacity costs DEMAND_WEIGHT squared: one over ~ one rank of wire (10-14), two over ~ 48,
// the price of one crossing (36-65), and always below a spine step (30) for a single track. Support edges
// count DEMAND_SUPPORT of a main edge because they reroute more freely.
const DEMAND_FREE = 2;
const DEMAND_WEIGHT = 12;
const DEMAND_SUPPORT = 0.5;
const DEMAND_BASE_GAP = 24;

/**
 * Convex congestion penalty over rank gaps. edges: {x1, y1, x2, y2, main} in compacted ranks; colGap[k] and
 * rowGap[k] are the widths between rank k-1 and k (index 0 unused). Pure and deterministic.
 */
export function demandCost(edges, colGap, rowGap) {
  const cols = new Float64Array(colGap.length + 1);
  const rows = new Float64Array(rowGap.length + 1);
  for (const e of edges) {
    const weight = e.main ? 1 : DEMAND_SUPPORT;
    const dx = Math.abs(e.x2 - e.x1),
      dy = Math.abs(e.y2 - e.y1);
    if (dy && dx) {
      const left = Math.min(e.x1, e.x2),
        top = Math.min(e.y1, e.y2);
      for (let k = 1; k <= dx; k++) cols[left + k] += weight / dx;
      for (let k = 1; k <= dy; k++) rows[top + k] += weight / dy;
    }
  }
  let cost = 0;
  for (const [demand, gaps] of [
    [cols, colGap],
    [rows, rowGap],
  ]) {
    for (let k = 1; k < gaps.length; k++) {
      const capacity = DEMAND_FREE + Math.max(0, gaps[k] - DEMAND_BASE_GAP) / TRACK;
      const over = demand[k] - capacity;
      if (over > 0) cost += DEMAND_WEIGHT * over * over;
    }
  }
  return cost;
}

function randomSequence(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function moveRank(pos, axis, from, to) {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const step = Math.sign(from - to);
  for (let i = axis; i < pos.length; i += 2) {
    if (pos[i] === from) pos[i] = to;
    else if (pos[i] >= low && pos[i] <= high) pos[i] += step;
  }
}

export function flowJoins(spec) {
  const edges = spec.edges ?? [];
  const byId = new Map(edges.map((edge) => [edge.id, edge]));
  const joins = new Map();
  const include = (a, b) => {
    if (a && b && a.to === b.from && a.id !== b.id) joins.set(JSON.stringify([a.id, b.id]), [a, b]);
  };
  for (const path of spec.primaryPaths ?? []) {
    for (let i = 1; i < path.length; i++) include(byId.get(path[i - 1]), byId.get(path[i]));
  }
  // Consecutive numbered relationships also express order when their
  // endpoints meet, even when each step is a separate flow entry.
  const byStep = Map.groupBy(
    edges.filter((e) => Number.isInteger(e.step)),
    (e) => e.step,
  );
  for (const [step, current] of byStep) {
    const next = byStep.get(step + 1);
    if (current.length === 1 && next?.length === 1) include(current[0], next[0]);
  }
  return [...joins.values()];
}

function placementGraph(spec) {
  const nodes = spec.nodes;
  const count = nodes.length;
  const items = [...nodes, ...(spec.boundaries ?? [])];
  const ids = new Map(items.map((item, i) => [item.id, i]));
  const root = items.length;
  const children = Array.from({ length: root + 1 }, () => []);
  const parents = items.map((item, i) => ids.get(i < count ? item.boundary : item.parent) ?? root);
  for (const [i, parent] of parents.entries()) children[parent].push(i);
  const members = [];
  const groups = [];
  const siblings = [];
  function collect(i) {
    if (i < count) {
      members[i] = [i];
      return members[i];
    }
    members[i] = children[i].flatMap(collect);
    for (const [k, first] of children[i].entries()) {
      for (const second of children[i].slice(k + 1)) siblings.push([first, second]);
    }
    groups.push(i);
    return members[i];
  }
  collect(root);
  const links = (spec.edges ?? []).map((e) => ({
    id: e.id,
    a: ids.get(e.from),
    b: ids.get(e.to),
    main: e.kind === 'main',
    pressure: 0,
    gap: Math.max(e.kind === 'support' ? 80 : 24, (e.label?.length ?? 0) * 7 + (e.step ? 34 : 20)),
  }));
  const turns = flowJoins(spec).map(([a, b]) => [ids.get(a.from), ids.get(a.to), ids.get(b.to)]);
  const degree = new Int32Array(root);
  for (const { a, b, main } of links)
    if (main) {
      degree[a]++;
      degree[b]++;
    }
  const movable = items.map((_, i) => i).filter((i) => children[parents[i]].length > 1);
  const symbol = items.map((item) => Boolean(item.iconTitle));
  const entry = items.map((item) => item.role === 'actor' || item.role === 'entry');
  const actor = items.map((item) => item.role === 'actor');
  const reverse = items.map((item) => ['data', 'messaging', 'external'].includes(item.role));
  // View spine: node indices that must progress forward along one axis. The
  // constraint is hard (see spineLegal); equal ranks only cost extra.
  const spineAxis = spec.direction === 'tb' ? 1 : 0;
  const spine = [];
  for (const id of spec.spine ?? []) {
    const i = ids.get(id);
    if (i !== undefined && i < count && !spine.includes(i)) spine.push(i);
  }
  const spineOn = spine.length >= 2;
  const boxes = Array.from({ length: root + 1 }, () => ({ l: 0, r: 0, t: 0, b: 0 }));
  const before = new Int32Array(count * 3 + 4);
  function compact(pos, axis) {
    let low = Infinity;
    let high = -Infinity;
    for (let j = axis; j < 2 * count; j += 2) {
      low = Math.min(low, pos[j]);
      high = Math.max(high, pos[j]);
    }
    before.fill(0, 0, high - low + 1);
    for (let j = axis; j < 2 * count; j += 2) before[pos[j] - low] = 1;
    let rank = 0;
    for (let j = 0; j <= high - low; j++) if (before[j]) before[j] = rank++;
    for (let j = axis; j < 2 * count; j += 2) pos[j] = before[pos[j] - low];
  }
  function measure(pos) {
    compact(pos, 0);
    compact(pos, 1);
    for (let i = 0; i < count; i++) {
      const s = boxes[i];
      s.r = s.l = pos[2 * i];
      s.b = s.t = pos[2 * i + 1];
    }
    for (const i of groups) {
      const s = boxes[i];
      s.l = s.t = Infinity;
      s.r = s.b = -Infinity;
      for (const j of children[i]) {
        const c = boxes[j];
        s.l = Math.min(s.l, c.l);
        s.r = Math.max(s.r, c.r);
        s.t = Math.min(s.t, c.t);
        s.b = Math.max(s.b, c.b);
      }
    }
    for (const [i, j] of siblings) {
      const a = boxes[i],
        b = boxes[j];
      if (a.l <= b.r && b.l <= a.r && a.t <= b.b && b.t <= a.b) return false;
    }
    return true;
  }

  // Estimate congestion before the more expensive port and track search.
  // Penalize blocked sightlines, angular crossings and long main paths.
  const limit = Math.min(7, Math.ceil(Math.sqrt(count * 1.8)));
  const margins = Array.from({ length: count }, () => ({ l: 0, r: 0, t: 0, b: 0, gap: 0 }));
  const half = nodes.map((n) => (n.iconTitle ? Math.min(60, Math.max(36, (n.label?.length ?? 0) * 3.8)) : 56));
  let profile = 0;
  const demandOn = process.env.DIAGRAM_PLACE_DEMAND === '1';
  const demandEdges = links.map((e) => ({ x1: 0, y1: 0, x2: 0, y2: 0, main: e.main }));
  const rowGap = [];
  const ancestors = nodes.map((_, i) => {
    const chain = [];
    for (let j = parents[i]; j !== root; j = parents[j]) chain.push(j);
    return chain;
  });
  // Estimate rendered width and height from the actual stacks of borders
  // and horizontal label lengths. Six columns can be wider than seven.
  function pageCost(w, h) {
    for (let i = 0; i < Math.max(w, h); i++) {
      const m = margins[i];
      m.l = m.r = m.t = m.b = 0;
      m.gap = 24;
    }
    for (let i = 0; i < count; i++) {
      const { l: x, t: y } = boxes[i];
      let left = half[i],
        right = half[i],
        top = 36,
        bottom = symbol[i] ? 66 : 32;
      for (const j of ancestors[i]) {
        const box = boxes[j];
        if (box.l === x) left += 16;
        if (box.r === x) right += 16;
        if (box.t === y) top += 38;
        if (box.b === y) bottom += 16;
      }
      const c = margins[x],
        r = margins[y];
      c.l = Math.max(c.l, left);
      c.r = Math.max(c.r, right);
      r.t = Math.max(r.t, top);
      r.b = Math.max(r.b, bottom);
    }
    for (const { a, b, gap } of links) {
      const s = boxes[a],
        t = boxes[b];
      if (a >= count || b >= count || s.t !== t.t || Math.abs(s.l - t.l) !== 1) continue;
      const m = margins[Math.max(s.l, t.l)];
      m.gap = Math.max(m.gap, gap + (symbol[a] ? 36 - half[a] : 0) + (symbol[b] ? 36 - half[b] : 0));
    }
    let width = 0,
      height = 160;
    for (let i = 0; i < w; i++) width += margins[i].l + margins[i].r + margins[i].gap;
    for (let i = 0; i < h; i++) height += margins[i].t + margins[i].b + 24;
    return (
      Math.max(0, width - SPACING.maxPageWidth + 28) * (profile === 2 ? 5 : 1.3) +
      Math.max(0, height - width) * (profile === 2 ? 1 : 0.23) +
      Math.abs(height - width * 0.8) * 0.07 +
      (height + width) * 0.04
    );
  }
  // Cross-axis spread of the spine: a step per rank between consecutive nodes
  // plus the total span. Zero when the spine sits on one band.
  function band(pos) {
    const cross = 1 - spineAxis;
    let low = Infinity,
      high = -Infinity,
      cost = 0;
    for (let k = 0; k < spine.length; k++) {
      const c = pos[2 * spine[k] + cross];
      low = Math.min(low, c);
      high = Math.max(high, c);
      if (k) cost += SPINE_STEP * Math.abs(c - pos[2 * spine[k - 1] + cross]);
    }
    return spineOn ? cost + SPINE_SPAN * (high - low) : 0;
  }
  function score(pos) {
    if (!measure(pos)) return Infinity;
    // compact() maps ranks strictly monotonically, so the order and the ties
    // of the spine survive it; check the compacted ranks.
    let ties = 0,
      bandCost = 0;
    if (spineOn) {
      for (let k = 1; k < spine.length; k++) {
        const d = pos[2 * spine[k] + spineAxis] - pos[2 * spine[k - 1] + spineAxis];
        if (d < 0) return Infinity;
        if (d === 0) ties++;
      }
      bandCost = band(pos);
    }
    const w = boxes[root].r + 1,
      h = boxes[root].b + 1;
    let cost = pageCost(w, h) + 90 * Math.max(0, w - limit) ** 2 + w * h + 30 * ties + bandCost;
    if (demandOn) {
      cost += span('place.demandCost', () => {
        for (let k = 0; k < links.length; k++) {
          const s = boxes[links[k].a],
            t = boxes[links[k].b],
            d = demandEdges[k];
          d.x1 = (s.l + s.r) >> 1;
          d.y1 = (s.t + s.b) >> 1;
          d.x2 = (t.l + t.r) >> 1;
          d.y2 = (t.t + t.b) >> 1;
        }
        rowGap.length = h;
        rowGap.fill(DEMAND_BASE_GAP);
        return demandCost(
          demandEdges,
          margins.slice(0, w).map((m) => m.gap),
          rowGap,
        );
      });
    }
    for (const [a, b, c] of profile ? turns : []) {
      const x = (i) => boxes[i].l + boxes[i].r;
      const y = (i) => boxes[i].t + boxes[i].b;
      const dx1 = x(b) - x(a),
        dy1 = y(b) - y(a);
      const dx2 = x(c) - x(b),
        dy2 = y(c) - y(b);
      if (dx1 * dy2 !== dy1 * dx2 || dx1 * dx2 + dy1 * dy2 <= 0) cost += 20;
    }
    for (const i of groups) {
      const b = boxes[i];
      cost += ((b.r - b.l + 1) * (b.b - b.t + 1) - members[i].length) * 0.8;
    }
    for (let k = 0; k < links.length; k++) {
      const e = links[k];
      const { a, b, main } = e;
      const s = boxes[a],
        t = boxes[b];
      const x = (s.l + s.r) / 2,
        y = (s.t + s.b) / 2;
      const dx = (t.l + t.r) / 2 - x,
        dy = (t.t + t.b) / 2 - y;
      const weight = (main ? 1.4 : 0.78) + e.pressure;
      const forward = main && !reverse[a] && !reverse[b];
      let wire = 10 * Math.abs(dx) + 9 * Math.abs(dy);
      if (main && actor[a]) wire += 24 * x + 12 * Math.abs(dy);
      if (main && entry[a] && entry[b]) wire += 16 * Math.abs(dy);
      if (dx && dy) wire += 13;
      if (!dx && (dy > 0 ? symbol[a] : symbol[b])) wire += 18;
      if (forward && dx <= 0) wire += entry[a] ? 48 : dx < 0 ? 22 : 10;
      if (forward && dy < 0) wire += 3;
      if (!main && !degree[a] && !degree[b] && dy) wire += 4;
      const minX = Math.min(x, x + dx),
        maxX = Math.max(x, x + dx);
      const minY = Math.min(y, y + dy),
        maxY = Math.max(y, y + dy);
      let hv = 0,
        vh = 0;
      for (let i = 0; i < count; i++) {
        const u = pos[i * 2],
          v = pos[i * 2 + 1];
        if (u < minX || u > maxX || v < minY || v > maxY || i === a || i === b) continue;
        if (v === y || u === x + dx) hv++;
        if (u === x || v === y + dy) vh++;
      }
      wire += 25 * Math.min(hv, vh) + 3 * Math.max(hv, vh);
      cost += weight * wire;
      for (let j = 0; j < k; j++) {
        const f = links[j];
        if (f.a === a || f.a === b || f.b === a || f.b === b) continue;
        const p = boxes[f.a],
          q = boxes[f.b];
        const px = (p.l + p.r) / 2 - x,
          py = (p.t + p.b) / 2 - y;
        const qx = (q.l + q.r) / 2 - x,
          qy = (q.t + q.b) / 2 - y;
        if ((dx * py - dy * px) * (dx * qy - dy * qx) >= 0) continue;
        const side = px * qy - py * qx;
        if (side * (side + dx * (py - qy) + dy * (qx - px)) < 0)
          cost += (main && f.main ? 65 : 36) * (1 + e.pressure + f.pressure);
      }
    }
    return cost;
  }
  // Grow a legal start outward from the spine. Spine node k takes axis rank k,
  // every other node joins the rank of a placed neighbour, and each scope then
  // stacks its children on the cross axis (lowest free offset, spine-carrying
  // children first) so siblings with overlapping axis intervals never overlap.
  const near = Array.from({ length: count }, () => []);
  for (const { a, b } of links) {
    if (a < count && b < count && a !== b) {
      near[a].push({ to: b, out: true });
      near[b].push({ to: a, out: false });
    }
  }
  function spineStart(width) {
    const axis = spineAxis;
    const rank = new Array(count).fill(null);
    for (const [k, i] of spine.entries()) rank[i] = k;
    const queue = [...spine];
    const shifted = Boolean(width & 1);
    for (let q = 0; q < queue.length; q++) {
      const p = queue[q];
      for (const { to, out } of near[p]) {
        if (rank[to] !== null) continue;
        rank[to] = rank[p] + (shifted ? (out ? 1 : -1) : 0);
        queue.push(to);
      }
    }
    for (let i = 0, n = 0; i < count; i++) if (rank[i] === null) rank[i] = n++ % spine.length;
    const low = Math.min(...rank);
    const cross = new Array(count).fill(0);
    const first = members.map((m) => Math.min(...m.map((j) => spine.indexOf(j) + 1 || Infinity)));
    function lay(i) {
      const placed = [];
      for (const c of children[i]
        .filter((c) => members[c].length)
        .sort(
          (x, y) =>
            first[x] - first[y] ||
            Math.min(...members[x].map((j) => rank[j])) - Math.min(...members[y].map((j) => rank[j])) ||
            x - y,
        )) {
        const h = c < count ? 1 : lay(c);
        const ranks = members[c].map((j) => rank[j]);
        const lo = Math.min(...ranks),
          hi = Math.max(...ranks);
        let off = 0;
        while (placed.some((p) => lo <= p.hi && p.lo <= hi && off <= p.off + p.h - 1 && p.off <= off + h - 1)) off++;
        for (const j of members[c]) cross[j] += off;
        placed.push({ lo, hi, off, h });
      }
      return Math.max(0, ...placed.map((p) => p.off + p.h));
    }
    const height = lay(root);
    const pos = new Int32Array(count * 2);
    for (let i = 0; i < count; i++) {
      pos[2 * i + axis] = rank[i] - low;
      pos[2 * i + 1 - axis] = width & 2 ? height - 1 - cross[i] : cross[i];
    }
    return pos;
  }
  function initial(width) {
    if (spineOn) return spineStart(width);
    // A depth-first column of leaves is always legal, including for
    // disconnected components and trees consisting of single-child scopes.
    const pos = new Int32Array(count * 2);
    function pack(i) {
      if (i < count) return [1, 1];
      let x = 0,
        y = 0,
        row = 0,
        widest = 0;
      for (const j of children[i]) {
        const [w, h] = pack(j);
        if (x && x + w > width) {
          y += row;
          row = x = 0;
        }
        for (const node of members[j]) {
          pos[2 * node] += x;
          pos[2 * node + 1] += y;
        }
        x += w;
        widest = Math.max(widest, x);
        row = Math.max(row, h);
      }
      return [widest, y + row];
    }
    pack(root);
    return pos;
  }
  function search(start, seed, feedback, iterations) {
    const rand = randomSequence(seed);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    for (const link of links) link.pressure = feedback?.get(link.id) ?? 0;
    let current = start.slice(),
      best = current;
    let now = score(current),
      minimum = now;
    if (!movable.length) return { pos: best, cost: minimum };
    const focus = links.filter((link) => link.pressure);
    const next = new Int32Array(count * 2);
    for (let turn = 0; turn < iterations; turn++) {
      next.set(current);
      let i = pick(movable);
      const link = focus.length && rand() < 0.35 ? pick(focus) : null;
      if (link) {
        i = rand() < 0.5 ? link.a : link.b;
        while (parents[i] !== root && rand() < 0.4) i = parents[i];
      }
      const group = members[i];
      const mode = rand();
      const axis = rand() < 0.5 ? 0 : 1;
      if (mode < 0.19) {
        // Mirror or rotate the contents of a whole scope.
        const scope = groups[Math.floor(rand() * groups.length)];
        const pivot = members[scope];
        let first = count,
          last = 0,
          top = count;
        for (const j of pivot) {
          first = Math.min(first, current[2 * j + axis]);
          last = Math.max(last, current[2 * j + axis]);
          top = Math.min(top, current[2 * j + 1 - axis]);
        }
        const flip = rand() < 0.65;
        for (const j of pivot) {
          const c = 2 * j + axis,
            r = 2 * j + 1 - axis;
          next[c] = flip ? first + last - current[c] : first + current[r] - top;
          if (!flip) next[r] = top + current[c] - first;
        }
      } else if (mode < 0.38) {
        const peer = pick(children[parents[i]]);
        if (peer === i) continue;
        const a = 2 * group[0],
          b = 2 * members[peer][0];
        const dx = current[a] - current[b],
          dy = current[a + 1] - current[b + 1];
        for (const j of group) {
          next[2 * j] -= dx;
          next[2 * j + 1] -= dy;
        }
        for (const j of members[peer]) {
          next[2 * j] += dx;
          next[2 * j + 1] += dy;
        }
      } else if (mode < 0.48) {
        // Reorder a complete row or column, crossing subtree boundaries.
        const from = current[group[0] * 2 + axis],
          to = current[2 * Math.floor(rand() * count) + axis];
        if (from === to) continue;
        moveRank(next, axis, from, to);
      } else {
        const anchor = 2 * pick(group);
        let dx = 0,
          dy = 0;
        if (mode < 0.72) {
          const near = link ? pick(members[link.a === i ? link.b : link.a]) : Math.floor(rand() * count);
          dx = current[2 * near] - current[anchor];
          dy = current[2 * near + 1] - current[anchor + 1];
        }
        const step = rand() < 0.5 ? 1 : -1;
        if (axis === 0) dx += step;
        else dy += step;
        if (rand() < 0.2) {
          // Insert space for the move instead of waiting for a vacancy.
          const at = current[anchor + axis] + (axis ? dy : dx) + (step < 0 ? 1 : 0);
          for (let c = axis; c < next.length; c += 2) if (next[c] >= at) next[c]++;
          if (step < 0) {
            if (axis) dy++;
            else dx++;
          }
        }
        for (const j of group) {
          next[2 * j] = current[2 * j] + dx;
          next[2 * j + 1] = current[2 * j + 1] + dy;
        }
      }
      const value = score(next);
      const temp = (feedback ? 18 : 44) * (1 - turn / iterations) ** 2 + 0.08;
      if (value < now || (Number.isFinite(value) && rand() < Math.exp((now - value) / temp))) {
        current = next.slice();
        now = value;
        if (now < minimum) {
          best = current;
          minimum = now;
        }
      }
    }
    return { pos: best, cost: minimum };
  }
  // Move one of the troubled endpoints, or its entire enclosing scope. Keep
  // alternatives that preserve all sibling separations. A low proxy cost is
  // only a shortlist criterion, the decision always uses full routing.
  function alternatives(pos, feedback, seen, critical) {
    const proposals = [];
    const tried = new Set();
    const visit = (candidate, item) => {
      const cost = score(candidate);
      if (!Number.isFinite(cost)) return;
      const key = candidate.join(',');
      if (seen.has(key) || tried.has(key)) return;
      tried.add(key);
      proposals.push({ pos: candidate, cost, item, profile });
    };
    const affected = new Map();
    for (const link of links) {
      link.pressure = feedback.get(link.id) ?? 0;
      if (!link.pressure || (critical?.size && !critical.has(link.id))) continue;
      for (const end of [link.a, link.b]) {
        let weight = link.pressure;
        for (let item = end; item !== root; item = parents[item]) {
          if (children[parents[item]].length > 1) affected.set(item, (affected.get(item) ?? 0) + weight);
          weight *= 0.4;
        }
      }
    }
    const w = Math.max(...pos.filter((_, i) => !(i % 2)));
    const h = Math.max(...pos.filter((_, i) => i % 2));
    for (const item of affected.keys()) {
      const anchor = members[item][0] * 2;
      for (const peer of children[parents[item]]) {
        if (item === peer) continue;
        const other = members[peer][0] * 2;
        const dx = pos[other] - pos[anchor],
          dy = pos[other + 1] - pos[anchor + 1];
        const next = pos.slice();
        for (const i of members[item]) {
          next[2 * i] += dx;
          next[2 * i + 1] += dy;
        }
        for (const i of members[peer]) {
          next[2 * i] -= dx;
          next[2 * i + 1] -= dy;
        }
        visit(next, item);
      }
      for (let x = -1; x <= w + 1; x++) {
        for (let y = -1; y <= h + 1; y++) {
          const next = pos.slice();
          for (const i of members[item]) {
            next[2 * i] += x - pos[anchor];
            next[2 * i + 1] += y - pos[anchor + 1];
          }
          visit(next, item);
        }
      }
      // Keep tracks that already share a rank aligned while moving them
      // together out of a congested channel.
      if (critical?.size) {
        for (const axis of [0, 1]) {
          const from = pos[anchor + axis];
          for (let to = 0; to <= (axis ? h : w); to++) {
            if (from === to) continue;
            const next = pos.slice();
            moveRank(next, axis, from, to);
            visit(next, item);
          }
        }
      }
    }
    // Diversify the first round so a single hub cannot use every route trial.
    proposals.sort((a, b) => (affected.get(b.item) ?? 0) - (affected.get(a.item) ?? 0) || a.cost - b.cost);
    const first = new Set();
    for (const proposal of proposals) {
      proposal.repeat = first.has(proposal.item);
      first.add(proposal.item);
    }
    return proposals.sort((a, b) => Number(a.repeat) - Number(b.repeat));
  }
  // Whether a position satisfies the hard constraints, on a copy.
  const legal = (pos) => Number.isFinite(score(pos.slice()));
  return { initial, search, alternatives, limit, legal, spineOn, band, setProfile: (value) => (profile = value) };
}

export function placeAndRoute(spec, evaluate, confirm) {
  const graph = placementGraph(spec);
  const { initial, alternatives, limit, spineOn, setProfile } = graph;
  const search = (...args) => span('search', () => graph.search(...args));
  const legal = (pos) => span('spineLegal', () => graph.legal(pos));
  const band = (pos) => span('spineBand', () => graph.band(pos));
  const count = spec.nodes.length;
  const seen = new Set();
  const failed = new Map();
  const candidates = [];
  const budget = Math.min(24000, count * 800);
  const starts = count < 4 ? 2 : count < 20 ? 14 : 24;
  // Keep candidates optimized for compact connections, flow continuity,
  // and page shape. Compare only routed results across these objectives.
  const groups = [[], [], []];
  for (let i = 0; i < starts; i++) {
    const start = initial(1 + ((i + 1) % limit));
    setProfile(0);
    groups[0].push({ ...search(start, 42 + 7919 * i, null, budget), profile: 0 });
    const profile = 1 + (i % 2);
    setProfile(profile);
    groups[profile].push({ ...search(start, 42 + 7919 * i, null, budget), profile });
  }
  for (const group of groups) group.sort((a, b) => a.cost - b.cost);
  for (let i = 0; i < starts / 2; i++) {
    for (const candidate of [groups[0][2 * i], groups[1][i], groups[0][2 * i + 1], groups[2][i]])
      if (candidate) candidates.push(candidate);
  }
  setProfile(2);

  let best,
    conflict,
    routed = 0,
    routeFailures = 0;
  // Large cases spend more on each full scene route. Keep enough trials
  // for all three placement profiles and reserve the rest for feedback.
  const routeLimit = Math.max(24, Math.ceil(1150 / Math.max(1, spec.edges?.length ?? 0)));
  const finalists = [];
  const rejected = new Set();
  const retries = [];
  const compare = (a, b) =>
    (a.report?.errors.length ?? 0) - (b.report?.errors.length ?? 0) ||
    a.score + ROUTED_BAND * band(a.pos) - (b.score + ROUTED_BAND * band(b.pos));
  const limitReached = () => best && !best.report?.errors.length && routed + routeFailures >= routeLimit;
  const attempt = ({ pos, profile = 2 }, first = []) => {
    if (!retries.length && limitReached()) return;
    const key = pos.join(',') + (first.length ? ':' + JSON.stringify(first) : '');
    if (seen.has(key)) return;
    seen.add(key);
    if (spineOn && !legal(pos)) return;
    const nodes = spec.nodes.map((n, i) => ({ ...n, cell: [pos[i * 2], pos[i * 2 + 1]] }));
    try {
      const result = { ...span('evaluate', () => evaluate({ ...spec, nodes }, first)), pos, profile };
      if (rejected.has(result.xml)) return;
      routed++;
      if (!best || compare(result, best) < 0) best = result;
      finalists.push(result);
    } catch (error) {
      if (!(error instanceof PlacementConflict)) throw error;
      if (error.edge) {
        routeFailures++;
        failed.set(error.edge, 3);
      }
      if (error.edge || !conflict) conflict = error;
    }
  };
  for (const candidate of candidates) {
    attempt(candidate);
    if ((best?.clean && routed >= 3) || routed >= (count < 20 ? 12 : 14)) break;
  }
  // If all candidates failed, guide new global moves with the blocked nets.
  // A column of scopes also provides a narrow alternative to a wide rank.
  if (!best) {
    for (let i = 0; i < 4; i++) {
      attempt(search(candidates[i % candidates.length].pos, 8321 + i, failed, budget));
      if (best) break;
    }
    if (!best) attempt({ pos: initial(1) });
    if (!best) throw conflict;
  }

  // Real routed crossings, bends and detours change the net weights and
  // therefore the next placement. Explore a second arrangement as well so
  // the first winner cannot trap the entire search in a local minimum.
  const second = finalists.sort(compare).find((candidate) => candidate.profile !== best.profile);
  for (let i = 0; i < (count < 20 ? 5 : 7) && (!best.clean || (count >= 5 && i < 1)); i++) {
    const start = i % 3 === 2 ? (second ?? best) : best;
    const profile = i % 3 === 2 ? start.profile : 2;
    setProfile(profile);
    attempt({ ...search(start.pos, 991 + 3571 * i, start.feedback, Math.ceil(budget / 2)), profile });
  }
  // Re-route the competing connections in both orders. This can move a
  // third edge or change ports even when a single rip-up could not help.
  function reorder() {
    const first = [...(best.critical ?? [])];
    if (!first.length) return;
    const winner = best;
    const pairs = winner.report?.crossings ?? [];
    if (pairs.length) {
      // Try routing one member of each crossing before the unrestricted
      // connectors. Reversing the precedence gives the other members a turn.
      for (const side of [0, 1]) {
        if (best.clean) break;
        attempt(winner, [...new Set(pairs.map(({ edges }) => edges[side]))]);
      }
    } else {
      attempt(winner, first);
      if (first.length > 1 && !best.clean) attempt(winner, first.reverse());
    }
  }
  if (!best.report?.crossings.length) reorder();
  for (let i = 0; i < 3 && !best.clean && best.feedback.size && !limitReached(); i++) {
    const prior = best;
    const crossingIds = new Set(best.report?.crossings.flatMap(({ edges }) => edges));
    const focus = crossingIds.size ? crossingIds : best.critical;
    setProfile(best.profile);
    for (const proposal of alternatives(best.pos, best.feedback, seen, focus).slice(0, count < 20 ? 5 : 8)) {
      attempt(proposal);
      if (best.clean) break;
    }
    if (!best.clean) reorder();
    if (best === prior) break;
  }
  // A viewer can wrap text or route a port differently from the XML
  // reconstruction. Only render finalists, and use a counterexample to
  // reserve the affected tracks and move the implicated endpoints.
  while (confirm && best && !best.report.errors.length) {
    const observed = span('confirm', () => confirm(best.xml));
    if (observed.ok) return { ...best, properties: observed, attempts: seen.size, retries };
    retries.push(observed);
    bump('confirmRetries');
    if (retries.length >= 4) break;
    const prior = best;
    rejected.add(prior.xml);
    best = finalists.filter((r) => !rejected.has(r.xml)).sort(compare)[0];
    const affected = new Set(observed.violations.flatMap((v) => [v.id, v.other, v.zone]).filter(Boolean));
    const focus = new Set();
    const feedback = new Map(prior.feedback);
    for (const e of spec.edges ?? []) {
      if (!affected.has(e.id) && !affected.has(e.from) && !affected.has(e.to)) continue;
      focus.add(e.id);
      feedback.set(e.id, 4);
    }
    if (focus.size) {
      attempt(prior, [...focus]);
      attempt(search(prior.pos, 4111 * retries.length, feedback, budget));
      for (const proposal of alternatives(prior.pos, feedback, seen, focus).slice(0, 4)) attempt(proposal);
    }
    if (!best) break;
  }
  if (retries.length) throw new Error('No verified rendering. ' + retries.at(-1).errors.join('\n'));
  return { ...best, attempts: seen.size, retries };
}
