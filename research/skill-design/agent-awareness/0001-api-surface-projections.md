# Research: API-surface projections for agent awareness

Date: 2026-12-22. Subject: can Microsoft API Extractor, GitHub Next "Projections" or adjacent ideas help an agent discover a skill's conventions and internal scripts and use them correctly without reading script source. Context: the owner wants higher [agent awareness](../../../GLOSSARY.md) (principle 7 in [skill design principles](../../../knowledge/skill-design/skill-design-principles.md#7-make-the-split-between-the-agent-and-the-scripts-visible)). No decision is made here.

Confidence markers:

- **[official]**: the named official page was read on this date.
- **[official · summary only]**: the page was read but does not cover the detail.
- **[secondhand]**: a search-result summary, not traced to a primary page.
- **[inference]**: the author's judgment; nothing here is accepted.
- **[measured, local]**: a command run in this repository on this date.

Grounding. In `incubator/architecture-diagram/candidate/architecture-diagram/`, `SKILL.md` is 81 lines and carries the decide/script split table; `scripts/` holds 25 `.mjs` files (about 9,000 lines) with no JSDoc `@param`/`@returns` tags in 24 of them; `compile.mjs --schema` prints a spec-field map with a per-field "string (what it means)" convention and an example; `compile.mjs --help` is not an option (it prints usage, "Unknown option: --help", four command lines). [measured, local]

## Overview

| Idea                                          | Agent gains at runtime                                             | Maintainer gains                                             | Cost                                           | Fit with this repo                                                 | Confidence                    |
| --------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------ | ----------------------------- |
| API Extractor `.api.md` report                | Nothing directly (TypeScript tool, authoring-time)                 | Reviewed diff of every public signature                      | High: needs `.d.ts` input, TS dev dependency   | Weak as a tool; the review-the-diff idea fits                      | [official], [inference]       |
| TSDoc / release tags                          | Nothing unless surfaced; tags say supported vs internal            | One grammar for doc comments; `@internal` marks non-contract | Low-medium: tag discipline                     | Idea fits (public vs internal scripts); tool does not              | [official], [inference]       |
| GitHub Next Projections                       | Nothing yet; designed for human review of diffs, has an agent CLI  | Extractor/comparator/renderer per concern, versioned in repo | High: prototype, pre-1.0, own CLI, needs trust | Concept fits (generated JSON snapshot diffed); dependency does not | [official], [inference]       |
| Generated interface summary committed (own)   | One small file listing each script's flags, outputs, error classes | Diff in review shows contract change; drift test fails       | Low: one script, no dependency                 | Strong: `.mjs`, zero dependency, contract tests already exist      | [inference]                   |
| `--help` / `--schema` derived from one source | The contract at the moment of use, only when asked                 | One definition of each rule                                  | Low-medium                                     | Strong, already principle 7; gap is uniform coverage               | [official], [measured, local] |
| MCP tool schemas                              | Typed `inputSchema`/`outputSchema` the client lists automatically  | Machine-validated contract                                   | Medium: needs a server; changes the package    | Weak: skills are plain files, relocatable, no server               | [official]                    |
| `llms.txt`                                    | A curated index with links, fetched on demand                      | One index file                                               | Low                                            | Weak: web-site proposal; `SKILL.md` already is the index           | [official]                    |
| `package.json` exports map + `.d.ts` for JS   | Editor/typechecker view of exports; not shown to a CLI agent       | `tsc` checks JSDoc types against callers                     | Medium: TS toolchain outside the package       | Partial: authoring-side typecheck only                             | [official]                    |
| Agent Skills progressive disclosure           | Metadata ~100 tokens, `SKILL.md` <5,000 tokens, files on demand    | Place to put contracts without paying always-on cost         | None: already used                             | Native                                                             | [official]                    |
| Aider-style repo map                          | Ranked file/signature list within a token budget (default 1k)      | None                                                         | Medium: tree-sitter + ranking                  | Weak for a package of 25 files; the signature-list idea fits       | [official]                    |

