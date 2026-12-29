import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import {
  assignBlindSlots,
  buildBlindJudgePrompt,
  createDraftStore,
  createSuite,
  DIMENSIONS,
  gradePairResult,
  mapJudgeVerdictToSkills,
  runBenchmarkPair,
  runDeterministicChecks,
  summarize,
  validateBlindJudgeResponse,
} from './benchmark-ab-suite.mjs';
import {
  ALL_SKILL_IDS,
  AVOID_AI_WRITING_PATTERNS_SECTIONS,
  buildSkillPrompt,
  EXTERNAL_SKILL_IDS,
  extractSkillOutput,
  loadSampleSkills,
  resolveSepiaReferences,
} from './sample-skills-loader.mjs';

const casesUrl = new URL('./benchmark-ab-cases.json', import.meta.url);
const loadCases = async () => JSON.parse(await readFile(casesUrl, 'utf8'));

const tempDirs = [];

async function makeTempDir(prefix = 'benchmark-ab-test-') {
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

  // avoid-ai-writing
  await write('avoid-ai-writing/skills/avoid-ai-writing/SKILL.md', '# avoid-ai-writing');
  await write('avoid-ai-writing/detector/CATEGORIES.md', '# Categories');
  const patternsContent = [
    '# Patterns',
    ...AVOID_AI_WRITING_PATTERNS_SECTIONS.map((heading) => `${heading}\nRule body for ${heading}.`),
    '## Extra excluded section\nShould be omitted by slicer.',
  ].join('\n\n');
  await write('avoid-ai-writing/skills/avoid-ai-writing/references/patterns.md', patternsContent);

  // sepia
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

  // ste80-humanizer
  for (const rel of [
    'SKILL.md',
    'references/ste80-rules.md',
    'references/word-swaps.md',
    'references/strict-mode.md',
  ]) {
    await write(`ste80-humanizer/${rel}`, `ste80 content: ${rel}`);
  }

  // humanizer-skill & blader-humanizer
  await write('humanizer-skill/skills/humanizer/SKILL.md', '# humanizer-skill');
  await write('humanizer/SKILL.md', '# blader-humanizer');
  return baseDir;
}

function makeJudgePayload(overrides = {}) {
  return {
    draft_a_scores: {
      meaning_and_fidelity: 5,
      structure_and_weight: 4,
      ai_tell_removal: 5,
      voice_and_naturalness: 4,
      conciseness_and_clarity: 5,
    },
    draft_b_scores: {
      meaning_and_fidelity: 3,
      structure_and_weight: 3,
      ai_tell_removal: 4,
      voice_and_naturalness: 3,
      conciseness_and_clarity: 4,
    },
    dimension_winners: {
      meaning_and_fidelity: 'A',
      structure_and_weight: 'A',
      ai_tell_removal: 'A',
      voice_and_naturalness: 'A',
      conciseness_and_clarity: 'A',
    },
    overall_winner: 'A',
    evidence_quotes: {
      draft_a_issues: [],
      draft_b_issues: ['"worth noting" filler'],
      key_difference: 'Draft A keeps uncertainty explicit while Draft B softens it.',
    },
    ...overrides,
  };
}

