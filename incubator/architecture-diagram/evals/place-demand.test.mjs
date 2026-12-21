import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demandCost } from '../candidate/architecture-diagram/scripts/place.mjs';

const edge = (x1, y1, x2, y2, main = true) => ({ x1, y1, x2, y2, main });
const flat = (n) => Array.from({ length: n }, () => 24);

test('bent edges stacked in one gap cost more than the same edges spread over gaps', () => {
  const stacked = [edge(0, 0, 1, 1), edge(0, 1, 1, 2), edge(0, 2, 1, 3), edge(0, 0, 1, 3)];
  const spread = [edge(0, 0, 1, 1), edge(1, 1, 2, 2), edge(2, 2, 3, 3), edge(0, 0, 3, 3)];
  assert.ok(demandCost(stacked, flat(4), flat(4)) > demandCost(spread, flat(4), flat(4)));
});

test('a wider gap absorbs the same demand', () => {
  const edges = [edge(0, 0, 1, 1), edge(0, 1, 1, 2), edge(0, 2, 1, 3), edge(0, 0, 1, 3)];
  const tight = demandCost(edges, flat(4), flat(4));
  const wide = demandCost(edges, [24, 24 + 3 * 24, 24, 24], flat(4));
  assert.ok(tight > wide);
});

test('main edges weigh more than support edges, straight edges add no demand', () => {
  const main = Array.from({ length: 4 }, () => edge(0, 0, 1, 1, true));
  const support = Array.from({ length: 4 }, () => edge(0, 0, 1, 1, false));
  assert.ok(demandCost(main, flat(2), flat(2)) > demandCost(support, flat(2), flat(2)));
  assert.equal(
    demandCost(
      Array.from({ length: 9 }, () => edge(0, 0, 3, 0)),
      flat(4),
      flat(1),
    ),
    0,
  );
});

test('demand cost is deterministic and the flag is off by default', async () => {
  assert.equal(process.env.DIAGRAM_PLACE_DEMAND, undefined);
  const edges = [edge(0, 0, 2, 2), edge(0, 1, 1, 2)];
  assert.equal(demandCost(edges, flat(3), flat(3)), demandCost(edges, flat(3), flat(3)));
});