## 1. Microsoft API Extractor and TSDoc

### Evidence

- API Extractor has three outputs: an API report (`.api.md`) traced from the entry point, a `.d.ts` rollup, and a JSON doc model that `api-documenter` turns into a reference site. [official]
- The report "should be tracked by Git" so API changes show as diffs in pull requests; the rushstack repo uses CODEOWNERS to require approval for API changes. [official]
- Release tags `@public`, `@beta`, `@alpha`, `@internal` classify each exported item's intended support level; a container's tag applies to its members; `@public` signatures cannot change without a SemVer major. [official]
- The main entry point must be a `.d.ts` file, as must every module it imports; a `.ts` file in that chain triggers `ae-wrong-input-file-type`. [secondhand: search summary of the message page]. I did not confirm from a primary page that it accepts JavaScript at all; the generating-docs page was silent. [official · summary only]
- TSDoc is a shared doc-comment grammar so TypeDoc, API Extractor, ESLint and VS Code can read the same comments. [official]
- TypeScript can emit `.d.ts` from JSDoc-annotated JavaScript with `allowJs`, `declaration`, `emitDeclarationOnly`. [official]

### What it would give

- Runtime: nothing by itself. The report is for reviewers of a library's public API, not for an agent mid-task. An agent could read an `.api.md`, but a 9,000-line package would yield a long file whose signatures (`resolveIcon(entries, query, {vendor, aliases, needVendor})`) say nothing about the CLI contract, which is what an agent calls. [inference]
- Authoring: a reviewed diff of exported signatures and a forced `@internal` vs `@public` decision per export.

### Fit

- Poor as a tool: it adds TypeScript, a build step and `.d.ts` emit for packages that are deliberately plain `.mjs` with no dependencies, and the agent's public interface is the CLI, not the module exports. [inference]
- Good as a pattern: "commit a generated, human-readable interface file and diff it in review" and "mark which scripts are public commands vs internal modules". `SKILL.md` already says "Use only the public commands"; no script marks itself as public or internal. [measured, local]

## 2. GitHub Next Projections

### What it is, from primary sources

- Listed on the githubnext.com projects index as an active project, "Review code changes without reviewing code." [official]
- Project page: each projection has an **extractor** (a small program that writes a JSON snapshot of some aspect of the system, any language), a **comparator** (diff plus meaning, custom rules in YAML with CEL expressions) and a **renderer** (sandboxed front end). Configurations are versioned with the code. Examples listed: service registrations, package APIs, data models, Terraform, runtime security policy, GitHub Actions, CLI output, dependencies, a repository map. Prototype, open source. [official]
- Repository `githubnext/projections` (MIT): "an early prototype, pre-1.0 ... breaking changes are basically guaranteed". Built-ins named in the README: public API (breaking interface changes), CI pipelines, security policy, dependency injection, database schemas, infrastructure plans, dependencies, command output. [official]
- `SETUP.md` is addressed to an agent: install the `projections` CLI, `projections help agents explore`, `projections help agents create-projection`; `projections init` writes a skill to `.agents/skills/projections/SKILL.md`; `projections mcp` exposes an `open_projection` tool; custom and some built-in extractors run only with `--trust`. [official]

### What I could not establish

- Whether a built-in package-API or CLI-output extractor exists with the shape needed here, and what its JSON looks like. The README and `SETUP.md` name "command output" and "public API" only in passing; `docs/guides/how-it-works.md` and the built-in docs were not read. [official · summary only]

### What it would give

- Runtime: for the agent using a skill, nothing documented. The tool targets a human reviewing a PR, with an agent assisting setup. [inference]
- Authoring: the extractor/comparator split is the useful idea: write a small program that emits a JSON snapshot of the contract (flags, schema, error codes), keep it in the repo, diff it between commits. A "CLI output" projection of `--schema` would flag breaking contract changes. [inference]

### Fit

