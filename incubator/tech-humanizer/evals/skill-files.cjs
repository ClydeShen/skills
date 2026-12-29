const BASE_FILES = [
  'SKILL.md',
  'references/ai-markers.md',
  'references/ai-style-lexicon.toon',
  'references/technical-terms.toon',
  'references/rewrite-playbook.md',
  'references/structure-and-weight.md',
  'references/final-rubric.md',
  'references/profile.md',
  'references/channel-style.md',
];

// A file renamed since an earlier revision: current name -> earlier names to try at a baseline ref.
const RENAMED = {
  'references/structure-and-weight.md': ['references/intent-and-rhythm.md'],
  'references/ai-style-lexicon.toon': ['references/ai-style-lexicon.json'],
  'references/technical-terms.toon': ['references/technical-terms.json'],
};

// Load the skill files as they were at a git ref. readAtRef(file) returns the content, or undefined when absent.
function loadSkillAt(ref, readAtRef, extraReferences = []) {
  return [...new Set([...BASE_FILES, ...extraReferences])].map((file) => {
    for (const name of [file, ...(RENAMED[file] || [])]) {
      const content = readAtRef(name);
      if (content !== undefined) return { file: name, current: file, content };
    }
    throw new Error(`baseline: file ${file} not found at ref ${ref}.`);
  });
}

module.exports = { BASE_FILES, loadSkillAt };
