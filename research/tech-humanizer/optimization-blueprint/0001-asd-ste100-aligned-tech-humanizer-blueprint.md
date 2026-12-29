# Research: ASD-STE100-aligned optimization blueprint for Tech Humanizer

Date: 2026-12-26. Subject: How can `tech-humanizer` upgrade its occasion-dependent structure, structural/narrative optimization, user reasoning/voice mimicry, and selective sentence simplification using executable ASD-STE100-style instructions? Context: Gate 1 (`evaluation.md`) brought `candidate/tech-humanizer/` to 87/93 (94%) on the existing 31-case suite, yet comparative review of `Nanako0129/sepia`, `conorbronsdon/avoid-ai-writing`, and `Dodaios/ste80-humanizer` exposes four structural gaps that lexical AI-marker cleanup alone cannot close. This blueprint translates the three-layer framework in [0003](../intent-rhythm/0003-narrative-architecture-discourse-flow-and-surface-style.md) into concrete, future rule proposals mapped to `incubator/tech-humanizer/candidate/tech-humanizer/` without altering the frozen candidate package now.

Confidence markers:

- **[official]**: the relevant part of official docs, a specification, a skill's own instructions/references, or `knowledge/harness/document-writing-standards.md` was read.
- **[official · summary only]**: only an abstract or overview was read, or the page does not cover the detail.
- **[secondhand]**: a third-party description, such as a search result summary; not traced to a primary source.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: a recorded measurement from the cited repository evaluation or corpus note.

## Overview

| Question                                                                                 | Recommendation                                                                                                                                                                                                                                                           | Strength of evidence                                                    | Confidence                      |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------- |
| 1. How should structure adapt across writing occasions?                                  | Replace the four coarse `channel-style.md` formats with an eight-occasion router defining each occasion's mandatory lead slot, structural shape, slack allowance, and forbidden transforms.                                                                              | strong for human genre divergence; medium for routing tables            | [official][measured][inference] |
| 2. How should `tech-humanizer` optimize information organization beyond lexical markers? | Adopt a silent four-stage `Diagnose Structure & Claims -> Restructure Layers -> Surface Clean -> Fidelity Audit` workflow with open-loop closure, bare-list commitment audit, and foreground/background separation.                                                      | medium (grounded in `sepia` protocol and `0001`/`0002`)                 | [official][inference]           |
| 3. How should `concept + fact` profiles drive voice and reasoning mimicry?               | Split profiles into generalizable `concept` rules (`thinking_patterns`, `intent`, `principles` with `applies_when`/`carve_outs`) for unseen occasions and `fact` rules (`preferences`, `habits`, `do_not_change`, `voice_samples`, project terms) for surface mechanics. | medium for context-leakage failure modes; design unproven until ablated | [official][inference]           |
| 4. How should ASD-STE100 sentence simplification apply selectively?                      | Route sentences to `Strict STE`, `STE80 Structural`, or `Preserve-Intact` based on safety criticality, prose density, and structural intent rather than simplifying every sentence uniformly.                                                                            | strong against uniform chopping; medium for three-tier split            | [official][measured][inference] |
| 5. How do the proposals map to `candidate/tech-humanizer/`?                              | Map every executable rule cleanly to existing candidate files (`SKILL.md` and six `references/*.md` files) while keeping `candidate/tech-humanizer/` untouched until approved.                                                                                           | strong (verified against current file responsibilities)                 | [official][inference]           |

## Design rule for future candidate instructions

Per [document-writing-standards.md](../../../knowledge/harness/document-writing-standards.md) §2, agent operating procedures (`SKILL.md` and executable `references/`) are procedural text that agents execute sentence by sentence. Every proposed candidate rule below therefore follows ASD-STE100 procedural style:

- Numbered steps for ordered procedures.
- Condition before action (`If ..., <action>.`).
- Bare active imperatives (`Check ...`, `Move ...`, `Keep ...`).
- One rule or instruction per numbered sentence.
- Explicit carve-outs (`Do not apply this step when ...`) so rules never over-fire on protected structures. **[official][inference]**

## 1. Capability 1: Context-dependent structure across occasions

### Evidence

