import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import GithubSlugger from 'github-slugger';
import MarkdownIt from 'markdown-it';
import { parse as parseYaml } from 'yaml';
import { nvidiaAccessError } from './nvidia-guard.mjs';
import { verifySnapshot } from './publication.mjs';

export const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const markdown = new MarkdownIt({ html: true });
const imported = (file) => /^(?:\.agents|\.claude)\/skills\//.test(file);
const privatePath = (file) =>
  /(?:^|\/)(?:\.env(?:\..+)?|profile\.json)$/.test(file) && file !== '.env.evaluation.example';
const frameworkRoles = new Set([
  'AGENTS',
  'CLAUDE',
  'CONTEXT',
  'GLOSSARY',
  'HARNESS',
  'REPOSITORY-STRUCTURE',
  'DOCUMENT-FORMATS',
]);
const inside = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
};

export function repositoryFiles(root) {
  return [
    ...new Set(
      execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 10 * 1024 * 1024,
      })
        .split('\0')
        .filter(Boolean),
    ),
  ]
    .filter((file) => lstatSync(path.join(root, file), { throwIfNoEntry: false }))
    .sort();
}

function hasSymlink(root, relative) {
  let current = root;
  for (const component of relative.split('/').filter(Boolean)) {
    current = path.join(current, component);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) return true;
  }
  return false;
}

// Test every component, even on case-insensitive Windows/macOS filesystems.
export function exactPathExists(root, relative) {
  if (!inside(root, path.resolve(root, relative))) return false;
  let current = root;
  for (const component of relative.split('/').filter(Boolean)) {
    if (!existsSync(current) || !lstatSync(current).isDirectory() || !readdirSync(current).includes(component))
      return false;
    current = path.join(current, component);
  }
  return existsSync(current);
}

export function frontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error('YAML frontmatter is required');
  const data = parseYaml(match[1], { uniqueKeys: true });
  if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('frontmatter must be a mapping');
  return data;
}

const legacyResearchNames = new Set(
  JSON.parse(readFileSync(new URL('./legacy-research-names.json', import.meta.url), 'utf8')),
);

// A research note is numbered in its topic folder, and its slug states the finding or decision.
// The notes named before this rule, with a date suffix, keep their names.
export function researchNameError(file) {
  if (!/^research\/[^/]+\/[^/]+\/[^/]+\.md$/.test(file)) return undefined;
  const name = path.posix.basename(file);
  if (name === 'README.md' || file.split('/')[2] === 'adr' || legacyResearchNames.has(file)) return undefined;
  if (/^\d{4}-[a-z0-9]+(?:-[a-z0-9]+){2,}\.md$/.test(name)) return undefined;
  return 'research notes are named NNNN-<slug>.md with a slug of three or more words that states the finding or decision; the date goes in the header';
}

// An initiative keeps its cases and its baseline in evals/, not a dated directory per experiment.
export function evalsLayoutError(file) {
  if (!/^incubator\/[^/]+\/evals\/[^/]+-\d{4}-\d{2}-\d{2}(?:\/|$)/.test(file)) return undefined;
  return 'dated trial directory in evals/; the record of a change is its pull request, so keep only baseline/, scenarios/ and fixtures/';
}

export function frameworkFilenameError(file) {
  if (!['.', 'docs'].includes(path.posix.dirname(file))) return;
  const basename = path.posix.basename(file);
  if (!/\.md$/i.test(basename)) return;
  const role = basename.slice(0, -3).toUpperCase();
  if (frameworkRoles.has(role) && basename !== `${role}.md`)
    return `harness framework document must use uppercase filename stem: ${role}.md`;
}

function tokens(source) {
  return markdown.parse(source.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, ''), {});
}

export function markdownTargets(source) {
  const targets = [];
  const visit = (list) => {
    for (const token of list) {
      if (token.type === 'link_open') targets.push(token.attrGet('href'));
      if (token.type === 'image') targets.push(token.attrGet('src'));
      if (token.children) visit(token.children);
    }
  };
  visit(tokens(source));
  return targets.filter(Boolean);
}

function anchors(source) {
  const slugger = new GithubSlugger();
  const result = new Set();
  const parsed = tokens(source);
  for (let i = 0; i < parsed.length; i++) {
    if (parsed[i].type !== 'heading_open') continue;
    const inline = parsed[i + 1];
    const text = (inline.children ?? [])
      .filter((t) => ['text', 'code_inline', 'image'].includes(t.type))
      .map((t) => t.content)
      .join('');
    result.add(slugger.slug(text));
  }
  for (const match of source.matchAll(/\b(?:id|name)=["']([^"']+)["']/g)) result.add(match[1]);
  return result;
}

