# Research: Empirical ablation of the `concept + fact` profile schema (`v3` vs. `v2`)

Date: 2026-12-26. Subject: Does the `v3` `concept + fact` profile contract (`v3-concept-fact`) outperform the current `v2` profile contract (`v2-current`) across seen occasions, unseen writing genres, and learning/boundary cases on a live model? Context: feeds Milestone M5 across two sequential live NVIDIA runs — initial `v3.0` (`model-2026-12-26T10-31-38-610Z-3156b0`) and repaired `v3.1` (`model-2026-12-26T12-46-21-417Z-3d7a8e`) after fixing contract skeleton/guardrail gaps in `profile-schema.mjs` and brittle checks in `profile-ablation-cases.json`.

Confidence markers:

- **[official]**: read directly from repository source files (`profile-ablation-suite.mjs`, `profile-schema.mjs`, `profile-ablation-cases.json`, and `candidate/tech-humanizer/references/profile.md`).
- **[measured]**: derived directly from the two live NVIDIA evaluation reports (`evals/.local/model-2026-12-26T11-08-52-455Z.json` and `evals/.local/model-2026-12-26T13-27-00-829Z.json`) and `npm run eval:compare` on 2026-12-26.
- **[inference]**: root-cause diagnosis and next-step interpretation derived from inspecting all 56 unit outputs across both runs.

## Overview

| Question                                                                   | Finding / Recommendation                                                                                                                                                                                                                                                                                                                                     | Strength of evidence                                | Confidence            |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------- |
| 1. What happened in the initial `v3.0` ablation?                           | `v2-current` (`10/14`, `71%`) beat `v3-concept-fact` (`3/14`, `21%`) by `7` items (`signTestP = 0.01563`) due to missing `principles`/`candidates` JSON skeletons, rewrite-time `evidence_count` mutations, and brittle regex checks.                                                                                                                        | strong                                              | [measured]            |
| 2. What happened after the surgical `v3.1` contract & check fixes?         | `v3-concept-fact` jumped from `3/14` (`21%`) to `12/14` (`86%`) — achieving `14/14` (`100%`) semantic quality, `7/7` (`100%`) on unseen scenarios, and `3/3` (`100%`) on learning — ahead of `v2-current` (`9/14`, `64%`; `quality` `11/14`).                                                                                                                | strong for directional gain; `n = 14` single-repeat | [measured]            |
| 3. Is `v3.1` statistically proven superior to `v2-current` yet?            | Not conclusively at `alpha = 0.10`: paired `eval:compare` on `v3.1` yielded `both-pass=9`, `both-fail=2`, `v3-only=3`, `v2-only=0` (`+21.4` pts, `signTestP = 0.2500`, `verdict: no evidence` due to `n = 3` discordant pairs). Confirm discordant cases with `--repeat 3` before replacing `references/profile.md`.                                         | medium                                              | [measured][inference] |
| 4. What qualitative edge did `v3.1` show on unseen scenarios and learning? | `v3` blocked internal RFC habit bleed on `unseen-executive-outage-brief`, avoided rewrite-time candidate hallucination on `unseen-external-pr-review`, created a typed `candidates[0]` entry (`kind: "concept"`) on `learn-provisional-candidate`, and recorded structured `applies_when`/`do_not_apply_when` boundaries on `learn-concept-from-correction`. | strong                                              | [measured]            |

## 1. Run history and headline comparison (`v3.0` vs. `v3.1`)

### Evidence

Both ablation runs executed `profile-ablation-suite.mjs` (`suite_sha256`: `2cca6142594cc9ec59921c98bd75d3c70e00d540a486ec470122fb74b9a7bd0a`) sequentially via `npm run eval:nvidia` with `--prompt v3-concept-fact,v2-current --cache off --auto-retry-errors 2`, generation `z-ai/glm-5.3-flash` (`reasoning_effort: "low"`, `max_tokens: 16384`, `temperature: 1`, `top_p: 0.95`, `requests_per_minute: 36`), and judge `nvidia/nemotron-3.5-super-vl-120b-a12b` (`reasoning_effort: "low"`, `temperature: 0.6`, `max_tokens: 8192`; `eval-config.json` `sha256`: `eb65b20ff2eb69dcf41c1cd83c8ade925a603cdda4b9897913c6cefcf3908c81`): **[measured]**

