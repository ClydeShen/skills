# Setup

Build the smallest useful set of rules, checks, hooks and lessons that the owner chooses, and prove that it works. Setup has two decisions:

1. **Scope:** what to make in the working tree.
2. **Effect:** which tested changes to keep, decided in the diff review.

For a later setup, use the same steps for only the missing or changed parts.

## 1. Inspect the project

1. Read the project's instructions, folders, tools, commands, hooks, tests, CI and tracker conventions.
2. Find the local changes that you must preserve.
3. Identify the project's purpose, type, languages, size and stage.
4. Identify its people, agent tools and operating systems.
5. Find the rules owner and intent owner. Use the rule in `SKILL.md`.
6. Follow the Start row of the action contract in `SKILL.md`. Run each existing check before any change. If a check can change files that Git tracks, run it only if the user agrees. Record the results as the starting state.
7. Restate the user's goals and the problem they are trying to solve. Write this **playback** in a few sentences in your own words, about the project's intent, type and scope.

If an uncertainty could change the scope and the project cannot answer it, ask the user.

**Done when** each fact above has evidence or is marked "unknown", and each existing check has a starting result or a reason that it did not run.

## 2. Agree on the scope

1. Run `git log --grep "Removed R-" --format="%as%n%B" -- harness/registry.md`. Do not suggest a part that was removed, unless the project conditions named in its removal reason have changed. In that case, show the removal date and reason in the parts table.
2. Read the [checklist](checklist.md). Use it to find useful parts. It does not decide what is required. Select the smallest set that meets the present needs. For a new project, choose from the usual starting set.
3. Before you name a tool or version, check its current official documentation and compatibility.
4. If the project has existing text rules or comments to convert, apply the whole-class step of the decision order in `SKILL.md`. Choose one measure per class from the decision order. Handle what remains with a baseline or by hand. Show a class table before any change:

   | Class | Count | Example | Measure |
   | ----- | ----- | ------- | ------- |

5. Show one proposal with these items, in this order:
   1. The playback and a parts table:

      | Part | Need now | Tool or skill | How to prove it | Upkeep |
      | ---- | -------- | ------------- | --------------- | ------ |

   2. A tool table. Recommend a set. Install nothing that the rules owner did not confirm by name.

      | Tool | What it does, in plain words | Say yes when | Install and network | Alternative |
      | ---- | ---------------------------- | ------------ | ------------------- | ----------- |

   3. A strictness options table. Each option is off by default and the rules owner chooses it. A chosen option becomes a policy line and an entry with its check in `harness/registry.md`:

      | Option                               | Benefit                                                                            | Cost                                                                                                                 | Enforce with                                                                                      |
      | ------------------------------------ | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
      | `Comment policy: none-in-code`       | Comments cannot drift from code. Code lessons go to tests, checks or the registry. | Tool directives such as suppression comments with a reason, and license headers, stay. Old comments need a baseline. | The linter's comment rules plus a baseline                                                        |
      | `Lint severity policy: off-or-error` | Every rule is off or error, so no warning goes unread.                             | Old violations need a baseline.                                                                                      | A config scan, or the tool's zero-warning flag such as ESLint `--max-warnings 0`, plus a baseline |

   4. Each part of the usual starting set that you did not choose, with the reason. For language checks, name each tool and what it finds, so that the owner can see what is missing. Name useful parts that can wait and what would make them useful.
   5. Each location that differs from the default, each dependency install, install script and network use, the exact content of each hook and permission change, and each install step that turns a hook on.

6. Ask for one reply. The rules owner chooses the scope and confirms each tool by name. The intent owner corrects or confirms the playback. If the playback is not confirmed, leave INTENT out of the scope.

This reply allows you to make and prove the chosen parts in the working tree, with the listed installs, network use, hook changes and permission changes. The rules owner decides what to keep in the diff review. If you need another part, install, network use, hook change or permission change, ask again before you use it.

**Done when** the rules owner chose each part to make, each tool and strictness option, and the playback is confirmed or marked "unconfirmed".

## 3. Make the changes

Record `git status`. Make only the chosen parts, in the working tree.

### Locations and records

Use this map. Create a location when it has its first content. Create a tool folder only when the project uses that tool.

