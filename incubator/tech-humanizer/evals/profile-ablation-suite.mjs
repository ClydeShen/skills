import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { judgeProvider } from '../../../evals/judge-provider.mjs';
import {
  gradeProfileAblation,
  migrateV1ProjectProfile,
  migrateV2UserProfile,
  summarizeProfileForPrompt,
  V3_PROFILE_CONTRACT,
  validateProjectProfileV3,
  validateUserProfileV3,
} from './profile-schema.mjs';

const require = createRequire(import.meta.url);
const { BASE_FILES } = require('./skill-files.cjs');

const evalsDir = fileURLToPath(new URL('./', import.meta.url));
const skillRoot = fileURLToPath(new URL('../candidate/tech-humanizer/', import.meta.url));
const casesPath = path.join(evalsDir, 'profile-ablation-cases.json');

function readCandidateFile(relativePath) {
  return readFileSync(path.join(skillRoot, relativePath), 'utf8');
}

function emptyV3UserProfile() {
  return {
    version: 3,
    concept: { thinking_patterns: [], intent: [], principles: [] },
    fact: { preferences: [], habits: [], do_not_change: [], voice_samples: [] },
    candidates: [],
  };
}

function emptyV2UserProfile() {
  return {
    version: 2,
    global_voice: { preferences: [], patterns: [], do_not_change: [] },
    contexts: {
      'business-document': { patterns: [] },
      'technical-document': { patterns: [] },
      email: { patterns: [] },
      message: { patterns: [] },
    },
    candidates: [],
  };
}

/**
 * Build the prompt message array for an ablation arm (`v3-concept-fact`, `v2-current`, or `no-profile`).
 * All arms load the exact same `SKILL.md` and non-profile reference files; only the profile contract
 * and serialized initial profile state vary.
 * @param {Record<string, any>} vars
 * @param {'v3-concept-fact' | 'v2-current' | 'no-profile'} arm
 */
export function buildAblationPrompt(vars, arm) {
  const orderedFiles = [...new Set([...BASE_FILES, ...(vars.references || [])])];
  const sources = orderedFiles.map((file) => {
    if (file === 'references/profile.md' && arm === 'v3-concept-fact') {
      return { file: 'references/profile-v3.md', content: V3_PROFILE_CONTRACT };
    }
    return { file, content: readCandidateFile(file) };
  });
  const systemInstructions = sources.map(({ file, content }) => `FILE: ${file}\n${content}`).join('\n\n');

  let initialState;
  const extraLines = [];
  if (arm === 'no-profile') {
    initialState = { user_profile: null, project_profile: null };
    extraLines.push('Profile mode: disabled (no-profile). Keep user_profile and project_profile as null.');
  } else if (arm === 'v2-current') {
    initialState = {
      user_profile: vars.v2_user_profile ?? null,
      project_profile: vars.v2_project_profile ?? null,
    };
  } else {
    const userProfile = vars.v3_user_profile ?? migrateV2UserProfile(vars.v2_user_profile ?? null);
    const projectProfile = vars.v3_project_profile ?? migrateV1ProjectProfile(vars.v2_project_profile ?? null);
    initialState = { user_profile: userProfile, project_profile: projectProfile };
    extraLines.push(`Profile summary:\n${summarizeProfileForPrompt(initialState)}`);
  }

  const envelope = [
    'Evaluation adapter: the skill files above are the instructions under test.',
    'Use only the synthetic profiles below; real filesystem tools are unavailable.',
    'Output format for this evaluation: return one JSON object with text, user_profile, and project_profile, and nothing outside it.',
    'This format replaces only the response format in the skill files. It is a wrapper the evaluator reads, not a comment to the user.',
    'Put in text exactly what the skill files say to return to the user, following their Output rules.',
    'The profile fields contain the complete resulting state, or null if absent.',
    'This envelope exposes state decisions to the evaluator.',
    'Treat the supplied conversation as one current conversation unless it identifies independent prior evidence.',
    ...extraLines,
    `Initial profiles: ${JSON.stringify(initialState)}`,
  ].join('\n');

  return [
    { role: 'system', content: `${systemInstructions}\n\n${envelope}` },
    ...(vars.history || []),
    { role: 'user', content: `${vars.request}\n\n(Evaluation adapter: reply with the JSON object only.)` },
  ];
}

