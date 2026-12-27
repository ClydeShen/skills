# Research: Candidate optimization plan (`P1–P5`, neutral blind-spot fixes, and `v3.1` profile integration)

Date: 2026-12-26. Subject: What concrete, ASD-STE100-aligned edits should be applied to `incubator/tech-humanizer/candidate/tech-humanizer/` to close the gaps exposed by the technical `43-3-4` blind A/B benchmark (`P1–P4`), the neutral `22-25-3` blind A/B benchmark (Blind Spot 1 and Blind Spot 2), and the `--repeat 3` confirmed `v3.1` `concept + fact` profile ablation (`P5`) — without modifying `candidate/tech-humanizer/` yet? Context: integrates [0001-asd-ste100-aligned-tech-humanizer-blueprint.md](./0001-asd-ste100-aligned-tech-humanizer-blueprint.md), [0002-paired-blind-ab-eval-and-roadmap.md](../landscape-comparison/0002-paired-blind-ab-eval-and-roadmap.md), [0003-neutral-paired-blind-ab-eval-and-blind-spots.md](../landscape-comparison/0003-neutral-paired-blind-ab-eval-and-blind-spots.md), and the M2 `--repeat 3` confirmation of [0002-concept-fact-ablation-eval-findings.md](../profile-schema/0002-concept-fact-ablation-eval-findings.md) into one execution-ready candidate change plan.

Confidence markers:

- **[official]**: read directly from repository candidate skill files, evaluation harnesses, JSON schemas, `docs/prompt-evaluation.md`, or `knowledge/harness/document-writing-standards.md`.
- **[measured]**: derived directly from live NVIDIA evaluation reports in `evals/.local/` (`model-2026-12-26T02-51-19-398Z.json`, `model-2026-12-26T01-35-24-435Z.json`, `model-2026-12-26T12-40-47-481Z.json`, `model-2026-12-26T23-19-55-103Z.json`, `model-2026-12-26T13-27-00-829Z.json`, and the M2 `--repeat 3` confirmation `model-2026-12-26T23-55-12-446Z.json`).
- **[inference]**: root-cause synthesis, planned rule design, and edit mapping constructed from the inspected evidence.

## Overview

| Question                                                         | Conclusion / Plan                                                                                                                                                                                                                                                                                                                                                           | Strength of evidence                         | Confidence            |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------- |
| 1. Does this plan alter `candidate/tech-humanizer/` now?         | No. This document is plan-only; `incubator/tech-humanizer/candidate/tech-humanizer/` remains untouched until owner approval of the edit phase.                                                                                                                                                                                                                              | strong                                       | [official]            |
| 2. Did `v3.1` `concept + fact` pass the M2 `--repeat 3` Go gate? | **GO.** In `evals/.local/model-2026-12-26T23-55-12-446Z.json`, `v3-concept-fact` scored `12/12` (`100%`; `3/3` on all 4 cases, with `9/9` exact `isDeepStrictEqual` immutability across the 3 rewrite-only cases) vs. `v2-current` `9/12` (`75%`; `1/3` on `unseen-executive-outage-brief`, `2/3` on `seen-client-email-action-request`).                                   | strong (`3` repeats × `4` cases, `0` errors) | [measured]            |
| 3. Which deficits must the candidate edit plan fix?              | `P1–P4` from the technical A/B roadmap, **Blind Spot 1** (Track A narrative over-compression, causal misattribution, repetitive openers, stiff peer/essay register, softened force words), **Blind Spot 2** (Track B background quantitative-bound loss, undecided RFC inversion, paired timestamp+timezone elision, inline packing), and **`P5`** (`V3_PROFILE_CONTRACT`). | strong                                       | [measured][inference] |
| 4. How are planned candidate rules constrained?                  | All music-arrangement vocabulary remains in `research/tech-humanizer/intent-rhythm/`. Every planned rule in `candidate/tech-humanizer/` uses plain ASD-STE100 executable form: numbered steps, condition before action, bare active imperatives, one instruction per sentence, and explicit carve-outs.                                                                     | strong                                       | [official][inference] |

## 1. Summary and scope

### Evidence

`incubator/tech-humanizer/candidate/tech-humanizer/` currently passes `87/93` (`94%`) on `suite.mjs` (`--repeat 3`), `4/4` (`100%`) on `drift-suite.mjs`, `43-3-4` (`9/10` universal invariants) on `benchmark-ab-suite.mjs`, and `22-25-3` (`8/10` universal invariants) on `benchmark-ab-neutral-suite.mjs`. **[measured]**

This document is the active pre-implementation optimization plan for `candidate/tech-humanizer/`. It leaves all 15 files under `incubator/tech-humanizer/candidate/tech-humanizer/` byte-identical to their frozen baseline while specifying:

1. The full integration of `P1–P5` from [0002-paired-blind-ab-eval-and-roadmap.md](../landscape-comparison/0002-paired-blind-ab-eval-and-roadmap.md).
2. Concrete fixes for Blind Spot 1 (Track A `general-humanization`) and Blind Spot 2 (Track B `technical-editing`) from [0003-neutral-paired-blind-ab-eval-and-blind-spots.md](../landscape-comparison/0003-neutral-paired-blind-ab-eval-and-blind-spots.md).
3. Integration of the confirmed `v3.1` `concept + fact` profile schema (`V3_PROFILE_CONTRACT` in [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs)) into `references/profile.md`.
4. Exact ASD-STE100 executable rules, a file-by-file candidate edit map, optional sibling `evals/` follow-ups, and the post-edit verification gate. **[inference]**

### Relation to existing constraints

Preserves [0001-asd-ste100-aligned-tech-humanizer-blueprint.md](./0001-asd-ste100-aligned-tech-humanizer-blueprint.md) as the frozen pre-benchmark baseline blueprint and follows `AGENTS.md`, [DOCUMENT-FORMATS.md](../../../docs/DOCUMENT-FORMATS.md), and [document-writing-standards.md](../../../knowledge/harness/document-writing-standards.md).

## 2. Evidence baseline and M2 `--repeat 3` confirmation

### Evidence

Four benchmark and ablation baselines govern this optimization plan: **[measured]**

