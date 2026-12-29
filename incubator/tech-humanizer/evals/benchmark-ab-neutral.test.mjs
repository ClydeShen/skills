import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import {
  assignBlindSlots,
  buildNeutralJudgePrompt,
  createDraftStore,
  createSuite,
  gradeNeutralPairResult,
  mapNeutralVerdictToSkills,
  NEUTRAL_DIMENSIONS,
  runNeutralBenchmarkPair,
  runUniversalInvariants,
  summarize,
  TRACKS,
  validateNeutralJudgeResponse,
} from './benchmark-ab-neutral-suite.mjs';
import {
  ALL_SKILL_IDS,
  AVOID_AI_WRITING_PATTERNS_SECTIONS,
  buildSkillPrompt,
  EXTERNAL_SKILL_IDS,
  extractFinalTag,
  extractSkillOutput,
  loadSampleSkills,
} from './sample-skills-loader.mjs';

const neutralCasesUrl = new URL('./benchmark-ab-neutral-cases.json', import.meta.url);
const baseCasesUrl = new URL('./cases.json', import.meta.url);

const loadNeutralCases = async () => JSON.parse(await readFile(neutralCasesUrl, 'utf8'));
const loadBaseCases = async () => JSON.parse(await readFile(baseCasesUrl, 'utf8'));

const normalizeRequest = (text) => text.toLowerCase().replace(/\s+/g, ' ').trim();

const tempDirs = [];

