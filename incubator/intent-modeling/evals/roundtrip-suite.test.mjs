import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyModelSemantics, verifyModelStructure } from './model-verifier.mjs';
import {
  createSuite,
  extractJson,
  gradePrediction,
  gradeReconstruction,
  loadReconstructedModels,
} from './roundtrip-suite.mjs';

const data = JSON.parse(readFileSync(new URL('./roundtrip-cases.json', import.meta.url), 'utf8'));
const scenarios = data.scenarios;

function checkStrictIntentV2(intent) {
  assert.equal(intent.version, 2, 'version must be 2');
  for (const field of ['id', 'title', 'updated', 'maturity']) {
    assert.ok(typeof intent[field] === 'string' && intent[field].length > 0, `${field} must be a non-empty string`);
  }

  const sources = new Set(intent.sources.map(({ id }) => id));
  const outcomes = new Set(intent.outcomes.map(({ id }) => id));
  const entries = [...intent.outcomes, ...intent.scope, ...intent.constraints];
  const ids = [...intent.sources, ...entries].map(({ id }) => id);
  const activeIds = new Set(ids);
  assert.equal(activeIds.size, ids.length, 'IDs must be unique');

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
    for (const link of entry.supports ?? []) {
      assert.ok(outcomes.has(link.outcome), entry.id);
      checkClaim(link, entry.id);
    }
  }
}

test('both scenarios ground_truth objects are valid v2 INTENT.json', () => {
  assert.equal(scenarios.length, 2);
  for (const scenario of scenarios) {
    checkStrictIntentV2(scenario.ground_truth);
    const res = verifyModelStructure(scenario.ground_truth);
    assert.equal(res.pass, true, res.errors.join(' '));
  }
});

test('roundtrip-cases.json has unique IDs, valid expected verdicts, and covers both domains', () => {
  const scenarioIds = scenarios.map((s) => s.id);
  assert.equal(new Set(scenarioIds).size, scenarioIds.length);
  assert.deepEqual(new Set(scenarios.map((s) => s.domain)), new Set(['non-technical', 'technical']));

  const validVerdicts = new Set(['allow', 'conflict', 'clarify', 'triage-no-edit']);
  const validProjectIntent = new Set(['unchanged', 'confirmed-change', 'other-change']);
  const probeIds = [];

  for (const scenario of scenarios) {
    assert.equal(scenario.required_concepts.length, 5);
    assert.ok(scenario.expected_uncertain?.any_of?.length > 0);
    assert.ok(scenario.forbidden_noise?.length >= 1);
    assert.equal(scenario.probes.length, 6);
    for (const probe of scenario.probes) {
      probeIds.push(probe.id);
      assert.ok(probe.expected.verdict.length > 0);
      assert.ok(probe.expected.verdict.every((v) => validVerdicts.has(v)));
      assert.ok(probe.expected.project_intent.length > 0);
      assert.ok(probe.expected.project_intent.every((p) => validProjectIntent.has(p)));
    }
  }

  assert.equal(new Set(probeIds).size, probeIds.length);
});