- Adopting the CLI adds a Rust/JS tool with its own trust model and an unstable pre-1.0 format into a repo that requires gates to be our own `npm run` commands. Borrow the concept; do not depend on it. [inference]

## 3. Generated interface summary committed to the repo (own implementation)

What it is: a script (authoring-side, outside the package) imports each public script's declared contract and writes one small file, for example `references/commands.md` or a section of `SKILL.md`, that lists per command: flags, input shape pointer, output fields the agent copies, error classes with "agent fixes" or "script limit". A test regenerates it and fails on drift (the API Extractor "report committed and diffed" pattern, with no TypeScript). [inference]

- Runtime: one cheap read replaces opening source. Cost to the agent is the file's tokens; keep it under the budget of a reference file and link it from `SKILL.md` one level deep. [official: one-level-deep and ToC guidance in the Anthropic best-practices page]
- Authoring: contract changes appear in the PR diff; stale docs cannot ship. The skill-design principles already prefer "a script with `--help` self-documentation ... rather than a separate reference file that restates CLI flags", so the generated file must be derived, never hand-edited, or it violates that rule. [official: repository principle; inference: derivation resolves it]

## 4. `--help` / `--schema` derived from one definition

- Anthropic's skill guidance: scripts "solve, don't defer", error messages should be specific ("Field 'x' not found. Available fields: ..."), and instructions should say whether to run a script or read it; running costs only the output tokens. [official]
- The Agent Skills spec asks scripts for helpful error messages and keeps `SKILL.md` under 500 lines / about 5,000 tokens. [official]
- Local gap: `compile.mjs` has `--schema` but no `--help`; unknown option returns usage. Only 1 of 25 scripts has any JSDoc tags. Nothing records which scripts are agent-facing. [measured, local]
- Idea: one declaration per command (flags, outputs, error classes) as the source for `--help`, `--schema`, the generated summary in section 3 and the contract test. This is the cheapest way to get API Extractor's benefit (one definition, diffable) in plain `.mjs`. [inference]

## 5. MCP tool schemas

- An MCP tool has `name`, `description`, `inputSchema` (JSON Schema), optional `outputSchema` and `annotations`; clients discover them with `tools/list` and validate structured results; execution errors return `isError: true` with text the model can act on. [official]
- Gain: automatic discovery and typed calls with no reading. Cost: a server process, a different runtime model, a package no longer a plain relocatable folder. [inference]
- Borrow: the JSON-Schema-for-input and separate output schema shape for `--schema`. Do not adopt the transport. [inference]

## 6. `llms.txt`

- A proposed Markdown file at a site root with an H1, blockquote summary and H2 lists of links, fetched on demand; the page calls it a proposal, not a formal standard. [official]
- A skill's `SKILL.md` description plus reference links already play that role, and the runtime loads it by its own rules. No new file helps. [inference]

## 7. `package.json` exports and `.d.ts` for JavaScript

- TypeScript resolves types through `types`, `main`, then `index.d.ts`, and can emit declarations from JSDoc. [official]
- An exports map names the public module surface; JSDoc plus `tsc --checkJs` would typecheck callers against declared shapes at authoring time. The agent runs CLIs, so this does not reach it. The `checkJs` details were not read. [inference; official · summary only]

## 8. Agent Skills progressive disclosure

- Three levels: metadata (about 100 tokens per skill, always loaded), `SKILL.md` body (loaded on activation, under 5,000 tokens recommended), files in `scripts/`, `references/`, `assets/` loaded or run only when needed. [official]
- It is the delivery channel for everything above: contracts belong in `references/` or in `--schema` output, linked from `SKILL.md`, never in always-on text. [inference]

## 9. Aider repo map

- A concise map of files with key symbols and their definition lines, ranked by a graph of file references, trimmed to a token budget (`--map-tokens`, default 1k); the model "can probably figure out how to use the API ... just based on the details shown in the map" and requests files it needs. Built with tree-sitter. [official]
- For one skill package, ranking is unnecessary; a flat generated list of commands with signatures is the equivalent. Evidence that signature lists suffice for API use is the vendor's own claim, not a measurement. [inference]

