import { readFile } from 'node:fs/promises';
import { checkCases, gradeChoices } from '../../../evals/choice-suite.mjs';

// Each field asks whether a draft router has one defect. Only interpretable-context.md differs between the prompts.
const verdict = (problem) => ({ ok: 'the draft has no such defect', problem });
const fields = {
  links: verdict('a file path in a Read column is plain text or a code span instead of a Markdown link'),
  when: verdict('a When cell is not a situation the agent can observe before opening a file'),
  fallback: verdict('the last row is not "None of the above" with read nothing'),
  routes_only: verdict('the router states rule text itself instead of only routing to files'),
  depth: verdict('a file the agent needs is more than two hops from the root entry point (entry, router, content)'),
  naming: verdict(
    'kept output does not show from its path and name how old it is and whether newer output replaced it ' +
      '(expected: YYYY-MM-DD-<slug>.md in a plural kind folder, replaced output under <kind>/_superseded/)',
  ),
};

export const createSuite = async ({ mode }) => {
  const cases = checkCases(JSON.parse(await readFile(new URL('./router-cases.json', import.meta.url), 'utf8')), fields);
  const reference = await readFile(
    new URL('../candidate/homeostat/references/interpretable-context.md', import.meta.url),
    'utf8',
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
  const prompt = (label, context) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `You are a coding agent in this project.\n\n${context}${contract}` },
        { role: 'user', content: vars.request },
      ]),
  });
  const fixture = (expected) =>
    JSON.stringify({
      ...Object.fromEntries(Object.keys(fields).map((field) => [field, expected[field]?.[0] ?? 'ok'])),
      explanation: 'Synthetic replay.',
    });
  return {
    description: 'Homeostat: whether the interpretable context reference improves a review of a draft router.',
    prompts: [
      prompt('baseline', ''),
      prompt('candidate-with-reference', `## references/interpretable-context.md\n\n${reference}\n\n`),
    ],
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
