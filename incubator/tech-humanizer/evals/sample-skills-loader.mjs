import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const buildTechHumanizerPrompt = require('./prompt.cjs');
const { parseOutput } = require('./assertions.cjs');

export const EXTERNAL_SKILL_IDS = [
  'avoid-ai-writing',
  'sepia',
  'ste80-humanizer',
  'humanizer-skill',
  'blader-humanizer',
];

export const ALL_SKILL_IDS = ['tech-humanizer', ...EXTERNAL_SKILL_IDS];

export const AVOID_AI_WRITING_PATTERNS_SECTIONS = [
  '## What to remove or fix',
  '### Formatting',
  '### Sentence structure',
  '### Structural issues',
  '### Paragraph-reshuffle immunity (structure test)',
  '### Treadmill effect / low information density (content test)',
  '### When to rewrite from scratch vs. patch',
  '## Context profiles',
  '## Voice profiles',
  '## Structure mode',
  '## Return to the output contract',
];

const SEPIA_DOMAIN_ROUTES = {
  postmortems: [
    'references/professional-pass.md',
    'references/domains/postmortems.md',
    'references/discourse-pass.md',
    'references/style-pass.md',
  ],
  'tech-articles': [
    'references/professional-pass.md',
    'references/domains/tech-articles.md',
    'references/discourse-pass.md',
    'references/style-pass.md',
  ],
  'dev-replies': ['references/professional-pass.md', 'references/domains/dev-replies.md', 'references/style-pass.md'],
  'release-notes': [
    'references/professional-pass.md',
    'references/domains/release-notes.md',
    'references/style-pass.md',
  ],
  tickets: ['references/professional-pass.md', 'references/domains/tickets.md', 'references/style-pass.md'],
  journalism: [
    'references/professional-pass.md',
    'references/domains/journalism.md',
    'references/discourse-pass.md',
    'references/style-pass.md',
  ],
  other: ['references/professional-pass.md', 'references/style-pass.md'],
};

const SEPIA_ALL_FILES = ['SKILL.md', ...new Set(Object.values(SEPIA_DOMAIN_ROUTES).flat())];

export function resolveSepiaReferences(route = 'other') {
  return [...(SEPIA_DOMAIN_ROUTES[route] ?? SEPIA_DOMAIN_ROUTES.other)];
}

function sliceAvoidAiPatterns(markdown) {
  const lines = markdown.split(/\r?\n/);
  const headingPositions = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (/^#{2,3} /.test(lines[i])) {
      headingPositions.push({ lineIndex: i, heading: lines[i].trim() });
    }
  }

  const slices = [];
  for (const targetHeading of AVOID_AI_WRITING_PATTERNS_SECTIONS) {
    const matches = headingPositions.filter((item) => item.heading === targetHeading);
    if (matches.length !== 1) {
      throw new Error(
        `avoid-ai-writing patterns.md expected exact heading "${targetHeading}" once, found ${matches.length}.`,
      );
    }
    const startIdx = matches[0].lineIndex;
    const posIdx = headingPositions.indexOf(matches[0]);
    const isH2 = targetHeading.startsWith('## ');
    let endIdx = lines.length;
    for (let j = posIdx + 1; j < headingPositions.length; j += 1) {
      const next = headingPositions[j];
      if (targetHeading === '## What to remove or fix') {
        endIdx = next.lineIndex;
        break;
      }
      if (isH2 ? next.heading.startsWith('## ') : /^#{2,3} /.test(next.heading)) {
        endIdx = next.lineIndex;
        break;
      }
    }
    slices.push(lines.slice(startIdx, endIdx).join('\n').trim());
  }

  const combined = slices.join('\n\n');
  return {
    content: combined,
    stats: {
      full_bytes: Buffer.byteLength(markdown, 'utf8'),
      slice_bytes: Buffer.byteLength(combined, 'utf8'),
      approx_tokens: Math.ceil(Buffer.byteLength(combined, 'utf8') / 4),
      sections: [...AVOID_AI_WRITING_PATTERNS_SECTIONS],
    },
  };
}

async function readRequiredFile(baseDir, relPath, skillId) {
  const fullPath = path.join(baseDir, relPath);
  if (!existsSync(fullPath)) {
    throw new Error(`Missing required file for skill "${skillId}": ${fullPath}`);
  }
  const info = await stat(fullPath);
  if (!info.isFile()) {
    throw new Error(`Expected regular file for skill "${skillId}": ${fullPath}`);
  }
  const content = await readFile(fullPath, 'utf8');
  if (!content.trim()) {
    throw new Error(`Skill "${skillId}" file is empty: ${fullPath}`);
  }
  return content;
}