test('sample-skills-loader exports, sepia routes, and fixture/model loading contracts', async () => {
  assert.equal(EXTERNAL_SKILL_IDS.length, 5);
  assert.deepEqual(ALL_SKILL_IDS, ['tech-humanizer', ...EXTERNAL_SKILL_IDS]);
  assert.ok(AVOID_AI_WRITING_PATTERNS_SECTIONS.length >= 10);

  const postmortemRoutes = resolveSepiaReferences('postmortems');
  assert.ok(postmortemRoutes.includes('references/domains/postmortems.md'));
  assert.deepEqual(resolveSepiaReferences('unknown-route'), resolveSepiaReferences('other'));

  // Fixture mode works offline
  const fixtureSpecs = await loadSampleSkills({ mode: 'fixture' });
  for (const id of ALL_SKILL_IDS) {
    assert.equal(fixtureSpecs[id].mode, 'fixture');
    assert.ok(fixtureSpecs[id].files['SKILL.md']);
  }

  // Model mode fails loudly when TECH_HUMANIZER_EXTERNAL_REPOS_DIR is unset or incomplete
  await assert.rejects(
    () => loadSampleSkills({ mode: 'model', env: {} }),
    /TECH_HUMANIZER_EXTERNAL_REPOS_DIR must be set/,
  );

  const missingDir = path.join(await makeTempDir(), 'does-not-exist');
  await assert.rejects(
    () => loadSampleSkills({ mode: 'model', env: { TECH_HUMANIZER_EXTERNAL_REPOS_DIR: missingDir } }),
    /does not exist/,
  );

  const incompleteDir = await makeTempDir('incomplete-repos-');
  await mkdir(path.join(incompleteDir, 'avoid-ai-writing'));
  await assert.rejects(
    () => loadSampleSkills({ mode: 'model', env: { TECH_HUMANIZER_EXTERNAL_REPOS_DIR: incompleteDir } }),
    /Missing required file/,
  );

  const completeDir = await createSyntheticExternalReposDir(await makeTempDir('complete-repos-'));
  const modelSpecs = await loadSampleSkills({ mode: 'model', env: { TECH_HUMANIZER_EXTERNAL_REPOS_DIR: completeDir } });
  assert.equal(modelSpecs['tech-humanizer'].mode, 'model');
  const slicedPatterns =
    modelSpecs['avoid-ai-writing'].files['skills/avoid-ai-writing/references/patterns.md (bounded slice)'];
  assert.ok(slicedPatterns.includes('## What to remove or fix'));
  assert.ok(!slicedPatterns.includes('## Extra excluded section'));
});

test('buildSkillPrompt and extractSkillOutput isolate tech-humanizer JSON envelope from external plain prose', async () => {
  const dir = await createSyntheticExternalReposDir(await makeTempDir('prompt-repos-'));
  const specs = await loadSampleSkills({ mode: 'model', env: { TECH_HUMANIZER_EXTERNAL_REPOS_DIR: dir } });

  const caseEntry = {
    case_id: 'sample-proc',
    genre: 'procedure',
    sepia_route: 'postmortems',
    ste80_mode: 'strict',
    request: 'Rewrite this step carefully.',
    tech_humanizer_references: ['references/asd-ste100.md'],
  };

  const techMsgs = buildSkillPrompt({ skillId: 'tech-humanizer', skillSpec: specs['tech-humanizer'], caseEntry });
  assert.ok(techMsgs[0].content.includes('FILE: references/asd-ste100.md'));
  assert.ok(techMsgs[0].content.includes('Initial profiles:'));
  assert.ok(techMsgs.at(-1).content.includes('(Evaluation adapter: reply with the JSON object only.)'));

  for (const extId of EXTERNAL_SKILL_IDS) {
    const msgs = buildSkillPrompt({ skillId: extId, skillSpec: specs[extId], caseEntry });
    assert.equal(msgs.length, 2);
    assert.equal(msgs[1].role, 'user');
    assert.equal(msgs[1].content, caseEntry.request);
    assert.ok(!msgs[0].content.includes('Initial profiles:'));
    assert.ok(!msgs[0].content.includes('user_profile'));
  }

  // Verify sepia domain routing & ste80 strict-mode selection
  const sepiaMsgs = buildSkillPrompt({ skillId: 'sepia', skillSpec: specs.sepia, caseEntry });
  assert.ok(sepiaMsgs[0].content.includes('FILE: references/domains/postmortems.md'));
  assert.ok(!sepiaMsgs[0].content.includes('FILE: references/domains/journalism.md'));

  const steMsgs = buildSkillPrompt({ skillId: 'ste80-humanizer', skillSpec: specs['ste80-humanizer'], caseEntry });
  assert.ok(steMsgs[0].content.includes('FILE: references/strict-mode.md'));

  // Output extraction
  const techExtracted = extractSkillOutput(
    'tech-humanizer',
    JSON.stringify({ text: ' Clean text. ', user_profile: null, project_profile: null }),
  );
  assert.equal(techExtracted.text, 'Clean text.');
  assert.ok(techExtracted.envelope);
  assert.throws(
    () =>
      extractSkillOutput('tech-humanizer', JSON.stringify({ text: '   ', user_profile: null, project_profile: null })),
    /empty text/,
  );

  const extExtracted = extractSkillOutput('sepia', '  Rewritten plain prose.  ');
  assert.deepEqual(extExtracted, { text: 'Rewritten plain prose.', envelope: null });
  assert.throws(() => extractSkillOutput('sepia', '   '), /empty or non-string/);
});

