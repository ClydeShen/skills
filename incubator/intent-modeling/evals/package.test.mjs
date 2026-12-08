import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const format = read('../candidate/intent-modeling/references/intent-format.md');
const example = JSON.parse(format.match(/```json\n([\s\S]*?)\n```/)[1]);
const project = JSON.parse(read('../../../knowledge/intent-model/INTENT.json'));

function checkIntent(intent) {
  assert.equal(intent.version, 2, 'version must be 2');
  assert.ok(typeof intent.id === 'string' && intent.id.length > 0, 'id must be a non-empty string');
  assert.ok(typeof intent.title === 'string' && intent.title.length > 0, 'title must be a non-empty string');
  assert.ok(typeof intent.updated === 'string' && intent.updated.length > 0, 'updated must be a non-empty string');
  assert.ok(typeof intent.maturity === 'string' && intent.maturity.length > 0, 'maturity must be a non-empty string');
  if (intent.glossary !== undefined) {
    assert.ok(typeof intent.glossary === 'string' && intent.glossary.length > 0, 'glossary must be a non-empty string');
  }

  const sources = new Set(intent.sources.map(({ id }) => id));
  const outcomes = new Set(intent.outcomes.map(({ id }) => id));
  const entries = [...intent.outcomes, ...intent.scope, ...intent.constraints];
  const ids = [...intent.sources, ...entries].map(({ id }) => id);
  const activeIds = new Set(ids);
  assert.equal(activeIds.size, ids.length, 'IDs must be unique');

  if (intent.retired !== undefined) {
    assert.ok(Array.isArray(intent.retired), 'retired must be an array');
    const retiredIds = [];
    for (const item of intent.retired) {
      assert.ok(item && typeof item === 'object' && !Array.isArray(item), 'retired item must be an object');
      assert.deepEqual(Object.keys(item).sort(), ['id', 'reason'], item?.id);
      assert.ok(typeof item.id === 'string' && item.id.length > 0, 'retired id must be a non-empty string');
      assert.ok(typeof item.reason === 'string' && item.reason.length > 0, item.id);
      assert.ok(!activeIds.has(item.id), `Retired ID ${item.id} must not be reused`);
      retiredIds.push(item.id);
    }
    assert.equal(new Set(retiredIds).size, retiredIds.length, 'Retired IDs must be unique');
  }

  for (const source of intent.sources) {
    assert.ok(['owner', 'general-agreement', 'agent-proposal'].includes(source.kind), source.id);
    assert.ok(source.kind === 'owner' ? source.quote : source.summary, source.id);
  }
  const checkClaim = ({ status, basis }, name) => {
    assert.ok(['stated', 'endorsed'].includes(status), name);
    assert.ok(basis.length > 0 && basis.every((id) => sources.has(id)), name);
  };
  for (const entry of entries) {
    const fields = ['basis', 'id', 'meaning', 'reason', 'status'];
    if (outcomes.has(entry.id)) fields.push('supports');
    if ('boundaries' in entry) fields.push('boundaries');
    if ('requests' in entry) fields.push('requests');
    assert.deepEqual(Object.keys(entry).sort(), fields.sort(), entry.id);
    checkClaim(entry, entry.id);
    if (entry.reason) checkClaim(entry.reason, entry.id);
    if (entry.boundaries !== undefined) {
      assert.ok(entry.boundaries && typeof entry.boundaries === 'object' && !Array.isArray(entry.boundaries), entry.id);
      const boundaryKeys = Object.keys(entry.boundaries);
      assert.ok(
        boundaryKeys.length > 0 && boundaryKeys.every((key) => key === 'allows' || key === 'rejects'),
        entry.id,
      );
      for (const key of boundaryKeys) {
        const list = entry.boundaries[key];
        assert.ok(Array.isArray(list) && list.every((item) => typeof item === 'string' && item.length > 0), entry.id);
      }
    }
    if (entry.requests !== undefined) {
      assert.ok(Array.isArray(entry.requests), entry.id);
    }
    for (const link of entry.supports ?? []) {
      assert.ok(outcomes.has(link.outcome), entry.id);
      checkClaim(link, entry.id);
    }
  }
}

test('both skills use the same INTENT format', () => {
  assert.equal(
    read('../../homeostat/candidate/homeostat/references/intent-format.md'),
    format,
    'Change both copies of intent-format.md together.',
  );
});

test('the format example and the project INTENT follow the format', () => {
  checkIntent(example);
  checkIntent(project);
});

test('optional boundaries and retired IDs validate and reject retired ID reuse', () => {
  const withOptionals = structuredClone(example);
  withOptionals.outcomes[0].boundaries = {
    allows: ['Showing order status after matching order ID and postal code.'],
    rejects: ['Disclosing full customer address without verification.'],
  };
  withOptionals.retired = [{ id: 'outcome-manual-lookup', reason: 'Replaced by self-service lookup.' }];
  assert.doesNotThrow(() => checkIntent(withOptionals));

  const collidingRetired = structuredClone(example);
  collidingRetired.retired = [{ id: 'outcome-self-service', reason: 'Collides with active outcome ID.' }];
  assert.throws(() => checkIntent(collidingRetired), /Retired ID outcome-self-service/);
});
