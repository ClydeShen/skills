# Intent Modeling

Intent Modeling is for people who know that something is wrong or needed, but cannot yet say exactly what they want. It helps an agent find the outcome behind a request and check that the work will achieve it.

Stage: draft. Updated: 2026-12-08. Authority: the owner chose a separate `/intent-modeling` skill, then asked the agent to write it on 2026-12-02 and approved a lean upgrade on 2026-12-08. Basis: the candidate was upgraded with lean guardrails (v2 format with optional `boundaries` and `retired`, `verified` provenance, `allows`/`rejects` contrast, 4-way mismatch triage, and 2-round stall handoff) and its 11-case decision suite ran on two hosted NVIDIA models (`z-ai/glm-5.3-flash` and `moonshotai/kimi-k3.1-pro`); real-agent trigger checks and live trials have not run yet, and the owner has not approved a move to `internal`.

## Use it for

- **Check understanding:** `/intent-modeling Tell me in your own words what I want from this feature.`
- **Question a solution:** "I want a refresh button." The skill checks whether the need is missing updates, unclear status or control over when data changes.
- **Judge a plan:** "Use intent-modeling to check this epic against our project INTENT."

It starts by saying the intent back. It asks more only when a mismatch or important uncertainty could change the work. It is not for clear, routine tasks.

A project INTENT keeps only outcomes, reasons, scope and constraints. It changes rarely and needs confirmation from a person with authority. Epic intent stays in the epic. Tickets have no separate intent record. When an epic starts, the skill asks about the INTENT parts that it uses if the previous check is missing, a related question is open, or the evidence conflicts. It does not check every old epic again.

## Status and feedback

Tests cover the package format and the evaluation grader. They do not show that the skill understands people better, starts at the right time or asks less. See the [evaluation record](./evaluation.md).

Current confirmation can still miss an important earlier decision. If the evidence conflicts, the skill reviews the related decisions.

The approval rules are instructions, not permission controls. The format and status labels do not prove that an intent is true or approved. The OWL-style rule only follows recorded links between outcomes. Most judgments need an agent to understand the scope, constraints and evidence.

Its overlap with [Meta Thinking](../meta-thinking/README.md) is not settled. Meta Thinking finds a useful next move when work is stuck. Intent Modeling checks what the user wants and whether the work serves it. Test both skills together before either moves forward.

## Development

- Authoring package: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: [section 3 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#3-find-the-intent), the [project intent experiment](../../knowledge/intent-model/README.md), [intent modeling principles](../../knowledge/intent-model/intent-modeling-principles.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
- Works alone: it needs no other skill. Its description and its grill step take the core of Matt Pocock's `grilling` and `grill-with-docs`, and of `domain-modeling`: a relentless interview, one question at a time, that checks words against the glossary and records terms and decisions as they settle. The instructions were written for this skill.
