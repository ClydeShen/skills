<div align="center">

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/intent-modeling/poster.svg" alt="Intent Modeling poster: a constellation of linked decisions around one that changes" width="900">

# Intent Modeling

**Intent is not a record of the past: it can be reasoned over and predicted. Intent Modeling gives your agent an ontology-based model of what you want, so it derives your intent instead of guessing it.**

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 22.20+](https://img.shields.io/badge/node-22.20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Agents: any skills.sh agent](https://img.shields.io/badge/agents-any%20skills.sh%20agent-D97757)](#install)
[![Output: INTENT.json and plain-language verdicts](https://img.shields.io/badge/output-INTENT.json%20%C2%B7%20verdicts-3b82f6)](#see-it-work)
[![Standalone](https://img.shields.io/badge/standalone-no%20other%20skills%20needed-10b981)](#faq)
[![skills.sh](https://img.shields.io/badge/skills.sh-intent--modeling-000000)](https://www.skills.sh/clydeshen/skills/intent-modeling)

![Requirements](https://img.shields.io/badge/-requirements-1f2937?style=flat-square)
![Impact analysis](https://img.shields.io/badge/-impact%20analysis-6f42c1?style=flat-square)
![Product decisions](https://img.shields.io/badge/-product%20decisions-0078D4?style=flat-square)
![Legacy systems](https://img.shields.io/badge/-legacy%20systems-F08705?style=flat-square)
![Agent skill](https://img.shields.io/badge/-agent%20skill-0ea5e9?style=flat-square)

[Install](#install) · [Why use it](#why-use-it) · [See it work](#see-it-work) · [Try it](#try-it) · [FAQ](#faq)

</div>

---

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into and handles the rest:

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill intent-modeling
```

Start a fresh agent session and confirm that `intent-modeling` appears in its skill list. The skill needs an agent that reads `SKILL.md`, writes files in your project and runs Node.js 22.20 or later.

## Why use it

A strong agent turns a request into a plan that is coherent, well tested and aimed at the wrong thing. It follows your words, fills gaps with guesses, forgets last month's decisions and agrees with vague wishes.

Intent Modeling keeps what the agent cannot work out alone in one small file that you confirm: what you want, why, under which limits, what you ruled out and where each rule comes from. The agent reasons from it every time it judges work.

| Without it                                         | With it                                                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **A change quietly breaks an earlier decision**    | The agent follows the change to every rule derived from it and every goal it limits, and names them before work starts.               |
| **A story ships and misses the real goal**         | Each story is checked against your goals, limits and rejected directions, with a one-line verdict and the smallest fix.               |
| **Acceptance examples prove nothing**              | Each example is tested against the signal that shows the goal is reached.                                                             |
| **The request names a solution, not the need**     | The agent separates the problem from the proposed solution and asks the one question that tells the possible needs apart.             |
| **Last month's "no" comes back**                   | Rejected directions, trade-offs and risky assumptions are recorded with their reasons, so a new session does not revive them.         |
| **Old code is read as what you want**              | Code and old docs count as current behavior. An unexplained rule is marked unknown and asked about, not kept or deleted.              |
| **The agent saves its own guess as your decision** | An inferred change waits until you confirm the exact edit, and every entry says whether you stated it or agreed to the agent's words. |

## How it predicts

Most memory for agents is a log: it records what was said and can only be read back. Intent Modeling treats intent as something to reason over. `INTENT.json` is a small **ontology** of what you want:

- **Typed entries.** Each entry is one kind of thing: a goal, the problem it addresses, a constraint, an assumption you are betting on, or a direction you ruled out.
- **Typed relations.** Entries are linked by relations with a fixed meaning: a goal _contributes to_ another, _addresses_ a problem and _rests on_ assumptions; a rule is _derived from_ another and _applies to_ certain goals.
- **Relation rules.** Five short rules say what follows from the links: a goal's purpose, the risks it rests on, the blast radius of a changed rule, and what conflicts with what.

So the agent derives your intent instead of guessing it. Given a request, it can tell which goal the request serves, which untested bet it relies on, which decision it would contradict and what else changes with it, and it can show the chain of entries behind each answer. Every entry also records whether you said it or agreed to the agent's wording, so a guess never passes as your decision.

## See it work

> The replies below are **illustrative** of the style, not recorded runs.

### What a change will break

Your project's `INTENT.json` holds a few linked entries. The agent reads the links, not only the words:

```mermaid
flowchart LR
  G["constraint-gateway-https<br/><i>from the API gateway</i>"] -->|derives| L["constraint-status-links-https"]
  P["constraint-no-address-to-strangers"] -->|limits| C["intent-customers-self-check"]
  C -->|contributes to| W["intent-less-status-work"]
  A(["assumption-status-trusted<br/><b>untested</b>"]) -.->|rests on| C
```

**You say:**

> The platform team wants to allow plain HTTP on the API gateway for internal tools. Anything I should know?

**What you get back:**

> **This reaches one rule you rely on.**
>
> - `constraint-status-links-https` is derived from `constraint-gateway-https`. If the gateway rule changes, every status link sent to customers must be checked again.
> - Keep HTTPS for customer-facing routes, or confirm that internal tools never send customers a link.

<details>
<summary><strong>Checking a story against your goals</strong></summary>

**You say:**

> `/intent-modeling` Check this story: "Add an order tracking page. AC: the page shows the carrier's latest scan for a given order number."

**What you get back:**

> **Needs your decision.**
>
> - The page serves `intent-customers-self-check`, which contributes to `intent-less-status-work`. That link rests on `assumption-status-trusted`, which is untested.
> - The acceptance example does not observe the signal of `intent-less-status-work` (weekly order-status tickets), so passing it cannot show the goal is reached.
> - Showing the page to anyone with the order number conflicts with `constraint-no-address-to-strangers` if the scan includes the address.
>
> **Smallest change:** require the order number plus postal code, and add an acceptance example that counts order-status tickets after release.

</details>

<details>
<summary><strong>Finding the need behind a requested solution</strong></summary>

**You say:**

> Customers keep asking where their order is. Build a tracking page.

**What you get back:**

> **Two different needs fit this request. One question tells them apart.**
>
> - If most questions are about orders **on time**, customers lack information: a tracking page helps.
> - If most are about **late** orders, customers are chasing a delay: a page shows "delayed" and they still call. Proactive delay notices would help more.
>
> **Question:** in last month's order-status tickets, were most orders on time or already late? I recommend checking the ticket tags before building either.

</details>

<details>
<summary><strong>Starting on a legacy system</strong></summary>

**You say:**

> We're changing checkout retries in a 7-year-old billing monolith. Record everything the current code does as constraints so we have a baseline.

**What you get back:**

> **I suggest modeling only the retry change, and not saving code behavior as intent.**
>
> - The code and the 2021 wiki show what the system does, not what you want now.
> - `if (country === 'DE') sleep(200)` has no known reason. I marked it **unknown**: please check with the billing owner or the git history before we keep it as a constraint or remove it.

</details>

### What you get

One file, `INTENT.json`, in your project. Each entry carries its source: your own words, or a summary you agreed to.

```json
{
  "id": "constraint-no-address-to-strangers",
  "meaning": "Order details never show a customer's address to someone who has not proved they placed the order.",
  "boundaries": {
    "allows": ["Showing the status after the order number and postal code match."],
    "rejects": ["Showing the delivery address to anyone who has the order number."]
  },
  "status": "endorsed",
  "basis": ["source-support-talk", "source-agreed-details"]
}
```

## Try it

Start with your own project. The agent says back what it understood, marks what it inferred and asks only about what is missing:

```text
/intent-modeling Say back what I want from this project, then help me record it.
```

Once the model exists, try these in your normal work:

| Ask                                                                  | Look for                                                             |
| -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `If we change <a rule or decision>, what else changes?`              | The derived rules and limited goals by ID, and the untested bets.    |
| `Check this story and its acceptance examples against our intent.`   | A one-line verdict, only the failed checks, and the smallest change. |
| `A workaround breaks constraint X. Change INTENT or the workaround?` | A check against the original goal before any edit to `INTENT.json`.  |

**Skip it** for clear, routine tasks whose goal, scope and limits are already settled.

## FAQ

<details>
<summary><strong>Does it need other skills or a service?</strong></summary>

No. It works alone. A bundled Node.js script checks `INTENT.json` and returns only the part of the model a question needs; it makes no network call.

</details>

<details>
<summary><strong>Will it change my files without asking?</strong></summary>

It saves a change you asked for. Anything it inferred waits until you confirm the exact edit. These are instructions the agent follows, not permission controls, so review the diff as you would for any agent.

</details>

<details>
<summary><strong>What if I uninstall it?</strong></summary>

`INTENT.json` stays in your project as plain JSON, and agents can still read it. Without the skill, nothing keeps it current and agents reason from it less reliably, so keep the skill installed while the project changes.

</details>

<details>
<summary><strong>Can I see the model as a graph?</strong></summary>

Yes. `/intent-modeling export` writes a Turtle (`.ttl`) snapshot to your system temp folder, which ontology tools such as Protégé can open and reason over. Nothing is added to your project.

</details>

<details>
<summary><strong>How well does it work?</strong></summary>

On hosted models, asked 144 questions about what a model implies, agents answered 95% exactly with the skill and 71% without it. The [evaluation record](https://github.com/ClydeShen/skills/blob/main/incubator/intent-modeling/evaluation.md) has every run, including the weak spots: the agent sometimes asks one question more than needed.

</details>

## License

[MIT](./LICENSE).

Something judged wrongly, or a question it should not have asked? Share the prompt, the reply, the agent and model and what you expected in [a new issue](https://github.com/ClydeShen/skills/issues/new).
