# Research: Fast, accurate mini-ontology construction methodologies for intent-modeling

Date: 2026-12-08. Subject: which methodologies enable fast, accurate, and maintainable construction of a lightweight mini-ontology for `intent-modeling` without adopting heavy OWL/graph-database tooling? Context: [INTENT.json](../../../knowledge/intent-model/INTENT.json) (v2) simplified v1 by removing OWL-style axioms to stay maintainable ([0004](./0004-intent-json-matches-selected-owl-results.md)), but lost checkable conflict detection and lacks a disciplined construction method. This note feeds the next iteration of [intent-modeling](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md) and [intent-format.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md).

Conclusion: [inference] Build `INTENT.json` using an **incremental, competency-question-driven, counterexample-tested** workflow that synthesizes four proven practices: (1) **Competency Questions (CQs)** and **eXtreme Design (XD)** micro-iterations to bound scope and prevent upfront over-modeling; (2) **GORE (KAOS/iStar 2.0)** primitives for goal vs. quality distinctions, negative trade-offs, and obstacles; (3) **DDD Bounded Contexts** and **Alloy's small-scope counterexamples** to sharpen boundaries with concrete cases instead of heavy axioms; and (4) **structured LLM prompting (CQ-by-CQ + participatory templates + closed-world JSON Schema checks)** paired with contrast checks to counter human automation bias. Keep `INTENT.json` small, closed-world validated, and skill-driven—no OWL engine or graph database.

Confidence markers:

- **[official]**: the relevant part of official docs, a specification, or a repository file was read directly.
- **[official · summary only]**: only an abstract, overview, or search-indexed summary of the official paper or specification was read.
- **[secondhand]**: a third-party description not traced directly to primary full text.
- **[inference]**: the author's judgment or synthesis, with no direct experimental evidence in this repository.
- **[measured]**: a direct count or observation from files in this repository on 2026-12-08.

## Overview

| Question                                                         | Recommendation                                                                                                                                           | Strength of evidence                      | Confidence                |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------- |
| 1. What to distill from classic ontology engineering?            | Use Motivating Scenarios + Competency Questions (TOVE/101), NOR reuse (NeOn S2), and story-by-story micro-patterns (XD)                                  | strong (foundational consensus)           | [official · summary only] |
| 2. What to borrow from software & requirements engineering?      | Borrow KAOS obstacles, iStar 2.0 Goal/Quality/Actor + negative trade-offs, DDD Bounded Contexts, and Alloy small-scope counterexamples                   | strong (mature SE methods)                | [official · summary only] |
| 3. How to construct mini-ontologies fast & accurately with LLMs? | Use participatory prompt templates + Memoryless CQbyCQ / metacognitive loops, closed-world JSON Schema checks, and mandatory counterexample review       | medium (recent 2024–2025 studies)         | [official · summary only] |
| 4. What gaps exist in current `INTENT.json` & `intent-modeling`? | Close schema drift (v1 vs v2), add CQs, trade-off/conflict links, boundary counterexamples, open-question markers, and contrast checks before `endorsed` | strong for repo gaps; untested for impact | [measured] / [inference]  |

---

## 1. Distilling classic ontology engineering for lightweight agent use

### Evidence

- **Motivating Scenarios and Competency Questions (Grüninger & Fox, 1995 — TOVE):** [official · summary only] Ontologies should be requirements-driven, never built in a vacuum [S1]. Construction starts from _motivating scenarios_ (concrete problems the current model cannot solve) and derives _informal Competency Questions (CQs)_—natural-language questions the ontology must answer. CQs bound scope (concepts that answer no CQ are excluded) and act as completeness/evaluation criteria [S1].
- **Ontology Development 101 (Noy & McGuinness, 2001):** [official · summary only] Distills construction into 7 iterative steps: (1) determine domain and scope via CQs, (2) consider reusing existing ontologies, (3) enumerate important terms, (4) define classes and hierarchy, (5) define properties/slots, (6) define slot facets/restrictions, (7) create instances [S2]. Crucially, CQs are used as a litmus test throughout iteration, and nouns/verbs in CQs directly expose the minimal classes and relations needed [S2].
- **NeOn Methodology (Suárez-Figueroa et al., 2012, 2015):** [official · summary only] Replaces linear waterfall ontology building with 9 reuse-centric scenarios [S3]. Two scenarios map directly to lightweight software repositories: **Scenario 2** (reusing and re-engineering _non-ontological resources_ such as glossaries, dictionaries, ADRs, and issue trackers) and **Scenario 7** (reusing Ontology Design Patterns) [S3].
- **eXtreme Design (XD) and Content Ontology Design Patterns (Presutti et al., 2009; Blomqvist et al., 2016):** [official · summary only] Adapts Agile/XP to ontology building: decompose requirements into small user stories and CQs, select/adapt minimal _Content Ontology Design Patterns (ODPs)_ per story, test each increment against its CQs, and refactor continuously [S4][S5].