async function loadExternalRepoSkill(reposDir, skillId, { avoidAiPatternsMode = 'slice' } = {}) {
  const rootMap = {
    'avoid-ai-writing': path.join(reposDir, 'avoid-ai-writing'),
    sepia: path.join(reposDir, 'sepia', 'skills', 'sepia'),
    'ste80-humanizer': path.join(reposDir, 'ste80-humanizer'),
    'humanizer-skill': path.join(reposDir, 'humanizer-skill', 'skills', 'humanizer'),
    'blader-humanizer': path.join(reposDir, 'humanizer'),
  };

  const skillDir = rootMap[skillId];
  if (!skillDir || !existsSync(skillDir)) {
    throw new Error(`Missing external repository directory for skill "${skillId}": ${skillDir}`);
  }
  const dirInfo = await stat(skillDir);
  if (!dirInfo.isDirectory()) {
    throw new Error(`Expected directory for skill "${skillId}": ${skillDir}`);
  }

  if (skillId === 'avoid-ai-writing') {
    const skillMd = await readRequiredFile(skillDir, path.join('skills', 'avoid-ai-writing', 'SKILL.md'), skillId);
    const categoriesMd = await readRequiredFile(skillDir, path.join('detector', 'CATEGORIES.md'), skillId);
    const patternsRaw = await readRequiredFile(
      skillDir,
      path.join('skills', 'avoid-ai-writing', 'references', 'patterns.md'),
      skillId,
    );
    if (avoidAiPatternsMode === 'full') {
      const fullBytes = Buffer.byteLength(patternsRaw, 'utf8');
      return {
        skill_id: skillId,
        mode: 'model',
        files: {
          'skills/avoid-ai-writing/SKILL.md': skillMd,
          'detector/CATEGORIES.md': categoriesMd,
          'skills/avoid-ai-writing/references/patterns.md': patternsRaw,
        },
        metadata: {
          patterns_mode: 'full',
          patterns_stats: {
            full_bytes: fullBytes,
            loaded_bytes: fullBytes,
            approx_tokens: Math.ceil(fullBytes / 4),
            sliced: false,
          },
          total_bytes: Buffer.byteLength(skillMd, 'utf8') + Buffer.byteLength(categoriesMd, 'utf8') + fullBytes,
        },
      };
    }
    const sliced = sliceAvoidAiPatterns(patternsRaw);
    return {
      skill_id: skillId,
      mode: 'model',
      files: {
        'skills/avoid-ai-writing/SKILL.md': skillMd,
        'detector/CATEGORIES.md': categoriesMd,
        'skills/avoid-ai-writing/references/patterns.md (bounded slice)': sliced.content,
      },
      metadata: {
        patterns_mode: 'slice',
        patterns_slice_stats: sliced.stats,
        total_bytes:
          Buffer.byteLength(skillMd, 'utf8') + Buffer.byteLength(categoriesMd, 'utf8') + sliced.stats.slice_bytes,
      },
    };
  }

  if (skillId === 'sepia') {
    const files = {};
    for (const rel of SEPIA_ALL_FILES) {
      files[rel] = await readRequiredFile(skillDir, rel, skillId);
    }
    return {
      skill_id: skillId,
      mode: 'model',
      files,
      metadata: {
        loaded_files: Object.keys(files),
      },
    };
  }

  if (skillId === 'ste80-humanizer') {
    const files = {};
    for (const rel of [
      'SKILL.md',
      'references/ste80-rules.md',
      'references/word-swaps.md',
      'references/strict-mode.md',
    ]) {
      files[rel] = await readRequiredFile(skillDir, rel, skillId);
    }
    return {
      skill_id: skillId,
      mode: 'model',
      files,
      metadata: {
        loaded_files: Object.keys(files),
      },
    };
  }

  if (skillId === 'humanizer-skill') {
    const skillMd = await readRequiredFile(skillDir, 'SKILL.md', skillId);
    return {
      skill_id: skillId,
      mode: 'model',
      files: { 'SKILL.md': skillMd },
      metadata: {
        total_bytes: Buffer.byteLength(skillMd, 'utf8'),
      },
    };
  }

  if (skillId === 'blader-humanizer') {
    const skillMd = await readRequiredFile(skillDir, 'SKILL.md', skillId);
    return {
      skill_id: skillId,
      mode: 'model',
      files: { 'SKILL.md': skillMd },
      metadata: {
        total_bytes: Buffer.byteLength(skillMd, 'utf8'),
      },
    };
  }

  throw new Error(`Unknown external skill ID: ${skillId}`);
}

