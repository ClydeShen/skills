import { readFile } from 'node:fs/promises';
import { CONTRACT, composeFiles, gradeWork, renderRequest } from './work-grade.mjs';

// Load only the files a task in the lesson loop, retro, or read-only doctor path reads.
const WORK_FILES = [
  'assets/capture.md',
  'assets/approval.md',
  'assets/lesson-loop.md',
  'assets/maintain.md',
  'assets/registry.md',
  'references/doctor.md',
  'references/effect.md',
  'references/retro.md',
];

async function readWorkPackage(directory) {
  const main = (await readFile(new URL('SKILL.md', directory), 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  const parts = await Promise.all(
    WORK_FILES.map(async (file) => `## ${file}\n\n${await readFile(new URL(file, directory), 'utf8')}`),
  );
  return [main, ...parts].join('\n\n');
}

export const createSuite = async ({ mode }) => {
  const { projects, cases } = JSON.parse(await readFile(new URL('./work-cases.json', import.meta.url), 'utf8'));
  const instructions = await readWorkPackage(new URL('../candidate/homeostat/', import.meta.url));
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
        vars: {
          case_id: testCase.id,
          tier: testCase.tier,
          request: renderRequest(testCase, composeFiles(project, testCase), project),
        },
        assert: [{ type: 'javascript', value: (output) => gradeWork(output, testCase, project) }],
      };
    }),
  };
};
