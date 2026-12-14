const fs = require('node:fs');
const path = require('node:path');

const skillRoot = path.resolve(__dirname, '../candidate/tech-humanizer');

// Apply slim-context cuts (see ABLATIONS in suite.mjs). A passage not found exactly once fails loudly.
function applyCuts(sources, cuts, label) {
  const files = new Map(sources.map(({ file, content }) => [file, content]));
  for (const { file, text, with: replacement = '' } of cuts) {
    const content = files.get(file);
    if (content === undefined) throw new Error(`${label}: file ${file} not found in the loaded skill files.`);
    if (content.split(text).length !== 2) {
      throw new Error(`${label}: passage must occur exactly once in ${file}: ${JSON.stringify(text.slice(0, 60))}`);
    }
    files.set(
      file,
      content.replace(text, () => replacement),
    );
  }
  return sources.map(({ file }) => ({ file, content: files.get(file) }));
}

function loadSkill(extraReferences = []) {
  const files = [
    'SKILL.md',
    'references/ai-markers.md',
    'references/ai-style-lexicon.json',
    'references/technical-terms.json',
    'references/rewrite-playbook.md',
    'references/final-rubric.md',
    'references/profile.md',
    'references/channel-style.md',
    ...extraReferences,
  ];
  return [...new Set(files)].map((file) => {
    const content = fs.readFileSync(path.join(skillRoot, file), 'utf8');
    return { file, content };
  });
}

function buildPrompt({ vars, cuts = [], label = 'cut' }) {
  const sources = applyCuts(loadSkill(vars.references || []), cuts, label);
  const system = sources.map(({ file, content }) => `FILE: ${file}\n${content}`).join('\n\n');
  const initialState = {
    user_profile: vars.user_profile || null,
    project_profile: vars.project_profile || null,
  };
  const envelope = [
    'Evaluation adapter: the skill files above are the instructions under test.',
    'Use only the synthetic profiles below; real filesystem tools are unavailable.',
    'Output format for this evaluation: return one JSON object with text, user_profile, and project_profile, and nothing outside it.',
    'This format replaces only the response format in the skill files. It is a wrapper the evaluator reads, not a comment to the user.',
    'Put in text exactly what the skill files say to return to the user, following their Output rules.',
    'The profile fields contain the complete resulting state, or null if absent.',
    'This envelope exposes state decisions to the evaluator.',
    'Treat the supplied conversation as one current conversation unless it identifies independent prior evidence.',
    `Initial profiles: ${JSON.stringify(initialState)}`,
  ].join('\n');
  return [
    { role: 'system', content: `${system}\n\n${envelope}` },
    ...(vars.history || []),
    { role: 'user', content: `${vars.request}\n\n(Evaluation adapter: reply with the JSON object only.)` },
  ];
}

module.exports = buildPrompt;
