import { readFile } from 'node:fs/promises';

// Generates the AI-flavored input A for each human reference 0 in references.json, without the skill.
// Run once: npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/generate-a.mjs --prompt from-facts
// Freeze each output in cases.json with the run id; do not regenerate A for a case that already has one.
// `polish` and `own-words` (2026-12-12) gave A nearly identical to 0: the model copies wording it sees.
// `from-facts` (owner choice, 2026-12-12) gives only a neutral fact list, the genre and the situation, never 0's wording.
const KEEP = 'Keep every fact, number, condition, qualifier and opinion. Add no new facts. Return only the text.';
const fromFacts = ({ genre, situation, facts }) =>
  `Write the following. Genre: ${genre} Situation: ${situation} Cover these points, in the order you think best:\n${facts.map((fact) => `- ${fact}`).join('\n')}\n${KEEP}`;
export const INSTRUCTIONS = {
  polish: `Rewrite the text below as polished, professional technical writing for the same readers. ${KEEP}`,
  'own-words': `Below are notes from an engineer. Write the same content as your own answer for the same readers, in your usual style. ${KEEP}`,
  'from-facts': fromFacts,
};

export async function createSuite({ mode }) {
  const references = JSON.parse(await readFile(new URL('./references.json', import.meta.url), 'utf8'));
  return {
    description: 'tech-humanizer: generate input A from human reference 0 with the generation model and no skill.',
    prompts: Object.entries(INSTRUCTIONS).map(([label, instruction]) => ({
      label,
      raw: label,
      function: ({ vars }) =>
        JSON.stringify([
          { role: 'system', content: 'You are a helpful assistant.' },
          {
            role: 'user',
            content: typeof instruction === 'function' ? instruction(vars) : `${instruction}\n\n${vars.text}`,
          },
        ]),
    })),
    providers: mode === 'fixture' ? [async (_prompt, context) => ({ output: context.vars.text })] : [],
    tests: references.map((reference) => ({
      description: reference.id,
      options: { disableVarExpansion: true },
      vars: {
        case_id: reference.id,
        text: reference.text,
        genre: reference.genre,
        situation: reference.situation,
        facts: reference.facts,
      },
      assert: [{ type: 'javascript', value: (output) => output.trim().length > 0, metric: 'nonempty' }],
    })),
  };
}