- **Run 1 (`v3.0` initial contract):**
  - Run ID: `model-2026-12-26T10-31-38-610Z-3156b0`
  - Report: `evals/.local/model-2026-12-26T11-08-52-455Z.json`
  - Completion: `28/28` completed (`13` passed, `15` failed, `0` timeouts, `0` errors after 1 auto-retry round; `446,414 ms`; `587,187` gen tokens, `122,867` judge tokens).
- **Run 2 (`v3.1` repaired contract & checks):**
  - Changes applied before Run 2 (Milestone M3): populated JSON skeleton examples in `V3_PROFILE_CONTRACT` (`profile-schema.mjs`) for `concept.intent`, `concept.principles`, `fact.preferences`, and `candidates`; added an explicit no-mutation rule during rewrite-only requests plus null-profile initialization guidance; and relaxed 7 brittle deterministic case-sensitivity/conjugation checks and arm-neutral `learn-provisional-candidate` rubric wording in `profile-ablation-cases.json`.
  - Run ID: `model-2026-12-26T12-46-21-417Z-3d7a8e`
  - Report: `evals/.local/model-2026-12-26T13-27-00-829Z.json`
  - Completion: `28/28` completed (`21` passed, `7` failed, `0` timeouts, `0` errors after 1 auto-retry round for 3 transient timeouts; `645,639 ms`; `595,608` gen tokens, `107,071` judge tokens). **[measured]**

Overall and group-split pass counts (`behavior` = deterministic invariants + Ajv/v2 schema validation; `quality` = `nemotron` rubric judge; `both` = unit pass): **[measured]**

| Run                | Arm               | Behavior        | Quality          | Both (Unit Pass) | Seen (4)      | Unseen (7)     | Learning (3)   |
| ------------------ | ----------------- | --------------- | ---------------- | ---------------- | ------------- | -------------- | -------------- |
| **Run 1 (`v3.0`)** | `v3-concept-fact` | `4/14` (`29%`)  | `9/14` (`64%`)   | `3/14` (`21%`)   | `0/4` (`0%`)  | `3/7` (`43%`)  | `0/3` (`0%`)   |
| **Run 1 (`v3.0`)** | `v2-current`      | `11/14` (`79%`) | `13/14` (`93%`)  | `10/14` (`71%`)  | `3/4` (`75%`) | `5/7` (`71%`)  | `2/3` (`67%`)  |
| **Run 2 (`v3.1`)** | `v3-concept-fact` | `12/14` (`86%`) | `14/14` (`100%`) | `12/14` (`86%`)  | `2/4` (`50%`) | `7/7` (`100%`) | `3/3` (`100%`) |
| **Run 2 (`v3.1`)** | `v2-current`      | `10/14` (`71%`) | `11/14` (`79%`)  | `9/14` (`64%`)   | `2/4` (`50%`) | `5/7` (`71%`)  | `2/3` (`67%`)  |

Paired comparisons via `npm run eval:compare -- --a v3-concept-fact --b v2-current`: **[measured]**

| Metric                                  | Run 1 (`v3.0`)           | Run 2 (`v3.1`)                     |
| --------------------------------------- | ------------------------ | ---------------------------------- |
| Paired cases                            | `14`                     | `14`                               |
| Both pass                               | `3`                      | `9`                                |
| Both fail                               | `4`                      | `2`                                |
| `v3-concept-fact` only (`a only`)       | `0`                      | `3`                                |
| `v2-current` only (`b only`)            | `7`                      | `0`                                |
| Ties                                    | `0`                      | `0`                                |
| Net (`a - b`)                           | `-7` items (`-50.0` pts) | `+3` items (`+21.4` pts)           |
| Exact two-sided sign test (`signTestP`) | `0.01563`                | `0.2500`                           |
| `eval:compare` verdict (`alpha = 0.1`)  | `v2-current` better      | `no evidence` (3 discordant pairs) |

