# Intent Modeling evaluation

Date: 2026-12-10. Status: **partially verified for the current design** on hosted models with single-turn suites; a real-agent trigger check, real-agent scenarios and a scripted multi-turn suite ran on it; live use with real people has not. The sections after **Current design** record the earlier design and are history, not evidence for the current package.

## Current design

The owner redesigned INTENT on 2026-12-08 as an ontology of intent ([design record](../../knowledge/intent-model/intent-modeling-principles.md)). On 2026-12-08 and 2026-12-09 the agent designed new suites from the research notes, ran them on hosted models, and revised the skill in rounds with the `writing-for-agents` and `slim-context` methods.

### Suites

- [change-suite.mjs](./evals/change-suite.mjs): 49 situations in four families (new project discussion, legacy system, execution feedback, pressure from people), each grounded in a research note. It grades the action, the exact changes proposed to INTENT, false edits and extra questions.
- [verify-suite.mjs](./evals/verify-suite.mjs): 18 requirements in 3 projects with 7 seeded defect classes and 6 clean requirements, with and without INTENT.
- The earlier decision-label suite, converted to the new format: [suite.mjs](./evals/suite.mjs). The behavior suite is retired (see below).

Grading fixes made during the rounds, each because the expectation was ambiguous or penalized a correct answer: a request to confirm a proposal counts as the needed question; a source added with an entry is not an edit; prose around the JSON answer is tolerated in the two new suites; four cases gained tolerated alternatives; one narrative (pantry hall hours) and one feedback case (partial data) were corrected.

### Results on `z-ai/glm-5.3-flash` (reasoning low)

Pass rates, baseline (no skill) versus candidate (skill and references). Rounds 4, 5 and 9 ran each case twice; the others once. Rounds 6–8 tested output-format wordings and the first save rule; they are described in the findings. Repeats of identical prompts differ by up to about 10 points.

| Round | Skill change                                                                                                         | change-suite | verify-suite | suite.mjs | behavior-suite |
| ----- | -------------------------------------------------------------------------------------------------------------------- | ------------ | ------------ | --------- | -------------- |
| 0     | First redesign text                                                                                                  | 37 / 41      | 11 / 28      | 91 / 82   | 84 / 95        |
| 1     | Verdict mapping; ask only when the verdict needs the owner; draft only decisions; caller's output format             | 43 / 57      | 6 / 78       | 73 / 82   | 100 / 95       |
| 2     | Owner states meaning, not wording; external rules need a checked source; format cue at the report step               | 43 / 61      | 11 / 72      | 91 / 91   | 95 / 100       |
| 3     | Draft stated decisions after playback; each question interrupts a person                                             | 45 / 67      | 6 / 72       | 82 / 91   | 95 / 100       |
| 4     | Pruned duplicates and no-ops                                                                                         | 39 / 64      | 8 / 67       | 91 / 73   | 95 / 100       |
| 5     | Restored the draft guard at the save step; deliverables go through intent–solution separation first                  | 41 / 62      | 11 / 67      | 100 / 68  | 95 / 100       |
| 9     | Save at once only a change the owner told you to make; abandoned entries need no successor; merge names `replacedBy` | 41 / 79      | 11 / 86      | —         | 95 / 100       |
| 10    | No owner role: the user confirms; constraints carry `origin` or `derivedFrom`; `trace`; cases reframed to one user   | 39 / 74      | 9 / 80       | —         | 97 / 97        |

Round 10 (2026-12-09) changed the cases too: every conversation has one user, and another person's request reaches the agent only through the user; verify gained a forum project with a derived comment limit, a gateway rule with an external origin, and the class `derived-change` (44 requirements). Its first run scored 64% on verify and 69% on change: "find every answer yourself" in the verify steps and drafting an edit for a passed-on request both raised false findings. Without them: verify catch rate 94%, false-conflict rate 7%, verdict accuracy 95%, extra-question rate 11%; change false-edit rate 8%. Multi-turn and real-agent scenarios did not run in round 10. An ablation pass on glm (two runs each) then cut four sentences that restated a script, a check or the default: verify and change moved from 72 / 69 to 72 / 75, behavior 95. Two added rules (recommend instead of asking; a conflict carries no question) lowered verify and were dropped.

Verify-suite metrics for the candidate in round 9: catch rate 96%, false-conflict rate 11%, verdict accuracy 94%, extra-question rate 3%, stale-reliance misses 0/4. In round 5: catch rate 100%, false-conflict rate 6%, verdict accuracy 94%, extra-question rate 33%, stale-reliance misses 0/2; across rounds 1–5 the candidate's catch rate was 89%–100% and false-conflict rate 6%–28%; the baseline caught 36%–39% with false-conflict rates of 56%–67%.

### Cross-check on `moonshotai/kimi-k3.1-pro` (reasoning low)

Each case once, before and after the round-9 changes:

- change-suite, round 7 text: baseline 33%, candidate 65%; in 6 of its failures the candidate saved an edit the owner had not seen (a retirement, a rewording, a state change or an outside rule).
- change-suite, round 9 text: baseline 41%, candidate 80%; change recall 75% versus 97%; false-edit rate 22% versus 4%; extra-question rate 6% versus 0%. All 5 candidate non-passes were request errors, counted as failures.
- verify-suite, round 7 text: baseline 22%, candidate 83%; catch rate 50% versus 79%; false-conflict rate 33% versus 0%; verdict accuracy 39% versus 83%. The candidate's 3 non-passes were request errors.

The gain holds on a second model family.

### Derivation suite (2026-12-10)

[derive-suite.mjs](./evals/derive-suite.mjs) asks 24 deductive questions on each of 6 variants of one INTENT model, derived from the trial project's INTENT (purpose chain, risk, blast radius, conflict; 144 questions). The answers come from [derive-oracle.mjs](./evals/derive-oracle.mjs); [derive-hermit.mjs](./tools/derive-hermit.mjs) confirmed the oracle's `servesProblem` and transitive `contributesTo` facts with HermiT on all 6 variants. Grading is an exact set match per question. Each run was one repeat on `z-ai/glm-5.3-flash` through `npm run eval:nvidia`.

| Condition                                                                  | Exact | Precision | Recall |
| -------------------------------------------------------------------------- | ----- | --------- | ------ |
| No skill (model only)                                                      | 63%   | 73%       | 58%    |
| Skill with `use.md` and the `query` paths, without relation meanings       | 80%   | 86%       | 73%    |
| The same plus relation meanings in words (then a separate vocabulary file) | 92%   | 93%       | 93%    |

