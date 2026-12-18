import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packages } from '../harness/skill-quality.mjs';
import { agentProvider, installSkill } from './agents.mjs';
import { modelProvider } from './lib.mjs';
import { limitedProvider, sharedNvidiaLimiter } from './rate-limit.mjs';
import { createConfiguredVisionJudge, gradeJudgement } from './vision-judge.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
// One agent run plus its review takes up to about 15 minutes; a longer unit is hung.
const SCENARIO_UNIT_TIMEOUT_MS = 30 * 60_000;

// A scenario case gives a skill one source and an unchanged prompt; a context-free reviewer scores the result.
export function readScenarios(skill) {
  const directory = path.join(root, 'incubator', skill, 'evals');
  const file = path.join(directory, 'scenarios.json');
  if (!existsSync(file)) throw new Error(`No scenarios for ${skill}. Add incubator/${skill}/evals/scenarios.json.`);
  const config = JSON.parse(readFileSync(file, 'utf8'));
  for (const key of ['prompt', 'input_file', 'review', 'cases'])
    if (!config[key]) throw new Error(`scenarios.json needs ${key}.`);
  if (!config.review.prompt || !config.review.files || !config.review.score)
    throw new Error('scenarios.json review needs prompt, files and score.');
  const ids = config.cases.map((c) => c.id);
  if (new Set(ids).size !== ids.length) throw new Error('Scenario case IDs must be unique.');
  const baseline = config.baseline ? JSON.parse(readFileSync(path.join(directory, config.baseline), 'utf8')) : null;
  const cases = config.cases.map((c) => {
    if (!c.id || !c.source) throw new Error(`Invalid scenario case: ${c.id}`);
    const input = inputOf(readFileSync(path.join(directory, c.source), 'utf8'), c.input);
    if (!input.trim()) throw new Error(`No input in ${c.source}.`);
    const scores = c.baseline ? baseline?.scenarios?.[c.baseline]?.scores : undefined;
    if (c.baseline && !scores) throw new Error(`No baseline scores for ${c.id}.`);
    const reference = c.baseline && config.nvidia?.reference?.replace('{baseline}', c.baseline);
    return {
      id: c.id,
      input,
      baseline: scores ?? null,
      optIn: c.optIn === true,
      claims: c.claims,
      reference: reference && path.join(directory, reference),
    };
  });
  return {
    ...config,
    reviewPrompt: readFileSync(path.join(directory, config.review.prompt), 'utf8'),
    tolerance: baseline?.tolerance ?? null,
    baselineRef: baseline?.commit ?? null,
    cases,
  };
}

// "quoted" gives the session only the source's block quote, such as a case whose file also holds expected findings.
export function inputOf(source, mode = 'whole') {
  if (mode === 'whole') return source;
  if (mode !== 'quoted') throw new Error(`Unknown input mode ${mode}.`);
  return source
    .split('\n')
    .filter((line) => line.startsWith('>'))
    .map((line) => line.replace(/^> ?/, ''))
    .join('\n');
}

export function scoreOf(review, pattern) {
  const match = String(review ?? '').match(new RegExp(pattern, 'm'));
  return match ? Number(match[1]) : null;
}

// Copies only what the reviewer may see: a file by name, or every file with a suffix into a folder.
function prepareReview(workspace, files, directory) {
  mkdirSync(directory, { recursive: true });
  const copied = [];
  for (const [target, source] of Object.entries(files)) {
    if (target.endsWith('/')) {
      mkdirSync(path.join(directory, target), { recursive: true });
      for (const name of readdirSync(workspace).filter((n) => n.endsWith(source))) {
        copyFileSync(path.join(workspace, name), path.join(directory, target, name));
        copied.push(target + name);
      }
    } else if (existsSync(path.join(workspace, source))) {
      copyFileSync(path.join(workspace, source), path.join(directory, target));
      copied.push(target);
    }
  }
  return copied;
}

