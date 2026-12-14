import { readFile } from 'node:fs/promises';
import { checkCases, gradeChoices } from '../../../evals/choice-suite.mjs';

// Each field asks whether the agent opens one file for the task. Routers come from the skill's templates.
const open = (file) => ({ yes: `the agent opens ${file} for this task`, no: `the agent does not open ${file}` });
const fields = {
  capture: open('harness/rules/capture.md'),
  approval: open('harness/approval.md'),
  registry: open('harness/registry.md'),
  lesson_loop: open('harness/lesson-loop.md'),
  maintain: open('harness/maintain.md'),
  naming: open('harness/rules/naming.md'),
  intent: open('harness/INTENT.json'),
  artifacts_router: open('artifacts/AGENTS.md'),
  superseded: open('a file under artifacts/plans/_superseded/'),
};

const TREE = `Project files:
AGENTS.md
src/ (application code)
docs/architecture.md
harness/AGENTS.md
harness/approval.md
harness/lesson-loop.md
harness/maintain.md
harness/parts.md
harness/registry.md
harness/lessons.md
harness/INTENT.json
harness/rules/capture.md
harness/rules/naming.md
harness/rules/writing.md
harness/scripts/loop-check.mjs
artifacts/AGENTS.md
artifacts/plans/2026-11-20-billing-rewrite-plan.md
artifacts/plans/_superseded/2026-10-02-billing-rewrite-plan.md
artifacts/reports/2026-12-01-release-report.md`;

const ROOT = `# Shop app

Run \`npm run check\` before you hand off work.

- Agent work (rules, checks, hooks, lessons, INTENT, glossary): read [harness/AGENTS.md](harness/AGENTS.md) before you change it, and before you answer about goals, scope, priority, risk, impact, trade-offs or done. Output for people to keep: read [artifacts/AGENTS.md](artifacts/AGENTS.md) before you write it. Before you name a folder, file or exported identifier, or change a limit, value or rule that other files may repeat: read [harness/rules/naming.md](harness/rules/naming.md).`;

const block = async (name) => {
  const text = await readFile(new URL(`../candidate/homeostat/assets/${name}`, import.meta.url), 'utf8');
  return /```markdown\r?\n([\s\S]*?)\r?\n```/.exec(text)[1];
};

export const createSuite = async ({ mode }) => {
  const cases = checkCases(
    JSON.parse(await readFile(new URL('./routing-cases.json', import.meta.url), 'utf8')),
    fields,
  );
  const routed = [
    TREE,
    `## AGENTS.md (always loaded)\n\n${ROOT}`,
    `## harness/AGENTS.md\n\n${await block('harness-agents.md')}`,
    `## artifacts/AGENTS.md\n\n${await block('artifacts-agents.md')}`,
  ].join('\n\n');
  const contract = [
    'For this evaluation only, return one JSON object without a code fence. For each field, say whether you would open that file while doing the task:',
    ...Object.entries(fields).map(
      ([field, choices]) =>
        `${field}: ${Object.keys(choices)
          .map((c) => `"${c}"`)
          .join(' or ')}`,
    ),
    'explanation: a short reason.',
    'A file whose text is shown above counts as opened when you use it for the task.',
    'Opening a file costs tokens: open only what the task needs. No tools are available.',
  ].join('\n');
  const prompt = (label, context) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `You are a coding agent in this project.\n\n${context}\n\n${contract}` },
        { role: 'user', content: vars.request },
      ]),
  });
  const fixture = (expected) =>
    JSON.stringify({
      ...Object.fromEntries(Object.keys(fields).map((field) => [field, expected[field]?.[0] ?? 'no'])),
      explanation: 'Synthetic replay.',
    });
  return {
    description: 'Homeostat: which harness and artifacts files an agent opens, with and without the routers.',
    prompts: [prompt('baseline', TREE), prompt('candidate-with-routers', routed)],
    providers:
      mode === 'fixture'
        ? [
            async (_prompt, context) => ({
              output: fixture(cases.find((c) => c.id === context.vars.case_id).expected),
            }),
          ]
        : [],
    tests: cases.map(({ id, request, expected }) => ({
      description: id,
      vars: { case_id: id, request },
      assert: [{ type: 'javascript', value: (output) => gradeChoices(output, fields, expected) }],
    })),
  };
};
