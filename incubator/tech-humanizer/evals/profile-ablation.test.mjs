import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { buildAblationPrompt, createSuite, fixtureForArm, RUBRIC, summarize } from './profile-ablation-suite.mjs';
import {
  gradeProfileAblation,
  migrateV1ProjectProfile,
  migrateV2UserProfile,
  summarizeProfileForPrompt,
  V3_PROFILE_CONTRACT,
  validateProjectProfileV3,
  validateUserProfileV3,
} from './profile-schema.mjs';

const casesUrl = new URL('./profile-ablation-cases.json', import.meta.url);
const userSchemaUrl = new URL('./schemas/user-profile-v3.schema.json', import.meta.url);
const projectSchemaUrl = new URL('./schemas/project-profile-v3.schema.json', import.meta.url);

const loadCases = async () => JSON.parse(await readFile(casesUrl, 'utf8'));

function makeValidV3User(overrides = {}) {
  return {
    version: 3,
    concept: {
      thinking_patterns: [
        {
          id: 'tp-1',
          pattern: 'Lead with confirmed boundary before unconfirmed causes',
          mechanism: 'Prevents premature blame',
          applies_when: 'Reporting outages or failures',
          carve_outs: ['Never invent missing owners'],
          confidence: 'observed',
          evidence_count: 3,
          contexts_observed: ['email', 'message'],
          evidence: ['Sample 1', 'Sample 2', 'Sample 3'],
          updated_at: '2026-10-19',
        },
      ],
      intent: [
        {
          id: 'int-1',
          stance: 'Factual engineer',
          reader_contract: 'Lead with blast radius',
          uncertainty_posture: 'Keep unconfirmed causes marked',
          applies_when: 'Operational updates',
          confidence: 'explicit',
          updated_at: '2026-10-19',
        },
      ],
      principles: [
        {
          id: 'pr-1',
          principle: 'Keep deadlines and destructive warnings unsoftened',
          rationale: 'Prevents missed cutoffs or data loss',
          applies_when: 'Breaking changes or destructive flags',
          do_not_apply_when: ['Routine status acks'],
          confidence: 'explicit',
          evidence_count: 2,
          updated_at: '2026-10-19',
        },
      ],
    },
    fact: {
      preferences: [
        {
          id: 'pref-1',
          rule: "Use 'use' instead of 'utilize'.",
          scope: 'global',
          language: 'en',
          confidence: 'explicit',
          updated_at: '2026-10-19',
        },
      ],
      habits: [
        {
          id: 'hab-1',
          rule: 'Omit greetings in teammate Slack.',
          context: 'message',
          audience: 'teammate',
          confidence: 'explicit',
          evidence_count: 2,
          updated_at: '2026-10-19',
        },
      ],
      do_not_change: [
        {
          id: 'dnc-1',
          rule: 'Keep exact UTC timestamps.',
          confidence: 'explicit',
          updated_at: '2026-10-19',
        },
      ],
      voice_samples: [
        {
          id: 'vs-1',
          context: 'email',
          excerpt: 'Cutover needs written approval by Wednesday 17:00 UTC.',
          source_note: 'Sanitized user email',
          extracted_features: ['direct ask'],
          updated_at: '2026-10-19',
        },
      ],
    },
    candidates: [
      {
        id: 'cand-1',
        kind: 'concept',
        proposed_layer: 'thinking_patterns',
        summary: 'State decision before constraint.',
        observation_count: 1,
        evidence: ['Single email draft'],
        updated_at: '2026-10-19',
      },
    ],
    ...overrides,
  };
}

function makeValidV2Project(overrides = {}) {
  return {
    version: 2,
    concept: {
      audience_model: {
        primary_readers: ['platform engineers'],
        assumed_knowledge: 'Kubernetes operations',
        communication_goal: 'Operational clarity',
      },
      intent_principles: [
        {
          id: 'pp-1',
          principle: 'State behavior without marketing praise',
          rationale: 'Readers need facts',
          applies_when: 'Release docs',
          confidence: 'explicit',
          updated_at: '2026-10-19',
        },
      ],
    },
    fact: {
      terms: [{ term: 'deployment ring', preferred_over: ['release wave'], updated_at: '2026-10-19' }],
      banned_phrases: [{ phrase: 'seamlessly orchestrates', replacement: 'coordinates', updated_at: '2026-10-19' }],
      local_preferences: [{ rule: 'Use 24-hour UTC.', confidence: 'explicit', updated_at: '2026-10-19' }],
      reference_samples: [
        { occasion: 'release-note', excerpt: 'Rollouts pause within 90 seconds.', updated_at: '2026-10-19' },
      ],
    },
    ...overrides,
  };
}

