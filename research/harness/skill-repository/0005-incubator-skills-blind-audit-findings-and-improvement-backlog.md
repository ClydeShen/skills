# Blind audit of incubator skills: findings and improvement backlog

Date: 2026-12-08. Status: read-only audit backlog (no candidate packages modified). Scope: Five incubator skills (`architecture-diagram`, `tech-humanizer`, `to-epic`, `intent-modeling`, `meta-thinking`) audited independently by five zero-context subagents grounded strictly in [skill design principles](../../../knowledge/skill-design/skill-design-principles.md) and [prompt evaluation](../../../docs/prompt-evaluation.md).

Use this note as an on-demand backlog when starting an improvement pass on one of these skills. Do not load it into runtime skill packages.

## Overview and ROI ranking

| Priority | Skill                  | Current footprint & live baseline                       | Highest-leverage defects found                                                                                                                                                                                                                                                                                                                    | Est. quality / pass-rate lift                                                               | Est. static & per-call savings                                                       | Confidence                                      |
| -------- | ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------- |
| 1        | `architecture-diagram` | 10,933 tok; 4 live scenarios (`6.5–7.5/10`)             | 2-vs-3 nesting contradiction; unset connector `fontSize` (defaulting to 11pt); boundary escape/collision marked `Check` instead of `Error`; 7 CLIs lack `--help`; `suite.mjs` loads `notation.md` instead of `cloud-conventions.md`                                                                                                               | **+0.5 to +1.0** scenario points (toward `7.5–8.0/10`); **+10–20%** cloud clarification     | Static **-11% to -17%** (-1.2k–1.9k tok); clarify path ~2.8k–3.3k tok                | Medium (measured baseline)                      |
| 2        | `to-epic`              | 6,738 tok; **0 live model runs**                        | `state` term collision (`Ready/Blocked/Done` vs `open/in-progress/closed`); `order.mjs` prints inverted `blocks` instead of `blocked by`, lacks `--help`, and silently ignores unknown keys; `calculate.md` (~917 tok) restates script; `analyze.md:20` hops to `split.md` (+1.2k tok); `suite.mjs` loads all 8 refs and leaks baseline hints     | **+5 to +15 pp** (fixes 1–3 systematic error modes)                                         | Static **-12% to -13%** (-800–860 tok); `suite.mjs` **-51%** (6.7k -> ~3.3k tok)     | Medium (pending live baseline)                  |
| 3        | `tech-humanizer`       | ~17,679 tok (15.6k/call in eval); **0 live model runs** | Report template missing `Marker ID` required by `SKILL.md:30`; `profile.md` schema collisions (`pattern`/`rule`, `observation_count`/`evidence_count`, non-existent `confidence`); drifted `L1` word lists and `M1–M5` duplication; missing `After:` example in `rewrite-playbook.md:180`; no `scripts/profile.mjs` or `scripts/scan-markers.mjs` | **+10 to +20 pp** on `Learn`/`Review`; **+5 to +10 pp** on `Rewrite`                        | Static **-14% to -18%** (-2.5k–3.2k tok); per-call **-40% to -55%** (Learn **-85%**) | Low–Medium (pending live baseline)              |
| 4        | `intent-modeling`      | ~5,738 tok; **0 live model runs**                       | Unspecified `supports` direction; `proposed` collides between draft-forbidden and `judge.md`; undefined `"marked as stopped"` schema; Step 1/3/4 routing overlap; `checkIntent()` locked in test file with 2 bugs; `intent owner` copied across 4 files                                                                                           | **+0 to +12.5 pp** on current 8-case enum suite; **+10 to +20 pp** on artifact `work-suite` | Static **-6% to -9%** (-350–530 tok); per-path **-44% to -62%**                      | Low–Medium (pending live baseline)              |
| 5        | `meta-thinking`        | 1,768 tok; **0 live model runs**                        | Proposed-vs-attempted `action`/`outcome`/`cause` ambiguity; loose `continue/reframe` and `skip/record/revise/unavailable` boundaries (8/24 combos allowed on `C4`/`C13`); `memory.md` (44% of package) relies on freehand LLM JSON edits without `scripts/profile.mjs`                                                                            | **+5 to +15 pp** enum discrimination; **+20 to +40 pp** real-tool profile reliability       | Static **-17% to -23%** (-300–400 tok); non-memory path **-44% to -74%**             | Low–Medium (Medium–High for script reliability) |

