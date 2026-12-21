import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeAndRoute } from '../candidate/architecture-diagram/scripts/place.mjs';

const node = (id, boundary = null) => ({ id, label: id, boundary });
const scope = (id) => ({ id, label: id, parent: null, kind: 'network' });
const link = (from, to) => ({ id: from + '-' + to, from, to, kind: 'main' });
const chain = (ids) => ids.slice(1).map((id, i) => link(ids[i], id));

function final(spec) {
  const result = placeAndRoute(spec, () => ({
    score: 0,
    clean: true,
    feedback: new Map(),
    report: { errors: [], crossings: [] },
    xml: 'x',
  }));
  const index = new Map(spec.nodes.map((n, i) => [n.id, i]));
  return (id, axis) => result.pos[2 * index.get(id) + axis];
}

for (const direction of ['lr', 'tb']) {
  test(`a spine across two sibling scopes stays on one cross band (${direction})`, () => {
    const ids = ['user', 'edge', 'a1', 'a2', 'b1', 'b2'];
    const spec = {
      direction,
      spine: ids,
      boundaries: [scope('a'), scope('b')],
      nodes: [
        node('user'),
        node('edge'),
        node('a1', 'a'),
        node('a2', 'a'),
        node('b1', 'b'),
        node('b2', 'b'),
        node('db', 'b'),
        node('cache', 'a'),
        node('queue'),
      ],
      edges: [...chain(ids), link('a2', 'cache'), link('b1', 'db'), link('b2', 'queue')],
    };
    const at = final(spec);
    const along = direction === 'tb' ? 1 : 0;
    const cross = 1 - along;
    const ranks = ids.map((id) => at(id, cross));
    assert.ok(Math.max(...ranks) - Math.min(...ranks) <= 1, `spine spans cross ranks ${ranks}`);
    for (let k = 1; k < ids.length; k++)
      assert.ok(at(ids[k], along) >= at(ids[k - 1], along), `${ids[k]} precedes ${ids[k - 1]}`);
    const again = final(spec);
    for (const id of ids) assert.equal(again(id, cross), at(id, cross));
  });
}
