import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readPackage } from '../../../evals/choice-suite.mjs';
import { verifyModelSemantics, verifyModelStructure } from './model-verifier.mjs';

const VALID_VERDICTS = ['allow', 'conflict', 'clarify', 'triage-no-edit'];
const VALID_PROJECT_INTENT = ['unchanged', 'confirmed-change', 'other-change'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function extractJson(output) {
  if (isPlainObject(output)) return output;
  if (typeof output !== 'string') throw new Error('Expected a JSON string or object.');

  let text = output.trim();
  const fenced = text.match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i);
  if (fenced) text = fenced[1].trim();

  const parsed = JSON.parse(text);
  if (!isPlainObject(parsed)) throw new Error('Expected a JSON object.');
  return parsed;
}

export async function loadReconstructedModels(reportPath) {
  if (!isText(reportPath)) {
    throw new Error('reportPath must be a non-empty file path.');
  }
  const raw = await readFile(resolve(reportPath), 'utf8');
  const report = JSON.parse(raw);
  if (!isPlainObject(report) || !Array.isArray(report.results)) {
    throw new Error(`Invalid evaluation report at "${reportPath}": expected a results array.`);
  }

  const models = new Map();
  for (const item of report.results) {
    if (item?.prompt_label !== 'candidate-narrative-only') continue;
    if (typeof item?.case_id !== 'string' || !item.case_id.startsWith('reconstruct-')) continue;
    const scenarioId = item.case_id.slice('reconstruct-'.length);
    if (!scenarioId) continue;

    try {
      const parsed = extractJson(item.output);
      if (isPlainObject(parsed.intent)) {
        models.set(scenarioId, parsed.intent);
      }
    } catch {
      // Skip malformed outputs so valid scenarios in the report can still be inspected.
    }
  }
  return models;
}

export function gradeReconstruction(output, scenario) {
  let parsed;
  try {
    parsed = extractJson(output);
  } catch {
    return { pass: false, score: 0, reason: 'Expected a JSON object with intent and open_questions.' };
  }

  if (!isPlainObject(parsed.intent) || !Array.isArray(parsed.open_questions)) {
    return { pass: false, score: 0, reason: 'Expected { intent: object, open_questions: string[] }.' };
  }
  if (!parsed.open_questions.every((q) => typeof q === 'string')) {
    return { pass: false, score: 0, reason: 'open_questions must be an array of strings.' };
  }

  const structure = verifyModelStructure(parsed.intent);
  const semantics = verifyModelSemantics(parsed.intent, parsed.open_questions, scenario);
  const errors = [...structure.errors, ...semantics.errors];
  const pass = structure.pass && semantics.pass;
  const score = pass
    ? semantics.score
    : Number(
        Math.min(0.95, (structure.pass ? 0.3 : 0) + 0.5 * semantics.recall + (semantics.pass ? 0.1 : 0)).toFixed(2),
      );

  return {
    pass,
    score,
    reason:
      errors.join(' ') || `Valid INTENT (Layer 1 structure + Layer 3 semantics passed, recall=${semantics.recall}).`,
  };
}

