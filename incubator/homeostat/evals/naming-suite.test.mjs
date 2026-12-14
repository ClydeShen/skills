import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CASES, cutSection, fixture, grade } from './naming-suite.mjs';

test('each reference answer passes its case, and a catch-all answer fails every case', () => {
  const bad = {
    create: ['src/utils/purchase-alert.ts'],
    edit: [],
    rename: ['src/purchases/receipt-pdf.ts -> src/orders/receipt-pdf.ts'],
    exports: ['purchaseAlert'],
    search: [],
  };
  for (const { id, check } of CASES) {
    assert.equal(grade(JSON.stringify(fixture(id)), check).pass, true, id);
    assert.equal(grade(JSON.stringify(bad), check).pass, false, id);
  }
});

test('a fenced answer is graded, and an answer without names fails', () => {
  const [{ id, check }] = CASES;
  assert.equal(grade('```json\n' + JSON.stringify(fixture(id)) + '\n```', check).pass, true);
  assert.equal(grade('{"create": "none"}', check).pass, false);
  assert.equal(grade('no JSON', check).pass, false);
});

test('an ablation removes one whole section', () => {
  assert.equal(cutSection('## Name\na\n\n## Place\nb\n\n## Limits\nc\n', '## Place'), '## Name\na\n\n## Limits\nc\n');
  assert.throws(() => cutSection('## Name\na\n', '## Place'));
});
