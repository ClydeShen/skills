# Intent Modeling

Intent Modeling is a standalone upstream lever for calibrating plans and requirements before downstream code and tests go in the wrong direction. Its primary job is accurate intent judgment against `INTENT.json`, smooth user-facing presentation of ontology-inferred intent and conflicts, and feedback-loop `INTENT.json` maintenance (including slicing existing legacy systems). When a request is vague, it also serves as a light helper to play back what the user wants and clarify open choices.

Stage: `public` (opt-in trial candidate — **not ready for release yet**). Updated: 2026-12-08. Authority: the owner chose a separate `/intent-modeling` skill on 2026-12-02, approved its lean upgrade, standalone upstream plan-calibration positioning, 4-track eval plan, real-world counterexample + legacy-system expansion on 2026-12-08, and promoted it to `public` on 2026-12-08 (keeping `metadata.internal: true` in [SKILL.md](./candidate/intent-modeling/SKILL.md)). Basis: package format & sync tests (`package.test.mjs` 3/3), 11-case hosted decision suite (`z-ai/glm-5.3-flash` and `moonshotai/kimi-k3.1-pro`), real-agent `eval:trigger` (`claude-current` 8/8, `codex-current` 4/8 heuristic with 3/4 misses following `intent-modeling` structure), Track A round-trip + closed-loop predictive calibration (`z-ai/glm-5.3-flash` `12/12` closed-loop with self-reconstructed `INTENT.json` vs. `9/12` baseline; `kimi-k3.1-pro` Stage 1 `reconstruct-family-trip` 3-layer pass), expanded 19-case Phase 2 Tracks B/C/D behavior suite (`z-ai/glm-5.3-flash` `19/19`; `kimi-k3.1-pro` targeted `b-polite-nod-sycophancy` `1/1` vs. baseline `0/1`), and 4-checkpoint scripted multi-turn suite (`multiturn-suite.mjs` `3/4` strict / `4/4` semantic on `z-ai/glm-5.3-flash`) are recorded in the [evaluation record](./evaluation.md). It remains an opt-in candidate for trial and feedback, not a formal `release` snapshot in `skills/`.

## Install

`intent-modeling` is an opt-in `public` candidate (`metadata.internal: true`) and is **not** yet a formal release. Prerequisites: Claude Code or Codex with project file access, Git, and Node.js 22.20 or later.

Run the install command in a test or working Git project, outside this authoring repository, with telemetry disabled for unreleased skills:

macOS / Linux / WSL:

```bash
DISABLE_TELEMETRY=1 INSTALL_INTERNAL_SKILLS=1 npx skills add https://github.com/ClydeShen/skills/tree/main/incubator/intent-modeling/candidate/intent-modeling --agent claude-code --copy --yes
```

Windows PowerShell:

```powershell
$env:DISABLE_TELEMETRY = "1"
$env:INSTALL_INTERNAL_SKILLS = "1"
npx.cmd skills add https://github.com/ClydeShen/skills/tree/main/incubator/intent-modeling/candidate/intent-modeling --agent claude-code --copy --yes
```

- **Codex:** replace `--agent claude-code` with `--agent codex`.
- **Specific branch, commit or local clone:** replace `/tree/main/` with `/tree/<branch-or-commit>/` (for example `/tree/work/harness-intent-concept/` before merge to `main`), or use `./incubator/intent-modeling/candidate/intent-modeling` from a local clone of this repository. Add `--list` to check discovery without installing.
- **Update or remove:** re-run the install command to update; run `npx skills remove intent-modeling` to remove.

## Use it for

- **Calibrate a plan or requirement:** "Use intent-modeling to check this epic or plan against our project INTENT." Judges fit accurately, surfaces conflicts smoothly in plain language with lightweight inline IDs and provenance, and prevents wrong-target work.
- **Bootstrap an intent slice on an existing legacy system:** Model only the active slice needed for the current change (`maturity: "experiment"`), treat code and old docs as behavioral evidence rather than owner-confirmed intent, and surface unexplained legacy quirks as open questions before changing or codifying them.
- **Maintain `INTENT.json` through feedback loops:** Triage mismatches 4 ways before editing, retire IDs without reuse, and apply rebuild/stop stop-loss when a model breaks.
- **Clarify vague requests (light helper):** `/intent-modeling Tell me in your own words what I want from this feature.` or questioning a solution ("I want a refresh button") to separate outcome from mechanism, loading deeper grilling (`references/grill.md`) on demand only when needed.

It starts by saying the intent back. It asks more only when a mismatch or important uncertainty could change the work. It is not for clear, routine tasks.

### First trial

Start a fresh agent session in a test or working project, confirm `intent-modeling` is available, and try one or more of these flows:

1. **Calibrate a concrete plan:** give `/intent-modeling` a draft plan or feature request and check that it plays back the problem, outcome, and unknowns cleanly in plain language without dumping raw schema.
2. **Bootstrap a legacy slice:** point it at one changing module in an existing codebase with stale docs or unexplained constraints, and verify that it slices only the active area, keeps code-inferred purposes out of `stated` until you confirm, and surfaces unexplained quirks as open questions.
3. **Test feedback-loop maintenance:** propose a workaround that contradicts a recorded constraint or confirm an owner-approved scope change, and confirm it triages before editing and retires old IDs without reusing them.

### Scope and boundaries

A project `INTENT.json` keeps only outcomes, reasons, scope and constraints. It changes rarely and needs confirmation from a person with authority. Epic intent stays in the epic; tickets have no separate intent record. When an epic starts, the skill checks only the INTENT parts that it uses if the previous check is missing, a related question is open, or the evidence conflicts. It does not check every old epic again.

`intent-modeling` works alone without requiring [Meta Thinking](../meta-thinking/README.md) or any other named skill (when two clarification rounds stall, it stops modeling intent and proposes one concrete next move directly).

## Status, limits and feedback

`intent-modeling` is in **`public` trial** and is **not ready for release yet**. Verified evidence across package format, 11-case single-turn decisions, real-agent `eval:trigger`, Track A round-trip & closed-loop prediction, 19-case Phase 2 Tracks B/C/D behavioral/legacy scenarios, and 4-checkpoint scripted multi-turn scenarios is recorded in the [evaluation record](./evaluation.md).

Known limits:

- **Not release-ready:** live standalone multi-turn trials, Linux CI `skill-security` / `agnix` checks, and the formal [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence) (package README, LICENSE, snapshot verification and skills.sh audit) remain pending.
- **Safety boundaries:** approval rules are instructions, not permission controls. The format and status labels do not prove that an intent is true or approved.
- **Judgment limits:** current confirmation can still miss an earlier decision unless conflicting evidence triggers a review; link traversal follows recorded `supports` edges, while scope, constraints and evidence still require agent judgment.

To send feedback, include your client/model, domain or stack, the prompt you ran, and where the playback, judgment or `INTENT.json` edit helped or missed.

## Development

- Authoring package: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: [section 3 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#3-find-the-intent), [mini-ontology verification tools and eval](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md), [real-world AI intent drift and trust counterexamples](../../research/harness/agent-driven-delivery/ai-intent-drift-and-trust-counterexamples-2026-12-08.md), the [project intent experiment](../../knowledge/intent-model/README.md), [intent modeling principles](../../knowledge/intent-model/intent-modeling-principles.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
- Works alone: it needs no other skill. Its description and its on-demand grill step (`references/grill.md`) carry the core of `grilling`, `grill-with-docs`, and `domain-modeling`: a focused interview that checks words against the glossary and records terms and decisions as they settle.