### Recommendation for the project

[inference] Strip away FOL completeness proofs and heavy OWL taxonomies, and keep four lightweight mechanisms inside `intent-modeling`:

| Classic mechanism                           | Lightweight adaptation for `intent-modeling`                                                                                                         | What to drop                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **Motivating Scenarios & CQs** (TOVE / 101) | Require 3–7 concrete _decision questions_ (`competencyQuestions`) that `INTENT.json` must answer (e.g., "Does adding an implement skill fit scope?") | Formal FOL translation and completeness theorems |
| **Reuse NORs** (NeOn Scenario 2)            | Seed drafts from existing repo artifacts (`README.md`, `GLOSSARY.md`, ADRs, rejected issues) rather than blank-slate interviews                      | Multi-ontology network alignment & OWL imports   |
| **Incremental TDD** (eXtreme Design)        | Add one intent slice per motivating decision/epic, verify it answers its CQ, and prune unused entries                                                | Upfront comprehensive domain modeling            |
| **Content ODPs** (XD / NeOn S7)             | Use a fixed, tiny meta-pattern (Outcome, Scope, Constraint, Trade-off, Obstacle/Example) instead of letting each project invent ad-hoc classes       | External ODP catalogs and deep class hierarchies |

### Relation to existing constraints

- Fits [0002](./0002-an-intent-model-anchors-the-harness-skills.md) (no ontology service or graph database) and [INTENT.json](../../../knowledge/intent-model/INTENT.json) (`constraint-skill-led`: methodology delivered via skills, not mechanized tooling).
- Reinforces `intent-check.md`'s rule to rebuild a smaller `INTENT.json` when questions stay open across epics.

---

## 2. Bridges from software and requirements engineering

### Evidence

- **KAOS Goal-Oriented Requirements Engineering (van Lamsweerde, 2001; van Lamsweerde & Letier, 2000):** [official · summary only] Structures requirements as AND/OR goal refinement trees down to requirements assignable to a single agent [S6]. Introduces **obstacle analysis**—systematically identifying conditions that prevent a goal from being satisfied (analogous to fault trees) and deriving countermeasures or fallbacks to "de-idealize" naive goals [S6][S7].
- **iStar 2.0 (Dalpiaz, Franch, & Horkoff, 2016):** [official · summary only] Standardizes social/intentional modeling around a compact metamodel [S8]:
  - **Actors / Roles / Agents** (who holds intent or responsibility).
  - **Goal** (clear-cut desired state) vs. **Quality / Softgoal** (non-functional characteristic without binary satisfaction, e.g., usability, lower mental load) vs. **Task** (a way of doing something—a solution) vs. **Resource**.
  - **Contribution links** (both _positive_ and _negative_ impacts on qualities) and **Social Dependencies** (actor A depends on actor B for a dependum) [S8].
- **DDD Ubiquitous Language and Bounded Contexts (Evans, 2003; Fowler):** [official · summary only] A **Ubiquitous Language** enforces one unambiguous meaning per term across domain experts, docs, and code [S9]. A **Bounded Context** defines the explicit semantic fence within which a model applies; different contexts may define the same word differently, with **Context Maps** documenting translation across boundaries [S10].
- **Lightweight Formal Modeling — Alloy (Daniel Jackson):** [official · summary only] Trades full theorem proving for automated, bounded checking based on the **Small Scope Hypothesis**: most design flaws can be demonstrated by a small concrete counterexample (e.g., 2–4 objects) [S11]. Presenting a concrete counterexample exposes flawed assumptions far faster than inspecting abstract axioms [S11].

