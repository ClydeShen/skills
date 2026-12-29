# Research: Designing a `concept + fact` profile schema for cross-occasion voice transfer

Date: 2026-12-26. Subject: How should `tech-humanizer` separate transferable reasoning, stance, and editorial principles (`concept`) from concrete surface rules and project vocabulary (`fact`) so learned user preferences transfer safely to unseen writing occasions without leaking channel-locked habits? Context: feeds Milestone M3 (`user-profile-v3.schema.json`, `project-profile-v3.schema.json`, `profile-schema.mjs`, and `profile-ablation-suite.mjs`) while keeping `candidate/tech-humanizer/` unmodified until ablation evidence is measured.

Confidence markers:

- **[official]**: read directly from the repository's own files or the cloned sample skills' `SKILL.md` and `references/` files.
- **[official · summary only]**: read from overview/documentation summaries without running the external script or tool.
- **[secondhand]**: referenced by an inspected skill rather than opened directly.
- **[inference]**: design synthesis or architectural judgment derived from the inspected artifacts.
- **[measured]**: verified by executing local schema compilation and fixture-mode evaluation commands on 2026-12-26.

## Overview

| Question                                                           | Recommendation                                                                                                                                                                                                                                                                     | Strength of evidence | Confidence            |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------- |
| 1. Why does `v2` fail on unseen occasions?                         | Split `concept` (`thinking_patterns`, `intent`, `principles` with `applies_when` and `carve_outs`) from `fact` (`preferences`, `habits`, `do_not_change`, `voice_samples`).                                                                                                        | medium               | [official][inference] |
| 2. What should `tech-humanizer` borrow from peer voice mechanisms? | Adopt `sepia`'s stance-first persona contract and explicit override/boundary clauses, `avoid-ai-writing`'s sample-safety & non-fabrication rules, and `humanizer-skill`'s project `banned_phrases` + context file.                                                                 | strong               | [official][inference] |
| 3. How should `concept` vs. `fact` precedence and learning work?   | Explicit `fact.preferences`/`do_not_change` and project `fact` win first; matched `concept` rules generalize across unseen occasions unless a `carve_out` blocks them; `fact.habits` stay locked to matching `context`/`audience`; `candidates` carry `kind: "concept" \| "fact"`. | medium               | [inference]           |
| 4. How should `v2` migrate to `v3`?                                | Map `v2` `global_voice` and `contexts` deterministically into `fact` and `candidates` with empty `concept` arrays rather than hallucinating `mechanism` or `applies_when` metadata.                                                                                                | strong               | [measured][inference] |

## 1. Limitations of the `v2` surface-rule schema

### Evidence

In `incubator/tech-humanizer/candidate/tech-humanizer/references/profile.md`, the `v2` user profile stores `global_voice` (`preferences`, `patterns`, `do_not_change`), four fixed `contexts` buckets (`business-document`, `technical-document`, `email`, `message`), and `candidates`. **[official]**

Inspecting `profile.md` shows two structural limits when a user encounters a writing occasion outside their previously observed channels: **[official][inference]**

1. **Context-trapped reasoning:** If a user repeatedly separates confirmed facts from unconfirmed hypotheses in `email` and `message`, `v2` either traps that rule inside `contexts.email` and `contexts.message` (so an unseen `technical-document` incident postmortem misses it) or promotes it to `global_voice.patterns` as a flat string without `applies_when` or `carve_outs`.
2. **Undifferentiated surface bleed:** `v2` stores surface mechanics ("Omit greetings in active teammate chat", "Keep teammate Slack messages under 2 sentences") alongside reasoning habits in the same `patterns` array shape (`{ rule, language, confidence, evidence_count, updated_at }`), giving no explicit `mechanism`, `reader_contract`, or `do_not_apply_when` guardrail to stop a terse chat habit from compressing a breaking-change notice or hardening an external PR review.

### Recommendation for the project

Introduce a `v3` user profile schema ([user-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/user-profile-v3.schema.json)) and `v2` project profile schema ([project-profile-v3.schema.json](../../../incubator/tech-humanizer/evals/schemas/project-profile-v3.schema.json)) compiled with Draft 2020-12 JSON Schema (`Ajv2020` strict mode). **[measured]**

- **`user_profile.concept`:**
  - `thinking_patterns`: `{ id, pattern, mechanism, applies_when, carve_outs?, confidence, evidence_count, contexts_observed, evidence, updated_at }`
  - `intent`: `{ id, stance, reader_contract, uncertainty_posture, applies_when?, carve_outs?, confidence, evidence_count?, evidence?, updated_at }`
  - `principles`: `{ id, principle, rationale, applies_when, do_not_apply_when?, derived_from_fact_ids?, confidence, evidence_count, contexts_observed?, evidence?, updated_at }`
- **`user_profile.fact`:**
  - `preferences`: explicit wording/punctuation choices (`scope`, `feature`, `confidence: "explicit"`).
  - `habits`: context- and audience-bound surface conventions (`context`, `audience`, `confidence`).
  - `do_not_change`: explicit preservation rules (`examples`, `scope`).
  - `voice_samples`: short sanitized style-only excerpts (`maxLength: 500`) with `source_note` and `extracted_features`.
