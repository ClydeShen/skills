export function expectedZones({ scopes = [], components = [], relationships = [] }) {
  const scopeParent = {};
  for (const s of scopes) scopeParent[s.id] = s.parent ?? null;
  const isScope = (id) => Object.hasOwn(scopeParent, id);
  const home = {};
  for (const c of components) home[c.id] = c.inside ?? null;

  function chain(id) {
    const out = [];
    for (let at = id; at !== null && at !== undefined && !out.includes(at); at = scopeParent[at]) out.push(at);
    return [...out, null];
  }

  function side(id, other) {
    if (!isScope(id)) return home[id] ?? null;
    const otherScope = isScope(other) ? scopeParent[other] : home[other];
    return chain(otherScope ?? null).includes(id) ? id : scopeParent[id];
  }

  function hopPath(from, to) {
    const up = chain(side(from, to));
    const down = chain(side(to, from));
    const meet = up.findIndex((id) => down.includes(id));
    const top = up[meet];
    return [...up.slice(0, meet + 1), ...down.slice(0, down.indexOf(top)).reverse()];
  }

  const paths = new Map();
  for (const r of relationships) {
    if (r.zones) {
      paths.set(r.id, [[...r.zones]]);
      continue;
    }
    const stops = [r.from, ...(r.via ?? []), r.to];
    paths.set(
      r.id,
      stops.slice(1).map((stop, i) => hopPath(stops[i], stop)),
    );
  }
  return { chain, paths };
}

export function expectedFromDrawing(spec) {
  return expectedZones({
    scopes: (spec.boundaries ?? []).map(({ id, parent }) => ({ id, parent })),
    components: spec.nodes.map(({ id, boundary }) => ({ id, inside: boundary })),
    relationships: (spec.edges ?? []).map(({ id, from, to, zones }) => ({ id, from, to, zones })),
  });
}
