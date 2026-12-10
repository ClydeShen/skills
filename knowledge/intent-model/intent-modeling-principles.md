# Intent modeling principles

Date: 2026-12-10. Maturity: working-draft. Authority: the owner decided the guidance below in design reviews on 2026-12-08, 2026-12-09 and 2026-12-10.

Conclusion: the **intent model** is an ontology of a project's intent: what each actor's situation should become, why, under which limits, and what each rule derives from. It is the reference a reasoning agent uses to understand people and foresee consequences: from what a person says and does, the agent predicts what they did not say, what comes next and what a change will affect. Recording past decisions is a by-product. The model holds only what such an agent cannot work out alone; the agent does the reasoning.

## Purpose and success

- **Two chains.** The _why_ chain (actor, problem, intent, contributes-to, achievement signal) gives the meaning of a request. The _consequence_ chain (`origin`, `derivedFrom`, down to code locations and harness checks) gives the blast radius of a change. Joined, they trace a change from an intent to the code and checks it touches.
- **A loop, not a record.** Setup, consume, contribute, maintain. The agent reasons with the model on every intent-level question (goals, scope, priority, risk, impact, trade-offs, when work is done), never only at named moments. Evidence from work (an assumption tested, an obstacle found, a signal observed, a decision made in passing) becomes a draft the user confirms in a batch. A confirmed prediction becomes an entry; a refuted one marks where the model is wrong.
- **In conversation.** The agent anchors each request in the model, then looks up (the real intent), sideways (unstated constraints, exclusions and trade-offs that still hold), down (next needs, risks, ripple effects) and at mismatches (a request with no anchor is a new intent). It acts quietly when the change is consistent and its blast radius small, and speaks when it conflicts, reaches far or cannot proceed without a decision. Each prediction is marked as inferred, with its path.
- **One semantics.** The INTENT format defines what each relation means, once. The script retrieves the paths those relations form, labeled by direction; the agent derives conclusions from them; an OWL reasoner checks the same derivations in tests. Model-derived conclusions carry IDs and paths; the agent's own judgment is labeled **inferred**. The agent does not invent relations the format does not define.
- **Success is prediction.** The skill succeeds by how accurately and how many steps ahead it predicts what is still unknown: unstated intent, next decisions, risks and the blast radius of changes. Measure it by replaying real project history: give the agent the model and information up to a time, ask for specific, falsifiable predictions for later steps, and score them against what happened, against baselines without the model, with calibration, and with credit for saying "unknown" where the model cannot tell.
- **The agent is the reasoner.** The skill depends on no reasoning engine at run time. Its zero-dependency script only retrieves entries and paths so the agent does not hop through the model from memory; it draws no conclusions. Relation meanings for the agent (a vocabulary in words) enter the skill only if an evaluation shows they make the agent derive more accurately. An OWL reasoner is a test oracle for deductive questions, outside the skill and projects. The Turtle export is an occasional aid, not the core.
- **Not:** a requirements archive, a risk checklist, one path per use case, or a code review.

## Current guidance

### Model and agent have different jobs

| Intent model                                                                                   | Agent                                                                        |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Records intent: concepts, their relations, and the source and state of each entry              | Reads a request, reasons from the model's paths, and reports its predictions |
| Has no requirements, acceptance examples or trace links, and no epic, feature or story concept | Treats requirements and trace links as its own input and output              |
| Changes only after the user confirms the exact change                                          | Proposes changes and keeps its inferences out of the model                   |

**Admission rule** (authoring criterion, not skill text): an item enters the model only if an agent cannot reliably produce it itself. Agents are good at proposing competing explanations for a request, tracing causal chains, designing questions that tell explanations apart, reading current behavior from code and mapping requirement text to intents. These stay in the agent's reasoning. Agents are weak at knowing the owner's decisions, keeping them across sessions, separating what the owner said from their own inferences, remembering rejected directions, knowing priorities, knowing which assumptions held, defining achievement and resisting agreeable answers. The model supplies these.

The skill text applies this rule without stating it. It gives short triggers for what agents already do well, and concrete rules and completion criteria only where agents fail.

### What the model must answer

The model is complete enough when an agent, given a request or a change plus the model, can predict:

- **Unstated intent:** which constraints, exclusions and trade-offs still hold that the user did not mention?
- **Next steps:** which open obstacles, untested assumptions and unobserved signals decide what comes next?
- **Blast radius:** which intents, derived rules, code locations and checks does the change reach?

Verifying a requirement is one use of these predictions. For a requirement, the agent can answer:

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

- **Paths:** use the model to predict for a request or change (verifying a requirement is one case); build or extend the model, entered early through playback of the user's intent; maintain the model after execution feedback, with four-way triage before any change.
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

Not yet shown: that the model improves an agent's predictions. The required evidence is the history replay in [Purpose and success](#purpose-and-success): accuracy by horizon against baselines without the model, with calibration. The earlier seeded-defect comparison on requirements remains a narrower check of verification.

## Revision record

- 2026-12-10 (design review, last): the owner approved aligning the skill with prediction without re-measuring the failed version: a use path replaces requirement verification as the default, `query` returns directional paths, relation meanings live in the format and are executed by no runtime engine, and the competency questions now start with prediction. Evaluation fixtures may derive from the trial project's INTENT; the owner will rebuild that INTENT with the upgraded skill.
- 2026-12-10 (design review, later): the owner fixed the agent as the reasoner with no runtime engine; a vocabulary is added only if it measurably helps; the export is auxiliary.
- 2026-12-10 (design review): after a trial where the agent used INTENT only when named and reviewed code instead, the owner set the purpose as prediction (unstated intent, next steps, blast radius), the setup-consume-contribute-maintain loop, one formal semantics and success measured by prediction accuracy and horizon on real history. The requirement-verification framing of 2026-12-08 becomes one use of the model, not its purpose.
- 2026-12-09 (design review): the owner removed the person role "intent owner": an agent always works with one user, who confirms, and a team governs authority through its own review. What "owner" meant is now a rule's `origin` and `derivedFrom` links, shared with homeostat's registry, so agents trace root causes and blast radius without asking.
- 2026-12-08 (design review): the owner redefined the model as an ontology of intent that supports verification of each requirement, and set the admission rule, concepts, competency questions, verification layers and skill boundaries above. This supersedes the 2026-12-02 decisions that INTENT holds only outcomes, reasons, scope and constraints, and that intent has project and epic layers. Earlier wording of this file framed clarification as a secondary helper and kept the schema minimal; both are replaced.