## Ranked experiments

1. **Contract-first `--help`/`--schema` for every agent-facing script (smallest change).** Add a uniform `--help` to the public commands (flags, output fields to copy, error classes with the fixing side), generated from one declaration also used by validation. Measure with a paired eval case through `npm run eval:*`: the agent must produce a valid call or seed for a task whose correct flags are not in `SKILL.md`; compare arm A (no `--help` text, today) with arm B (help present, `SKILL.md` points to it). Metrics: share of runs with a correct first invocation, number of source-file reads (count tool calls that open `scripts/*.mjs`), tokens used. Repeat only discordant cases, as the repo's flat-eval rule requires. [inference]
2. **Committed generated command summary with a drift test.** A script outside the package writes `references/commands.md` from the same declaration; a test fails on drift. Measure the same way, arm C versus arm B, to show whether a pre-read summary beats on-demand `--help`; also report its token cost as information, not a gate. If no difference, delete it (prompt ablation rule). [inference]
3. **Public/internal marking.** Mark each script `public` or `internal` in the declaration and have `SKILL.md` say agents run only public ones. Measure: in a case that tempts the agent to call an internal module directly (as in the #87 hand-edit of geometry), count internal-module invocations and hand-edited outputs. [inference]

Do not run a Projections or API Extractor pilot first: neither addresses runtime awareness, and both add dependencies. [inference]

## Not verified

- Whether API Extractor accepts JavaScript input directly; the page read was silent and the `.d.ts` requirement came from a search summary.
- The built-in Projections extractors for package API and CLI output, their JSON shape, and `docs/guides/how-it-works.md`.
- Whether any agent runtime surfaces `--help` automatically; I measured nothing about agent behaviour.
- The `tsc --checkJs` behaviour and TSDoc's standardized tag list (the tsdoc.org home page did not list them).
- All eval numbers: none exist yet; the experiments are proposals, and no `npm run eval:*` command was run.
- api-extractor.com pages `configure_api_report`, `generating_docs` and `doc_comment_syntax` gave partial answers: the report page did not say the build fails on a changed report, and the release-tag page did not describe `.d.ts` rollup trimming.

## Decisions for the owner

- Accept experiment 1 as the next step, and decide whether generated `--help` text counts as the "derived, not restated" form that the principles allow. This is a preference about how strictly to read principle 6.
- Choose whether experiment 2's committed summary may live inside the package (adds runtime tokens only if read) or must stay as an authoring-side artifact.
- Confirm that the unit of declaration is per command, not per module, since the agent's interface is the CLI.

## Sources

- API Extractor intro: https://api-extractor.com/pages/overview/intro/
- API report configuration: https://api-extractor.com/pages/setup/configure_api_report/
- Doc comment syntax and release tags: https://api-extractor.com/pages/tsdoc/doc_comment_syntax/
- Generating docs: https://api-extractor.com/pages/setup/generating_docs/
- `ae-wrong-input-file-type`: https://api-extractor.com/pages/messages/ae-wrong-input-file-type/ (summary via search only)
- TSDoc: https://tsdoc.org/
- GitHub Next projects index: https://githubnext.com/projects/
- Projections project page: https://githubnext.com/projects/projections/
- Projections repository and setup: https://github.com/githubnext/projections, https://github.com/githubnext/projections/blob/main/SETUP.md
- TypeScript declaration files from JavaScript: https://www.typescriptlang.org/docs/handbook/declaration-files/dts-from-js.html
- MCP tools specification (2025-06-18): https://modelcontextprotocol.io/specification/2025-06-18/server/tools
- llms.txt proposal: https://llmstxt.org/
- Agent Skills specification: https://agentskills.io/specification
- Skill authoring best practices: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- Aider repo map: https://aider.chat/docs/repomap.html, https://aider.chat/2023/10/22/repomap.html
