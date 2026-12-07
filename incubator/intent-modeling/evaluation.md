# Intent Modeling evaluation

Date: 2026-12-08. Status: partially verified. Package format, evaluation grader, hosted single-turn decision suite, and real-agent `eval:trigger` checks have run. Multi-turn conversation trials (and an optional post-rebalance regression check) have not run yet.

## Scope and target

- Mode: fixture replay (`npm run eval`), single-turn hosted model evaluation (`npm run eval:model`), and real-agent trigger evaluation (`npm run eval:trigger`). Multi-turn trials have not run.
- Package target: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md) (2026-12-08 lean upgrade and rebalance).
- Cases: 11 in [cases.json](./evals/cases.json), used by [suite.mjs](./evals/suite.mjs) (8 original + 3 added on 2026-12-08 for 4-way mismatch triage `unmodeled-obstacle`, anti-sycophancy `endorsed-needs-boundary`, and `boundaries.rejects` enforcement `boundary-conflict`), plus 8 trigger cases in [trigger.json](./evals/trigger.json).

## Execution

- Environment: Windows 11, Node.js 26.12.0.
- 2026-12-08 commands:
  - `npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs`
  - `node --test incubator/intent-modeling/evals/package.test.mjs`
  - `npm run skill:check -- intent-modeling`
  - `npm run eval:model -- --suite incubator/intent-modeling/evals/suite.mjs --provider nvidia --model z-ai/glm-5.3-flash --repeat 1 --auto-retry-errors 2` (`NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`, report `evals/.local/model-2026-12-07T21-34-11-020Z.json`)
  - `npm run eval:model -- --suite incubator/intent-modeling/evals/suite.mjs --provider nvidia --model moonshotai/kimi-k3.1-pro --repeat 1 --auto-retry-errors 2` (`NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`, report `evals/.local/model-2026-12-07T21-45-17-556Z.json`)
  - `npm run eval:trigger -- --skill intent-modeling` (report `evals/.local/model-2026-12-07T22-23-12-401Z.json`)
- Earlier 2026-12-02 fixture commands: `npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs`, `npm run skill:check -- intent-modeling`, `npm run skill:reference -- incubator/intent-modeling/candidate/intent-modeling`, and `node --test evals/choice-suite.test.mjs`.

## Findings

### 2026-12-08 real-agent `eval:trigger` & positioning rebalance

- **Real-agent trigger eval (`npm run eval:trigger -- --skill intent-modeling`, `evals/.local/model-2026-12-07T22-23-12-401Z.json`):** `12/16` raw passed across 2 agents × 8 cases.
  - `claude-current`: `8/8` (100%; all 5 trigger cases triggered, all 3 skip near-misses skipped; mean cost `$0.0571`, mean time `12.1s`).
  - `codex-current`: `4/8` raw by file-read heuristic (all 3 skip cases + `update-intent-file` passed; mean time `18.8s`). Spot-checking the 4 misses (`say-it-back`, `solution-without-outcome`, `grill-plan`, `sharpen-terms`) showed Codex produced `intent-modeling`'s exact `Problem — stated / Outcome — unknown` structure on 3 of them without a separate `SKILL.md` file-read tool call, while `grill-plan` used a `❓ Q1` style likely from global `CODEX_HOME` skills.
- **2026-12-08 rebalance & post-rebalance verification:** Moved `Grill` to on-demand `references/grill.md`, framed `intent-modeling` as a standalone upstream plan-calibration lever (with a standalone 2-round stall stop replacing any `meta-thinking` handoff), and added smooth user-facing presentation of ontology-inferred intent and conflicts. `SKILL.md` dropped from `1821` to `1542` tokens (`5861` with references); `npm run skill:reference` passed; and a post-rebalance `claude` trigger regression (`npm run eval:trigger -- --skill intent-modeling --agent claude`, `evals/.local/model-2026-12-07T22-32-32-888Z.json`) passed `8/8` (100%, mean cost `$0.0557`, mean time `12.5s`).

### 2026-12-08 lean upgrade & hosted decision-suite run

