import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { agentProvider } from './agents.mjs';
import {
  createSuite,
  gradeScenario,
  inputOf,
  readScenarios,
  scoreOf,
  seedValidationPasses,
  summarize,
} from './scenario-suite.mjs';

test('scenario cases read their source, baseline scores and reviewer prompt', () => {
  const config = readScenarios('architecture-diagram');
  assert.equal(new Set(config.cases.map((c) => c.id)).size, config.cases.length);
  assert.ok(config.cases.every((c) => c.input.trim()));
  assert.ok(config.cases.filter((c) => !c.optIn).every((c) => c.baseline?.length));
  assert.match(config.reviewPrompt, /SCORE:/);
  assert.equal(config.tolerance, 0.5);
  // A quoted case gets only the source's block quote, not the expected findings beside it.
  const quoted = config.cases.find((c) => c.id === 'cross-cloud-private-api');
  assert.doesNotMatch(quoted.input, /Natural errors|Recommendation/);
  assert.throws(() => readScenarios('absent'), /No scenarios for absent/);
});

test('NVIDIA seed mode keeps image claims separate from the scored baseline rubric', async () => {
  const config = readScenarios('architecture-diagram');
  assert.ok(config.nvidia.schema.length && config.nvidia.validate.length && config.nvidia.after.length);
  const claims = config.cases.find((item) => item.id === 'aws-online-store').claims;
  assert.ok(claims.some((claim) => claim.expect === 'not_drawn'));
  const suite = await createSuite({ mode: 'fixture', options: { skill: 'architecture-diagram', agent: 'nvidia' } });
  const grade = suite.tests.find((item) => item.vars.case_id === 'aws-online-store').assert[0].value;
  assert.equal(grade('Image review.\nSCORE: 7.5').score, 0.75);
  assert.equal(grade(JSON.stringify({ runs_ok: 3 })).pass, false);
  assert.match(suite.summary([]), /different models/);
  const options = { skill: 'architecture-diagram', agent: 'nvidia', baseline: config.baselineRef };
  const reference = await createSuite({ mode: 'fixture', options });
  assert.match(reference.summary([]), /reference images.*No seed generated/);
  await assert.rejects(
    createSuite({ mode: 'fixture', options: { ...options, baseline: 'wrong' } }),
    /configured baseline/,
  );
});

test('configured seed validation rejects warnings, invalid output and missing validation', () => {
  const warnings = [{ status: 0, output: JSON.stringify({ warnings: ['overlap'] }) }];
  assert.equal(seedValidationPasses(warnings, true), false);
  assert.equal(seedValidationPasses([{ status: 0, output: '{invalid' }], true), false);
  assert.equal(seedValidationPasses([], true), false);
  assert.equal(seedValidationPasses([{ status: 0, output: JSON.stringify({ ok: false, warnings: [] }) }], true), false);
  assert.equal(
    seedValidationPasses([{ status: 0, output: JSON.stringify({ errors: ['bad'], warnings: [] }) }], true),
    false,
  );
  assert.equal(seedValidationPasses([{ status: 1, output: JSON.stringify({ warnings: [] }) }], true), false);
  assert.equal(seedValidationPasses([{ status: 0, output: JSON.stringify({ warnings: [] }) }], true), true);
  assert.equal(seedValidationPasses(warnings, false), true);
});

test('local-only scenario mode has no visual score assertion or NVIDIA review', async () => {
  const options = { skill: 'architecture-diagram', agent: 'local' };
  const suite = await createSuite({
    mode: 'fixture',
    options,
    env: { EVAL_LOCAL_ONLY: 'true', EVAL_MODEL: 'seed-model' },
  });
  assert.equal(
    suite.tests.every((item) => item.assert.length === 0),
    true,
  );
  assert.match(suite.description, /local-only development/i);
  assert.match(suite.summary([]), /visual quality was not judged/i);
  await assert.rejects(
    createSuite({
      mode: 'fixture',
      options: { skill: 'architecture-diagram', agent: 'nvidia' },
      env: { EVAL_LOCAL_ONLY: 'true' },
    }),
    /EVAL_LOCAL_ONLY=true requires --agent local/,
  );
  await assert.rejects(
    createSuite({ mode: 'fixture', options: { ...options, baseline: 'main' } }),
    /require --agent nvidia/,
  );
  const fingerprint = (env) => createSuite({ mode: 'model', options, env: { EVAL_LOCAL_ONLY: 'true', ...env } });
  const first = await fingerprint({
    EVAL_MODEL: 'seed',
    EVAL_API_BASE_URL: 'http://localhost/v1',
    EVAL_MAX_TOKENS: '2048',
  });
  const changed = await fingerprint({
    EVAL_MODEL: 'seed',
    EVAL_API_BASE_URL: 'http://localhost/v1',
    EVAL_MAX_TOKENS: '4096',
  });
  assert.notEqual(first.providers[0].id(), changed.providers[0].id());
});

test('a block-quote source keeps only the quoted lines', () => {
  assert.equal(inputOf('# Title\n> one\n>\n> two\nafter'), '# Title\n> one\n>\n> two\nafter');
  assert.equal(inputOf('# Title\n> one\n>\n> two\nafter', 'quoted'), 'one\n\ntwo');
  assert.throws(() => inputOf('x', 'other'), /Unknown input mode/);
});