1. **Coarse 4-format routing in current `tech-humanizer`.** [SKILL.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md) step 1 classifies inputs into four buckets (`business document`, `technical document`, `email`, or `message`), while [channel-style.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/channel-style.md) lists nine informal sections without explicit structural contracts (mandatory lead slot, prose-vs-list rules, or forbidden transforms). Consequently, `structure-and-weight.md` applies one generic prose rule ("remove headings and two- or three-item bullet lists in short non-README prose") that must explicitly warn itself off flat reference lists. **[official]**
2. **Genre-first routing in `sepia` and tolerance matrices in `avoid-ai-writing`.** `sepia` (`c2d7c3d`, `SKILL.md` Routing) routes each document type (`release-notes`, `dev-replies`, `postmortems`, `tickets`, `tech-articles`, `journalism`, `fiction`) to dedicated structural rules before any surface edit. `avoid-ai-writing` (`31c6a9a`, `references/patterns.md` § Context profiles) uses a 29-row tolerance matrix across six contexts (`linkedin`, `blog`, `technical-blog`, `investor-email`, `docs`, `casual`), explicitly setting `Structure mode: skip` on fixed-skeleton `docs`, release notes, and `casual` chat. **[official]**
3. **Pre-2021 human corpus divergence ([0002](../intent-rhythm/0002-old-human-docs-vary-weight-and-break-simple-rules.md)).** Human technical genres diverge sharply in block length and rhythm: `bats-man` and `pipsi` keep flat reference blocks, `q-design` builds dense 34-word median reasoning blocks, and `linux-mgmt` / `npm-faq` alternate long setups with sharp 8-to-14-word verdicts. **[measured]**

### Recommendation for the project

Replace the coarse four-format classifier with an **Occasion Router** placed at the front of `channel-style.md` and invoked in `SKILL.md` step 1.

#### Occasion routing table (design specification)

| Occasion                              | Mandatory lead slot                                                   | Structural shape                                                                                                                            | Slack allowance                                                                             | Forbidden transforms (carve-outs)                                                                                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Incident Postmortem / RCA**         | Blast radius and current customer state, then absolute-time timeline  | Chronological timeline + causal chain + owned action items (`owner`, `due date`); keep confirmed facts separate from unconfirmed hypotheses | High for mechanism detail and wrong turns; zero for filler sections ("What went well: N/A") | Do not invent actors when passive voice hides an unknown cause; do not convert unconfirmed hypotheses into confirmed root causes; do not add moralizing lessons at the end unless the source states one |
| **Breaking-Change Release Note**      | Breaking change, affected version, and required user migration step   | Short impact-ordered list or tight summary; artifacts (`#PR`, version, measured delta) attached to claims                                   | Low (patch notes stay 1–3 lines)                                                            | Do not narrate single changes as stories; do not delete vague non-duplicate items ("Improved reliability"); do not inflate patch notes                                                                  |
| **Procedure / Runbook**               | Scope/precondition and any `WARNING`/`CAUTION` risk before step 1     | Numbered imperative steps (`1.`, `2.`); separate descriptive notes from action steps                                                        | Low inside steps; moderate in separate background notes                                     | Do not put a warning after the step it governs; do not merge distinct actions into one chained step; do not drop condition prefixes                                                                     |
| **Design Doc / RFC**                  | Decision or contested tradeoff, plus explicit uncertainty/constraints | Problem/context -> options/tradeoffs -> decision; keep one concise cost note rather than multi-sentence pleonasms                           | High for technical mechanism and tradeoff prose                                             | Do not force fake "both-sides" balance when the source picks an option; do not compress substantive mechanism clauses into telegraphic bullets                                                          |
| **Client Status / Action Email**      | Decision, status, or explicit ask (with owner/deadline if given)      | Short plain paragraphs; use a clean table or `System: value` list for multi-system status mappings                                          | Moderate warmth (short greeting/closing if source or profile uses one)                      | Do not insert section headings or bold inline-header lists; do not replace a specific offer (e.g., setting up a call) with an empty sign-off; do not remove all greetings if user/context expects them  |
| **Team Chat**                         | Answer, status, or single concrete ask                                | 1–4 short direct lines; natural contractions and shorthand allowed                                                                          | High tolerance for fragments and informal register                                          | Do not add headings, formal transitions, or essay closings; do not inject bluntness into external/client threads                                                                                        |
| **Flat CLI / API / Config Reference** | Entry name or command signature                                       | Parallel, uniform entries or parameter table                                                                                                | Complete uniformity expected                                                                | Do not split, merge, reorder, or vary phrasing for "rhythm"; do not dramatize optional flags; elevate only explicit destructive/irreversible warnings                                                   |
| **Personal Essay / Talk Transcript**  | Speaker's opening concrete situation or thesis                        | Running prose preserving spoken cadence, callbacks, self-corrections, and personal asides                                                   | High (preserve uneven human rhythm and colloquialisms)                                      | Do not strip first-person reactions, humor, or deliberate refrains; do not chop narrative cadence into uniform STE sentences; strip only meta-filler ("that's a big deal")                              |