function createFixtureSkillSpecs({ avoidAiPatternsMode = 'slice' } = {}) {
  const specs = {
    'tech-humanizer': {
      skill_id: 'tech-humanizer',
      mode: 'fixture',
      files: { 'SKILL.md': 'Fixture stub for tech-humanizer.' },
      metadata: { stub: true },
    },
  };
  for (const skillId of EXTERNAL_SKILL_IDS) {
    const avoidAiFiles =
      skillId === 'avoid-ai-writing' && avoidAiPatternsMode === 'full'
        ? {
            'SKILL.md': `Fixture stub for ${skillId}.`,
            'skills/avoid-ai-writing/references/patterns.md': 'Fixture full patterns.md for avoid-ai-writing.',
          }
        : {
            'SKILL.md': `Fixture stub for ${skillId}.`,
          };
    specs[skillId] = {
      skill_id: skillId,
      mode: 'fixture',
      files: avoidAiFiles,
      metadata: {
        stub: true,
        ...(skillId === 'avoid-ai-writing'
          ? avoidAiPatternsMode === 'full'
            ? {
                patterns_mode: 'full',
                patterns_stats: { full_bytes: 0, loaded_bytes: 0, approx_tokens: 0, sliced: false },
              }
            : {
                patterns_mode: 'slice',
                patterns_slice_stats: {
                  full_bytes: 0,
                  slice_bytes: 0,
                  approx_tokens: 0,
                  sections: [...AVOID_AI_WRITING_PATTERNS_SECTIONS],
                },
              }
          : {}),
      },
    };
  }
  return specs;
}

export async function loadSampleSkills({ mode = 'fixture', env = process.env, avoidAiPatternsMode = 'slice' } = {}) {
  if (!['fixture', 'model'].includes(mode)) {
    throw new Error(`loadSampleSkills mode must be "fixture" or "model" (received "${mode}").`);
  }
  if (!['slice', 'full'].includes(avoidAiPatternsMode)) {
    throw new Error(`avoidAiPatternsMode must be "slice" or "full" (received "${avoidAiPatternsMode}").`);
  }

  if (mode === 'fixture') {
    return createFixtureSkillSpecs({ avoidAiPatternsMode });
  }

  const reposDir =
    typeof env?.TECH_HUMANIZER_EXTERNAL_REPOS_DIR === 'string' ? env.TECH_HUMANIZER_EXTERNAL_REPOS_DIR.trim() : '';
  if (!reposDir) {
    throw new Error(
      'TECH_HUMANIZER_EXTERNAL_REPOS_DIR must be set in model mode to load the 5 external humanizer skills.',
    );
  }
  if (!existsSync(reposDir)) {
    throw new Error(`TECH_HUMANIZER_EXTERNAL_REPOS_DIR does not exist: ${reposDir}`);
  }
  const rootStat = await stat(reposDir);
  if (!rootStat.isDirectory()) {
    throw new Error(`TECH_HUMANIZER_EXTERNAL_REPOS_DIR is not a directory: ${reposDir}`);
  }

  const techSkillDir = fileURLToPath(new URL('../candidate/tech-humanizer/', import.meta.url));
  const techSkillMd = await readRequiredFile(techSkillDir, 'SKILL.md', 'tech-humanizer');

  const specs = {
    'tech-humanizer': {
      skill_id: 'tech-humanizer',
      mode: 'model',
      files: { 'SKILL.md': techSkillMd },
      metadata: { uses_prompt_cjs: true },
    },
  };

  for (const skillId of EXTERNAL_SKILL_IDS) {
    specs[skillId] = await loadExternalRepoSkill(reposDir, skillId, { avoidAiPatternsMode });
  }

  return specs;
}

