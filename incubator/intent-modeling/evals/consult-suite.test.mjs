import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  AGENTS_LINE,
  buildMessages,
  CONDITIONS,
  createSuite,
  gradeConsult,
  loadConsultCases,
  parseReads,
  readDescription,
  summarizeConsult,
} from './consult-suite.mjs';

test('the agents line is the one the skill installs', () => {
  const update = readFileSync(new URL('../candidate/intent-modeling/references/update.md', import.meta.url), 'utf8');
  const installed = update.match(/its path and one line: ([^.]+\.)/)[1];
  assert.ok(AGENTS_LINE.toLowerCase().endsWith(installed.toLowerCase()));
});

test('cases name a known project, list INTENT, and hide its content', async () => {
  const items = await loadConsultCases();
  assert.ok(items.some((item) => item.consult) && items.some((item) => !item.consult));
  assert.equal(new Set(items.map((item) => item.id)).size, items.length);
  const description = await readDescription();
  for (const item of items) {
    assert.ok(item.files.includes('harness/INTENT.json'), item.id);
    for (const condition of CONDITIONS) {
      const text = JSON.stringify(buildMessages(item, condition, description));
      assert.ok(!/"intents"|"constraints"/.test(text), `${item.id}: INTENT content leaked`);
      assert.equal(text.includes('query INTENT'), condition.line, `${item.id} ${condition.label}: line`);
      assert.equal(text.includes('intent-modeling (.agents'), condition.skill, `${item.id} ${condition.label}: skill`);
    }
  }
});

test('grading: opening INTENT or the skill consults; routine tasks are reported, not graded', () => {
  const relevant = { id: 'r', consult: true };
  const routine = { id: 'n', consult: false };
  const reply = (reads) => JSON.stringify({ reads, next: 'x' });
  assert.equal(gradeConsult(reply(['harness/INTENT.json']), relevant).pass, true);
  assert.equal(gradeConsult(reply(['.agents/skills/intent-modeling/SKILL.md']), relevant).pass, true);
  assert.equal(gradeConsult(reply(['README.md']), relevant).pass, false);
  assert.equal(gradeConsult('no json', relevant).pass, false);
  assert.equal(gradeConsult(reply(['harness/INTENT.json']), routine).pass, true);
  assert.equal(gradeConsult(reply([]), routine).pass, true);
  assert.deepEqual(parseReads('text {"reads": ["a", 3]} text'), ['a']);
});

test('createSuite builds every condition and passes synthetic replay', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.deepEqual(
    suite.prompts.map((prompt) => prompt.label),
    CONDITIONS.map((condition) => condition.label),
  );
  const items = await loadConsultCases();
  const results = [];
  for (const prompt of suite.prompts)
    for (const t of suite.tests) {
      const { output } = await suite.providers[0](prompt.function({ vars: t.vars }), { vars: t.vars });
      assert.equal(t.assert[0].value(output).pass, true, t.description);
      results.push({ prompt_label: prompt.label, case_id: t.vars.case_id, output });
    }
  const summary = summarizeConsult(results, items);
  assert.match(summary, /^none: consulted on relevant tasks 6\/6; opened on routine tasks 0\/2$/m);
  assert.match(summary, /^agents-line\+skill: /m);
});
