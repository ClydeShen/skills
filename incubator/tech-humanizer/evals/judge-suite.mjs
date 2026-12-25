import { readFile } from 'node:fs/promises';
import { judgeProvider } from '../../../evals/judge-provider.mjs';
import { RUBRIC } from './suite.mjs';

// Judge calibration: the quality judge grades frozen outputs whose verdict is known.
// A known-bad output must fail the rubric; a known-good one must pass. No generation model runs.
// npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/judge-suite.mjs
export async function createSuite({ mode, env = process.env, evalConfig }) {
  const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
  const calibration = JSON.parse(await readFile(new URL('./judge-calibration.json', import.meta.url), 'utf8'));
  const judge = await judgeProvider({ mode, env, judge: evalConfig?.nvidia?.judge });
  const outputs = new Map(calibration.map((entry) => [entry.id, JSON.stringify(entry.output)]));
  return {
    description: 'tech-humanizer: judge calibration on frozen outputs with known verdicts. No generation model runs.',
    prompts: [{ label: 'judge', raw: 'judge', function: () => '[]' }],
    providers: [async (_prompt, context) => ({ output: outputs.get(context.vars.calibration_id) })],
    tests: calibration.map((entry) => {
      const source = cases.find((test) => test.description === entry.case_id);
      if (!source) throw new Error(`judge calibration: no case ${entry.case_id}.`);
      return {
        description: entry.id,
        options: { disableVarExpansion: true },
        vars: {
          ...Object.fromEntries(Object.entries(source.vars).filter(([, value]) => value !== null)),
          case_id: entry.id,
          calibration_id: entry.id,
        },
        assert: [
          {
            type: entry.expect === 'fail' ? 'not-llm-rubric' : 'llm-rubric',
            value: RUBRIC,
            metric: 'calibration',
            provider: judge,
          },
        ],
      };
    }),
  };
}
