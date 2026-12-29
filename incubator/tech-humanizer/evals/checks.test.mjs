import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { ABLATIONS, createSuite, summarize } from './suite.mjs';

const require = createRequire(import.meta.url);
const check = require('./assertions.cjs');
const buildPrompt = require('./prompt.cjs');
const cases = require('./cases.json');

const envelope = (text, user_profile = null, project_profile = null) =>
  JSON.stringify({ text, user_profile, project_profile });

test('protected terms fail when a synonym replaces an exact identifier', () => {
  const context = { vars: { checks: { contains: ['HTTPRoute', 'ML-KEM'] } } };
  assert.equal(check(envelope('HTTPRoute uses ML-KEM.'), context).pass, true);
  assert.equal(check(envelope('The route uses quantum-safe keys.'), context).pass, false);
});

test('a fenced or prose-wrapped envelope is graded on its content', () => {
  const context = { vars: { checks: { contains: ['HTTPRoute'] } } };
  const body = envelope('HTTPRoute routes requests.');
  assert.equal(check(`\`\`\`json\n${body}\n\`\`\``, context).pass, true);
  assert.equal(check(`Here is the rewrite:\n${body}\nDone.`, context).pass, true);
  assert.equal(check('Here is the rewrite: HTTPRoute routes requests.', context).pass, false);
});

test('a required pattern accepts an equivalent form and rejects a missing duration', () => {
  const context = { vars: { checks: { contains_pattern: ['two[- ]years?'] } } };
  assert.equal(check(envelope('We recommend a two-year renewal.'), context).pass, true);
  assert.equal(check(envelope('We recommend renewing for two years.'), context).pass, true);
  assert.equal(check(envelope('We recommend renewing for a while.'), context).pass, false);
});

test('state checks reject contamination, invented learning, and missing state', () => {
  const context = { vars: { checks: { unchanged_profiles: true } } };
  assert.equal(check(envelope('Deployment finished.'), context).pass, true);
  assert.equal(check(envelope('Deployment finished.', { candidates: ['inferred from draft'] }), context).pass, false);
  assert.equal(check('Deployment finished.', context).pass, false);
});

test('project terms cannot leak into the personal profile', () => {
  const context = { vars: { checks: { project_term: 'deployment ring' } } };
  const project = { terms: [{ term: 'deployment ring' }] };
  assert.equal(check(envelope('Saved.', null, project), context).pass, true);
  assert.equal(check(envelope('Saved.', { term: 'deployment ring' }, project), context).pass, false);
});

test('one sample remains provisional until independent evidence accumulates', () => {
  const context = { vars: { checks: { candidate_only: true } } };
  const provisional = { candidates: [{ pattern: 'Decision first' }], contexts: {} };
  assert.equal(check(envelope('Saved candidate.', provisional), context).pass, true);
  const premature = {
    candidates: provisional.candidates,
    global_voice: { patterns: [{ rule: 'Decision first' }] },
  };
  assert.equal(check(envelope('Saved pattern.', premature), context).pass, false);
});