### Recommendation for the project

[inference] Bridge these four SE disciplines directly into `intent-modeling` without adding formal solvers:

1. **Distinguish Goals from Qualities (iStar 2.0):** Mark outcomes as either verifiable states (`goal`) or directional criteria (`quality`, e.g., "less mental load") so `judge.md` does not treat soft qualities as binary pass/fail.
2. **Model negative trade-offs, not just positive `supports` (iStar 2.0):** Add explicit tension/trade-off links (e.g., `balances` or `conflictsWith`) so an agent sees when optimizing one outcome threatens another.
3. **Elevate Obstacles and Small-Scope Counterexamples (KAOS + Alloy):** Instead of writing 28 OWL axioms (as in v1), attach 1–2 concrete **boundary cases** (a minimal valid case and a minimal counterexample/violation) to high-stakes constraints and outcomes. Agents and humans both judge concrete 2-entity counterexamples more reliably than abstract rules.
4. **Declare the Bounded Context (DDD):** Record what boundary `INTENT.json` governs (e.g., repository/product scope) and reference `GLOSSARY.md` terms by canonical name rather than duplicating definitions.

### Relation to existing constraints

- Directly honors [GLOSSARY.md](../../../GLOSSARY.md) as the single source of truth for vocabulary (Ubiquitous Language) while keeping `INTENT.json` focused on intentionality (outcomes, scope, constraints).
- Explains why [judge.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/judge.md) step 3.4 ("If every step succeeds, how could the outcome still fail? Which example would show the failure?") already works intuitively—it is informal KAOS obstacle analysis + Alloy counterexample generation—but its outputs are currently discarded after the chat turn.

---

## 3. Fast, accurate LLM-assisted mini-ontology construction

### Evidence

- **Conversational CQ elicitation — OntoChat & Participatory Prompting (Zhang et al., 2024):** [official · summary only] OntoChat (`arXiv:2403.05921`) uses an LLM to guide domain experts from natural-language user stories to CQs and preliminary ontology tests [S12]. Follow-up work on _Participatory Prompting_ (`arXiv:2408.15256`) found that domain experts naturally write brief, search-engine-style queries that produce poor ontology requirements; pre-defined structured prompt templates (for personas, goals, scenarios, sample data) significantly improved requirement quality [S13].
- **CQ-driven LLM generation — Memoryless CQbyCQ vs. Ontogenia (Lippolis, Saeedizade, Blomqvist et al., ESWC 2025, `arXiv:2503.05388`):** [official · summary only] Evaluated on 10 ontologies, 29 user stories, and 100 CQs [S14]:
  - **Memoryless CQbyCQ** processes one CQ at a time without accumulating prior context, cutting input context by ~60% and reducing distraction/hallucination from long history, though merging fragments requires explicit deduplication [S14].
  - **Ontogenia** uses iterative metacognitive prompting with reflection loops; paired with `o1-preview`, it achieved the highest quality and outperformed novice human ontology engineers, though early concept omissions can propagate into later steps [S14].
  - Common LLM error modes persisted: logical inconsistencies, mismanaged hierarchies/disjointness, and incorrect property domains/ranges [S14].
- **Human-in-the-loop verification and automation bias — OE-Assist (Saeedizade et al., 2025, `arXiv:2507.14552`):** [official · summary only] Across 1,393 CQs and a user study with 19 knowledge engineers, advanced reasoning models matched average human performance on automated CQ verification [S15]. Crucially, correct AI suggestions improved human accuracy and lowered difficulty, **but incorrect AI suggestions caused a notable drop in human performance** as engineers accepted confident AI errors [S15]. Related work (`arXiv:2606.24619`) highlights that ambiguous CQs themselves cause verification failures [S16].
- **Closed-world validation vs. open-world inference (W3C OWL 2 vs. W3C SHACL vs. JSON Schema):** [official · summary only] OWL uses the Open-World Assumption (OWA) for logical deduction—missing fields are _unknown_, not invalid [S17]. W3C SHACL (for RDF) and JSON Schema (for JSON) use the Closed-World Assumption (CWA) to enforce required fields, types, and structural integrity [S17][S18].