test('assignBlindSlots balances AB/BA 50/50 per opponent and blind judge prompts/rubrics leak zero skill labels', async () => {
  const cases = await loadCases();
  assert.equal(cases.length, 10);

  for (let opponentIndex = 0; opponentIndex < EXTERNAL_SKILL_IDS.length; opponentIndex += 1) {
    const opponentId = EXTERNAL_SKILL_IDS[opponentIndex];
    let abCount = 0;
    let baCount = 0;
    for (let caseIndex = 0; caseIndex < cases.length; caseIndex += 1) {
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
    assert.equal(abCount, 5, `${opponentId} expected 5 AB slots`);
    assert.equal(baCount, 5, `${opponentId} expected 5 BA slots`);
  }

  assert.throws(() => assignBlindSlots(-1, 0, 'sepia'), /non-negative integer/);
  assert.throws(() => assignBlindSlots(0, 0, 'tech-humanizer'), /Invalid opponentId/);

  const forbiddenTerms = ['ASD-STE100-inspired', ...ALL_SKILL_IDS];
  for (const entry of cases) {
    for (const term of forbiddenTerms) {
      assert.equal(entry.rubric.includes(term), false, `Case ${entry.case_id} blind rubric leaked "${term}"`);
    }
    const judgePrompt = buildBlindJudgePrompt({
      caseEntry: entry,
      draftA: 'Neutral draft A.',
      draftB: 'Neutral draft B.',
    });
    for (const term of forbiddenTerms) {
      assert.equal(judgePrompt.includes(term), false, `Judge prompt for ${entry.case_id} leaked "${term}"`);
    }
  }
});

test('validateBlindJudgeResponse, mapJudgeVerdictToSkills, runDeterministicChecks, and createDraftStore', async () => {
  const valid = validateBlindJudgeResponse(`\`\`\`json\n${JSON.stringify(makeJudgePayload())}\n\`\`\``);
  assert.equal(valid.overall_winner, 'A');

  assert.throws(() => validateBlindJudgeResponse('not json'), /valid JSON object/);

  const zeroScore = makeJudgePayload();
  zeroScore.draft_a_scores.meaning_and_fidelity = 0;
  assert.throws(() => validateBlindJudgeResponse(JSON.stringify(zeroScore)), /between 1 and 5/);

  const sixScore = makeJudgePayload();
  sixScore.draft_b_scores.voice_and_naturalness = 6;
  assert.throws(() => validateBlindJudgeResponse(JSON.stringify(sixScore)), /between 1 and 5/);

  const badWinner = makeJudgePayload({ overall_winner: 'C' });
  assert.throws(() => validateBlindJudgeResponse(JSON.stringify(badWinner)), /must be "A", "B", or "tie"/);

  const mappedAB = mapJudgeVerdictToSkills({
    judgeResult: valid,
    slot_a_skill: 'tech-humanizer',
    slot_b_skill: 'sepia',
  });
  assert.equal(mappedAB.winner, 'tech-humanizer');
  assert.equal(mappedAB.mean_scores_by_skill['tech-humanizer'], 4.6);
  assert.equal(mappedAB.mean_scores_by_skill.sepia, 3.4);

  const mappedBA = mapJudgeVerdictToSkills({
    judgeResult: valid,
    slot_a_skill: 'sepia',
    slot_b_skill: 'tech-humanizer',
  });
  assert.equal(mappedBA.winner, 'sepia');

  assert.equal(runDeterministicChecks('HTTPRoute v2', { contains: ['HTTPRoute'] }).pass, true);
  assert.equal(runDeterministicChecks('plain route', { contains: ['HTTPRoute'] }).pass, false);
  assert.equal(runDeterministicChecks('anything', {}).pass, true);

  // Disk-backed draft store in model mode uses temp directory and recovers from corrupt JSON
  const draftsDir = await makeTempDir('draft-store-');
  const store1 = createDraftStore({ mode: 'model', draftsDir });
  const caseEntry = { case_id: 'c1', request: 'Hello' };
  const promptMessages = [{ role: 'user', content: 'Hello' }];
  let genCount = 0;
  const first = await store1.getOrGenerate({
    caseEntry,
    skillId: 'sepia',
    promptMessages,
    generatorFn: async () => {
      genCount += 1;
      return { text: 'Generated once', envelope: null };
    },
  });
  assert.equal(first.cache_hit, 'miss');
  assert.equal(genCount, 1);

  const second = await store1.getOrGenerate({
    caseEntry,
    skillId: 'sepia',
    promptMessages,
    generatorFn: async () => {
      genCount += 1;
      return { text: 'Should not run', envelope: null };
    },
  });
  assert.equal(second.cache_hit, 'memory');
  assert.equal(genCount, 1);

  const store2 = createDraftStore({ mode: 'model', draftsDir });
  const fromDisk = await store2.getOrGenerate({
    caseEntry,
    skillId: 'sepia',
    promptMessages,
    generatorFn: async () => {
      genCount += 1;
      return { text: 'Should not run', envelope: null };
    },
  });
  assert.equal(fromDisk.cache_hit, 'disk');
  assert.equal(fromDisk.text, 'Generated once');
  assert.equal(genCount, 1);

  // Corrupt cache file triggers clean regeneration
  const files = await readdir(draftsDir);
  assert.equal(files.length, 1);
  await writeFile(path.join(draftsDir, files[0]), '{corrupt json', 'utf8');
  const store3 = createDraftStore({ mode: 'model', draftsDir });
  const regenerated = await store3.getOrGenerate({
    caseEntry,
    skillId: 'sepia',
    promptMessages,
    generatorFn: async () => {
      genCount += 1;
      return { text: 'Regenerated cleanly', envelope: null };
    },
  });
  assert.equal(regenerated.cache_hit, 'miss');
  assert.equal(regenerated.text, 'Regenerated cleanly');
  assert.equal(genCount, 2);
});

test('runBenchmarkPair, gradePairResult, and summarize handle A wins, B wins, ties, errors, and signTestP', async () => {
  const specs = await loadSampleSkills({ mode: 'fixture' });
  const caseEntry = {
    case_id: 'pair-test',
    genre: 'email',
    sepia_route: 'other',
    ste80_mode: 'humanize',
    request: 'Rewrite this email.',
    checks: { contains: ['OK'] },
    rubric: 'Keep OK.',
  };

  const makePairForJudge = async (judgePayload, caseIndex = 0) =>
    runBenchmarkPair({
      caseEntry,
      caseIndex,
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
                : 'OK sepia',
          }),
        },
        judge: {
          id: () => 'mock-judge',
          callApi: async () => ({ output: JSON.stringify(judgePayload) }),
        },
      },
    });

  // Case 0 + opponent 0 => AB (A = tech-humanizer, B = sepia)
  const aWinsRes = await makePairForJudge(makeJudgePayload({ overall_winner: 'A' }), 0);
  const bWinsRes = await makePairForJudge(makeJudgePayload({ overall_winner: 'B' }), 0);
  const tieRes = await makePairForJudge(makeJudgePayload({ overall_winner: 'tie' }), 0);

  assert.deepEqual(
    [gradePairResult(aWinsRes.output), gradePairResult(bWinsRes.output), gradePairResult(tieRes.output)].map((r) => ({
      pass: r.pass,
      score: r.score,
    })),
    [
      { pass: true, score: 1 },
      { pass: true, score: 0 },
      { pass: true, score: 0.5 },
    ],
  );

  // Invalid / error outputs fail gradePairResult
  assert.equal(gradePairResult('not json').pass, false);
  assert.equal(gradePairResult('[]').pass, false);
  assert.equal(gradePairResult(JSON.stringify({ error: 'boom' })).pass, false);
  assert.equal(gradePairResult(JSON.stringify({ opponent_skill: 'sepia' })).pass, false);
  assert.equal(
    gradePairResult(
      JSON.stringify({
        opponent_skill: 'sepia',
        slot_a_skill: 'sepia',
        slot_b_skill: 'tech-humanizer',
        winner: 'bogus',
        scores_by_skill: {},
      }),
    ).pass,
    false,
  );

  // Fatal auth error in caller fails fast without retries
  let authCalls = 0;
  const authErr = await runBenchmarkPair({
    caseEntry,
    caseIndex: 0,
    opponentId: 'sepia',
    opponentIndex: 0,
    skillSpecs: specs,
    draftStore: createDraftStore({ mode: 'fixture' }),
    caller: {
      generate: {
        id: () => 'mock-gen',
        callApi: async () => {
          authCalls += 1;
          return { error: 'HTTP 401 Unauthorized' };
        },
      },
      judge: { id: () => 'mock-judge', callApi: async () => ({ output: '{}' }) },
    },
  });
  assert.equal(authCalls, 1);
  assert.equal(authErr.fatalAuth, true);
  assert.match(authErr.error, /401/);

  // summarize computes W-L-T and signTestP cleanly
  const summaryRows = [
    ...Array.from({ length: 6 }, () => ({ output: aWinsRes.output })),
    { output: bWinsRes.output },
    { output: tieRes.output },
    { provider_label: 'sepia', error: 'timeout', success: false },
  ];
  const summaryText = summarize(summaryRows);
  assert.match(summaryText, /benchmark-ab \(9 pairs, 1 error\(s\)\):/);
  assert.match(summaryText, /vs sepia: W-L-T 6-1-1 \(p=0\.125/);
  assert.match(summaryText, /invariants tech 8\/8 opp 8\/8/);
  for (const dim of DIMENSIONS) {
    assert.ok(summaryText.includes(`${dim}=`));
  }
  assert.equal(summarize([]), 'benchmark-ab: 0 results');
});