| Default location                             | Content                                                          |
| -------------------------------------------- | ---------------------------------------------------------------- |
| `AGENTS.md`                                  | Short agent entry point                                          |
| `GLOSSARY.md`                                | Shared terms                                                     |
| `harness/README.md`                          | Parts in use, locations, owners, approvals and maintenance       |
| `harness/rules/`                             | Full text of each rule, including writing rules                  |
| `harness/lessons.md`                         | Lessons and their results                                        |
| `harness/registry.md`                        | One entry per rule, check and policy, and the policy lines       |
| `harness/rules/capture.md`                   | The daily-work rule for lessons                                  |
| `harness/scripts/`                           | Project check scripts, including `loop-check.mjs`                |
| `harness/INTENT.json`                        | Stable outcomes, reasons, scope and constraints                  |
| `.agents/skills/`                            | Shared project skills, usually installed with skills.sh          |
| `.claude/`, `.codex/` or another tool folder | That tool's settings and hooks                                   |
| `artifacts/`                                 | Longer-lived agent output for people, such as plans and reports  |
| `docs/adr/`                                  | Important decisions and their reasons                            |
| `docs/as-build/`                             | Readable descriptions of the project's current state, for people |

Keep product code and configuration where their tools expect them. The tracker owns work status, ADRs own decisions, and as-build documents describe the current state. Keep drafts and handoffs for one device out of version control. Put a handoff to another person or device in the shared tracker.