- **`user_profile.candidates`:** provisional single-session observations tagged with `kind: "concept" | "fact"` and optional `proposed_layer` (`observation_count >= 1`, `evidence[]`).
- **Size caps:** schema-enforced `maxItems: 30` per `concept` array, `maxItems: 50` per `fact` array and `candidates` (`100` for project `terms` and `banned_phrases`). **[measured]**

### Relation to existing constraints

Preserves the repository private-path ban in `harness/repository.mjs` (`privatePath` rejects any tracked file named `profile.json`): all schema and fixture files use explicit non-private names (`user-profile-v3.schema.json`, `project-profile-v3.schema.json`, `profile-ablation-cases.json`). Candidate package `references/profile.md` remains unmodified until NVIDIA ablation results verify improvements.

## 2. Synthesis of peer voice and profile designs

### Evidence

Three cloned reference repositories supply complementary mechanisms inspected directly from source:

1. **`Nanako0129/sepia` (`c2d7c3d`):**
   - `skills/sepia/references/voices/PERSONA-TEMPLATE.md` models a writer's voice primarily in prose around **stance toward the reader** (`Who she is to the reader`), **first move** (`First move`), **warmth/judgment coupling**, **by-situation move order** (`By situation`), and **never/boundary rules** (`Never`, `Boundary`), explicitly avoiding numeric `k/n` quotas because measurement-driven personas read as a format rather than a voice. **[official]**
   - `skills/sepia/references/voice-skills.md` enforces two non-overridable invariants (`Two things never yield`): uniformity checks and `"Never invent specifics"`, and requires explicit `Rules this persona overrides` tables so voice habits do not silently overwrite safety or genre guardrails (`voice-skills.md`, `voices/registry.md`). **[official]**
2. **`conorbronsdon/avoid-ai-writing` (`31c6a9a`):**
   - `skills/avoid-ai-writing/SKILL.md` (`Personal voice in rewrite and edit`) restricts `--voice-profile PATH` / `--sample PATH` to evidence-backed habits and confirmed `"Never"` rules, forbids copying anecdotes, signature phrases, opinions, facts, or names from a sample, and treats short samples (<150 words) conservatively without inferring bans from absence. **[official]**
   - `skills/avoid-ai-writing/references/patterns.md` (`Voice profiles`) separates _context strictness_ from _persona voice_ and bounds every target by `"Never-inject"` guardrails so necessary uncertainty survives even a `blunt` voice. **[official]**
3. **`Aboudjem/humanizer-skill` (`0a5f1c8`):**
   - `skills/humanizer/SKILL.md`, `docs-site/docs/voice-profiles.md`, and `docs-site/docs/usage.md` pair five preset voices (`casual`, `professional`, `technical`, `warm`, `blunt`) with `--purpose` content-type overrides (`essay`, `email`, `marketing`, `technical`, `general`), an opt-in project-level `humanizer-context.md` carrying brand samples and **banned phrases**, and explicit restraint warnings on neutral/reference text. **[official]**

### Recommendation for the project

Synthesize these findings into the `concept + fact` split without importing preset personality labels or numeric rhythm targets: **[inference]**

- Capture `sepia`'s stance/first-move/by-situation model inside `user_profile.concept.intent` (`stance`, `reader_contract`, `uncertainty_posture`, `applies_when`, `carve_outs`) and `thinking_patterns` (`mechanism`, `applies_when`, `carve_outs`).
- Adopt `avoid-ai-writing`'s sample hygiene inside `fact.voice_samples`: cap excerpts at 500 characters, require `source_note`, and instruct the prompt contract never to copy sample anecdotes, opinions, or facts.
- Adopt `humanizer-skill`'s project-level banned-phrase and reference-sample guidance inside `project_profile.fact` (`banned_phrases` with optional `replacement` and `reason`, plus `reference_samples` scoped by `occasion`), paired with `project_profile.concept` (`audience_model` and `intent_principles`).

### Relation to existing constraints

Aligns with `candidate/tech-humanizer/SKILL.md` and `references/structure-and-weight.md#compare-force-and-fidelity`: uncertainty posture, safety caveats, and named actors remain non-overridable even when a user voice favors brevity.

## 3. Precedence, cross-occasion transfer, and learning rules

### Evidence

The `v3` precedence and learning contract is implemented in `V3_PROFILE_CONTRACT` and tested deterministically by `gradeProfileAblation` in [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs). **[official][measured]**

### Recommendation for the project

Resolve conflicts strictly in six tiers:

1. Current user instructions.
2. Explicit `fact.preferences` and `fact.do_not_change`.
3. Project `fact.terms`, `fact.banned_phrases`, `fact.local_preferences`, and project `concept.intent_principles`.
4. User `concept` (`intent`, `thinking_patterns`, `principles`) whenever `applies_when` matches the task and no `carve_outs` / `do_not_apply_when` clause excludes it — including on **unseen occasions** absent from `contexts_observed`.
5. User `fact.habits` **only** when `context` and `audience` match the current occasion (blocking cross-channel bleed of teammate-chat terseness or email greetings).
6. Channel defaults (`references/channel-style.md`).

