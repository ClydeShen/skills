import { readdir, readFile } from 'node:fs/promises';

const isText = (value) => typeof value === 'string' && value.trim() !== '';

// Returns the first JSON object in the answer. Text or a fence around it is a format slip, not a wrong decision.
export function readObject(output) {
  if (typeof output !== 'string') return output;
  for (let start = output.indexOf('{'); start >= 0; start = output.indexOf('{', start + 1))
    for (let end = output.indexOf('}', start); end >= 0; end = output.indexOf('}', end + 1))
      try {
        return JSON.parse(output.slice(start, end + 1));
      } catch {}
  return undefined;
}

export function gradeChoices(output, fields, expected) {
  const result = readObject(output);
  if (!result || typeof result !== 'object' || Array.isArray(result))
    return { pass: false, score: 0, reason: 'Expected a JSON object.' };
  const errors = [];
  for (const [field, choices] of Object.entries(fields)) {
    const allowed = expected[field] ?? Object.keys(choices);
    if (!allowed.includes(result[field]))
      errors.push(`${field}: expected ${allowed.join(' or ')}, received ${String(result[field])}`);
  }
  if (!isText(result.explanation)) errors.push('explanation is empty.');
  return {
    pass: errors.length === 0,
    score: errors.length ? 0 : 1,
    reason: errors.join('; ') || 'Expected choices found. Review the explanation manually.',
  };
}

export function checkCases(cases, fields) {
  if (new Set(cases.map(({ id }) => id)).size !== cases.length) throw new Error('Case IDs must be unique.');
  for (const { id, request, expected } of cases) {
    if (!isText(id) || !isText(request) || !Object.keys(expected ?? {}).length)
      throw new Error(`Case ${id} needs an ID, a request and an expected choice.`);
    for (const [field, allowed] of Object.entries(expected))
      if (!fields[field] || !allowed.length || !allowed.every((choice) => Object.hasOwn(fields[field], choice)))
        throw new Error(`Case ${id} has an unknown or empty choice for ${field}.`);
  }
  return cases;
}

// Include every Markdown file in the named folders. This tests decisions, not whether the agent loads the right file.
export async function readPackage(directory, folders = ['references']) {
  const source = await readFile(new URL('SKILL.md', directory), 'utf8');
  const parts = [];
  for (const name of folders) {
    const folder = new URL(`${name}/`, directory);
    const files = (await readdir(folder)).filter((file) => file.endsWith('.md')).sort();
    for (const file of files) parts.push(`## ${name}/${file}\n\n${await readFile(new URL(file, folder), 'utf8')}`);
  }
  return [source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ''), ...parts].join('\n\n');
}

export async function createChoiceSuite({ mode, evals, skill, description, fields, cases = 'cases.json', folders }) {
  const caseList = checkCases(JSON.parse(await readFile(new URL(`./${cases}`, evals), 'utf8')), fields);
  const instructions = await readPackage(new URL(`../candidate/${skill}/`, evals), folders);
  const contract = [
    'For this evaluation only, return one JSON object without a code fence. Choose one value for each field:',
    ...Object.entries(fields).map(([field, choices]) => {
      const values = Object.entries(choices).map(([choice, meaning]) => `"${choice}" (${meaning})`);
      return `${field}: ${values.join(', ')}`;
    }),
    'explanation: a short reason for the choices.',
    'The fields describe the next response you would give. Do not claim to use tools or change files. No tools are available.',
  ].join('\n');
  const fixtures = new Map(
    caseList.map(({ id, expected }) => [
      id,
      {
        ...Object.fromEntries(
          Object.entries(fields).map(([field, choices]) => [field, expected[field]?.[0] ?? Object.keys(choices)[0]]),
        ),
        explanation: 'Synthetic replay.',
      },
    ]),
  );
  const prompt = (label, text) => ({
    label,
    raw: label,
    function: ({ vars }) =>
      JSON.stringify([
        { role: 'system', content: `Help the user complete their task.\n${text}\n\n${contract}` },
        { role: 'user', content: vars.request },
      ]),
  });
  return {
    description,
    prompts: [prompt('baseline', ''), prompt('candidate-with-references', instructions)],
    providers:
      mode === 'fixture'
        ? [async (_prompt, context) => ({ output: JSON.stringify(fixtures.get(context.vars.case_id)) })]
        : [],
    tests: caseList.map(({ id, request, expected }) => ({
      description: id,
      vars: { case_id: id, request },
      assert: [{ type: 'javascript', value: (output) => gradeChoices(output, fields, expected) }],
    })),
  };
}