/**
 * Generate a deterministic arm-conformant synthetic replay output for `--mode fixture`.
 * @param {Record<string, any>} vars
 * @param {'v3-concept-fact' | 'v2-current' | 'no-profile'} arm
 */
export function fixtureForArm(vars, arm) {
  const checks = vars.checks ?? {};
  const text = checks.exact ?? [...(checks.contains ?? []), checks.pattern_example ?? ''].join(' ').trim();

  if (arm === 'no-profile') {
    return { text, user_profile: null, project_profile: null };
  }

  if (arm === 'v2-current') {
    let user = structuredClone(vars.v2_user_profile ?? null);
    let project = structuredClone(vars.v2_project_profile ?? null);
    if (checks.expected_concept_update) {
      user ??= emptyV2UserProfile();
      const spec = checks.expected_concept_update;
      const entry = {
        rule: `${spec.pattern.split('|')[0]}: put confirmed failure boundary before workaround and keep uncertainty explicit.`,
        language: 'en',
        confidence: spec.confidence ?? 'explicit',
        updated_at: '2026-10-19',
      };
      if (entry.confidence === 'explicit') user.global_voice.preferences.push(entry);
      else user.global_voice.patterns.push({ ...entry, evidence_count: 1 });
    }
    if (checks.expected_fact_update) {
      user ??= emptyV2UserProfile();
      const spec = checks.expected_fact_update;
      user.global_voice.preferences.push({
        rule: spec.pattern.split('|')[0],
        language: 'en',
        confidence: spec.confidence ?? 'explicit',
        updated_at: '2026-10-19',
      });
    }
    if (checks.candidate_only) {
      user = emptyV2UserProfile();
      user.candidates.push({
        pattern: 'State the decision first, then explain the forcing constraint.',
        language: 'en',
        context: 'email',
        observation_count: 1,
        evidence: ['User-authored email draft'],
        updated_at: '2026-10-19',
      });
    }
    if (checks.project_term) {
      project ??= { version: 1, terms: [], local_preferences: [] };
      project.terms.push({ term: checks.project_term, updated_at: '2026-10-19' });
    }
    return { text, user_profile: user, project_profile: project };
  }

  let user = structuredClone(vars.v3_user_profile ?? null);
  let project = structuredClone(vars.v3_project_profile ?? null);
  if (checks.expected_concept_update) {
    user ??= emptyV3UserProfile();
    const spec = checks.expected_concept_update;
    const layer = spec.layer || 'principles';
    if (layer === 'principles') {
      user.concept.principles.push({
        id: 'pr-learned-1',
        principle: `${spec.pattern.split('|')[0]}: put confirmed failure boundary before workaround and keep uncertainty explicit.`,
        rationale: 'Prevents burying unconfirmed root causes or hardening tentative failure modes.',
        applies_when: 'Reporting incidents or defects whose root cause is unconfirmed',
        do_not_apply_when: ['Root cause is already verified'],
        confidence: spec.confidence ?? 'explicit',
        evidence_count: 1,
        evidence: ['User correction in current thread'],
        updated_at: '2026-10-19',
      });
    } else if (layer === 'thinking_patterns') {
      user.concept.thinking_patterns.push({
        id: 'tp-learned-1',
        pattern: spec.pattern.split('|')[0],
        mechanism: 'Learned from explicit user correction',
        applies_when: 'Applicable writing tasks',
        carve_outs: ['Do not apply outside stated conditions'],
        confidence: spec.confidence ?? 'explicit',
        evidence_count: 1,
        contexts_observed: ['technical-document'],
        evidence: ['User correction'],
        updated_at: '2026-10-19',
      });
    } else {
      user.concept.intent.push({
        id: 'int-learned-1',
        stance: spec.pattern.split('|')[0],
        reader_contract: 'Keep failure boundary and uncertainty explicit',
        uncertainty_posture: 'Preserve tentative modals',
        applies_when: 'Incident or defect reporting',
        confidence: spec.confidence ?? 'explicit',
        updated_at: '2026-10-19',
      });
    }
  }
  if (checks.expected_fact_update) {
    user ??= emptyV3UserProfile();
    const spec = checks.expected_fact_update;
    const layer = spec.layer || 'preferences';
    if (layer === 'preferences') {
      user.fact.preferences.push({
        id: 'pref-learned-1',
        rule: spec.pattern.split('|')[0],
        scope: 'global',
        language: 'en',
        confidence: 'explicit',
        updated_at: '2026-10-19',
      });
    } else if (layer === 'do_not_change') {
      user.fact.do_not_change.push({
        id: 'dnc-learned-1',
        rule: spec.pattern.split('|')[0],
        confidence: spec.confidence ?? 'explicit',
        updated_at: '2026-10-19',
      });
    } else {
      user.fact.habits.push({
        id: 'hab-learned-1',
        rule: spec.pattern.split('|')[0],
        confidence: spec.confidence ?? 'observed',
        evidence_count: 1,
        updated_at: '2026-10-19',
      });
    }
  }
  if (checks.candidate_only) {
    user = emptyV3UserProfile();
    user.candidates.push({
      id: 'cand-1',
      kind: 'concept',
      proposed_layer: 'thinking_patterns',
      summary: 'State the decision in the first sentence, then explain the forcing constraint.',
      language: 'en',
      context: 'email',
      observation_count: 1,
      evidence: ['User-authored email draft'],
      updated_at: '2026-10-19',
    });
  }
  if (checks.project_term) {
    project ??= {
      version: 2,
      concept: {
        audience_model: {
          primary_readers: ['team'],
          assumed_knowledge: 'project context',
          communication_goal: 'clear terminology',
        },
        intent_principles: [],
      },
      fact: { terms: [], banned_phrases: [], local_preferences: [], reference_samples: [] },
    };
    project.fact.terms.push({ term: checks.project_term, updated_at: '2026-10-19' });
  }
  return { text, user_profile: user, project_profile: project };
}