### Recommendation for the project

[inference] Design `intent-modeling`'s construction loop around four empirical lessons:

1. **Structured elicitation templates (Participatory Prompting):** Do not rely on open-ended user prompts to create `INTENT.json`. Drive `update.md` with a compact template: _motivating scenario -> 1–2 CQs -> candidate outcome/constraint -> concrete boundary counterexample_.
2. **Isolate per-CQ drafting, then run a dedicated merge/consistency pass (Memoryless CQbyCQ + Ontogenia):** When building or revising multiple entries, draft each entry against its source quote and CQ cleanly, then run a separate merge pass to deduplicate IDs, check `supports`/`conflictsWith` consistency, and verify every CQ is answerable.
3. **Counter automation bias before `endorsed` (OE-Assist):** Because humans readily rubber-stamp plausible AI phrasing, `update.md` should require presenting **one concrete counterexample or boundary contrast** ("Under this wording, X would be allowed and Y would be rejected—is that what you want?") before the intent owner endorses any agent-worded entry.
4. **Separate closed-world structural checks from open-world agent judgment (JSON Schema vs. OWL):** Validate `INTENT.json` structure (required fields, enum statuses, unique IDs, valid referential IDs, no dangling sources) with a closed-world JSON Schema / lightweight script, while keeping open-world semantic judgment (missing facts = `unknown`) in `judge.md`.

### Relation to existing constraints

- Aligns with [0003](./0003-structured-intent-data-also-needs-change-control.md) (discuss in natural language first, save as structured JSON, verify schema/references and external authority) and [0004](./0004-intent-json-matches-selected-owl-results.md) (keep OWL/CWA gap review distinct).

---

## 4. Gap analysis against current `INTENT.json` and `intent-modeling`

### Evidence (direct repository audit)

[measured] Direct inspection of [intent-format.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md), [INTENT.json](../../../knowledge/intent-model/INTENT.json), [SKILL.md](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md), [judge.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/judge.md), and [update.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/update.md) on 2026-12-08 shows:

- `INTENT.json` has `version: 2`, `id`, `title`, `updated`, `maturity`, `sources` (10), `outcomes` (8), `scope` (1), `constraints` (5), and 1 `supports` link (`outcome-stable-verification` -> `outcome-less-attention`).
- 11 of 14 entries (`outcomes` + `scope` + `constraints`) have `"reason": null`; only 3 entries record a `reason`.
- `intent-format.md` still documents `version: 1` and omits `id`, `title`, and `maturity`.
- `INTENT.json` v2 removed v1's axioms and `question-skill-boundary`, causing check V4 in [0004](./0004-intent-json-matches-selected-owl-results.md) ("Project checks need a skill during normal use") to lose structural conflict detection.

### Gap matrix

[inference] Comparing current `INTENT.json` and `intent-modeling` against Sections 1–3 reveals seven concrete gaps:

