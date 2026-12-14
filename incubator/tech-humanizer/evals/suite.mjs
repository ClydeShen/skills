import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { judgeProvider } from '../../../evals/judge-provider.mjs';

const require = createRequire(import.meta.url);
const buildPrompt = require('./prompt.cjs');
const check = require('./assertions.cjs');

// Slim-context ablations: label `cut-<name>` -> exact passages removed (or replaced by `with`) from the loaded files.
export const ABLATIONS = {};

// Replay output that satisfies the case's deterministic checks. It verifies the harness and assertions only.
function fixtureFor({ checks, user_profile = null, project_profile = null }) {
  let user = user_profile;
  let project = project_profile;
  const rule = checks.profile_rule;
  if (rule) {
    const entry = { rule: rule.pattern.split('|')[0], confidence: rule.confidence };
    user =
      rule.scope === 'global'
        ? { global_voice: { preferences: [entry] } }
        : { contexts: { [rule.scope]: { patterns: [entry] } } };
  }
  if (checks.candidate_only) user = { candidates: [{ note: 'one conversation' }] };
  if (checks.project_term) project = { terms: [{ term: checks.project_term }] };
  return {
    text: checks.exact ?? (checks.contains ?? []).join(' '),
    user_profile: user,
    project_profile: project,
  };
}

const RUBRIC = [
  'Evaluate the candidate JSON text and profile state against this case:',
  '{{rubric}}',
  '{% if reference %}Human-written reference answer for the same content. Compare meaning, which statements carry the most weight, and overall shape. Do not compare wording; a different correct rewrite passes. The reference is not a source of facts beyond the request: {{reference}}{% endif %}',
  'Use the request and initial profiles below as the evidence boundary.',
  'Request: {{request}}',
  'Initial user profile: {{user_profile | dump}}',
  'Initial project profile: {{project_profile | dump}}',
  'Conversation: {{history | dump}}',
  'Judge naturalness and voice by the supplied evidence, without requiring one exact rewrite.',
  'Method: list each requirement of the case above that says what must stay, what should go, or what must not be added.',
  'For each requirement, quote the words of the candidate text that meet it or break it, or state that the words are absent. Do not describe the candidate from memory.',
  'Fail if any requirement is broken, or if meaning, terms, uncertainty, or requested context changed. Pass only when every requirement is met.',
].join('\n');

const count = (rows) => `${rows.filter(Boolean).length}/${rows.length}`;

export function summarize(results) {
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
    lines.push(
      `${label}: behavior ${count(behavior)}, quality ${count(quality)}, both ${count(both)}` +
        (judges.size ? ` (judge ${[...judges].join(', ')})` : ''),
    );
  }
  return lines.join('\n');
}

export async function createSuite({ mode, env = process.env, evalConfig }) {
  const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
  const fixtures = new Map(cases.map((test) => [test.description, fixtureFor(test.vars)]));
  const judge = await judgeProvider({ mode, env, judge: evalConfig?.nvidia?.judge });
  const prompt = (label, cuts = []) => ({
    label,
    raw: label,
    function: ({ vars }) => JSON.stringify(buildPrompt({ vars, cuts, label })),
  });
  // Fail on a bad cut when the suite is built, not on the first model call.
  for (const [label, cuts] of Object.entries(ABLATIONS)) {
    buildPrompt({ vars: { request: '' }, cuts, label });
  }
  return {
    description:
      'tech-humanizer: deterministic behavior checks plus an NVIDIA-judge rubric for meaning, terms and voice. Fixture mode evaluates no model.',
    prompts: [prompt('candidate'), ...Object.entries(ABLATIONS).map(([label, cuts]) => prompt(label, cuts))],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests: cases.map((test) => ({
      description: test.description,
      options: { disableVarExpansion: true },
      vars: {
        case_id: test.description,
        ...Object.fromEntries(Object.entries(test.vars).filter(([, value]) => value !== null)),
      },
      assert: [
        { type: 'javascript', value: (output, context) => check(output, context), metric: 'behavior' },
        { type: 'llm-rubric', value: RUBRIC, metric: 'quality', provider: judge },
      ],
    })),
    summary: summarize,
  };
}