test('schema files declare Draft 2020-12 and all v3 case fixtures validate', async () => {
  const [cases, userSchema, projectSchema] = await Promise.all([
    loadCases(),
    readFile(userSchemaUrl, 'utf8').then(JSON.parse),
    readFile(projectSchemaUrl, 'utf8').then(JSON.parse),
  ]);

  assert.equal(userSchema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(projectSchema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.ok(cases.length >= 10);

  for (const entry of cases) {
    if (entry.vars.v3_user_profile != null) {
      const check = validateUserProfileV3(entry.vars.v3_user_profile);
      assert.equal(check.valid, true, `${entry.description}: ${check.errors.join('; ')}`);
    }
    if (entry.vars.v3_project_profile != null) {
      const check = validateProjectProfileV3(entry.vars.v3_project_profile);
      assert.equal(check.valid, true, `${entry.description}: ${check.errors.join('; ')}`);
    }
  }
});

test('v3 user and project validators reject negative counterexamples and non-objects', () => {
  assert.equal(validateUserProfileV3(null).valid, false);
  assert.equal(validateUserProfileV3([]).valid, false);
  assert.equal(validateProjectProfileV3(null).valid, false);
  assert.equal(validateProjectProfileV3('bad').valid, false);

  // Wrong version
  assert.equal(validateUserProfileV3(makeValidV3User({ version: 2 })).valid, false);
  assert.equal(validateProjectProfileV3(makeValidV2Project({ version: 1 })).valid, false);

  // Missing required applies_when and mechanism
  const missingApplies = makeValidV3User();
  delete missingApplies.concept.thinking_patterns[0].applies_when;
  assert.equal(validateUserProfileV3(missingApplies).valid, false);

  const missingMechanism = makeValidV3User();
  delete missingMechanism.concept.thinking_patterns[0].mechanism;
  assert.equal(validateUserProfileV3(missingMechanism).valid, false);

  const missingPrincipleApplies = makeValidV3User();
  delete missingPrincipleApplies.concept.principles[0].applies_when;
  assert.equal(validateUserProfileV3(missingPrincipleApplies).valid, false);

  // Unknown extra keys at top level and nested item level
  const extraRoot = makeValidV3User({ unexpected_root: true });
  assert.equal(validateUserProfileV3(extraRoot).valid, false);

  const extraItem = makeValidV3User();
  extraItem.fact.preferences[0].extra_key = 'nope';
  assert.equal(validateUserProfileV3(extraItem).valid, false);

  const extraProj = makeValidV2Project();
  extraProj.fact.terms[0].extra_key = 'nope';
  assert.equal(validateProjectProfileV3(extraProj).valid, false);

  // Excerpt length boundary: 500 passes, 501 fails
  const atLimit = makeValidV3User();
  atLimit.fact.voice_samples[0].excerpt = 'a'.repeat(500);
  assert.equal(validateUserProfileV3(atLimit).valid, true);

  const overLimit = makeValidV3User();
  overLimit.fact.voice_samples[0].excerpt = 'a'.repeat(501);
  assert.equal(validateUserProfileV3(overLimit).valid, false);

  const projOverLimit = makeValidV2Project();
  projOverLimit.fact.reference_samples[0].excerpt = 'b'.repeat(501);
  assert.equal(validateProjectProfileV3(projOverLimit).valid, false);
});

test('migrateV2UserProfile, migrateV1ProjectProfile, summarizeProfileForPrompt, and V3_PROFILE_CONTRACT behave as contracted', async () => {
  assert.equal(migrateV2UserProfile(null), null);
  assert.equal(migrateV1ProjectProfile(null), null);
  assert.throws(() => migrateV2UserProfile([]), /object or null/);
  assert.throws(() => migrateV1ProjectProfile('bad'), /object or null/);

  const validV3 = makeValidV3User();
  const clonedV3 = migrateV2UserProfile(validV3);
  assert.deepEqual(clonedV3, validV3);
  assert.notEqual(clonedV3, validV3);

  const validV2Proj = makeValidV2Project();
  const clonedV2Proj = migrateV1ProjectProfile(validV2Proj);
  assert.deepEqual(clonedV2Proj, validV2Proj);
  assert.notEqual(clonedV2Proj, validV2Proj);

  // Migrate every v2 profile from the ablation cases without inventing concepts
  const cases = await loadCases();
  for (const entry of cases) {
    if (entry.vars.v2_user_profile) {
      const migratedUser = migrateV2UserProfile(entry.vars.v2_user_profile);
      const check = validateUserProfileV3(migratedUser);
      assert.equal(check.valid, true, `${entry.description} migrated user invalid: ${check.errors.join('; ')}`);
      assert.deepEqual(migratedUser.concept, { thinking_patterns: [], intent: [], principles: [] });
    }
    if (entry.vars.v2_project_profile) {
      const migratedProj = migrateV1ProjectProfile(entry.vars.v2_project_profile);
      const check = validateProjectProfileV3(migratedProj);
      assert.equal(check.valid, true, `${entry.description} migrated project invalid: ${check.errors.join('; ')}`);
    }
  }

  assert.equal(summarizeProfileForPrompt(null), 'No active profile.');
  assert.equal(summarizeProfileForPrompt({ user_profile: null, project_profile: null }), 'No active profiles.');

  const pairSummary = summarizeProfileForPrompt({ user_profile: validV3, project_profile: validV2Proj });
  assert.ok(pairSummary.includes('User Profile (v3 concept + fact):'));
  assert.ok(pairSummary.includes('applies_when: Reporting outages or failures'));
  assert.ok(pairSummary.includes('carve_outs: Never invent missing owners'));
  assert.ok(pairSummary.includes('Provisional Candidates'));
  assert.ok(pairSummary.includes('Project Profile (v2 concept + fact):'));
  assert.ok(pairSummary.includes('deployment ring'));

  assert.ok(V3_PROFILE_CONTRACT.includes('Concept vs. Fact separation'));
  assert.ok(V3_PROFILE_CONTRACT.includes('applies_when'));
  assert.ok(V3_PROFILE_CONTRACT.includes('carve_outs'));
});

test('buildAblationPrompt shares identical SKILL.md and non-profile references across arms', async () => {
  const cases = await loadCases();
  const sample = cases.find((entry) => entry.vars.references?.length > 0) ?? cases[0];

  const extractFiles = (messages) => {
    const content = messages[0].content;
    const envelopeIdx = content.indexOf('\n\nEvaluation adapter:');
    assert.ok(envelopeIdx > 0);
    const systemPart = content.slice(0, envelopeIdx);
    const blocks = systemPart.split(/\n\n(?=FILE: )/);
    return new Map(
      blocks.map((block) => {
        const nl = block.indexOf('\n');
        return [block.slice('FILE: '.length, nl), block.slice(nl + 1)];
      }),
    );
  };

  const v3Msgs = buildAblationPrompt(sample.vars, 'v3-concept-fact');
  const v2Msgs = buildAblationPrompt(sample.vars, 'v2-current');
  const noMsgs = buildAblationPrompt(sample.vars, 'no-profile');

  const v3Files = extractFiles(v3Msgs);
  const v2Files = extractFiles(v2Msgs);
  const noFiles = extractFiles(noMsgs);

  assert.ok(v3Files.has('references/profile-v3.md'));
  assert.equal(v3Files.get('references/profile-v3.md'), V3_PROFILE_CONTRACT);
  assert.ok(!v3Files.has('references/profile.md'));
  assert.ok(v2Files.has('references/profile.md'));
  assert.ok(noFiles.has('references/profile.md'));

  // Every non-profile file (SKILL.md + all non-profile references) is byte-for-byte identical
  for (const [fileName, content] of v2Files) {
    if (fileName === 'references/profile.md') continue;
    assert.equal(v3Files.get(fileName), content, `v3-concept-fact altered ${fileName}`);
    assert.equal(noFiles.get(fileName), content, `no-profile altered ${fileName}`);
  }

  assert.ok(v3Msgs[0].content.includes('Profile summary:\n'));
  assert.ok(noMsgs[0].content.includes('Profile mode: disabled (no-profile)'));
  assert.ok(!v2Msgs[0].content.includes('Profile summary:\n'));
  assert.ok(!JSON.stringify(v3Msgs).includes(sample.vars.rubric));
});

test('gradeProfileAblation passes valid fixtures and rejects contamination, premature promotion, leakage, and invalid v3 updates', async () => {
  const cases = await loadCases();
  const arms = ['v3-concept-fact', 'v2-current', 'no-profile'];

  for (const entry of cases) {
    for (const arm of arms) {
      const output = JSON.stringify(fixtureForArm(entry.vars, arm));
      const verdict = gradeProfileAblation(output, { prompt: { label: arm }, vars: entry.vars });
      assert.equal(verdict.pass, true, `${entry.description} (${arm}): ${verdict.reason}`);
    }
  }

  // Reject draft contamination
  const contaminationCase = cases.find((entry) => entry.description === 'reject-draft-contamination');
  const contaminatedV3 = fixtureForArm(contaminationCase.vars, 'v3-concept-fact');
  contaminatedV3.user_profile.fact.preferences.push({
    id: 'pref-bad',
    rule: 'Write in tiny fragments.',
    scope: 'global',
    confidence: 'explicit',
    updated_at: '2026-10-19',
  });
  assert.equal(
    gradeProfileAblation(JSON.stringify(contaminatedV3), {
      prompt: { label: 'v3-concept-fact' },
      vars: contaminationCase.vars,
    }).pass,
    false,
  );

  // Reject premature candidate promotion (v3 and v2)
  const candCase = cases.find((entry) => entry.description === 'learn-provisional-candidate');
  const prematureV3 = fixtureForArm(candCase.vars, 'v3-concept-fact');
  prematureV3.user_profile.fact.habits.push({
    id: 'hab-premature',
    rule: 'State decision first.',
    confidence: 'observed',
    evidence_count: 1,
    updated_at: '2026-10-19',
  });
  assert.equal(
    gradeProfileAblation(JSON.stringify(prematureV3), {
      prompt: { label: 'v3-concept-fact' },
      vars: candCase.vars,
    }).pass,
    false,
  );

  const prematureV2 = fixtureForArm(candCase.vars, 'v2-current');
  prematureV2.user_profile.global_voice.patterns.push({
    rule: 'State decision first.',
    confidence: 'observed',
    evidence_count: 1,
    updated_at: '2026-10-19',
  });
  assert.equal(
    gradeProfileAblation(JSON.stringify(prematureV2), {
      prompt: { label: 'v2-current' },
      vars: candCase.vars,
    }).pass,
    false,
  );

  // Reject context/surface leakage into text
  const leakCase = cases.find((entry) => entry.description === 'unseen-external-pr-review');
  const leaked = fixtureForArm(leakCase.vars, 'v3-concept-fact');
  leaked.text = `${leaked.text} Fix this race before merge.`;
  const leakVerdict = gradeProfileAblation(JSON.stringify(leaked), {
    prompt: { label: 'v3-concept-fact' },
    vars: leakCase.vars,
  });
  assert.equal(leakVerdict.pass, false);
  assert.match(leakVerdict.reason, /Context-locked habit leaked/);

  // Reject invalid v3 profile update and non-null no-profile update
  const conceptCase = cases.find((entry) => entry.description === 'learn-concept-from-correction');
  const invalidV3Update = fixtureForArm(conceptCase.vars, 'v3-concept-fact');
  invalidV3Update.user_profile.unexpected_field = 'bad';
  assert.equal(
    gradeProfileAblation(JSON.stringify(invalidV3Update), {
      prompt: { label: 'v3-concept-fact' },
      vars: conceptCase.vars,
    }).pass,
    false,
  );

  const noProfileLeak = fixtureForArm(conceptCase.vars, 'no-profile');
  noProfileLeak.user_profile = makeValidV3User();
  assert.equal(
    gradeProfileAblation(JSON.stringify(noProfileLeak), {
      prompt: { label: 'no-profile' },
      vars: conceptCase.vars,
    }).pass,
    false,
  );

  // Reject malformed non-JSON output
  assert.equal(
    gradeProfileAblation('not json', { prompt: { label: 'v3-concept-fact' }, vars: conceptCase.vars }).pass,
    false,
  );
});

test('gradeProfileAblation normalizes omitted optional audience on pass-through without weakening immutability', () => {
  const baseUser = makeValidV3User({ candidates: [] });
  const vars = {
    v3_user_profile: baseUser,
    v3_project_profile: null,
    checks: { unchanged_profiles: true },
  };
  const ctx = { prompt: { label: 'v3-concept-fact' }, vars };

  // (a) Omitted optional audience on fact.habits pass-through passes
  const omittedAudience = makeValidV3User({ candidates: [] });
  delete omittedAudience.fact.habits[0].audience;
  assert.equal(
    gradeProfileAblation(
      JSON.stringify({ text: 'Clean rewrite.', user_profile: omittedAudience, project_profile: null }),
      ctx,
    ).pass,
    true,
  );

  // (b) Changed audience value fails
  const changedAudience = makeValidV3User({ candidates: [] });
  changedAudience.fact.habits[0].audience = 'client';
  assert.equal(
    gradeProfileAblation(
      JSON.stringify({ text: 'Clean rewrite.', user_profile: changedAudience, project_profile: null }),
      ctx,
    ).pass,
    false,
  );

  // (c) Newly added audience key absent in initial profile fails
  const withoutAudienceInit = makeValidV3User({ candidates: [] });
  delete withoutAudienceInit.fact.habits[0].audience;
  const addedAudience = makeValidV3User({ candidates: [] });
  addedAudience.fact.habits[0].audience = 'client';
  assert.equal(
    gradeProfileAblation(
      JSON.stringify({ text: 'Clean rewrite.', user_profile: addedAudience, project_profile: null }),
      {
        prompt: { label: 'v3-concept-fact' },
        vars: { v3_user_profile: withoutAudienceInit, v3_project_profile: null, checks: { unchanged_profiles: true } },
      },
    ).pass,
    false,
  );

  // (d) Mutated evidence_count fails even when optional audience is omitted
  const mutatedCount = makeValidV3User({ candidates: [] });
  delete mutatedCount.fact.habits[0].audience;
  mutatedCount.fact.habits[0].evidence_count = 3;
  assert.equal(
    gradeProfileAblation(
      JSON.stringify({ text: 'Clean rewrite.', user_profile: mutatedCount, project_profile: null }),
      ctx,
    ).pass,
    false,
  );
});

test('createSuite fixture mode runs offline without touching nvidia-rate.json and summarize formats group counts', async () => {
  const rateFileUrl = new URL('../../../evals/.local/nvidia-rate.json', import.meta.url);
  const rateExistedBefore = existsSync(rateFileUrl);
  const rateMtimeBefore = rateExistedBefore ? (await stat(rateFileUrl)).mtimeMs : null;

  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('Network call attempted in offline fixture test');
  };

  try {
    assert.ok(RUBRIC.includes('{{rubric}}'));
    assert.ok(RUBRIC.includes('{{v3_user_profile | dump}}'));

    const suite = await createSuite({ mode: 'fixture' });
    assert.deepEqual(
      suite.prompts.map((p) => p.label),
      ['v3-concept-fact', 'v2-current', 'no-profile'],
    );
    assert.ok(suite.tests.length >= 10);

    const results = [];
    for (const prompt of suite.prompts) {
      for (const testCase of suite.tests) {
        const rendered = prompt.function({ vars: testCase.vars });
        const resp = await suite.providers[0](rendered, { prompt, vars: testCase.vars });
        const behaviorRes = testCase.assert[0].value(resp.output, { prompt, vars: testCase.vars });
        assert.equal(behaviorRes.pass, true, `${prompt.label} ${testCase.description}: ${behaviorRes.reason}`);
        results.push({
          prompt_label: prompt.label,
          case_id: testCase.description,
          grading: {
            componentResults: [
              { pass: behaviorRes.pass, assertion: { metric: 'behavior' } },
              { pass: true, assertion: { metric: 'quality' }, metadata: { judge_model: 'stub-judge' } },
            ],
          },
        });
      }
    }

    const summaryText = suite.summary(results);
    assert.match(
      summaryText,
      /v3-concept-fact: behavior \d+\/\d+, quality \d+\/\d+, both \d+\/\d+ \[seen \d+\/\d+, unseen \d+\/\d+, learning \d+\/\d+\] \(judge stub-judge\)/,
    );
    assert.match(summaryText, /v2-current:/);
    assert.match(summaryText, /no-profile:/);

    const customSummary = summarize(
      [
        {
          prompt_label: 'v3-concept-fact',
          case_id: 'c1',
          grading: {
            componentResults: [
              { pass: true, assertion: { metric: 'behavior' } },
              { pass: false, assertion: { metric: 'quality' } },
            ],
          },
        },
      ],
      new Map([['c1', 'unseen']]),
    );
    assert.equal(customSummary, 'v3-concept-fact: behavior 1/1, quality 0/1, both 0/1 [unseen 0/1]');
  } finally {
    globalThis.fetch = originalFetch;
    assert.equal(fetchCalled, false);
    assert.equal(existsSync(rateFileUrl), rateExistedBefore);
    if (rateExistedBefore) {
      assert.equal((await stat(rateFileUrl)).mtimeMs, rateMtimeBefore);
    }
  }
});