test('a review score is read from its last line; a low score is reported, never failed', () => {
  const pattern = 'SCORE:\\s*([0-9.]+)\\s*$';
  assert.equal(scoreOf('Notes\nSCORE: 6.5', pattern), 6.5);
  assert.equal(scoreOf('No score here', pattern), null);
  assert.deepEqual(gradeScenario('Text', { pattern, baseline: [7], tolerance: 0.5 }), {
    pass: false,
    score: 0,
    reason: 'The review gave no score.',
  });
  const low = gradeScenario('SCORE: 3', { pattern, baseline: [7], tolerance: 0.5 });
  assert.equal(low.pass, true);
  assert.equal(low.score, 0.3);
  const failedClaim = gradeScenario('SCORE: 7\n\nIMAGE CLAIM CHECK FAILED: critical claim missing', {
    pattern,
    baseline: [7],
    tolerance: 0.5,
  });
  assert.equal(failedClaim.pass, false);
  assert.equal(failedClaim.score, 0.7);
  assert.match(failedClaim.reason, /critical claim missing/);
});

test('the summary puts each case beside its baseline and marks a mean below the tolerance', () => {
  const config = {
    tolerance: 0.5,
    review: { score: 'SCORE:\\s*([0-9.]+)\\s*$' },
    cases: [
      { id: 'kept', baseline: [7] },
      { id: 'dropped', baseline: [7.5] },
      { id: 'new', baseline: null },
    ],
  };
  const results = [
    { case_id: 'kept', success: true, score: 0.7 },
    { case_id: 'kept', success: true, score: 0.65 },
    { case_id: 'dropped', success: true, score: 0.65 },
    { case_id: 'dropped', success: false, score: 0 },
  ];
  const lines = summarize(results, config).split('\n');
  assert.equal(lines[0], 'kept: 7, 6.5 (mean 6.75); baseline 7 (mean 7.00)');
  assert.equal(lines[1], 'dropped: 6.5 (mean 6.50); baseline 7.5 (mean 7.50); below the baseline');
  assert.equal(lines[2], 'new: no score (mean none)');
  const failedClaimLine = summarize(
    [{ case_id: 'kept', success: false, output: 'SCORE: 7\n\nIMAGE CLAIM CHECK FAILED: missing critical claim' }],
    { ...config, cases: [{ id: 'kept', baseline: [7] }], review: { score: 'SCORE:\\s*([0-9.]+)\\s*$' } },
  );
  assert.match(failedClaimLine, /kept: 7 \(mean 7\.00\).*1 image claim check\(s\) failed/);
});

test('the generating agent may write and run scripts; the reviewer reads only and loads no skill', () => {
  const writer = agentProvider('claude', { skill: 'a', directory: '/tmp/a', label: 'w', env: {}, access: 'write' });
  assert.ok(writer.config.append_allowed_tools.includes('Write'));
  assert.ok(writer.config.append_allowed_tools.includes('Bash'));
  assert.deepEqual(writer.config.setting_sources, ['project']);
  assert.equal(writer.config.env.CLAUDE_CODE_DISABLE_BACKGROUND_TASKS, '1');
  const reviewer = agentProvider('claude', { directory: '/tmp/r', label: 'r', env: {} });
  assert.deepEqual(reviewer.config.setting_sources, []);
  assert.equal(reviewer.config.skills, undefined);
  assert.ok(!reviewer.config.append_allowed_tools.includes('Write'));
  assert.equal(
    agentProvider('codex', { directory: '/tmp/a', label: 'c', env: {}, access: 'write' }).config.sandbox_mode,
    'workspace-write',
  );
  assert.throws(
    () => agentProvider('claude', { directory: '/tmp/a', label: 'x', env: {}, access: 'admin' }),
    /Access must be/,
  );
});

test('suite options are validated, and synthetic replay grades and summarizes without an agent', async () => {
  await assert.rejects(createSuite({ mode: 'fixture', options: {} }), /Name the skill/);
  await assert.rejects(
    createSuite({ mode: 'fixture', options: { skill: 'architecture-diagram', agent: 'all' } }),
    /Agent must be/,
  );
  const run = spawnSync(
    process.execPath,
    ['evals/run.mjs', '--suite', 'evals/scenario-suite.mjs', '--skill', 'architecture-diagram'],
    { encoding: 'utf8' },
  );
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /4\/4 checks passed/);
  assert.match(run.stdout, /azure-document-qa: 7 \(mean 7\.00\); baseline 7\.5 \(mean 7\.50\)/);
});

test('an opt-in case such as a README example runs only when named, and never joins a regression', async () => {
  const optIn = readScenarios('architecture-diagram').cases.filter((c) => c.optIn);
  assert.ok(optIn.length >= 1);
  assert.ok(optIn.every((c) => c.baseline === null));
  const ids = async (options) =>
    (await createSuite({ mode: 'fixture', options: { skill: 'architecture-diagram', ...options } })).tests.map(
      (t) => t.description,
    );
  const regression = await ids({});
  for (const c of optIn) assert.ok(!regression.includes(c.id), c.id);
  assert.equal(regression.length, 4);
  assert.deepEqual(await ids({ case: optIn[0].id }), [...regression, optIn[0].id]);
});

test('a scenario unit has a wall-clock limit, so a hung agent ends as a timeout', async () => {
  const suite = await createSuite({ mode: 'fixture', options: { skill: 'architecture-diagram' } });
  assert.equal(suite.unitTimeoutMs, 30 * 60_000);
});