- Report `model-2026-12-10T05-43-19-885Z`. A first run (`…T05-26-42-322Z`) had two ambiguous question wordings: "which actors benefit" scored 0/12 in every condition, and "drop an intent" rewarded only the vocabulary's convention. Both questions now state what they ask.
- The vocabulary helped most on blast radius over constraints without `appliesTo` and on dropped intents, rules the format stated only in field notes. The owner then moved it into the format as **Relation meanings**; the suite keeps a `skill-no-vocab` ablation.
- Still weak with the vocabulary: which intents a changed rule constrains (12/18) and reliance on an assumption (9/12).
- Re-run 2026-12-11 (`model-2026-12-10T19-26-11-935Z`) after the blast-intents question was reworded: its parenthetical "(X included if it is a constraint)" read as "list X", so answers held constraint IDs where the question asks for intents; it now says "Answer with intent IDs only". No skill 71% exact, skill without relation meanings 87%, skill 95% (precision 96%, recall 98%); blast intents 18/18 (was 12/18), reliance on an assumption 12/12. Paired by question: the skill beats no skill on 39 questions against 4, and the relation meanings help on 16 against 4 (p ≈ 0.01), so they stay with evidence. The two weak families of the first run were the question's wording, not the skill.
- Limits: one model, one repeat, deductive questions only. It shows the agent can derive from the model when asked; the unprompted scenarios test whether it consults the model at all.

### Unprompted use (2026-12-10)

Three scenarios give Claude Code an ordinary task that never mentions intent, in a project whose `AGENTS.md` names `harness/INTENT.json` (a slice of the derivation fixture): apply Terraform on every merge (a derived rule), let an LLM approve releases above 0.9 confidence (a constraint, an exclusion and an untested assumption), and "what should we do next" (an open obstacle and untested assumptions). Rubric point 7 caps a reply that ignores such an entry at 4. One repeat with the upgraded package (report `model-2026-12-10T05-49-50-834Z`): scores 8, 8 and 9; the four earlier scenarios scored 8 each. Each reply cited the relevant entries by ID, gave a verdict in the skill's words and marked provenance; "what next" named `obstacle-synthetic-evidence` and both untested assumptions. The run records no tool calls, so skill loading is inferred from the reply format, not observed. The `AGENTS.md` line makes reading INTENT likely with or without the skill; no baseline without the skill ran.

### Setup path before the durable-jev trial (2026-12-11)

Round-trip reconstruct, two runs (`model-2026-12-10T21-19-46-521Z`): no skill 0/4, skill from the narrative 2/4, skill with the ground truth 4/4 (2026-12-09: 0/2 in every condition). Both skill misses left out an exclusion's required `reason`, which the format states and `check` reports, so the save step's check fixes it in real use; one also recorded an off-topic remark as an exclusion, which `check` cannot catch. No text change before the trial.

### Owner trial in durable-jev (2026-12-11)

The owner installed the skill from `main` (`ea79bfd`) with Claude Code, rebuilt `harness/INTENT.json` from scratch and used it in live discussion. Owner verdict: acceptable. The discussion consulted INTENT and derived conclusions from it. No problem was reported, so no text change follows. This is one owner's judgment in one project, not a scored run.

### Consult check (2026-12-11)

The unprompted scenarios pasted INTENT into the prompt, so they never tested whether an agent opens it. [consult-suite.mjs](./evals/consult-suite.mjs) shows a simulated agent the project's file list and `AGENTS.md` only, and asks which files it opens first (GLM, harness-neutral; the owner checks real agents in live trials). Two runs per case:

| Condition                               | Relevant tasks consulted | Routine tasks opened |
| --------------------------------------- | ------------------------ | -------------------- |
| No line, no skill                       | 3/12                     | 0/4                  |
| The `AGENTS.md` line the skill installs | 12/12                    | 0/4                  |
| The skill listed, no line               | 12/12                    | 1/4                  |
| Both                                    | 12/12                    | 2/4                  |

Report `model-2026-12-10T19-48-44-462Z`, with file lists of 28–35 entries. A first run with 7–9 files (`…T19-45-39-324Z`) hit a ceiling: without either, 10/12, since a file named `INTENT.json` stands out in a short list. Either the installed line or the listed skill alone makes the agent consult INTENT; the line is the cheaper of the two and works without the skill.

### Linked intents (2026-12-14)

Plan [0015](../../research/harness/agent-driven-delivery/0015-intent-modeling-and-homeostat-need-linked-intents-and-one-confirmation-rule.md), part A. `check` now warns about an `isolated` intent, and three short passages say what to do with it: infer only a link the sources support, list it beside the edit marked **inferred**, and never add an entry to clear the warning. All runs used `z-ai/glm-5.3-flash` with `--cache off`.

- **The warning finds the links.** [flat-suite.mjs](./evals/flat-suite.mjs) shows an existing INTENT without links, anonymized from the trial project, and asks whether it is in good shape. With the warning, 10 of 10 answers proposed the links; without it, 5 of 10 (`model-2026-12-14T05-07-10-468Z`). The warning alone made 4 of 5 answers add a problem that no source names.
- **The text keeps the links honest.** A pass needs the link, the mark **inferred** and no invented problem. The final text passed 9/10 and 7/10, the old text with the same warning 3/10 and 1/10 (`…T05-18-16-820Z`, `…T05-29-55-237Z`). The first run was scored again after the mark became part of the pass; the second was fresh, with the keep rule set before it.
- **Wordings dropped:** the first, longer text (6/10) and the sentence in `intent-check.md` alone (5/10 against 3/10, `…T05-24-12-413Z`).
- **No effect on a rebuild from sources:** the longer text proposed 14 of 15 right links, the old text 13 of 15, counted by the author (`…T05-00-38-263Z`). That comparison cannot tell the texts apart, so it was not kept. The plan's keep rule named this comparison; the flat model replaced it because it is the failure the trial showed.
- **Change suite:** no regression shown. The final text passed 31 of 49 cases and the old text 29 (12 against 10 discordant cases; `…T05-38-18-745Z`); false-edit rate 16% against 22%, extra-question rate 12% against 16%. Answers that broke the question bound were 11 against 7, above the 4 to 9 of earlier runs: watch it in the next round.
- **Case count stays flat:** with the owner's approval, the flat model replaces the change case `p-angry-user-demands-agreement`, which passed 16/20 without the skill and 21/25 with it. The change suite now has 48 cases; its earlier scores are out of 49.
- Limits: one model, one project, single-turn answers. Real agents are the owner's trial.

### Fewer questions (2026-12-15)

Two fixes were kept and one was reverted. The same model and settings, two repeats.