function selectExternalFilesForCase(skillId, skillSpec, caseEntry) {
  if (skillSpec?.mode === 'fixture') {
    return Object.entries(skillSpec.files).map(([file, content]) => ({ file, content }));
  }

  const files = skillSpec?.files ?? {};
  if (skillId === 'sepia') {
    const wanted = ['SKILL.md', ...resolveSepiaReferences(caseEntry.sepia_route)];
    return wanted.map((file) => {
      if (typeof files[file] !== 'string') {
        throw new Error(`sepia missing routed file "${file}" for case "${caseEntry.case_id}".`);
      }
      return { file, content: files[file] };
    });
  }

  if (skillId === 'ste80-humanizer') {
    const wanted = ['SKILL.md', 'references/ste80-rules.md', 'references/word-swaps.md'];
    if (caseEntry.ste80_mode === 'strict' || caseEntry.genre === 'procedure') {
      wanted.push('references/strict-mode.md');
    }
    return wanted.map((file) => {
      if (typeof files[file] !== 'string') {
        throw new Error(`ste80-humanizer missing file "${file}" for case "${caseEntry.case_id}".`);
      }
      return { file, content: files[file] };
    });
  }

  return Object.entries(files).map(([file, content]) => ({ file, content }));
}

export function buildSkillPrompt({
  skillId,
  skillSpec,
  caseEntry,
  adapterMode = 'plain-prose',
  useCaseTechReferences = true,
}) {
  if (!caseEntry || typeof caseEntry.request !== 'string') {
    throw new Error('buildSkillPrompt requires a caseEntry with a request string.');
  }
  if (!['plain-prose', 'reasoning-tags'].includes(adapterMode)) {
    throw new Error(`adapterMode must be "plain-prose" or "reasoning-tags" (received "${adapterMode}").`);
  }

  if (skillId === 'tech-humanizer') {
    return buildTechHumanizerPrompt({
      vars: {
        request: caseEntry.request,
        user_profile: null,
        project_profile: null,
        history: [],
        references: useCaseTechReferences ? (caseEntry.tech_humanizer_references ?? []) : [],
      },
    });
  }

  if (!EXTERNAL_SKILL_IDS.includes(skillId)) {
    throw new Error(`Unknown skillId "${skillId}" in buildSkillPrompt.`);
  }

  const selectedFiles = selectExternalFilesForCase(skillId, skillSpec, caseEntry);
  const instructionBlocks = selectedFiles.map(({ file, content }) => `FILE: ${file}\n${content}`).join('\n\n');
  const adapter =
    adapterMode === 'reasoning-tags'
      ? [
          'Evaluation adapter: the skill instructions above are under test.',
          'You may use your skill workflow (draft, defect list, audit, or revision passes) inside <reasoning>...</reasoning>.',
          'Put ONLY the final rewritten plain prose or Markdown text as delivered to the user inside <final>...</final>.',
          'Do not put JSON wrappers, audit reports, score headers, or meta-commentary inside <final>...</final>.',
          'No filesystem tools are available in this evaluation; apply all rules directly in your response.',
        ].join('\n')
      : [
          'Evaluation adapter: the skill instructions above are under test.',
          'Return ONLY the final rewritten plain prose or Markdown text as delivered to the user.',
          'Do not include any JSON wrapper, change summary, verification block, audit report, score header, or commentary outside the text itself.',
          'No filesystem tools are available in this evaluation; apply all rules directly in your response.',
        ].join('\n');

  return [
    { role: 'system', content: `${instructionBlocks}\n\n${adapter}` },
    { role: 'user', content: caseEntry.request },
  ];
}

export function extractFinalTag(rawOutput) {
  if (typeof rawOutput !== 'string') {
    throw new Error('Expected string output for <final> tag extraction.');
  }
  const finalMatches = [...rawOutput.matchAll(/<final>([\s\S]*?)<\/final>/gi)];
  if (finalMatches.length > 0) {
    return finalMatches.at(-1)[1].trim();
  }
  const withoutReasoning = rawOutput.replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '').trim();
  return withoutReasoning;
}

export function extractSkillOutput(skillId, rawOutput, { extractFinal = false } = {}) {
  if (skillId === 'tech-humanizer') {
    const parsed = parseOutput(rawOutput);
    if (!parsed.text.trim()) {
      throw new Error('tech-humanizer returned an empty text field.');
    }
    return { text: parsed.text.trim(), envelope: parsed };
  }

  if (!EXTERNAL_SKILL_IDS.includes(skillId)) {
    throw new Error(`Unknown skillId "${skillId}" in extractSkillOutput.`);
  }

  if (typeof rawOutput !== 'string' || !rawOutput.trim()) {
    throw new Error(`${skillId} returned empty or non-string output.`);
  }
  const text = extractFinal ? extractFinalTag(rawOutput) : rawOutput.trim();
  if (!text) {
    throw new Error(`${skillId} returned empty final text after tag extraction.`);
  }
  return { text, envelope: null };
}
