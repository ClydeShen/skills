import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packages } from '../harness/skill-quality.mjs';
import { agentProvider, installSkill } from './agents.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
// A trigger check is a few read-only turns; a longer unit is hung.
const TRIGGER_UNIT_TIMEOUT_MS = 10 * 60_000;

export function readTriggerCases(skill) {
  const file = path.join(root, 'incubator', skill, 'evals/trigger.json');
  if (!existsSync(file)) throw new Error(`No trigger cases for ${skill}. Add incubator/${skill}/evals/trigger.json.`);
  const { cases } = JSON.parse(readFileSync(file, 'utf8'));
  for (const test of cases) {
    if (!test.id || !test.request || !['trigger', 'skip'].includes(test.expect))
      throw new Error(`Invalid trigger case: ${test.id}`);
  }
  if (!cases.some((test) => test.expect === 'skip'))
    throw new Error('Add a near-miss case: a skill that always triggers would pass otherwise.');
  return cases;
}

// Companions are other skills a near miss belongs to. Each is a stand-in Markdown file kept outside any package, so
// it cannot shadow skill discovery; it becomes a SKILL.md only inside the throwaway project.
export function readCompanions(skill) {
  const directory = path.join(root, 'incubator', skill, 'evals');
  const { companions = [] } = JSON.parse(readFileSync(path.join(directory, 'trigger.json'), 'utf8'));
  return companions.map((relative) => {
    const source = path.join(directory, relative);
    if (!relative.endsWith('.md') || !existsSync(source))
      throw new Error(`Companion ${relative} must be a Markdown file.`);
    return { name: path.basename(relative, '.md'), source };
  });
}

// Each arm is a throwaway project holding one version of the skill and the same companions.
function createArm(item, ref, base, companions) {
  const directory = installSkill(item, ref, path.join(base, ref ?? 'current'));
  for (const { name, source } of companions)
    for (const location of ['.claude/skills', '.agents/skills']) {
      mkdirSync(path.join(directory, location, name), { recursive: true });
      copyFileSync(source, path.join(directory, location, name, 'SKILL.md'));
    }
  return directory;
}

export async function createSuite({ mode, env = {}, options = {} }) {
  const { skill, agent = 'all', baseline } = options;
  if (!skill) throw new Error('Name the skill: --skill <name>.');
  if (!['all', 'claude', 'codex'].includes(agent)) throw new Error('Agent must be all, claude, or codex.');
  const item = packages().find(({ name }) => name === skill);
  if (!item) throw new Error(`Unknown skill: ${skill}.`);
  const cases = readTriggerCases(skill);
  const companions = readCompanions(skill);
  const tests = cases.map((test) => ({
    description: test.id,
    vars: { case_id: test.id, request: test.request, expect: test.expect },
    assert: [{ type: test.expect === 'trigger' ? 'skill-used' : 'not-skill-used', value: skill }],
  }));
  const description = `${skill} trigger checks with real agents. skill-used on Codex is a heuristic; spot check the records.`;
  const prompts = [{ label: 'request', raw: '{{request}}' }];
  if (mode === 'fixture') {
    const provider = async (_prompt, context) => ({
      output: 'synthetic',
      metadata: { skillCalls: context.vars.expect === 'trigger' ? [{ name: skill }] : [] },
    });
    return {
      description: `${skill} trigger checks: synthetic replay, no agent ran.`,
      prompts,
      providers: [provider],
      tests,
      unitTimeoutMs: TRIGGER_UNIT_TIMEOUT_MS,
    };
  }
  const base = mkdtempSync(path.join(os.tmpdir(), 'skill-trigger-'));
  process.once('exit', () => rmSync(base, { recursive: true, force: true }));
  const arms = [
    { label: 'current', directory: createArm(item, undefined, base, companions) },
    ...(baseline ? [{ label: `baseline-${baseline}`, directory: createArm(item, baseline, base, companions) }] : []),
  ];
  const agents = agent === 'all' ? ['claude', 'codex'] : [agent];
  const providers = agents.flatMap((name) =>
    arms.map(({ label, directory }) => agentProvider(name, { skill, directory, label: `${name}-${label}`, env })),
  );
  return { description, prompts, providers, tests, unitTimeoutMs: TRIGGER_UNIT_TIMEOUT_MS };
}