export function checkSkill(file, source) {
  const errors = [];
  let data;
  try {
    data = frontmatter(source);
  } catch (error) {
    return [error.message];
  }
  const candidate = /^incubator\/[^/]+\/candidate\/[^/]+\/SKILL\.md$/.test(file);
  const released = /^skills\/[^/]+\/SKILL\.md$/.test(file);
  if (!candidate && !released)
    errors.push('authored package must be a candidate or flat release; container SKILL.md can shadow discovery');
  if (typeof data.name !== 'string' || data.name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.name))
    errors.push('name must be lowercase kebab-case, 1–64 characters');
  if (data.name !== path.posix.basename(path.posix.dirname(file))) errors.push('name must match package directory');
  if (typeof data.description !== 'string' || !data.description.trim() || data.description.length > 1024)
    errors.push('description must contain 1–1024 characters');
  const allowed = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
  for (const key of Object.keys(data)) if (!allowed.has(key)) errors.push(`unsupported frontmatter field: ${key}`);
  for (const key of ['license', 'compatibility', 'allowed-tools']) {
    if (key in data && typeof data[key] !== 'string') errors.push(`${key} must be a string`);
  }
  if (typeof data.compatibility === 'string' && data.compatibility.length > 500)
    errors.push('compatibility exceeds 500 characters');
  if (
    data.metadata !== undefined &&
    (!data.metadata || Array.isArray(data.metadata) || typeof data.metadata !== 'object')
  )
    errors.push('metadata must be a mapping');
  for (const [key, value] of Object.entries(data.metadata ?? {})) {
    if (key === 'internal' && typeof value === 'boolean') continue;
    if (typeof value !== 'string')
      errors.push(`metadata.${key} must be a string (internal boolean is the documented CLI extension)`);
  }
  if (candidate && data.metadata?.internal !== true) errors.push('candidate requires boolean metadata.internal: true');
  if (released && data.metadata && 'internal' in data.metadata)
    errors.push('release must remove candidate internal marker');
  return errors;
}

// A squash merge leaves the pull request's own commits out of the history that CI fetches, so a snapshot whose
// source commit was on the pull request can no longer be rebuilt.
export const snapshotSourceHint = (message) =>
  /rev-parse|unknown revision|bad object|not a valid object/.test(message)
    ? " The snapshot's source commit is not in this history. After a squash merge, regenerate the snapshot from the merge commit on main (docs/REPOSITORY-STRUCTURE.md#release-sequence)."
    : '';

// A package README is a byte copy in its snapshot, so its images cannot use paths relative to the package. They use
// GitHub's raw URL on main, which breaks without a message if the file is moved or never added.
const repositoryFileUrl = /https:\/\/raw\.githubusercontent\.com\/ClydeShen\/skills\/main\/([^\s)"'<>]+)/g;
export const missingRepositoryFiles = (source, files) =>
  [...source.matchAll(repositoryFileUrl)]
    .map((match) => decodeURIComponent(match[1]))
    .filter((file) => !files.includes(file));

// Words that mark a README as written before its release; a published package's README states the release.
const unreleasedPatterns =
  /INSTALL_INTERNAL_SKILLS|opt-in candidate|candidate (?:preview|trial)|stable release|before (?:an )?approved|not yet (?:released|published)|unreleased/i;
export const unreleasedWording = (readme) => readme.match(unreleasedPatterns)?.[0] ?? null;

// A file URL's pathname is not a file path on Windows ("/D:/a/..."), so a script that passes it on fails there.
const urlPathname = /new URL\([^)]*import\.meta\.url\)\.pathname/;
export const nonPortablePath = (source) =>
  urlPathname.test(source) ? 'use fileURLToPath(new URL(...)) for a file path; URL.pathname is wrong on Windows' : null;

