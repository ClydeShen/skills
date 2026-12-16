import { checkLayout } from './check-layout.mjs';

// Text that overlaps text, an element or an outline is as hard to read as a crossing, so it may not buy one.
const TEXT_COLLISION = /overlap or nearly touch|\bcovers \S|crosses the outline|runs through the/;

// The trial count depends only on the spec, so the same spec always compiles to the same file.
export const placementTrials = (spec) =>
  Math.max(4, Math.min(24, Math.floor(1500 / ((spec.nodes?.length ?? 0) + (spec.edges?.length ?? 0) || 1))));

function measure(spec, compile) {
  const { xml } = compile(spec);
  const { errors, checks, crossings } = checkLayout(xml);
  const size = (key) => Number(xml.match(new RegExp(`\\b${key}="(\\d+)"`))?.[1] ?? 0);
  const collisions = checks.filter((check) => TEXT_COLLISION.test(check));
  return {
    errors: errors.length,
    crossings: crossings.length,
    collisions: collisions.length,
    checks: checks.length,
    cost: errors.length * 100000 + (crossings.length + collisions.length) * 1000 + checks.length,
    findings: [...crossings.flatMap((pair) => pair.edges), ...collisions],
    area: size('pageWidth') * size('pageHeight'),
  };
}

// The router cannot move a node, so crossings and text collisions that come from where nodes sit need another
// placement. Move one node named by a finding, directly or through its connector, to another lane or neighbouring
// column. Keep the move only when it adds no error, no crossing and no text collision, keeps the page within a
// tenth of its first area, and lowers the cost: errors, then crossings and text collisions, then other checks.
// Labels, ids, boundaries, icons and connectors never change.
export function optimizePlacement(spec, compile, { trials = placementTrials(spec) } = {}) {
  let best = structuredClone(spec);
  let score = measure(best, compile);
  const initial = score;
  let used = 0;
  while (used < trials && score.crossings + score.collisions > 0) {
    const named = new Set(score.findings.flatMap((finding) => finding.match(/[\w-]+/g) ?? []));
    const ends = new Set([
      ...best.nodes.filter((n) => named.has(n.id)).map((n) => n.id),
      ...(best.edges ?? []).filter((edge) => named.has(edge.id)).flatMap((edge) => [edge.from, edge.to]),
    ]);
    let improved = false;
    // Nodes on the main flow keep their place, so the spine still reads left to right; only supporting
    // nodes (secrets, telemetry, deployment, identity) move.
    const onMainFlow = new Set(
      (best.edges ?? []).filter((edge) => edge.kind !== 'support').flatMap((edge) => [edge.from, edge.to]),
    );
    for (const node of best.nodes.filter((n) => ends.has(n.id) && !onMainFlow.has(n.id) && n.stackOrder == null)) {
      const lane = node.lane ?? 'spine';
      const moves = [
        ...['upper', 'spine', 'lower'].filter((l) => l !== lane).map((l) => [l, node.col]),
        [lane, node.col - 1],
        [lane, node.col + 1],
      ];
      for (const [nextLane, col] of moves) {
        const taken = best.nodes.some(
          (o) => o.id !== node.id && o.boundary === node.boundary && (o.lane ?? 'spine') === nextLane && o.col === col,
        );
        if (col < 0 || taken) continue;
        if (used >= trials) break;
        used++;
        const candidate = structuredClone(best);
        Object.assign(
          candidate.nodes.find((n) => n.id === node.id),
          { lane: nextLane, col },
        );
        let next;
        try {
          next = measure(candidate, compile);
        } catch {
          continue;
        }
        // A move may never add an error, a crossing or a text collision, or spread the diagram. It may trade one text
        // collision for another: requiring the same ones blocks most moves that clear many crossings.
        if (
          next.errors <= score.errors &&
          next.crossings <= score.crossings &&
          next.collisions <= score.collisions &&
          next.area <= initial.area * 1.1 &&
          next.cost < score.cost
        ) {
          best = candidate;
          score = next;
          improved = true;
          break;
        }
      }
      if (improved || used >= trials) break;
    }
    if (!improved) break;
  }
  return { spec: best, before: initial, after: score, trials: used };
}