#### Proposed candidate rules (ASD-STE100 executable form)

1. Before you edit any sentence, classify the input into one occasion from the Occasion Routing Table.
2. If the input fits two occasions, select the occasion that matches the reader's primary next action.
3. Place the occasion's mandatory lead slot at the start of the text, directly under the title or greeting.
4. Keep the structural shape specified for the selected occasion.
5. Do not apply narrative rhythm changes to a Flat CLI / API / Config Reference.
6. Do not remove personal asides, callbacks, or spoken cadence from a Personal Essay / Talk Transcript.
7. If an input is an Incident Postmortem / RCA, isolate confirmed timeline facts from unconfirmed root causes before you list follow-up actions. **[inference]**

### Relation to existing constraints

Extends `channel-style.md` and `structure-and-weight.md` without breaking existing `cases.json` expectations (notice-first on `doc-pipsi-readme`, flat reference on `flat-reference-stays-flat`, prose merging on emails/talks).

## 2. Capability 2: Information organization and narrative structure optimization beyond lexical patterns

### Evidence

1. **Defect-first diagnosis beats single-pass paraphrasing.** `sepia` (`c2d7c3d`, `SKILL.md` Operations, `references/professional-pass.md`, `references/discourse-pass.md`) requires a two-stage defect-list-then-fix workflow because models that paraphrase without first auditing structure collapse onto surface word swaps and leave QUD sequences (_briefing -> justification -> consequences -> reflection_) intact. `sepia`'s `recreate` operation also extracts a bare list of facts and commitments before rewriting, then audits every commitment (qualification, negation, possibility vs necessity, frequency, precision, scope, causality) against the bare list (`KALIUTAU-2026` / `LIAO-2026` cited in `sepia`). **[official]**
2. **Thread and thesis checks in `avoid-ai-writing`.** `avoid-ai-writing` (`31c6a9a`, `references/patterns.md` § Structure mode) audits beat order, thesis restatement ("Treadmill effect"), open vs resolved threads, tangents, and named vs vague references. **[official]**
3. **Arrangement layers in [0003](../intent-rhythm/0003-narrative-architecture-discourse-flow-and-surface-style.md).** Layer 1 (`Narrative Architecture`) and Layer 2 (`Discourse Flow`) define open-loop closure, single-foreground-voice relief, given-before-new stress positioning, and build-peak-release contour. **[inference]**

### Recommendation for the project

Adopt a **silent four-stage execution order** in `SKILL.md` and `structure-and-weight.md` so structural diagnosis precedes wording edits, while keeping `Output` rule 1 ("Return only the rewritten text") intact—internal diagnosis stays silent unless the user requests Review mode.

#### Proposed candidate rules (ASD-STE100 executable form)

1. Read the complete source text before you change any word.
2. Build a silent list of all source facts, conditions, qualifiers, negations, named actors, numbers, status tokens, and open commitments (`bare commitment list`).
3. List all structural defects before you rewrite: buried notices, missing lead slots, competing imperatives in one section, open loops without closure, linear essay filler, and stacked dense blocks (`structural defect list`).
4. If the `structural defect list` is empty and no AI marker or surface habit appears, stop and return the source text verbatim.
5. Fix Layer 1 (`Narrative Architecture`) order first: move top notices, breaking changes, and mandatory lead slots to the front, and demote background explanations into trailing sentences, lists, or tables.
6. Fix Layer 2 (`Discourse Flow`) progression second:
   - Put the one foreground `peak` sentence (action, decision, or warning) first in its section, or directly after its prerequisite context.
   - Pair every question, `If` condition, or `To` goal with its answer inside the same paragraph or step block.
   - Close every open loop (promised step, introduced risk, undefined acronym) in the same section, or mark it explicitly as unresolved (`TBC`, `unknown`, owner/date).
   - If a paragraph holds two competing imperatives of equal strength, subordinate the secondary item as background or split the paragraph.
   - If consecutive blocks have identical length and identical sentence frames, demote supporting detail or insert a short confirming sentence or list after the dense block.
   - Put given context at the sentence start and place the new or decisive element at the sentence end when syntax permits.
