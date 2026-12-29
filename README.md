<div align="center">

# Skills for AI Agents

**Your agent is smart. It just doesn't remember.**

[![skills.sh installs](https://skills.sh/b/ClydeShen/skills)](https://skills.sh/ClydeShen/skills)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-0ea5e9)](https://agentskills.io)

</div>

Which of these happened to you this week?

| It sounds like                                               | Start with                                                      |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| "I need an architecture diagram for tomorrow's review."      | [Architecture Diagram](./skills/architecture-diagram/README.md) |
| "I already told it not to do that. Twice."                   | [Homeostat](./skills/homeostat/README.md)                       |
| "We rejected that idea last month. Why is it back?"          | [Intent Modeling](./skills/intent-modeling/README.md)           |
| "This draft reads like an AI wrote it, and lost my caveats." | [Tech Humanizer](./skills/tech-humanizer/README.md)             |

A skill is a folder of instructions and scripts that your agent loads when a task calls for it. Each one here works on its own and leaves its result as files in your project, so it is still there when the chat ends.

---

## Architecture Diagram

<a href="./skills/architecture-diagram/README.md"><img src="./incubator/architecture-diagram/poster.svg" alt="Architecture Diagram poster: services in a boundary joined by directed connectors" width="900"></a>

**Describe your system. Get a diagram you can defend in a design review.** Write how it works in plain text; get a draw.io file you can keep editing, a picture for the wiki, and a note on anything in your description that does not add up.

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill architecture-diagram
```

<a href="./skills/architecture-diagram/README.md"><img src="./incubator/architecture-diagram/examples/cross-cloud-private-api/diagram.png" alt="A diagram of private access from Azure to AWS: spoke, hub and DNS networks in Azure joined by a VPN and a Transit Gateway to three VPCs and the workload accounts in AWS" width="900"></a>

<sub>Drawn by the skill from a text description. Unedited output.</sub>

[See the text behind this picture, and the mistake it found →](./skills/architecture-diagram/README.md)

---

## Homeostat

<a href="./skills/homeostat/README.md"><img src="./incubator/homeostat/poster.svg" alt="Homeostat poster: a loop through setup, doctor and retro around a needle held in balance" width="900"></a>

**Correct your agent. Make it stick.** Homeostat sets up your project's **harness**: the instructions, checks, hooks and lessons that guide your agent. A correction becomes a lesson; if the mistake comes back, the lesson becomes a check or a short rule. The design of that loop is **verified with TLA+**.

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill homeostat
```

[See what it finds in a project →](./skills/homeostat/README.md)

---

## Intent Modeling

<a href="./skills/intent-modeling/README.md"><img src="./incubator/intent-modeling/poster.svg" alt="Intent Modeling poster: a constellation of linked decisions around one that changes" width="900"></a>

**Know which decision a change will break, before you make it.** Intent Modeling builds an **ontology of your intent**: your goals, limits, bets and rejected ideas, and how they depend on each other. Your agent follows those links to work out what a change would reach, instead of guessing.

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill intent-modeling
```

[See an example answer →](./skills/intent-modeling/README.md)

---

## Tech Humanizer

<a href="./skills/tech-humanizer/README.md"><img src="./incubator/tech-humanizer/poster.svg" alt="Tech Humanizer poster: structure, polish, and verification flow" width="900"></a>

**Make technical prose read as human, without losing a single fact.** Tech Humanizer restructures drafts around what the reader needs first, removes AI filler and unnecessary em dashes, and verifies numbers, code, citations, and caveats with deterministic scripts.

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill tech-humanizer
```

[See how it rewrites and checks prose →](./skills/tech-humanizer/README.md)

---

## Before you install

Read a skill before you run it, whoever wrote it. Each release here is an exact package that the owner approved, and its page on [skills.sh](https://skills.sh/ClydeShen/skills) shows the results of independent security audits. To build and check your own skills the same way, borrow the [lifecycle playbook](./knowledge/skill-lifecycle/README.md).

**Tried one?** [Tell us what happened](https://github.com/ClydeShen/skills/issues/new): what you asked, what you got and what you expected instead.

<sub>Working on this repository? Start with [AGENTS.md](./AGENTS.md).</sub>