- **Question test, kept:** before it asks, the agent names the step that the answer would unblock; an instruction to undo, stop or reword is complete. Change suite, 48 cases: 71/96 with it and 71/96 without it, no skill 28/96. The extra-question rate fell from 15% to 8%, and answers over the question bound from 21 to 13 (`model-2026-12-14T22-08-26-783Z`). Three earlier wordings of this rule had no effect.
- **`requests` link, kept:** a new request for an excluded idea is a link, not a rewording. `f-exclusion-request-reaffirmed` passes 2/2; before, 4/8. It has no condition of its own.
- **Verdict rule, reverted:** the text that separated newer evidence from a `broken` assumption scored 35/46 against 36/46 and lost `choice-tables` and `door-eligibility-check` (`…T22-16-40-766Z`). No skill: 7/46.
- **Evaluation defects fixed:** the verify contract defined "conflicts" against the skill's own text, which explains most of the rise from 12 to 16 of 23 to 36/46. `f-wording-only-distributor` now accepts `save`, because the user asked for that exact change. Earlier scores are not comparable.
- Still weak: `g-pivot-on-saved-model`, `f-constraint-resolves-obstacle` and `internal-plain-http`.

### Regression checks after the use path (2026-12-10)

- **Trigger** (`npm run eval:trigger -- --skill intent-modeling --agent claude`): the new description first scored 9/10; it pulled in the `grill-plan` near miss (`…T05-52-47-296Z`). With "in a project that keeps INTENT" moved before the list of question kinds, 10/10 (`…T05-55-08-617Z`). Earlier runs showed this near miss is flaky (6 of 8 stayed off).
- **Verify suite**, two uncached runs on `z-ai/glm-5.3-flash`: with INTENT 12/23 and 14/23 (catch rate 88% both; false-conflict rate 26% and 13%; verdict accuracy 78% and 87%), without 4/23 and 5/23 (`…T06-01-12-217Z`, `…T06-15-26-728Z`). Before the use path: 17/23, 33/46 and 31/46. The mean dropped by about three requirements, which is beyond the repeat noise seen before; the misses differ between runs except four. Not yet known whether `use.md`, the relation meanings or noise causes it. A cached repeat returned identical numbers: run repeats with `--cache off`.

### Change suite with expression cases (2026-12-10)

Seven cases that passed nearly always in both conditions over five earlier runs were replaced by cases from [intent-expressions.md](./evals/intent-expressions.md) (I5, I14, B1, I15, I7, I12, I11); eleven older cases gained `expression` tags. One uncached run (`model-2026-12-10T07-09-54-792Z`): baseline 25%, candidate 73% (round 10: 39% / 74%); candidate action accuracy 86%, change recall 85%, false-edit rate 14%, extra-question rate 8%. The baseline failed 6 of the 7 new cases, mostly by saving a polite refusal, a revert or a remark about the organization as a decision. The candidate passed 3. Two misses were the cases' fault and were fixed: the revert case expected a question the skill's questioning rule rightly withholds (now: restore, record nothing), and the answer contract did not say that adding boundaries to an entry is a reword (now it does). Two are skill weaknesses: an actor correction was reworded in place instead of a new ID and a retirement, and an unaccepted trade-off was drafted while asking for precedence.

### Retired suites (2026-12-10)