function runAfter(commands, workspace, skill) {
  return commands.map((command) => {
    const [program, ...args] = command.map((part) => part.replace('{package}', `.claude/skills/${skill}`));
    const run = spawnSync(program === 'node' ? process.execPath : program, args, {
      cwd: workspace,
      encoding: 'utf8',
      timeout: 600000,
    });
    const last = (text = '') => text.trim().split('\n').at(-1) ?? '';
    // A command's result line is its last line of standard output; its findings go to standard error.
    return {
      command: command.join(' '),
      status: run.status,
      summary: last(run.stdout) || last(run.stderr),
      output: `${run.stdout}${run.stderr}`.trim(),
    };
  });
}

// One run: a fresh project with the package and the source, then a fresh folder with only what the reviewer may see.
function scenarioProvider({ item, config, agent, env, base }) {
  let count = 0;
  return {
    id: () => `scenario-${agent}`,
    label: `${agent}-current`,
    async callApi(prompt, context, options) {
      const run = path.join(base, `${context.vars.case_id}-${++count}`);
      const workspace = installSkill(item, undefined, path.join(run, 'work'));
      writeFileSync(path.join(workspace, config.input_file), context.vars.input);
      const generator = await loadApiProvider(
        ...providerArgs(
          agentProvider(agent, { skill: item.name, directory: workspace, label: 'generate', env, access: 'write' }),
        ),
      );
      const generated = await generator.callApi(prompt, undefined, options);
      const after = runAfter(config.after ?? [], workspace, item.name);
      const reviewDirectory = path.join(run, 'review');
      const shown = prepareReview(workspace, config.review.files, reviewDirectory);
      const reviewer = await loadApiProvider(
        ...providerArgs(agentProvider(agent, { directory: reviewDirectory, label: 'review', env })),
      );
      const review = await reviewer.callApi(config.reviewPrompt, undefined, options);
      const details = {
        run,
        generation_error: generated.error ? 'Generation failed.' : undefined,
        review_error: review.error ? 'Review failed.' : undefined,
        after: after.map(({ command, status, summary }) => ({ command, status, summary })),
        reviewed: shown,
      };
      writeFileSync(path.join(run, 'review.md'), review.output ?? '');
      writeFileSync(path.join(run, 'after.txt'), after.map((a) => `$ ${a.command}\n${a.output}`).join('\n\n'));
      writeFileSync(path.join(run, 'details.json'), `${JSON.stringify(details, null, 2)}\n`);
      return {
        output: review.output ?? '',
        error: generated.error || review.error ? 'Generation or review failed.' : undefined,
        cost: (generated.cost ?? 0) + (review.cost ?? 0),
        metadata: { details },
      };
    },
  };
}

const providerArgs = ({ id, label, config }) => [id, { options: { label, config } }];
const loadApiProvider = async (...args) => (await import('promptfoo')).default.loadApiProvider(...args);