| #   | Gap in current `INTENT.json` / `intent-modeling`                 | Root cause / missing primitive                                                                                                     | Concrete failure mode                                                                                                                                                                                                                   | Recommended lightweight fix                                                                                                                                                                                  |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G1  | **Spec-vs-instance schema drift**                                | `intent-format.md` shows `version: 1` (no `id`, `title`, `maturity`); live `INTENT.json` uses `version: 2` with those fields       | Agents creating new `INTENT.json` files diverge from the repo's own live instance; no machine-checkable schema exists                                                                                                                   | Publish one `intent.schema.json` (JSON Schema) and sync `intent-format.md` to v2                                                                                                                             |
| G2  | **No Competency Questions (CQs)**                                | Neither `INTENT.json` nor `update.md` records the decision questions the model must answer                                         | Scope creeps or over-prunes without a regression test for whether `INTENT.json` still earns its keep                                                                                                                                    | Add optional `competencyQuestions` (3–7 concrete decision questions) to `INTENT.json` and check them in `intent-check.md`                                                                                    |
| G3  | **Positive-only links (`supports`), no tension/trade-off links** | Only `supports` exists; no negative/balancing relation (iStar 2.0)                                                                 | Tension between `outcome-less-attention` and `outcome-no-more-escapes` is buried in prose (`reason.text`) and invisible to graph traversal                                                                                              | Add optional `tensions` / `balances` link (`{ "with": "<id>", "note": "...", "status": "...", "basis": [...] }`)                                                                                             |
| G4  | **No Goal vs. Quality distinction or Constraint target**         | All outcomes share one flat shape; constraints have no `appliesTo` scope                                                           | Soft qualities ("less mental load") look identical to verifiable goals ("function is correct"); constraints cannot bind to specific project parts (causing V4 regression in [0004](./0004-intent-json-matches-selected-owl-results.md)) | Add optional `kind: "goal" \| "quality"` on outcomes and optional `appliesTo` (free-text or canonical glossary terms) on constraints                                                                         |
| G5  | **Boundary counterexamples & obstacles are ephemeral**           | `judge.md` (3.4) and `SKILL.md` (4.4) generate failure examples and edge cases, but `INTENT.json` cannot store them                | High-value edge cases ("what violates `constraint-lasting-parts`?") are rediscovered from scratch every session                                                                                                                         | Add optional `boundaries` (or `examples`: `{ "allows": "...", "rejects": "...", "basis": [...] }`) on constraints/scope items                                                                                |
| G6  | **Unresolved boundaries disappear from the file**                | v2 dropped `question-skill-boundary` with no replacement field; `intent-check.md` tracks open questions only in epic tracker lines | Fresh sessions without tracker access cannot see known open boundaries (e.g., where skills stop and lasting checks start)                                                                                                               | Add optional `openQuestions` (`id`, `text`, `decider`, `affects`)—matching [0003](./0003-structured-intent-data-also-needs-change-control.md)—kept strictly bounded by the two-epic cap in `intent-check.md` |
| G7  | **Automation-bias gap on `endorsed` entries**                    | `intent-format.md` allows `endorsed` via `general-agreement` summary without testing the boundary                                  | Owner agrees to fluent agent wording that hides a subtle scope or constraint mismatch (OE-Assist risk [S15])                                                                                                                            | Require `update.md` step 2 to present at least one concrete contrast/counterexample before marking an agent-worded entry `endorsed`                                                                          |

### Concrete recommendations for `intent-modeling`

[inference] Apply these changes incrementally without bloating `INTENT.json`:

1. **Unify the contract (`incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md`):** Align documentation to `version: 2`, add a companion JSON Schema for closed-world validation (unique IDs, valid `basis`/`supports`/`tensions` references, no `proposed` entries saved), and keep all new semantic fields (`competencyQuestions`, `kind`, `tensions`, `appliesTo`, `boundaries`, `openQuestions`, `glossary`) **optional** so minimal files stay tiny.
2. **Add a CQ-seeded, contrast-verified bootstrap path to `update.md`:**
   - Seed from existing NORs (`README.md`, `GLOSSARY.md`, ADRs, rejected issues) per NeOn Scenario 2.
   - Elicit 3–5 motivating CQs before drafting entries.
   - For every agent-proposed entry, show one concrete _allows / rejects_ boundary case (Alloy small-scope style) before asking the owner to endorse it.
   - Run a post-draft consistency pass verifying every CQ is answerable and every `basis` reference resolves.
3. **Wire `tensions`, `boundaries`, and `openQuestions` into `judge.md`:**
   - When judging work against an outcome, check both forward `supports` and any linked `tensions` (flagging when improving A risks B).
   - Compare proposed work directly against recorded `boundaries.rejects` examples before relying on free-form prose judgment.
   - Surface any `openQuestions` whose `affects` list touches the current work as `Unknown` rather than silently assuming an answer.