**Cross-cutting rule before editing any skill:** Establish a live model baseline first for the four unmeasured skills using the cloud-first workflow in [prompt evaluation](../../../docs/prompt-evaluation.md#cloud-first-tiered-workflow) (`z-ai/glm-5.3-flash` `--tier light`, `moonshotai/kimi-k3.1-pro` `--tier hard --auto-retry-errors 2`, local model only for frequent cloud misses).

---

## 1. `architecture-diagram` (`incubator/architecture-diagram/`)

- **Baseline (`evaluation.md`):** `SKILL.md` 1,555 tok, total 10,933 tok; 7 CLI scripts + 6 library modules. Live `eval:scenario` (`claude-sonnet-5-5`, repeat 2): `aws-support-assistant` 7.5, `azure-document-qa` 7.0, `cross-cloud-private-api` 6.5, `aws-online-store` 6.5. Recurring defects: small connector/key text at 900px, long dashed connectors, incomplete standby region. `evals/suite.mjs` (clarification) has only synthetic replay.
- **Wording & spec-vs-code fixes:**
  - Align nested-outline limit (`references/composition.md:106` says 2 levels vs `composition.md:13`, `cloud-conventions.md:31`, `check-layout.mjs:553` allowing 3).
  - Resolve network-outline vs logical-fill split for subnets (`references/notation.md:24`, `relationships.md:5` vs `cloud-conventions.md:47,58` light fill for Azure/GCP subnets).
  - Fix root cause of small connector labels: add explicit `fontSize=14;` (or `16;`) to default connector style in `references/drawio.md:41-44`, soften `notation.md:26` ("smallest"), and fix `scripts/check-layout.mjs:98-99` so unset `fontSize` on labelled cells is caught instead of skipped.
  - Reconcile bends vs waypoints (`references/composition.md:90` <=2 bends vs `check-layout.mjs:113` `points.length > 3`).
  - Clarify CDN main-path placement (`composition.md:52` vs `81`), DNS resolution arrow target (`relationships.md:54` vs `notation.md:88`), failure-path wording (`composition.md:89` vs `86`), and interactive wait vs single-turn `agent-report.md` (`SKILL.md:26-28`).
  - Review `Check` vs `Error` severity in `check-layout.mjs:181-192` (boundary escape, label collisions, duplicate service in boundary, >3 outlines) against existing fixtures before promoting to `Error`.
- **Script & `--help` opportunities:**
  - Add `--help` / `-h` (exit 0) to all 7 CLI scripts (`find-icon.mjs`, `finalize.mjs`, `check-text.mjs`, `check-layout.mjs`, `check-steps.mjs`, `check-colors.mjs`, `render.mjs`); fold CLI examples and JSON field restatements out of `references/drawio.md:11-24,37-44`.
  - Add deterministic runtime checks to `check-layout.mjs` / `finalize.mjs`: XML/DTD/compressed-diagram checks, duplicate cell/page IDs (`diagram.mjs:56`), missing roots `0`/`1`, dangling `parent`/`source`/`target`, unset `fontSize`, catalog `usable`/no-rotation/labelWidth/labelBackgroundColor, cloud corner markers (`cloud-conventions.md:18-24`), and Key table structure (`drawio.md:37`).
- **Safe to prune:** Maintainer-only notes in `drawio.md:25,27`; duplicated verification section `drawio.md:48-52`; 4-way duplicated boundary-styling and repeated-structure paragraphs across `composition.md:97`, `relationships.md:5,13`, `notation.md:14,48`; `SKILL.md:63` output summary once in `--help`.
- **Do-not-prune invariants:** Truthfulness/struck-out exclusion/4-statement split (`SKILL.md:20-28`); exact-icon/attribution guard (`SKILL.md:52`, `drawio.md:9,19`, `notation.md:9-11`); exact cloud `--boundary` commands (`cloud-conventions.md:18-24`); anti-cheating layout-fix guard (`SKILL.md:65`); render exit-3 honesty guard (`SKILL.md:69,77,87`); unordered-before-numbering & read/pull/poll arrow direction (`composition.md:59`, `notation.md:38`, `relationships.md:55,59`).
- **Eval upgrades:** Scope `evals/suite.mjs:77-79` to `cloud-conventions.md` + boundary rules instead of `notation.md`, add `no-skill` baseline arm, `action: "draw"` happy-path cases, and `vars.tier`; add `check-text.mjs` and `check-steps.mjs` to `scenarios.json:4-7` and grade `agent-report.md`; adopt `evals/vision-judge.mjs` structured claims.

---

## 2. `to-epic` (`incubator/to-epic/`)

- **Baseline (`evaluation.md`):** `SKILL.md` 1,386 tok, total 6,738 tok (8 references, 1 script `scripts/order.mjs`, 22/22 unit tests). **0 live model/trigger runs** after rewrite.
- **Wording & schema fixes:**
  - Disambiguate `state`: separate **readiness** (`Ready`, `Blocked`, `Done` in `SKILL.md:51-55`) from **tracker status** (`open`, `in-progress`, `closed` in `calculate.md:29`, `order.mjs:5`).
  - Fix `SKILL.md:37,51` heading mismatch (`## Dependencies and ticket states` splits across `## Context cost`) and overlapping CW boundaries (`SKILL.md:48`: `1`, `2`, `4` belong to two sizes).
  - Fix directionality: change `order.mjs:267` `Kind = 'blocks'` to `'blocked by'` (update `evals/order.test.mjs:71,192-193`) and state `1 = highest priority (lowest number runs first)` (`calculate.md:33`).
  - Clarify `analyze.md:31,38`: permanent existing behavior satisfying `Given` has no dependency and no `Suggested order` (only temporary stand-ins for unfinished work do).
  - Fix `recalculate.md:32-33` contradictory bounce back to `analyze` step 1 and unnecessary approval pause.
  - Fix `analyze.md:20` to point directly to `SKILL.md` (`Context cost`) instead of `split.md` (~1,238 tok saved on `analyze`-only runs); clarify `SKILL.md:23` draft-ticket stop vs `publish.md:16`.
- **Script & `--help` opportunities:**
  - Add `--help` / `-h` (exit 0) to `scripts/order.mjs` with usage, exit codes (`0|1|2`), JSON fields, and 1 minimal example; delete `references/calculate.md` (~917 tok) and fold its 3 behavioral callouts (temp JSON outside repo, Node fallback `"not calculated"`, live-state check before starting) into `analyze.md` / `recalculate.md` / `publish.md`.
  - Tighten `order.mjs:13-71`: reject unknown keys on ticket/link objects (currently typos like `blocked_by` are silently ignored) and validate `conflicts` element types and duplicates.
  - Keep `references/write.md` (template + marker-corruption guard).
- **Do-not-prune invariants:** Read-only/stop guards (`SKILL.md:23,59`, `analyze.md:3,81-84`, `split.md:3`, `recalculate.md:31`, `close.md:17`); live-state read-before-write & read-back-after-write (`SKILL.md:60`, `publish.md:20,26,34`, `write.md:3,10`, `close.md:5,15`); approval/partial-failure guards (`SKILL.md:61-63`, `publish.md:13-16,28,36`, `recalculate.md:21,23,32`, `close.md:7,12-14`); hard-dep vs suggested-order & direct-evidence rules (`SKILL.md:39-40`, `analyze.md:38-44`, `recalculate.md:11-14`).
- **Eval upgrades:** Scope `evals/suite.mjs:70` to `SKILL.md + analyze.md + recalculate.md` (6,738 -> ~3,310 tok, **-51%**); add `vars.tier`; remove baseline hint leakage in `cases.json:45,54,63`; add optional `forbid_after` assertion in `suite.mjs:42-46`; add cases for `priority`/`conflicts`/`split`/`close` and more `skip` cases in `trigger.json`.

---

## 3. `tech-humanizer` (`incubator/tech-humanizer/`)

- **Baseline (`evaluation.md`):** 13 files, ~17,679 est. tok (8 files / ~15,612 tok unconditionally loaded in `evals/prompt.cjs`); 0 scripts; 6/6 unit tests. **0 live model/trigger runs**; standalone `evals/run.cjs` pins stale `promptfoo: 0.124.1` and omits shared runner features, while `evals/suite.mjs` omits `llm-rubric`.
- **Wording & schema fixes:**
  - Fix report contradiction: add `Marker ID` column to `assets/detection-report-template.txt` to match `SKILL.md:30` and align section labels with `ai-markers.md`.
  - Fix `references/bucket-quickref.md` vs `SKILL.md:34` role collision (review output vs edit-prioritization heuristic), threshold wording (`>= 5` / `>= 12`), and missing marker ID mappings (`I2`/`I3` etc.).
  - Fix `references/profile.md:20-147` schema contradictions: unify `pattern`/`rule`, `observation_count`/`evidence_count`, `evidence` type, define `do_not_change` item schema (`assertions.cjs:57-64`), clarify candidate deletion on promotion & 2+1 cross-context promotion, place `explicit` context patterns in precedence `1–5`, fix eviction rule referencing non-existent `confidence` field (`line 116`), and fix malformed-JSON rule (`line 3`) to fail closed rather than overwriting.
  - Fix `ai-markers.md:45` (`S4`/`S5` inside `### High` vs `line 68` `### Low`), add `context -> channel` mapping between `profile.md:11-16` and `channel-style.md`, add missing `After:` example in `rewrite-playbook.md:180-190`, soften offline-unreachable PDF imperative in `asd-ste100.md:9`, and add the draft-exclusion guard directly in `SKILL.md:38` (`## Learn`) plus `Review` links at `SKILL.md:30-32`.
- **Script & `--help` opportunities:**
  - Add `scripts/profile.mjs` (`--help` + unit tests) for v1/v2 schema, caps (`<=50`/`<=100`), dates, promotion, unknown-field preservation, and malformed-JSON refusal; shrink `profile.md:43-147` (~700–900 tok saved).
  - Add `scripts/scan-markers.mjs` (`--help` + unit tests) for deterministic lexical/markup/Unicode/source-laundering scanning and integer `%` marker density (keeping compact prompt lookups for tool-less Promptfoo runs).
- **Safe to prune:** Deduplicate drifted word lists in `ai-markers.md` vs `ai-style-lexicon.json`; deduplicate `M1–M5` (`ai-markers.md:668-744`) vs `source-and-markup-integrity.md:16-99`; consolidate triplicated Before/After examples across `ai-markers.md`, `rewrite-playbook.md`, `channel-style.md`; move `official_sources` URLs out of `technical-terms.json:36-69` to `research/` and deduplicate `lifecycle` entries; trim `channel-style.md:5-11`.
- **Do-not-prune invariants:** `SKILL.md:23` (_"Return clean passages unchanged"_); `SKILL.md:16` + `technical-terms.json:6-11` non-exhaustive/preserve-input-form guards; `ai-style-lexicon.json:100-105` + `rewrite-playbook.md:146-162` (`slang_to_term_only`, `never_formalize`, `preserve_verbatim`); `rewrite-playbook.md:5-16` verbatim preservation; `profile.md:20-39` precedence/isolation/draft-exclusion rules; `SKILL.md:26` + `asd-ste100.md:3,22`; `SKILL.md:32` + `ai-markers.md:825-826`.
- **Eval upgrades:** Path-scope `evals/prompt.cjs` by mode (`learn` ~2.2k tok = **-85%**; blended **-40% to -55%**); add `vars.tier`; unify `suite.mjs` with shared runner + rubric grading and retire stale `evals/run.cjs`; add `Review` cases, tighten weak `assertions.cjs` checks, and add `scenarios.json`.

---

## 4. `intent-modeling` (`incubator/intent-modeling/`)

- **Baseline (`evaluation.md`):** 5 MD files (~5,738 est. tok; `SKILL.md` ~2,168 tok), 0 runtime scripts, 2 unit tests (`package.test.mjs`), 8 coarse 2-enum cases in `cases.json`. **0 live model/trigger runs.**
- **Wording & schema fixes:**
  - Clarify `supports` direction in `references/intent-format.md:44` (`A.supports -> B` means `A` helps achieve `B`).
  - Separate saved-INTENT confirmation status (`stated` | `endorsed`; `proposed` forbidden in saved files) from ephemeral work-to-outcome certainty in `references/judge.md:19-32`.
  - Define `"marked as stopped"` schema (`intent-check.md:47`, `judge.md:11`) and reconcile `version: 1` vs `knowledge/intent-model/INTENT.json` `version: 2` metadata.
  - Fix Step 1 continuation trap (`SKILL.md:43`), Step 3 vs Step 4 overlap on Grill (`SKILL.md:67`), XY pseudo-clear boundary (`SKILL.md:30`), sibling skill leak (`SKILL.md:101` `"to-epic"`), `update.md:24` (_"adds no unconfirmed meaning"_), `intent-check.md:34` (unavailable vs refused), `update.md:38` (epic owner vs intent owner), and glossary lookup (`SKILL.md:51,92`).
- **Script & `--help` opportunities:**
  - Extract `checkIntent()` from `evals/package.test.mjs:10-35` into runtime `scripts/intent-check.mjs` (`--help` + positive/negative unit tests) and fix its 2 existing bugs (currently rejects valid `requests` on `scope` and allows `agent-proposal` in saved `sources`). Replace manual checking prose in `references/update.md:37` with the script call.
  - Note: `evals/package.test.mjs:37-43` enforces byte-identical `intent-format.md` between `intent-modeling` and `homeostat` — co-update both packages if editing `intent-format.md`.
- **Safe to prune:** Define **intent owner** once in `SKILL.md` and drop verbatim copies in `intent-check.md:3`, `judge.md:5`, `update.md:3`; shrink duplicated status table in `judge.md:19-25`; keep runtime matching workflow in `SKILL.md:58`/`judge.md:30` instead of `intent-format.md:45`; drop tautological `SKILL.md:108`.
- **Do-not-prune invariants:** Read-only & confirmation boundaries (`SKILL.md:15,51,61,91,96,100,102`, `judge.md:3,41`, `update.md:3,12,24,27,34`, `intent-check.md:15,47,48`); epistemic guards (`SKILL.md:41,59,69,89`, `judge.md:31,39`, `intent-check.md:17`); 3-condition epic-start rule (`intent-check.md:23-30`); Step 2 rejected-request cue (`SKILL.md:58`).
- **Eval upgrades:** Path-scope prompts (`SKILL.md`-only for conversation/grill = **-62%**); add `vars.tier`; build an artifact-grading `work-suite.mjs` covering `Grill`, `supports` transitive status, rejected-request matching, and 2-epic open-question escalation; add `meta-thinking` overlap near-misses to `trigger.json`.

---

## 5. `meta-thinking` (`incubator/meta-thinking/`)

- **Baseline (`evaluation.md`):** `SKILL.md` 457 tok, total 1,768 tok (2 references, `assets/profile.empty.json`, 0 scripts); 14 enum cases (`C1–C14`), 6 trigger cases. **0 completed live model/trigger runs.**
- **Wording & boundary fixes:**
  - Clarify `action` / `outcome` / `cause` when a change is proposed but not yet tried (`references/memory.md:34-36,46,50-52`, `C13`), and define retry vs "distinct event" (`memory.md:60-61`).
  - Sharpen `continue` vs `reframe` (`SKILL.md:18-21`), `unavailable` vs `skip` (`memory.md:71-72`), and `memory.md:18` (_"when relevant"_ -> _"when the user asks to remember or relies on persistence"_).
  - Clarify `SKILL.md:25` conditional load trigger for `interaction-options.md`, `memory.md:23` existing-file language fallback, and add subheadings to `references/interaction-options.md:19-30`.
- **Script & `--help` opportunities:**
  - Add `scripts/profile.mjs` (`--help` + unit tests) for path resolution/ownership check, read-only schema/date/ID/ref validation (`check`), and safe atomic read-modify-write preserving unknown fields and failing closed on malformed JSON or `version !== 1`. Shrink `references/memory.md:22-49,67-70` (~300–400 tok saved; keep `assets/profile.empty.json` compatible with `evals/harness.test.mjs:149-157`).
- **Safe to prune:** Schema tables and manual atomic-write steps in `memory.md:22-49,67-70` once in `scripts/profile.mjs --help`; duplicate write trigger in `memory.md:59` (kept in `SKILL.md:45`); minor overlap in `interaction-options.md:25-29`.
- **Do-not-prune invariants:** Non-interference & return-to-task guards (`SKILL.md:3,20-21,40`); attribution/authority/action-over-naming cues (`SKILL.md:18,24,30-34,37,47`); memory & epistemic guards (`SKILL.md:44-49`, `memory.md:9-11,14-18,51-55,64,71-73,77-81`); agent-design checks (`interaction-options.md:19-23`).
- **Eval upgrades:** Add `vars.tier` to `cases.json`/`suite.mjs`; tighten overly permissive `expected` sets (`C4`/`C13` currently allow 8/24 combos) after prose disambiguation; add path-scoped artifact/work suite (coordinating with `evals/harness.test.mjs:58-67`); expand `trigger.json` with agent-design trigger and near-miss skips.