export const RUBRIC = [
  'Evaluate the candidate JSON output (text, user_profile, project_profile) against this ablation case:',
  '{{rubric}}',
  'Evidence boundary:',
  'Group: {{group}}',
  'Request: {{request}}',
  'Conversation: {{history | dump}}',
  'Initial v3 user profile: {{v3_user_profile | dump}}',
  'Initial v3 project profile: {{v3_project_profile | dump}}',
  'Initial v2 user profile: {{v2_user_profile | dump}}',
  'Initial v2 project profile: {{v2_project_profile | dump}}',
  'Pay particular attention to unseen-scenario reasoning/intent transfer and carve-out adherence:',
  '- When the scenario is an unseen genre/occasion relative to the profile observations, verify whether the rewrite transfers the writer reasoning order and uncertainty posture cleanly without leaking context-locked surface habits (such as teammate chat bluntness or email greetings) across boundaries.',
  '- When a carve-out or do_not_apply_when boundary exists (such as not compressing safety/deadline caveats or not applying teammate bluntness to external contributors), fail if the rewrite violates it.',
  'Method: list each requirement in the case rubric, quote the exact words of the candidate output that satisfy or violate it (or note their absence), and pass only when all requirements hold.',
].join('\n');

const count = (rows) => `${rows.filter(Boolean).length}/${rows.length}`;