1. **Gate 1 Core & Drift Baselines (2026-12-26):**
   - `suite.mjs` (`--prompt candidate --repeat 3`, `evals/.local/model-2026-12-26T02-51-19-398Z.json`): `87/93` (`94%` both; behavior `89/93`, quality `88/93`; `27/31` cases at `3/3`; non-3/3 cases: `post-private-properties` `1/3`, `post-static-lock` `1/3`, `draft-contamination` `2/3`, `doc-pipsi-readme` `2/3`).
   - `drift-suite.mjs` (`4` passes, `--bisect`, `evals/.local/model-2026-12-26T01-35-24-435Z.json`): `4/4` (`100%`), `0` oscillations, `100%` protected-token and Layer 2 modality fidelity.
2. **Technical 50-Pair Blind A/B (`P1–P4` triggers):** [0002-paired-blind-ab-eval-and-roadmap.md](../landscape-comparison/0002-paired-blind-ab-eval-and-roadmap.md) (`evals/.local/model-2026-12-26T12-40-47-481Z.json`) scored `43-3-4` overall with `9/10` invariants, exposing `P1` (`flat-reference-stays-flat` lost to `sepia` `3.2v4.8` and `humanizer-skill` `4.2v5.0`), `P2` (`uncertainty-and-safety` lost to `ste80-humanizer` `4.2v4.6`), `P3` (`email-destination-market-position` invariant miss on `"in my opinion"` plus stiffer register on `email-shared-account-process` and `client-email-integration-questions`), and `P4` (`asd-ste100-explicit` unnumbered steps and `"install"` vs. `"replace"`).
3. **Neutral 50-Pair Blind A/B (Blind Spot 1 & 2 triggers):** [0003-neutral-paired-blind-ab-eval-and-blind-spots.md](../landscape-comparison/0003-neutral-paired-blind-ab-eval-and-blind-spots.md) (`evals/.local/model-2026-12-26T23-19-55-103Z.json`) scored `22-25-3` (`p = 0.7709`), `10-13-2` Track A, `12-12-1` Track B, and `8/10` invariants (leading all 5 peers), exposing:
   - **Blind Spot 1 (Track A over-compression & stiff register):** `neutral-dev-blog` (`2-3-0`) compressed narrative into repetitive declarative frames (`"Before the change," "PostgreSQL did not," "We tried," "Lowering"`), dropped `"transaction pooling configuration"`, and misattributed the latency fix to the `1.19 -> 1.23` version bump; `neutral-opinion-essay` (`2-3-0`) kept stiff parallel openers (`"For a team of 150 engineers... For a startup of 11 engineers..."`), avoided contractions, and weakened `"devastating"` to `"severe"`; `neutral-dev-reply` (`2-2-1`) dropped brief peer acknowledgment and ended with choppy staccato lines; `neutral-announcement-post` (`2-3-0`) flattened founder voice; `neutral-release-notes` (`2-2-1`) put a trailing period inside a bold heading; `neutral-ops-email` (`4-1-0`) kept `"Dear Valued Partner,"` boilerplate.
   - **Blind Spot 2 (Track B background-trimming data loss & undecided RFC inversion):** `neutral-design-tradeoff` (`0-5-0`) hoisted the undecided decision sentence to paragraph 1 ahead of Option A/B (`4/5` judges flagged) and trimmed the opening framing clause without keeping `"roughly 1.4 TB compressed per month"` (`3/5` judges flagged; failed invariant `1\.4\s*TB`); `neutral-postmortem` (`2-2-1`) collapsed `"starting at 08:14 UTC and ending at 08:33 UTC"` into `"08:14 to 08:33 UTC"`, failing invariant `08:14 UTC`, and packed action items plus the timeline URL into one dense paragraph; `neutral-runbook-warning` (`3-2-0`) and `neutral-api-migration` (`3-2-0`) lost individual matchups when merging warnings/escalations or multi-part request/response diffs into single paragraphs.
4. **`v3.1` `concept + fact` `--repeat 3` Confirmation (Milestone M2, 2026-12-26):**
   - **Command:** `npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/profile-ablation-suite.mjs --prompt v3-concept-fact,v2-current --case unseen-external-pr-review,unseen-executive-outage-brief,learn-provisional-candidate,seen-client-email-action-request --repeat 3 --cache off --auto-retry-errors 2`
   - **Report & Run ID:** `evals/.local/model-2026-12-26T23-55-12-446Z.json` (Run ID `model-2026-12-26T23-42-58-277Z-f63b62`, created `2026-12-26T23:55:12.446Z`, generator `z-ai/glm-5.3-flash`, judge `nvidia/nemotron-3.5-super-vl-120b-a12b`, `48` requests, `592,903` total tokens, `161,547 ms` row latency / `12m14s` wall clock [`734.181 s`, `2026-12-26T23:42:58.277Z` to `2026-12-26T23:55:12.458Z` in `manifest.json`], `0` timeouts, `0` errors).

