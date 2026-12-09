# Intent modeling principles

Date: 2026-12-08. Maturity: working-draft. Authority: the owner decided the guidance below in a design review on 2026-12-08. It replaces the earlier version of this file from the same day.

Conclusion: the **intent model** is an ontology of a project's intent: what each actor's situation should become, why, and under which limits. A reasoning agent uses it to analyze and verify each requirement (an epic, feature or story, with its description, acceptance examples and scope). The model holds only what such an agent cannot work out alone. The agent does the reasoning.

## Current guidance

### Model and agent have different jobs

| Intent model                                                                                   | Agent                                                                    |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Records intent: concepts, their relations, and the source and state of each entry              | Reads a requirement, checks it against the model, and reports the result |
| Has no requirements, acceptance examples or trace links, and no epic, feature or story concept | Treats requirements and trace links as its own input and output          |
| Changes only after the user confirms the exact change                                          | Proposes changes and keeps its inferences out of the model               |

**Admission rule** (authoring criterion, not skill text): an item enters the model only if an agent cannot reliably produce it itself. Agents are good at proposing competing explanations for a request, tracing causal chains, designing questions that tell explanations apart, reading current behavior from code and mapping requirement text to intents. These stay in the agent's reasoning. Agents are weak at knowing the owner's decisions, keeping them across sessions, separating what the owner said from their own inferences, remembering rejected directions, knowing priorities, knowing which assumptions held, defining achievement and resisting agreeable answers. The model supplies these.

The skill text applies this rule without stating it. It gives short triggers for what agents already do well, and concrete rules and completion criteria only where agents fail.

### What the model must answer

The model is complete enough when an agent, given any requirement plus the model, can answer these competency questions:

1. Which intent does the requirement serve, and for which actor?
2. Can its acceptance examples show that the intent is achieved?
3. Which assumptions does it rely on, and which are untested or broken?
4. Is its scope within limits, or does it revive a rejected direction?
5. When it conflicts with another intent, which one takes precedence?
6. Which known obstacles could defeat it?
7. Can it be verified formally, and if not, what is missing: a signal, a threshold or a precise constraint?

An entry that helps answer none of these does not belong in the model.

### Concepts

All concepts except sources and intents are optional and appear only when used. The [INTENT format](../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md) owns the exact fields.

- **Intent:** a desired change in an actor's situation, with its reason, that stays true when the solution changes. A **goal** has a clear achieved state; a **quality** has only a direction (iStar 2.0). The lowest level is a change in an actor's behavior; deliverables are not intents.
- **Actor**, **Problem** (a situation an actor has, which intents address), **contributes-to** links between intents, **achievement signal**, **assumption** (only one the user accepts as a bet), **constraint** with its **origin** (the component, outside party or decision it natively belongs to) or the rules it is **derived from** (after SysML `deriveReqt`), so a change is made at the root and its blast radius can be traced, **exclusion** (a rejected direction and its reason), **trade-off** with optional precedence, **obstacle** and **source**.
- Two separate axes: provenance (`stated` or `endorsed`; `proposed` only in drafts) and lifecycle state (an intent is active or achieved; an assumption untested, holds or broken; an obstacle open or resolved).
- An achieved intent stays in the model and guards against regression. A replaced or abandoned entry becomes a tombstone; it names its successor with `replacedBy` or `consider` when it has one (OBO practice). IDs are never reused.

### Verification layers

Following the [verification research](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md):

| Layer                                    | Method                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------ |
| Structure                                | A read-only script checks everything                                           |
| Logical consistency                      | Precise predicates, only for constraints the user marks as critical            |
| Conceptual soundness                     | Agent judgment: an intent is not a solution, a goal is not a quality           |
| Source grounding                         | Each claim traces to the user's words with honest provenance                   |
| Whether the model is what the user means | Not formally verifiable. The user confirms, helped by allows/rejects contrasts |

### Preventing bloat

No count limit. The script reports unreferenced entries, stale review dates (as a prompt to review, not as proof of staleness) and active entries beyond a soft attention budget. Overlapping entries merge into one, with the other retired. Review is triggered by events: a mismatch from execution feedback, conflicting evidence or a requirement that touches an entry.

### Skill boundaries

- **Paths:** verify a requirement; build or extend the model, entered early through playback of the user's intent; maintain the model after execution feedback, with four-way triage before any change.
- **Questioning:** the well-known grilling skills own how to question (design trees, rounds, recommended answers). The intent skill decides what to ask: the model's gaps. It phrases the questioning step to echo their trigger wording and adds one baseline line.
- **Glossary and decision records** are outside the skill's scope.
- **Formats** have no versions while the skill is unreleased. The goal is one stable format at release.

## Applicability

Use this when designing or reviewing the `intent-modeling` skill and the INTENT format shared with `homeostat`. It is authoring guidance, not runtime skill text. Do not copy it into skill packages.

## Evidence and uncertainty

- [0011](../../research/harness/agent-driven-delivery/0011-fast-accurate-mini-ontology-construction-methodologies.md): competency questions, KAOS obstacles, iStar goals, qualities and negative contributions, small-scope counterexamples.
- [0012](../../research/harness/agent-driven-delivery/0012-ontology-feedback-loops-and-staleness-maintenance.md): four-way triage, OBO tombstones, event triggers, attention budget, read-only checker.
- [Verification tools and evaluation](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md): four verification layers, zero runtime dependencies.
- [0010](../../research/harness/agent-driven-delivery/0010-early-cloud-and-agentic-pitfalls-and-plan-intent-sdlc-impact.md) and [0013](../../research/harness/agent-driven-delivery/0013-meta-thinking-philosophy-and-human-llm-trust-contracts.md): sycophancy, playback with provenance, contrasts before endorsement.
- Earlier basis: [0002](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md), [0003](../../research/harness/agent-driven-delivery/0003-structured-intent-data-also-needs-change-control.md), [0004](../../research/harness/agent-driven-delivery/0004-intent-json-matches-selected-owl-results.md).

Not yet shown: that the model helps a reasoning agent rather than distracting it. The required evidence is a comparison on the same requirements with seeded defects (drift from intent, scope overreach, acceptance examples that cannot show achievement, reliance on a broken assumption, a revived rejected direction). With the model, the agent must catch more seeded defects without more false conflicts or extra questions, and must not rely on stale entries.

## Revision record

- 2026-12-09 (design review): the owner removed the person role "intent owner": an agent always works with one user, who confirms, and a team governs authority through its own review. What "owner" meant is now a rule's `origin` and `derivedFrom` links, shared with homeostat's registry, so agents trace root causes and blast radius without asking.
- 2026-12-08 (design review): the owner redefined the model as an ontology of intent that supports verification of each requirement, and set the admission rule, concepts, competency questions, verification layers and skill boundaries above. This supersedes the 2026-12-02 decisions that INTENT holds only outcomes, reasons, scope and constraints, and that intent has project and epic layers. Earlier wording of this file framed clarification as a secondary helper and kept the schema minimal; both are replaced.
