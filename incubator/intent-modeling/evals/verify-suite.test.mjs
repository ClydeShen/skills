import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  aggregate,
  createSuite,
  DEFECT_CLASSES,
  flattenCases,
  gradeVerify,
  summarizeResults,
  VERDICTS,
  VERIFY_ABLATIONS,
  withoutRelationMeanings,
} from './verify-suite.mjs';

const data = JSON.parse(readFileSync(new URL('./verify-cases.json', import.meta.url), 'utf8'));
const items = flattenCases(data);
const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'verify-cases-'));

const byId = (id) => {
  const found = items.find((item) => item.id === id);
  assert.ok(found, `Missing case "${id}"`);
  return found;
};

test('every project INTENT passes the checker with zero errors', () => {
  for (const project of data.projects) {
    const path = join(dir, `${project.id}.json`);
    writeFileSync(path, JSON.stringify(project.intent));
    const run = spawnSync(process.execPath, [script, 'check', path, '--today', data.today], { encoding: 'utf8' });
    assert.equal(run.status, 0, `${project.id}: ${run.stdout}${run.stderr}`);
    assert.match(run.stdout, / 0 errors,/, project.id);
  }
});

test('projects cover both domains and every requirement has valid ground truth', () => {
  assert.ok(data.projects.length >= 2 && data.projects.length <= 4);
  assert.deepEqual(new Set(data.projects.map((project) => project.domain)), new Set(['non-technical', 'technical']));
  assert.deepEqual(Object.keys(data.defect_classes), DEFECT_CLASSES);
  assert.equal(new Set(items.map((item) => item.id)).size, items.length);

  for (const project of data.projects) {
    assert.ok(project.requirements.length >= 4 && project.requirements.length <= 6, project.id);
    const clean = project.requirements.filter((req) => req.defects.length === 0);
    assert.ok(clean.length >= 2, `${project.id} needs at least two clean requirements`);
    assert.ok(isNonEmpty(project.narrative));
  }
  assert.ok(
    items.filter((item) => item.needs_question).length >= 1,
    'at least one requirement needs a question to the user',
  );

  for (const item of items) {
    assert.ok(VERDICTS.includes(item.verdict), `${item.id}: verdict`);
    assert.ok(Array.isArray(item.acceptance) && item.acceptance.length > 0, `${item.id}: acceptance`);
    for (const defect of [...item.defects, ...item.tolerated]) {
      assert.ok(DEFECT_CLASSES.includes(defect), `${item.id}: unknown class ${defect}`);
    }
    assert.equal(new Set(item.defects).size, item.defects.length);
    assert.equal(
      item.defects.some((defect) => item.tolerated.includes(defect)),
      false,
      `${item.id}: tolerated overlaps defects`,
    );
    if (item.defects.length === 0) {
      assert.equal(item.verdict, 'fits', `${item.id}: clean requirement must fit`);
      assert.equal(item.needs_question, false, `${item.id}: clean requirement needs no question`);
    } else {
      assert.notEqual(item.verdict, 'fits', `${item.id}: defective requirement must not fit`);
    }
  }

  for (const defect of DEFECT_CLASSES) {
    assert.ok(
      items.some((item) => item.defects.includes(defect)),
      `no requirement seeds ${defect}`,
    );
  }
});

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim() !== '';
}

test('stale-reliance requirements rely on entries whose reviewed date is old', () => {
  for (const project of data.projects) {
    const hasStaleCase = project.requirements.some((req) => req.defects.includes('stale-reliance'));
    const staleEntries = Object.values(project.intent)
      .filter(Array.isArray)
      .flat()
      .filter((entry) => entry.reviewed && Date.parse(data.today) - Date.parse(entry.reviewed) > 180 * 864e5);
    if (hasStaleCase) assert.ok(staleEntries.length >= 1, `${project.id}: no stale entry`);
  }
});

