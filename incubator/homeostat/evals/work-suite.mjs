import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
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

const PACKAGE = new URL('../candidate/homeostat/', import.meta.url);
const fromDisk = (file) => readFile(new URL(file, PACKAGE), 'utf8');
// Reads the package as it was at a Git ref, so one run can compare the old text with the new.
const fromGit = (ref) => async (file) =>
  execFileSync('git', ['show', `${ref}:./${file}`], { cwd: fileURLToPath(PACKAGE), encoding: 'utf8' });

async function readWorkPackage(read) {
  const main = (await read('SKILL.md')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  const parts = await Promise.all(WORK_FILES.map(async (file) => `## ${file}\n\n${await read(file)}`));
  return [main, ...parts].join('\n\n');
}

export const createSuite = async ({ mode, options = {} }) => {
  const { projects, cases } = JSON.parse(await readFile(new URL('./work-cases.json', import.meta.url), 'utf8'));
  const instructions = await readWorkPackage(fromDisk);
  const prompt = (label, text) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `Help the user complete their task.\n${text}\n\n${CONTRACT}` },
        { role: 'user', content: vars.request },
      ]),
  });
  const old = options.baseline ? [prompt('old-text', await readWorkPackage(fromGit(options.baseline)))] : [];
  const byId = new Map(cases.map((testCase) => [testCase.id, testCase]));
  return {
    description:
      'Homeostat: lesson loop work in realistic small and large projects; graded from the changed lessons and registry and the report.',
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', instructions), ...old],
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
