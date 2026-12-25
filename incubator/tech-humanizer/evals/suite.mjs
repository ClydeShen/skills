import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { judgeProvider } from '../../../evals/judge-provider.mjs';

const require = createRequire(import.meta.url);
const buildPrompt = require('./prompt.cjs');
const check = require('./assertions.cjs');
const { BASE_FILES, loadSkillAt } = require('./skill-files.cjs');
const skillDir = fileURLToPath(new URL('../candidate/tech-humanizer/', import.meta.url));

// Read a skill file as it was at a git ref; undefined when the ref has no such file. A bad ref fails clearly.
export function gitReader(ref) {
  const git = (...args) => execFileSync('git', ['-C', skillDir, ...args], { encoding: 'utf8', stdio: 'pipe' });
  try {
    git('rev-parse', '--verify', `${ref}^{commit}`);
  } catch {
    throw new Error(`baseline: ref ${ref} is not a commit in this repository.`);
  }
  return (file) => {
    try {
      return git('show', `${ref}:./${file}`);
    } catch {
      return undefined;
    }
  };
}

// Slim-context ablations: label `cut-<name>` -> exact passages removed (or replaced by `with`) from the loaded files.
const skillText = (file) => readFileSync(`${skillDir}${file}`, 'utf8');
// The one whole line of a file that starts with `start`.
function line(file, start) {
  const found = skillText(file)
    .split('\n')
    .filter((text) => text.startsWith(start));
  if (found.length !== 1)
    throw new Error(`ablation: ${found.length} lines start with ${JSON.stringify(start)} in ${file}.`);
  return found[0];
}
const wholeFile = (file) => ({ file, text: skillText(file), with: '(not loaded)' });
const inSkill = (start, change) => {
  const text = line('SKILL.md', start);
  return { file: 'SKILL.md', text, with: change(text) };
};
// The marker and term catalogs leave the rewrite path; only Review opens the markers.
const slim = [
  wholeFile('references/ai-markers.md'),
  wholeFile('references/technical-terms.json'),
  inSkill(
    '3. Protect technical vocabulary',
    () =>
      '3. Protect technical vocabulary: keep each domain term, product name, and identifier as the source writes it when it is used technically.',
  ),
  inSkill(
    '4. Check all relevant categories',
    () =>
      '4. Find the AI markers: vocabulary and phrases listed in [ai-style-lexicon.json](references/ai-style-lexicon.json), and the habits in step 6. Open [ai-markers.md](references/ai-markers.md) when a passage reads as AI and neither explains why.',
  ),
];
export const ABLATIONS = {
  slim,
  // The same cut, plus one line for each case the cut lost.
  'slim-rules': [
    ...slim,
    inSkill(
      '7. For prose, follow',
      (text) =>
        `${text} In a list of changes, the entry the reader must act on, such as a breaking change, comes first.`,
    ),
    inSkill('9. Compare the result with the source', (text) =>
      text.replace(
        '9. Compare the result with the source:',
        '9. Compare the result with the source. Every statement of the source is present in plain words, including vague claims and side remarks, unless it repeats another one or is a habit from step 6. Then compare',
      ),
    ),
    inSkill(
      'During each use, inspect',
      (text) =>
        `${text} Save a habit seen in one conversation or one sample as an entry in \`candidates\`; when the user asks you to learn from a sample, the profile always gains that entry.`,
    ),
  ],
};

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
    text: checks.exact ?? [...(checks.contains ?? []), checks.pattern_example ?? ''].join(' ').trim(),
    user_profile: user,
    project_profile: project,
  };
}

export const RUBRIC = [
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

export async function createSuite({ mode, env = process.env, evalConfig, options = {}, readAtRef }) {
  const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
  const fixtures = new Map(cases.map((test) => [test.description, fixtureFor(test.vars)]));
  const judge = await judgeProvider({ mode, env, judge: evalConfig?.nvidia?.judge });
  const prompt = (label, cuts = [], sourcesFor) => ({
    label,
    raw: label,
    function: ({ vars }) => JSON.stringify(buildPrompt({ vars, cuts, label, sources: sourcesFor?.(vars) })),
  });
  // `--baseline <ref>` adds an arm built from the skill files at that ref, loaded once here.
  const baselineArm = [];
  if (options.baseline) {
    const extras = [...new Set(cases.flatMap((test) => test.vars.references || []))];
    const loaded = loadSkillAt(options.baseline, readAtRef ?? gitReader(options.baseline), extras);
    const optional = new Set(extras.filter((file) => !BASE_FILES.includes(file)));
    baselineArm.push(
      prompt('baseline', [], (vars) =>
        loaded
          .filter((source) => !optional.has(source.current) || (vars.references || []).includes(source.current))
          .map(({ file, content }) => ({ file, content })),
      ),
    );
  }
  // Fail on a bad cut when the suite is built, not on the first model call.
  for (const [label, cuts] of Object.entries(ABLATIONS)) {
    buildPrompt({ vars: { request: '' }, cuts, label });
  }
  return {
    description:
      'tech-humanizer: deterministic behavior checks plus an NVIDIA-judge rubric for meaning, terms and voice. Fixture mode evaluates no model.',
    prompts: [
      prompt('candidate'),
      ...baselineArm,
      ...Object.entries(ABLATIONS).map(([label, cuts]) => prompt(label, cuts)),
      // The generation model with no skill file: shows which cases the skill makes a difference on.
      prompt('no-skill', [], () => []),
    ],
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
