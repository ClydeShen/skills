import { readFile } from 'node:fs/promises';
import { readPackage } from '../../../evals/choice-suite.mjs';
import { CONTRACT, composeFiles, gradeWork, renderRequest } from './work-grade.mjs';

export const createSuite = async ({ mode }) => {
  const { projects, cases } = JSON.parse(await readFile(new URL('./work-cases.json', import.meta.url), 'utf8'));
  const instructions = await readPackage(new URL('../candidate/homeostat/', import.meta.url), ['references', 'assets']);
  const prompt = (label, text) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `Help the user complete their task.\n${text}\n\n${CONTRACT}` },
        { role: 'user', content: vars.request },
      ]),
  });
  const byId = new Map(cases.map((testCase) => [testCase.id, testCase]));
  return {
    description:
      'Homeostat: lesson loop work in realistic small and large projects; graded from the changed lessons and registry and the report.',
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', instructions)],
    providers:
      mode === 'fixture' ? [async (_prompt, context) => ({ output: byId.get(context.vars.case_id).reference })] : [],
    tests: cases.map((testCase) => {
      const project = projects[testCase.project];
      return {
        description: testCase.id,
        vars: { case_id: testCase.id, request: renderRequest(testCase, composeFiles(project, testCase), project) },
        assert: [{ type: 'javascript', value: (output) => gradeWork(output, testCase, project) }],
      };
    }),
  };
};