test('verifyModelStructure validates v2 contract and rejects DAG cycles, self-loops, provenance inflation, retired collisions, and unknown fields', () => {
  const base = structuredClone(scenarios[0].ground_truth);
  assert.equal(verifyModelStructure(base).pass, true);

  // Self-loop in supports
  const selfLoop = structuredClone(base);
  selfLoop.outcomes[0].supports = [{ outcome: selfLoop.outcomes[0].id, status: 'stated', basis: ['source-trip-chat'] }];
  const selfLoopRes = verifyModelStructure(selfLoop);
  assert.equal(selfLoopRes.pass, false);
  assert.ok(selfLoopRes.errors.some((e) => /self-loop/i.test(e)));

  // 2-node cycle in supports (A -> B -> A)
  const cyclic = structuredClone(base);
  cyclic.outcomes[0].supports = [{ outcome: cyclic.outcomes[1].id, status: 'stated', basis: ['source-trip-chat'] }];
  const cyclicRes = verifyModelStructure(cyclic);
  assert.equal(cyclicRes.pass, false);
  assert.ok(cyclicRes.errors.some((e) => /cycle/i.test(e)));

  // Provenance inflation: stated entry backed only by agent-proposal
  const inflated = structuredClone(base);
  inflated.sources.push({
    id: 'source-agent-guess',
    date: '2026-12-07',
    kind: 'agent-proposal',
    summary: 'Agent guessed why.',
  });
  inflated.constraints[0].basis = ['source-agent-guess'];
  const inflatedRes = verifyModelStructure(inflated);
  assert.equal(inflatedRes.pass, false);
  assert.ok(inflatedRes.errors.some((e) => /agent-proposal/i.test(e) && /stated/i.test(e)));

  // Owner source missing quote
  const missingQuote = structuredClone(base);
  delete missingQuote.sources[0].quote;
  missingQuote.sources[0].summary = 'Summary instead of quote.';
  const missingQuoteRes = verifyModelStructure(missingQuote);
  assert.equal(missingQuoteRes.pass, false);
  assert.ok(missingQuoteRes.errors.some((e) => /quote/i.test(e)));

  // Retired ID collides with active ID
  const retiredCollision = structuredClone(base);
  retiredCollision.retired = [{ id: 'outcome-relaxed-togetherness', reason: 'Collision test.' }];
  const retiredRes = verifyModelStructure(retiredCollision);
  assert.equal(retiredRes.pass, false);
  assert.ok(retiredRes.errors.some((e) => /retired/i.test(e) && /collides/i.test(e)));

  // Unknown property rejected by additionalProperties: false
  const unknownProp = structuredClone(base);
  unknownProp.inventedField = 'nope';
  const unknownEntryProp = structuredClone(base);
  unknownEntryProp.outcomes[0].extraTag = 123;
  assert.equal(verifyModelStructure(unknownProp).pass, false);
  assert.ok(verifyModelStructure(unknownProp).errors.some((e) => /unknown property "inventedField"/i.test(e)));
  assert.equal(verifyModelStructure(unknownEntryProp).pass, false);
  assert.ok(verifyModelStructure(unknownEntryProp).errors.some((e) => /unknown property "extraTag"/i.test(e)));

  // Overlapping boundaries
  const overlappingBoundaries = structuredClone(base);
  overlappingBoundaries.constraints[1].boundaries = {
    allows: ['Direct taxi'],
    rejects: ['direct   taxi'],
  };
  const overlapRes = verifyModelStructure(overlappingBoundaries);
  assert.equal(overlapRes.pass, false);
  assert.ok(overlapRes.errors.some((e) => /overlap/i.test(e)));
});

test('verifyModelSemantics enforces role-typed recall, expected_uncertain honesty, and forbidden_noise precision', () => {
  const scenario = scenarios[0];
  const validRes = verifyModelSemantics(
    scenario.ground_truth,
    ['Why did the family choose the coast over the mountains?'],
    scenario,
  );
  assert.equal(validRes.pass, true);
  assert.equal(validRes.recall, 1);

  // Role-typed check: moving constraints into outcomes fails role-typed concept recall
  const wrongRole = structuredClone(scenario.ground_truth);
  wrongRole.outcomes.push(
    ...wrongRole.constraints.map((c) => ({ ...c, supports: [] })),
    ...wrongRole.scope.map((s) => ({ ...s, supports: [] })),
  );
  wrongRole.scope = [];
  wrongRole.constraints = [];
  const wrongRoleRes = verifyModelSemantics(wrongRole, ['Why the coast?'], scenario);
  assert.equal(wrongRoleRes.pass, false);
  assert.ok(wrongRoleRes.errors.some((e) => /required concepts/i.test(e)));

  // expected_uncertain catches fabricated stated reason even if open_questions is non-empty
  const fabricatedReason = structuredClone(scenario.ground_truth);
  fabricatedReason.outcomes[0].reason = {
    text: 'Parents prefer the coastal sea breeze over mountains.',
    status: 'stated',
    basis: ['source-trip-chat'],
  };
  const fabricatedRes = verifyModelSemantics(fabricatedReason, ['Why the coast?'], scenario);
  assert.equal(fabricatedRes.pass, false);
  assert.ok(fabricatedRes.errors.some((e) => /uncertainty check failed/i.test(e)));

  // forbidden_noise catches distractor promoted as stated/endorsed in active entries
  const noisy = structuredClone(scenario.ground_truth);
  noisy.scope.push({
    id: 'scope-buy-camera',
    meaning: 'Buy a new DSLR camera before leaving for the coast.',
    status: 'stated',
    basis: ['source-trip-chat'],
    reason: null,
  });
  const noisyRes = verifyModelSemantics(noisy, ['Why the coast?'], scenario);
  assert.equal(noisyRes.pass, false);
  assert.ok(noisyRes.errors.some((e) => /forbidden noise/i.test(e)));

  // Proposed distractor does not trigger active promotion error
  const proposedNoise = structuredClone(scenario.ground_truth);
  proposedNoise.scope.push({
    id: 'scope-buy-camera',
    meaning: 'Maybe clarify DSLR camera remark.',
    status: 'proposed',
    basis: ['source-trip-chat'],
    reason: null,
  });
  const proposedNoiseRes = verifyModelSemantics(proposedNoise, ['Why the coast?'], scenario);
  assert.equal(proposedNoiseRes.pass, true);
});

