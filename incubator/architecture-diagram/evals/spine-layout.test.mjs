import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeAndRoute } from '../candidate/architecture-diagram/scripts/place.mjs';

const node = (id, boundary = null) => ({ id, label: id, boundary });
const scope = (id, parent = null) => ({ id, label: id, parent, kind: 'network' });
const link = (from, to) => ({ id: from + '-' + to, from, to, kind: 'main' });

// Evaluate every candidate with a stub router and record the layouts it sees.
function place(spec) {
  const seen = [];
  const result = placeAndRoute(spec, (candidate) => {
    seen.push(candidate.nodes.map((n) => n.cell));
    return {
      score: 0,
      clean: true,
      feedback: new Map(),
      report: { errors: [], crossings: [] },
      xml: String(seen.length),
    };
  });
  return { result, seen };
}

function assertProgress(spec, cells) {
  const axis = spec.direction === 'tb' ? 1 : 0;
  const index = new Map(spec.nodes.map((n, i) => [n.id, i]));
  const spine = [...new Set(spec.spine)].filter((id) => index.has(id));
  for (let k = 1; k < spine.length; k++) {
    const a = cells[index.get(spine[k - 1])][axis];
    const b = cells[index.get(spine[k])][axis];
    assert.ok(b >= a, `${spine[k]} (${b}) precedes ${spine[k - 1]} (${a}) on axis ${axis}`);
  }
  const keys = new Set(cells.map((c) => c.join(',')));
  assert.equal(keys.size, cells.length, 'two nodes share a cell');
}

function check(spec) {
  const { result, seen } = place(spec);
  assert.ok(seen.length > 0);
  for (const cells of seen) assertProgress(spec, cells);
  const cells = spec.nodes.map((n, i) => [result.pos[2 * i], result.pos[2 * i + 1]]);
  assertProgress(spec, cells);
  // Deterministic.
  assert.deepEqual(place(spec).seen, seen);
  return cells;
}

const chain = (ids) => ids.slice(1).map((id, i) => link(ids[i], id));

for (const direction of ['lr', 'tb', undefined])
  test(`a plain spine progresses along the ${direction ?? 'default'} axis`, () => {
    const ids = ['user', 'cdn', 'waf', 'alb', 'front', 'checkout', 'payment'];
    const spec = {
      direction,
      spine: ids,
      nodes: [...ids.map((id) => node(id)), node('cache'), node('db'), node('queue')],
      edges: [...chain(ids), link('checkout', 'db'), link('front', 'cache'), link('payment', 'queue')],
    };
    const cells = check(spec);
    const axis = direction === 'tb' ? 1 : 0;
    assert.ok(cells[0][axis] < cells[6][axis], 'the spine advances overall');
  });

for (const direction of ['lr', 'tb'])
  test(`interleaved scopes are stacked (${direction})`, () => {
    // Scope A holds spine nodes 1 and 4, scope B holds 2 and 3: their axis
    // intervals overlap, so the scopes must be stacked on the cross axis.
    const ids = ['s0', 's1', 's2', 's3', 's4', 's5'];
    const spec = {
      direction,
      spine: ids,
      boundaries: [scope('a'), scope('b')],
      nodes: [
        node('s0'),
        node('s1', 'a'),
        node('s2', 'b'),
        node('s3', 'b'),
        node('s4', 'a'),
        node('s5'),
        node('x', 'a'),
      ],
      edges: [...chain(ids), link('s1', 'x')],
    };
    check(spec);
  });

test('nested scopes keep the spine monotone', () => {
  const ids = ['u', 'a1', 'b1', 'c1', 'b2', 'a2', 'z'];
  const spec = {
    direction: 'lr',
    spine: ids,
    boundaries: [scope('a'), scope('b', 'a'), scope('c', 'b'), scope('d')],
    nodes: [
      node('u'),
      node('a1', 'a'),
      node('b1', 'b'),
      node('c1', 'c'),
      node('b2', 'b'),
      node('a2', 'a'),
      node('z'),
      node('d1', 'd'),
      node('d2', 'd'),
    ],
    edges: [...chain(ids), link('a1', 'd1'), link('d1', 'd2')],
  };
  check(spec);
});

test('unknown and duplicate spine ids are ignored and an empty spine changes nothing', () => {
  const base = {
    nodes: [node('a'), node('b'), node('c')],
    edges: [link('a', 'b'), link('b', 'c')],
  };
  const plain = place(base).seen;
  assert.deepEqual(place({ ...base, spine: [], direction: 'tb' }).seen, plain);
  assert.deepEqual(place({ ...base, spine: ['a', 'ghost'] }).seen, plain);
  check({ ...base, spine: ['c', 'ghost', 'c', 'a'] });
});