For learning and promotion:

- **Explicit reasoning/stance correction:** save immediately with `confidence: "explicit"` in `concept.principles` (or `thinking_patterns` / `intent`) with `applies_when` and optional `do_not_apply_when`, alongside any concrete `fact` entry.
- **Single user-authored sample:** store one provisional entry in `candidates` with `kind: "concept" | "fact"` and `observation_count: 1`; never promote from a single sample.
- **Independent multi-observation promotion:** promote to `fact.habits` after three independent observations, or to `concept` when evidence spans `>= 2` contexts or states an explicit generalizable mechanism.
- **Boundary integrity:** never modify `user_profile` or `project_profile` from unknown-author drafts or one-off passage instructions.

### Relation to existing constraints

Extends `candidate/tech-humanizer/references/profile.md` learning guardrails while preserving backward compatibility with `assertions.cjs` (`unchanged_profiles`, `candidate_only`, `project_term` isolation).

## 4. Deterministic `v2` -> `v3` migration and offline verification

### Evidence

`migrateV2UserProfile(v2)` and `migrateV1ProjectProfile(v1)` in [profile-schema.mjs](../../../incubator/tech-humanizer/evals/profile-schema.mjs) convert legacy profiles deterministically, and `npm run eval -- --suite incubator/tech-humanizer/evals/profile-ablation-suite.mjs` executed 42/42 fixture units (14 cases × 3 arms: `v3-concept-fact`, `v2-current`, `no-profile`) cleanly offline on 2026-12-26. **[measured]**

### Recommendation for the project

- Migrate `v2.global_voice.preferences` -> `v3.fact.preferences`, `v2.global_voice.do_not_change` -> `v3.fact.do_not_change`, `v2.global_voice.patterns` and `v2.contexts.<ctx>.patterns` -> `v3.fact.habits` (preserving `context`, `audience`, `confidence`, `evidence_count`, `evidence`), and `v2.candidates` -> `v3.candidates` (`kind: "fact"`). Leave `v3.concept` arrays empty during deterministic migration instead of guessing `mechanism` or `applies_when` fields that `v2` did not capture.
- Migrate `v1` project `terms` and `local_preferences` into `project_profile.fact` with default `audience_model` and empty `intent_principles`.

### Relation to existing constraints

Every schema compiles under `Ajv2020({ allErrors: true, strict: true })`, all `.mjs` path resolution uses `fileURLToPath(new URL(...))`, and fixture execution makes zero external API calls and leaves `evals/.local/nvidia-rate.json` untouched.

## Not verified

- Real-model win/loss delta between `v3-concept-fact`, `v2-current`, and `no-profile` across the 14 ablation cases (scheduled for Milestone M5 via `npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/profile-ablation-suite.mjs --cache off`).
- Whether `summarizeProfileForPrompt` token overhead materially changes latency on `z-ai/glm-5.3-flash`.

## Decisions for the owner

- After Milestone M5 measures the NVIDIA ablation delta, decide whether to promote `user_profile` `v3` and `project_profile` `v2` into `incubator/tech-humanizer/candidate/tech-humanizer/references/profile.md` (and whether existing `~/.tech-humanizer/profile.json` users should auto-migrate on read).

## Sources

- `D:\Repos\skills\incubator\tech-humanizer\candidate\tech-humanizer\references\profile.md`: read in full (`v2` user profile and `v1` project profile specification).
- `D:\Repos\skills\incubator\tech-humanizer\candidate\tech-humanizer\SKILL.md`: read in full (rewrite, review, and learning contract).
- `D:\Repos\skills\incubator\tech-humanizer\candidate\tech-humanizer\references\structure-and-weight.md`: read in full (`Compare force and fidelity` rules).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\sepia\skills\sepia\references\voices\PERSONA-TEMPLATE.md`: read in full (persona structure and override boundary contract).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\sepia\skills\sepia\references\voice-skills.md`: read in full (voice composition order and non-overridable rules).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\sepia\skills\sepia\references\voices\registry.md`: read in full (opt-in registry and signature rules).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\avoid-ai-writing\skills\avoid-ai-writing\SKILL.md`: read in full (`Personal voice in rewrite and edit` and `Never inject these` guardrails).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\avoid-ai-writing\skills\avoid-ai-writing\references\patterns.md`: read voice profile definitions (`Voice profiles`).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\humanizer-skill\skills\humanizer\SKILL.md`: read in full (preset voices, `--purpose` layering, `humanizer-context.md` loading).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\humanizer-skill\docs-site\docs\voice-profiles.md`: read in full (voice profile and purpose preset tables).
- `C:\Users\Kuraido\.gemini\antigravity-cli\scratch\teamwork_tmp\8b9bf36b-9016-4d4a-b1af-7b3b1f1edc83\repos\humanizer-skill\docs-site\docs\usage.md`: read in full (`humanizer-context.md` project brand context usage).