async function makeTempDir(prefix = 'benchmark-ab-neutral-test-') {
  const dir = await mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

after(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createSyntheticExternalReposDir(baseDir) {
  const write = async (rel, content) => {
    const full = path.join(baseDir, rel);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, content, 'utf8');
  };

  await write('avoid-ai-writing/skills/avoid-ai-writing/SKILL.md', '# avoid-ai-writing');
  await write('avoid-ai-writing/detector/CATEGORIES.md', '# Categories');
  const patternsContent = [
    '# Patterns',
    ...AVOID_AI_WRITING_PATTERNS_SECTIONS.map((heading) => `${heading}\nRule body for ${heading}.`),
    '## Extra full-only section\nMust be preserved in full patterns.md mode.',
  ].join('\n\n');
  await write('avoid-ai-writing/skills/avoid-ai-writing/references/patterns.md', patternsContent);

  const sepiaFiles = [
    'SKILL.md',
    'references/professional-pass.md',
    'references/discourse-pass.md',
    'references/style-pass.md',
    'references/domains/postmortems.md',
    'references/domains/tech-articles.md',
    'references/domains/dev-replies.md',
    'references/domains/release-notes.md',
    'references/domains/tickets.md',
    'references/domains/journalism.md',
  ];
  for (const rel of sepiaFiles) {
    await write(`sepia/skills/sepia/${rel}`, `sepia content: ${rel}`);
  }

  for (const rel of [
    'SKILL.md',
    'references/ste80-rules.md',
    'references/word-swaps.md',
    'references/strict-mode.md',
  ]) {
    await write(`ste80-humanizer/${rel}`, `ste80 content: ${rel}`);
  }

  await write('humanizer-skill/skills/humanizer/SKILL.md', '# humanizer-skill');
  await write('humanizer/SKILL.md', '# blader-humanizer');
  return baseDir;
}

function makeNeutralJudgePayload(overrides = {}) {
  return {
    draft_a_scores: {
      naturalness_and_voice: 5,
      rhythm_and_flow: 4,
      ai_tell_removal: 5,
      conciseness_and_clarity: 4,
      meaning_and_fidelity: 5,
      information_architecture_and_visuals: 4,
    },
    draft_b_scores: {
      naturalness_and_voice: 3,
      rhythm_and_flow: 3,
      ai_tell_removal: 4,
      conciseness_and_clarity: 3,
      meaning_and_fidelity: 4,
      information_architecture_and_visuals: 3,
    },
    dimension_winners: {
      naturalness_and_voice: 'A',
      rhythm_and_flow: 'A',
      ai_tell_removal: 'A',
      conciseness_and_clarity: 'A',
      meaning_and_fidelity: 'A',
      information_architecture_and_visuals: 'A',
    },
    overall_winner: 'A',
    evidence_quotes: {
      draft_a_issues: [],
      draft_b_issues: ['"game-changer" hype'],
      key_difference: 'Draft A keeps a natural engineering voice while preserving numbers.',
    },
    ...overrides,
  };
}

test('neutral cases have zero ID/request overlap with cases.json and exact 6+6 Track A/B split', async () => {
  const neutralCases = await loadNeutralCases();
  const baseCases = await loadBaseCases();

  assert.equal(neutralCases.length, 12);
  const trackA = neutralCases.filter((c) => c.track === 'general-humanization');
  const trackB = neutralCases.filter((c) => c.track === 'technical-editing');
  assert.equal(trackA.length, 6);
  assert.equal(trackB.length, 6);

  const baseIds = new Set(baseCases.map((c) => c.description));
  const baseRequests = new Set(baseCases.map((c) => normalizeRequest(c.vars.request)));
  const seenIds = new Set();

  for (const entry of neutralCases) {
    assert.equal(seenIds.has(entry.case_id), false, `Duplicate neutral case_id: ${entry.case_id}`);
    seenIds.add(entry.case_id);
    assert.equal(baseIds.has(entry.case_id), false, `Neutral case_id overlaps cases.json: ${entry.case_id}`);
    assert.equal(
      baseRequests.has(normalizeRequest(entry.request)),
      false,
      `Neutral request overlaps cases.json: ${entry.case_id}`,
    );
    assert.ok(entry.universal_invariants, `${entry.case_id} missing universal_invariants`);
    assert.equal('forbidden' in entry.universal_invariants, false, `${entry.case_id} must not have forbidden list`);
    assert.equal('rubric' in entry, false, `${entry.case_id} must not have cases.json rubric`);
    assert.equal('reference' in entry, false, `${entry.case_id} must not have reference baseline`);
    assert.equal(
      'tech_humanizer_references' in entry,
      false,
      `${entry.case_id} must not have hand-picked tech_humanizer_references`,
    );
  }
});

test('balanced AB/BA slot assignment across 12 cases yields 6 AB + 6 BA per opponent (60 pairs)', async () => {
  const cases = await loadNeutralCases();
  let totalPairs = 0;

  for (let opponentIndex = 0; opponentIndex < EXTERNAL_SKILL_IDS.length; opponentIndex += 1) {
    const opponentId = EXTERNAL_SKILL_IDS[opponentIndex];
    let abCount = 0;
    let baCount = 0;
    for (let caseIndex = 0; caseIndex < cases.length; caseIndex += 1) {
      totalPairs += 1;
      const slot = assignBlindSlots(caseIndex, opponentIndex, opponentId);
      if (slot.order === 'AB') {
        abCount += 1;
        assert.equal(slot.slot_a_skill, 'tech-humanizer');
        assert.equal(slot.slot_b_skill, opponentId);
      } else {
        baCount += 1;
        assert.equal(slot.slot_a_skill, opponentId);
        assert.equal(slot.slot_b_skill, 'tech-humanizer');
      }
    }
    assert.equal(abCount, 6, `${opponentId} expected 6 AB slots`);
    assert.equal(baCount, 6, `${opponentId} expected 6 BA slots`);
  }

  assert.equal(totalPairs, 60);
});

test('extractFinalTag and extractSkillOutput support reasoning-tags with fallback', () => {
  const withTags = '<reasoning>Draft 1 -> defect list: remove hype</reasoning>\n<final>\nClean final draft.\n</final>';
  assert.equal(extractFinalTag(withTags), 'Clean final draft.');
  assert.deepEqual(extractSkillOutput('sepia', withTags, { extractFinal: true }), {
    text: 'Clean final draft.',
    envelope: null,
  });

  const multipleFinals = '<reasoning>Example <final>draft</final> note</reasoning><final>Actual final output.</final>';
  assert.equal(extractFinalTag(multipleFinals), 'Actual final output.');

  const noTags = '  Plain response without tags.  ';
  assert.equal(extractFinalTag(noTags), 'Plain response without tags.');

  const reasoningOnly = '<reasoning>Thinking only</reasoning>Recovered answer.';
  assert.equal(extractFinalTag(reasoningOnly), 'Recovered answer.');

  assert.throws(
    () =>
      extractSkillOutput('sepia', '<reasoning>Only reasoning</reasoning><final>   </final>', { extractFinal: true }),
    /empty final text/,
  );
});

test('neutral judge prompt leaks no reference, profile entry, rubric, or skill names', async () => {
  const cases = await loadNeutralCases();
  const forbiddenSubstrings = [...ALL_SKILL_IDS, 'Human Reference Baseline', 'Evaluation Rubric', 'profile entry'];

  for (const entry of cases) {
    const prompt = buildNeutralJudgePrompt({
      caseEntry: entry,
      draftA: 'Sample draft A.',
      draftB: 'Sample draft B.',
    });
    const lower = prompt.toLowerCase();
    for (const dim of NEUTRAL_DIMENSIONS) {
      assert.ok(prompt.includes(dim), `Judge prompt missing dimension ${dim}`);
    }
    for (const bad of forbiddenSubstrings) {
      assert.equal(lower.includes(bad.toLowerCase()), false, `Judge prompt for ${entry.case_id} leaked "${bad}"`);
    }
  }
});

test('avoid-ai-writing loads full patterns.md, sepia routes per domain, and tech-humanizer ignores per-case references', async () => {
  const dir = await createSyntheticExternalReposDir(await makeTempDir('neutral-repos-'));
  const specs = await loadSampleSkills({
    mode: 'model',
    env: { TECH_HUMANIZER_EXTERNAL_REPOS_DIR: dir },
    avoidAiPatternsMode: 'full',
  });

  const fullPatterns = specs['avoid-ai-writing'].files['skills/avoid-ai-writing/references/patterns.md'];
  assert.ok(fullPatterns, 'Expected full patterns.md key');
  assert.ok(fullPatterns.includes('## Extra full-only section'), 'Full patterns.md must not be sliced');
  assert.equal(specs['avoid-ai-writing'].metadata.patterns_stats.sliced, false);

  const cases = await loadNeutralCases();
  const byId = new Map(cases.map((c) => [c.case_id, c]));

  const devReplyPrompt = buildSkillPrompt({
    skillId: 'sepia',
    skillSpec: specs.sepia,
    caseEntry: byId.get('neutral-dev-reply'),
    adapterMode: 'reasoning-tags',
  });
  assert.ok(devReplyPrompt[0].content.includes('FILE: references/domains/dev-replies.md'));
  assert.ok(devReplyPrompt[0].content.includes('<reasoning>...</reasoning>'));
  assert.ok(devReplyPrompt[0].content.includes('<final>...</final>'));

  const releasePrompt = buildSkillPrompt({
    skillId: 'sepia',
    skillSpec: specs.sepia,
    caseEntry: byId.get('neutral-release-notes'),
    adapterMode: 'reasoning-tags',
  });
  assert.ok(releasePrompt[0].content.includes('FILE: references/domains/release-notes.md'));

  const postmortemPrompt = buildSkillPrompt({
    skillId: 'sepia',
    skillSpec: specs.sepia,
    caseEntry: byId.get('neutral-postmortem'),
    adapterMode: 'reasoning-tags',
  });
  assert.ok(postmortemPrompt[0].content.includes('FILE: references/domains/postmortems.md'));

  // Even if a case specifies tech_humanizer_references, uniform neutral mode omits them.
  const techPrompt = buildSkillPrompt({
    skillId: 'tech-humanizer',
    skillSpec: specs['tech-humanizer'],
    caseEntry: {
      ...byId.get('neutral-runbook-warning'),
      tech_humanizer_references: ['references/asd-ste100.md'],
    },
    useCaseTechReferences: false,
  });
  assert.equal(techPrompt[0].content.includes('FILE: references/asd-ste100.md'), false);
});

test('validateNeutralJudgeResponse, mapNeutralVerdictToSkills, and runUniversalInvariants', () => {
  const parsed = validateNeutralJudgeResponse(JSON.stringify(makeNeutralJudgePayload()));
  assert.equal(parsed.overall_winner, 'A');

  const mapped = mapNeutralVerdictToSkills({
    judgeResult: parsed,
    slot_a_skill: 'sepia',
    slot_b_skill: 'tech-humanizer',
  });
  assert.equal(mapped.winner, 'sepia');
  assert.equal(mapped.mean_scores_by_skill.sepia, 4.5);
  assert.equal(mapped.mean_scores_by_skill['tech-humanizer'], 3.333);

  assert.equal(
    runUniversalInvariants('`pgbouncer` 1.23 did not run out of memory', {
      contains: ['`pgbouncer`', '1.23'],
      contains_pattern: ['did not run out of memory'],
    }).pass,
    true,
  );
  assert.equal(
    runUniversalInvariants('`pgbouncer` 1.22', {
      contains: ['`pgbouncer`', '1.23'],
    }).pass,
    false,
  );
});

test('createSuite fixture mode runs all 60 pairs offline and reports Track A, Track B, and aggregate', async () => {
  const draftsDirUrl = new URL('../../../evals/.local/benchmark-ab-neutral-drafts/', import.meta.url);

  const draftsExistedBefore = existsSync(draftsDirUrl);
  const draftsBefore = draftsExistedBefore ? await readdir(draftsDirUrl) : null;

  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('Network call attempted in offline benchmark-ab-neutral test');
  };

  try {
    // An out-of-range NVIDIA_RPM would throw if sharedNvidiaLimiter(env) were ever invoked.
    // Checking that directly avoids racing on the shared evals/.local/nvidia-rate.json mtime.
    const suite = await createSuite({
      mode: 'fixture',
      env: { ...process.env, NVIDIA_RPM: '999' },
    });
    assert.equal(suite.providers.length, 5);
    assert.equal(suite.tests.length, 12);

    const rows = [];
    for (const provider of suite.providers) {
      assert.match(provider.id(), /^benchmark-ab-neutral:fixture:/);
      for (const testCase of suite.tests) {
        const promptStr = suite.prompts[0].function({ vars: testCase.vars });
        const resp = await provider.callApi(promptStr, { vars: testCase.vars });
        assert.equal(resp.error, undefined);
        const verdict = testCase.assert[0].value(resp.output);
        assert.equal(verdict.pass, true, `${provider.label} ${testCase.description}: ${verdict.reason}`);
        rows.push({ provider_label: provider.label, output: resp.output });
      }
    }

    const summaryText = suite.summary(rows);
    assert.match(summaryText, /benchmark-ab-neutral \(60 pairs, 0 error\(s\)\):/);
    assert.match(summaryText, /\[aggregate\]/);
    for (const track of TRACKS) {
      assert.ok(summaryText.includes(`[${track}]`), `Summary missing [${track}] section`);
    }
    for (const dim of NEUTRAL_DIMENSIONS) {
      assert.ok(summaryText.includes(`${dim}=`), `Summary missing dimension ${dim}`);
    }
  } finally {
    globalThis.fetch = originalFetch;
    assert.equal(fetchCalled, false);
    assert.equal(existsSync(draftsDirUrl), draftsExistedBefore);
    if (draftsExistedBefore) {
      assert.deepEqual(await readdir(draftsDirUrl), draftsBefore);
    }
  }
});

