<div align="center">

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/homeostat/poster.svg" alt="Homeostat poster: a loop through setup, doctor and retro around a needle held in balance" width="900">

# Homeostat

**Correct your agent. Make it stick.**

A self-maintaining **harness** for AI agents: the instructions, checks, hooks and lessons in your project, kept working by a loop whose design is **verified with TLA+**.

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 22.20+](https://img.shields.io/badge/node-22.20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Output: files in your project](https://img.shields.io/badge/output-files%20in%20your%20project-3b82f6)](#what-you-keep)
[![Loop design: TLA+ verified](https://img.shields.io/badge/loop%20design-TLA%2B%20verified-6f42c1)](#why-you-can-trust-the-loop)

[See it work](#it-found-a-hook-that-approves-broken-commits) · [Install](#install) · [First run](#your-first-run) · [How it works](#how-it-works) · [FAQ](#faq)

</div>

## It found a hook that approves broken commits

We ran it on the Git hooks of its own repository:

> /homeostat doctor Check only the Git hooks. You may add temporary errors in this clone.

The hooks were there, connected and passing. From the report:

> Two of the three hooks do what they claim. The pre-push hook can approve a commit that is broken.

> - **Pre-push hook:** `problem: it checks the files on disk, not the commit being pushed`. I committed a broken link: the hook refused the push. I repaired the link on disk without committing: the hook passed, and the commit still held the broken link. With the repair committed, it passed correctly.

> - **Commit message hook:** red on `updated stuff`, green on `docs: explain setup`.

That is the difference between a check that exists and a check that works. Homeostat says "proved" only after it has seen a check fail on a bad example and pass on a good one. [Read the full report](https://github.com/ClydeShen/skills/blob/main/incubator/homeostat/examples/doctor-commit-hooks.md).

## Does this sound familiar?

- **You give the same correction in every session.** Homeostat saves it as a lesson. If the mistake comes back, the lesson becomes a check or a short rule.
- **`AGENTS.md` only grows, and the agent still misses things.** Each rule gets one home, and short routers tell the agent what to read and what to skip.
- **The agent changes one place and forgets the others.** Folders, files and functions use one word for one idea, so a single search finds everything a change affects.
- **Nobody dares to delete a rule.** Each rule records why it exists and where it came from. The ones that no longer help are proposed for removal.

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into:

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill homeostat
```

Then start a new agent session. You need Git, Node.js 22.20 or later, and an agent that can edit files and run commands in your project.

## Your first run

Start with the command that only looks:

```text
/homeostat doctor
```

It checks the instructions, checks and hooks you already have, asks before any temporary edit, and ends with at most one thing to do next. Nothing to check yet? Start small:

```text
/homeostat setup Add an AGENTS.md, a place for lessons, and prove my existing test command
```

## How it works

```mermaid
flowchart LR
  S["<b>setup</b><br/>build and prove"] --> W["Your daily work"]
  W -->|"you correct the agent"| L["Lesson"]
  L -->|"it happens again"| R["<b>retro</b>"]
  R -->|"a proved check<br/>or a short rule"| W
  D["<b>doctor</b><br/>read-only"] -.->|"does it still work?"| W
```

| Command             | Use it when                               | What it does                                                                              |
| ------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `/homeostat setup`  | A part is missing or your project changed | Builds the parts you choose and proves each check. You keep what you want from the diff.  |
| `/homeostat doctor` | You wonder whether it all still works     | Follows each hook and check from its trigger to its tool and reports what it could prove. |
| `/homeostat retro`  | Mistakes repeat, or the rules feel heavy  | Turns repeated lessons into checks or short rules and proposes what to remove.            |

Add a target in plain words to any of them, such as `/homeostat doctor Check only the commit hook`.

### Why you can trust the loop

People run the three commands in any order, on different days, in different sessions. We modelled that loop in TLA+, and its model checker explored every order within the model's limits. No prevention takes effect without your approval, doctor changes nothing, and a repeated lesson gets resolved as long as someone runs retro. We also removed each safeguard from the model in turn, and each time the check failed, so every one of them is needed.

This verifies the design of the loop. It cannot guarantee that an agent follows every instruction, which is why the result of each check is tested in your project.

## What you keep

Plain files in your project. They keep working in a new session, with another agent, and after you uninstall the skill.

| File                  | What it holds                                                                |
| --------------------- | ---------------------------------------------------------------------------- |
| `AGENTS.md`           | A short entry point: what to read first and the command that runs the checks |
| `harness/AGENTS.md`   | A router: which file answers which question                                  |
| `harness/lessons.md`  | Corrections and mistakes, waiting to be used                                 |
| `harness/registry.md` | Why each rule and check exists, and where it came from                       |
| `harness/rules/`      | Short rules, such as how to name and place things                            |

You choose the parts. Doctor never reports an unused part as a problem.

## FAQ

<details>
<summary><strong>Will it change my project without asking?</strong></summary>

Setup and retro edit your working tree, and you decide in the diff what stays. Recording a lesson is the one thing they do directly. Doctor is read-only and asks before a temporary edit. It does not commit, push or change an outside system unless you ask. These are instructions to your agent, not a permission system, so keep your agent's own permissions on.

</details>

<details>
<summary><strong>Does it replace my linter, tests or hooks?</strong></summary>

No. It connects and proves the tools you already use, and adds a tool only when you approve it. It does not fix product bugs or decide your goals.

</details>

<details>
<summary><strong>How well does it work?</strong></summary>

The [evaluation record](https://github.com/ClydeShen/skills/blob/main/incubator/homeostat/evaluation.md) compares results with and without the skill, and lists the cases it still gets wrong.

</details>

<details>
<summary><strong>Why the name?</strong></summary>

W. Ross Ashby built the homeostat in 1948: a machine that noticed when it drifted out of balance and adjusted itself until it was stable again. This one does that for your harness.

</details>

## License and feedback

[MIT](./LICENSE). Did it miss a check, or change something you did not want? [Tell us](https://github.com/ClydeShen/skills/issues/new), with the command, the report and your agent. More skills for agents are in [this collection](https://github.com/ClydeShen/skills).