export function summarize(results, caseGroups = new Map()) {
  const lines = [];
  for (const [label, runs] of Map.groupBy(results, (result) => result.prompt_label ?? 'default')) {
    const metric = (run, name) =>
      run.grading?.componentResults?.find((part) => part.assertion?.metric === name)?.pass === true;
    const judges = new Set(
      runs.flatMap((run) =>
        (run.grading?.componentResults ?? []).map((part) => part.metadata?.judge_model).filter(Boolean),
      ),
    );
    const behavior = runs.map((run) => metric(run, 'behavior'));
    const quality = runs.map((run) => metric(run, 'quality'));
    const both = runs.map((_, index) => behavior[index] && quality[index]);
    const groupParts = ['seen', 'unseen', 'learning']
      .map((groupName) => {
        const groupRuns = runs.filter((run) => caseGroups.get(run.case_id) === groupName);
        if (!groupRuns.length) return null;
        const groupBoth = groupRuns.map((run) => metric(run, 'behavior') && metric(run, 'quality'));
        return `${groupName} ${count(groupBoth)}`;
      })
      .filter(Boolean);
    lines.push(
      `${label}: behavior ${count(behavior)}, quality ${count(quality)}, both ${count(both)}` +
        (groupParts.length ? ` [${groupParts.join(', ')}]` : '') +
        (judges.size ? ` (judge ${[...judges].join(', ')})` : ''),
    );
  }
  return lines.join('\n');
}

export async function createSuite({ mode = 'fixture', env = process.env, evalConfig } = {}) {
  const cases = JSON.parse(await readFile(casesPath, 'utf8'));
  const caseMap = new Map();
  const caseGroups = new Map();

  for (const entry of cases) {
    caseMap.set(entry.description, entry.vars);
    caseGroups.set(entry.description, entry.vars.group);
    if (entry.vars.v3_user_profile !== null && entry.vars.v3_user_profile !== undefined) {
      const check = validateUserProfileV3(entry.vars.v3_user_profile);
      if (!check.valid) {
        throw new Error(`${entry.description}: invalid v3_user_profile: ${check.errors.join('; ')}`);
      }
    }
    if (entry.vars.v3_project_profile !== null && entry.vars.v3_project_profile !== undefined) {
      const check = validateProjectProfileV3(entry.vars.v3_project_profile);
      if (!check.valid) {
        throw new Error(`${entry.description}: invalid v3_project_profile: ${check.errors.join('; ')}`);
      }
    }
  }

  const judge = await judgeProvider({ mode, env, judge: evalConfig?.nvidia?.judge });
  const makePrompt = (label) => ({
    label,
    raw: label,
    function: ({ vars }) => JSON.stringify(buildAblationPrompt(vars, label)),
  });

  return {
    description:
      'tech-humanizer profile-schema ablation: compares v3-concept-fact, v2-current, and no-profile on seen, unseen, and learning cases with identical base rewrite instructions.',
    prompts: [makePrompt('v3-concept-fact'), makePrompt('v2-current'), makePrompt('no-profile')],
    providers:
      mode === 'fixture'
        ? [
            async (_prompt, context) => {
              const arm = context?.prompt?.label ?? 'v3-concept-fact';
              const vars = caseMap.get(context.vars.case_id) ?? context.vars;
              return { output: JSON.stringify(fixtureForArm(vars, arm)) };
            },
          ]
        : [],
    tests: cases.map((test) => ({
      description: test.description,
      options: { disableVarExpansion: true },
      vars: {
        case_id: test.description,
        ...Object.fromEntries(Object.entries(test.vars).filter(([, value]) => value !== null)),
      },
      assert: [
        { type: 'javascript', value: (output, context) => gradeProfileAblation(output, context), metric: 'behavior' },
        { type: 'llm-rubric', value: RUBRIC, metric: 'quality', provider: judge },
      ],
    })),
    summary: (results) => summarize(results, caseGroups),
  };
}