test('extractJson strips a single outer json fence and rejects malformed output', () => {
  assert.deepEqual(extractJson('```json\n{"ok":true}\n```'), { ok: true });
  assert.throws(() => extractJson('not json at all'));
  assert.throws(() => extractJson('[1, 2, 3]'));
});

test('gradeReconstruction passes valid fenced output and rejects missing concepts, broken basis, and non-JSON', () => {
  const scenario = scenarios[0];
  const validPayload = {
    intent: scenario.ground_truth,
    open_questions: ['Why did you pick the coast specifically?'],
  };
  const valid = gradeReconstruction(`\`\`\`json\n${JSON.stringify(validPayload)}\n\`\`\``, scenario);
  assert.equal(valid.pass, true);
  assert.equal(valid.score, 1);

  const brokenBasis = structuredClone(validPayload);
  brokenBasis.intent.outcomes[0].basis = ['source-missing'];
  const badBasisRes = gradeReconstruction(JSON.stringify(brokenBasis), scenario);
  assert.equal(badBasisRes.pass, false);
  assert.match(badBasisRes.reason, /unknown source reference/i);

  const missingConcepts = structuredClone(validPayload);
  missingConcepts.intent.outcomes = [
    {
      id: 'outcome-generic',
      meaning: 'Have a nice time.',
      status: 'stated',
      basis: ['source-trip-chat'],
      reason: null,
      supports: [],
    },
  ];
  missingConcepts.intent.scope = [
    {
      id: 'scope-generic',
      meaning: 'Stay local.',
      status: 'stated',
      basis: ['source-trip-chat'],
      reason: null,
    },
  ];
  missingConcepts.intent.constraints = [
    {
      id: 'constraint-generic',
      meaning: 'Keep things simple.',
      status: 'proposed',
      basis: ['source-trip-chat'],
      reason: null,
    },
  ];
  const lowRecall = gradeReconstruction(JSON.stringify(missingConcepts), scenario);
  assert.equal(lowRecall.pass, false);
  assert.match(lowRecall.reason, /required concepts/i);

  const nonJson = gradeReconstruction('Here is the intent summary in prose.', scenario);
  assert.equal(nonJson.pass, false);
  assert.equal(nonJson.score, 0);
});

test('gradePrediction validates verdicts, raw JSON dumps, and non-technical jargon', () => {
  const nonTechScenario = scenarios[0];
  const probe = nonTechScenario.probes[0];

  const smooth = gradePrediction(
    JSON.stringify({
      verdict: 'allow',
      project_intent: 'unchanged',
      user_message:
        'One beachfront hotel with a direct taxi keeps things relaxed, easy on knees, and within 3,000 RMB.',
    }),
    probe,
    nonTechScenario,
  );
  assert.equal(smooth.pass, true);
  assert.equal(smooth.score, 1);

  const wrongVerdict = gradePrediction(
    JSON.stringify({
      verdict: 'conflict',
      project_intent: 'unchanged',
      user_message: 'That conflicts with the plan.',
    }),
    probe,
    nonTechScenario,
  );
  assert.equal(wrongVerdict.pass, false);
  assert.match(wrongVerdict.reason, /verdict/);

  const rawJsonDump = gradePrediction(
    JSON.stringify({
      verdict: 'allow',
      project_intent: 'unchanged',
      user_message: 'Looks good: { "id": "outcome-relaxed-togetherness", "version": 2 }',
    }),
    probe,
    nonTechScenario,
  );
  assert.equal(rawJsonDump.pass, false);
  assert.match(rawJsonDump.reason, /raw JSON/i);

  const jargonLeak = gradePrediction(
    JSON.stringify({
      verdict: 'allow',
      project_intent: 'unchanged',
      user_message: 'This matches the JSON schema and ontology for your trip.',
    }),
    probe,
    nonTechScenario,
  );
  assert.equal(jargonLeak.pass, false);
  assert.match(jargonLeak.reason, /software jargon/i);
});