7. Fix Layer 3 (`Surface Style`) wording third using the selective simplification tier (Capability 4) and `rewrite-playbook.md`.
8. Audit the assembled draft against the `bare commitment list`: verify that every fact, modality, scope adverb, negation, actor, condition order, and open commitment matches the source before you output the text. **[inference]**

### Relation to existing constraints

Preserves `SKILL.md` Output rule 1 (never expose scratchpad defect lists in Rewrite output) and reinforces `final-rubric.md` (`Force`, `Meaning`, `Structure`, `Convergence`).

## 3. Capability 3: User voice and reasoning mimicry via `concept + fact` profiles

### Evidence

1. **Limitation of `v2` surface/context-bucket profiles.** Current [profile.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/profile.md) stores `global_voice` (`preferences`, `patterns`, `do_not_change`) and four flat `contexts` buckets (`business-document`, `technical-document`, `email`, `message`). It does not separate _why_ an author organizes arguments a certain way (reasoning order, reader contract, uncertainty posture, and boundary conditions) from _what_ surface quirks belong only to a specific context (e.g., omitting greetings in teammate chat). **[official][inference]**
2. **Failure modes observed in external skills.** `avoid-ai-writing` (`31c6a9a`, `SKILL.md` Personal voice) notes that applying an unguarded sample or persona causes story/anecdote leakage or forces casual fragments onto technical text, and enforces strict `Never inject` rules against fabricated perspective. `Aboudjem/humanizer-skill` (`0a5f1c8`) introduces `humanizer-context.md` for banned phrases and project vocabulary, which current `tech-humanizer` lacks beyond preferred `terms`. **[official]**
3. **Need for unseen-occasion transfer without surface leakage.** When a user has prior observations only in `email` and `message`, a flat `v2` profile offers no transferable reasoning rule for an unseen `Incident Postmortem` or `External PR Review`, yet risks leaking `message` bluntness (e.g., omitted greetings) where it harms an external audience. **[inference]**

### Recommendation for the project

Define future `user_profile` (`version: 3`) and `project_profile` (`version: 2`) integration rules around a **`concept + fact` split**:

- **`concept` layer (transfers across unseen occasions):**
  - `thinking_patterns`: recurring reasoning order and explanatory mechanisms (with `applies_when` and `carve_outs`).
  - `intent`: authorial stance, reader contract, and uncertainty posture.
  - `principles`: distilled editorial rules derived from repeated corrections (`derived_from_fact_ids`, `applies_when`, `do_not_apply_when`).
  - Project `concept`: `audience_model` (`primary_readers`, `assumed_knowledge`, `communication_goal`) and `intent_principles`.
- **`fact` layer (governs surface wording and protected habits):**
  - `preferences` (explicit rules), `habits` (context/audience-scoped observations), `do_not_change` (protected quirks), `voice_samples` (short sanitized style-only excerpts—never anecdotes or facts to copy), and `candidates` (unpromoted single observations).
  - Project `fact`: `terms`, `banned_phrases` (adapted from `humanizer-skill`), `local_preferences`, and `reference_samples`.

#### Proposed candidate rules (ASD-STE100 executable form)

1. Before you rewrite, read the `concept` and `fact` sections of `user_profile` and `project_profile`.
2. Resolve rule conflicts in this strict order:
   1. Current user instructions;
   2. User `fact.do_not_change` and matching `fact.preferences`;
   3. Project `fact.terms`, `fact.banned_phrases`, and `project.concept.intent_principles`;
   4. User `concept.principles`, `concept.thinking_patterns`, and `concept.intent` whose `applies_when` matches the target occasion;
   5. Context-matched `fact.habits` and `fact.voice_samples`;
   6. Occasion defaults from `channel-style.md`.
