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

export function seedValidationPasses(validation, requireClean) {
  if (!Array.isArray(validation) || validation.length === 0) return false;
  if (validation.some((step) => step.status !== 0)) return false;
  if (!requireClean) return true;
  return validation.every((step) => {
    try {
      const result = JSON.parse(step.output);
      return (
        result &&
        typeof result === 'object' &&
        !Array.isArray(result) &&
        result.ok !== false &&
        (!('errors' in result) || (Array.isArray(result.errors) && result.errors.length === 0)) &&
        Array.isArray(result.warnings) &&
        result.warnings.length === 0
      );
    } catch {
      return false;
    }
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
function seedScenarioProvider({ item, config, env, evalConfig, base, reference, local = false, localOnly = false }) {
  let count = 0;
  const safeEndpoint = (value) => {
    try {
      const url = new URL(value);
      return `${url.origin}${url.pathname}`;
    } catch {
      return undefined;
    }
  };
  return {
    id: () =>
      `${local ? 'local' : 'nvidia'}-seed:${createHash('sha256')
        .update(
          JSON.stringify({
            localOnly,
            config: config.nvidia,
            cases: config.cases,
            reference,
            nvidia: localOnly ? undefined : evalConfig.nvidia,
            ...(local
              ? {
                  generic: {
                    model: env.EVAL_MODEL,
                    endpoint: safeEndpoint(env.EVAL_API_BASE_URL),
                    temperature: env.EVAL_TEMPERATURE,
                    max_tokens: env.EVAL_MAX_TOKENS,
                    reasoning_effort: env.EVAL_REASONING_EFFORT,
                    enable_thinking: env.EVAL_ENABLE_THINKING,
                  },
                }
              : {}),
          }),
        )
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
      writeFileSync(path.join(run, 'schema.txt'), setup.map((s) => s.output).join('\n'));
      if (setup.some((step) => step.status !== 0))
        return { error: 'Configured seed schema command failed; inspect its output in the local run folder.' };
      // A local model uses the EVAL_* endpoint without the shared NVIDIA rate limit.
      const definition = local
        ? modelProvider(env, 'generic')
        : modelProvider(env, 'nvidia', evalConfig.nvidia.generation);
      const loaded = await loadApiProvider(...providerArgs(definition));
      const generator = local ? loaded : limitedProvider(loaded, sharedNvidiaLimiter(env));
      const prompt = `${config.nvidia.prompt}\n\nSchema:\n${setup.map((s) => s.output).join('\n')}\n\nScenario:\n${context.vars.input}`;
      let feedback = '';
      let generated;
      let validation = [];
      let valid = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        console.log(`${local ? 'Local' : 'NVIDIA'} seed attempt ${attempt + 1}/3 for ${context.vars.case_id}.`);
        generated = await generator.callApi(`${prompt}\n${feedback}`, undefined, options);
        if (generated.error)
          return {
            error: `${local ? 'Local' : 'NVIDIA'} seed generation failed. Check the configured model endpoint and runner output.`,
            metadata: { run },
          };
        writeFileSync(path.join(run, `seed-response-${attempt + 1}.txt`), String(generated.output ?? ''));
        try {
          const text = String(generated.output ?? '')
            .replace(/^```(?:json)?\s*|\s*```$/g, '')
            .trim();
          const spec = JSON.parse(text);
          if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new Error('Expected one JSON object.');
          writeFileSync(path.join(workspace, config.nvidia.seed), `${JSON.stringify(spec, null, 2)}\n`);
          validation = runAfter(config.nvidia.validate, workspace, item.name);
          writeFileSync(path.join(run, `validation-${attempt + 1}.txt`), validation.map((s) => s.output).join('\n'));
          if (seedValidationPasses(validation, config.nvidia.require_clean_validation === true)) {
            valid = true;
            break;
          }
          feedback = `Previous seed:\n${text}\nCorrect these validation errors. Return only the complete JSON object, without reasoning or Markdown:\n${validation.map((s) => s.output).join('\n')}`;
        } catch (error) {
          feedback = `Return a complete JSON object: ${error.message}`;
        }
      }
      if (!valid) {
        writeFileSync(path.join(run, 'seed-response.txt'), String(generated?.output ?? ''));
        return {
          error: `${local ? 'Local' : 'NVIDIA'} seed failed configured validation after three attempts. Inspect validation output and local run folder.`,
          metadata: { run },
        };
      }
      const after = runAfter(config.nvidia.after, workspace, item.name);
      writeFileSync(path.join(run, 'after.txt'), after.map((a) => `$ ${a.command}\n${a.output}`).join('\n\n'));
      if (after.some((step) => step.status !== 0))
        return { error: 'Seed compilation or rendering failed.', metadata: { run } };
      if (localOnly) {
        const output = 'Local seed passed configured validation and after-commands. Visual quality was not judged.';
        writeFileSync(path.join(run, 'local-only.txt'), `${output}\n`);
        return { output, metadata: { run, model: env.EVAL_MODEL, visual_review: 'not run' } };
      }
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
          if (check.error) return { error: 'NVIDIA image check failed.', metadata: { run } };
          writeFileSync(path.join(run, 'review.json'), check.output);
          const grade = gradeJudgement(check.output, claims);
          if (!grade.pass) {
            const claimFailure = `IMAGE CLAIM CHECK FAILED: ${grade.reason}`;
            writeFileSync(path.join(run, 'claim-check-failure.txt'), `${claimFailure}\n`);
            return {
              output: `${output}\n\n${claimFailure}`,
              metadata: { run, claim_check: 'failed', claim_check_reason: grade.reason },
            };
          }
        }
        return {
          output,
          metadata: {
            run,
            generator: reference ? null : local ? env.EVAL_MODEL : evalConfig.nvidia.generation.model,
            reference,
            judge: localOnly ? 'none' : evalConfig.nvidia.judge.model,
          },
        };
      }
    },
  };
}

export function gradeScenario(output, { pattern, baseline, tolerance }) {
  const score = scoreOf(String(output).replace(/\n\nIMAGE CLAIM CHECK FAILED:.*$/s, ''), pattern);
  if (score === null) return { pass: false, score: 0, reason: 'The review gave no score.' };
  const claimFailure = String(output).match(/^IMAGE CLAIM CHECK FAILED: (.+)$/m)?.[1];
  if (claimFailure) return { pass: false, score: score / 10, reason: `Score ${score}; ${claimFailure}` };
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
      const relevant = results.filter((r) => r.case_id === id);
      const failedClaims = relevant.filter((r) =>
        /IMAGE CLAIM CHECK FAILED:/m.test(String(r.response?.output ?? r.output ?? '')),
      ).length;
      const scores = relevant.flatMap((r) => {
        const output = r.response?.output ?? r.output ?? '';
        const parsed = scoreOf(String(output).replace(/\n\nIMAGE CLAIM CHECK FAILED:.*$/s, ''), config.review.score);
        const score = parsed ?? (r.success && Number.isFinite(r.score) ? r.score * 10 : null);
        if (score === null) return [];
        if (!r.success && !/IMAGE CLAIM CHECK FAILED:/m.test(String(output))) return [];
        return [Math.round(score * 10) / 10];
      });
      const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
      const now = scores.length ? mean(scores).toFixed(2) : 'none';
      const claimNote = failedClaims ? `; ${failedClaims} image claim check(s) failed` : '';
      if (!baseline) return `${id}: ${scores.join(', ') || 'no score'} (mean ${now})${claimNote}`;
      const reference = mean(baseline);
      const below = scores.length && mean(scores) < reference - config.tolerance ? '; below the baseline' : '';
      return `${id}: ${scores.join(', ') || 'no score'} (mean ${now}); baseline ${baseline.join(', ')} (mean ${reference.toFixed(2)})${below}${claimNote}`;
    })
    .join('\n');
}

export async function createSuite({ mode, env = {}, options = {}, evalConfig }) {
  const { skill, agent = 'claude' } = options;
  if (!skill) throw new Error('Name the skill: --skill <name>.');
  if (!['claude', 'codex', 'nvidia', 'local'].includes(agent))
    throw new Error('Agent must be claude, codex, nvidia or local.');
  const localOnly = env.EVAL_LOCAL_ONLY === 'true';
  if (localOnly && agent !== 'local') throw new Error('EVAL_LOCAL_ONLY=true requires --agent local.');
  if (agent === 'local' && options.baseline) throw new Error('--baseline reference reviews require --agent nvidia.');
  const item = packages().find(({ name }) => name === skill);
  if (!item) throw new Error(`Unknown skill: ${skill}.`);
  const all = readScenarios(skill);
  if (['nvidia', 'local'].includes(agent) && !all.nvidia) throw new Error(`No NVIDIA seed configuration for ${skill}.`);
  const reference = agent === 'nvidia' && options.baseline;
  if (reference && (reference !== all.baselineRef || !all.nvidia.reference))
    throw new Error('Reference reviews require the configured baseline commit and image template.');
  // A case marked optIn, such as an example for a README, runs only when named with --case; it never joins a regression.
  const config = { ...all, cases: all.cases.filter((c) => !c.optIn || options.case === c.id) };
  const tests = config.cases.map((c) => ({
    description: c.id,
    options: { disableVarExpansion: true },
    vars: { case_id: c.id, input: c.input },
    assert: localOnly
      ? []
      : [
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
      : localOnly
        ? 'Local-only development run: configured validation and after-commands run; visual quality was not judged.\n'
        : agent === 'local'
          ? `Local model seed (${env.EVAL_MODEL}) with NVIDIA image review.\n`
          : '';
  const summary = (results) => note + summarize(results, config);
  if (mode === 'fixture') {
    return {
      description: `${skill} scenario checks: synthetic replay, no agent ran.${localOnly ? ' Local-only development mode.' : ''}`,
      prompts,
      providers: [async () => ({ output: 'Synthetic review.\nSCORE: 7' })],
      tests,
      summary: localOnly ? () => note.trim() : summary,
      unitTimeoutMs: SCENARIO_UNIT_TIMEOUT_MS,
    };
  }
  mkdirSync(path.join(root, 'evals/.local'), { recursive: true });
  const base = mkdtempSync(path.join(root, 'evals/.local', `scenario-${skill}-`));
  return {
    description: localOnly
      ? `${skill} local-only development runs; configured validation and after-commands only. Visual quality is not judged. Outputs: ${base}`
      : reference
        ? `${skill} NVIDIA reference review at ${reference}. Outputs: ${base}`
        : `${skill} clean scenario runs with ${agent}, reviewed without context. Outputs: ${base}`,
    prompts,
    providers: [
      agent === 'nvidia' || agent === 'local'
        ? seedScenarioProvider({ item, config, env, evalConfig, base, reference, local: agent === 'local', localOnly })
        : scenarioProvider({ item, config, agent, env, base }),
    ],
    tests,
    summary: localOnly ? () => `${note.trim()}` : summary,
    unitTimeoutMs: SCENARIO_UNIT_TIMEOUT_MS,
  };
}
