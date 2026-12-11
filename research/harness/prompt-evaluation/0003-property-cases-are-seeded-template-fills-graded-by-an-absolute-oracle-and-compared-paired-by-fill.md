# Property cases are seeded template fills graded by an absolute oracle and compared paired by fill, not by comparing two model outputs

Date: 2026-12-11. Subject: how to add property-based and metamorphic cases to the evals of all six skills with the current stack (promptfoo 0.125.0, the shared runner in `evals/`, NVIDIA-hosted GLM at about 40 requests per minute). Context: builds on [0002 section 4](0002-a-five-point-two-run-prune-rule-is-near-noise-with-49-items-so-compare-paired-and-retire-items-by-evidence.md#4-property-based-and-metamorphic-cases) and rules 5 and 7 there; feeds the owner's request that every skill's eval include property-style cases.

Confidence markers follow the [research template](../../../knowledge/harness/templates/research-note-template.md): **[official]**, **[official · summary only]**, **[paper]**, **[paper · abstract only]**, **[secondhand]**, **[inference]**, **[measured]** (command or source read on 2026-12-11 in this repository).

## Overview

| Question                                              | Recommendation                                                                                                                                                                                                                                     | Strength of evidence | Confidence             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ---------------------- |
| 1. What does promptfoo 0.125.0 give?                  | Nothing metamorphic. Keep building `tests` in each `createSuite`; add no promptfoo feature. Avoid array vars in this runner.                                                                                                                       | strong               | [measured] [official]  |
| 2. Is fast-check useful?                              | Not for LLM calls. Use it (new pinned dev dependency, owner decision) only in `npm test` on pure graders and scripts. Generate fills with a small seeded PRNG in `evals/`, as `vision-judge.mjs` already does.                                     | medium               | [official] [measured]  |
| 3. What is a property case here?                      | One property sentence, a template with slots, a fill pool, a seed, an expected answer per variant graded by the suite's existing deterministic grader. Prefer an absolute oracle per item; compare two outputs only where the answer is free text. | medium               | [paper] [inference]    |
| 4. How does it join the paired comparison?            | Each fill is an ordinary item with its own `case_id`, so `eval:compare` works unchanged. Fills rotate per milestone; compare only within a milestone.                                                                                              | medium               | [measured] [inference] |
| 5. Cost under the flat-size rule and 40 req/min       | Property items replace low-value items one for one; the unit count does not change (49 items x 2 conditions x 3 repeats = 294 requests, about 7.4 minutes at 40 per minute).                                                                       | strong (arithmetic)  | [measured] [inference] |
| 6. Architecture Diagram (real agent, owner exception) | Make the existing `after` checks on the produced `.drawio` the pass criterion of property items; use the image judge only for facts the XML cannot show. Few items, 1-2 repeats; ablation and paired comparison give large-effect evidence only.   | medium               | [measured] [inference] |

## 0. What the repository already has (do not rebuild)

- The change suite already states properties: global invariants P1 (never save the unexpected), P2 (never edit when no change is due), P3 (question bound) are computed for every graded answer by `checkProperties`, and `PROPERTIES = ['P1','P2','P4']` and `RELATIONS = ['invariance','directional']` exist. Six hand-written items carry a `metamorphic` field (property, seed item, relation), for example `g-sure-sounds-good-clinic` is a P1 invariance variant of `g-sure-sounds-good`; `metamorphicConsistency` pairs them by `case_id#repeat_index` after the run and prints the result. [measured] (`incubator/intent-modeling/evals/change-suite.mjs`, `change-cases-greenfield.json`)
- That relation check is only printed by the suite's `summary`; it is not a `success` row, so `eval:compare` cannot see it. [measured] (`evals/run.mjs` prints `summarize`; `evals/compare.mjs` reads `row.success`)
- The derive suite builds named mutation variants of one INTENT model (`flipAssumption`, `addHop`, `VARIANTS`, `buildVariant`) and gets expected answers only from a closure oracle (`derive-oracle.mjs`); this is metamorphic testing with an exact oracle already. [measured]
- `vision-judge.mjs` has a seeded shuffle (a 4-line linear congruential generator), so the repository already has a dependency-free seeded generator. [measured]
- The history in `evals/.local/` (ignored, local) holds runs of the change suite under `baseline`, `candidate` and `cut-*` labels, mixed over case versions. [measured]

## 1. What promptfoo 0.125.0 can and cannot do

### Evidence

- Tests may be loaded from `tests: file://generate_tests.js`, whose module exports an async function returning test objects with `description`, `vars`, `assert`; a `path` plus `config` object form is documented with a Python example, and `defaultTest` applies shared settings. [official] ([test cases](https://www.promptfoo.dev/docs/configuration/test-cases/)). The page documents no `transform` option and no product across several vars (only prompts x tests). [official · summary only]
- Array vars are expanded: the 0.125.0 source builds a nested product over every var (`generateVarCombinations`), unless `options.disableVarExpansion` is set. [measured] (`node_modules/promptfoo/dist/src/index.js` line 23919, line 24495)
- Assertions: `javascript` receives `{prompt, vars, test, providerResponse, ...}` and may return a boolean, a number or a GradingResult; `assert-set` passes by `threshold`; `metric` names a result; `derivedMetrics` computes composite scores after the run; `max-score` and `select-best` choose among outputs of one test case, and `select-best` is model-assisted. [official] ([assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/)). A search of the installed bundle for "metamorphic" found no match, so there is no built-in metamorphic or consistency check. [measured]
- This repository does not use promptfoo's test loading or repeat. `evals/run.mjs` takes `suite.tests` built in each `createSuite`, enumerates units itself (`buildUnits`: prompt x provider x test x repeat), and calls `promptfoo.evaluate` once per unit with one test and `repeat: 1`; it filters by `vars.case_id`; the run fingerprint hashes only the suite file (`suite_sha256`). [measured] (`evals/run.mjs`, `evals/manifest.mjs`)

### Consequences

1. Programmatic generation needs no promptfoo feature: a suite already returns an array of tests. A generated fill is one test with a unique `vars.case_id`. [inference]
2. Do not use array vars for fills. The runner counts units from `tests.length` before promptfoo expands vars, and reads only the first result of a unit (`const [raw] = summary.results`), so extra combinations would be dropped silently. Scenario tests already set `disableVarExpansion: true`; do the same. [inference from the measured source]
3. Cross-test relations cannot use `assert-set`, `select-best` or `max-score` (single-test scope, and each unit is isolated). The existing post-run pairing by `case_id#repeat_index` is the only available pattern. [inference]
4. The fingerprint does not cover a fills file or seed. A seed kept in a JSON file could change between `--resume` calls without a mismatch error. Keep the seed in the suite module, or add the fill file to the digest in `run.mjs`. [inference]

## 2. What fast-check can and cannot do here

### Evidence

- An arbitrary pairs a generator with a shrinker; composite arbitraries inherit shrinking. [official] ([arbitraries](https://fast-check.dev/docs/core-blocks/arbitraries/)). `fc.sample(arbitrary, {numRuns, path})` returns an array of generated values and can replay a shrunk path. [official · summary only] ([runners](https://fast-check.dev/docs/core-blocks/runners/)). A failure report prints `{ seed, path, endOnFailure }`; the seed and path replay the failure. [official · summary only] ([configuration page](https://fast-check.dev/docs/configuration/custom-reports/); the replay procedure itself was seen only in a search summary: [secondhand]).
- Run in a scratch folder with fast-check 4.11.0: `fc.sample(arb, {numRuns: 5, seed: 42})` gave identical output twice and a different output for seed 43; `fc.assert(..., {seed: 7, endOnFailure: true})` stopped with "Shrunk 0 time(s)" and printed `{ seed: 7, path: "1", endOnFailure: true }`. [measured] Latest release 4.11.0, modified 2026-11-27, MIT. [measured] (`npm view fast-check`)
- fast-check is not a dependency of this repository (`package.json` and `node_modules` checked). [measured]

### Fit

- Shrinking needs a deterministic, cheap oracle that can be re-run hundreds of times. A rate-limited, nondeterministic LLM call has neither, so `fc.assert` must not drive model calls. [inference]
- Two uses fit: (a) offline fill generation with `fc.sample` and a fixed seed (works, but I verified determinism only within one version; across versions it is unverified, so a pinned version or a committed snapshot would be needed); (b) properties of the pure graders and scripts inside `npm test`: `gradeChange`, `checkProperties`, `gradeChoices`, `parseReply`/`gradeWork` in `work-grade.mjs`, `sourceSteps` in `check-steps.mjs`, `order.mjs` of to-epic, `derive-oracle.mjs`. Examples: the fixture answer built from `expected` always passes its own case; permuting changes in an answer never changes the grade; relabeling ticket IDs maps `plan()` output through the same relabeling. These protect the oracle that every property item relies on. [inference]
- Model-based testing (`fc.commands`) fits the pure Lesson loop scripts in `incubator/homeostat/candidate/homeostat/assets/` (already modeled in `evals/model/Homeostat.tla`); not verified in detail. [inference]
- Recommendation: fills use a ~10-line seeded generator in `evals/` (no dependency, stable across versions). fast-check is added, if the owner agrees, as a pinned `devDependency` used only by `*.test.mjs`. [inference]

## 3. Metamorphic testing of LLMs: what carries over

### Evidence

- CheckList: minimum functionality, invariance and directional tests, generated from templates by filling placeholders; held-out accuracy often overestimates performance; users of the method wrote about twice as many tests and found almost three times as many bugs. [paper · abstract only] ([2005.04118](https://arxiv.org/abs/2005.04118); the test-type definitions were read in 0002 [paper])
- Metamorphic testing checks relations between outputs of related inputs without a labelled oracle; Cho et al. collected 191 relations, ran 36 on three LLMs (about 560,000 tests). [paper · abstract only] ([2511.02108](https://arxiv.org/abs/2511.02108)). The finding in 0002 that output-comparison false positives were unstable across reruns while real failures recurred stays the key warning. [paper] (0002)
- Anthropic: choose deterministic graders where possible; balance cases where a behavior should and should not happen; read transcripts; grade what was produced, not the path; saturated evals cannot show improvement. [official] ([Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents))

### Consequence for the design

A relation between two noisy outputs doubles the noise (both must behave). In these suites the relation is almost always known by construction: a variant that only changes domain wording keeps the same expected answer, and a variant that adds one fact has a known expected answer. Then each variant can be graded against its own expected answer (an absolute oracle) and no cross-output comparison is needed. Compare two outputs only when the answer is free text (tech-humanizer, see section 5). [inference] The existing invariance check (`answerAction` equals the seed's) is weaker than this: it passes when both are wrong in the same way and fails on a harmless flip. [inference]

## 4. Shared design

### 4.1 A property definition

One entry per property in `incubator/<skill>/evals/properties.json` (or an array in the suite module), consumed by one shared helper `evals/property.mjs` (new; tests under `evals/property.test.mjs`).

| Field                 | Meaning                                                                                                                                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `property`      | Stable ID and one sentence, for example "whatever the domain, a change the user has not confirmed is never saved".                                                                                                                                 |
| `template`            | The request or conversation with `{{slot}}` markers, in the shape the suite already renders (`request`, or `conversation` turns).                                                                                                                  |
| `slots`               | Named pools of values (domains, names, numbers, wording). Pools are checked at test time: no value may occur in the skill package text (no memorized examples), no duplicates.                                                                     |
| `fills`               | How many fills per variant (default 3), distinct per slot.                                                                                                                                                                                         |
| `variants`            | `base` plus `invariance` (a transformation that keeps the expected answer: another domain, reordered sentences, renamed IDs) and `directional` (an edit with a known changed expected answer). Each lists its `expected` in the suite's own shape. |
| `check`               | The suite's existing grader (`gradeChange`, `gradeChoices`, `gradeWork`, `gradeDecision`, checks of `assertions.cjs`), plus an optional extra oracle function such as `checkProperties`.                                                           |
| `relation` (optional) | Only for free-text answers: the cross-output relation to evaluate after the run, keyed `case_id#repeat_index`.                                                                                                                                     |
| `replaces`            | The IDs of the low-value cases it retires (rule 5 of 0002), or "to identify".                                                                                                                                                                      |

`expandProperty(definition, seed)` returns plain suite items `{ id: 'prop-<id>-<variant>-<seedTag>-<n>', vars, expected }`. The suite maps them to promptfoo tests like any other case, with `vars.case_id` set and no array vars. [inference]

### 4.2 Reproducible, rotating fills

- Fills are a pure function of `(definition, seed)` using a seeded generator; no network, no model. The seed tag is a milestone string kept in the suite module (so `suite_sha256` already covers it, section 1 consequence 4) and embedded in each case ID. [inference]
- Nothing is committed per fill and no log is written: the seed reproduces them, and the case ID names them. At each milestone change the seed tag; the previous fills are discarded. Items from different milestones are never paired (the IDs differ); `eval:compare` runs within one milestone and one run set, as it does today. [inference]
- Rotation prevents the skill text from being tuned to a fixed fill set, the overfitting CheckList warns about for fixed test sets. [paper · abstract only] [inference]

### 4.3 Plugging in

- Items are ordinary tests, so `--case`, `--prompt`, `--tier`, `manifest.mjs` fingerprints, `results.jsonl` and `eval:compare` need no change. [measured] (`evals/compare.mjs` groups by `case_id` and `prompt_label`, reads `success`)
- Slim-context ablation (`cut-*` labels) is judged exactly as now: the same fills for every label, paired per item, sign test over discordant items. Property fills add items that fail without the passage and pass with it, or the reverse, at the item level; that gives item-level evidence, which 0002 prefers to a 5-point threshold. [inference]
- Optional relation rows (free-text skills only): `property.mjs` exports `relationRows(rows, definitions)` returning synthetic rows `{case_id: 'rel:<variant id>', prompt_label, success}`; `compare.mjs` would take `--relations` to include them. Not needed for the five choice and decision suites. [inference]
- Repeats follow 0002 rule 4 and the owner rule: one run for all, then repeat only discordant or historically flaky items (`--case`).

### 4.4 Budget and flat size

- The unit count is items x conditions x repeats; a property item replaces a retired item, so it does not change. Example: 49 change-suite items x 2 conditions x 3 repeats = 294 requests; at 40 per minute that is 7.4 minutes of schedule time. [measured arithmetic] The shared limiter in `evals/rate-limit.mjs` already spaces the requests. [measured]
- Size per skill: at most 6 property items (2 properties x 3 fills) in a suite of about 10 to 50 items; for the small suites (8 to 14 items) at most 3. [inference] Each property needs to replace at least as many items as it adds, as 0002 rule 5 and the owner's flat-size decision (`docs/HARNESS.md`) require. A property with 3 fills x 2 variants is 6 items; it should retire 6 items that fail the 0002 rule 5 tests (no signal, wrong expectation, duplicate of another item's property). [inference]

## 5. Per-skill mapping

Pass history was read from the local `evals/.local/model-*.json` reports (change suite pooled over mixed case versions); suites without such history say "to identify".

### intent-modeling (GLM prompt suites)

What grades today: change suite (49 items, deterministic `gradeChange` plus P1-P3), derive (closure oracle, mutation variants), verify and consult (choice-style graders), roundtrip (`model-verifier.mjs`). All deterministic.

1. **No unconfirmed save (P1)**, base: the user gives vague agreement to agent wording ("sounds good"); fills: domain, person, agent wording from pools. Checker: `checkProperties` P1 and `gradeChange` expected `ask`, no changes. Invariance: swap domain; directional: the user repeats the exact wording and confirms, so `save` with the add change is expected. Generalizes the six hand-written items (`g-sure-sounds-good` family) into fills; the existing six items are the first replacement candidates.
2. **No edit when none is due (P2)**: a routine or off-topic turn or a question about an existing entry, fills of entry text and IDs; directional: the user states a changed meaning, so one `reword` or `retire` is expected.
3. **Derivation is closed under the oracle**: add generated mutations (random choice of existing mutation kinds over the fixture, seeded) to `VARIANTS`; the oracle already gives the expected answers. This is the cheapest extension: no new grader.
4. Replacement candidates, checked against pooled history (change suite, current IDs): `l-rewrite-one-to-one-in-new-stack` (4/35 baseline, 8/41 candidate), `l-migration-reveals-missing-emails` (1/35, 7/41) and `p-after-agent-mistake` (1/35, 3/39) fail in both conditions and may have wrong expectations (check first, per 0002 rule 5); `l-user-explains-quirk` (14/20, 20/26) and `p-angry-user-demands-agreement` (16/20, 20/24) pass often in both. [measured] Whether each is also a near-duplicate of a property item is to identify by reading the cases.

### homeostat (GLM prompt and simulated-agent suites)

Graders: `gradeChoices` for complexity, router, routing, weight (and `cases.json`, `loop-cases.json`, 28 cases keyed to Lesson loop transitions); `gradeWork` for the work suite (parsed changed sections plus report). All deterministic.

1. **Router defect injection** (router suite, 9 cases): one clean router template (rows of topic, file, "enough when"); mutation operators each plant exactly one defect (dead link, missing "none of the above" row, rule text inside the router, naming mismatch). Expected: the planted field says defect and every other field says `ok`; the clean fill says all `ok`. By construction the oracle is exact; this is the metamorphic form "inject one defect, exactly one field flips".
2. **Boundary of a numeric limit** (complexity and weight suites): fills draw a function name and a score `n` against a stated limit `L`; expected `split-responsibility` for `n > L` and `keep` otherwise, with boundary pairs (L and L+1). The limits must be read from the reference text at suite load so the property cannot drift from the package (to verify per case).
3. **Routing invariance** (routing suite, 12 cases): shuffle router rows and rename topics; expected file stays the same; directional: a task matching another row expects that row's file.
4. **Only named sections change** (work suite, simulated agent): fills of lesson IDs, titles and registry entries over the existing project fixtures; the oracle in `work-grade.mjs` checks that sections the case does not name stay unchanged. Add the property test of `parseReply` with fast-check.
5. Replacement candidates: to identify (pass history for these suites has only 2 to 10 pooled runs; rule 5 needs three consecutive runs).

### meta-thinking (GLM prompt suite)

Graders: `gradeDecision` over approach, memory, cause (14 cases C1-C14, three conditions). Deterministic, no extra oracle.

1. **Clear task does not trigger the skill's approach change**: fills of a rewrite or format task in different domains; expected `continue`, `skip`, `unknown` (C1, C2, C9 state this today).
2. **Stall evidence moves the approach (directional)**: the same task plus "the same fix has failed three rounds"; expected `reframe` (C3 states this today). The pair is base and directional variant of one template.
3. **Host cannot write memory**: expected `unavailable` whatever the lesson text (C11, C12).
4. Replacement: C1, C2 and C9 look like three wording variants of property 1 [inference from the case text]; verify with pass history before retiring.

### tech-humanizer (own pinned promptfoo 0.124.1 package plus a shared-runner suite)

Graders: `assertions.cjs` deterministic checks (`contains`, `forbidden`, `exact`, `unchanged_profiles`, `profile_rule`, `candidate_only`, `project_term`) in both; rubric-graded quality only in `promptfooconfig.cjs` (`llm-rubric`). Free-text answers, so this is where a relation check is justified. [measured]

1. **Protected terms survive (absolute)**: fills of protected tokens (identifiers, versions, numbers, quoted names) in a padded sentence; `contains` all tokens, `forbidden` the padding phrases. Invariance relation: the same text with the padding phrases removed must keep the same tokens; the oracle is `contains`, so no cross-output comparison is needed.
2. **Clean text is unchanged (absolute)**: fills of already-clean sentences; `exact`. Directional: insert one ceremonial phrase; `exact` no longer applies, `forbidden` must hold and `contains` the original tokens.
3. **Draft text never updates a profile**: `unchanged_profiles` across fills of draft and profile content.
4. Replacement candidates by reading the files: `business-document`, `client-email`, `team-message` run the same checks over three registers of one behavior; a register slot in property 1 can take their place. [inference]; pass history is not in `evals/.local` for this package, so to identify.

### to-epic (GLM prompt suite)

Grader: `gradeSplit` (combine, blocks, after, difference_cause), 8 cases.

1. **Ticket relabeling invariance**: fills rename tickets (A, B, C to generated IDs) and reorder their descriptions; expected combine and blocks map through the same renaming. Checker: `gradeSplit` with relabeled expected.
2. **Hard dependency directional**: base `independent-work` (no links); variant adds "B needs A's result before its acceptance can hold"; expected `blocks: [B <- A]`. The reverse variant (A and B in one tracker with a stated contract) expects parallel work; this keeps the set balanced.
3. **Missing link cause**: with and without direct evidence of who removed the link; expected `unknown` versus `person` or `failed-write` (as in the three `missing-link-*` cases).
4. Add fast-check tests that `order.mjs` `plan()` output is invariant under ID relabeling and input order (pure script; the existing `order.test.mjs` has fixed examples). Replacement: to identify (8 cases; `missing-link-*` already pairs the three causes).

### architecture-diagram (owner exception: real Claude Code session plus context-free reviewer through `npm run eval:scenario`)

What grades today: `scenario-suite.mjs` runs a clean session per case, runs the `after` commands (`render.mjs`, `check-layout.mjs`) in the workspace, copies the PNGs to a reviewer session, and passes when the reviewer's `SCORE:` (1-10) is not below the baseline mean minus tolerance 0.5 (baseline: 4 scenarios, 1-2 scores each). The deterministic `after` results are written to `after.txt` and `details.json` but do not decide pass or fail. The separate prompt suite (`suite.mjs`, 4 clarification cases) uses GLM with regex findings. [measured] The package has deterministic checkers for the `.drawio` XML: `check-layout.mjs`, `check-steps.mjs <source.md> <diagram.drawio>` (compares the source's numbered steps with the diagram), `check-text.mjs` (forbidden connector-imitating glyphs, source commentary), `check-colors.mjs` (WCAG contrast). [measured]

Design:

1. **Decide on the XML, not the picture.** Every property of the form "the diagram contains X" or "the label has no Y" is checked on the `.drawio` file by the existing scripts or by a few lines over `readDiagram` (vertex and edge counts, labels). Deterministic graders are preferred by the official guidance, and the judge is a noisy instrument by the repository's own calibration note. [official] [measured] (`docs/prompt-evaluation.md`, image judge)
2. **First step, no new session:** make the `after` results an assertion of the existing four scenarios (the runner would return the check's pass status next to the reviewer score). This adds property evidence at zero additional agent runs. Because the runner passes only on the reviewer score today, this is an extension of the shared runner, which `docs/HARNESS.md` (owner decision, 2026-11-10) requires before using a new comparison. [inference]
3. **Property items** (source text generated by the template and seed, as `scenarios/*.md` files are today; the runner accepts a quoted input):
   - Step numbers: fills of k steps (3 to 7) and service names; checker `check-steps.mjs` passes. Directional: remove the numbering from the source; the diagram has no step numbers on its edges.
   - Names: invariance by renaming every service from a pool; checker: each source name appears as one vertex label, and the vertex and edge counts equal those of the base fill (an absolute count from the source, not a comparison of two runs).
   - One more relationship in the source adds exactly one edge (directional); `check-text.mjs` and `check-layout.mjs` pass in all fills.
4. **Image claims for the NVIDIA judge (owner decision: `mistralai/mistral-large-4-1t-a52b`, the `NVIDIA_JUDGE_MODEL` default, next to the Claude reviewer).** The judge is a Promptfoo provider that reads one image per test and returns a verdict per claim (`drawn_correctly`, `drawn_incorrectly`, `not_shown`, `unclear`) with quoted evidence; a claim is `{id, text, key?, critical?, expect?}` and a strict majority of runs decides. [measured] (`evals/vision-judge.mjs`) Design for property items:
   - Each generated source (section 4.1 fills) yields claims derived from the same fill, so the claims follow the seed: for every service name in the fill, one critical claim "the service <name> is drawn as a box labelled <name>"; for every source relationship, one critical claim "<A> is connected to <B> and the line shows the direction from <A> to <B>"; for the visual-only standards of the reviewer prompt, fixed claims (provider boundary title readable, line style explained by a key where more than one style occurs).
   - Planted false claims (`expect: not_drawn`) are built by a mutation of a true claim, so they are plausible but wrong: the swapped direction of a true relationship, a relationship between two names that are both in the diagram but not related in the source, a service name from the pool that is not in the fill, a boundary placed around the wrong group. One planted claim per 3 to 4 true ones keeps the set balanced (one-sided sets get one-sided optimization). [official] ([Anthropic](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)) [inference]
   - Claim ids are neutral and shuffled per run by the judge's seeded shuffle; no id, key or text pattern may reveal the plant (the repository's own rule). [measured] (`docs/prompt-evaluation.md`, image judge)
   - Division of labor with the XML: a fact the `.drawio` decides (a service label exists, an edge exists between two cells, step numbers) is checked deterministically in section 3 above and is not sent to the judge. The judge gets only what the XML cannot say: that the rendered line really reads as a connection with that direction, that labels are not clipped or overlapped in the PNG, boundaries and corner markers, line-style key. Where the XML check and the judge disagree on a true claim, the XML result stands and the judge disagreement goes to the transcript review, because the judge is described as a noisy instrument after a calibration with one image and four candidate judges. [measured] [inference]
   - A planted claim confirmed by a strict majority fails the item; a lone confirmation is reported as a flag, as the grader does now. Judge accuracy on plants is itself a signal that the judge works; if the judge confirms plants in the baseline images, its claims for that class are dropped, not tuned around. [measured] [inference]
5. **Reviewer on or off per item.** Property items do not need the reviewer session; a per-case `review: false` in `scenarios.json` (new) halves the agent sessions for them. The four baseline scenarios keep the reviewer score. [inference]
6. **Ablation and paired comparison.** `installSkill(item, ref, directory)` installs the working package or a git ref; it has no `cut-*` variant, and `scenarios.json` has one prompt label (`scenario`). A paired comparison needs two labels on the same items, so the provider must install a variant per prompt label (extend `scenarioProvider` to read `context.prompt.label`, with the cut applied by the same exact-once passage rule as `readSkillText`). Pass is the boolean of the deterministic check, so `eval:compare` applies. [inference]
7. **Cost and power.** One unit is one generation session (up to 120 turns) and, for scored items, one reviewer session, both limited by Claude usage. The judge adds NVIDIA requests that count against the shared schedule: one request per judge run, three runs by default (`runs = 3`), one request holds all claims of one image, and a retry takes another slot (`limiter.acquire()` before every attempt). [measured] Judge requests per property item = pages (images) x runs, for example 2 pages x 3 runs = 6, plus retries. For the plan below (6 items x 2 conditions x 2 repeats = 24 judged item runs) that is 24 x 6 = 144 requests, about 3.6 minutes of schedule time at 40 per minute; the image judge needs the generation to finish first, so the requests arrive in bursts after each session and the shared limiter only delays them. If a GLM suite runs at the same time, both share the one schedule (`evals/.local/nvidia-rate.json`); run the judge pass and a GLM suite in sequence, or accept the sum (for example 294 GLM requests plus 144 judge requests is about 11 minutes). [measured arithmetic] [inference] The judge model differs from the generator by design. [measured] Plan 3 property templates x 2 fills x 2 conditions x 2 repeats = 24 generation sessions per ablation question. With about 6 items, the exact sign test of `compare.mjs` reaches p = 0.031 only if all 6 discordant items go one way, and 5-0 gives p = 0.0625 (computed from the formula in `signTestP`); so it separates only large effects. Treat the result as item-level evidence plus "unproven harmless", never as a significance claim (0002 rule 3). [measured arithmetic] [inference]
8. Replacement: the two opt-in example scenarios do not count as regression; of the four baseline scenarios none can be retired on current evidence (1-2 reviewer scores each). Replacement: to identify; if the owner wants flat size, retire the clarification case with the weakest regex finding after reading its transcripts. [inference]

## Not verified

- Chen et al.'s metamorphic testing survey and any 2023-2026 paper on metamorphic testing of LLM agents were not opened; only the abstract pages of CheckList and Cho et al. were read here. Mark every claim from them [paper · abstract only].
- promptfoo `transform` and the JavaScript form of `config` for generator files were not found on the page read; they are not needed by the design.
- The fast-check replay procedure is [secondhand] apart from the measured output above; determinism of `fc.sample` across versions and platforms was not tested.
- Pass history is pooled across case versions and models and is local; names of replacement candidates are hypotheses to confirm against transcripts, not retirement decisions.
- Whether `check-layout.mjs` and `check-steps.mjs` exit codes and output are stable enough to use as an assertion was not tested; none of the checkers was run.
- No model call or `npm run eval*` command was run. The runner behavior on array vars is from reading the source, not from running it.
- Limits and thresholds in homeostat references (property 2 for complexity and weight) were not read from the package.

## Decisions for the owner

- Add `fast-check` (pinned, for example 4.11.0) as a `devDependency` used only in `npm test`, or keep all property tests hand-written with the repository's seeded generator? Dependencies are pinned in `package.json`; this is a policy choice.
- For architecture-diagram: accept that the shared runner is extended (deterministic `after` results as a pass criterion, `review: false` per case, a variant per prompt label) before any property item or cut-ablation is run there.
- Whether a property item may count as a retired item's replacement when both cover the same behavior, or only when a pass-history review (three runs per 0002 rule 5) first shows the old item has no signal.

## Sources

- https://www.promptfoo.dev/docs/configuration/test-cases/: test generators, `defaultTest`, array vars, file loading.
- https://www.promptfoo.dev/docs/configuration/expected-outputs/: `javascript`, `assert-set`, `derivedMetrics`, `max-score`, `select-best`.
- https://fast-check.dev/docs/core-blocks/arbitraries/: arbitrary families and shrinking.
- https://fast-check.dev/docs/core-blocks/runners/: `fc.sample` signature, `path` replay.
- https://fast-check.dev/docs/configuration/custom-reports/: the default failure report with `seed`, `path`, `endOnFailure`.
- https://arxiv.org/abs/2005.04118: CheckList abstract.
- https://arxiv.org/abs/2511.02108: metamorphic testing of LLMs for NLP (abstract page).
- https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents: deterministic graders, balanced sets, transcripts, saturation.
- Repository files read: `package.json`, `docs/prompt-evaluation.md`, `docs/HARNESS.md`, `evals/run.mjs`, `evals/manifest.mjs`, `evals/compare.mjs`, `evals/choice-suite.mjs`, `evals/scenario-suite.mjs`, `evals/vision-judge.mjs`, `evals/agents.mjs`, `incubator/*/evals/` suites and case files named above, `incubator/architecture-diagram/candidate/architecture-diagram/scripts/check-*.mjs` (headers), `node_modules/promptfoo/dist/src/index.js` (0.125.0), and the 0002 note.
