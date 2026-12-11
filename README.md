<div align="center">

# Skills for AI Agents

**Good results shouldn't disappear with the chat.**

A skill is a folder of instructions and scripts that your agent loads when a task calls for it. Install one, describe the job in plain words, and keep the result.

[![skills.sh installs](https://skills.sh/b/ClydeShen/skills)](https://skills.sh/ClydeShen/skills)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-0ea5e9)](https://agentskills.io)

Each skill keeps something your agent would otherwise lose when the chat ends.<br>
Each works on its own: install the one that fits your problem.

[Intent Modeling](#intent-modeling) · [Homeostat](#homeostat) · [Architecture Diagram](#architecture-diagram)

</div>

---

## Intent Modeling

<a href="./skills/intent-modeling/README.md"><img src="./incubator/intent-modeling/poster.svg" alt="Intent Modeling poster: a constellation of linked decisions around one that changes" width="900"></a>

**Keeps your decisions.** Your agent builds what you asked for. Intent Modeling makes it build what you meant: it remembers your decisions, checks work against them and tells you what a change will break.

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill intent-modeling
```

- **Ask what a change will break** before the work starts, with every affected decision named.
- **Check a story or epic** against your goals, limits and rejected directions, and get the smallest fix.
- **Keep decisions across sessions**, so last month's "no" does not come back.

[See how it reasons and how to start →](./skills/intent-modeling/README.md)

---

## Homeostat

<a href="./skills/homeostat/README.md"><img src="./incubator/homeostat/poster.svg" alt="Homeostat poster: a loop through setup, doctor and retro around a needle held in balance" width="900"></a>

**Keeps your corrections.** Stop telling your agents the same thing twice. Homeostat turns each repeated correction into a check that runs by itself, and keeps your project's agent setup working as the project grows.

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill homeostat
```

- **Set up** `AGENTS.md`, checks and hooks for agent work, each proved to catch a bad example.
- **Diagnose** whether your hooks and checks still run, without changing a file.
- **Turn lessons into prevention**, and prune rules that stopped paying.

[See the loop and how to start →](./skills/homeostat/README.md)

---

## Architecture Diagram

<a href="./skills/architecture-diagram/README.md"><img src="./incubator/architecture-diagram/poster.svg" alt="Architecture Diagram poster: services in a boundary joined by directed connectors" width="900"></a>

**Keeps your system's picture.** Describe how your system works in plain text and get an editable architecture diagram with real cloud icons, ready for a design review.

```sh
npx --yes skills@1.7.4 add ClydeShen/skills --skill architecture-diagram
```

- **Bring a diagram to a design review** that shows who talks to whom and where the boundaries are.
- **Paste a picture into a wiki or document** without redrawing it by hand.
- **Keep editing** the same diagram in draw.io as the system changes.

[See real diagrams, what it checks and how to start →](./skills/architecture-diagram/README.md)

---

## About the releases

A skill is published only as an exact package that the owner has approved, and a published version is never edited in place. To build and check your own skills the same way, borrow the [lifecycle playbook and checklist](./knowledge/skill-lifecycle/README.md).

## Feedback

Try a skill and send what happened: your input, the first result and what you expected instead. Each skill's page has a feedback link.

<sub>Working on this repository? Start with [AGENTS.md](./AGENTS.md).</sub>
