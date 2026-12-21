// Independent derivation of expected zone paths from v2 seed fields. It shares
// no code with zones.mjs, so the verifier can cross-check the normalizer.
// Input: scopes[{id,parent}], components[{id,inside}], relationships[{id,from,to,via,zones}].

export function expectedZones({ scopes = [], components = [], relationships = [] }) {
  const scopeParent = {};
  for (const s of scopes) scopeParent[s.id] = s.parent ?? null;
  const isScope = (id) => Object.hasOwn(scopeParent, id);
  const home = {};
  for (const c of components) home[c.id] = c.inside ?? null;

  // Scope ids from `id` outward, ending with null (the exterior).
  function chain(id) {
    const out = [];
    for (let at = id; at !== null && at !== undefined && !out.includes(at); at = scopeParent[at]) out.push(at);
    return [...out, null];
  }

  // The scope a connector touches. A scope endpoint ends at its perimeter on
  // the caller's side: inside it when the other end lies strictly within it.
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

// View a normalized drawing (boundaries, nodes, hop-expanded edges) in seed terms.
export function expectedFromDrawing(spec) {
  return expectedZones({
    scopes: (spec.boundaries ?? []).map(({ id, parent }) => ({ id, parent })),
    components: spec.nodes.map(({ id, boundary }) => ({ id, inside: boundary })),
    relationships: (spec.edges ?? []).map(({ id, from, to, zones }) => ({ id, from, to, zones })),
  });
}
