import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileSpine, getSchemaDoc } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';

const seed = () => structuredClone(getSchemaDoc().example);

function withPlacer(value, fn) {
  const before = process.env.DIAGRAM_PLACER;
  if (value === undefined) delete process.env.DIAGRAM_PLACER;
  else process.env.DIAGRAM_PLACER = value;
  try {
    return fn();
  } finally {
    if (before === undefined) delete process.env.DIAGRAM_PLACER;
    else process.env.DIAGRAM_PLACER = before;
  }
}

test('DIAGRAM_PLACER=grow compiles a small seed without errors and reads the spine forward', () => {
  const input = seed();
  const result = withPlacer('grow', () => compileSpine(input));
  assert.equal(result.report.errors.length, 0);
  const { boxes } = absolute(readDiagram(result.xml));
  const spine = input.view?.spine ?? [];
  for (let i = 1; i < spine.length; i++) {
    const [a, b] = [boxes.get(spine[i - 1]), boxes.get(spine[i])];
    assert.ok(a && b && b.x >= a.x, `${spine[i - 1]} -> ${spine[i]}`);
  }
});

test('growth is deterministic', () => {
  const first = withPlacer('grow', () => compileSpine(seed()).xml);
  const second = withPlacer('grow', () => compileSpine(seed()).xml);
  assert.equal(first, second);
});

test('without the flag the default placer still compiles', () => {
  const result = withPlacer(undefined, () => compileSpine(seed()));
  assert.equal(result.report.errors.length, 0);
});
