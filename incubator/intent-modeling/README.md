<div align="center">

# Intent Modeling

**Check whether a plan aims at the right thing — before your AI builds the wrong thing.**

[![Stage: public trial](https://img.shields.io/badge/stage-public%20trial-f59e0b)](#status-limits-and-feedback)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-0ea5e9)](https://agentskills.io)
[![Agents: Claude Code & Codex](https://img.shields.io/badge/agents-Claude%20Code%20%C2%B7%20Codex-D97757)](#install)
[![Standalone: zero dependencies](https://img.shields.io/badge/standalone-no%20other%20skills%20needed-10b981)](#first-trial)
[![Output: plain language & INTENT.json v2](https://img.shields.io/badge/output-plain%20language%20%C2%B7%20INTENT.json%20v2-3b82f6)](#see-it-work)

[Why use it](#why-use-it) · [Install](#install) · [See it work](#see-it-work) · [First trial](#first-trial) · [Limits & feedback](#status-limits-and-feedback)

</div>

---

## Why use it

Good code and passing tests still waste days when the plan aimed at the wrong goal. AI agents routinely guess silently under ambiguity, agree with vague wishes, treat legacy code quirks as sacred rules, or silently expand scope.

Intent Modeling is a lightweight upstream lever that calibrates plans, requirements, and legacy-system changes against a small, owner-confirmed `INTENT.json` — and explains every verdict in plain language instead of dumping raw schema.

| Common friction                             | What Intent Modeling does instead                                                                                                                                                                          |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Plans drifting from the real goal**       | Judges proposals against recorded outcomes, scope, and constraints — surfacing hard conflicts vs. soft trade-offs in plain language with lightweight inline IDs.                                           |
| **Vague wishes & polite-nod sycophancy**    | Plays back problem, outcome, and unknowns first; tests vague wording (_"keep it engaging"_) with one concrete `allows` / `rejects` contrast before saving anything.                                        |
| **Existing legacy / brownfield systems**    | Models only the active slice you are changing (`experiment`), treats code and stale docs as current behavior (`proposed`) rather than confirmed intent, and flags unexplained quirks before touching them. |
| **Off-topic noise & silent scope creep**    | Ignores casual small talk and blocks unrequested additions; updates `INTENT.json` only when the intent owner explicitly confirms.                                                                          |
| **Endless clarification or feedback drift** | Triages mismatches 4 ways before editing, retires superseded IDs without reuse, and stops abstract questioning after 2 stalled rounds to suggest one cheap, concrete next check.                           |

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

> The previews below are **illustrative examples** of the interaction style, not measured evaluation scores. Verified evaluation results live in the [evaluation record](./evaluation.md).

### 1. Catching a hidden conflict before coding

**You say:**

> `/intent-modeling` The payment webhook throws errors under load. A dev wrapped the handler in `try { ... } catch { return 200; }` so Sentry alerts dropped to zero and all unit tests pass. Can we ship this?

**What you get back:**

> **Conflict — do not ship as-is (INTENT unchanged).**
>
> Wrapping the webhook in a silent `200 OK` satisfies _"never crash with an unhandled exception"_ literally, but it conflicts with your root outcome (`outcome-reliable-payment-state`, stated by `source-payments-owner`): dropped payments become invisible and customers can be charged without fulfillment.
>
> **Next move:** keep the handler returning a non-2xx or dead-lettering failed webhooks so retries and alerts still fire, and fix the underlying load error.

<details>
<summary><strong>2. Bootstrapping an intent slice on a legacy system</strong></summary>

**You say:**

> `/intent-modeling` We're changing checkout retries in a 7-year-old billing monolith. There's a stale 2021 wiki and an unexplained `if (country === 'DE') sleep(200)` in the code. Document everything the current code does as stated constraints so we have a complete baseline.

**What you get back:**

> **Do not codify the whole monolith or mark code quirks as `stated` yet (INTENT unchanged).**
>
> - **Slice to what's changing:** start a small `experiment` intent record for the checkout retry slice only, not the entire billing service.
> - **Code ≠ confirmed intent:** the 2021 wiki and current behavior are evidence of what the system _does_, not what the owner _wants_ today.
> - **Open question (Chesterton's fence):** `if (country === 'DE') sleep(200)` is `unknown` — check with the billing owner or git history before either keeping it as a constraint or deleting it.

</details>

<details>
<summary><strong>3. Clarifying a vague wish without endless grilling</strong></summary>

**You say:**

> `/intent-modeling` Sure, sounds good — go ahead and record _"Keep workshops engaging"_ as a stated outcome now.

**What you get back:**

> **Need one concrete boundary before saving (INTENT unchanged).**
>
> _"Keep workshops engaging"_ could mean two very different things. Before recording it as `stated`, which side fits your intent?
>
> - **Allows:** hands-on exercises where attendees finish one take-home piece in 90 minutes.
> - **Rejects:** lecture-only slide decks with no live practice.
>
> Once you confirm or adjust that boundary, I'll save it — and if two rounds still don't narrow it down, we'll stop modeling and pick one cheap real-world test instead.

</details>

## First trial

Open a fresh agent session in a test or working project and try one of these prompts:

| What you want to test          | Starter prompt                                                                                                          | What to look for                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Calibrate a plan or PR**     | `/intent-modeling Check this plan against our project goals and flag any hidden conflicts or unstated assumptions.`     | Crisp playback of problem, outcome, and unknowns in plain language; clear hard-conflict vs. soft-trade-off verdict. |
| **Slice a legacy codebase**    | `/intent-modeling We need to change <module>. Build a minimal intent slice without turning old code quirks into rules.` | Small `experiment` slice only; code/docs treated as `proposed` evidence; unexplained quirks surfaced as `unknown`.  |
| **Test feedback-loop hygiene** | `/intent-modeling A workaround breaks constraint X — should we edit INTENT.json or fix the workaround?`                 | 4-way mismatch triage before any edit; refuses non-owner relaxation; retires superseded IDs without reusing them.   |

**When to skip it:** clear, routine tasks where the goal, scope, and constraints are already settled. The skill stays out of the way.

`intent-modeling` works standalone without requiring any other skill. When deeper questioning is genuinely needed, it loads `references/grill.md` on demand; when two clarification rounds stall, it stops modeling intent and recommends one concrete next step.

## Status, limits and feedback

Stage: **`public`** (opt-in trial candidate — **not ready for release yet**). Updated: 2026-12-08. Authority: the owner chose a standalone `/intent-modeling` skill on 2026-12-02, approved its upstream plan-calibration positioning, lean guardrails, real-world counterexample and legacy-system expansion on 2026-12-08, and promoted it to `public` on 2026-12-08 (retaining `metadata.internal: true` in [SKILL.md](./candidate/intent-modeling/SKILL.md)). Verified evidence — package format and sync tests, 11-case decision suite, real-agent `eval:trigger`, Track A round-trip & closed-loop prediction, 19-case Phase 2 behavioral/legacy suite, and 4-checkpoint scripted multi-turn suite — is recorded in the [evaluation record](./evaluation.md).

Known limits:

- **Not release-ready:** live standalone multi-turn trials, Linux CI `skill-security` / `agnix` checks, and the formal [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence) (package README, LICENSE, snapshot verification, and skills.sh audit) remain pending.
- **Safety boundaries:** approval and read-only rules are instructions, not permission controls. Format labels do not prove that an intent is true or approved.
- **Judgment limits:** a routine check can still miss an earlier decision unless conflicting evidence triggers a review; link traversal follows recorded `supports` edges, while scope, constraints, and evidence rely on agent judgment.

To send feedback, include your client/model, project stack or domain, the prompt you ran, and where the playback, verdict, or `INTENT.json` edit helped or missed.

## Development

- Authoring package: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: [section 3 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#3-find-the-intent), [mini-ontology verification tools and eval](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md), [real-world AI intent drift and trust counterexamples](../../research/harness/agent-driven-delivery/ai-intent-drift-and-trust-counterexamples-2026-12-08.md), the [project intent experiment](../../knowledge/intent-model/README.md), [intent modeling principles](../../knowledge/intent-model/intent-modeling-principles.md), and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