// A fresh run generates a seed. A reference review only reads the frozen
// image. Both go through the same context-free, rate-limited image review.
function seedScenarioProvider({ item, config, env, evalConfig, base, reference }) {
  let count = 0;
  return {
    id: () =>
      `nvidia-seed:${createHash('sha256')
        .update(JSON.stringify({ nvidia: evalConfig.nvidia, config: config.nvidia, cases: config.cases, reference }))
        .digest('hex')}`,
    async callApi(_prompt, context, options) {
      const run = path.join(base, `${context.vars.case_id}-${++count}`);
      const workspace = installSkill(item, undefined, path.join(run, 'work'));
      writeFileSync(path.join(workspace, config.input_file), context.vars.input);
      const scenario = config.cases.find((c) => c.id === context.vars.case_id);
      if (reference) {
        if (!scenario.reference) throw new Error('Missing reference image for ' + scenario.id);
        return review(scenario.reference);
      }
      const setup = runAfter(config.nvidia.schema, workspace, item.name);
      if (setup.some((step) => step.status !== 0)) return { error: 'Seed schema command failed.' };
      const definition = modelProvider(env, 'nvidia', evalConfig.nvidia.generation);
      const generator = limitedProvider(await loadApiProvider(...providerArgs(definition)), sharedNvidiaLimiter(env));
      const prompt = `${config.nvidia.prompt}\n\nSchema:\n${setup.map((s) => s.output).join('\n')}\n\nScenario:\n${context.vars.input}`;
      let feedback = '';
      let generated;
      let validation = [];
      let valid = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        console.log(`NVIDIA seed attempt ${attempt + 1}/3 for ${context.vars.case_id}.`);
        generated = await generator.callApi(`${prompt}\n${feedback}`, undefined, options);
        if (generated.error) return { error: 'NVIDIA seed generation failed.', metadata: { run } };
        writeFileSync(path.join(run, `seed-response-${attempt + 1}.txt`), String(generated.output ?? ''));
        try {
          const text = String(generated.output ?? '')
            .replace(/^```(?:json)?\s*|\s*```$/g, '')
            .trim();
          const spec = JSON.parse(text);
          if (!Array.isArray(spec.nodes) || !spec.nodes.length || !Array.isArray(spec.edges) || !spec.edges.length)
            throw new Error('A nonempty nodes and edges array is required at the top level.');
          writeFileSync(path.join(workspace, config.nvidia.seed), `${JSON.stringify(spec, null, 2)}\n`);
          validation = runAfter(config.nvidia.validate, workspace, item.name);
          writeFileSync(path.join(run, `validation-${attempt + 1}.txt`), validation.map((s) => s.output).join('\n'));
          if (
            validation.every(
              (step) =>
                step.status === 0 &&
                (!config.nvidia.require_clean_validation || JSON.parse(step.output).warnings.length === 0),
            )
          ) {
            valid = true;
            break;
          }
          if (validation.every((step) => step.status === 0)) validation[0].status = 1;
          feedback = `Previous seed:\n${text}\nCorrect these validation errors and return the complete JSON seed:\n${validation.map((s) => s.output).join('\n')}`;
        } catch (error) {
          feedback = `Return a complete JSON object: ${error.message}`;
        }
      }
      if (!valid) {
        writeFileSync(path.join(run, 'seed-response.txt'), String(generated?.output ?? ''));
        return { error: 'NVIDIA did not produce a valid seed in three attempts.', metadata: { run, feedback } };
      }
      const after = runAfter(config.nvidia.after, workspace, item.name);
      writeFileSync(path.join(run, 'after.txt'), after.map((a) => `$ ${a.command}\n${a.output}`).join('\n\n'));
      if (after.some((step) => step.status !== 0))
        return { error: 'Seed compilation or rendering failed.', metadata: { run } };
      return review(path.join(workspace, config.nvidia.image));

      async function review(image) {
        const judge = createConfiguredVisionJudge({ env, evalConfig });
        const claims = scenario.claims;
        let output;
        try {
          output = await judge.reviewImage(config.reviewPrompt, context.vars.input, image);
        } catch (error) {
          writeFileSync(path.join(run, 'review-error.txt'), error.message);
          return { error: 'NVIDIA image review failed.', metadata: { run } };
        }
        writeFileSync(path.join(run, 'review.md'), output);
        if (claims?.length) {
          const check = await judge.callApi('', { vars: { image_path: image, claims } });
          if (check.error) return { error: 'NVIDIA image check failed.', metadata: { run, reason: check.error } };
          writeFileSync(path.join(run, 'review.json'), check.output);
          const grade = gradeJudgement(check.output, claims);
          if (!grade.pass) return { error: grade.reason, metadata: { run } };
        }
        return {
          output,
          metadata: {
            run,
            generator: reference ? null : evalConfig.nvidia.generation.model,
            reference,
            judge: evalConfig.nvidia.judge.model,
          },
        };
      }
    },
  };
}

