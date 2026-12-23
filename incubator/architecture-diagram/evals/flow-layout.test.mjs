import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileSpine } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';

for (const numbered of [false, true])
  test(`a ${numbered ? 'numbered' : 'continuous'} chain remains largely straight and deterministic`, () => {
    const nodes = Array.from({ length: 10 }, (_, i) => ({
      id: `n${i}`,
      label: `Node ${i}`,
      role: 'workload',
      inside: null,
    }));
    const edges = nodes.slice(1).map((n, i) => ({ id: `e${i}`, from: nodes[i].id, to: n.id, kind: 'main' }));
    const flows = numbered
      ? edges.map((e, i) => ({ step: i + 1, sequence: [e.id] }))
      : [{ sequence: edges.map((e) => e.id) }];
    const spec = { version: 2, view: { title: 'Flow' }, components: nodes, relationships: edges, scopes: [], flows };
    const result = compileSpine(spec);
    const { boxes, byId } = absolute(readDiagram(result.xml));
    const bends = edges.reduce((sum, e) => sum + edgeRoute(byId.get(e.id), boxes).length - 2, 0);
    assert.ok(bends <= 3, `primary chain has ${bends} bends`);
    const routes = edges.map((e) => edgeRoute(byId.get(e.id), boxes));
    let turns = 0;
    for (let i = 1; i < routes.length; i++) {
      const previous = routes[i - 1],
        next = routes[i];
      const a = previous.at(-2),
        b = previous.at(-1),
        c = next[0],
        d = next[1];
      const dx1 = b.x - a.x,
        dy1 = b.y - a.y,
        dx2 = d.x - c.x,
        dy2 = d.y - c.y;
      if (dx1 * dy2 !== dy1 * dx2 || dx1 * dx2 + dy1 * dy2 <= 0) turns++;
    }
    assert.ok(turns <= 3, `primary chain changes direction ${turns} times`);
    assert.deepEqual(result.report.errors, []);
    assert.equal(compileSpine(spec).xml, result.xml);
  });
