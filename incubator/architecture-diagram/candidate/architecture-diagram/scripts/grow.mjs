// Experimental route-first placer (DIAGRAM_PLACER=grow). The spine is laid on one band, then every other node is
// inserted where its ACTUALLY ROUTED lines are cheapest. Scopes stay contiguous because a cell is only legal when
// no foreign node falls inside a scope's cell box and no two sibling boxes overlap. Deterministic: ties break by
// id order. Falls back to placeAndRoute when growth finds no legal cell or the final route conflicts.

import { placeAndRoute } from './place.mjs';
import { count as bump, span } from './profile.mjs';
import { PlacementConflict } from './zones.mjs';

const MAX_CANDIDATES = 8;
const FAILED = 1e7;

function longestPath(spec, index) {
  // Longest simple main path from an actor or entry, within a fixed step budget.
  const next = new Map();
  for (const e of spec.edges ?? []) {
    if (e.kind !== 'main' || !index.has(e.from) || !index.has(e.to)) continue;
    next.set(e.from, [...(next.get(e.from) ?? []), e.to]);
  }
  const starts = spec.nodes.filter((n) => n.role === 'actor' || n.role === 'entry').map((n) => n.id);
  let best = [];
  let budget = 20000;
  const walk = (path, seen) => {
    if (path.length > best.length) best = path.slice();
    for (const to of next.get(path.at(-1)) ?? []) {
      if (seen.has(to) || budget-- <= 0) continue;
      seen.add(to);
      path.push(to);
      walk(path, seen);
      path.pop();
      seen.delete(to);
    }
  };
  for (const id of starts) walk([id], new Set([id]));
  return best;
}

export function growAndRoute(spec, evaluate, confirm, probe = evaluate) {
  try {
    const cells = span('grow.insert', () => grow(spec, probe));
    if (cells) return finish(spec, cells, evaluate, confirm);
  } catch (error) {
    if (!(error instanceof PlacementConflict)) throw error;
  }
  bump('grow.fallback');
  return placeAndRoute(spec, evaluate, confirm);
}

