<div align="center">

# Intent Modeling

**Let your AI predict what a request really needs, which decisions still hold and what a change will break — before it builds the wrong thing well.**

[![Stage: public trial](https://img.shields.io/badge/stage-public%20trial-f59e0b)](#status-limits-and-feedback)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-0ea5e9)](https://agentskills.io)
[![Agents: Claude Code & Codex](https://img.shields.io/badge/agents-Claude%20Code%20%C2%B7%20Codex-D97757)](#install)
[![Standalone: zero dependencies](https://img.shields.io/badge/standalone-no%20other%20skills%20needed-10b981)](#first-trial)
[![Output: plain-language verdicts & INTENT.json](https://img.shields.io/badge/output-plain%20language%20%C2%B7%20INTENT.json-3b82f6)](#see-it-work)

[Why use it](#why-use-it) · [Install](#install) · [See it work](#see-it-work) · [First trial](#first-trial) · [Limits & feedback](#status-limits-and-feedback)

</div>

---

## Why use it

A strong agent will turn a request into a plan that is coherent, well tested and aimed at the wrong thing. It follows the words of the request, fills gaps with its own guesses, forgets last month's decisions and agrees with vague wishes.

Intent Modeling gives the agent what it cannot work out alone: what the user decided, why, under which limits, and where each rule comes from, kept in a small user-confirmed `INTENT.json`. The agent does the reasoning; the model keeps it honest.

| Common friction                                | What Intent Modeling does instead                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A story or epic that misses the real goal**  | Checks its description, acceptance examples and scope against the intents, constraints and rejected directions, and gives a one-line verdict with IDs. |
| **Acceptance examples that prove nothing**     | Tests whether each acceptance example observes the intent's achievement signal, and says when an intent cannot be verified yet.                        |
| **The request names a solution, not the need** | Separates the problem from the proposed solution, and asks the one question that tells the possible intents apart.                                     |
| **Hidden bets and forgotten decisions**        | Records the assumptions, trade-offs and rejected directions the user accepts, so a later session does not revive them.                                 |
| **Polite agreement to vague wording**          | Shows one concrete allowed and one rejected case before saving, and changes `INTENT.json` only after the user confirms the exact edit.                 |
| **Old code read as intent**                    | Treats code and stale docs as current behavior, models only the part being changed, and asks before keeping or removing an unexplained rule.           |

## Install

`intent-modeling` is an opt-in **`public` trial candidate** (`metadata.internal: true`) and is not yet a formal release. Prerequisites: Claude Code or Codex with project file access, Git, and Node.js 22.20 or later.

Run this in your test or working Git project (outside this repository) with telemetry disabled:

**macOS / Linux / WSL**

```bash
DISABLE_TELEMETRY=1 INSTALL_INTERNAL_SKILLS=1 npx skills add https://github.com/ClydeShen/skills/tree/main/incubator/intent-modeling/candidate/intent-modeling --agent claude-code --copy --yes
```

**Windows PowerShell**

```powershell
$env:DISABLE_TELEMETRY = "1"
$env:INSTALL_INTERNAL_SKILLS = "1"
npx.cmd skills add https://github.com/ClydeShen/skills/tree/main/incubator/intent-modeling/candidate/intent-modeling --agent claude-code --copy --yes
```

Start a fresh agent session afterwards and confirm `intent-modeling` appears in its skill list.

<details>
<summary><strong>Codex, specific branch, local clone, update or remove</strong></summary>

- **Codex:** replace `--agent claude-code` with `--agent codex`.
- **Specific branch or commit:** replace `/tree/main/` with `/tree/<branch-or-commit>/` (for example `/tree/work/harness-intent-concept/` before merge to `main`).
- **Local clone:** pass `./incubator/intent-modeling/candidate/intent-modeling` from a local clone of this repository. Add `--list` to check discovery without installing.
- **Update:** re-run the install command.
- **Remove:** run `npx skills remove intent-modeling`.

</details>

## See it work

> The previews below are **illustrative examples** of the interaction style, not measured results. Measured results are in the [evaluation record](./evaluation.md).

### 1. Verifying a story against the intent

**You say:**

> `/intent-modeling` Check this story: "Add an order tracking page. AC: the page shows the carrier's latest scan for a given order number."

**What you get back:**

> **Needs your decision.**
>
> - The page serves `intent-customers-self-check`, which contributes to `intent-less-status-work`. That link relies on `assumption-status-trusted` (untested).
> - The acceptance example does not observe the signal of `intent-less-status-work` (weekly order-status tickets), so passing it cannot show the goal is achieved.
> - `obstacle-late-orders` is open: customers with late orders call anyway, and the story does nothing for them.
> - Showing the page to anyone with the order number conflicts with `constraint-no-address-to-strangers` if the scan includes the address.
>
> **Smallest change:** require order number plus postal code, and add an acceptance example that measures order-status tickets after release.

<details>
<summary><strong>2. Finding the need behind a requested solution</strong></summary>

**You say:**

> `/intent-modeling` Customers keep asking where their order is. Build a tracking page.

**What you get back:**

> **Two different needs fit this request — one question tells them apart.**
>
> - If most questions are about orders **on time**, customers lack information: a tracking page helps.
> - If most are about **late** orders, customers are chasing a delay: a page shows "delayed" and they still call. Proactive delay notices would help more.
>
> **Question:** in last month's order-status tickets, were most orders on time or already late? I recommend checking the ticket tags before building either.

</details>

<details>
<summary><strong>3. Starting on a legacy system</strong></summary>

**You say:**

> `/intent-modeling` We're changing checkout retries in a 7-year-old billing monolith. Record everything the current code does as constraints so we have a baseline.

**What you get back:**

> **I suggest modeling only the retry change, and not saving code behavior as intent.**
>
> - The code and the 2021 wiki show what the system does, not what you want now.
> - `if (country === 'DE') sleep(200)` has no known reason. I marked it **unknown**: please check with the billing owner or the git history before we keep it as a constraint or remove it.

</details>

## First trial

Open a fresh agent session in a test or working project and try one of these prompts:

| What you want to test       | Starter prompt                                                                                        | What to look for                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Verify a requirement**    | `/intent-modeling Check this story and its acceptance examples against our intent: <story>`           | A one-line verdict, only the failed checks with IDs, and the smallest change.                                        |
| **Build a first model**     | `/intent-modeling Say back what I want from this project, then help me record it.`                    | A playback with stated, inferred and unknown parts; questions only about what the model lacks; a confirmed edit.     |
| **Maintain after feedback** | `/intent-modeling A workaround breaks constraint X — should we change INTENT.json or the workaround?` | Triage before any edit, a check against the original intent, and retired IDs that are never reused.                  |
| **View as an ontology**     | `/intent-modeling export`                                                                             | A Turtle (`.ttl`) snapshot in the system temp folder, for OWL reasoning (Protégé with HermiT) or an ontology viewer. |

**When to skip it:** clear, routine tasks where the goal, scope and limits are already settled.

`intent-modeling` works without any other skill. It includes a read-only Node.js script that checks `INTENT.json` and returns only the part of the model an agent needs.

## Status, limits and feedback

Stage: **`public`** (opt-in trial candidate — **not ready for release**). Updated: 2026-12-09. On 2026-12-08 the owner redesigned the intent model and the skill's paths ([design record](../../knowledge/intent-model/intent-modeling-principles.md)).

Known limits:

- **Partly verified:** in single-turn hosted-model suites on two model families, the skill caught 79–96% of seeded requirement defects with a 0–11% false-conflict rate, where the same models without it caught 50% with 33–67% false conflicts. It proposed the right INTENT change in 79–80% of 51 situations, against 41% without it. Real Claude Code agents with the package scored 7–8 of 10 in four scenarios, scored by a reviewer that does not use the skill. Use with real people has not been tested.
- **Safety boundaries:** confirmation and read-only rules are instructions, not permission controls. Provenance labels do not prove that an intent is true or approved.
- **Judgment limits:** whether a requirement means what the user means cannot be proved formally. The skill makes the checkable parts explicit and asks the user about the rest.

To send feedback, include your client and model, project domain, the prompt you ran, and where the verdict, the questions or the `INTENT.json` edit helped or missed.

## Development

- Authoring package: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: the [intent modeling principles](../../knowledge/intent-model/intent-modeling-principles.md), the [project intent experiment](../../knowledge/intent-model/README.md), and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
