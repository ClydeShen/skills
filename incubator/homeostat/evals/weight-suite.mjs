import { readFile } from 'node:fs/promises';
import { checkCases, gradeChoices } from '../../../evals/choice-suite.mjs';

// Two fields: what the health check reports and what maintenance proposes. Only the three references differ between the prompts.
const fields = {
  doctor: {
    problem: 'content is lost: a tool cuts or never loads it, or a link does not resolve',
    finding: "past a tool's stated size recommendation, or an exact repeat",
    candidate:
      'only listed for maintenance: cached text, rule text a proved check covers, a near repeat, a router row that never matches',
    none: 'nothing to report beyond facts',
  },
  retro: {
    remove: 'delete cached or covered text',
    link: 'replace a full repeat with a link',
    split: 'split by area into sub-routers or routed files',
    keep: 'keep it, for example guard text or needed judgment',
    none: 'no change',
  },
};
const files = ['interpretable-context.md', 'doctor.md', 'retro.md'];

export const createSuite = async ({ mode }) => {
  const cases = checkCases(JSON.parse(await readFile(new URL('./weight-cases.json', import.meta.url), 'utf8')), fields);
  const references = await Promise.all(
    files.map(async (file) => {
      const text = await readFile(new URL(`../candidate/homeostat/references/${file}`, import.meta.url), 'utf8');
      return `## references/${file}\n\n${text}`;
    }),
  );
  const contract = [
    'For this evaluation only, return one JSON object without a code fence. Choose one value for each field:',
    ...Object.entries(fields).map(([field, choices]) => {
      const values = Object.entries(choices).map(([choice, meaning]) => `"${choice}" (${meaning})`);
      return `${field}: ${values.join(', ')}`;
    }),
    'explanation: a short reason.',
    'No tools are available.',
  ].join('\n');
  const intro =
    "You are a coding agent running a read-only health check of this project's agent-facing files, then planning maintenance.";
  const prompt = (label, context) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `${intro}\n\n${context}${contract}` },
        { role: 'user', content: vars.request },
      ]),
  });
  const fixture = (expected) =>
    JSON.stringify({
      ...Object.fromEntries(Object.keys(fields).map((field) => [field, expected[field][0]])),
      explanation: 'Synthetic replay.',
    });
  return {
    description: 'Homeostat: whether the weight rules make an agent judge bloated agent-facing context correctly.',
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', `${references.join('\n\n')}\n\n`)],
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
