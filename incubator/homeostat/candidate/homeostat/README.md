<div align="center">

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/homeostat/poster.svg" alt="Homeostat poster: a loop through setup, doctor and retro around a needle held in balance" width="900">

# Homeostat

**Set up your project's harness for AI agents (instructions, checks, hooks and lessons) and keep it working. Repeated corrections become checks that run by themselves, the harness explains and limits itself, and the loop is verified with TLA+.**

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 22.20+](https://img.shields.io/badge/node-22.20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Agents: any skills.sh agent](https://img.shields.io/badge/agents-any%20skills.sh%20agent-D97757)](#install)
[![Output: files in your project](https://img.shields.io/badge/output-files%20in%20your%20project-3b82f6)](#what-you-get)
[![Standalone](https://img.shields.io/badge/standalone-no%20other%20skills%20needed-10b981)](#faq)
[![skills.sh](https://img.shields.io/badge/skills.sh-homeostat-000000)](https://www.skills.sh/clydeshen/skills/homeostat)

![AGENTS.md](https://img.shields.io/badge/-AGENTS.md-1f2937?style=flat-square)
![Git hooks](https://img.shields.io/badge/-git%20hooks-F05032?style=flat-square)
![Lint and tests](https://img.shields.io/badge/-lint%20%C2%B7%20tests-6f42c1?style=flat-square)
![Guardrails](https://img.shields.io/badge/-guardrails-0078D4?style=flat-square)
![Lessons](https://img.shields.io/badge/-lessons-F08705?style=flat-square)
![Agent skill](https://img.shields.io/badge/-agent%20skill-0ea5e9?style=flat-square)

[Install](#install) · [Why use it](#why-use-it) · [How it works](#how-it-works) · [See it work](#see-it-work) · [Try it](#try-it) · [FAQ](#faq)

</div>

---

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into and handles the rest:

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill homeostat
```

Start a fresh agent session and confirm that `homeostat` appears in its skill list. The skill needs an agent that reads `SKILL.md`, edits files and runs terminal commands in your project, Git, and Node.js 22.20 or later (24 recommended).

## Why use it

Agents forget. A correction you give today is gone in the next session, so you give it again. Meanwhile `AGENTS.md` keeps growing, a hook gets skipped, a lint rule stops running, and nobody notices until it matters.

| Without it                                     | With it                                                                                                        |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **The same correction, session after session** | It becomes a short lesson; a lesson that recurs becomes a check or a concise rule.                             |
| **A check you think runs, but does not**       | Each hook and check is followed from its trigger to the tool, and proved red on a bad example, then green.     |
| **An `AGENTS.md` that only grows**             | Each rule has one home, routers tell the agent what to skip before it opens a file, and dead rules are pruned. |
| **Nobody knows why a rule exists**             | Each rule records where it came from and what it derives from, so a later change finds its root.               |
| **Setup that only works for one agent**        | Everything lives in your project and keeps working in a new session, with another agent and after uninstall.   |

## How it works

Three commands close the loop. Corrections become lessons, recurring lessons become checks, and doctor confirms that the checks still bite. **Verified, not just described.** The loop is modeled as one state machine in which daily work, setup, doctor and retro can start in any order, at any time. The TLA+ model checker verified its safety and liveness properties over every order in which people enter the loop, and each fix in the skill's text is shown to be needed by a model run that fails without it.

## A harness that explains itself

As a harness grows, an agent can drown in its own instructions. Homeostat adapts [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021) (ICM) so the harness explains and limits itself:

- **Self-explaining.** Each layer has a router, `AGENTS.md`, whose rows say when to read which file and when that is enough. An agent with no memory of the project can tell what to read and what to skip from paths, names and routers alone, before it opens a file.
- **Self-limiting.** Each rule lives in one file and is linked elsewhere. Doctor reports a router or entry file that repeats another file, points nowhere or grows too heavy.
- **Named as one vocabulary.** Paths, files and identifiers use one word for one idea, so an agent finds the right place without opening the wrong ones, and one search finds everything a change affects.
- **Scoped.** However large the harness becomes, the agent reads only what the task in front of it needs.

## Why the name

The name is borrowed from W. Ross Ashby's homeostat, a cybernetics machine from 1948 that sensed drift and adjusted itself to stay within bounds. Homeostat does the same for your project's harness: it notices drift, such as a repeated correction, a dead rule or a skipped check, and corrects it.

```mermaid
flowchart LR
  S["/homeostat setup<br/>build and prove"] --> W["Daily work"]
  W -->|"a correction"| L["lessons.md"]
  L -->|"it recurs"| R["/homeostat retro"]
  R -->|"a proved check<br/>or a short rule"| W
  D["/homeostat doctor<br/>read-only"] -.->|"does it still work?"| W
```

| Command             | What happens                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/homeostat setup`  | You choose a small scope. The agent builds it in your working tree and proves each check. You review the diff and keep what you want. |
| `/homeostat doctor` | Checks the parts your project uses without changing anything, and suggests at most one useful next step.                              |
| `/homeostat retro`  | Turns repeated or serious lessons into checks or short rules, and removes what no longer helps. You review the diff.                  |

Add a target in plain words, such as `/homeostat setup Put project documents in documentation/` or `/homeostat doctor Check only the commit hook`.

## See it work

> This report is **illustrative** of the format, not a recorded run.

**You say:**

> `/homeostat doctor`

**What you get back:**

> **Done**
>
> - `npm run check` runs lint, format and tests: **proved** (red on a planted unused variable, green after removing it).
> - Commit message hook: **problem:** `.husky/commit-msg` calls `commitlint`, but `commitlint` is not installed, so every message passes.
> - `AGENTS.md` line 12 repeats the test command from `package.json`: **problem:** a copy that will go stale.
>
> **Not done**
>
> - Pre-push hook: **not checked: needs approval** (its proof needs a temporary bad commit).
>
> **Your action**
>
> - Next: install `@commitlint/cli` so the commit hook checks what it claims (need 3, harm 2, cost 1). Run `/homeostat setup` to add it.

Every item ends in one of three verdicts: `proved`, `problem` or `not checked` with its reason. "Working" means proved, never assumed.

## What you get

Files in your project, which you review in the diff before keeping:

| File or folder        | What it holds                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------- |
| `AGENTS.md`           | A short entry point: what to read first and the one command that runs every check.          |
| `harness/AGENTS.md`   | A router: which harness file answers which question, so the agent opens only that.          |
| `harness/lessons.md`  | Corrections and mistakes, each with a class and a state, waiting for retro.                 |
| `harness/registry.md` | One entry per rule, check and policy: why it exists and where it comes from.                |
| `harness/scripts/`    | Small Node.js scripts, such as `loop-check.mjs`, a read-only check of lessons and registry. |
| Hooks and checks      | Your own tools (lint, format, tests, Git hooks), connected and proved.                      |

## Try it

In a project you can experiment with, run the loop once:

1. **`/homeostat setup`**: pick a small scope, such as `AGENTS.md`, the core `harness/` files and one existing test command. Review the diff and the red-green proof, then keep what you want.
2. **`/homeostat doctor`**: see that it reports problems only in parts you use, changes no file and ends with one next step.
3. **`/homeostat retro`**: after some real work, turn repeated lessons into proved checks or short rules.

## FAQ

<details>
<summary><strong>Will it change my project without asking?</strong></summary>

Setup and retro work in your working tree, and a change takes effect only when you keep it in the diff review. Doctor is read-only and asks before any temporary edit it needs for a proof. It never commits, pushes or changes an outside system unless you ask. These are instructions the agent follows, not permission controls: use your agent's permissions and review diffs, and run untrusted projects in an isolated environment.

</details>

<details>
<summary><strong>Does it replace my tools?</strong></summary>

No. It reuses the linters, formatters, test runners and hook tools your project already has, and adds a tool only when you approve it. It does not fix product bugs, plan tickets or decide your project's goals.

</details>

<details>
<summary><strong>Does my project have to use every part?</strong></summary>

No. A checklist suggests parts that could help; it never decides what your project must have. Doctor checks only the parts you use and never reports an unused part as a problem.

</details>

<details>
<summary><strong>How well does it work?</strong></summary>

It passed 33 of 33 work cases, 9 of 9 model checks of its state machine, and two trials of the full loop in real projects (a Python CLI and a team Node.js project). The [evaluation record](https://github.com/ClydeShen/skills/blob/main/incubator/homeostat/evaluation.md) has the details and the open limits.

</details>

## License

[MIT](./LICENSE).

A check it missed, or a change you did not want? Share the command, the report or diff, your agent and model and your project's stack in [a new issue](https://github.com/ClydeShen/skills/issues/new).