4. **Keep `GLOSSARY.md` authoritative for terms (DDD Bounded Context):** Add an optional top-level `glossary` path pointer (e.g., `"glossary": "GLOSSARY.md"`) and reference canonical glossary terms inside `meaning` and `appliesTo`, without duplicating definitions in `INTENT.json`.

### Relation to existing constraints

- Preserves every constraint in [INTENT.json](../../../knowledge/intent-model/INTENT.json): skill-led (`constraint-skill-led`), language-neutral (`constraint-language-neutral`), works without skills (`constraint-lasting-parts`), human-gated (`constraint-human-gates`).
- Keeps the file small and human-reviewable; does not reintroduce v1's 28 OWL axioms or require an OWL reasoner.
- Respects [0003](./0003-structured-intent-data-also-needs-change-control.md) (natural-language discussion first, structured record second) and [0004](./0004-intent-json-matches-selected-owl-results.md) (separate inference/conflict from gap review and suggestions).

---

## Not verified

- Full PDF/HTML text of the external papers [S1]–[S18]; claims from external sources rely on search-indexed summaries and abstracts (`[official · summary only]`).
- Whether adding `competencyQuestions`, `tensions`, `boundaries`, and `openQuestions` improves fresh-agent judgment accuracy or reduces owner effort in practice (requires the controlled fresh-agent trial proposed in [0004](./0004-intent-json-matches-selected-owl-results.md) and evaluation via `npm run eval:*`).
- Exact token overhead and maintenance cost of optional fields across multi-epic projects.

## Decisions for the owner

- **Schema evolution (v2 -> v2.1 / v3):** Approve adding optional `competencyQuestions`, `tensions`, `boundaries` (`allows`/`rejects`), `openQuestions`, and outcome `kind` (`goal` | `quality`) to `intent-format.md` and syncing `version: 2` metadata? Recommendation: **Yes, all optional**, so existing minimal files remain valid while high-stakes entries gain checkable boundaries.
- **Closed-world validator:** Add a lightweight JSON Schema check (for `INTENT.json` shape, unique IDs, and referential integrity) to `intent-modeling` or repository checks? Recommendation: **Yes, as a lightweight JSON Schema**—no OWL reasoner or graph DB.
- **Mandatory contrast before `endorsed`:** Require `update.md` to show at least one concrete _allows / rejects_ boundary case before the owner endorses an agent-worded entry? Recommendation: **Yes**, to counter automation bias observed in OE-Assist.

## Sources

External primary references (retrieved via web search summaries on 2026-12-08; full text not read):