test('runNeutralBenchmarkPair extracts <final> tags and grades neutral verdicts cleanly', async () => {
  const specs = await loadSampleSkills({ mode: 'fixture', avoidAiPatternsMode: 'full' });
  const caseEntry = {
    case_id: 'pair-neutral',
    track: 'general-humanization',
    genre: 'dev-blog',
    sepia_route: 'tech-articles',
    ste80_mode: 'humanize',
    request: 'Rewrite this.',
    universal_invariants: { contains: ['OK'] },
  };

  const res = await runNeutralBenchmarkPair({
    caseEntry,
    caseIndex: 0,
    opponentId: 'sepia',
    opponentIndex: 0,
    skillSpecs: specs,
    draftStore: createDraftStore({ mode: 'fixture' }),
    mode: 'fixture',
    caller: {
      generate: {
        id: () => 'mock-gen',
        callApi: async (_p, ctx) => ({
          output:
            ctx.vars.skill_id === 'tech-humanizer'
              ? JSON.stringify({ text: 'OK tech', user_profile: null, project_profile: null })
              : '<reasoning>Audited draft.</reasoning>\n<final>OK sepia</final>',
        }),
      },
      judge: {
        id: () => 'mock-judge',
        callApi: async () => ({ output: JSON.stringify(makeNeutralJudgePayload({ overall_winner: 'B' })) }),
      },
    },
  });

  const payload = JSON.parse(res.output);
  assert.equal(payload.drafts.sepia, 'OK sepia');
  assert.equal(payload.winner, 'sepia');
  assert.equal(gradeNeutralPairResult(res.output).score, 0);
  assert.equal(summarize([]), 'benchmark-ab-neutral: 0 results');
});
