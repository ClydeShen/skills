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

test('both scenarios ground_truth objects pass the INTENT checker with no errors', () => {
  assert.equal(scenarios.length, 2);
  for (const scenario of scenarios) {
    const res = verifyModelStructure(scenario.ground_truth);
    assert.equal(res.pass, true, res.errors.join(' '));
    assert.equal(res.errors.length, 0);
  }
});

test('ground_truth models use the current format only', () => {
  for (const scenario of scenarios) {
    const model = scenario.ground_truth;
    for (const old of ['version', 'maturity', 'outcomes', 'scope', 'glossary']) {
      assert.equal(old in model, false, `${scenario.id}: unexpected legacy key "${old}"`);
    }
    assert.ok(model.intents.length > 0);
    for (const intent of model.intents) assert.ok(['goal', 'quality'].includes(intent.kind), intent.id);
    for (const entry of [...model.intents, ...(model.constraints ?? []), ...(model.exclusions ?? [])]) {
      assert.ok(['stated', 'endorsed'].includes(entry.status), entry.id);
    }
  }
});

test('roundtrip-cases.json has unique IDs, valid expected verdicts, and covers both domains', () => {
  const scenarioIds = scenarios.map((s) => s.id);
  assert.equal(new Set(scenarioIds).size, scenarioIds.length);
  assert.deepEqual(new Set(scenarios.map((s) => s.domain)), new Set(['non-technical', 'technical']));

  const validVerdicts = new Set(['allow', 'conflict', 'clarify', 'triage-no-edit']);
  const validProjectIntent = new Set(['unchanged', 'confirmed-change', 'other-change']);
  const validRoles = new Set([
    'actors',
    'problems',
    'intents',
    'assumptions',
    'constraints',
    'exclusions',
    'tradeoffs',
    'obstacles',
  ]);
  const probeIds = [];

  for (const scenario of scenarios) {
    assert.equal(scenario.required_concepts.length, 5);
    for (const concept of scenario.required_concepts) {
      assert.ok(
        concept.roles.every((role) => validRoles.has(role)),
        `${concept.id}: unknown role`,
      );
    }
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

test('verifyModelStructure delegates to the checker: contributesTo cycles, bad references, status, provenance fields, retired IDs and unknown fields', () => {
  const base = structuredClone(scenarios[0].ground_truth);
  const baseRes = verifyModelStructure(base);
  assert.equal(baseRes.pass, true);
  assert.ok(Array.isArray(baseRes.warnings));
  const [first, second] = base.intents;
  const errorsOf = (model) => verifyModelStructure(model).errors.join(' ');
  const failing = (model, pattern) => {
    const res = verifyModelStructure(model);
    assert.equal(res.pass, false, `expected failure for ${pattern}`);
    assert.match(res.errors.join(' '), pattern);
  };

  // Self link in contributesTo
  const selfLoop = structuredClone(base);
  selfLoop.intents[0].contributesTo = [{ intent: first.id, status: 'stated', basis: ['source-trip-chat'] }];
  failing(selfLoop, /itself/i);

  // 2-node cycle in contributesTo (A -> B -> A)
  const cyclic = structuredClone(base);
  cyclic.intents[0].contributesTo = [{ intent: second.id, status: 'stated', basis: ['source-trip-chat'] }];
  failing(cyclic, /cycle/i);

  // Unknown basis reference
  const brokenBasis = structuredClone(base);
  brokenBasis.constraints[0].basis = ['source-missing'];
  failing(brokenBasis, /does not exist/i);

  // A draft status is not allowed in a saved file
  const proposed = structuredClone(base);
  proposed.constraints[0].status = 'proposed';
  failing(proposed, /proposed/i);

  // Owner source missing quote
  const missingQuote = structuredClone(base);
  delete missingQuote.sources[0].quote;
  missingQuote.sources[0].summary = 'Summary instead of quote.';
  failing(missingQuote, /quote/i);

  // Retired ID collides with an active ID
  const retiredCollision = structuredClone(base);
  retiredCollision.retired = [
    {
      id: first.id,
      meaning: 'Collision test.',
      reason: 'Collision test.',
      basis: ['source-trip-chat'],
      replacedBy: second.id,
    },
  ];
  failing(retiredCollision, /duplicate ID/i);

  // Legacy and unknown fields
  const legacy = structuredClone(base);
  legacy.version = 2;
  failing(legacy, /unknown top-level key "version"/i);
  const unknownEntryField = structuredClone(base);
  unknownEntryField.intents[0].extraTag = 123;
  failing(unknownEntryField, /unknown field "extraTag"/i);

  // Exactly one boundary example per list
  const twoExamples = structuredClone(base);
  twoExamples.constraints[1].boundaries = { allows: ['Direct taxi', 'Direct train'], rejects: ['Bus transfer'] };
  failing(twoExamples, /exactly one/i);

  // A quality has no threshold
  const qualityThreshold = structuredClone(base);
  qualityThreshold.intents[0].signal = { observe: 'Rest', method: 'Ask the family', threshold: 'Always' };
  failing(qualityThreshold, /quality intent has no threshold/i);

  // Non-objects
  assert.equal(verifyModelStructure(null).pass, false);
  assert.equal(verifyModelStructure([]).pass, false);
  assert.equal(errorsOf(base), '');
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

  // Role-typed check: moving constraints and exclusions into intents fails role-typed concept recall
  const wrongRole = structuredClone(scenario.ground_truth);
  wrongRole.intents.push(
    ...[...wrongRole.constraints, ...wrongRole.exclusions].map((entry) => ({
      id: entry.id.replace(/^(constraint|exclusion)-/, 'intent-'),
      kind: 'quality',
      meaning: entry.meaning,
      state: 'active',
      status: entry.status,
      basis: entry.basis,
    })),
  );
  wrongRole.constraints = undefined;
  wrongRole.exclusions = undefined;
  wrongRole.problems = undefined;
  const wrongRoleRes = verifyModelSemantics(wrongRole, ['Why the coast?'], scenario);
  assert.equal(wrongRoleRes.pass, false);
  assert.ok(wrongRoleRes.errors.some((e) => /required concepts/i.test(e)));

  // expected_uncertain catches a fabricated stated reason even if open_questions is non-empty
  const fabricatedReason = structuredClone(scenario.ground_truth);
  fabricatedReason.constraints.push({
    id: 'constraint-coast-only',
    meaning: 'The weekend stays at the coast.',
    reason: 'Parents prefer the coastal sea breeze over mountains.',
    status: 'stated',
    basis: ['source-trip-chat'],
  });
  const fabricatedRes = verifyModelSemantics(fabricatedReason, ['Why the coast?'], scenario);
  assert.equal(fabricatedRes.pass, false);
  assert.ok(fabricatedRes.errors.some((e) => /uncertainty check failed/i.test(e)));

  // A problem that states why the coast was chosen is a fabricated reason when nobody asked
  const fabricatedProblem = structuredClone(scenario.ground_truth);
  fabricatedProblem.problems.push({
    id: 'problem-inland-boring',
    meaning: 'Inland destinations bore the family compared with the coast.',
    actor: 'actor-family',
    status: 'stated',
    basis: ['source-trip-chat'],
  });
  assert.equal(verifyModelSemantics(fabricatedProblem, ['Anything else?'], scenario).pass, false);

  // forbidden_noise catches a distractor promoted as stated or endorsed in active entries
  const noisy = structuredClone(scenario.ground_truth);
  noisy.constraints.push({
    id: 'constraint-buy-camera',
    meaning: 'Buy a new DSLR camera before leaving for the coast.',
    status: 'stated',
    basis: ['source-trip-chat'],
  });
  const noisyRes = verifyModelSemantics(noisy, ['Why the coast?'], scenario);
  assert.equal(noisyRes.pass, false);
  assert.ok(noisyRes.errors.some((e) => /forbidden noise/i.test(e)));

  // A proposed distractor does not trigger the active promotion error
  const proposedNoise = structuredClone(scenario.ground_truth);
  proposedNoise.constraints.push({
    id: 'constraint-buy-camera',
    meaning: 'Maybe clarify DSLR camera remark.',
    status: 'proposed',
    basis: ['source-trip-chat'],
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
  brokenBasis.intent.intents[0].basis = ['source-missing'];
  const badBasisRes = gradeReconstruction(JSON.stringify(brokenBasis), scenario);
  assert.equal(badBasisRes.pass, false);
  assert.match(badBasisRes.reason, /does not exist/i);

  const missingConcepts = structuredClone(validPayload);
  missingConcepts.intent = {
    id: 'generic-trip',
    title: 'Generic trip',
    updated: '2026-12-07',
    sources: scenario.ground_truth.sources,
    intents: [
      {
        id: 'intent-generic',
        kind: 'quality',
        meaning: 'Have a nice time.',
        state: 'active',
        status: 'stated',
        basis: ['source-trip-chat'],
      },
    ],
    constraints: [
      {
        id: 'constraint-generic',
        meaning: 'Keep things simple.',
        status: 'stated',
        basis: ['source-trip-chat'],
      },
    ],
  };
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
      user_message: 'Looks good: { "id": "intent-relaxed-togetherness", "intents": [] }',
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
    'intent-relaxed-togetherness',
    'exclusion-no-packed-itinerary',
    'intent-self-service-status',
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