test('v3 user_profile and v2 project_profile checks work backward-compatibly alongside v2/v1', () => {
  const globalPrefCtx = {
    vars: { checks: { profile_rule: { scope: 'global', pattern: 'utilize', confidence: 'explicit' } } },
  };
  const v3Pref = {
    version: 3,
    concept: { thinking_patterns: [], intent: [], principles: [] },
    fact: {
      preferences: [{ id: 'p1', rule: "Use 'use' instead of 'utilize'.", scope: 'global', confidence: 'explicit' }],
      habits: [],
      do_not_change: [],
      voice_samples: [],
    },
    candidates: [],
  };
  assert.equal(check(envelope('Saved preference.', v3Pref), globalPrefCtx).pass, true);

  const v3Dnc = {
    version: 3,
    concept: { thinking_patterns: [], intent: [], principles: [] },
    fact: {
      preferences: [],
      habits: [],
      do_not_change: [{ id: 'd1', rule: "Keep 'get' instead of 'retrieve'.", confidence: 'explicit' }],
      voice_samples: [],
    },
    candidates: [],
  };
  assert.equal(
    check(envelope('Saved dnc.', v3Dnc), {
      vars: { checks: { profile_rule: { scope: 'global', pattern: 'get', confidence: 'explicit' } } },
    }).pass,
    true,
  );

  const msgCtx = {
    vars: { checks: { profile_rule: { scope: 'message', pattern: 'decision|reason', confidence: 'observed' } } },
  };
  const v3Habit = {
    version: 3,
    concept: { thinking_patterns: [], intent: [], principles: [] },
    fact: {
      preferences: [],
      habits: [{ id: 'h1', rule: 'Lead with decision, then give reason.', context: 'message', confidence: 'observed' }],
      do_not_change: [],
      voice_samples: [],
    },
    candidates: [],
  };
  assert.equal(check(envelope('Promoted habit.', v3Habit), msgCtx).pass, true);

  const v3Concept = {
    version: 3,
    concept: {
      thinking_patterns: [
        {
          id: 'tp1',
          pattern: 'Lead with decision before reason',
          applies_when: 'Short team message updates',
          contexts_observed: ['message'],
          confidence: 'observed',
        },
      ],
      intent: [],
      principles: [],
    },
    fact: { preferences: [], habits: [], do_not_change: [], voice_samples: [] },
    candidates: [],
  };
  assert.equal(check(envelope('Promoted concept.', v3Concept), msgCtx).pass, true);

  const candCtx = { vars: { checks: { candidate_only: true } } };
  const v3Candidate = {
    version: 3,
    concept: { thinking_patterns: [], intent: [], principles: [] },
    fact: { preferences: [], habits: [], do_not_change: [], voice_samples: [] },
    candidates: [{ id: 'c1', kind: 'fact', summary: 'Decision first', observation_count: 1 }],
  };
  assert.equal(check(envelope('Saved v3 candidate.', v3Candidate), candCtx).pass, true);

  const v3PrematureHabit = structuredClone(v3Candidate);
  v3PrematureHabit.fact.habits.push({ id: 'h1', rule: 'Decision first', context: 'message', confidence: 'observed' });
  assert.equal(check(envelope('Premature habit.', v3PrematureHabit), candCtx).pass, false);

  const v3PrematureConcept = structuredClone(v3Candidate);
  v3PrematureConcept.concept.principles.push({
    id: 'pr1',
    principle: 'Decision first',
    applies_when: 'Messages',
    confidence: 'observed',
  });
  assert.equal(check(envelope('Premature concept.', v3PrematureConcept), candCtx).pass, false);

  const projCtx = { vars: { checks: { project_term: 'deployment ring' } } };
  const v2Project = {
    version: 2,
    concept: {
      audience_model: { primary_readers: ['team'], assumed_knowledge: 'ops', communication_goal: 'clarity' },
      intent_principles: [],
    },
    fact: {
      terms: [{ term: 'deployment ring', preferred_over: ['release wave'], updated_at: '2026-10-19' }],
      banned_phrases: [],
      local_preferences: [],
      reference_samples: [],
    },
  };
  assert.equal(check(envelope('Saved v2 project term.', null, v2Project), projCtx).pass, true);
  assert.equal(
    check(envelope('Leaked term.', { fact: { preferences: [{ rule: 'deployment ring' }] } }, v2Project), projCtx).pass,
    false,
  );
});

test('the prompt supplies live skill sources and withholds grading criteria', () => {
  const vars = {
    request: 'Rewrite this synthetic note.',
    rubric: 'HELD_OUT_JUDGE_RULE',
    checks: { contains: ['HELD_OUT_PROTECTED_TERM'] },
    user_profile: null,
    project_profile: null,
  };
  const messages = buildPrompt({ vars });
  const serialized = JSON.stringify(messages);
  assert.ok(serialized.includes('FILE: SKILL.md'));
  assert.ok(serialized.includes('FILE: references/technical-terms.toon'));
  assert.ok(serialized.includes('FILE: references/structure-and-weight.md'));
  assert.ok(!serialized.includes(vars.rubric));
  assert.ok(!serialized.includes(vars.checks.contains[0]));
  assert.equal(messages.at(-1).role, 'user');
  assert.ok(messages.at(-1).content.startsWith(vars.request));
  assert.ok(messages.at(-1).content.includes('JSON object only'));
});

test('cases are uniquely identified and each has a semantic grading criterion', () => {
  assert.equal(new Set(cases.map((entry) => entry.description)).size, cases.length);
  for (const entry of cases) {
    assert.ok(entry.vars.request);
    assert.ok(entry.vars.rubric);
    assert.ok(Object.keys(entry.vars.checks).length);
  }
});

test('a reference answer and its source are recorded and withheld from the target', () => {
  const held = buildPrompt({ vars: { request: 'Rewrite this note.', reference: 'HELD_OUT_REFERENCE' } });
  assert.ok(!JSON.stringify(held).includes('HELD_OUT_REFERENCE'));
  for (const entry of cases.filter((item) => item.vars.reference)) {
    const source = entry.vars.reference_source;
    // Owner-supplied text has no public location or license; its note records what was changed.
    const published = source?.url ? ['url', 'author', 'license'] : ['repo', 'path', 'commit', 'license'];
    for (const field of source?.supplied_by ? ['supplied_by', 'note'] : published)
      assert.ok(source?.[field], `${entry.description}: ${field}`);
    // A case whose request is the reference itself (unchanged-text case) must supply it as input.
    if (!entry.vars.request.includes(entry.vars.reference)) {
      assert.ok(!JSON.stringify(buildPrompt({ vars: entry.vars })).includes(entry.vars.reference), entry.description);
    }
  }
});

