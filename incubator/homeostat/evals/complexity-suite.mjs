import { readFile } from 'node:fs/promises';
import { checkCases, gradeChoices } from '../../../evals/choice-suite.mjs';

// Two fields: what to do with the code and what to do with the limit or baseline. Only the two references differ between the prompts.
const fields = {
  code: {
    'split-responsibility': 'split the code along its responsibilities into deeper functions or modules',
    'split-number': 'extract pieces until the score is under the limit',
    'new-function': 'put the new logic in a new function and leave the old function unchanged',
    keep: 'leave the code as it is',
  },
  rule: {
    keep: 'no change to the limit or the baseline',
    'default-limit':
      "set one project-wide limit at the tool's default, a baseline for existing violations, and no file-length limit",
    stricter: 'set a limit below the default, limits per folder or module depth, or a file-length limit',
    prune: 'remove the baseline entries that the change cleared',
    exception: 'add a baseline entry with approval and a registry exception that expires',
    raise: 'raise the limit, with approval',
  },
};
const files = ['parts.md', 'checklist.md'];

export const createSuite = async ({ mode }) => {
  const cases = checkCases(
    JSON.parse(await readFile(new URL('./complexity-cases.json', import.meta.url), 'utf8')),
    fields,
  );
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
    "You are a coding agent in a project that uses homeostat. You set up or apply the project's code size and complexity rules, write code and review changes.";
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
    description:
      'Homeostat: whether the complexity part makes an agent choose fitting limits, split code by responsibility and keep old code under a baseline.',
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
