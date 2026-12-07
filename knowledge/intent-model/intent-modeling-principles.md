# Intent modeling principles

Date: 2026-12-08. Maturity: working-draft.

Conclusion: `intent-modeling` stays a lean auxiliary skill that surfaces what the user really wants, prevents wrong-target work, and maintains a rare cross-epic `INTENT.json` anchor only when needed. Its governing rule is **avoid over-engineering and over-design**: reject over-engineered schemas, multi-stage ceremonies, and heavy ontology machinery. Every mechanism below is lightweight and justified by one concrete failure mode.

## Core philosophy: what belongs in a lean skill

| Lightweight mechanism                                                                                                                                                                                                                                                                                           | Concrete failure mode it prevents                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Separate outcome from solution + fast-path skip**                                                                                                                                                                                                                                                             | Building the wrong mechanism (XY problem), or wasting turns on clear, routine tasks            |
| **Provenance-labeled playback (`stated` / `verified` / `inferred` / `unknown`)**                                                                                                                                                                                                                                | Silently treating agent guesses as user intent                                                 |
| **One concrete `allows` / `rejects` contrast** before endorsing agent-worded entries or irreversible choices                                                                                                                                                                                                    | Sycophancy and automation bias (owner agreeing to fluent prose that hides a boundary mismatch) |
| **3-line Scope & Authority Contract + delta-only repair** (what runs, what stops for approval, cheap verification check; restate only what changed on correction)                                                                                                                                               | Unchecked scope drift and repetitive re-confirmation fatigue                                   |
| **Rare, minimal `INTENT.json`** (start with outcomes, reasons, scope, constraints; point to [GLOSSARY.md](../../GLOSSARY.md) for terms; add an optional field—such as a few decision questions, a tension link, a boundary example, an open question, or a retired ID—_only_ when that specific failure recurs) | Context bloat and stale, unmaintained project files                                            |
| **4-way mismatch triage before editing `INTENT.json`** (implementation bug vs. unmodeled obstacle vs. model defect vs. owner-confirmed intent shift)                                                                                                                                                            | Quietly rewriting project intent to excuse a code bug                                          |
| **Optional small read-only shape/reference check** (keep semantic judgment and approval in the skill)                                                                                                                                                                                                           | Broken IDs or dangling references without adding a rule engine                                 |
| **2-round stall handoff to `meta-thinking`** (`intent-modeling` checks _what the user wants_; `meta-thinking` finds _the next move when stuck_)                                                                                                                                                                 | Merging two distinct jobs into one bloated skill                                               |

## Anti-bloat guardrail: what `intent-modeling` must NOT become

A skill is only an auxiliary tool, not a standalone system. Keep `intent-modeling` within a single skill's weight and responsibility:

- **No over-engineered schemas:** do not pre-populate `INTENT.json` with empty taxonomy layers, multi-level hierarchies, or speculative fields.
- **No multi-stage ceremonies:** skip modeling entirely on clear, routine work; ask only questions whose answers change the work.
- **No heavy ontology machinery:** no OWL reasoner, graph database, enterprise ontology lifecycle platform, or automated rule engine.
- **Token-earning rule:** every added field, rule, or reference must earn its context tokens against an observed failure mode. Prune anything unused across epics.

## Evidence and design basis

- [0010: Early cloud and agentic pitfalls and plan/intent SDLC impact](../../research/harness/agent-driven-delivery/0010-early-cloud-and-agentic-pitfalls-and-plan-intent-sdlc-impact.md): underspecificity gate, anti-sycophancy probe, obstacle checks, and upstream validation economics.
- [0011: Fast, accurate mini-ontology construction methodologies](../../research/harness/agent-driven-delivery/0011-fast-accurate-mini-ontology-construction-methodologies.md): Competency Questions, existing-doc reuse, small-scope counterexamples, Bounded Contexts, and closed-world JSON validation vs. open-world judgment.
- [0012: Ontology feedback loops and staleness maintenance](../../research/harness/agent-driven-delivery/0012-ontology-feedback-loops-and-staleness-maintenance.md): 4-way mismatch triage, non-reusable retired IDs, and read-only mechanical checker split.
- [0013: Meta Thinking philosophy and Human-LLM Trust Contracts](../../research/harness/agent-driven-delivery/0013-meta-thinking-philosophy-and-human-llm-trust-contracts.md): 2-round stall boundary with `meta-thinking` and the low-fatigue Trust Contract protocol.
- Earlier repository basis: [0002](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md), [0003](../../research/harness/agent-driven-delivery/0003-structured-intent-data-also-needs-change-control.md), and [0004](../../research/harness/agent-driven-delivery/0004-intent-json-matches-selected-owl-results.md).