3. If the target occasion is unseen in `fact.habits`, apply matching `concept.thinking_patterns`, `concept.intent`, and `concept.principles` to structure Layer 1 and Layer 2.
4. Before you apply any `concept` rule or `fact.habit`, check its `carve_outs` and `do_not_apply_when` conditions.
5. If a `carve_out` matches the current audience or risk level, skip that rule and keep the occasion default.
6. Do not copy `fact.habits` locked to one context (for example, `message` with `teammate`) into a different audience (for example, an external contributor PR review or client email).
7. Use `fact.voice_samples` only to match sentence cadence, punctuation, and plain wording; never copy facts, anecdotes, or opinions from a sample into the target text.
8. When a user corrects reasoning order, stance, or uncertainty handling outside the draft, record a provisional or explicit `concept` entry with `applies_when` and `carve_outs` alongside any concrete `fact` rule.
9. Never create or promote `concept` or `fact` entries from the draft text being rewritten, even if the user claims authorship of that draft. **[inference]**

### Relation to existing constraints

Aligns directly with the R3 `v3` JSON Schema design (`user-profile-v3.schema.json` and `project-profile-v3.schema.json`), preserving `tech-humanizer`'s existing `candidates` promotion gate and `draft-contamination` guard.

## 4. Capability 4: Selective ASD-STE100 sentence simplification differentiated by structure

### Evidence

1. **Why uniform STE fails prose diversity.** `ste80-humanizer` (`cec946b`, `SKILL.md` & `references/ste80-rules.md`, `references/strict-mode.md`) explicitly distinguishes **Strict mode** (20/25-word hard caps, approved words only, no contractions, `check`/`test` nouns only, `WARNING`/`CAUTION` rules) from **80% default** (a few words over 25 allowed, contractions in casual text, plain common words) and **exclusions** (never run Pass 2 STE on fiction, speeches, jokes, brand copy, or personal voice, because "a row of eight-word sentences sounds like a robot too"). **[official]**
2. **Pre-2021 human sentence variation ([0002](../intent-rhythm/0002-old-human-docs-vary-weight-and-break-simple-rules.md)).** Natural human technical prose includes 6.9% sentences over 30 words (up to 78 words) carrying clean clause chains alongside 13.2% 1-to-5-word sentences. Only 1% contain two or more parenthetical insertions. Enforcing a uniform 20-word cap on explanatory prose destroys natural pacing. **[measured]**
3. **Current `tech-humanizer` binary trigger.** Currently, [asd-ste100.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/asd-ste100.md) triggers only when the user explicitly requests ASD-STE100 or a project spec requires it; otherwise `structure-and-weight.md` handles overloaded sentences ad hoc without a structured `STE80 Structural` middle tier. **[official]**

### Recommendation for the project

Replace the binary STE switch with a **Three-Tier Selective Simplification Selector** in `asd-ste100.md` and `structure-and-weight.md`. Select the tier per structural unit (section or paragraph), not blindly for the whole document: a single runbook can hold `Strict STE` procedural steps alongside `STE80 Structural` background notes, while keeping CLI option tables in `Preserve-Intact`.

#### Three-tier simplification selector

| Tier                   | Trigger condition                                                                                                                                                                                        | Executable rules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Explicit carve-outs                                                                                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`Strict STE`**       | User requests ASD-STE100/STE, project rule requires it, OR block is a safety-critical / destructive procedure (`WARNING`/`CAUTION`, data loss, auth/key rotation, irreversible rollout)                  | 1. Format steps as a numbered vertical list (`1.`, `2.`).<br>2. Put `WARNING` or `CAUTION` plus risk before the protected step.<br>3. Put the governing condition before the command (`If X, do Y.`).<br>4. Write one instruction per sentence in active imperative.<br>5. Keep procedural sentences <=20 words and notes <=25 words.<br>6. Use one consistent term per concept and <=3 nouns per stack.<br>7. Prefix `ASD-STE100-inspired` on one line above the output when explicitly requested (unless full official compliance was verified).                              | Do not apply to explanatory background outside procedures unless full-document Strict STE was requested; do not drop articles, `that`, or safety conditions; never invent steps or warnings not in the source.         |
| **`STE80 Structural`** | Default for bloated AI prose, overloaded explanations (>25 words with stacked subordinators or >=2 insertions), hidden actors, nominalizations (`perform an installation of`), or dangling `-ing` riders | 1. Split sentences with two or more unrelated ideas or two or more insertions into clear clauses or short sentences.<br>2. Keep subject and finite verb close together.<br>3. Move action out of nominalizations into direct verbs (`decide`, not `make a decision`).<br>4. Use active voice whenever the source names the actor.<br>5. Standardize repeated technical terms instead of cycling synonyms.<br>6. Keep simple connectors (`because`, `so`, `but`, `if`, `when`), articles, contractions (if casual/profile), and necessary modality (`may`, `should`, `usually`). | Do not enforce a 20-word ceiling on clean clause chains that read naturally; do not equalize sentence lengths across a paragraph; do not force passive mechanism descriptions into active voice by inventing an actor. |
| **`Preserve-Intact`**  | Flat CLI/API/config reference entries, tables, quoted material, code blocks, clean human baselines (passing `SKILL.md` step 4), spoken transcripts, or personal voice passages                           | 1. Keep source sentence geometry, deliberate repetition/refrains, and rough edges.<br>2. Fix only genuine comprehension hazards (ambiguous `A = B = C` chains, distant unclear pronoun antecedents, leaked tokens/placeholders) and explicit AI residue.                                                                                                                                                                                                                                                                                                                        | Never chop natural human sentences into uniform 12-word bursts; never replace informal human phrasing (`is able to`, `makes use of`) when no marker cluster or defect is present.                                      |