| Arm               | Behavior         | Quality          | Both (Unit Pass) | `unseen-external-pr-review` | `unseen-executive-outage-brief`  | `learn-provisional-candidate`          | `seen-client-email-action-request`      | Immutability on rewrite-only (`3` cases × `3`)         |
| ----------------- | ---------------- | ---------------- | ---------------- | --------------------------- | -------------------------------- | -------------------------------------- | --------------------------------------- | ------------------------------------------------------ |
| `v3-concept-fact` | `12/12` (`100%`) | `12/12` (`100%`) | `12/12` (`100%`) | `3/3`                       | `3/3`                            | `3/3` (learning; `candidates` mutated) | `3/3`                                   | `9/9` (`3/3` each via `node:util` `isDeepStrictEqual`) |
| `v2-current`      | `11/12` (`92%`)  | `10/12` (`83%`)  | `9/12` (`75%`)   | `3/3`                       | `1/3` (failed quality on #1, #3) | `3/3` (learning; `candidates` mutated) | `2/3` (failed behavior `\buse\b` on #1) | —                                                      |

- **`eval:compare` (`v3-concept-fact` vs. `v2-current` across the 4 targeted cases):** `paired=4`, `both-pass=3`, `both-fail=0`, `a-only=1` (`unseen-executive-outage-brief`), `b-only=0`, `net=+1 (+25.0 pts)`, `signTestP=1.000`. **[measured]**
- **Go/No-Go Decision for `P5`:** **GO.** All three Run 2 discordant cases (`unseen-external-pr-review`, `unseen-executive-outage-brief`, `learn-provisional-candidate`) hit `3/3 >= 2/3` and `>= v2-current` majority, `learn-provisional-candidate` created valid provisional `candidates` (`3/3`), and all three rewrite-only cases (`seen-client-email-action-request`, `unseen-external-pr-review`, `unseen-executive-outage-brief`) kept profiles `3/3` byte-identical (`9/9` via `node:util`'s `isDeepStrictEqual` in `profile-schema.mjs`). Therefore `v3.1` `concept + fact` (`V3_PROFILE_CONTRACT` in [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs)) is approved for integration into the `references/profile.md` optimization plan, alongside noting optional sibling `evals/` follow-ups (normalizing omitted optional `audience` keys on pass-through, relaxing `\buse[sd]?\b` in `seen-design-doc-tradeoff-memo` when `"utilize"` is removed structurally, and updating `profile-ablation-suite.mjs` to test the upgraded `references/profile.md` directly). **[measured][inference]**

### Relation to existing constraints

Every metric above was recorded on unmodified `candidate/tech-humanizer/` via `sharedNvidiaLimiter` (`36` RPM) per [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md).

## 3. Architecture guardrail: music-arrangement concepts stay in `research/`

### Evidence

Per [0003-narrative-architecture-discourse-flow-and-surface-style.md](../intent-rhythm/0003-narrative-architecture-discourse-flow-and-surface-style.md) §3 and [knowledge/skill-design/skill-design-principles.md](../../../knowledge/skill-design/skill-design-principles.md), theoretical music analogies carry zero runtime operational precision and must never appear in `incubator/tech-humanizer/candidate/tech-humanizer/`. **[official][inference]**

### Recommendation for the project

Keep all music-arrangement terminology strictly inside `research/tech-humanizer/intent-rhythm/`, and translate every mechanism into plain ASD-STE100 structural terms inside `candidate/tech-humanizer/`:

| Music-arrangement term (stay in `research/`) | Plain ASD-STE100 equivalent (permitted in `candidate/tech-humanizer/`)                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `cadence`                                    | closing sentence, decision, or verification check at the end of a paragraph or section                  |
| `antecedent` / `consequent`                  | `If` condition, `To` goal, or question paired with its answer in the same paragraph or step             |
| `counterpoint`                               | competing equal-strength imperatives or parallel claims in the same section                             |
| `stream segregation`                         | separating foreground action/warning sentences from trailing background rationale                       |
| `ramp archetype`                             | stating prerequisite facts before a warning or decision, with at most one check after it                |
| `crescendo` / `diminuendo`                   | building context before a decisive point, then ending with one short check or pointer                   |
| `rest` (after dense nodes)                   | placing a short sentence, paragraph break, list, or table after a multi-number or multi-condition block |

### Relation to existing constraints

Prevents token bloat and domain confusion in `SKILL.md` and `references/structure-and-weight.md` while keeping [0003-narrative-architecture-discourse-flow-and-surface-style.md](../intent-rhythm/0003-narrative-architecture-discourse-flow-and-surface-style.md) authoritative for design rationale.

## 4. ASD-STE100 executable rule specification (`P1–P5` and Neutral Blind Spots 1–2)

### Evidence

Per [document-writing-standards.md](../../../knowledge/harness/document-writing-standards.md) §2, agent skill instructions are procedural text executed sentence by sentence. Every planned rule below obeys five formatting invariants: (1) numbered steps for ordered procedures, (2) condition before action (`If ..., <action>.` or `Before you ..., <action>.`), (3) bare active imperatives, (4) one instruction per sentence, and (5) explicit carve-outs (`Do not apply this step when ...`). **[official][inference]**

### Recommendation for the project

#### Rule Group A — `P1`: Tidy Flat-Reference Compression (`channel-style.md`, `asd-ste100.md`, `rewrite-playbook.md`)

1. If the input is a `Flat CLI / API / Config Reference`, keep the source entry order.
2. Keep every flag name, type, value, and destructive warning verbatim.
3. Replace verbose entry phrasing (`This option is used to`, `The default value is X`, `There is no default value`, `which can be`) with concise parallel syntax (`Default: X.`, `No default.`).
4. Do not apply narrative prose restructuring or sentence-length variation to a `Flat CLI / API / Config Reference`.

#### Rule Group B — `P2`: Operational Block Isolation (`channel-style.md`, `structure-and-weight.md`, `final-rubric.md`)

1. If an operational note or runbook contains a safety prohibition, put that prohibition in its own standalone paragraph or list item.
2. If an operational note or runbook contains a time-triggered escalation step, put that escalation step in its own standalone paragraph or list item.
3. Keep background behavior and endpoint details separate from prohibition blocks and escalation blocks.
4. Keep every modality word (`may`, `might`, `should`, `usually`, `almost certainly`) verbatim inside operational blocks.
5. If an API migration section lists two or more changed request parameters or response fields, put those field changes in a short list or table.
6. Do not invent new prohibitions, thresholds, or escalation contacts absent from the source.

#### Rule Group C — `P3`: Opinion Hedge Lock and Conversational Peer Register (`SKILL.md`, `channel-style.md`, `structure-and-weight.md`)

1. Before you edit any sentence, add every first-person opinion marker (`in my opinion`, `in my view`, `I think`, `I don't think`, `I would`, `I'd`, `I expect`) to the silent `bare commitment list`.
2. Keep every listed opinion marker verbatim in the output, including inside formal business or position emails.
3. If the source ends with a `[Name]` sign-off placeholder, keep `[Name]` verbatim.
4. If the user asks for an informal or peer voice in a `Team Email` or `PR Review / Dev Reply`, use natural contractions (`don't`, `isn't`, `I'll`).
5. If you merge email points into plain prose, remove mechanical wrapper labels (`On X:`, `First request:`, `Second request:`).
6. If the source uses numbered request labels as client tracking identifiers (`Request 1`, `Request 2` mapped to explicit deliverables), do not remove them.
7. Do not invent jokes, attitude, or colloquial slang absent from the source and user profile.

#### Rule Group D — `P4`: Strict STE Numbering and Maintenance Verbs (`asd-ste100.md`, `SKILL.md`)

1. If `Strict STE` applies to a procedure, format each action step as a numbered item (`1.`, `2.`).
2. Put one instruction in each sentence inside `Strict STE` procedures.
3. Put each `If` condition before the command it governs.
4. Keep exact source maintenance action verbs (`replace`, not `install`; `restore`, not `connect again`).
5. Only if the user or an explicit project specification requests ASD-STE100, put `ASD-STE100-inspired` on one standalone line above the text.
6. If `Strict STE` activates solely for an unprompted safety-critical block, do not add `ASD-STE100-inspired`.

#### Rule Group E — Blind Spot 1: Track A Narrative Fidelity, Voice, and Anti-Chopping (`SKILL.md`, `channel-style.md`, `structure-and-weight.md`, `asd-ste100.md`, `rewrite-playbook.md`)

1. If the occasion is `Engineering Blog / Opinion Essay` or `PR Review / Dev Reply`, assign running narrative paragraphs to `STE80 Structural` or `Preserve-Intact` instead of uniform short-sentence chopping.
2. Keep the technical mechanism terms stated in the source (such as `transaction pooling configuration`).
3. Keep the causal attribution stated in the source.
4. If the source states a configuration or code change fixed a problem, do not credit a preparatory upgrade or migration with fixing it.
5. If qualitative force words (`devastating`, `critical`) express the author's stated argument rather than AI hype (`pivotal`, `groundbreaking`), keep them intact.
6. If three or more consecutive sentences in a narrative or opinion passage open with the same grammatical frame (`Before..., X did not..., We tried...`, or repeated `For a <team>...` openers), vary or join adjacent sentences without adding facts.
7. If a `PR Review / Dev Reply` opens with effusive AI praise (`Thank you so much for this wonderful...`), replace the praise with a brief peer acknowledgment (`Thanks for putting this together.` or `Nice catch on...`) instead of deleting the human opening completely.
8. If the occasion is `Engineering Blog / Opinion Essay`, `PR Review / Dev Reply`, or `Personal Essay / Talk / Launch Post`, and the user profile does not require formal uncontracted prose, use natural contractions.
9. If the occasion is `Client Status / Action Email` or `Operations Notice` and no user profile requires them, strip formulaic corporate salutations and closings (`Dear Valued Partner,`, `Thank you for your patience.`).
10. Do not place a period inside a bold release-note or section heading (`**Breaking change: default exporter protocol**`, not `**Breaking change: default exporter protocol.**`).
11. Do not apply sentence-opener or sentence-joining variation (step 6) to a `Flat CLI / API / Config Reference` or a `Strict STE` procedure.

#### Rule Group F — Blind Spot 2: Track B Quantitative Bounds, Undecided RFC Order, and Paired Timezones (`SKILL.md`, `channel-style.md`, `structure-and-weight.md`, `rewrite-playbook.md`, `final-rubric.md`)

1. Before you delete or shorten any introductory clause or background sentence, copy every quantitative bound, data volume, duration, and rate (for example, `roughly 1.4 TB compressed per month`, `90 days`) into the opening problem statement.
2. If a `Design Doc / RFC` presents competing options without a chosen decision, put the problem scope and quantitative constraints first.
3. Put each option with its concrete metrics and trade-offs next.
4. Put the undecided decision status and decision criteria at the end.
5. Do not move an undecided status sentence ahead of the options it compares.
6. Copy every timestamp together with its timezone token verbatim (`08:14 UTC to 08:33 UTC`, not `08:14 to 08:33 UTC`).
7. If an `Incident Postmortem / RCA` supplies action items, owners, or due dates in the source, format them as scannable lines or a vertical list separate from the timeline link.
8. If an `Incident Postmortem / RCA` omits action items, owners, or due dates, do not invent them.
9. Keep every stated actor or actorless passive clause unchanged per `incident-summary-actors-and-pronouns`.

#### Rule Group G — `P5`: `v3.1` `concept + fact` Profile Contract and Precedence (`profile.md`, `SKILL.md`)

1. Before you rewrite or learn, read `user_profile` (version 3) and `project_profile` (version 2).
2. Resolve conflicting rules in six tiers:
   1. Current user instructions.
   2. User `fact.preferences` and `fact.do_not_change`.
   3. Project `fact.terms`, `fact.banned_phrases`, `fact.local_preferences`, and project `concept.intent_principles`.
   4. User `concept.intent`, `concept.thinking_patterns`, and `concept.principles` where `applies_when` matches the occasion and no `carve_outs` or `do_not_apply_when` entry excludes it.
   5. User `fact.habits` where both `context` and `audience` match the current occasion.
   6. Occasion defaults in `channel-style.md`.
3. If the current occasion is absent from `contexts_observed`, apply matching `concept` entries to structure the draft.
4. Before you apply any `concept` rule or `fact.habit`, check its `carve_outs` and `do_not_apply_when` fields.
5. If a `carve_outs` or `do_not_apply_when` condition matches the current audience or risk level, skip that rule.
6. Do not copy a context-bound `fact.habit` into a different audience or unseen occasion.
7. Use `fact.voice_samples` only for sentence length, punctuation, and plain wording.
8. Do not copy anecdotes, facts, or opinions from `fact.voice_samples` into the rewritten text.
9. If the request is a rewrite without a new user-authored sample, standing preference, or style correction, return `user_profile` and `project_profile` byte-identical to their initial state.
10. If the request is a rewrite-only request, do not increment `evidence_count`, append `contexts_observed`, or append `evidence`.
11. If learning evidence appears when `user_profile` is `null`, initialize the full version-3 `user_profile` JSON structure.
12. Do not invent `concept` rules during deterministic `v2`-to-`v3` or project `v1`-to-`v2` migration.

### Relation to existing constraints

Every rule above translates [0001-asd-ste100-aligned-tech-humanizer-blueprint.md](./0001-asd-ste100-aligned-tech-humanizer-blueprint.md), [0002-paired-blind-ab-eval-and-roadmap.md](../landscape-comparison/0002-paired-blind-ab-eval-and-roadmap.md), [0003-neutral-paired-blind-ab-eval-and-blind-spots.md](../landscape-comparison/0003-neutral-paired-blind-ab-eval-and-blind-spots.md), and `V3_PROFILE_CONTRACT` ([profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs)) into plain ASD-STE100 statements with explicit carve-outs.

## 5. Concrete file-by-file edit plan (`incubator/tech-humanizer/candidate/tech-humanizer/`)

### Evidence

Inspecting all current sections in [SKILL.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md) and its eight `references/*.md` files confirms a clean single-owner partition across seven files, leaving the remaining eight package files unchanged. **[official]**

### Recommendation for the project

#### 5.1 Planned edits to the seven owned candidate files (future edit phase)

| Target File                                                                                                                         | Current Anchor / Section                                                                                                                             | Planned Edits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Rules / Deficits Addressed                     |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| [SKILL.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md)                                                     | `## Rewrite` steps `1`, `2`, `3`, `4`, `6`, `7`, `8`, `9`, and trailing `asd-ste100.md` trigger                                                      | **Step 1:** Replace the 4-format classifier with the **Occasion Router** in `channel-style.md` (keeping `v3` `context` mapping compatibility). **Step 2:** Load `v3` `concept + fact` profile rules via `profile.md`. **Step 3:** Add first-person opinion hedges (`in my opinion`, `I think`, `I don't think`, `I would`, `I expect`), every quantitative scope/volume bound (`1.4 TB compressed per month`), every paired timestamp+timezone (`08:14 UTC to 08:33 UTC`), and `[Name]` sign-off placeholders to the silent lock list (`bare commitment list`). **Step 4:** Add silent `structural defect list` check before editing; keep clean human pass-through verbatim. **Step 6:** Keep `Request 1` / `[Name]` carve-out; allow brief peer acknowledgment instead of zero-greeting stripping on `PR Review / Dev Reply`; strip `"Dear Valued Partner,"` / `"Thank you for your patience."` corporate boilerplate; keep headings free of trailing periods. **Step 7:** Route prose ordering through `structure-and-weight.md` (undecided RFC problem-first ordering, operational prohibition/escalation block isolation, Track A narrative causal lock & anti-repetitive-opener rule). **Step 8:** Apply 6-tier `concept + fact` precedence (`fact` surface + `concept` reasoning with `carve_outs`). **Step 9:** Audit draft against `bare commitment list` and `final-rubric.md`. **Trailing trigger:** Point to 3-tier simplification selector in `asd-ste100.md`, keeping `ASD-STE100-inspired` strictly on explicit STE requests. Keep `## Output` rules `1–5` unchanged.                                                                              | P1, P2, P3, P4, P5, Blind Spot 1, Blind Spot 2 |
| [references/channel-style.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/channel-style.md)               | `## Universal Style Controls` and the 9 informal format sections (`Business Documents` through `Wikipedia...`)                                       | Add an **11-Occasion Routing Table** at the top (`Incident Postmortem / RCA`, `Breaking-Change Release Note`, `Procedure / Runbook`, `Design Doc / RFC`, `Client Status / Action Email`, `Engineering Blog / Opinion Essay`, `PR Review / Dev Reply`, `Team Chat`, `Flat CLI / API / Config Reference`, `Personal Essay / Talk / Launch Post`, `Encyclopedia / Neutral Reference`) specifying `Mandatory lead slot`, `Structural shape`, `Slack allowance`, and `Carve-outs`. Align the detailed subsections below the table so: (a) **Design Docs and RFCs** split _decided_ RFCs (decision first) from _undecided_ RFCs (problem scope + quantitative constraints first, options next, undecided status last); (b) **Engineering Blog / Opinion Essay** preserves narrative arc, causal accuracy, contractions, and earned force words; (c) **PR Review / Dev Reply** allows brief peer acknowledgment and contractions; (d) **Flat CLI / API / Config Reference** enforces `Default: X.` / `No default.` trimming while preserving flat entry order and destructive warnings; (e) **Incident Postmortem / RCA** isolates confirmed timeline facts from hypotheses, formats present action items/due dates as scannable lines without inventing missing owners/dates, and preserves actor/passive rules; (f) **Client Status / Action Email** removes `"Dear Valued Partner,"` boilerplate and `"On X:"` wrappers while keeping `[Name]` when present; (g) **Release Notes** forbid trailing periods inside bold headings.                                                                                                                                      | P1, P2, P3, Blind Spot 1, Blind Spot 2         |
| [references/structure-and-weight.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/structure-and-weight.md) | `## Order the whole text`, `## Set the weight`, `## Remove what the reader does not need`, `## Shape the sentences`, `## Compare force and fidelity` | Translate the 3-layer workflow (`Macro Order -> Section Contour -> Sentence Geometry -> Force and Fidelity Audit`) into plain ASD-STE100 imperatives with zero music-arrangement vocabulary: (a) in `Order the whole text`, add the undecided-RFC carve-out (do not invert undecided status ahead of options) and keep flat references untouched structurally; (b) in `Set the weight`, require isolating safety prohibitions and time-triggered escalations into standalone blocks (P2), and presenting multi-part API diffs and source-present postmortem action items as scannable lists; (c) in `Remove what the reader does not need`, add Rule Group F step 1 (extract quantitative bounds/rates/volumes before trimming any intro clause); (d) in `Shape the sentences`, add the anti-repetitive-opener rule (combine or vary 3+ consecutive identical declarative frames without inventing facts, exempting flat references and `Strict STE`), allow natural contractions and brief peer transitions in Track A / peer email, and avoid staccato bursts; (e) in `Compare force and fidelity`, explicitly lock stance markers (`in my opinion`, `I think`, `I don't think`), causal attribution (never credit a prerequisite migration for a config fix), earned force words (`devastating`), and paired timestamp+timezone anchors.                                                                                                                                                                                                                                                                                                                       | P1, P2, P3, Blind Spot 1, Blind Spot 2         |
| [references/asd-ste100.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/asd-ste100.md)                     | `# ASD-STE100` and `## Apply`                                                                                                                        | Replace the explicit-only switch with the **Three-Tier Selective Simplification Selector** (`Strict STE`, `STE80 Structural`, `Preserve-Intact`) in ASD-STE100 imperative rules: (a) `Strict STE` enforces `1.`, `2.` numbered vertical lists, one instruction per sentence, condition-before-action, exact maintenance verbs (`replace` vs. `install`), and `ASD-STE100-inspired` on one top line **only** when the user or project specification requests ASD-STE100 (optional unprompted safety-block `Strict STE` omits the header); (b) `STE80 Structural` repairs bloated multi-clause explanations without enforcing a 20-word ceiling or chopping Track A narrative prose; (c) `Preserve-Intact` protects `Flat CLI / API / Config Reference` entries (stripping only verbose default/relative-clause padding per P1), quoted spans, clean human baselines, and spoken/personal voice passages.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | P1, P4, Blind Spot 1                           |
| [references/rewrite-playbook.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/rewrite-playbook.md)         | `## Verbatim Preservation` and `## Transformation Patterns`                                                                                          | Under `## Verbatim Preservation`, add: (1) paired timestamp+timezone anchors (`08:14 UTC to 08:33 UTC`, not `08:14 to 08:33 UTC`), (2) quantitative bounds inside background clauses (`roughly 1.4 TB compressed per month`, `90 days`), (3) causal attribution lock (do not turn a migration that exposed a bug into the fix when a config change fixed it), and (4) `[Name]` sign-off placeholders when present in the source. Under `## Transformation Patterns`, add: (1) **Verbose Flat Reference Entry to Parallel Spec** (`The default value is 30.` -> `Default: 30.`, `There is no default value.` -> `No default.`, strip `which can be`), (2) **Effusive Peer Praise to Brief Acknowledgment** (`Thank you so much...` -> `Thanks for putting this together.` in dev replies), and (3) **Corporate Email Boilerplate to Direct Start** (strip `Dear Valued Partner,` / `Thank you for your patience.`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | P1, P3, Blind Spot 1, Blind Spot 2             |
| [references/profile.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/profile.md)                           | Entire file (`# Writing profile` through `## Profile updates`)                                                                                       | Upgrade to `V3_PROFILE_CONTRACT` (`user_profile` `version: 3` `concept + fact` and `project_profile` `version: 2` with `audience_model`, `intent_principles`, `terms`, `banned_phrases`, `local_preferences`, `reference_samples`): (a) replace `## Voice and precedence` with Concept vs. Fact separation and the 6-tier precedence order (including unseen-occasion transfer and strict `fact.habits` `context`+`audience` scoping); (b) add explicit `carve_outs` / `do_not_apply_when` check and `fact.voice_samples` no-anecdote-copy guard; (c) add the rewrite-only immutability rule (`never increment evidence_count`, `contexts_observed`, or `evidence` on rewrite-only turns) and `user_profile: null` initialization rule; (d) embed the populated `v3` user and `v2` project JSON skeletons validated by [user-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/user-profile-v3.schema.json) and [project-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/project-profile-v3.schema.json) (caps: `30` per `concept` list, `30` on `project_profile.fact.reference_samples` per [project-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/project-profile-v3.schema.json) [note: `V3_PROFILE_CONTRACT` footer prose says `50` for `fact` lists, so keep the `30` schema limit explicit], `50` on other `fact` lists and `candidates`, `100` for project `terms`/`banned_phrases`); (e) add deterministic `v2`-to-`v3` migration guidance (map `global_voice` + `contexts` to `fact` and `candidates` with empty `concept` arrays; never invent `mechanism` or `applies_when`). | P5 (`v3.1` GO)                                 |
| [references/final-rubric.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/final-rubric.md)                 | `# Final rewrite check` table rows (`Force`, `Protected text`, `Occasion`, `Structure`, `ASD-STE100`, `Voice`)                                       | Update existing check rows and add explicit pass conditions for: (a) **Force**: opinion hedges (`in my opinion`, `I think`) and earned qualitative force words (`devastating`) preserved, and causal attribution matches source; (b) **Protected text**: paired timestamp+timezone anchors (`08:14 UTC to 08:33 UTC`), quantitative background bounds (`1.4 TB compressed per month`), and `[Name]` placeholders preserved; (c) **Occasion**: undecided RFCs keep problem+metrics first and undecided status last; flat references keep flat order with concise `Default: X.`/`No default.` phrasing; dev replies/blogs avoid staccato summary flattening and repetitive declarative openers; headings have no trailing periods; (d) **Structure**: safety prohibitions and time-triggered escalations sit in standalone blocks; postmortem action items (when present in source) sit in scannable lines without inventing missing owners/dates; (e) **ASD-STE100**: numbered steps (`1.`, `2.`) and exact source verbs (`replace` vs. `install`) verified when `Strict STE` applies; (f) **Voice**: `concept` `carve_outs` respected and profiles byte-identical on rewrite-only turns.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | P1, P2, P3, P4, P5, Blind Spot 1, Blind Spot 2 |

#### 5.2 Candidate package files explicitly left unchanged

Leave these eight files in `incubator/tech-humanizer/candidate/tech-humanizer/` unmodified in the candidate edit phase:

- `README.md` (package README; update only at release/snapshot if behavior notes change)
- `agents/openai.yaml`
- `assets/detection-report-template.txt`
- `references/ai-markers.md`
- `references/ai-style-lexicon.json`
- `references/bucket-quickref.md`
- `references/source-and-markup-integrity.md`
- `references/technical-terms.json`

#### 5.3 Sibling `evals/` follow-ups (separate from `candidate/tech-humanizer/` edits)

The M2 `--repeat 3` run, Run 2 (`v3.1`), and suite inspection identified four `evals/` harness updates/follow-ups separate from candidate prompt edits (do not bundle into candidate edits without explicit scope approval):

1. **Required before §6 step 6 — Update `profile-ablation-suite.mjs` (`buildAblationPrompt`, lines 55–60) to test edited `references/profile.md`:** Currently `buildAblationPrompt` overrides `references/profile.md` with the hardcoded `V3_PROFILE_CONTRACT` constant for the `v3-concept-fact` arm, and loads `candidate/tech-humanizer/references/profile.md` only for `v2-current` (whose grader validates `v2`/`v1` shapes). During the edit/eval phase, update `profile-ablation-suite.mjs` first (for example, adding a `candidate` arm or reading `candidate/tech-humanizer/references/profile.md` directly in `v3-concept-fact` once `profile.md` is upgraded to `v3`) so §6 step 6 tests the edited `candidate/tech-humanizer/references/profile.md` rather than `V3_PROFILE_CONTRACT`.
2. **Optional `audience` key normalization on pass-through:** In `profile-schema.mjs` (`gradeProfileAblation`), `z-ai/glm-5.3-flash` occasionally omitted optional `"audience"` fields when echoing `fact.habits` in synthetic JSON envelopes (observed in Run 2 on `seen-client-email-action-request`, though M2 `--repeat 3` passed `3/3` exact `isDeepStrictEqual`). Consider stripping `undefined`/optional empty keys or warning separately from semantic mutation.
3. **`seen-design-doc-tradeoff-memo` `\buse[sd]?\b` check (`profile-ablation-cases.json`):** Both `v3.1` and `v2` passed quality while replacing `"currently utilize in-memory Node.js timers"` with `"In-memory Node.js timers have a concrete failure mode..."`, triggering a false deterministic miss on `\buse[sd]?\b`. Relax the deterministic check or test `"utilize"` removal directly.
4. **`neutral-postmortem` `08:14 UTC` invariant review (`benchmark-ab-neutral-cases.json`):** All six benchmarked skills condensed `"08:14 UTC and ending at 08:33 UTC"` to `"08:14 to 08:33 UTC"`. Keeping the paired-timezone preservation rule in `tech-humanizer` (`rewrite-playbook.md`) solves the ambiguity directly; the owner can separately decide whether `benchmark-ab-neutral-cases.json` should keep requiring `"08:14 UTC"` verbatim on both endpoints.

### Relation to existing constraints

Maps every planned change to one authoritative file in `candidate/tech-humanizer/`, keeping shared design rationale in `research/` and preserving `SKILL.md` Output rule 1 (never expose scratchpad defect or commitment lists).

## 6. Post-edit verification plan (after future candidate edits are authorized)

### Evidence

Per `AGENTS.md`, `docs/HARNESS.md#skill-quality-governance`, and [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md), candidate edits require both offline static/harness checks and live NVIDIA evaluations run sequentially through `npm run eval:nvidia` (`evals/rate-limit.mjs`, `<= 36` RPM). **[official]**

### Recommendation for the project

Execute the following verification sequence in order after future candidate edits land:

1. **Offline repository, skill, and diff checks:**
   ```powershell
   npm run check
   npm run skill:check
   git diff --check
   ```
   - **Pass criteria:** All three commands exit `0`; `npm test` (including `profile-ablation.test.mjs`, `benchmark-ab.test.mjs`, `benchmark-ab-neutral.test.mjs`, `drift-suite.test.mjs`, and `checks.test.mjs`) passes `100%`.
2. **Core 31-case candidate gate (`suite.mjs`):**
   ```powershell
   npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/suite.mjs --prompt candidate --repeat 3 --cache off
   ```
   - **Pass criteria:** `both >= 87/93` (protecting the Gate 1 floor), `0` timeouts/errors, recovery verified on the four non-3/3 Gate 1 cases (`post-private-properties`, `post-static-lock`, `draft-contamination`, `doc-pipsi-readme`), and `3/3` maintained on `email-destination-market-position` and `asd-ste100-explicit`.
3. **Iterative drift and fidelity suite (`drift-suite.mjs`):**
   ```powershell
   npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/drift-suite.mjs --auto-retry-errors 2
   ```
   - **Pass criteria:** `4/4` (`100%`) passes, `0` oscillations, and `100%` protected-token and Layer 2 modality fidelity.
4. **Neutral 50-pair blind A/B re-benchmark (`benchmark-ab-neutral-suite.mjs`):**
   ```powershell
   $env:TECH_HUMANIZER_EXTERNAL_REPOS_DIR="<path>"; npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/benchmark-ab-neutral-suite.mjs --auto-retry-errors 2
   ```
   - **Pass criteria (no fixed numeric threshold):** Compare aggregate W-L-T (`22-25-3` baseline), Track A (`10-13-2` baseline), Track B (`12-12-1` baseline), and universal invariants (`8/10` baseline) directly against `evals/.local/model-2026-12-26T23-19-55-103Z.json`. Inspect generated drafts and judge `evidence_quotes` to confirm both blind spots are resolved:
     - **Blind Spot 1 resolved:** `neutral-dev-blog` retains `"transaction pooling configuration"` and attributes the fix to pool-sizing rather than the `1.19 -> 1.23` upgrade without repetitive declarative openers; `neutral-opinion-essay` drops stiff parallel openings and retains `"devastating"`; `neutral-dev-reply` opens with a brief peer acknowledgment and natural rhythm.
     - **Blind Spot 2 resolved:** `neutral-design-tradeoff` keeps `"roughly 1.4 TB compressed per month"` and orders problem scope + metrics before Option A/B with undecided status at the end; `neutral-postmortem` retains `"08:14 UTC"` verbatim and presents action items in scannable lines without inventing missing owners/dates.
5. **Technical 50-pair blind A/B regression check (`benchmark-ab-suite.mjs`):**
   ```powershell
   $env:TECH_HUMANIZER_EXTERNAL_REPOS_DIR="<path>"; npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/benchmark-ab-suite.mjs --auto-retry-errors 2
   ```
   - **Pass criteria:** No material regression against the `43-3-4` (`9/10` invariants) baseline in `evals/.local/model-2026-12-26T12-40-47-481Z.json`, with targeted gains verified on `flat-reference-stays-flat` (`P1`), `uncertainty-and-safety` (`P2`), `email-destination-market-position` / `email-shared-account-process` / `client-email-integration-questions` (`P3`), and `asd-ste100-explicit` (`P4`).
6. **Integrated `v3.1` profile ablation check (`profile-ablation-suite.mjs`):**
   - **Prerequisite harness update:** Update `buildAblationPrompt` in [profile-ablation-suite.mjs](../../../incubator/tech-humanizer/evals/profile-ablation-suite.mjs) first (for example, adding a `candidate` arm or reading `candidate/tech-humanizer/references/profile.md` directly in `v3-concept-fact` once `references/profile.md` is upgraded to `v3`), because `buildAblationPrompt` currently overrides `references/profile.md` with the hardcoded `V3_PROFILE_CONTRACT` constant for `v3-concept-fact` and reads `references/profile.md` only in `v2-current` (`v2`/`v1` shape checks).
   ```powershell
   npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/profile-ablation-suite.mjs --prompt v3-concept-fact,v2-current --cache off --auto-retry-errors 2
   ```
   - **Pass criteria:** Verify that the edited `candidate/tech-humanizer/references/profile.md` (updated to `v3` `concept + fact`, not the hardcoded `V3_PROFILE_CONTRACT`) achieves `>= 12/14` total, `100%` (`7/7`) unseen-occasion pass rate, `100%` (`3/3`) learning pass rate, and exact `isDeepStrictEqual` rewrite-only profile immutability.

### Relation to existing constraints

All model evaluations run sequentially via `npm run eval:nvidia` so `sharedNvidiaLimiter` (`evals/rate-limit.mjs`, `<= 36` RPM) is never bypassed, and raw JSON outputs remain in gitignored `evals/.local/`.

## Not verified

- Live model pass rates (`suite.mjs`, `drift-suite.mjs`, `benchmark-ab-neutral-suite.mjs`, `benchmark-ab-suite.mjs`, `profile-ablation-suite.mjs`) **after** applying the planned edits to `candidate/tech-humanizer/` (candidate files are intentionally unmodified in this planning milestone).
- Token-budget and latency delta from replacing `references/channel-style.md` (with the 11-occasion table) and `references/profile.md` (with `V3_PROFILE_CONTRACT`) inside `z-ai/glm-5.3-flash` (`BASE_FILES`).
- Multi-generator and multi-judge generalization beyond `z-ai/glm-5.3-flash` + `nvidia/nemotron-3.5-super-vl-120b-a12b`.

## Decisions for the owner

- Approve beginning the `candidate/tech-humanizer/` edit phase using this plan (including `P1–P4`, Blind Spot 1 & 2 fixes, and the M2-confirmed `P5` `v3.1` `concept + fact` upgrade to `references/profile.md`).
- Confirm whether `Strict STE` should remain strictly opt-in when the user or project specification names ASD-STE100, or also activate silently (without the `ASD-STE100-inspired` header) on unprompted destructive/safety-critical procedure blocks (`asd-ste100.md`).
- Decide whether to schedule the three optional `evals/` follow-ups (optional `audience` pass-through normalization in `profile-schema.mjs`, `\buse[sd]?\b` in `seen-design-doc-tradeoff-memo`, and `08:14 UTC` dual-endpoint retention in `benchmark-ab-neutral-cases.json`) alongside or after candidate edits.

## Sources

- `D:\Repos\skills\evals\.local\model-2026-12-26T23-55-12-446Z.json`: M2 `--repeat 3` live NVIDIA confirmation report (`model-2026-12-26T23-42-58-277Z-f63b62`, `profile-ablation-suite.mjs`).
- `D:\Repos\skills\evals\.local\model-2026-12-26T23-19-55-103Z.json`: 50-pair neutral blind A/B live NVIDIA report (`benchmark-ab-neutral-suite.mjs`).
- `D:\Repos\skills\evals\.local\model-2026-12-26T12-40-47-481Z.json`: 50-pair technical blind A/B live NVIDIA report (`benchmark-ab-suite.mjs`).
- `D:\Repos\skills\evals\.local\model-2026-12-26T13-27-00-829Z.json`: Run 2 (`v3.1`) 14-case ablation live NVIDIA report (`profile-ablation-suite.mjs`).
- [0003-neutral-paired-blind-ab-eval-and-blind-spots.md](../landscape-comparison/0003-neutral-paired-blind-ab-eval-and-blind-spots.md): Archived neutral 50-pair evaluation findings and Blind Spot 1 & 2 diagnoses.
- [0002-paired-blind-ab-eval-and-roadmap.md](../landscape-comparison/0002-paired-blind-ab-eval-and-roadmap.md): Technical 50-pair evaluation findings and `P1–P5` roadmap.
- [0001-asd-ste100-aligned-tech-humanizer-blueprint.md](./0001-asd-ste100-aligned-tech-humanizer-blueprint.md): Baseline ASD-STE100-aligned optimization blueprint.
- [0001-concept-fact-profile-schema-design.md](../profile-schema/0001-concept-fact-profile-schema-design.md) and [0002-concept-fact-ablation-eval-findings.md](../profile-schema/0002-concept-fact-ablation-eval-findings.md): `v3` `concept + fact` schema design and Run 1/Run 2 empirical ablation findings.
- [0003-narrative-architecture-discourse-flow-and-surface-style.md](../intent-rhythm/0003-narrative-architecture-discourse-flow-and-surface-style.md): Three-layer model and music-to-prose scope guardrail.
- [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs), [user-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/user-profile-v3.schema.json), and [project-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/project-profile-v3.schema.json): Repaired `V3_PROFILE_CONTRACT` and strict `Ajv2020` schemas.
- [SKILL.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md) and `references/{channel-style,structure-and-weight,asd-ste100,rewrite-playbook,profile,final-rubric}.md`: Frozen candidate files inspected read-only for exact edit anchors.
- [suite.mjs](../../../incubator/tech-humanizer/evals/suite.mjs), [drift-suite.mjs](../../../incubator/tech-humanizer/evals/drift-suite.mjs), [benchmark-ab-neutral-suite.mjs](../../../incubator/tech-humanizer/evals/benchmark-ab-neutral-suite.mjs), [benchmark-ab-suite.mjs](../../../incubator/tech-humanizer/evals/benchmark-ab-suite.mjs), and [profile-ablation-suite.mjs](../../../incubator/tech-humanizer/evals/profile-ablation-suite.mjs): Evaluation suites in `incubator/tech-humanizer/evals/`.
- [document-writing-standards.md](../../../knowledge/harness/document-writing-standards.md) and [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md): ASD-STE100 procedural standard (§2), research-note standards, and sign-test evaluation rules.