1. Adapt the [README template](../assets/harness-readme.md) into `harness/README.md`. List each chosen part under **Parts in use**. This list tells doctor what the project relies on. If the README is not in scope, use the project's current instructions for this list.
2. If writing rules are in scope, adapt the [writing rules template](../assets/writing-rules.md).
3. In each template, fill in every placeholder. Remove the comments and anything that does not apply.
4. If a glossary is in scope, build and sharpen the project's domain model. Start with terms that the project already uses. Write each entry as **Glossary entry** in the writing rules template says. If a term has two meanings, or two terms share one meaning, ask the intent owner. Use `GLOSSARY.md`, because `CONTEXT.md` is its old name in some skill sets. If ADRs are in scope, record each important decision and its reasons as an ADR in `docs/adr/`.
5. If INTENT is in scope, use the [INTENT format](intent-format.md) to draft it from the confirmed playback. If `intent-modeling` is available, use it to check the meaning. The intent owner confirms the draft in the diff review.
6. If lessons or rules are in scope, copy [registry.md](../assets/registry.md) to `harness/registry.md` and [loop-check.mjs](../assets/loop-check.mjs) to `harness/scripts/loop-check.mjs`. Set each chosen policy line. Add one registry entry for each rule, check and policy that you make, in the format in [loop](loop.md#registry).
7. If lessons are in scope, copy [capture.md](../assets/capture.md) to `harness/rules/capture.md`. Add one line to `AGENTS.md` that points to it.

### Entry point

If the entry point is in scope:

1. Keep existing instructions that still apply.
2. Write or edit `AGENTS.md` as a short document for agents, by **Always-loaded instructions** in the [writing rules template](../assets/writing-rules.md), also when the writing rules are not in scope. Include only these items, when they apply:
   - rules that agents need before they open another file;
   - pointers to `harness/README.md`, rules, INTENT and other records;
   - commands and locations that agents cannot find by looking.
3. Check each line: an agent needs it before it opens another file, no other project file holds it, and one look cannot find it. Move or remove each line that fails. A skill starts by its own description, so name a skill only for a project case that its description does not cover.
4. For each agent tool, check its current official documentation for how it loads instructions.
5. If a tool needs a different entry file, make that file a small link or import. Load the shared content only once.

### Tools and connections

Use the lightest rules that fit the project. If a useful strict check would fail on old code, use a baseline. For each chosen part, use the rule that applies:

- **Function evidence:** show the result that a user or caller sees. A static check cannot replace it.
  - If product code exists, include a real test or another repeatable check of a key function.
  - If product code does not exist, prove the test tool with temporary examples. Record what future product code must show.
  - If the work is not code, use a repeatable check with a clear result. If there is none, record the gap.
- **Start command:** set it. If nothing can start yet, record what is missing.
- **One check command:** run every chosen check, and fail when any of them fails. Make the command read-only. Put fixes in a separate command.
- **Commit and final checks:** set up pre-commit hooks that run light checks at commit time, such as formatting, lint, typecheck and fast tests, and check the commit message. Run the one check command before push or at another suitable final gate. Document how a clean copy turns on its local hooks.
- **Agent hook:** if the rules owner chose a guardrail, set up agent hooks that block dangerous git commands, such as push, reset --hard, clean and branch -D, and the other commands that the owner names, before they execute. For each hook, use a fast check and a short, clear error at the useful event. Record whether it can block. Treat it as feedback, not as a security boundary.
- **Context warning:** check each agent tool's current documentation for how it shows context use.
  - If its status line command receives `context_window.used_percentage`, as in Claude Code and Antigravity CLI, use `node context-window.mjs status` from [context-window.mjs](../assets/context-window.mjs) as the status line command. It shows the use and warns at the set share. It keeps only each recent session's latest share in `~/.agents/context-window/state.json` so the hook can read it, with no history.
  - In Claude Code, add `node context-window.mjs warn` as a `UserPromptSubmit` or `PostToolUse` hook, so that the agent also gets the warning once.
  - If a tool offers only built-in status line items, turn on its context item. Then only the person sees the use. Record that the agent gets no warning.
  - A status line setting is often personal. Put the project's copy where people can turn it on, and show the setting in the diff review.
- **Handoff:** give it the handoff format in [`SKILL.md`](../SKILL.md#report).
- **Decision trail:** if it is in scope, copy [decision-trail.mjs](../assets/decision-trail.mjs) into the project.
  1. Add a row only when the agent decides something itself that differs from the spec or fills a gap the spec leaves. Skip other forks and completed steps.
  2. Run `node decision-trail.mjs <task-slug> <phase> <decision> <why> <evidence> <result>`. The script writes `.audit/<task-slug>.tsv` with the header `ts phase decision why evidence result`, adds the ISO 8601 time and keeps each cell on one line. Make `evidence` name the spec part that the decision differs from, plus a commit, file or output path.
  3. Never edit old rows. Add a new row that replaces a wrong one. Before the handoff, add a row for any such decision that is missing.
  4. Link the handoff to the trail. Add `.audit/` to the ignore rules unless the project commits it.
- **Settings:** make editor settings, hooks and CI use the same project configuration where possible. Add ignore rules, line-ending settings and safe example settings when they are in scope. Set the declared runtime version, such as `engines`, so that it meets the minimum of every tool that the project installs.
- **Portable files:** a project file must not need a skill, tool or path that exists only on one machine. If the entry point names a skill, keep the skill in the project, such as in `.agents/skills/`, or leave the pointer out.
- **Tickets:** agree on one source for specs and tickets, the ticket format and the method for ordering work. Create one task index if the source is in the project. If the source is external, test read access and keep credentials out of the project. Before you test write access, get approval for the exact test and its cleanup. Without approval, report write access as "not checked". If `to-epic` is available, name it as the skill that checks dependencies and order.

If another installed skill would make some of these changes, use it only if all its changes fit the chosen scope. Otherwise, make the same change by hand or leave it out.

**Done when** each chosen part is ready in the working tree or has a reported gap, and `node harness/scripts/loop-check.mjs` passes if it exists. Other local changes are preserved. Each project file must make sense without this skill and without anything that exists only on this machine.

## 4. Prove the changes

1. Use the [proof method](proof.md) for each new or changed check and each connection that you can test before the review.
2. Run the one check command if there is one. Confirm that it passes, or that a baseline covers each remaining failure.
3. Follow the project's written setup steps and run its checks. Check the clean copy with the [proof method](proof.md).
4. If the project can start, start it. Check one result as a user would.
5. Follow the End row of the action contract in `SKILL.md`. Correct each failure within the scope. Then repeat the affected proof.
6. List each part that can be tested only after it takes effect, such as an agent hook or server gate. Mark it "not checked".

**Done when** each chosen part has current evidence, a problem, or "not checked" with a reason.

## 5. Take effect

1. Follow [take effect](effect.md) for the set of changes. The diff must include each new or changed rule, check, entry instruction, permission, hook, glossary entry and INTENT entry. One person with both owner roles can approve everything in one reply.
2. After the changes are kept, start a new agent session if possible. Ask it for the main commands and where the rules are. Otherwise, report this test as "not checked".
3. If a kept part has a problem that needs a new change, return to step 3 for that part.

Report parts outside the scope only as possible additions. They do not affect the setup result.

**Done when** the kept changes meet the **Done when** condition in [take effect](effect.md). Setup is **complete** when every chosen part was kept, or its owner rejected it. Otherwise, setup is **incomplete**. List each gap, each accepted gap and the next decision.