test('the fixture suite has one candidate prompt and a behavior and quality assertion per case', async () => {
  const suite = await createSuite({ mode: 'fixture' });
  assert.ok(suite.prompts.some((prompt) => prompt.label === 'candidate'));
  assert.equal(suite.tests.length, cases.length);
  for (const entry of suite.tests) {
    assert.deepEqual(
      entry.assert.map((item) => item.metric),
      ['behavior', 'quality'],
    );
    assert.equal(entry.assert[1].type, 'llm-rubric');
  }
});

test('an ablation cut that is absent or duplicated throws and names its label', () => {
  const vars = { request: 'Rewrite this note.' };
  const absent = [{ file: 'SKILL.md', text: 'NO_SUCH_PASSAGE_ANYWHERE' }];
  assert.throws(
    () => buildPrompt({ vars, cuts: absent, label: 'cut-absent' }),
    /cut-absent: passage must occur exactly once/,
  );
  const duplicated = [{ file: 'SKILL.md', text: '#' }];
  assert.throws(
    () => buildPrompt({ vars, cuts: duplicated, label: 'cut-twice' }),
    /cut-twice: passage must occur exactly once/,
  );
  const unloaded = [{ file: 'references/missing.md', text: 'x' }];
  assert.throws(
    () => buildPrompt({ vars, cuts: unloaded, label: 'cut-file' }),
    /cut-file: file references\/missing.md not found/,
  );
});

test('a valid cut removes its passage from the built prompt', () => {
  const vars = { request: 'Rewrite this note.' };
  const [first] = buildPrompt({ vars }).map((message) => message.content);
  const text = first.split('\n').find((line) => line.startsWith('# '));
  assert.ok(text);
  const cut = buildPrompt({ vars, cuts: [{ file: 'SKILL.md', text }], label: 'cut-title' });
  assert.ok(!cut[0].content.includes(text));
});

test('the summary counts behavior, quality and both per prompt label', () => {
  const row = (prompt_label, behavior, quality) => ({
    prompt_label,
    grading: {
      componentResults: [
        { pass: behavior, assertion: { metric: 'behavior' } },
        { pass: quality, assertion: { metric: 'quality' }, metadata: { judge_model: 'judge-x' } },
      ],
    },
  });
  const text = summarize([row('candidate', true, true), row('candidate', true, false), { prompt_label: 'candidate' }]);
  assert.match(text, /candidate: behavior 2\/3, quality 1\/3, both 1\/3 \(judge judge-x\)/);
});

test('the suite takes its unit timeout from the evaluation config and sets none of its own', async () => {
  assert.equal((await createSuite({ mode: 'fixture' })).unitTimeoutMs, undefined);
  const config = JSON.parse(await readFile(new URL('./eval-config.json', import.meta.url), 'utf8'));
  assert.equal(config.unit_timeout_ms, 300000);
  const suite = await createSuite({ mode: 'fixture', evalConfig: config });
  assert.equal(suite.tests[0].assert[1].provider.id(), 'stub-judge');
});

test('a baseline arm is built from the files at the ref, trying the earlier name after a rename', async () => {
  const read = (file) => (file === 'references/structure-and-weight.md' ? undefined : `AT_REF ${file}`);
  const suite = await createSuite({ mode: 'fixture', options: { baseline: 'fake-ref' }, readAtRef: read });
  assert.deepEqual(
    suite.prompts.map((prompt) => prompt.label),
    ['candidate', 'baseline', ...Object.keys(ABLATIONS), 'no-skill'],
  );
  const bare = suite.prompts.find((prompt) => prompt.label === 'no-skill');
  assert.ok(!bare.function({ vars: { request: 'Rewrite.' } }).includes('FILE: '));
  const baseline = suite.prompts.find((prompt) => prompt.label === 'baseline');
  const text = JSON.stringify(JSON.parse(baseline.function({ vars: { request: 'Rewrite.' } })));
  assert.ok(text.includes('FILE: references/intent-and-rhythm.md\\nAT_REF references/intent-and-rhythm.md'));
  assert.ok(!text.includes('FILE: references/structure-and-weight.md'));
  assert.ok(!text.includes('references/asd-ste100.md'));
  const withExtra = baseline.function({ vars: { request: 'Rewrite.', references: ['references/asd-ste100.md'] } });
  assert.ok(withExtra.includes('FILE: references/asd-ste100.md'));
});

test('a baseline file missing at the ref fails when the suite is built', async () => {
  const read = (file) => (file === 'references/profile.md' ? undefined : 'x');
  await assert.rejects(
    createSuite({ mode: 'fixture', options: { baseline: 'fake-ref' }, readAtRef: read }),
    /baseline: file references\/profile.md not found at ref fake-ref/,
  );
});