export function gradeScenario(output, { pattern, baseline, tolerance }) {
  const score = scoreOf(output, pattern);
  if (score === null) return { pass: false, score: 0, reason: 'The review gave no score.' };
  // The owner judges a comparison; a low score is reported, not failed.
  const reference = baseline?.length ? baseline.reduce((a, b) => a + b, 0) / baseline.length : null;
  return {
    pass: true,
    score: score / 10,
    reason:
      reference === null ? `Score ${score}.` : `Score ${score}; baseline mean ${reference}, tolerance ${tolerance}.`,
  };
}

// Per case: the mean of this run's scores beside the baseline mean.
export function summarize(results, config) {
  return config.cases
    .map(({ id, baseline }) => {
      const scores = results.filter((r) => r.case_id === id && r.success).map((r) => Math.round(r.score * 100) / 10);
      const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
      const now = scores.length ? mean(scores).toFixed(2) : 'none';
      if (!baseline) return `${id}: ${scores.join(', ') || 'no score'} (mean ${now})`;
      const reference = mean(baseline);
      const below = scores.length && mean(scores) < reference - config.tolerance ? '; below the baseline' : '';
      return `${id}: ${scores.join(', ') || 'no score'} (mean ${now}); baseline ${baseline.join(', ')} (mean ${reference.toFixed(2)})${below}`;
    })
    .join('\n');
}

export async function createSuite({ mode, env = {}, options = {}, evalConfig }) {
  const { skill, agent = 'claude' } = options;
  if (!skill) throw new Error('Name the skill: --skill <name>.');
  if (!['claude', 'codex', 'nvidia'].includes(agent)) throw new Error('Agent must be claude, codex or nvidia.');
  const item = packages().find(({ name }) => name === skill);
  if (!item) throw new Error(`Unknown skill: ${skill}.`);
  const all = readScenarios(skill);
  if (agent === 'nvidia' && !all.nvidia) throw new Error(`No NVIDIA seed configuration for ${skill}.`);
  const reference = agent === 'nvidia' && options.baseline;
  if (reference && (reference !== all.baselineRef || !all.nvidia.reference))
    throw new Error('Reference reviews require the configured baseline commit and image template.');
  // A case marked optIn, such as an example for a README, runs only when named with --case; it never joins a regression.
  const config = { ...all, cases: all.cases.filter((c) => !c.optIn || options.case === c.id) };
  const tests = config.cases.map((c) => ({
    description: c.id,
    options: { disableVarExpansion: true },
    vars: { case_id: c.id, input: c.input },
    assert: [
      {
        type: 'javascript',
        value: (output) =>
          gradeScenario(output, {
            pattern: config.review.score,
            baseline: c.baseline,
            tolerance: config.tolerance,
          }),
      },
    ],
  }));
  const prompts = [{ label: 'scenario', raw: config.prompt }];
  const note = reference
    ? `NVIDIA review of saved reference images at ${reference} only. No seed generated.\n`
    : agent === 'nvidia'
      ? 'NVIDIA seed and image review (different models from historical runs).\n'
      : '';
  const summary = (results) => note + summarize(results, config);
  if (mode === 'fixture') {
    return {
      description: `${skill} scenario checks: synthetic replay, no agent ran.`,
      prompts,
      providers: [async () => ({ output: 'Synthetic review.\nSCORE: 7' })],
      tests,
      summary,
      unitTimeoutMs: SCENARIO_UNIT_TIMEOUT_MS,
    };
  }
  mkdirSync(path.join(root, 'evals/.local'), { recursive: true });
  const base = mkdtempSync(path.join(root, 'evals/.local', `scenario-${skill}-`));
  return {
    description: reference
      ? `${skill} NVIDIA reference review at ${reference}. Outputs: ${base}`
      : `${skill} clean scenario runs with ${agent}, reviewed without context. Outputs: ${base}`,
    prompts,
    providers: [
      agent === 'nvidia'
        ? seedScenarioProvider({ item, config, env, evalConfig, base, reference })
        : scenarioProvider({ item, config, agent, env, base }),
    ],
    tests,
    summary,
    unitTimeoutMs: SCENARIO_UNIT_TIMEOUT_MS,
  };
}