test('createSuite fixture mode runs offline without touching nvidia-rate.json or benchmark-ab-drafts', async () => {
  const rateFileUrl = new URL('../../../evals/.local/nvidia-rate.json', import.meta.url);
  const draftsDirUrl = new URL('../../../evals/.local/benchmark-ab-drafts/', import.meta.url);

  const rateExistedBefore = existsSync(rateFileUrl);
  const rateMtimeBefore = rateExistedBefore ? (await stat(rateFileUrl)).mtimeMs : null;
  const draftsExistedBefore = existsSync(draftsDirUrl);
  const draftsBefore = draftsExistedBefore ? await readdir(draftsDirUrl) : null;

  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('Network call attempted in offline benchmark-ab test');
  };

  try {
    const suite = await createSuite({ mode: 'fixture' });
    assert.equal(suite.providers.length, EXTERNAL_SKILL_IDS.length);
    assert.equal(suite.tests.length, 10);

    const rows = [];
    for (const provider of suite.providers) {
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
    assert.match(summaryText, /benchmark-ab \(50 pairs, 0 error\(s\)\):/);
  } finally {
    globalThis.fetch = originalFetch;
    assert.equal(fetchCalled, false);
    assert.equal(existsSync(rateFileUrl), rateExistedBefore);
    if (rateExistedBefore) {
      assert.equal((await stat(rateFileUrl)).mtimeMs, rateMtimeBefore);
    }
    assert.equal(existsSync(draftsDirUrl), draftsExistedBefore);
    if (draftsExistedBefore) {
      assert.deepEqual(await readdir(draftsDirUrl), draftsBefore);
    }
  }
});