function grow(spec, probe) {
  const nodes = spec.nodes;
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  const boundaries = spec.boundaries ?? [];
  const parentOf = new Map(boundaries.map((b) => [b.id, b.parent ?? null]));
  const lineage = nodes.map((n) => {
    const chain = [];
    for (let b = n.boundary ?? null; b && !chain.includes(b); b = parentOf.get(b) ?? null) chain.push(b);
    return chain;
  });
  const members = new Map(boundaries.map((b) => [b.id, []]));
  for (const [i, chain] of lineage.entries()) for (const b of chain) members.get(b)?.push(i);

  const reading = spec.direction === 'tb' ? 1 : 0;
  const cross = 1 - reading;
  const at = new Map(); // node index -> [col,row]
  const taken = new Set();
  const key = (c) => `${c[0]},${c[1]}`;

  // Adjacency over nodes; an edge to a scope counts for the scope's members.
  const neighbours = nodes.map(() => new Set());
  const ends = (id) => (index.has(id) ? [index.get(id)] : (members.get(id) ?? []));
  for (const e of spec.edges ?? []) {
    for (const a of ends(e.from))
      for (const b of ends(e.to))
        if (a !== b) {
          neighbours[a].add(b);
          neighbours[b].add(a);
        }
  }

  function boxesWith(i, cell) {
    // Cell box of every scope that has a placed member, with node i hypothetically at `cell`.
    const boxes = new Map();
    const add = (b, c) => {
      const box = boxes.get(b);
      if (!box) boxes.set(b, { c0: c[0], c1: c[0], r0: c[1], r1: c[1] });
      else {
        box.c0 = Math.min(box.c0, c[0]);
        box.c1 = Math.max(box.c1, c[0]);
        box.r0 = Math.min(box.r0, c[1]);
        box.r1 = Math.max(box.r1, c[1]);
      }
    };
    for (const [j, c] of at) for (const b of lineage[j]) add(b, c);
    for (const b of lineage[i]) add(b, cell);
    return boxes;
  }
  const inside = (box, c) => c[0] >= box.c0 && c[0] <= box.c1 && c[1] >= box.r0 && c[1] <= box.r1;
  const related = (a, b) => {
    for (let x = a; x; x = parentOf.get(x) ?? null) if (x === b) return true;
    for (let x = b; x; x = parentOf.get(x) ?? null) if (x === a) return true;
    return false;
  };
  function legal(i, cell) {
    if (taken.has(key(cell))) return false;
    const boxes = boxesWith(i, cell);
    const mine = new Set(lineage[i]);
    // A scope's rectangle must hold only its own members, with i included.
    for (const [b, box] of boxes) {
      for (const [j, c] of at) if (!lineage[j].includes(b) && inside(box, c)) return false;
      if (!mine.has(b) && inside(box, cell)) return false;
    }
    const ids = [...boxes.keys()];
    for (let x = 0; x < ids.length; x++)
      for (let y = x + 1; y < ids.length; y++) {
        if (related(ids[x], ids[y])) continue;
        if (!mine.has(ids[x]) && !mine.has(ids[y])) continue;
        const p = boxes.get(ids[x]);
        const q = boxes.get(ids[y]);
        if (p.c0 <= q.c1 && q.c0 <= p.c1 && p.r0 <= q.r1 && q.r0 <= p.r1) return false;
      }
    return true;
  }
  // Within the current rectangle of every enclosing scope, or one cell outside it.
  function windowed(i, cell) {
    for (const b of lineage[i]) {
      let box = null;
      for (const j of members.get(b)) {
        const c = at.get(j);
        if (!c) continue;
        box = box
          ? {
              c0: Math.min(box.c0, c[0]),
              c1: Math.max(box.c1, c[0]),
              r0: Math.min(box.r0, c[1]),
              r1: Math.max(box.r1, c[1]),
            }
          : { c0: c[0], c1: c[0], r0: c[1], r1: c[1] };
      }
      if (box && (cell[0] < box.c0 - 1 || cell[0] > box.c1 + 1 || cell[1] < box.r0 - 1 || cell[1] > box.r1 + 1))
        return false;
    }
    return true;
  }

  function place(i, cell) {
    at.set(i, cell);
    taken.add(key(cell));
  }

  // Spine on one band, one rank apart; a cross-axis shift keeps scopes contiguous when the order interleaves them.
  let spine = (spec.spine ?? []).filter((id) => index.has(id));
  if (spine.length < 2) spine = longestPath(spec, index);
  // Depth-first with backtracking: an early shift can only be judged once a later spine node of the same scope
  // arrives. The shift order keeps the band straight whenever the scopes allow it.
  let budget = 4000;
  const lay = (k) => {
    if (k === spine.length) return true;
    const i = index.get(spine[k]);
    for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
      if (budget-- <= 0) return false;
      const cell = [0, 0];
      cell[reading] = k;
      cell[cross] = shift;
      if (!legal(i, cell)) continue;
      place(i, cell);
      if (lay(k + 1)) return true;
      at.delete(i);
      taken.delete(key(cell));
    }
    return false;
  };
  if (!lay(0)) {
    bump('grow.fail.spine');
    return null;
  }
  if (!at.size) place(0, [0, 0]);

  function partial(extraIndex, extraCell) {
    const placed = new Map(at);
    if (extraIndex !== undefined) placed.set(extraIndex, extraCell);
    let c0 = Infinity,
      r0 = Infinity;
    for (const c of placed.values()) {
      c0 = Math.min(c0, c[0]);
      r0 = Math.min(r0, c[1]);
    }
    const ids = new Set([...placed.keys()].map((i) => nodes[i].id));
    const keepBoundary = new Set();
    for (const i of placed.keys()) for (const b of lineage[i]) keepBoundary.add(b);
    const keepEdge = (e) => {
      const ok = (id) => ids.has(id) || keepBoundary.has(id);
      return ok(e.from) && ok(e.to);
    };
    const edges = (spec.edges ?? []).filter(keepEdge);
    const edgeIds = new Set(edges.map((e) => e.id));
    const runs = [];
    for (const path of spec.primaryPaths ?? []) {
      let run = [];
      for (const id of path) {
        if (edgeIds.has(id)) run.push(id);
        else {
          if (run.length) runs.push(run);
          run = [];
        }
      }
      if (run.length) runs.push(run);
    }
    return {
      ...spec,
      nodes: nodes
        .map((n, i) => (placed.has(i) ? { ...n, cell: [placed.get(i)[0] - c0, placed.get(i)[1] - r0] } : null))
        .filter(Boolean),
      boundaries: boundaries.filter((b) => keepBoundary.has(b.id)),
      edges,
      primaryPaths: runs,
      spine: spine.filter((id) => ids.has(id)),
    };
  }
  const cost = (candidate, area) => {
    bump('grow.candidates');
    try {
      const r = span('grow.candidateRoute', () => probe(candidate, []));
      return r.score + (r.report?.errors.length ?? 0) * 5000 + area * 30;
    } catch (error) {
      if (!(error instanceof PlacementConflict)) throw error;
      return FAILED;
    }
  };

  const remaining = new Set(nodes.map((_, i) => i).filter((i) => !at.has(i)));
  while (remaining.size) {
    let pick = -1,
      pickLinks = -1;
    for (const i of [...remaining].sort((a, b) => a - b)) {
      let links = 0;
      for (const j of neighbours[i]) if (at.has(j)) links++;
      if (links > pickLinks) {
        pick = i;
        pickLinks = links;
      }
    }
    const i = pick;
    const placedNeighbours = [...neighbours[i]].filter((j) => at.has(j));
    const anchors = placedNeighbours.length
      ? placedNeighbours
      : lineage[i].length
        ? (members.get(lineage[i][0]) ?? []).filter((j) => at.has(j))
        : [];
    const pool = anchors.length ? anchors : [...at.keys()];
    let cells = [];
    for (const radius of [1, 2]) {
      const seen = new Set();
      for (const j of pool) {
        const [x, y] = at.get(j);
        for (let dx = -radius; dx <= radius; dx++)
          for (let dy = -radius; dy <= radius; dy++) {
            const cell = [x + dx, y + dy];
            if (seen.has(key(cell))) continue;
            seen.add(key(cell));
            if (windowed(i, cell) && legal(i, cell)) cells.push(cell);
          }
      }
      if (cells.length) break;
    }
    if (!cells.length) {
      let c0 = Infinity,
        c1 = -Infinity,
        r0 = Infinity,
        r1 = -Infinity;
      for (const [x, y] of at.values()) {
        c0 = Math.min(c0, x);
        c1 = Math.max(c1, x);
        r0 = Math.min(r0, y);
        r1 = Math.max(r1, y);
      }
      for (let x = c0 - 1; x <= c1 + 1; x++)
        for (let y = r0 - 1; y <= r1 + 1; y++) if (legal(i, [x, y])) cells.push([x, y]);
    }
    if (!cells.length) {
      bump('grow.fail.nocell');
      return null;
    }
    const near = (cell) =>
      pool.reduce((sum, j) => sum + Math.abs(cell[0] - at.get(j)[0]) + Math.abs(cell[1] - at.get(j)[1]), 0);
    // Forward-reading preference: a main edge from a placed node should not run against the reading axis.
    const backward = (cell) => {
      let n = 0;
      for (const e of spec.edges ?? []) {
        if (e.kind !== 'main') continue;
        const [from, to] = [index.get(e.from), index.get(e.to)];
        if (from === i && at.has(to) && cell[reading] > at.get(to)[reading]) n++;
        if (to === i && at.has(from) && cell[reading] < at.get(from)[reading]) n++;
      }
      return n;
    };
    cells = cells
      .map((cell) => ({ cell, rank: near(cell) + 3 * backward(cell) }))
      .sort((p, q) => p.rank - q.rank || p.cell[0] - q.cell[0] || p.cell[1] - q.cell[1])
      .slice(0, MAX_CANDIDATES)
      .map((p) => p.cell);
    let chosen = cells[0];
    if (cells.length > 1) {
      let c0 = Infinity,
        c1 = -Infinity,
        r0 = Infinity,
        r1 = -Infinity;
      for (const [x, y] of at.values()) {
        c0 = Math.min(c0, x);
        c1 = Math.max(c1, x);
        r0 = Math.min(r0, y);
        r1 = Math.max(r1, y);
      }
      let low = Infinity;
      for (const cell of cells) {
        const w = Math.max(c1, cell[0]) - Math.min(c0, cell[0]) + 1;
        const h = Math.max(r1, cell[1]) - Math.min(r0, cell[1]) + 1;
        const value = cost(partial(i, cell), w * h);
        if (value < low) {
          low = value;
          chosen = cell;
        }
      }
      if (low >= FAILED) {
        bump('grow.fail.route');
        return null;
      }
    }
    place(i, chosen);
    remaining.delete(i);
  }
  const final = partial();
  return final.nodes.map((n) => n.cell).map((cell, k) => ({ id: final.nodes[k].id, cell }));
}

function finish(spec, cells, evaluate, confirm) {
  const byId = new Map(cells.map((c) => [c.id, c.cell]));
  const placed = { ...spec, nodes: spec.nodes.map((n) => ({ ...n, cell: byId.get(n.id) })) };
  let best = evaluate(placed, []);
  const retries = [];
  while (confirm && !best.report.errors.length) {
    const observed = span('confirm', () => confirm(best.xml));
    if (observed.ok) return { ...best, properties: observed, attempts: 1, retries };
    retries.push(observed);
    bump('confirmRetries');
    if (retries.length >= 4) break;
    const affected = new Set(observed.violations.flatMap((v) => [v.id, v.other, v.zone]).filter(Boolean));
    const focus = (spec.edges ?? [])
      .filter((e) => affected.has(e.id) || affected.has(e.from) || affected.has(e.to))
      .map((e) => e.id);
    if (!focus.length) break;
    const prior = best.xml;
    best = evaluate(placed, focus);
    if (best.xml === prior) break;
  }
  if (retries.length) throw new Error(`No verified rendering. ${retries.at(-1).errors.join('\n')}`);
  return { ...best, attempts: 1, retries };
}
