export function zoneModel(spec) {
  const parent = new Map((spec.boundaries ?? []).map((b) => [b.id, b.parent ?? null]));
  const member = new Map(spec.nodes.map((n) => [n.id, n.boundary ?? null]));
  function ancestry(id) {
    const result = [];
    while (id != null && !result.includes(id)) {
      result.push(id);
      id = parent.get(id);
    }
    result.push(null);
    return result;
  }
  function directPath(edge) {
    const endpoint = (id, other) => {
      if (member.has(id)) return member.get(id);
      const inside = ancestry(member.has(other) ? member.get(other) : parent.get(other)).includes(id);
      return inside ? id : parent.get(id);
    };
    const start = ancestry(endpoint(edge.from, edge.to));
    const end = ancestry(endpoint(edge.to, edge.from));
    const common = start.find((id) => end.includes(id));
    return [...start.slice(0, start.indexOf(common)), common, ...end.slice(0, end.indexOf(common)).reverse()];
  }
  function validate(edge, { source, requireSource = false } = {}) {
    const path = edge.zones;
    if (path === undefined) return null;
    const direct = directPath(edge);
    if (!Array.isArray(path) || !path.length || path[0] !== direct[0] || path.at(-1) !== direct.at(-1))
      return (
        'Omit zones for the default path ' +
        JSON.stringify(direct) +
        '. An exception must start and end in the direct scopes of the endpoints.'
      );
    for (const [i, id] of path.entries()) {
      if (id !== null && !parent.has(id)) return 'Unknown zone ' + JSON.stringify(id) + '.';
      const prev = path[i - 1];
      if (i && (id === prev || (parent.get(id) !== prev && parent.get(prev) !== id)))
        return (
          'Omit zones for ordinary transit. Each exceptional transition must cross exactly one parent/child border. Check ' +
          JSON.stringify([prev, id]) +
          '.'
        );
    }
    if (samePath(path, direct)) {
      if (requireSource && edge.evidence) return 'Evidence is only needed for an additional border crossing.';
    } else {
      const evidence = edge.evidence?.trim();
      if (!evidence)
        return 'Omit zones for ordinary transit or give source evidence for the additional border crossing.';
      if (requireSource && source === undefined)
        return 'Supply the source document to verify evidence for this crossing.';
      if (source !== undefined && !source.includes(evidence))
        return 'The route evidence must appear verbatim in the supplied source.';
    }
    return null;
  }
  return { parent, ancestry, directPath, validate };
}

export function samePath(a, b) {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

export function traceZones(p, q, walls) {
  const horizontal = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
  const a = horizontal ? p.x : p.y;
  const b = horizontal ? q.x : q.y;
  if (Math.abs(a - b) < 0.001) return [];
  const at = horizontal ? (p.y + q.y) / 2 : (p.x + q.x) / 2;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const cuts = [lo, hi];
  const hits = [];
  for (const { id, box } of walls) {
    const start = horizontal ? box.x : box.y;
    const stop = start + (horizontal ? box.w : box.h);
    const top = horizontal ? box.y : box.x;
    const bottom = top + (horizontal ? box.h : box.w);
    if (start >= hi || stop <= lo || at < top || at > bottom) continue;
    if (at === top || at === bottom) return null;
    if (start > lo) cuts.push(start);
    if (stop < hi) cuts.push(stop);
    hits.push({ id, start, stop });
  }
  cuts.sort((x, y) => x - y);
  hits.sort((x, y) => x.stop - x.start - (y.stop - y.start));
  const result = [];
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] === cuts[i - 1]) continue;
    const mid = (cuts[i] + cuts[i - 1]) / 2;
    const id = hits.find((h) => mid > h.start && mid < h.stop)?.id ?? null;
    if (id !== result.at(-1)) result.push(id);
  }
  return a < b ? result : result.reverse();
}

export function routeZones(route, walls) {
  const result = [];
  for (let i = 1; i < route.length; i++) {
    const next = traceZones(route[i - 1], route[i], walls);
    if (next === null) return null;
    for (const id of next) if (result.at(-1) !== id) result.push(id);
  }
  return result;
}

export function advanceZone(path, index, next) {
  if (!next) return -1;
  for (const id of next) {
    if (id === path[index]) continue;
    if (id !== path[index + 1]) return -1;
    index++;
  }
  return index;
}

export class PlacementConflict extends Error {}

export class WidthConflict extends PlacementConflict {
  constructor(width) {
    super('The placement exceeds the page width. Split the view into connected pages.');
    this.width = width;
  }
}

export class RouteConflict extends PlacementConflict {
  constructor(edge, path) {
    super(
      'No legal route for ' + edge.id + ' (' + edge.from + ' to ' + edge.to + ') through ' + JSON.stringify(path) + '.',
    );
    this.edge = edge.id;
  }
}

export function spineOrder({ spine = [], nodes }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ids = [...new Set(spine)].filter((id) => byId.has(id));
  const hosted = (id) => (byId.get(id).role === 'workload' ? byId.get(id).boundary : null);
  return ids.slice(1).map((id, i) => {
    const host = hosted(id);
    const back = host ? ids.slice(0, i + 1).findLast((other) => byId.get(other).boundary === host) : undefined;
    return [back && hosted(back) ? back : ids[i], id];
  });
}
