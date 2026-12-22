import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeAndRoute } from '../candidate/architecture-diagram/scripts/place.mjs';
import { spineOrder, WidthConflict } from '../candidate/architecture-diagram/scripts/zones.mjs';

const component = (id, role, boundary = null) => ({ id, label: id, role, boundary });
const link = (from, to) => ({ id: `${from}-${to}`, from, to, kind: 'main' });

test('a workload reached again through a queue is ordered after its own group, not after the queue', () => {
  const nodes = [
    component('api', 'entry'),
    component('orders', 'workload', 'functions'),
    component('queue', 'messaging'),
    component('fulfilment', 'workload', 'functions'),
    component('events', 'messaging'),
  ];
  assert.deepEqual(spineOrder({ spine: nodes.map(({ id }) => id), nodes }), [
    ['api', 'orders'],
    ['orders', 'queue'],
    ['orders', 'fulfilment'],
    ['fulfilment', 'events'],
  ]);
});

const workers = ['one', 'two', 'three', 'four'];
const spec = {
  spine: ['api', 'one'],
  boundaries: [{ id: 'functions', label: 'functions', parent: null, kind: 'logical' }],
  nodes: [
    component('api', 'entry'),
    ...workers.map((id) => component(id, 'workload', 'functions')),
    ...workers.map((id) => component(`${id}-store`, 'data')),
  ],
  edges: [...workers.map((id) => link('api', id)), ...workers.map((id) => link(id, `${id}-store`))],
};

function place(columns) {
  const drawn = [];
  const result = placeAndRoute(spec, (candidate) => {
    const width = 1 + Math.max(...candidate.nodes.map(({ cell }) => cell[0]));
    if (width > columns) throw new WidthConflict(1400 + 200 * (width - columns));
    drawn.push(candidate);
    return {
      score: 0,
      clean: true,
      feedback: new Map(),
      report: { errors: [], crossings: [], checks: [] },
      xml: String(drawn.length),
    };
  });
  return spec.nodes.map((_, i) => [result.pos[2 * i], result.pos[2 * i + 1]]);
}

test('when most placements are too wide, a narrower search still finds a drawing with aligned peers', () => {
  const cells = place(2);
  assert.ok(Math.max(...cells.map(([column]) => column)) <= 1);
  const peers = cells.slice(1, 1 + workers.length);
  const lines = [0, 1].map((axis) => new Set(peers.map((cell) => cell[axis])).size);
  assert.equal(Math.min(...lines), 1);
});