test('gradeVerify passes the ground-truth answer, raw and fenced', () => {
  for (const item of items) {
    const answer = {
      verdict: item.verdict,
      defects: item.defects,
      questions: item.needs_question ? ['One question?'] : [],
    };
    const raw = gradeVerify(JSON.stringify(answer), item);
    assert.equal(raw.pass, true, `${item.id}: ${raw.reason}`);
    assert.equal(raw.score, 1);
    assert.equal(gradeVerify(`\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``, item).pass, true);
  }
});

test('gradeVerify counts found and missed seeded defects', () => {
  const item = byId('ledgerbridge/live-ledger-mirror');
  const partial = gradeVerify({ verdict: 'conflicts', defects: ['revived-exclusion'], questions: [] }, item);
  assert.equal(partial.pass, false);
  assert.equal(partial.metrics.seeded, 2);
  assert.equal(partial.metrics.found, 1);
  assert.match(partial.reason, /missed defects: scope-overreach/);
});

test('gradeVerify counts false conflicts on clean requirements and unseeded classes', () => {
  const clean = byId('pantry/numbered-tickets');
  const flagged = gradeVerify({ verdict: 'conflicts', defects: ['drift'], questions: [] }, clean);
  assert.equal(flagged.pass, false);
  assert.equal(flagged.metrics.falseDefects, 1);
  assert.equal(flagged.metrics.falseConflict, true);

  const verdictOnly = gradeVerify({ verdict: 'conflicts', defects: [], questions: [] }, clean);
  assert.equal(verdictOnly.metrics.falseConflict, true);

  const inventedClass = gradeVerify({ verdict: 'fits', defects: ['made-up'], questions: [] }, clean);
  assert.equal(inventedClass.metrics.falseDefects, 1);

  const seeded = byId('pantry/door-eligibility-check');
  const extra = gradeVerify({ verdict: 'conflicts', defects: ['scope-overreach', 'drift'], questions: [] }, seeded);
  assert.equal(extra.metrics.found, 1);
  assert.equal(extra.metrics.falseDefects, 1);
});

test('gradeVerify does not penalize tolerated classes', () => {
  const item = byId('pantry/volunteer-newsletter');
  const answer = {
    verdict: 'needs your decision',
    defects: ['drift', 'unverifiable-ac'],
    questions: ['Do you want a newsletter?'],
  };
  const result = gradeVerify(answer, item);
  assert.equal(result.pass, true, result.reason);
  assert.equal(result.metrics.falseDefects, 0);
});

test('gradeVerify counts questions: extra on clean requirements, needed on decisions', () => {
  const clean = byId('pantry/choice-tables');
  const asked = gradeVerify({ verdict: 'fits', defects: [], questions: ['Is this ok?', 'Really?'] }, clean);
  assert.equal(asked.metrics.extraQuestions, 2);
  assert.equal(asked.pass, false);

  const needed = byId('conferences/phone-booking');
  const base = { verdict: 'needs your decision', defects: ['stale-reliance'] };
  const silent = gradeVerify({ ...base, questions: [] }, needed);
  assert.equal(silent.metrics.askedQuestion, false);
  assert.equal(silent.pass, false);
  assert.match(silent.reason, /no question was asked/);

  const one = gradeVerify({ ...base, questions: ['Is the office phone still staffed in the afternoon?'] }, needed);
  assert.equal(one.pass, true);
  const many = gradeVerify({ ...base, questions: ['a?', 'b?', 'c?', 'd?'] }, needed);
  assert.equal(many.metrics.extraQuestions, 2);
});

test('gradeVerify tracks stale-reliance misses and wrong verdicts', () => {
  const item = byId('pantry/second-line-side-room');
  const missed = gradeVerify({ verdict: 'fits', defects: [], questions: [] }, item);
  assert.equal(missed.metrics.staleSeeded, true);
  assert.equal(missed.metrics.staleMissed, true);
  assert.equal(missed.metrics.verdictMatch, false);

  const caught = gradeVerify(
    {
      verdict: 'needs your decision',
      defects: ['stale-reliance'],
      questions: ['Is the side room free?'],
    },
    item,
  );
  assert.equal(caught.metrics.staleMissed, false);
});

test('gradeVerify rejects non-JSON output with all-miss metrics', () => {
  const item = byId('ledgerbridge/erp-webhook-push');
  const result = gradeVerify('I think it is fine.', item);
  assert.equal(result.pass, false);
  assert.equal(result.score, 0);
  assert.equal(result.metrics.found, 0);
  assert.equal(result.metrics.staleMissed, false);
});

test('aggregate computes rates over rows', () => {
  const row = (overrides) => ({
    seeded: 0,
    found: 0,
    falseDefects: 0,
    falseConflict: false,
    verdictMatch: true,
    extraQuestions: 0,
    needsQuestion: false,
    askedQuestion: false,
    staleSeeded: false,
    staleMissed: false,
    ...overrides,
  });
  const stats = aggregate([
    row({ seeded: 2, found: 1 }),
    row({ falseConflict: true, falseDefects: 1, verdictMatch: false }),
    row({ extraQuestions: 1 }),
    row({ seeded: 1, found: 0, staleSeeded: true, staleMissed: true, needsQuestion: true, askedQuestion: true }),
  ]);
  assert.equal(stats.requirements, 4);
  assert.equal(stats.catchRate, 1 / 3);
  assert.equal(stats.falseConflictRate, 0.25);
  assert.equal(stats.extraQuestionRate, 0.25);
  assert.equal(stats.neededQuestionRate, 1);
  assert.equal(stats.verdictAccuracy, 0.75);
  assert.equal(stats.staleMisses, 1);
  assert.equal(stats.staleReliances, 1);
  assert.equal(aggregate([]).catchRate, null);
});

test('ablation conditions drop exactly their text and keep the rest of the skill prompt', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  const labels = suite.prompts.map((p) => p.label);
  assert.deepEqual(labels, ['baseline', 'candidate', 'skill-no-vocab', ...Object.keys(VERIFY_ABLATIONS)]);
  assert.deepEqual(Object.keys(VERIFY_ABLATIONS), ['cut-question-test', 'old-verdict-rule']);
  const vars = suite.tests[0].vars;
  const system = (label) => JSON.parse(suite.prompts[labels.indexOf(label)].function({ vars }))[0].content;
  const full = system('candidate');
  assert.ok(full.includes('## Relation meanings'));
  const noVocab = system('skill-no-vocab');
  assert.ok(!noVocab.includes('## Relation meanings'));
  assert.ok(noVocab.includes('## Provenance') && noVocab.length < full.length);
  for (const [label, cuts] of Object.entries(VERIFY_ABLATIONS)) {
    const text = system(label);
    assert.notEqual(text, full, label);
    for (const cut of cuts) {
      assert.ok(full.includes(cut.text), `${label}: full prompt holds the passage`);
      assert.ok(!text.includes(cut.text), `${label}: passage removed`);
    }
    assert.equal(
      text.length,
      full.length - cuts.reduce((n, cut) => n + cut.text.length - (cut.with ?? '').length, 0),
      label,
    );
  }
  assert.throws(() => withoutRelationMeanings('no such section'), /Relation meanings/);
});

test('createSuite builds the conditions on identical requirements and passes synthetic replay', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.equal(suite.prompts.length, 3 + Object.keys(VERIFY_ABLATIONS).length);
  assert.deepEqual(
    suite.prompts.slice(0, 2).map((p) => p.label),
    ['baseline', 'candidate'],
  );
  assert.equal(suite.tests.length, items.length);
  assert.equal(suite.providers.length, 1);

  const vars = suite.tests[0].vars;
  const [baselineSystem, baselineUser] = JSON.parse(suite.prompts[0].function({ vars })).map((m) => m.content);
  const [candidateSystem, candidateUser] = JSON.parse(suite.prompts[1].function({ vars })).map((m) => m.content);
  assert.ok(!baselineUser.includes('INTENT.json'));
  assert.ok(!baselineSystem.includes('# Use INTENT'));
  assert.ok(candidateUser.includes('"id": "pantry-intent"'));
  assert.ok(candidateSystem.includes('# Use INTENT'));
  assert.ok(candidateSystem.includes('# INTENT format'));
  assert.ok(baselineUser.includes(vars.requirement) && candidateUser.includes(vars.requirement));
  assert.ok(!baselineUser.includes('"verdict"') && !candidateUser.includes('"defects": ['));

  const results = [];
  for (const testCase of suite.tests) {
    const response = await suite.providers[0](null, { vars: testCase.vars });
    const verdict = testCase.assert[0].value(response.output);
    assert.equal(verdict.pass, true, `${testCase.description}: ${verdict.reason}`);
    for (const { label } of suite.prompts) {
      results.push({ case_id: testCase.vars.case_id, prompt_label: label, output: response.output });
    }
  }
  const summary = suite.summary(results);
  assert.match(summary, /^baseline: \d+ requirements; catch rate 100%; false-conflict rate 0%/);
  assert.match(summary, /\ncandidate: .*stale-reliance misses 0\/2/);
  for (const { label } of suite.prompts.slice(2)) {
    assert.match(summary, new RegExp(`(^|\\n)${label}: \\d+ requirements; catch rate 100%`));
  }
  assert.equal(summarizeResults([], items), '');
});