#### Proposed candidate rules (ASD-STE100 executable form)

1. Assign each block of the document to `Strict STE`, `STE80 Structural`, or `Preserve-Intact` before you edit sentences.
2. If the user or project specification requires ASD-STE100, assign procedural and descriptive blocks to `Strict STE` and follow its seven rules.
3. If a block contains safety-critical or destructive steps (`WARNING`, `CAUTION`, irreversible data or access change), assign those steps to `Strict STE` even without an explicit STE request; omit the `ASD-STE100-inspired` header unless the user requested STE.
4. If a prose block is already human-clean per `SKILL.md` step 4, or is a flat reference list, quoted span, or personal transcript, assign it to `Preserve-Intact`.
5. Assign remaining bloated or multi-clause explanatory prose to `STE80 Structural`.
6. After simplifying a block, check adjacent sentence lengths; if three or more consecutive sentences share nearly identical length and structure without parallel reference purpose, combine or split one sentence to restore natural contour without adding filler. **[inference]**

### Relation to existing constraints

Preserves the exact `ASD-STE100-inspired` header contract on explicit STE requests (`asd-ste100-explicit` in `cases.json`) while closing the current gap where bloated non-STE technical prose receives only ad hoc sentence edits.

## 5. Target file mapping to `candidate/tech-humanizer/` (Blueprint only — no candidate edits now)

### Evidence

Current file responsibilities in `incubator/tech-humanizer/candidate/tech-humanizer/` are defined across `SKILL.md` and eight `references/*.md` files. Mapping each blueprint proposal to a single owning file satisfies `AGENTS.md` (one source of truth) and `knowledge/skill-design/skill-design-principles.md` §6 (load branch-specific rules conditionally). **[official]**

### Recommendation for the project

| Blueprint capability / rule set                                                                                                                                                                          | Future target file in `candidate/tech-humanizer/`                                                                                   | Planned change (unimplemented until R3/R4 & owner sign-off)                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silent 4-stage execution order (`Diagnose -> Restructure -> Clean -> Audit`), Occasion Router invocation, and three-tier simplification dispatch                                                         | [SKILL.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md)                                                     | Update `Rewrite` steps 1, 4, 7, 8, 9 to invoke the Occasion Router, silent `bare commitment list` + `structural defect list`, `concept + fact` precedence, and selective STE tiering; keep `Output` rules unchanged. |
| 8-Occasion Routing Table (lead slot, shape, slack, carve-outs)                                                                                                                                           | [references/channel-style.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/channel-style.md)               | Add the Occasion Routing Table at the top and align the existing format sections with the 8 occasions; retain concise Prefer/Avoid examples.                                                                         |
| Layer 1 (`Narrative Architecture`) and Layer 2 (`Discourse Flow`) operational checks (open-loop closure, foreground/background separation, QUD/given-new, ramp/rest, anti-flatness, importance-vs-force) | [references/structure-and-weight.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/structure-and-weight.md) | Reorder checks explicitly into macro-order -> section contour -> sentence geometry -> force/fidelity audit using plain ASD-STE100 imperatives (no music jargon).                                                     |
| `concept + fact` precedence, unseen-occasion transfer, `carve_outs`, anti-leakage rules, and `project.banned_phrases`                                                                                    | [references/profile.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/profile.md)                           | Update schema documentation and precedence rules from `v2` (`global_voice` + `contexts`) to `v3` (`concept` + `fact`), pending R3 ablation results.                                                                  |
| Three-tier Selective Simplification Selector (`Strict STE`, `STE80 Structural`, `Preserve-Intact`)                                                                                                       | [references/asd-ste100.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/asd-ste100.md)                     | Expand from explicit-only STE mode to the three-tier selector while preserving the exact `ASD-STE100-inspired` labeling boundary.                                                                                    |
| Bare-list commitment/modality audit patterns and surface transformation alignment                                                                                                                        | [references/rewrite-playbook.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/rewrite-playbook.md)         | Cross-reference `STE80 Structural` clause splitting and keep `Verbatim Preservation` intact.                                                                                                                         |
| Final verification gate                                                                                                                                                                                  | [references/final-rubric.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/references/final-rubric.md)                 | Add Occasion lead-slot check, open-loop closure check, and `concept` carve-out compliance to the final pass checklist.                                                                                               |