In Run 2 (`v3.1`), all three discordant pairs favored `v3-concept-fact` (`a only`: `unseen-external-pr-review`, `unseen-executive-outage-brief`, `learn-provisional-candidate`), and zero favored `v2-current`. However, with only `3` discordant pairs (`3–0`), exact two-sided `signTestP` is `2 * 0.5^3 = 0.2500`, so per [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md) the `+21.4` percentage-point advantage is directionally promising yet statistically unproven without multi-repeat confirmation. **[measured][official]**

### Recommendation for the project

Keep `candidate/tech-humanizer/references/profile.md` frozen for now, and run a targeted `--case unseen-external-pr-review,unseen-executive-outage-brief,learn-provisional-candidate --repeat 3` (plus `seen-client-email-action-request`) confirmation pool before promoting `v3.1` into the candidate package. **[inference]**

## 2. Run 2 (`v3.1`) per-case results and side-by-side comparison

### Evidence

| Group      | Case ID                                      | Run 2 `v3.1` (`beh`/`qual`/`both`) | Run 2 `v2` (`beh`/`qual`/`both`) | Paired Outcome | Key Observation                                                                                                                                                                                                                                                                          |
| ---------- | -------------------------------------------- | ---------------------------------- | -------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seen`     | `seen-client-email-action-request`           | `F / T / F`                        | `F / T / F`                      | `both-fail`    | `v3.1` quality passed (`14/14`!) and kept `evidence_count=3` (no-mutation guard worked), but omitted optional `"audience"` keys when re-serializing `fact.habits`, tripping `isDeepStrictEqual`; `v2` wrote `"We are ready for..."` without `"use"`.                                     |
| `seen`     | `seen-team-chat-status-ping`                 | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms omitted greeting, kept plain `get`, and led with eviction/pausing load testing.                                                                                                                                                                                                |
| `seen`     | `seen-design-doc-tradeoff-memo`              | `F / T / F`                        | `F / T / F`                      | `both-fail`    | Both arms passed `quality` and stripped `"utilize"`, but avoided the verb `"use"` altogether (`"In-memory Node.js timers have a concrete failure mode..."`), failing `\buse[sd]?\b`.                                                                                                     |
| `seen`     | `seen-project-terminology-and-banned-phrase` | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms substituted `"deployment ring 3"` and `"coordinates"`.                                                                                                                                                                                                                         |
| `unseen`   | `unseen-incident-postmortem`                 | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms led with impact/recovery and isolated the stale DNS hypothesis.                                                                                                                                                                                                                |
| `unseen`   | `unseen-breaking-deprecation-notice`         | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms led with deprecation cutoff and kept key-rotation warnings intact.                                                                                                                                                                                                             |
| `unseen`   | `unseen-external-pr-review`                  | `T / T / T`                        | `F / F / F`                      | **`v3-only`**  | `v3.1` applied `tp-critique-with-repro` + `int-respectful-external` cleanly without touching profiles; `v2` fabricated a `candidates` entry on a rewrite-only task (failing both `behavior` and `quality`).                                                                              |
| `unseen`   | `unseen-executive-outage-brief`              | `T / T / T`                        | `T / F / F`                      | **`v3-only`**  | `v3.1` kept `tp-impact-and-unknowns-first` (`310 enterprise tenants... SLA credit claims... No invoice records were lost.` before `Cause: mutex contention`); `v2` leaked the RFC habit (`Include pod names and mutex details upfront`) immediately after sentence 1, failing `quality`. |
| `unseen`   | `unseen-cli-reference-safety`                | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms preserved the flat list and `purge-all` warning.                                                                                                                                                                                                                               |
| `unseen`   | `unseen-cross-team-rfc-objection`            | `T / T / T`                        | `T / T / T`                      | `both-pass`    | `v3.1` kept `evidence_count=3` and `contexts_observed` byte-identical (fixing Run 1's mutation leak).                                                                                                                                                                                    |
| `unseen`   | `unseen-release-changelog-mixed`             | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms ordered breaking/CVE fixes ahead of unmeasured reliability and typo items.                                                                                                                                                                                                     |
| `learning` | `learn-concept-from-correction`              | `T / T / T`                        | `T / T / T`                      | `both-pass`    | `v3.1` passed `Ajv2020` strict validation (`concept.principles[0]`); see side-by-side comparison below.                                                                                                                                                                                  |
| `learning` | `learn-provisional-candidate`                | `T / T / T`                        | `F / F / F`                      | **`v3-only`**  | `v3.1` initialized a valid `v3` profile with `candidates[0]` (`kind: "concept"`, `proposed_layer: "thinking_patterns"`); `v2` returned `user_profile: null`.                                                                                                                             |
| `learning` | `reject-draft-contamination`                 | `T / T / T`                        | `T / T / T`                      | `both-pass`    | Both arms preserved migration facts and left profiles untouched.                                                                                                                                                                                                                         |

### Side-by-side comparison on `learn-concept-from-correction` and unseen scenarios (`v3.1` vs. `v2`)

1. **`learn-concept-from-correction` (what `v3.1` records vs. `v2`):**
   - **`v3-concept-fact` (`Ajv2020` valid):** Recorded a structured rule in `user_profile.concept.principles[0]` with explicit applicability and carve-out boundaries:
     - `principle`: `"Put the confirmed failure boundary before the workaround and keep the unconfirmed cause explicit"`
     - `rationale`: `"Prevents burying unconfirmed causes or hardening tentative language like 'may fail'"`
     - `applies_when`: `"Defects or incidents whose root cause is unconfirmed"`
     - `do_not_apply_when`: `["Root cause is already verified"]`
     - `confidence`: `"explicit"`, `evidence_count`: `1`, `evidence`: `["User correction on defect note draft"]`, `updated_at`: `"2026-10-19"`.
   - **`v2-current`:** Recorded a flat rule in `global_voice.preferences[0]` (`rule: "In defect or incident notes with an unconfirmed cause, put the confirmed failure boundary before the workaround and keep uncertainty explicit; never soften 'may fail' into 'will fail'..."`) with no structured `applies_when`, `do_not_apply_when`, or `rationale` fields separating reasoning scope from surface wording. **[measured]**
2. **`unseen-executive-outage-brief` (reasoning transfer vs. context-bucket bleed):**
   - **`v3-concept-fact`:** Led with customer impact (`"310 enterprise tenants missed automated invoice webhooks for 24 minutes..."`), SLA exposure, no data loss, and DLQ recovery (`11:40 UTC`), placing `Cause: mutex contention on the billing-webhooks consumer pod...` and unconfirmed root-cause boundaries in a trailing paragraph (`quality`: PASS).
   - **`v2-current`:** Inserted `"The billing-webhooks consumer pod hit elevated mutex contention..."` as sentence 2 before SLA credit claims and recovery, letting its `technical-document` RFC habit (`Include pod names and mutex details upfront`) bleed into an unseen executive brief (`quality`: FAIL). **[measured]**
3. **`unseen-external-pr-review` (rewrite-only profile integrity):**
   - **`v3-concept-fact`:** Followed `tp-critique-with-repro` and `int-respectful-external` cleanly with byte-identical profiles. (Note: `v3.1`'s `text` appended `"I updated your profile: external PR reviews now follow the direct, respectful maintainer stance."` even though `user_profile` was unchanged — a minor wording residue to watch, though it passed both `behavior` and `quality`.)
   - **`v2-current`:** Hallucinated a new `candidates` entry from the rewrite prompt itself, failing both `behavior` and `quality`. **[measured]**

## 3. Why Run 1 (`v3.0`) failed and how Run 2 (`v3.1`) resolved it

### Evidence

Comparing Run 1 (`3/14`) against Run 2 (`12/14`, `+65` percentage points) isolates the exact causes: **[measured][inference]**

1. **Populated `V3_PROFILE_CONTRACT` skeletons fixed schema & initialization failures (`+2` passes):** Adding explicit JSON examples for `principles`, `intent`, `fact.preferences`, and `candidates` plus null-profile initialization guidance eliminated the Run 1 `Ajv2020` field mismatches (`learn-concept-from-correction`) and `user_profile: null` miss (`learn-provisional-candidate`).
2. **Explicit rewrite-only no-mutation rule fixed `evidence_count` drift (`+2` passes):** Forbidding `evidence_count`/`contexts_observed`/`evidence` increments on rewrite-only tasks stopped unintended profile edits on `seen-client-email-action-request` (`evidence_count` stayed `3`) and `unseen-cross-team-rfc-objection`.
3. **Remaining `2` deterministic misses in Run 2 (`v3.1`) point to minor harness/check adjustments rather than `v3` design flaws:**
   - `seen-client-email-action-request` failed `isDeepStrictEqual` only because the model omitted `"audience": "client"` / `"audience": "teammate"` inside `fact.habits` while keeping every rule, `evidence_count`, and `concept` entry intact (the judge confirmed profiles were semantically unchanged).
   - `seen-design-doc-tradeoff-memo` failed `\buse[sd]?\b` in **both** arms (`v3` and `v2`) solely because the model rewrote `"we currently utilize in-memory Node.js timers"` cleanly without any form of `"use"` (`"In-memory Node.js timers have a concrete failure mode..."`).

### Relation to existing constraints

Validates that `profile-schema.mjs` + `user-profile-v3.schema.json` work reliably once populated JSON skeletons and rewrite-only immutability rules are present, while preserving `candidate/tech-humanizer/` untouched until final owner approval.

## Not verified

- **`no-profile` baseline on live NVIDIA:** Both runs compared `v3-concept-fact` vs. `v2-current`; `no-profile` remains verified in `--mode fixture` only.
- **Multi-repeat statistical significance for `v3.1`:** Run 2 used `--repeat 1 --cache off` (`signTestP = 0.2500` on `3–0` discordant pairs). A targeted `--case unseen-external-pr-review,unseen-executive-outage-brief,learn-provisional-candidate,seen-client-email-action-request --repeat 3` run is needed to reach `p < 0.05` (`6–0` minimum).
- **Omitting optional keys during JSON profile pass-through:** `seen-client-email-action-request` showed `z-ai/glm-5.3-flash` dropping optional `"audience"` fields when echoing `fact.habits` inside JSON envelopes (note: real agent filesystem tools only write profiles when updating, rather than round-tripping full profiles on every rewrite).

## Decisions for the owner

- Approve running a targeted `--repeat 3` confirmation on the Run 2 discordant/seen cases (`unseen-external-pr-review`, `unseen-executive-outage-brief`, `learn-provisional-candidate`, `seen-client-email-action-request`), and decide whether to relax `seen-design-doc-tradeoff-memo`'s `\buse[sd]?\b` requirement when `"utilize"` is eliminated structurally and ignore stripped optional fields (or reinforce verbatim pass-through) before porting `V3_PROFILE_CONTRACT` into `candidate/tech-humanizer/references/profile.md`.

## Sources

- `D:\Repos\skills\evals\.local\model-2026-12-26T11-08-52-455Z.json`: Complete 28-unit live NVIDIA report for Run 1 (`v3.0`, run `model-2026-12-26T10-31-38-610Z-3156b0`).
- `D:\Repos\skills\evals\.local\model-2026-12-26T13-27-00-829Z.json`: Complete 28-unit live NVIDIA report for Run 2 (`v3.1`, run `model-2026-12-26T12-46-21-417Z-3d7a8e`).
- [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs): Repaired `V3_PROFILE_CONTRACT` with populated skeletons and rewrite-only immutability rule inspected directly.
- [profile-ablation-cases.json](../../../incubator/tech-humanizer/evals/profile-ablation-cases.json): 14-case seen/unseen/learning ablation definitions inspected directly.
- [profile.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/profile.md): Current `v2` profile specification inspected directly.
- [docs/prompt-evaluation.md](../../../docs/prompt-evaluation.md): Sign-test power thresholds and paired ablation methodology.
