# Intent Modeling

Intent Modeling is a standalone upstream lever for calibrating plans and requirements before downstream code and tests go in the wrong direction. Its primary job is accurate intent judgment against `INTENT.json`, smooth user-facing presentation of ontology-inferred intent and conflicts, and feedback-loop `INTENT.json` maintenance. When a request is vague, it also serves as a light helper to play back what the user wants and clarify open choices.

Stage: draft. Updated: 2026-12-08. Authority: the owner chose a separate `/intent-modeling` skill, asked the agent to write it on 2026-12-02, approved a lean upgrade on 2026-12-08, set its standalone plan-calibration positioning on 2026-12-08, and approved a 4-track eval plan on 2026-12-08. Basis: the candidate was upgraded with lean guardrails, rebalanced (`Grill` moved on-demand to `references/grill.md`, standalone 2-round stall stop, smooth ontology presentation), and refined (`intent-format.md` non-empty `supports` link object and ban on playback status labels, `judge.md` hard-conflict vs. soft-trade-off and guardrail limits, `intent-check.md` root-outcome anchoring); its 11-case decision suite ran on two hosted NVIDIA models (`z-ai/glm-5.3-flash` and `moonshotai/kimi-k3.1-pro`); real-agent `eval:trigger` ran (`12/16` raw: `claude-current` `8/8`, `codex-current` `4/8` heuristic with spot-check showing Codex followed `intent-modeling`'s format on 3 of the 4 misses); and Phase 1 Track A round-trip reconstruction + closed-loop predictive calibration ran with the 3-layer `model-verifier.mjs` (`z-ai/glm-5.3-flash`: Stage 1 reconstruction `1/2` vs. baseline `0/2`; Stage 2 closed-loop prediction `12/12` with self-reconstructed `INTENT.json` vs. `11/12` narrative-only and `9/12` baseline). Phase 2 scenarios (Tracks B/C/D) and multi-turn live trials have not run yet, and the owner has not approved a move to `internal`.

## Use it for

- **Calibrate a plan or requirement:** "Use intent-modeling to check this epic or plan against our project INTENT." Judges fit accurately, surfaces conflicts smoothly in plain language with lightweight inline IDs and provenance, and prevents wrong-target work.
- **Maintain `INTENT.json` through feedback loops:** Triage mismatches 4 ways before editing, retire IDs without reuse, and apply rebuild/stop stop-loss when a model breaks.
- **Clarify vague requests (light helper):** `/intent-modeling Tell me in your own words what I want from this feature.` or questioning a solution ("I want a refresh button") to separate outcome from mechanism, loading deeper grilling on demand only when needed.

It starts by saying the intent back. It asks more only when a mismatch or important uncertainty could change the work. It is not for clear, routine tasks.

A project INTENT keeps only outcomes, reasons, scope and constraints. It changes rarely and needs confirmation from a person with authority. Epic intent stays in the epic. Tickets have no separate intent record. When an epic starts, the skill asks about the INTENT parts that it uses if the previous check is missing, a related question is open, or the evidence conflicts. It does not check every old epic again.

## Status and feedback

Tests cover the package format, the evaluation grader, hosted 11-case decisions, real-agent `eval:trigger` (`claude-current` `8/8`, `codex-current` `4/8` heuristic with spot-check showing Codex followed `intent-modeling`'s format on 3 of the 4 misses), and Track A round-trip + closed-loop predictive calibration (`roundtrip-suite.test.mjs` `9/9`, synthetic replay `42/42`, and `z-ai/glm-5.3-flash` closed-loop prediction `12/12` using self-reconstructed `INTENT.json` across 12 unseen probes). Phase 2 eval scenarios (Tracks B/C/D) and multi-turn live trials have not run yet to show how well the skill calibrates plans across extended conversations or maintains models under live feedback loops. See the [evaluation record](./evaluation.md).

Current confirmation can still miss an important earlier decision. If the evidence conflicts, the skill reviews the related decisions.

The approval rules are instructions, not permission controls. The format and status labels do not prove that an intent is true or approved. The OWL-style rule only follows recorded links between outcomes. Most judgments need an agent to understand the scope, constraints and evidence.

`intent-modeling` is designed to stand alone without requiring [Meta Thinking](../meta-thinking/README.md) or any other named skill (when two clarification rounds stall, it stops modeling intent and proposes the next concrete move directly). Any earlier overlap question with `meta-thinking` is deferred and does not block `intent-modeling`.

## Development

- Authoring package: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: [section 3 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#3-find-the-intent), [mini-ontology verification tools and eval](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md), the [project intent experiment](../../knowledge/intent-model/README.md), [intent modeling principles](../../knowledge/intent-model/intent-modeling-principles.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
- Works alone: it needs no other skill. Its description and its grill step take the core of Matt Pocock's `grilling` and `grill-with-docs`, and of `domain-modeling`: a relentless interview, one question at a time, that checks words against the glossary and records terms and decisions as they settle. The instructions were written for this skill.