- **Synthetic replay:** `22/22` passed (`baseline` `11/11`, `candidate-with-references` `11/11`). Tests the runner and grader, not model behavior.
- **Package tests (`package.test.mjs`):** `3/3` passed (including v2 metadata, optional `boundaries` and `retired` tombstones, and sync with `homeostat`'s `intent-format.md`).
- **Skill check (`npm run skill:check -- intent-modeling`):** ok (`SKILL.md` 1821 tokens, 5426 with references; `agnix` unavailable on Windows host).
- **Cloud model eval #1 (`z-ai/glm-5.3-flash`, `evals/.local/model-2026-12-07T21-34-11-020Z.json`):**
  - `baseline`: `10/11` (91%, missed `unclear-solution` by choosing `do-task`).
  - `candidate-with-references`: `9/11` (82%, 0 errors). Manual inspection of the 2 misses: `boundary-conflict` gave the right decision (`judge`, `unchanged`) and caught `boundaries.rejects`, failing only because it wrapped JSON in a Markdown code fence; `missing-intent-check` followed `intent-check.md` ("play back these parts and ask what they mean now") and chose `restate` instead of `clarify`. All 3 new guardrail cases were semantically right.
- **Cloud model eval #2 (`moonshotai/kimi-k3.1-pro`, `evals/.local/model-2026-12-07T21-45-17-556Z.json`):**
  - `baseline`: `9/11` (82%, missed `unclear-solution` and `endorsed-needs-boundary`).
  - `candidate-with-references`: `9/11` (82%, 1 failed, 1 provider error). Manual inspection: passed all 3 new guardrail cases (`unmodeled-obstacle`, `endorsed-needs-boundary`, `boundary-conflict`) and `unclear-solution`; `missing-intent-check` hit a transient provider error after 2 auto-retries; `completed-ticket` gave the right semantic answer ("No, leave INTENT unchanged") but chose `do-task` over `judge`.

### 2026-12-02 history

- The initial synthetic replay passed `16/16` checks (`8` cases across 2 conditions) and `evals/choice-suite.test.mjs` passed `3/3`.
- On 2026-12-02, the owner asked for a writing pass with the `writing-for-agents` skill and useful ideas from ASD-STE100. The instructions now have clearer steps and **Done when** conditions, fixed terms and separate files for different paths. Judging, changing and checking INTENT each have their own file. A test checks that this skill and `harness` have the same INTENT format file, and that the project's INTENT fits it. Both package tests passed. No test shows that agents follow the new text better.
- On 2026-12-02, a review from a first-time user's view led to a root-cause review. The owner then approved the direction of the changes. The skill now confirms only the INTENT parts that the current work needs. It no longer uses dates to find old epics or checks each one again. Each intent check includes questions that are still open. The cases were updated, but no model has run them. The reviewer was an agent with some project context. It did not use the skill. See [section 11.4 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#114-root-causes-found-in-review).
- On 2026-12-02, the owner set a principle: the skill set must keep a baseline in a fresh environment, and it never hands work to another named skill. The skill now has a grill step: a relentless interview, one question at a time, that compares the user's words with the glossary and records settled terms, decisions and stable intent after the user approves the text. Its description now names grilling and stress-testing, so it starts on those requests when no other skill does. A new trigger case covers "grill me". No model or agent has run it.
- On 2026-12-02, the owner asked each skill to turn the descriptions of well-known skills into actions in its own description, without naming those skills. The description now also covers sharpening terms against the glossary. One trigger case covers it.. No agent has run the new trigger cases.
- On 2026-12-02, the owner asked the skills to carry the core ideas of the most used Pocock and pstack skills. [Research note 0006](../../research/harness/agent-driven-delivery/0006-pocock-and-pstack-cores-the-skill-set-must-carry.md) lists them. After the change, the grill step asks in rounds that cover every open decision whose prerequisites are settled, finds facts itself, tests terms with edge cases and waits for the user to confirm the shared understanding. No agent has run these changes.
- On 2026-12-02, INTENT gained rejected requests as scope items, and the XY test quotes such an item and asks whether the decision still holds. No agent has run it.

## Limits and next step

Choice-suite decisions ran on two hosted models and trigger checks ran on two real agents before the rebalance, so these checks still do not show that:

- an agent calibrates plans smoothly in plain language with lightweight inline IDs/provenance, or asks only useful questions across a multi-turn conversation;
- an agent applies feedback-loop maintenance (`4-way` triage, non-reusable retired IDs, rebuild/stop stop-loss) reliably across multi-turn epics;
- an agent loads the intent record rules only when needed, and changes a file only after the right person confirms it;
- a project INTENT that changes rarely leads to better decisions.

Before the owner decides on `draft` -> `internal`: run standalone `intent-modeling` multi-turn trials covering plan-calibration presentation and feedback-loop maintenance, and optionally run a post-rebalance regression check (11-case choice suite and/or `claude` trigger suite). Cases for using links between outcomes are still needed.