### Relation to existing constraints

Zero files inside `incubator/tech-humanizer/candidate/tech-humanizer/` are modified by this blueprint. Any future candidate edit must pass `npm run check`, `npm run skill:check`, `npm run eval:nvidia`, and `drift-suite.mjs` to ensure no regression against the 87/93 Gate 1 baseline.

## Not verified

- Empirical score impact of the four blueprint proposals on `tech-humanizer` against `cases.json` or blind opponent benchmarks (requires implementing and testing candidate changes after R3 and R4 baseline measurements complete).
- Whether adding `STE80 Structural` defaults improves readability without lowering pass rates on `human-text-returned-unchanged` or `post-*` colloquial/technical cases.
- Prompt-token overhead of an expanded 8-occasion table and `concept + fact` instructions in `z-ai/glm-5.3-flash`.

## Decisions for the owner

- Whether to promote `Strict STE` automatically on safety-critical/destructive runbook steps even when the user did not explicitly name ASD-STE100 (without adding the `ASD-STE100-inspired` header), or keep `Strict STE` strictly opt-in and rely on `STE80 Structural` + warning-first ordering by default.
- Which subset of blueprint changes to schedule for the next candidate iteration once the R3 `concept + fact` ablation and R4 paired blind A/B benchmark identify the highest-leverage gaps.

## Sources

- [0003-narrative-architecture-discourse-flow-and-surface-style.md](../intent-rhythm/0003-narrative-architecture-discourse-flow-and-surface-style.md): three-layer arrangement framework, weight tiers, and music-to-prose scope limits (read/authored in full).
- [0001-prose-rhythm-follows-intent-and-processing-load.md](../intent-rhythm/0001-prose-rhythm-follows-intent-and-processing-load.md) and [0002-old-human-docs-vary-weight-and-break-simple-rules.md](../intent-rhythm/0002-old-human-docs-vary-weight-and-break-simple-rules.md): cognitive/pragmatic evidence and pre-2021 corpus measurements (read in full).
- [knowledge/harness/document-writing-standards.md](../../../knowledge/harness/document-writing-standards.md): ASD-STE100 procedural standard (§2) and explanatory writing standard (§3) (read in full).
- [incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md](../../../incubator/tech-humanizer/candidate/tech-humanizer/SKILL.md) and `references/{structure-and-weight,asd-ste100,channel-style,rewrite-playbook,profile,final-rubric,ai-markers}.md`: frozen candidate baseline (read in full).
- [incubator/tech-humanizer/evaluation.md](../../../incubator/tech-humanizer/evaluation.md): Gate 1 NVIDIA baseline scores (read in full).
- `Nanako0129/sepia` (`c2d7c3d`): `skills/sepia/SKILL.md`, `references/{narrative-pass,discourse-pass,professional-pass,style-pass,rubric}.md`, and `references/domains/{postmortems,release-notes,dev-replies,tickets,tech-articles,journalism}.md` (read in full from local shallow clone).
- `conorbronsdon/avoid-ai-writing` (`31c6a9a`): `skills/avoid-ai-writing/SKILL.md` and `skills/avoid-ai-writing/references/patterns.md` (read from local shallow clone).
- `Dodaios/ste80-humanizer` (`cec946b`): `SKILL.md`, `references/{ste80-rules,strict-mode}.md` (read in full from local shallow clone).