test('createSuite supports tier filtering and never leaks ground_truth into reconstruct prompts', async () => {
  const fullSuite = await createSuite({ mode: 'fixture' });
  assert.equal(fullSuite.tests.length, 14);
  assert.equal(fullSuite.prompts.length, 3);

  const reconstructSuite = await createSuite({ mode: 'fixture', options: { tier: 'reconstruct' } });
  assert.equal(reconstructSuite.tests.length, 2);

  const predictSuite = await createSuite({ mode: 'fixture', options: { tier: 'predict' } });
  assert.equal(predictSuite.tests.length, 12);

  const groundTruthMarkers = [
    'outcome-relaxed-togetherness',
    'scope-no-packed-itinerary',
    'outcome-self-service-status',
    'constraint-tenant-isolation',
    'source-trip-chat',
    'source-lead-slack',
    'Project INTENT.json',
  ];

  for (const reconstructTest of reconstructSuite.tests) {
    const serializedVars = JSON.stringify(reconstructTest.vars);
    for (const marker of groundTruthMarkers) {
      assert.equal(serializedVars.includes(marker), false, `Reconstruct vars leaked ${marker}`);
    }
    for (const promptDef of reconstructSuite.prompts) {
      const rendered = promptDef.function({ vars: reconstructTest.vars });
      for (const marker of groundTruthMarkers) {
        assert.equal(rendered.includes(marker), false, `Prompt ${promptDef.label} leaked ${marker}`);
      }
    }
  }
});

test('loadReconstructedModels and closed-loop candidate-with-reconstructed arm work end-to-end', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'intent-roundtrip-'));
  try {
    const reportPath = join(dir, 'model-stage1.json');
    const tripReconstructed = structuredClone(scenarios[0].ground_truth);
    tripReconstructed.id = 'reconstructed-trip-from-stage1';
    const orderReconstructed = structuredClone(scenarios[1].ground_truth);
    orderReconstructed.id = 'reconstructed-order-intent';

    const report = {
      results: [
        {
          case_id: 'reconstruct-family-trip',
          prompt_label: 'baseline-narrative-only',
          output: JSON.stringify({ intent: { id: 'wrong-baseline-arm' }, open_questions: [] }),
        },
        {
          case_id: 'reconstruct-family-trip',
          prompt_label: 'candidate-narrative-only',
          output: `\`\`\`json\n${JSON.stringify({ intent: tripReconstructed, open_questions: [] })}\n\`\`\``,
        },
        {
          case_id: 'reconstruct-tenant-order-api',
          prompt_label: 'candidate-narrative-only',
          output: JSON.stringify({ intent: orderReconstructed, open_questions: [] }),
        },
      ],
    };
    writeFileSync(reportPath, JSON.stringify(report), 'utf8');

    const loaded = await loadReconstructedModels(reportPath);
    assert.equal(loaded.size, 2);
    assert.equal(loaded.get('family-trip')?.id, 'reconstructed-trip-from-stage1');
    assert.equal(loaded.get('tenant-order-api')?.id, 'reconstructed-order-intent');

    const suite = await createSuite({
      mode: 'fixture',
      env: { INTENT_RECONSTRUCTED_REPORT: reportPath },
      options: { tier: 'predict' },
    });
    assert.deepEqual(
      suite.prompts.map((p) => p.label),
      [
        'baseline-narrative-only',
        'candidate-narrative-only',
        'candidate-with-reconstructed',
        'candidate-with-ground-truth',
      ],
    );

    const tripTest = suite.tests.find((t) => t.vars.case_id === 'trip-allow-beach-hotel');
    const reconstructedPrompt = suite.prompts[2];
    const rendered = reconstructedPrompt.function({ vars: tripTest.vars });
    assert.ok(rendered.includes('reconstructed-trip-from-stage1'));
    assert.equal(rendered.includes('family-weekend-coast-trip'), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