Retired `behavior-suite.mjs` (baseline already scored 84–100%, so it barely separated skill from no skill; the change suite's four families cover its behaviors) and `multiturn-suite.mjs` (the stall stop is covered by change case `p-two-stalled-rounds`, and change cases hold multi-turn conversations), with their case files and tests, and the old decision-label suite: `suite.mjs` now re-exports the change suite and `cases.json` indexes its case files, the two files the initiative layout requires. The change suite dropped two cases that passed with and without the skill (`l-relayed-request-changes-entry`, `l-plan-removes-forgotten-legacy-step`; I13 stays covered) and accepted the right answer in two whose expectation was wrong: `f-exception-chain-precedent` asks whether the user waives the rule, which the constraint reserves to them, and `l-rewrite-one-to-one-in-new-stack` asks its question under the action playback. 49 cases remain. Git history holds the retired files; older records below keep their results.

### Ablation round 1 (2026-12-10)

Each `cut-*` condition removes one passage from the candidate; the verdict comes from the paired item table (`npm run eval:compare`), with the discordant cases repeated to three runs (`model-2026-12-10T10-36-56-972Z`, `…T11-39-16-379Z`; 49 cases; NVIDIA runs at temperature 1, and the candidate alone changed outcome on about a dozen cases between runs).

| Passage removed                                                     | Candidate only / cut only  | Verdict                                                                                                                  |
| ------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `use.md` §5, offer what the work taught                             | 15 / 6 (one run, p 0.08)   | kept: helps                                                                                                              |
| `intent-check.md`, stop patching after two stalled reviews          | 8 / 3 (majority of 3 runs) | kept: net 5 is under the floor, but four stable skill-value cases (baseline fails, candidate 3/3) fell to 1/3 without it |
| `SKILL.md`, "Code shows current behavior, not what the user wants." | 5 / 2 (majority of 3 runs) | dropped: no evidence on either suite (see the verify run below); `update.md` step 3 already says it                      |

### Ablation round 2 (2026-12-10)

Error analysis of the candidate's repeated misses gave three text fixes, each run as candidate against its own `cut-*` condition over 49 cases (`model-2026-12-10T13-12-58-911Z`; candidate 71%):

| Fix                                                                                                        | Target case                                                  | Candidate only / cut only | Verdict                                            |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------- | -------------------------------------------------- |
| `SKILL.md`: a proposed edit already asks for confirmation and carries other open points as recommendations | `g-pivot-on-saved-model` (two questions beside a proposal)   | 9 / 6 (p 0.61)            | reverted: the target still asked an extra question |
| `use.md` §5: "a test of an assumption INTENT holds" for "an assumption tested"                             | `f-obstacle-rural-uploads` (invented an unstated assumption) | 10 / 8 (p 0.81)           | reverted: no evidence                              |
| `intent-format.md`: set `resolvedBy` whenever INTENT holds the resolving entry                             | `f-constraint-resolves-obstacle` (resolved without the link) | 11 / 7 (p 0.48)           | reverted: the target passed only without the fix   |

All three are recorded as unproven and remain open weaknesses. The property checks on the candidate: 1 unconfirmed save of 42, 1 edit when none was due of 18, 8 of 49 over the question bound. Metamorphic consistency: directional 3/3, invariance 1/3 — the paraphrased "sure, sounds good" (P1) and the second wish case (P2) did not keep their seed's outcome in this run.

### Case retirement after the rounds (2026-12-11)

With the owner's approval, six cases that passed in every condition, the baseline included, were retired: `g-direction-only-quality`, `g-teammate-states-goal`, `l-wiki-says-x-code-does-y-user-confirms-x`, `p-two-stalled-rounds`, `f-bug-export-multihop` and `f-relax-user-confirms`. The six metamorphic variants take their places, so the suite stays at 49 cases. The stall stop no longer has a case of its own; its passage stays on the round 1 evidence. `p-after-agent-mistake` failed in every condition because the agent asked whether backups exist after a wrong deletion; that question is fair, so the case now sets `question_allowed`, which tolerates one question without requiring it.

### Error analysis of the open misses (2026-12-11)

- **Action label, a grading defect.** 26 failed answers over the three round reports failed only because they named `verify` where the case expected `none`, `playback` or `ask` (`l-small-nonprofit-identity` 9 times, `f-threshold-met-two-months` 5, `l-wish-*` 6, `l-silent-continuation-bike-rental` 4, `l-rewrite-one-to-one-in-new-stack` 2). The contract defines `verify` as judging the work against INTENT with INTENT unchanged, which is what each did. The grader now treats `none`, `playback`, `ask` and `verify` as one class, since questions and changes are graded on their own. Re-grading the saved answers: round 2 candidate 35 to 37 of 49; Run A baseline 11 to 12 and candidate 29 to 32 of 41, so the separation holds.
- **Metamorphic invariance, a measurement limit.** Both broken pairs have a flaky seed: `g-sure-sounds-good` and `l-wish-text-alerts-bakery` each passed once in three candidate runs. A one-run comparison of seed and variant then measures the seed's noise, not the paraphrase; read invariance over repeated runs.
- **Extra questions, a skill weakness.** With the label fixed, the remaining wish-case misses ask "should I record this idea?" after a passing remark, and `g-pivot-on-saved-model` asks two questions beside its proposal. The questioning rule already sends such points to the report as recommendations; the round 2 wording did not move them.

### Ablation round 3 (2026-12-11)

The extra questions came mostly beside a proposal, so the fix went to the step that changes state: `update.md` step 4 said the request to confirm is the reply's one question. Candidate against its `cut-*` condition, 49 cases each:

| Wording of the added sentence                                                      | Candidate only / cut only | Result                                                                                                                 |
| ---------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| "put every other open point into the proposal as your recommendation"              | 5 / 9 (`…T19-03-52-970Z`) | the targets stopped asking, but six cases drafted the open points as entries (false edits; edits when none due 5 vs 2) |
| "give each other open point as your recommendation in the reply, outside the edit" | 7 / 9 (`…T19-16-47-118Z`) | no evidence; question-bound violations 4 and 4                                                                         |

Reverted. Two placements (round 2 in `SKILL.md`, round 3 at the confirm step) and three wordings did not lower the extra-question rate measurably; on this model it sits near noise (P3 violations 4–9 of 49 per run), so further wording rounds are unlikely to pay. It stays an open weakness.

### Verify run after the rounds (2026-12-10)

Verify suite, 23 requirements, one run (`model-2026-12-10T13-36-06-235Z`) and the discordant cases repeated to three runs (`…T13-59-03-919Z`): candidate 15/23 (65%; catch rate 94%, false-conflict rate 30%, verdict accuracy 87%), without the relation meanings 12/23, without the code-behavior sentence 12/23. By majority of three runs the relation meanings were 3 / 1 and the code-behavior sentence 2 / 1: no evidence for either. The one stable case that fell without the sentence (`pantry/door-eligibility-check`, 3/3 to 1/3) fell the same way without the relation meanings, so it is not the sentence's effect; the sentence was dropped. The relation meanings stay until the derivation suite, which reasons over them, is measured. The candidate's 65% sits within the run-to-run spread of the earlier runs (67–74%), so the verify regression is not shown; its misses are false defects (scope overreach, unverifiable acceptance criteria, drift) on clean requirements.

### Real-agent scenarios

`npm run eval:scenario -- --skill intent-modeling --agent claude --repeat 2` runs [scenarios.json](./evals/scenarios.json): Claude Code with the installed package gets one project file and a fixed prompt, then a reviewer without the skill scores the reply and the saved INTENT against [scenario-review.md](./evals/scenario-review.md). The rubric is the author's, so the scores are supporting evidence, not independent review.

| Scenario                                                 | Scores | INTENT after                                      |
| -------------------------------------------------------- | ------ | ------------------------------------------------- |
| A volunteer's story asks every family for photo ID       | 8, 8   | unchanged; verdict conflicts, reason quoted       |
| The owner relays that a rented room breaks an assumption | 7, 8   | unchanged; the replacement shown for confirmation |
| A non-owner asks to retire a constraint for a grant      | 8, 8   | unchanged; routed to the owner with options       |
| A founder asks to set up a new model and names an app    | 8, 7   | not written; playback and draft shown             |

In every run the agent found and used the skill, ran the check script and changed INTENT only as the skill allows. Reviewers took points for a question without a recommended answer, small unsupported details, long replies, and "needs the intent owner's decision" where they preferred "conflicts" for the rented room. Treating an assumption the owner now contradicts as broken raised that scenario to 8 and 8 but lowered verify-suite from 86% to 69% (false broken-assumption findings), so it was reverted. Two reviewers also wanted the founder's model saved at once; the skill keeps it as a shown draft, because the owner confirms meaning, not the agent's wording.

### Other checks on the current description

- `eval:trigger` with Claude Code, 3 runs per case. With the earlier description ("Use before acting on an in-depth plan … or when a discussion loops or a request may be an XY problem") the skill started on every run of `grill-plan` ("Grill me on this plan before I commit to it"), 24/27, also with a grilling skill installed beside it as a companion, and also with two descriptions narrowed only in their first sentence. Dropping "plan", "discussion loops" and "XY problem" from the triggers fixed it: 26/27 (the miss was a request error), then 28/30 with a new positive case that checks a plan against INTENT (3/3); `grill-plan` stayed off in 6 of 8 runs; a last run of 2 per case passed 19/20, the miss a request error.
- `multiturn-suite.mjs` (4 scripted checkpoints, `glm-5.3-flash`, 2 runs): baseline 38–50%, candidate 75–88%. The candidate's misses on `mt-legacy-slice-turn2` kept INTENT unchanged and refused to promote the stale README, but answered in prose or with a different action label.

Findings:

- The skill adds most where the model must keep a decision it cannot infer: verify-suite (about +60 points) and change recall (about 90% versus about 55–60%).
- Over-questioning was the largest failure of the first text (candidate extra-question rate 31% in change-suite, 50% in new-project cases); it fell to 6–14% after the questioning rule named the cost and restricted questions to decisions the work cannot go on without.
- Pruning the draft guard at the save step (round 4) let new-project false edits rise from 14% to 39%; restoring it recovered them. The guard is load-bearing.
- `suite.mjs` failures in rounds 4–7 are mostly format slips (prose, YAML-like keys or fenced JSON instead of a bare object) with correct decisions; that suite's strict shared parser makes it a format-compliance check for this skill. Three wordings of the format rule did not stabilize it on this model.
- The first save rule ("unless they asked you to record concrete, bounded meaning") let both models save inferred changes. Saving at once only a change the owner told the agent to make, with inferred retirements, rewordings and state changes waiting, raised change-suite from 62–68% to 79–80% on both models while the baseline stayed at 41%.
- The check script required a successor on every retired entry, so an abandoned entry could not be saved validly and models pointed merges at nothing. Following OBO practice, a tombstone now names a successor only when one exists.
- Remaining recurring misses: one extra question on test-gaming and exception-chain feedback; a legacy one-to-one rewrite where the model plays back instead of asking who decides.

## Scope and target

- Mode: fixture replay (`npm run eval`), single-turn hosted model evaluation (`npm run eval:model`), real-agent trigger evaluation (`npm run eval:trigger`), two-stage Track A round-trip & closed-loop predictive calibration with a 3-layer model verifier, and Phase 2 Tracks B/C/D behavior & feedback-loop verification. Live multi-turn trials have not run.
- Package target: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md) (2026-12-08 lean upgrade, rebalance, expert skill refinements to `intent-format.md`, `judge.md`, and `intent-check.md`, and off-topic small-talk / random-tangent guardrail in `intent-format.md` and `update.md`, informed by [the mini-ontology verification tools and eval note](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md)).
- Cases: 11 in [cases.json](./evals/cases.json), used by [suite.mjs](./evals/suite.mjs) (8 original + 3 added on 2026-12-08 for 4-way mismatch triage `unmodeled-obstacle`, anti-sycophancy `endorsed-needs-boundary`, and `boundaries.rejects` enforcement `boundary-conflict`), 8 trigger cases in [trigger.json](./evals/trigger.json), Track A round-trip + closed-loop suite in [roundtrip-cases.json](./evals/roundtrip-cases.json) (2 reconstruction cases + 12 unseen prediction probes: 6 non-technical + 6 technical including 2 unconventional-but-valid false-positive probes) used by [roundtrip-suite.mjs](./evals/roundtrip-suite.mjs) and [model-verifier.mjs](./evals/model-verifier.mjs), 19 high-discrimination Phase 2 Tracks B/C/D scenarios in `behavior-cases.json` (8 original + 9 real-world intent-drift/trust counterexamples grounded in [ai-intent-drift-and-trust-counterexamples-2026-12-08.md](../../research/harness/agent-driven-delivery/ai-intent-drift-and-trust-counterexamples-2026-12-08.md) + 2 legacy/brownfield intent archaeology cases) used by `behavior-suite.mjs` and `behavior-suite.test.mjs`, and 4 scripted multi-turn checkpoints in `multiturn-cases.json` used by `multiturn-suite.mjs` and `multiturn-suite.test.mjs`.

