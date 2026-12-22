# Interpretable context

Interpretable context lets an agent work out what to read and what to skip from how the project's files are laid out. It adapts [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021) (ICM; Van Clief and McDermott, 2026; reference implementation [icm-architect](https://github.com/RinDig/icm-architect), MIT). In ICM, folders and plain Markdown files act as the agent's architecture, scripts do the mechanical work, and every step ends at a check.

## First principle

An agent decides what to skip from the path, the file name or a router, before it opens a file and without reading it. An agent with no memory of earlier sessions must still be able to orient itself, act and report from the files alone. ICM calls this the walk test.

## Layers

An agent reaches each file it needs through router rows, and chooses each hop from a row before it opens the next file.

| Layer       | What it is                                                                                                   | Holds                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Entry point | The root `AGENTS.md` (the `CLAUDE.md` pointer leads to it)                                                   | The project's own instructions, plus the one routing line that the harness adds             |
| Router      | `harness/AGENTS.md`, `artifacts/AGENTS.md` and any sub-router: small files that point down (ICM's _catalog_) | Only rows that say when to read which file                                                  |
| Content     | Rules, records, project documents and output                                                                 | The text itself. Existing `docs/` and specs stay where they are; a router row leads to them |

When an entry point or a router grows, move the content to its own file and leave a row. When a router passes its [weight](#weight) limit, group its rows by area and move each group to a sub-router in the folder it governs, such as `harness/rules/AGENTS.md`; the parent keeps one row per area. The harness adds only [one routing line](setup.md#entry-point) to the root entry point.

## Routers

A router is an `AGENTS.md` that only routes. Write it as a decision table with the columns **When**, **Read** (or **Do**) and **Enough when**.

- Each **When** is a situation the agent can observe.
- Every matching row applies.
- The last row is **None of the above**: read nothing here.
- Write each path in **Read** as a link, so the [link check](parts.md#link-check) covers it.
- A **Do** cell states a short action, such as where to put a file and how to name it. It still routes; it states no rule that needs a reason.

The templates are the [harness router](../assets/harness-agents.md) and the [artifacts router](../assets/artifacts-agents.md).

## Names and places

Design the whole project as context for the agent: each name and path lets it choose without opening, each reference keeps it from missing what a change affects, and it reads only what the task needs. The [naming rules](../assets/naming.md) hold the actions. A change takes two routes:

- **Down, to find the place:** entry point, router, folder, file, function. A router covers only the files it lists; everywhere else, the path is the router.
- **Across, to find everything it affects:** from the changed thing to each caller, test, document and rule that refers to it, also in other modules. No router covers this route; a reference search does, when names are distinct and consistent.

Both routes cross many boundaries, and each crossing has two distances:

- **Linguistic:** does the idea keep its word, or must the agent translate, such as from `order` in the glossary to `purchase` in a folder? A name that hides what the code does is the same gap.
- **Logistics:** how much more does the agent open and read, and how much of it does the task not need?

Agree on the scope at setup. Suggest the whole project when it is new. In an existing project, suggest the folders that agents maintain on their own, at least `harness/`; widen it when the user wants the rest renamed.

To judge names in use, doctor lists the names in scope and reports each pair that could be confused and each name that does not say what it holds. For references, it takes two or three functions or documents that recent commits changed, searches for each name, and reports references in other modules, references under another word and unrelated matches. It also reports files that commits keep changing together in different modules. These are facts for the user; no limit exists.

## Weight

No validated single measure of bloat exists ([research](https://github.com/ClydeShen/skills/blob/main/research/harness/agent-driven-delivery/0014-no-validated-bloat-index-exists-so-doctor-should-use-vendor-limits-and-exact-checks.md)). Judge weight with these parts only, and never add them into one score. Measure each file, and each task's path (the entry point, the routers whose rows match, and the files they name), not the project total: a large project stays healthy when each path stays light.

| Part           | Measure                                                                                                                                                                                                                                                           | Doctor reports                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Loss           | Text a tool cuts or never loads: Codex instruction files past `project_doc_max_bytes` (32 KiB by default; read the configured value), Claude Code `MEMORY.md` past 200 lines or 25 KB, imports deeper than four hops or in a cycle, and links that do not resolve | `problem`                                     |
| Recommendation | A file past its tool's stated limit: Claude Code `CLAUDE.md` and rules files over 200 lines; `SKILL.md` over 500 lines or 5,000 tokens; Cursor rules over 500 lines. A router is read whole whenever a row matches, so hold it to the entry point's limit         | a finding that names the limit and its source |
| Size           | Lines and bytes of each always-loaded file and each router                                                                                                                                                                                                        | facts only; no limit                          |
| Exact repeat   | A paragraph that appears in full in two files                                                                                                                                                                                                                     | a finding                                     |
| Candidates     | Text that restates code, configuration or `--help` output; rule text that a proved check covers; a near repeat; a router row that never matches                                                                                                                   | a list for retro, not a verdict               |

Compute loss, recommendation, size and exact repeats with commands over every file. Read text line by line only in files that a part flags, so the check stays cheap as the project grows. Length alone proves nothing: remove text only by the retro [prune conditions](retro.md#4-find-what-to-prune), and keep guard text (permission and authority limits, read-only limits, state-change guards, cues at a step that changes files) unless evidence shows that it no longer helps.

### Lose weight

Keep in the always-loaded files only what every task needs. Move the rest to the narrowest place that still loads it when a task needs it, in this order:

1. **Remove or convert.** Delete cached text, and turn text a check can decide into the check, by the retro [prune conditions](retro.md#4-find-what-to-prune).
2. **Scope by path.** Text that matters only for files in one area goes where the agent tool loads it when the agent works there. Claude Code loads a subdirectory `CLAUDE.md` when it reads or edits a file in that subdirectory, and a `.claude/rules/` file with `paths` globs when it reads or edits a matching file. Codex loads `AGENTS.md` files only from the project root down to the folder it starts in, so it has no load on demand.
3. **Scope by situation.** Text that matters in a situation, not a place, goes in its own file behind a router row.
4. **Scope by procedure.** A long procedure that runs only on request becomes a skill; the agent tool loads its body only when the skill is used.

An import (`@path` in Claude Code) loads with the file that imports it, so it moves text without making the path lighter.

## Factory and product

ICM separates _factory_ files, which make the work, from _product_ files, which the work produces. `harness/` is the factory: it holds rules, checks, lessons and the INTENT model. `artifacts/` is the product: it holds output for people to keep, in kind folders of same-shaped files (ICM's _shelf_). Because the two live in separate trees, a router can skip a whole tree.

Names tell an agent what to skip: a dated file name shows the output's age, and `_superseded/` holds output that newer output replaced, as the [artifacts router](../assets/artifacts-agents.md) says. The [link check](parts.md#link-check), not a search, finds each link that such a move breaks.

## This skill

This skill package follows the same principle. `SKILL.md` is the entry point: its action table names the one reference to read for each action, and an agent opens another file only when the text it follows links it.
