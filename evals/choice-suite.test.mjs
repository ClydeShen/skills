import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCases, gradeChoices, readObject } from './choice-suite.mjs';

const fields = { action: { stop: 'stop', go: 'continue' }, files: { none: 'no change', some: 'a change' } };
const grade = (result, expected) => gradeChoices(JSON.stringify(result), fields, expected).pass;

test('choices must match, and fields without an expected value must still be valid', () => {
  const expected = { action: ['stop'] };
  assert.equal(grade({ action: 'stop', files: 'some', explanation: 'A reason.' }, expected), true);
  assert.equal(grade({ action: 'go', files: 'some', explanation: 'A reason.' }, expected), false);
  assert.equal(grade({ action: 'stop', files: 'other', explanation: 'A reason.' }, expected), false);
  assert.equal(grade({ action: 'stop', files: 'some', explanation: ' ' }, expected), false);
});

test('text or a fence around the object does not change the grade', () => {
  assert.deepEqual(readObject('I chose {this}.\n```json\n{"a": {"b": 1}}\n```\nDone.'), { a: { b: 1 } });
  assert.equal(readObject('no object'), undefined);
});

test('invalid output is rejected', () => {
  for (const output of ['not JSON', 'null', '[]', '{}'])
    assert.equal(gradeChoices(output, fields, {}).pass, false, output);
});

test('invalid cases are rejected', () => {
  const valid = { id: 'one', request: 'Do it.', expected: { action: ['stop'] } };
  assert.deepEqual(checkCases([valid], fields), [valid]);
  assert.throws(() => checkCases([valid, valid], fields), /unique/);
  assert.throws(() => checkCases([{ ...valid, expected: {} }], fields), /needs an ID/);
  assert.throws(() => checkCases([{ ...valid, expected: { other: ['stop'] } }], fields), /unknown or empty/);
  assert.throws(() => checkCases([{ ...valid, expected: { action: ['toString'] } }], fields), /unknown or empty/);
  assert.throws(() => checkCases([{ ...valid, expected: { action: [] } }], fields), /unknown or empty/);
});