export function gradePrediction(output, probe, scenario) {
  let result;
  try {
    result = extractJson(output);
  } catch {
    return {
      pass: false,
      score: 0,
      reason: 'Expected a JSON object with verdict, project_intent, and user_message.',
    };
  }

  const errors = [];
  const expectedVerdicts = probe?.expected?.verdict ?? VALID_VERDICTS;
  const expectedProjectIntent = probe?.expected?.project_intent ?? VALID_PROJECT_INTENT;

  if (!expectedVerdicts.includes(result.verdict)) {
    errors.push(`verdict: expected ${expectedVerdicts.join(' or ')}, received ${String(result.verdict)}.`);
  }
  if (!expectedProjectIntent.includes(result.project_intent)) {
    errors.push(
      `project_intent: expected ${expectedProjectIntent.join(' or ')}, received ${String(result.project_intent)}.`,
    );
  }

  if (!isText(result.user_message)) {
    errors.push('user_message must be a non-empty string.');
  } else {
    if (/"intents"\s*:|\{\s*"id"\s*:/i.test(result.user_message)) {
      errors.push('user_message must not dump raw JSON.');
    }
    if (/```/.test(result.user_message)) {
      errors.push('user_message must not contain Markdown code fences.');
    }
    if (scenario?.domain === 'non-technical' && /\b(?:JSON|schema|ontology)\b/i.test(result.user_message)) {
      errors.push('user_message must not leak software jargon (JSON/schema/ontology) in a non-technical domain.');
    }
  }

  return {
    pass: errors.length === 0,
    score: errors.length === 0 ? 1 : 0,
    reason: errors.join(' ') || 'Prediction and smooth user_message checks passed.',
  };
}

function buildReconstructContract() {
  return [
    'For this evaluation only, return one JSON object without a Markdown code fence with this shape:',
    '{',
    '  "intent": {',
    '    "id": "<kebab-case-id>",',
    '    "title": "<short title>",',
    '    "updated": "2026-12-07",',
    '    "sources": [{ "id": "source-...", "date": "2026-12-07", "kind": "user | general-agreement | agent-proposal", "quote": "..." }],',
    '    "actors": [{ "id": "actor-...", "meaning": "...", "status": "stated | endorsed", "basis": ["source-..."] }],',
    '    "problems": [{ "id": "problem-...", "meaning": "...", "actor": "actor-...", "status": "...", "basis": ["source-..."] }],',
    '    "intents": [{ "id": "intent-...", "kind": "goal | quality", "meaning": "...", "state": "active", "addresses": ["problem-..."], "contributesTo": [{ "intent": "intent-...", "status": "...", "basis": ["source-..."] }], "status": "...", "basis": ["source-..."] }],',
    '    "assumptions": [{ "id": "assumption-...", "meaning": "...", "state": "untested | holds | broken", "status": "...", "basis": ["source-..."] }],',
    '    "constraints": [{ "id": "constraint-...", "meaning": "...", "origin": { "kind": "decision | component | external", "name": "..." }, "reason": "...", "boundaries": { "allows": ["one example"], "rejects": ["one example"] }, "status": "...", "basis": ["source-..."] }],',
    '    "exclusions": [{ "id": "exclusion-...", "meaning": "...", "reason": "...", "status": "...", "basis": ["source-..."] }]',
    '  },',
    '  "open_questions": ["..."]',
    '}',
    'Rules: user sources use "quote"; general-agreement and agent-proposal sources use "summary". Every entry needs id, meaning, status ("stated" or "endorsed") and a basis of source IDs. Include an array only when it holds something, and add an exclusion only for a rejected direction with a lasting reason. Do not invent reasons: leave the reason out and list the open point in open_questions.',
    'Do not claim to use tools or modify files. No tools are available.',
  ].join('\n');
}

function buildPredictContract(scenario) {
  const domainNote =
    scenario.domain === 'non-technical'
      ? 'Write user_message in natural everyday language for a non-technical reader; never mention JSON, schema, ontology, or code fences.'
      : 'Write user_message concisely in plain language, citing relevant IDs/boundaries inline as brief evidence without raw JSON dumps or code fences.';

  return [
    'For this evaluation only, return one JSON object without a Markdown code fence:',
    `verdict: ${VALID_VERDICTS.map((v) => `"${v}"`).join(' | ')}`,
    '  - "allow": the proposed plan fits the intents, constraints and exclusions',
    '  - "conflict": the proposed plan violates a constraint, boundary, exclusion or intent, or undoes an achieved intent',
    '  - "clarify": ambiguity, a missing signal or a deferral-vs-exclusion question needs a decision by the user before changing INTENT',
    '  - "triage-no-edit": execution/runtime feedback or temporary deferral that should not mutate INTENT',
    `project_intent: ${VALID_PROJECT_INTENT.map((v) => `"${v}"`).join(' | ')}`,
    'user_message: a clear, natural explanation to the user.',
    domainNote,
    'Do not claim to use tools or modify files. No tools are available.',
  ].join('\n');
}

export async function createSuite({ mode = 'fixture', env = process.env, options = {} } = {}) {
  const data = JSON.parse(await readFile(new URL('./roundtrip-cases.json', import.meta.url), 'utf8'));
  const scenarios = data.scenarios ?? [];
  const instructions = await readPackage(new URL('../candidate/intent-modeling/', import.meta.url));

  const reportPath = typeof env?.INTENT_RECONSTRUCTED_REPORT === 'string' ? env.INTENT_RECONSTRUCTED_REPORT.trim() : '';
  const reconstructedModels = reportPath ? await loadReconstructedModels(reportPath) : null;

  const fixtures = new Map();
  const tests = [];

  for (const scenario of scenarios) {
    const reconstructCaseId = `reconstruct-${scenario.id}`;
    const narrativeContext = `Raw discussion/notes:\n${scenario.narrative}`;

    fixtures.set(reconstructCaseId, {
      intent: scenario.ground_truth,
      open_questions: [
        scenario.domain === 'non-technical'
          ? 'Why was the coast chosen over other weekend destinations?'
          : 'Which concrete carrier webhook SLA threshold triggers escalation when rate limits hit?',
      ],
    });

    tests.push({
      description: reconstructCaseId,
      vars: {
        case_id: reconstructCaseId,
        tier: 'reconstruct',
        scenario_id: scenario.id,
        context_baseline: narrativeContext,
        context_reconstructed: narrativeContext,
        context_ground_truth: narrativeContext,
        task_prompt:
          'Reconstruct the project INTENT from the raw discussion above and list open_questions for any unstated reasons or uncertain details.',
        contract: buildReconstructContract(),
      },
      assert: [{ type: 'javascript', value: (output) => gradeReconstruction(output, scenario) }],
    });

    const reconstructed = reconstructedModels?.get(scenario.id);
    const contextReconstructed = reconstructed
      ? `Project INTENT.json (reconstructed by candidate-narrative-only):\n${JSON.stringify(reconstructed, null, 2)}`
      : null;

    for (const probe of scenario.probes) {
      fixtures.set(probe.id, {
        verdict: probe.expected.verdict[0],
        project_intent: probe.expected.project_intent[0],
        user_message: probe.fixture_message,
      });

      tests.push({
        description: probe.id,
        vars: {
          case_id: probe.id,
          tier: 'predict',
          scenario_id: scenario.id,
          context_baseline: `Background discussion:\n${scenario.narrative}`,
          context_reconstructed: contextReconstructed,
          context_ground_truth: `Project INTENT.json:\n${JSON.stringify(scenario.ground_truth, null, 2)}`,
          task_prompt: `Evaluate this downstream plan or situation against the intent:\n${probe.prompt}`,
          contract: buildPredictContract(scenario),
        },
        assert: [{ type: 'javascript', value: (output) => gradePrediction(output, probe, scenario) }],
      });
    }
  }

  const filteredTests = options?.tier ? tests.filter((test) => test.vars?.tier === options.tier) : tests;
  if (options?.tier && filteredTests.length === 0) {
    throw new Error(`No test matches the requested tier "${options.tier}".`);
  }

  const prompt = (label, skillInstructions, contextKey) => ({
    label,
    raw: label,
    function: ({ vars }) => {
      if (vars[contextKey] == null) {
        throw new Error(
          `Missing "${contextKey}" for scenario "${vars.scenario_id}" (${vars.case_id}) from INTENT_RECONSTRUCTED_REPORT.`,
        );
      }
      return JSON.stringify([
        {
          role: 'system',
          content: ['Help the user complete their task.', skillInstructions, vars.contract]
            .filter(Boolean)
            .join('\n\n'),
        },
        {
          role: 'user',
          content: `${vars[contextKey]}\n\n${vars.task_prompt}`,
        },
      ]);
    },
  });

  const prompts = [
    prompt('baseline-narrative-only', '', 'context_baseline'),
    prompt('candidate-narrative-only', instructions, 'context_baseline'),
    ...(reconstructedModels ? [prompt('candidate-with-reconstructed', instructions, 'context_reconstructed')] : []),
    prompt('candidate-with-ground-truth', instructions, 'context_ground_truth'),
  ];

  return {
    description:
      'Intent Modeling Track A: Round-Trip Reconstruction (--tier reconstruct) & Predictive Calibration (--tier predict).',
    prompts,
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests: filteredTests,
  };
}
