import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  compareLayouts,
  compileSpine,
  getSchemaDoc,
  LAYOUT_SETTINGS,
} from '../candidate/architecture-diagram/scripts/compile.mjs';

const seed = () => structuredClone(getSchemaDoc().example);
const layout = (bends, crossings, { errors = 0, score = 0 } = {}) => ({
  bends,
  score,
  report: { errors: Array(errors).fill('error'), crossings: Array(crossings).fill({}) },
});

test('fewest bends wins, and a crossing weighs two and a half bends', () => {
  assert.ok(compareLayouts(layout(10, 0), layout(12, 0)) < 0);
  assert.ok(compareLayouts(layout(16, 2), layout(19, 1)) < 0, 'the owner preferred 2 crossings with 16 bends');
  assert.ok(compareLayouts(layout(16, 2), layout(18, 1)) > 0);
  assert.ok(
    compareLayouts(layout(10, 0, { score: 1 }), layout(10, 0, { score: 2 })) < 0,
    'the search score breaks ties',
  );
  assert.ok(compareLayouts(layout(0, 0, { errors: 1 }), layout(50, 9)) > 0, 'an error disqualifies');
});

test('the compiler reports the chosen setting and repeats its choice', () => {
  const first = compileSpine(seed());
  assert.ok(LAYOUT_SETTINGS.some(({ name }) => name === first.setting.name));
  const second = compileSpine(seed());
  assert.equal(second.setting.name, first.setting.name);
  assert.equal(second.xml, first.xml);
});

test('only the chosen layout is rendered, and a refused one gives way to the next setting', () => {
  const chosen = compileSpine(seed()).xml;
  const accepted = [];
  assert.equal(compileSpine(seed(), { inspect: (xml) => (accepted.push(xml), { xml }) }).xml, chosen);
  assert.deepEqual(accepted, [chosen]);

  const offered = [];
  const inspect = (xml) => {
    offered.push(xml);
    // The first drawing comes back without its connectors, as a viewer that disagrees would report it.
    return { xml: offered.length === 1 ? xml.replace(/<mxCell[^>]*edge="1"[\s\S]*?<\/mxCell>/g, '') : xml };
  };
  const result = compileSpine(seed(), { inspect });
  assert.equal(offered.length, 2);
  assert.equal(result.xml, offered[1]);
});