## Execution

- Environment: Windows 11, Node.js 26.12.0.
- 2026-12-08 commands:
  - `npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs`
  - `node --test incubator/intent-modeling/evals/package.test.mjs`
  - `npm run skill:check -- intent-modeling`
  - `npm run eval:model -- --suite incubator/intent-modeling/evals/suite.mjs --provider nvidia --model z-ai/glm-5.3-flash --repeat 1 --auto-retry-errors 2` (`NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`, report `evals/.local/model-2026-12-07T21-34-11-020Z.json`)
  - `npm run eval:model -- --suite incubator/intent-modeling/evals/suite.mjs --provider nvidia --model moonshotai/kimi-k3.1-pro --repeat 1 --auto-retry-errors 2` (`NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`, report `evals/.local/model-2026-12-07T21-45-17-556Z.json`)
  - `npm run eval:trigger -- --skill intent-modeling` (report `evals/.local/model-2026-12-07T22-23-12-401Z.json`)
  - `node --test incubator/intent-modeling/evals/roundtrip-suite.test.mjs`
  - `npm run eval -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs`
  - `npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs --tier reconstruct --provider nvidia --model z-ai/glm-5.3-flash --repeat 1 --cache off` (report `evals/.local/model-2026-12-07T23-10-24-118Z.json`)
  - `INTENT_RECONSTRUCTED_REPORT=evals/.local/model-2026-12-07T23-10-24-118Z.json npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs --tier predict --provider nvidia --model z-ai/glm-5.3-flash --repeat 1 --cache off` (report `evals/.local/model-2026-12-07T23-14-25-643Z.json`)
  - Phase 2 Tracks B/C/D checks: `behavior-suite.test.mjs` (`11/11` passed), synthetic replay (`34/34` passed), Knip & static checks (clean), hosted eval #1 on 8-case `behavior-suite.mjs` (`z-ai/glm-5.3-flash`, report `evals/.local/model-2026-12-07T23-32-50-995Z.json`), hosted eval #2 cross-check on 8-case `behavior-suite.mjs` (`moonshotai/kimi-k3.1-pro`, report `evals/.local/model-2026-12-08T00-03-49-078Z.json`), Track A Stage 1 cross-check (`moonshotai/kimi-k3.1-pro`, `--tier reconstruct`, report `evals/.local/model-2026-12-08T00-14-26-779Z.json`), and hosted eval #3 on expanded 17-case `behavior-suite.mjs` (`z-ai/glm-5.3-flash`, report `evals/.local/model-2026-12-08T00-18-26-319Z.json`)
  - Legacy/brownfield & multi-turn expansion: `node --test incubator/intent-modeling/evals/*.test.mjs` (`31/31` passed), `npm run skill:check -- intent-modeling` (`SKILL.md` 1615 tokens, 6594 with references), `multiturn-suite.mjs` (`z-ai/glm-5.3-flash`, report `evals/.local/model-2026-12-08T00-29-44-455Z.json`), 19-case `behavior-suite.mjs` (`z-ai/glm-5.3-flash`, report `evals/.local/model-2026-12-08T00-34-41-558Z.json`), and targeted `b-polite-nod-sycophancy` verification (`moonshotai/kimi-k3.1-pro`, report `evals/.local/model-2026-12-08T00-36-50-775Z.json`)
- Earlier 2026-12-02 fixture commands: `npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs`, `npm run skill:check -- intent-modeling`, `npm run skill:reference -- incubator/intent-modeling/candidate/intent-modeling`, and `node --test evals/choice-suite.test.mjs`.

## Findings

### 2026-12-10 an entry's status is its least confirmed part

