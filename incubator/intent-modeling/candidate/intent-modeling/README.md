<div align="center">

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/intent-modeling/poster.svg" alt="Intent Modeling poster: a constellation of linked decisions around one that changes" width="900">

# Intent Modeling

**Know which decision a change will break, before you make it.**

An **ontology of your intent**: your goals, limits, bets and rejected ideas, linked so that your agent can derive what a request affects instead of guessing.

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 22.20+](https://img.shields.io/badge/node-22.20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Output: one INTENT.json](https://img.shields.io/badge/output-one%20INTENT.json-3b82f6)](#what-you-keep)
[![Exports to OWL tools](https://img.shields.io/badge/exports-Turtle%20for%20OWL%20tools-6f42c1)](#faq)

[See it work](#a-good-goal-and-an-idea-you-already-rejected) · [Install](#install) · [First conversation](#your-first-conversation) · [How it reasons](#how-it-reasons) · [FAQ](#faq)

</div>

## A good goal, and an idea you already rejected

LedgerBridge is a made-up invoicing service. Someone on the team suggests:

> Bookkeepers still need five days to close the month. Let's keep invoices in live two-way sync with BookSuite, through its webhook.

An agent could start building that today. With the project's intent model, it answers first:

> **Conflicts:** the goal is right, but this brings back an idea you rejected and relies on something that no longer works.
>
> - `exclusion-realtime-sync` rules out real-time two-way sync. Your reason: "The 2025 pilot produced reconciliation errors."
> - The webhook relies on `assumption-erp-webhooks`, which is **broken**. BookSuite stopped accepting inbound webhooks in October 2026, and every push since then has returned an error.
>
> **Smallest change:** send approved invoices one way, through BookSuite's own API instead of a webhook. This still serves `intent-invoices-in-erp`, which contributes to `intent-faster-close`.

It did not only say no. It kept the goal, named the two problems and offered a version that fits. [See the recorded run](https://github.com/ClydeShen/skills/blob/main/incubator/intent-modeling/examples/rejected-sync-returns.md).

## Does this sound familiar?

- **An idea you rejected last month is back.** Rejected directions are kept with their reasons, so a new session does not revive them.
- **The story shipped, and the goal did not move.** Stories and their acceptance examples are checked against the signal that shows the goal is reached.
- **The agent treats its own guess as your decision.** Everything is marked as said by you or inferred. Nothing inferred is saved until you confirm the exact edit.
- **Old code is mistaken for what you want.** Code shows what the system does today. An unexplained rule is marked unknown, not turned into a requirement.
- **It asks too many questions.** It looks for the answer first, and asks only when the work cannot go on without your decision.

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into:

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill intent-modeling
```

Then start a new agent session. You need Node.js 22.20 or later and an agent that can write files and run commands in your project.

## Your first conversation

```text
/intent-modeling Say back what I want from this project, then help me record it.
```

The agent tells you what it understood and which parts it inferred. Correct it, then confirm the entries you want to keep. After that, ask in your normal work:

- `If we change <a rule or decision>, what else changes?`
- `Check this story and its acceptance examples against our intent.`
- `Someone wants <a feature>. Which of our goals does it serve?`

**Skip it** for routine tasks whose goal and limits are already clear.

## How it reasons

Notes can only be read back. An ontology gives each entry a type and each link a fixed meaning, so there is something to follow. This is the part of the model behind the answer above:

```mermaid
flowchart LR
  I["<b>goal</b><br/>invoices arrive<br/>without typing"] -->|contributes to| G["<b>goal</b><br/>close the month<br/>in two days"]
  G -->|addresses| P["<b>problem</b><br/>closing takes<br/>five days"]
  I -->|rests on| A["<b>bet</b><br/>webhooks are accepted<br/><i>broken</i>"]
  X["<b>rejected</b><br/>live two-way sync"] -.->|rules out| R(["the request"])
  R -.->|would serve| I
```

From a request, the agent looks in three directions:

- **Up:** which goal does it serve, and which problem does that goal address?
- **Sideways:** which limits still hold, and which ideas are ruled out?
- **Down:** which bets does it rely on, and which rules change with it?

A bundled script finds the related entries and their links, so the agent reads the part it needs, and each finding can name the entries behind it. When you add a goal, the agent also proposes how it links to the others, and you confirm them together.

## What you keep

One file, `INTENT.json`, in your project. An entry looks like this:

```json
{
  "id": "exclusion-realtime-sync",
  "meaning": "The project does not offer real-time two-way sync with customers' accounting systems.",
  "reason": "The 2025 pilot produced reconciliation errors.",
  "status": "stated",
  "basis": ["source-priya-nov"]
}
```

`stated` means that you said it, and `basis` points to your words. It is plain JSON. It stays in your project if you uninstall the skill, but then nothing keeps it current.

## FAQ

<details>
<summary><strong>How is this different from a memory or a decision log?</strong></summary>

Those record what was said. This records what you want and how the parts depend on each other, so the agent can work out consequences nobody wrote down.

</details>

<details>
<summary><strong>Will it change my files without asking?</strong></summary>

`INTENT.json` changes only after you confirm the exact edit. This is an instruction to your agent, not a permission system, so review the diff as usual.

</details>

<details>
<summary><strong>Does it send my goals anywhere?</strong></summary>

The bundled scripts make no network calls. Your agent still sends what it reads to the model you chose.

</details>

<details>
<summary><strong>Can I open the model in an ontology tool?</strong></summary>

Yes. `/intent-modeling export` writes a Turtle (`.ttl`) file to your system's temporary folder. Tools such as Protégé can open it and reason over it.

</details>

<details>
<summary><strong>How well does it work?</strong></summary>

The [evaluation record](https://github.com/ClydeShen/skills/blob/main/incubator/intent-modeling/evaluation.md) compares results with and without the skill, and lists the cases it still gets wrong.

</details>

## License and feedback

[MIT](./LICENSE). Did it judge something wrongly, or ask a question it should not have? [Tell us](https://github.com/ClydeShen/skills/issues/new), with the request, the reply and your agent. More skills for agents are in [this collection](https://github.com/ClydeShen/skills).
