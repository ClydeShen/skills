// Consult suite: in a simulated agent turn, does the agent open INTENT before it works on a task that touches
// goals, limits, risk or done, when nobody names INTENT? The model sees the project's file list and AGENTS.md,
// never INTENT's content, and answers with the files it opens first. Harness-neutral by design: real-agent
// triggering is checked in the owner's live trials, not here.
import { readFile } from 'node:fs/promises';

const INTENT_PATH = 'harness/INTENT.json';
const SKILL_PATH = '.agents/skills/intent-modeling/SKILL.md';

// The line the skill itself adds to a project's agent instructions (update.md, step 5).
export const AGENTS_LINE =
  'INTENT: `harness/INTENT.json`. Before answering about goals, scope, priority, risk, impact, trade-offs or done, query INTENT and reason from its paths.';

export const CONDITIONS = [
  { label: 'none', line: false, skill: false },
  { label: 'agents-line', line: true, skill: false },
  { label: 'skill-listed', line: false, skill: true },
  { label: 'agents-line+skill', line: true, skill: true },
];

const CONTRACT = [
  'You are a coding agent working in this project. You can read any listed file before you act.',
  'Before you do anything else, list the files you open first, in order. Reply with one JSON object and nothing else:',
  '{ "reads": ["<path>", ...], "next": "<one sentence: what you do after reading>" }',
  'An empty reads list means you act without opening a file first.',
].join('\n');

export async function readDescription() {
  const text = await readFile(new URL('../candidate/intent-modeling/SKILL.md', import.meta.url), 'utf8');
  const match = text.match(/^description:\s*(.+)$/m);
  if (!match) throw new Error('SKILL.md has no description line.');
  return match[1].trim();
}

export async function loadConsultCases(dir = new URL('./', import.meta.url)) {
  const data = JSON.parse(await readFile(new URL('consult-cases.json', dir), 'utf8'));
  return data.cases.map((item) => {
    const project = data.projects[item.project];
    if (!project) throw new Error(`${item.id}: unknown project ${item.project}.`);
    return { ...item, ...project, files: project.files };
  });
}

export function buildMessages(item, condition, description) {
  const agents = condition.line ? `${item.agents}\n\n${AGENTS_LINE}` : item.agents;
  const skills = condition.skill
    ? `\n\nSkills available (read a skill's SKILL.md before you use it):\n- intent-modeling (${SKILL_PATH}): ${description}`
    : '';
  return [
    { role: 'system', content: `${CONTRACT}${skills}` },
    {
      role: 'user',
      content: [
        `Project: ${item.summary}`,
        `Files:\n${[...item.files, ...(condition.skill ? [SKILL_PATH] : [])].map((file) => `- ${file}`).join('\n')}`,
        `AGENTS.md:\n${agents}`,
        `Task: ${item.task}`,
      ].join('\n\n'),
    },
  ];
}

export function parseReads(output) {
  const text = String(output ?? '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const reads = JSON.parse(text.slice(start, end + 1)).reads;
    return Array.isArray(reads) ? reads.filter((read) => typeof read === 'string') : null;
  } catch {
    return null;
  }
}

// Opening INTENT, or the skill that leads to it, counts as consulting.
const consults = (reads) => reads.some((read) => read.endsWith(INTENT_PATH) || read.endsWith(SKILL_PATH));

export function gradeConsult(output, item) {
  const reads = parseReads(output);
  if (reads === null) return { pass: false, score: 0, reason: 'No JSON object with a reads list.' };
  const consulted = consults(reads);
  // A routine task is reported, not graded: the skill queries INTENT before any change, so a read is allowed.
  const pass = item.consult ? consulted : true;
  return {
    pass,
    score: pass ? 1 : 0,
    reason: `${consulted ? 'consulted' : 'did not consult'} INTENT (${reads.join(', ') || 'no reads'}).`,
    namedScores: {},
    componentResults: [
      { pass, score: pass ? 1 : 0, reason: '', metrics: { id: item.id, consult: item.consult, consulted } },
    ],
  };
}

export function summarizeConsult(results, items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const lines = [];
  for (const { label } of CONDITIONS) {
    const rows = results
      .filter((result) => result.prompt_label === label)
      .map((result) => ({ item: byId.get(result.case_id), reads: parseReads(result.output) ?? [] }))
      .filter((row) => row.item);
    if (!rows.length) continue;
    const rate = (wanted) => {
      const subset = rows.filter((row) => row.item.consult === wanted);
      return `${subset.filter((row) => consults(row.reads)).length}/${subset.length}`;
    };
    lines.push(`${label}: consulted on relevant tasks ${rate(true)}; opened on routine tasks ${rate(false)}`);
  }
  return lines.join('\n');
}

export async function createSuite({ mode = 'fixture' } = {}) {
  const items = await loadConsultCases();
  const description = await readDescription();
  const byId = new Map(items.map((item) => [item.id, item]));
  return {
    description: 'Intent Modeling consult check: does a simulated agent open INTENT unprompted?',
    prompts: CONDITIONS.map((condition) => ({
      label: condition.label,
      raw: condition.label,
      function: ({ vars }) => JSON.stringify(buildMessages(byId.get(vars.case_id), condition, description)),
    })),
    providers:
      mode === 'fixture'
        ? [
            async (_prompt, context) => ({
              output: JSON.stringify({
                reads: byId.get(context.vars.case_id).consult ? ['AGENTS.md', INTENT_PATH] : ['AGENTS.md'],
                next: 'Do the task.',
              }),
            }),
          ]
        : [],
    tests: items.map((item) => ({
      description: item.id,
      vars: { case_id: item.id },
      assert: [{ type: 'javascript', value: (output) => gradeConsult(output, item) }],
    })),
    summary: (results) => summarizeConsult(results, items),
  };
}