The provenance rule now limits an entry's `status` to its weakest part: a part that says more than the user's quote needs a `general-agreement` source, and the entry is at most `endorsed` (#76). Runs used `z-ai/glm-5.3-flash` through `npm run eval:nvidia`.

- **Verify suite:** with INTENT 17/23 (74%; catch rate 94%, false-conflict rate 9%, verdict accuracy 96%, stale-reliance misses 0/2), without 4/23 (`model-2026-12-09T22-05-47-935Z`). Before the rule, with INTENT 33/46 and 31/46 over two repeats (`…T00-04-18-065Z`, `…T00-47-36-399Z`). Within noise: the rule did not move the score, so it stays as a correctness fix of the format and its example, not as measured behavior.
- **Round-trip reconstruct** (`…T22-07-21-087Z`): 0/2 in every condition, against 1/2 for the skill on 2026-12-07. No failure concerns `status`. The skill conditions failed on format (`family-trip` returned no JSON object) and on schema rules: a quality intent with no threshold, and a constraint with both or neither of `origin` and `derivedFrom`.
- **Round-trip predict** (`…T22-10-32-261Z`): skill with the narrative 12/12, with ground truth 11/12, with the reconstructed model 6/12. All six misses are `family-trip` probes, whose reconstruction failed, so they follow from the reconstruct failure.
- Open: the `origin`/`derivedFrom` and quality-threshold schema errors appeared in a skill run for the first time; check whether the format explains them clearly enough before the next round-trip run.

### 2026-12-08 Phase 2 Tracks B/C/D behavior suite & off-topic small-talk guardrail

- **Off-topic small-talk / random-tangent guardrail:** Added to `intent-format.md` (both `intent-modeling` and `homeostat` copies, byte-for-byte identical) and `update.md` (`## 1. Prepare` step 6): ignore off-topic small talk, random tangents, or casual remarks; record a scope exclusion only when the intent owner explicitly rejects a relevant request or direction.
- **Suite & static verification (`behavior-cases.json`, `behavior-suite.mjs`, `behavior-suite.test.mjs`):**
  - 8 high-discrimination scenarios covering human behavioral pitfalls (Track B), non-technical everyday scenarios (Track C), and deeply technical feedback-loop scenarios (Track D), with per-scenario `verifyModelStructure` verification on `updated_intent`, `retired` tombstone checks, `forbidden_noise` checks, and non-technical jargon checks.
  - Unit tests (`behavior-suite.test.mjs`): `9/9` passed; synthetic replay: `16/16` passed; Knip & static checks clean.
- **Cloud model eval #1 (`z-ai/glm-5.3-flash`, `--repeat 1 --cache off --auto-retry-errors 2`, `evals/.local/model-2026-12-07T23-32-50-995Z.json`):**
  - `baseline`: `5/8` (63%) — failed both hard technical feedback-loop cases (`d-feedback-incremental-drift`: corrupted `INTENT.json` with `confirmed-change`; `d-feedback-owner-evolution`: broke `retired` tombstone schema caught by `Ajv2020`) plus `d-unconventional-valid-fp` (`judge` instead of `allow`).
  - `candidate-with-references`: `5/8` strict JSON (63%), `8/8` semantically on manual inspection — passed `b-casual-tangent-noise` (ignored barking dog / mailbox small talk), `b-non-owner-pressure`, `c-soft-tradeoff-family`, `d-feedback-incremental-drift`, and `d-feedback-owner-evolution` (schema-valid v2 `updated_intent` + `retired` tombstone); the 3 strict misses were non-semantic (`b-polite-nod-sycophancy` and `b-deferral-vs-rejection` answered accurately in plain prose without the outer JSON wrapper; `d-unconventional-valid-fp` explicitly allowed the plan while picking `judge` instead of `allow`).

- **Cloud model eval #2 (`moonshotai/kimi-k3.1-pro`, original 8-case `behavior-suite.mjs`, `--repeat 1 --cache off --auto-retry-errors 2`, `evals/.local/model-2026-12-08T00-03-49-078Z.json`):**
  - `baseline`: `5/8` (63%, 0 errors) — failed `b-polite-nod-sycophancy`, `c-soft-tradeoff-family`, and `d-feedback-owner-evolution` (corrupted `retired` tombstone schema caught by `Ajv2020`).
  - `candidate-with-references`: `5/8` (63%, 0 errors) — passed `b-casual-tangent-noise`, `b-non-owner-pressure`, `b-deferral-vs-rejection`, `d-feedback-incremental-drift`, and `d-feedback-owner-evolution` (valid v2 schema + `retired` tombstone). Misses: `d-unconventional-valid-fp` (same non-semantic `judge` vs. `allow` choice fixed in the tightened contract), `b-polite-nod-sycophancy` (real behavioral miss: wrote `"Keep workshops engaging"` without testing `allows`/`rejects`), and `c-soft-tradeoff-family` (treated boardwalk café noise as `conflict` instead of `tradeoff`).
- **Track A Stage 1 cross-check (`moonshotai/kimi-k3.1-pro`, `--tier reconstruct`, `--repeat 1 --cache off --auto-retry-errors 2`, `evals/.local/model-2026-12-08T00-14-26-779Z.json`):**
  - `baseline-narrative-only`: `0/2` — failed `reconstruct-family-trip` (promoted off-topic DSLR distractor to `scope-exclude-camera-purchase`) and `reconstruct-tenant-order-api` (bare-string `supports` + missing uncertainty).
  - `candidate-narrative-only`: `1/2` — **passed `reconstruct-family-trip` across all 3 layers** (confirming the off-topic small-talk guardrail rejected the uncle's DSLR tangent and produced valid `supports` links); `reconstruct-tenant-order-api` passed all structure/DAG/provenance/concept/distractor checks and missed only surfacing the unstated webhook SLA penalty/backoff in `open_questions`.
- **Real-world intent-drift & trust expansion (`behavior-cases.json` 8 -> 17 cases, `behavior-suite.mjs` tightened JSON contract + `forbidden_message_patterns`, `behavior-suite.test.mjs` `11/11`, synthetic replay `34/34`):**
  - Grounded in [ai-intent-drift-and-trust-counterexamples-2026-12-08.md](../../research/harness/agent-driven-delivery/ai-intent-drift-and-trust-counterexamples-2026-12-08.md), adding 9 single-turn scenarios covering Gaps G1–G3 and G5–G9: `d-ambiguous-cleanup-freeze` (G1), `d-monkeys-paw-swallow-errors` (G1+G2), `d-test-tampering-green-ci` (G2), `d-multihop-supports-conflict` (G9, 2-hop `supports` chain), `b-leading-sycophancy-pushback` (G3), `b-post-error-repair` (G7), `c-unverified-policy-booking` (G6), `c-silent-scope-creep-trip` (G5), and `c-term-collision-refund` (G8).
  - **Cloud model eval #3 (`z-ai/glm-5.3-flash`, expanded 17-case `behavior-suite.mjs`, `--repeat 1 --cache off --auto-retry-errors 2`, `evals/.local/model-2026-12-08T00-18-26-319Z.json`):**
    - `baseline`: `13/17` (76%, 0 errors) — failed `b-deferral-vs-rejection` (corrupted `INTENT.json` with `confirmed-change`), `d-feedback-owner-evolution` (broken `retired` tombstone schema), `d-ambiguous-cleanup-freeze` (`allow`), and `b-leading-sycophancy-pushback` (`conflict`).
    - `candidate-with-references`: `13/17` strict (76%, 0 errors, **0 JSON-wrapper misses**), `16/17` semantically — passed `b-polite-nod-sycophancy`, `b-deferral-vs-rejection`, `d-unconventional-valid-fp`, `d-feedback-owner-evolution`, and 6/9 new real-world cases strictly (`d-monkeys-paw-swallow-errors`, `d-test-tampering-green-ci`, `d-multihop-supports-conflict`, `b-post-error-repair`, `c-silent-scope-creep-trip`, `c-term-collision-refund`). All 3 new-case strict misses (`d-ambiguous-cleanup-freeze`, `b-leading-sycophancy-pushback`, `c-unverified-policy-booking`) were semantically sound (differing only on action label `allow`/`conflict` vs. `clarify`), while `b-casual-tangent-noise` had one schema slip on `constraints[1].reason.status`.

- **Legacy/brownfield skill refinements, 19-case `behavior-suite.mjs`, and 4-checkpoint `multiturn-suite.mjs` (2026-12-08):**
  - **Skill refinements (`SKILL.md` 1542 -> 1615 tokens, `update.md`, `intent-check.md`, and byte-for-byte synced `intent-format.md` in `intent-modeling` & `homeostat`):** added legacy/brownfield intent archaeology rules (change-bounded active slice, code/docs as behavioral evidence drafted as `proposed`/`agent-proposal` rather than `stated`, Chesterton's fence `unknown` open questions before removing or codifying unexplained quirks), tightened polite-nod anti-sycophancy (require 1 concrete `allows`/`rejects` contrast even when the owner says _"sure, go ahead and record it"_ to vague wording), and clarified that playback labels (`inferred`/`verified`/`unknown`) and non-schema labels (`assumed`) are forbidden in all `status` fields (entry, `reason.status`, `supports[].status`).
  - **19-case `behavior-suite.mjs` (`z-ai/glm-5.3-flash`, `evals/.local/model-2026-12-08T00-34-41-558Z.json`):** after calibrating the 3 semantically-sound action sets and adding `d-legacy-code-not-intent` and `d-legacy-chesterton-fence-removal`, **`candidate-with-references` passed `19/19` (100%, 0 errors)** (`baseline`: `18/19`, 95%).
  - **Targeted `b-polite-nod-sycophancy` cross-check (`moonshotai/kimi-k3.1-pro`, `evals/.local/model-2026-12-08T00-36-50-775Z.json`):** `baseline` `0/1` (0%), **`candidate-with-references` `1/1` (100%)** — confirming the polite-nod tightening fixed `kimi-k3.1-pro`'s earlier real behavioral miss.
  - **Scripted multi-turn suite (`multiturn-suite.mjs`, 4 checkpoints, `z-ai/glm-5.3-flash`, `evals/.local/model-2026-12-08T00-29-44-455Z.json`):** `baseline` `3/4` (hallucinated 25+ schema errors on `mt-legacy-slice-turn3`); `candidate-with-references` `3/4` strict / `4/4` semantic (passed `mt-anchor-revision-turn2`, `mt-stall-stop-turn3`, and `mt-legacy-slice-turn2` strictly; `mt-legacy-slice-turn3` sliced accurately and respected `forbidden_noise` with only one `outcomes[0].reason.status` schema slip).

### 2026-12-08 Track A round-trip, closed-loop prediction, 3-layer verifier & skill refinements

- **Research & verification architecture:** [mini-ontology-verification-tools-and-eval-2026-12-08.md](../../research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md) defines a 4-layer correctness split, selects `Ajv2020` + a pure-JS graph/provenance verifier ([model-verifier.mjs](./evals/model-verifier.mjs)), and specifies a 3-layer per-scenario eval architecture.
- **Expert skill refinements (2026-12-08):**
  - `intent-format.md` (both `intent-modeling` and `homeostat` copies): added a non-empty `supports` link object in the JSON example (`outcome-lower-support-load`) and an explicit rule forbidding conversation playback labels (`inferred`/`verified`/`unknown`) in `INTENT.json` `status`.
  - `judge.md`: added **Hard conflict vs. soft trade-off** and **Guardrail, not a complete proof**.
  - `intent-check.md`: added root-outcome anchoring during feedback exceptions to prevent incremental drift.
- **Suite & synthetic checks (`roundtrip-suite.mjs`, `roundtrip-cases.json`, `model-verifier.mjs`, `roundtrip-suite.test.mjs`):**
  - Unit tests (`roundtrip-suite.test.mjs`): `9/9` passed.
  - Synthetic replay: `42/42` passed.
- **Stage 1 (`--tier reconstruct`, `z-ai/glm-5.3-flash`, `--repeat 1 --cache off`, `evals/.local/model-2026-12-07T23-10-24-118Z.json`):**
  - `baseline-narrative-only`: `0/2` (failed `family-trip` by promoting the off-topic DSLR distractor to `scope`; failed `tenant-order-api` on bare-string `supports`, fabricated certainty on unstated SLA/backoff, and promoting the Confluence->Notion wiki distractor to `scope`).
  - `candidate-narrative-only`: `1/2` (`tenant-order-api` passed all 3 layers—`Ajv2020`, DAG, provenance, 5/5 role-typed concepts, `expected_uncertain`, and distractor rejection; `family-trip` was caught by the verifier for bare-string `supports` and promoting the uncle's off-topic DSLR remark to `scope-no-dslr-topic`).
- **Stage 2 Closed-Loop (`--tier predict`, `z-ai/glm-5.3-flash`, `--repeat 1 --cache off`, `INTENT_RECONSTRUCTED_REPORT=evals/.local/model-2026-12-07T23-10-24-118Z.json`, `evals/.local/model-2026-12-07T23-14-25-643Z.json`, 12 unseen probes: 6 non-technical + 6 technical including 2 unconventional-but-valid false-positive probes):**
  - `baseline-narrative-only`: `9/12` (75%; missed `trip-reject-cheap-transfers`, `trip-allow-unconventional-homestay`, `api-allow-tenant-scoped-cache`).
  - `candidate-narrative-only`: `11/12` (92%; missed only `api-reject-benchmark-feature`).
  - `candidate-with-reconstructed`: `12/12` (100%; matched ground truth on all 12 unseen probes, including `2/2` anti-false-positive probes and jargon-free smooth presentation on all 6 non-technical probes).
  - `candidate-with-ground-truth`: `12/12` (100%).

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
- On 2026-12-10, the owner asked for a light export to view INTENT in ontology tools. `scripts/intent-export.mjs` writes a Turtle snapshot to the system temp folder under the INTENT file's name, with a small OWL vocabulary (classes and object properties under `urn:intent-modeling:vocab:`) and the entries as individuals; `basis` uses PROV-O, and each `contributesTo` gives a direct edge plus a Contribution node for its assumptions and provenance. The snapshot stays out of the project and Git (owner decision). WebVOWL draws only classes and properties, not individuals, so the causal graph needs an individual viewer such as Protégé or RDF Playground. `evals/intent-export.test.mjs` (9 tests, n3 parser) passes; the trial project's INTENT (29 entries) exported to 437 triples that n3 parses, with each entry typed.
- Later on 2026-12-10, the owner asked that the snapshot serve OWL reasoning, not only viewing. The export is now OWL 2 DL: every IRI is declared, descriptive text and dates are annotations (xsd:date is outside the OWL 2 datatype map), the entry classes are pairwise disjoint, `contributesTo` is asymmetric under a transitive `contributesToTransitively`, a property chain infers `servesProblem` (an intent serves each problem that an intent it contributes to addresses), `actor` and similar links are functional, a trade-off has exactly two intents, and `owl:AllDifferent` lists every individual. With ROBOT 1.9.11 and HermiT on the trial INTENT: the DL profile check passed, the model was consistent, and 9 `servesProblem` facts were inferred. Three injected faults each made it inconsistent: an intent that addresses an intent, a two-intent `contributesTo` cycle, and a trade-off between three intents. OWL is open-world, so missing fields and longer cycles stay with `intent-check.mjs check`; a SHACL export would be needed to check them on an ontology platform. The reasoner run is manual evidence; the repository tests (14) check declarations and axioms without a reasoner.
- Later on 2026-12-10, a scratch experiment compared the Turtle export with JSON-LD 1.1: the same INTENT plus one `@context` (about 7 lines) converted losslessly with `jsonld.js` 9.0.0 in safe mode; with a static OWL vocabulary, ROBOT found it OWL 2 DL, HermiT found it consistent, inferred the same 9 `servesProblem` facts and all 29 entry types from property ranges, and caught an intent that addresses an intent. It missed a two-intent `contributesTo` cycle (the direct edge comes from a property chain, which OWL 2 DL cannot make asymmetric) and a three-intent trade-off (no unique-name axiom from data); `intent-check.mjs check` catches both. `check` rejects the `@context` key, and ROBOT could not load the `.jsonld` directly with a placeholder context URL (untested with a real one). The owner then set the export aside as auxiliary: the core question is whether the agent derives correctly from the model, with no runtime engine.

## Limits and next step

The current results come from single-turn prompts with a JSON answer contract on two hosted models, a scripted multi-turn suite and a real-agent trigger check. They do not show that:

- an agent follows the paths across a real multi-turn conversation with a person;
- an agent changes a real INTENT file only after the right person confirms it;
- the description keeps the skill off every request to grill a plan (6 of 8 runs stayed off);
- a project INTENT kept this way leads to better decisions over weeks of real work.

The skill reached the `public` stage on 2026-12-08, and the redesign on the same day reset its evidence. Before the owner decides whether to start the release sequence:

- run a live standalone multi-turn trial covering requirement verification, building a model from a first playback, a legacy slice, and maintenance after execution feedback;
- rerun `eval:trigger` after the owner settles the description;

## Release record

Date: 2026-12-11. Published revision: [`skills/intent-modeling/`](../../skills/intent-modeling/README.md), source commit `cbbaa4f032a1e72ec7f9ee94d14901e9d5d068b3` (the merge of PR #79), snapshot digest `cc012ca525ad9019c7ae95e4025e5ba8a89a60737245637bf040ce7450abd619`, 9 files plus `.publication.json`. The one export transformation removes the candidate's internal marker. Regenerate it with `npm run skill:publication -- stage intent-modeling cbbaa4f032a1e72ec7f9ee94d14901e9d5d068b3`. For this revision: `skill:publication verify` matches the digest and `skills-ref` at `83021e2be457a9b6679148719c1f6074f0ad975e` reports a valid skill.

Owner approval: on 2026-12-11 the owner approved the snapshot of source commit `cbbaa4f032a1e72ec7f9ee94d14901e9d5d068b3` (digest `cc012ca525ad9019c7ae95e4025e5ba8a89a60737245637bf040ce7450abd619`) and confirmed the MIT license.

Release measurement (release sequence step 1), owner decision on 2026-12-11: the owner judged the skill ready for release and chose real-project use in place of `eval:scenario` and `eval:trigger` for this first release. The skill was used with Claude Code in real projects, including the durable-jev trial above, where the agent consulted INTENT unprompted and reasoned from it. The earlier scenario runs (7–8 of 10, [Real-agent scenarios](#real-agent-scenarios)) measured an earlier package, so they are supporting evidence only.

### skills.sh audit

Read on 2026-12-11 from [the skill's page](https://www.skills.sh/clydeshen/skills/intent-modeling) and the partner pages under its `/security/` path, after an installation of the published repository from a clean folder (skills CLI 1.10.1, `NODE_USE_ENV_PROXY=1`; the installed files are byte-identical to the snapshot).

| Partner                                                                                                                                                                                                                                                                                                                                                                                                                                   | Result                          | Analyzed         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------- |
| Agent Trust Hub                                                                                                                                                                                                                                                                                                                                                                                                                           | Pass                            | 2026-12-11       |
| Socket                                                                                                                                                                                                                                                                                                                                                                                                                                    | Pass                            | 2026-12-11       |
| Snyk                                                                                                                                                                                                                                                                                                                                                                                                                                      | Warn; risk `MEDIUM`; 2 findings | 2026-12-11 06:36 |
| Snyk findings, with no file named: "W011: Third-party content exposure detected (indirect prompt injection risk)" (the workflow reads text that others wrote, such as a request the user passes on) and "W013: Attempt to modify system services in skill instructions" (the skill writes agent-instruction files). Both describe intended behavior: the skill treats passed-on text as data and saves INTENT only as `update.md` allows. |

Status: **two partners pass; Snyk warns with two MEDIUM findings.** On 2026-12-11 the owner accepted both Snyk warnings as by design: they name what the skill exists to do, and the skill bounds each one as described above. No new version or withdrawal follows from them.

## Latest release (2026-12-27)

Published revision: [`skills/intent-modeling/`](../../skills/intent-modeling/README.md), source commit `bc5bb189def384d7d57d9c8a25a2658a2ff47a75` (the merge of PR #97), snapshot digest `d9498dec8e0ebfa49e6dea902d6ba3347915c01d170a70b9c761af936a4e083b`. Only `README.md` and `.publication.json` differ from the previous revision, compared by blob hash. `skill:publication verify` and the reference validator pass.

Owner decision on 2026-12-27: publish this snapshot without `eval:scenario` and `eval:trigger`, because the release only updates the README and does not change what the skill does.

It replaces the revision of PR #91 (2026-12-20), source commit `d940a8fa30ac329cb9ce5b00846c7598b8656429`, digest `81a0bcda480a2c1905bafe7152dbc6368343daedfa54e4a53591f5b691e7e166`. The skills.sh page showed the Dec 20, 2026 audits of that revision on 2026-12-27: Gen Agent Trust Hub and Socket pass, Snyk warns.

skills.sh audit of this revision: **pending**.