export function checkRepository(root, files = repositoryFiles(root)) {
  const errors = [];
  const warnings = [];
  const packages = [];
  const contents = new Map();
  const error = (file, message) => errors.push(`${file}: ${message}`);
  const bytes = (file) => {
    if (privatePath(file) || !inside(root, path.resolve(root, file)) || hasSymlink(root, file))
      throw new Error(`refuse private or symlinked content: ${file}`);
    return readFileSync(path.join(root, file));
  };
  const read = (file) => {
    if (!contents.has(file)) contents.set(file, bytes(file).toString('utf8'));
    return contents.get(file);
  };

  for (const file of files) {
    if (privatePath(file)) {
      error(file, 'private environment/profile file must not be tracked');
      continue;
    }
    if (path.posix.basename(file) === 'AGENTS.override.md')
      error(file, 'client-specific instruction override requires a compatibility decision');
    if (hasSymlink(root, file)) {
      error(file, 'symlinks are not portable package or projection sources');
      continue;
    }
    if (imported(file)) continue;
    const namingError = frameworkFilenameError(file);
    if (namingError) error(file, namingError);
    const layoutError = evalsLayoutError(file);
    if (layoutError) error(file, layoutError);
    if (
      !/\.(?:md|mjs|json|ya?ml|toml)$/.test(file) &&
      !['.editorconfig', '.gitattributes', '.gitignore', '.nvmrc'].includes(file)
    )
      continue;
    const source = read(file);
    const portable = file.endsWith('.mjs') && nonPortablePath(source);
    if (portable) error(file, portable);
    const direct = nvidiaAccessError(file, source);
    if (direct) error(file, direct);
    if (source.includes('\r')) error(file, 'use LF line endings');
    if (!source.endsWith('\n')) error(file, 'missing final newline');
    try {
      if (file.endsWith('.json')) JSON.parse(source);
      if (/\.ya?ml$/.test(file)) parseYaml(source, { uniqueKeys: true });
    } catch (failure) {
      error(file, `invalid structured data: ${failure.message}`);
    }
    if (path.posix.basename(file) === 'SKILL.md') {
      for (const message of checkSkill(file, source)) error(file, message);
      try {
        packages.push({ file, name: frontmatter(source).name, directory: path.posix.dirname(file) });
      } catch {
        /* reported above */
      }
      if (source.split('\n').length > 500) warnings.push(`${file}: exceeds upstream 500-line authoring guidance`);
    }
  }

  const names = new Map();
  for (const pkg of packages) names.set(pkg.name, [...(names.get(pkg.name) ?? []), pkg]);
  for (const [name, group] of names) {
    if (group.length < 2) continue;
    const source = group.find((pkg) => pkg.directory.startsWith('incubator/'));
    const snapshot = group.find((pkg) => pkg.directory === `skills/${name}`);
    try {
      if (group.length !== 2 || !source || !snapshot) throw new Error('not one source/snapshot pair');
      verifySnapshot(root, path.join(root, snapshot.directory), source.directory);
    } catch (failure) {
      error(
        group.at(-1).file,
        `duplicate authored name ${name}; unverified publication pair: ${failure.message}${snapshotSourceHint(failure.message)}`,
      );
    }
  }
  for (const pkg of packages) {
    if (pkg.directory.startsWith('skills/')) {
      const introduction = `${pkg.directory}/README.md`;
      if (!files.includes(introduction) || !read(introduction).trim())
        error(pkg.file, 'released skill requires its own nonempty first-use README.md');
      else {
        const unreleased = unreleasedWording(read(introduction));
        if (unreleased)
          error(
            introduction,
            `first-use README still describes the package as unreleased ("${unreleased}"); state the release and its install command`,
          );
      }
    }
    if (pkg.directory.startsWith('incubator/')) {
      const initiative = pkg.directory.split('/').slice(0, 2).join('/');
      for (const required of [
        'README.md',
        'evaluation.md',
        'evals/README.md',
        'evals/suite.mjs',
        'evals/cases.json',
        'evals/trigger.json',
      ]) {
        if (!files.includes(`${initiative}/${required}`))
          error(pkg.file, `missing initiative artifact ${initiative}/${required}`);
      }
      if (files.includes(`${initiative}/README.md`) && !read(`${initiative}/README.md`).includes('candidate/'))
        error(pkg.file, 'initiative README must identify the active candidate path');
    }
  }

  const packageRefs = new Map(packages.map((pkg) => [pkg, new Set()]));
  for (const file of files.filter((f) => f.endsWith('.md') && !imported(f))) {
    if (privatePath(file) || hasSymlink(root, file)) continue;
    const source = read(file);
    for (const missing of missingRepositoryFiles(source, files))
      error(file, `links to ${missing} on GitHub, but that file is not in the repository`);
    const pkg = packages.find((p) => file.startsWith(`${p.directory}/`));
    const targets = markdownTargets(source);
    // Also inspect literal resource paths in inline code, but not fenced examples.
    if (pkg)
      for (const token of tokens(source))
        for (const child of token.children ?? []) {
          if (child.type === 'code_inline' && /^(?:\.\/)?(?:references|scripts|assets)\/[\w./-]+$/.test(child.content))
            targets.push(child.content);
        }
    for (const target of targets) {
      if (/^[a-z]:[\\/]/i.test(target) || target.includes('\\')) {
        error(file, `nonportable local path: ${target}`);
        continue;
      }
      if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(target)) {
        if (/^file:/i.test(target)) error(file, `nonportable file URL: ${target}`);
        continue; // No network, credentials or model calls in repository checks.
      }
      const [rawPath, fragment] = target.split('#', 2);
      let relative;
      try {
        relative = path.posix.normalize(
          path.posix.join(path.posix.dirname(file), decodeURIComponent(rawPath.split('?')[0])),
        );
      } catch {
        error(file, `invalid URL encoding: ${target}`);
        continue;
      }
      if (target.startsWith('/') || relative === '..' || relative.startsWith('../') || target.includes('\\')) {
        error(file, `nonportable/out-of-repository reference: ${target}`);
        continue;
      }
      if (!exactPathExists(root, relative === '.' ? '' : relative)) {
        error(file, `missing or wrong-case link: ${target}`);
        continue;
      }
      if (hasSymlink(root, relative)) {
        error(file, `reference traverses a symlink: ${target}`);
        continue;
      }
      if (
        pkg &&
        (!inside(path.join(root, pkg.directory), path.join(root, relative)) ||
          !inside(realpathSync(path.join(root, pkg.directory)), realpathSync(path.join(root, relative))))
      )
        error(file, `runtime reference escapes package: ${target}`);
      if (
        pkg &&
        file.startsWith(`${pkg.directory}/assets/`) &&
        (!inside(path.join(root, pkg.directory, 'assets'), path.join(root, relative)) ||
          !inside(realpathSync(path.join(root, pkg.directory, 'assets')), realpathSync(path.join(root, relative))))
      )
        error(file, `asset reference escapes assets: ${target}`);
      if (pkg && relative !== file) packageRefs.get(pkg).add(relative);
      if (fragment && relative.endsWith('.md')) {
        let decoded;
        try {
          decoded = decodeURIComponent(fragment);
        } catch {
          error(file, `invalid anchor encoding: ${target}`);
          continue;
        }
        if (!anchors(read(relative)).has(decoded)) error(file, `missing heading anchor: ${target}`);
      }
    }
  }
  for (const pkg of packages) {
    const referenced = packageRefs.get(pkg);
    const prefix = `${pkg.directory}/references/`;
    for (const refFile of files) {
      if (!refFile.startsWith(prefix) || !refFile.endsWith('.md') || imported(refFile) || privatePath(refFile))
        continue;
      if (hasSymlink(root, refFile)) continue;
      if (!referenced.has(refFile))
        error(refFile, 'unreferenced skill reference; link it from SKILL.md or another package document, or remove it');
    }
  }

  const lockFile = 'skills-lock.json';
  try {
    const locked = JSON.parse(read(lockFile)).skills;
    const canonical = files.filter((f) => f.startsWith('.agents/skills/'));
    const projected = files.filter((f) => f.startsWith('.claude/skills/'));
    for (const pkg of packages)
      if (Object.hasOwn(locked, pkg.name))
        error(
          pkg.file,
          `authored name ${pkg.name} collides with a locked development tool and may be hidden by CLI discovery`,
        );
    for (const name of Object.keys(locked))
      if (!canonical.includes(`.agents/skills/${name}/SKILL.md`)) error(lockFile, `missing installed tool ${name}`);
    for (const file of canonical) {
      const name = file.split('/')[2];
      if (!Object.hasOwn(locked, name)) error(file, 'installed tool has no lock provenance');
      const projection = file.replace(/^\.agents\//, '.claude/');
      if (!projected.includes(projection) || !bytes(file).equals(bytes(projection)))
        error(projection, 'projection differs; review canonical tool then run npm run skills:sync');
    }
    for (const file of projected)
      if (!canonical.includes(file.replace(/^\.claude\//, '.agents/')))
        error(file, 'orphan development-tool projection');
  } catch (failure) {
    error(lockFile, `cannot verify tool projections: ${failure.message}`);
  }
  if (
    !files.includes('CLAUDE.md') ||
    read('CLAUDE.md').trim() !==
      '# Claude Code adapter\n\n@AGENTS.md\n\nUse the shared instructions above. Maintain repository rules in their authoritative files, not in this adapter.'
  )
    error('CLAUDE.md', 'keep the thin AGENTS.md import adapter; shared rules belong in AGENTS.md');

  try {
    const directory = 'knowledge/harness/';
    const data = parseYaml(read(`${directory}setup-checklist.yaml`));
    const schema = JSON.parse(read(`${directory}setup-checklist.schema.json`));
    const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
    if (!validate(data)) error(`${directory}setup-checklist.yaml`, JSON.stringify(validate.errors));
    const ids = [...data.items, ...data.final_checks].map((item) => item.id);
    if (new Set(ids).size !== ids.length) error(`${directory}setup-checklist.yaml`, 'checklist IDs must be unique');
  } catch (failure) {
    error('knowledge/harness/setup-checklist.yaml', `schema validation failed: ${failure.message}`);
  }
  return { errors, warnings, packages, files: files.length };
}
