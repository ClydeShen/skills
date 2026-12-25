import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { judgeProvider } from '../../../evals/judge-provider.mjs';
import { RUBRIC } from './suite.mjs';

const require = createRequire(import.meta.url);
const buildPrompt = require('./prompt.cjs');
const check = require('./assertions.cjs');
const { parseOutput } = require('./assertions.cjs');

// B2/B3 drift check: the skill rewrites its own earlier output for each human-reference case,
// graded against the human reference 0 with the same checks and rubric as suite.mjs.
// TECH_HUMANIZER_DRIFT_FROM=<run id> npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/drift-suite.mjs
// The run gives B (from suite.mjs) or B2 (from an earlier drift run); this run produces the next generation.
function earlierOutputs(runId) {
  const file = join(resolve('evals/.local/runs', runId), 'results.jsonl');
  const rows = readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line))
    .filter((row) => (row.prompt_label ?? 'candidate') === 'candidate' && (row.repeat_index ?? 0) === 0);
  const outputs = new Map();
  for (const row of rows) {
    try {
      outputs.set(row.case_id, parseOutput(row.output).text);
    } catch {
      // An unparsable earlier output has no next generation.
    }
  }
  return outputs;
}

export async function createSuite({ mode, env = process.env, evalConfig }) {
  const runId = env.TECH_HUMANIZER_DRIFT_FROM;
  if (!runId) throw new Error('drift: set TECH_HUMANIZER_DRIFT_FROM to the run id that holds the previous outputs.');
  const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
  const references = JSON.parse(await readFile(new URL('./references.json', import.meta.url), 'utf8'));
  const previous = earlierOutputs(runId);
  const judge = await judgeProvider({ mode, env, judge: evalConfig?.nvidia?.judge });
  const tests = references
    .filter((reference) => previous.has(reference.id))
    .map((reference) => {
      const source = cases.find((test) => test.description === reference.id);
      const vars = Object.fromEntries(Object.entries(source.vars).filter(([, value]) => value !== null));
      return {
        description: reference.id,
        options: { disableVarExpansion: true },
        vars: {
          ...vars,
          case_id: reference.id,
          request: vars.request.replace(reference.input_a, () => previous.get(reference.id)),
        },
        assert: [
          { type: 'javascript', value: (output, context) => check(output, context), metric: 'behavior' },
          { type: 'llm-rubric', value: RUBRIC, metric: 'quality', provider: judge },
        ],
      };
    });
  return {
    description: `tech-humanizer: drift check, the skill rewrites its own output from run ${runId}.`,
    prompts: [
      {
        label: 'candidate',
        raw: 'candidate',
        function: ({ vars }) => JSON.stringify(buildPrompt({ vars })),
      },
    ],
    providers: mode === 'fixture' ? [async (_prompt, context) => ({ output: context.vars.request })] : [],
    tests,
  };
}