test('createDraftStore deduplicates in-flight generation, avoids cross-instance rename collisions, and clears failed promises', async () => {
  const draftsDir = await mkdtemp(path.join(os.tmpdir(), 'draft-store-concurrency-'));
  try {
    // 1. Concurrent Promise.all on the same store deduplicates generatorFn and avoids EPERM
    const sharedStore = createDraftStore({ mode: 'model', draftsDir });
    const caseEntry = { case_id: 'concurrent-case', request: 'Hello' };
    const promptMessages = [{ role: 'user', content: 'Hello concurrent' }];
    let sharedGenCount = 0;
    const sharedResults = await Promise.all(
      Array.from({ length: 6 }, () =>
        sharedStore.getOrGenerate({
          caseEntry,
          skillId: 'tech-humanizer',
          promptMessages,
          generatorFn: async () => {
            sharedGenCount += 1;
            await new Promise((resolve) => setTimeout(resolve, 15));
            return {
              text: 'Deduplicated draft',
              envelope: { text: 'Deduplicated draft', user_profile: null, project_profile: null },
            };
          },
        }),
      ),
    );
    assert.equal(sharedGenCount, 1);
    assert.equal(sharedResults.filter((r) => r.cache_hit === 'miss').length, 1);
    assert.equal(sharedResults.filter((r) => r.cache_hit === 'memory').length, 5);
    for (const item of sharedResults) {
      assert.equal(item.text, 'Deduplicated draft');
    }

    // 2. Two separate createDraftStore instances racing to write the same cache key to draftsDir avoid EPERM
    const storeA = createDraftStore({ mode: 'model', draftsDir });
    const storeB = createDraftStore({ mode: 'model', draftsDir });
    const raceCase = { case_id: 'race-case', request: 'Race' };
    const raceMessages = [{ role: 'user', content: 'Race prompt' }];
    const [resA, resB] = await Promise.all([
      storeA.getOrGenerate({
        caseEntry: raceCase,
        skillId: 'sepia',
        promptMessages: raceMessages,
        generatorFn: async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          return { text: 'From store A', envelope: null };
        },
      }),
      storeB.getOrGenerate({
        caseEntry: raceCase,
        skillId: 'sepia',
        promptMessages: raceMessages,
        generatorFn: async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          return { text: 'From store B', envelope: null };
        },
      }),
    ]);
    assert.ok(['From store A', 'From store B'].includes(resA.text));
    assert.ok(['From store A', 'From store B'].includes(resB.text));

    // 3. A failed generatorFn clears the inFlight entry so a subsequent retry succeeds
    const retryStore = createDraftStore({ mode: 'model', draftsDir });
    const failCase = { case_id: 'retry-case', request: 'Retry' };
    const failMessages = [{ role: 'user', content: 'Retry prompt' }];
    let attempt = 0;
    const failedCalls = await Promise.allSettled([
      retryStore.getOrGenerate({
        caseEntry: failCase,
        skillId: 'avoid-ai-writing',
        promptMessages: failMessages,
        generatorFn: async () => {
          attempt += 1;
          await new Promise((resolve) => setTimeout(resolve, 10));
          throw new Error('transient generator failure');
        },
      }),
      retryStore.getOrGenerate({
        caseEntry: failCase,
        skillId: 'avoid-ai-writing',
        promptMessages: failMessages,
        generatorFn: async () => {
          attempt += 1;
          return { text: 'Should not run while first is in flight', envelope: null };
        },
      }),
    ]);
    assert.equal(attempt, 1);
    assert.equal(failedCalls[0].status, 'rejected');
    assert.equal(failedCalls[1].status, 'rejected');

    const recovered = await retryStore.getOrGenerate({
      caseEntry: failCase,
      skillId: 'avoid-ai-writing',
      promptMessages: failMessages,
      generatorFn: async () => {
        attempt += 1;
        return { text: 'Recovered draft', envelope: null };
      },
    });
    assert.equal(attempt, 2);
    assert.equal(recovered.cache_hit, 'miss');
    assert.equal(recovered.text, 'Recovered draft');
  } finally {
    await rm(draftsDir, { recursive: true, force: true });
  }
});
