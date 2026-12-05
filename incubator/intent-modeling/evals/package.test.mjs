import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const format = read('../candidate/intent-modeling/references/intent-format.md');
const example = JSON.parse(format.match(/```json\n([\s\S]*?)\n```/)[1]);
const project = JSON.parse(read('../../../knowledge/intent-model/INTENT.json'));

function checkIntent(intent) {
  const sources = new Set(intent.sources.map(({ id }) => id));
  const outcomes = new Set(intent.outcomes.map(({ id }) => id));
  const entries = [...intent.outcomes, ...intent.scope, ...intent.constraints];
  const ids = [...intent.sources, ...entries].map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length, 'IDs must be unique');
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
    assert.deepEqual(Object.keys(entry).sort(), fields, entry.id);
    checkClaim(entry, entry.id);
    if (entry.reason) checkClaim(entry.reason, entry.id);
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