- **[S1]** Grüninger, M., & Fox, M. S. (1995), _Methodology for the Design and Evaluation of Ontologies_ / _The Role of Competency Questions in Enterprise Engineering_ (TOVE Project, University of Toronto): motivating scenarios, informal/formal competency questions, and completeness criteria.
- **[S2]** Noy, N. F., & McGuinness, D. L. (2001), [Ontology Development 101: A Guide to Creating Your First Ontology](http://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html) (Stanford University): 7-step iterative methodology and CQs as scope control and litmus test.
- **[S3]** Suárez-Figueroa, M. C., Gómez-Pérez, A., & Fernández-López, M. (2015), _The NeOn Methodology Framework: A Scenario-Based Methodology for Ontology Development_, Applied Ontology, DOI [10.3233/AO-150145](https://doi.org/10.3233/AO-150145) (and Springer 2012 _Ontology Engineering in a Networked World_): 9 reuse-centric scenarios, including NOR reuse (Scenario 2) and ODP reuse (Scenario 7).
- **[S4]** Presutti, V., Daga, E., Gangemi, A., & Blomqvist, E. (2009), [eXtreme Design with Content Ontology Design Patterns](https://ceur-ws.org/Vol-516/paper_10.pdf) (WOP/ISWC 2009, CEUR Vol. 516): agile, story-driven, pattern-based ontology design.
- **[S5]** Blomqvist, E., Hammar, K., & Presutti, V. (2016), _Engineering Ontologies with Patterns — The eXtreme Design Methodology_, IOS Press, DOI [10.3233/978-1-61499-676-7-23](https://doi.org/10.3233/978-1-61499-676-7-23): comprehensive XD workflow with CQ testing and continuous refactoring.
- **[S6]** van Lamsweerde, A. (2001), _Goal-Oriented Requirements Engineering: A Guided Tour_, RE'01, DOI [10.1109/ISRE.2001.948567](https://doi.org/10.1109/ISRE.2001.948567): KAOS goal refinement, operationalization, and agent assignment.
- **[S7]** van Lamsweerde, A., & Letier, E. (2000), _Handling Obstacles in Goal-Oriented Requirements Engineering_, IEEE TSE 26(10), DOI [10.1109/32.879820](https://doi.org/10.1109/32.879820): systematic obstacle analysis and countermeasure derivation.
- **[S8]** Dalpiaz, F., Franch, X., & Horkoff, J. (2016), [iStar 2.0 Language Guide](https://arxiv.org/abs/1605.07767) (`arXiv:1605.07767`): actors/roles, goals vs. qualities (softgoals) vs. tasks, positive/negative contribution links, and social dependencies.
- **[S9]** Fowler, M., [UbiquitousLanguage](https://www.martinfowler.com/bliki/UbiquitousLanguage.html) (summarizing Eric Evans, _Domain-Driven Design_, 2003): shared unambiguous vocabulary across experts, docs, and code.
- **[S10]** Fowler, M., [BoundedContext](https://www.martinfowler.com/bliki/BoundedContext.html) (summarizing Eric Evans, _Domain-Driven Design_, 2003): explicit semantic boundaries and Context Maps.
- **[S11]** Jackson, D., [Alloy](https://alloytools.org/) / _Software Abstractions_ (MIT): lightweight formal modeling, Small Scope Hypothesis, and automated counterexample generation.
- **[S12]** Zhang, B.-H., Carriero, V. A., et al. (2024), [OntoChat: a Framework for Conversational Ontology Engineering using Language Models](https://arxiv.org/abs/2403.05921) (`arXiv:2403.05921`): LLM-guided user story and CQ elicitation, analysis, and testing.
- **[S13]** Zhang, B.-H., et al. (2024), [Improving Ontology Requirements Engineering with OntoChat and Participatory Prompting](https://arxiv.org/abs/2408.15256) (`arXiv:2408.15256`): structured prompt templates compensating for brief search-style human queries.
- **[S14]** Lippolis, A. S., Saeedizade, M. J., Blomqvist, E., et al. (2025), [Ontology Generation using Large Language Models](https://arxiv.org/abs/2503.05388) (`arXiv:2503.05388`, ESWC 2025): Memoryless CQbyCQ (~60% context reduction) vs. Ontogenia (metacognitive prompting) across 10 ontologies and 100 CQs.
- **[S15]** Saeedizade, M. J., Blomqvist, E., et al. (2025), [OE-Assist: Large Language Models for Ontology Evaluation](https://arxiv.org/abs/2507.14552) (`arXiv:2507.14552`): CQ verification benchmark (1,393 CQs) and 19-engineer user study demonstrating human vulnerability to incorrect AI suggestions.
- **[S16]** Saeedizade, M. J., et al. (2026), [When CQs Go Wrong: Challenges in CQ Verification with OE-Assist](https://arxiv.org/abs/2606.24619) (`arXiv:2606.24619`): linguistic ambiguity and pitfalls in CQ formulation and verification.
- **[S17]** W3C, [Shapes Constraint Language (SHACL)](https://www.w3.org/TR/shacl/) and [OWL 2 Primer](https://www.w3.org/TR/owl2-primer/): Closed-World validation (SHACL) vs. Open-World inference (OWL 2).
- **[S18]** IETF / JSON Schema, [JSON Schema Specification](https://json-schema.org/specification): closed-world structural validation for lightweight JSON models.

Repository files read directly on 2026-12-08:

- [INTENT.json](../../../knowledge/intent-model/INTENT.json), [intent-format.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md), [SKILL.md](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md), [judge.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/judge.md), [update.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/update.md), [intent-check.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/intent-check.md), [0003](./0003-structured-intent-data-also-needs-change-control.md), and [0004](./0004-intent-json-matches-selected-owl-results.md).
