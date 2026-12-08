# Research: Mini-ontology verification tools and per-scenario eval architecture for intent-modeling

Date: 2026-12-08. Subject: (1) how to separate and verify concept correctness vs. fact correctness in a lightweight JSON mini-ontology (`INTENT.json`), (2) which concrete verification tools exist and fit a lean Node.js skill repository, and (3) how evals should verify the reconstructed or updated model in every scenario. Context: [intent-modeling-principles.md](../../../knowledge/intent-model/intent-modeling-principles.md) mandates a lean, skill-led `INTENT.json` without heavy ontology servers; [0011](./0011-fast-accurate-mini-ontology-construction-methodologies.md) covered construction and [0012](./0012-ontology-feedback-loops-and-staleness-maintenance.md) covered feedback loops and staleness. This note defines the verification and eval-grading layer for [roundtrip-suite.mjs](../../../incubator/intent-modeling/evals/roundtrip-suite.mjs) (Track A) and future maintenance/multi-turn evals (Tracks B/C/D).

Conclusion: [inference] No single tool proves a mini-ontology "correct" because ontology quality spans four orthogonal layers—**syntactic/structural shape**, **logical consistency**, **conceptual soundness**, and **empirical source grounding**. For a lean Node.js skill repository, keep the **skill runtime** at zero new external dependencies (`Ajv2020` from the already-installed `ajv` `8.20.0` plus a pure-JS graph/provenance checker modeled on `intent-check.mjs`), keep heavy OWL/Alloy tools out of the skill and optional in research-only scripts, and upgrade the **eval harness** (`roundtrip-suite.mjs` and future Track B/C/D suites) to grade every generated or edited model across three automated layers: (1) closed-world JSON Schema + graph invariants, (2) behavioral Competency Question / entailment / boundary-contrast probes, and (3) atomic claim grounding against the source narrative to catch hallucinated facts, missing concepts, and provenance inflation.

Confidence markers:

- **[official]**: the relevant part of an official specification, repository file, or primary doc was read directly.
- **[official · summary only]**: only a search-indexed summary or abstract of the official spec, repo README, or paper was read.
- **[secondhand]**: a third-party or indirect summary not traced to the primary page text.
- **[inference]**: the author's architectural synthesis or judgment, not directly tested in this repository.
- **[measured]**: a direct observation from files or commands in this repository on 2026-12-08.

## Overview

| Question                                                                 | Recommendation                                                                                                                                                | Strength of evidence                     | Confidence                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------- |
| 1. How to ensure concept vs. fact correctness in a mini-ontology?        | Separate verification into four layers: syntactic/structural (closed-world), logical consistency, conceptual soundness, and empirical source/fact grounding   | strong (Vrandečić / Gangemi / NLI lit.)  | [official · summary only]              |
| 2. Which verification tools fit a lean JS skill vs. heavy OWL stacks?    | Use `Ajv2020` (`ajv` already in `package.json`) + pure-JS graph/invariant checks; reserve SHACL, LinkML, CUE, ROBOT, OOPS!, and Alloy for reference/heavy use | strong (repo deps + official tool docs)  | [measured] / [official · summary only] |
| 3. How should evals verify the generated/edited model in every scenario? | Run a 3-layer per-scenario verifier: (1) schema + DAG/provenance invariants, (2) CQ/entailment/boundary probes, (3) atomic grounding + provenance honesty     | medium-strong (repo audit + NLI/KG lit.) | [measured] / [inference]               |

---

## 1. Separating concept correctness from fact correctness

### Evidence

- **Multi-layer ontology evaluation taxonomies (Gómez-Pérez 2004; Gangemi et al. 2005/2006; Vrandečić 2009):** [official · summary only] Foundational evaluation frameworks divide ontology quality into independent layers rather than one pass/fail check [S1][S2][S3]:
  - **Syntactic & lexical:** conformance to representation grammar and naming rules.
  - **Structural:** graph topology (cycles, orphan nodes, density, reachability).
  - **Semantic / logical:** absence of unsatisfiable classes or contradictions under formal axioms (consistency and conciseness).
  - **Conceptual / ontological:** whether classes and properties reflect intended domain distinctions rather than `is-a` misuse (e.g., OntoClean metaproperties [S4]).
  - **Functional / task-based & data grounding:** whether the ontology answers its intended Competency Questions (recall/precision) and whether asserted claims correspond to source evidence.
- **Closed-world vs. open-world semantics (W3C OWL 2 vs. W3C SHACL vs. JSON Schema):** [official] / [official · summary only] As shown in [0004](./0004-intent-json-matches-selected-owl-results.md), OWL 2 operates under the Open-World Assumption (OWA): missing fields are _unknown_, not invalid, and different IDs are not assumed distinct unless declared. By contrast, JSON Schema 2020-12 and W3C SHACL (`sh:closed true`) enforce Closed-World Assumption (CWA) constraints over required properties, types, and disallowed keys [S5][S6].
- **OntoClean conceptual soundness (Guarino & Welty 2002):** [official · summary only] Evaluates taxonomic/conceptual structure via four formal metaproperties: **Rigidity** ($+R/-R$, essential vs. temporary roles), **Identity** ($+I/-I$), **Unity** ($+U/-U$), and **Dependence** ($+D/-D$) [S4]. In an intent model, this explains why mixing an essential desired state (`Outcome`) with an implementation choice (`Solution`/`Task`) or conflating a binary `Goal` with a directional `Quality` produces unsound categories even when the JSON parses cleanly (also noted via iStar 2.0 in [0011](./0011-fast-accurate-mini-ontology-construction-methodologies.md)).
- **Atomic factual grounding and KG hallucination detection (FActScore 2023; MiniCheck 2024; GraphEval 2024):** [official · summary only] Holistic scoring hides localized fabrications [S7][S8][S9]. **FActScore** (`arXiv:2305.14251`) decomposes output into atomic facts and computes the fraction supported by a trusted source [S7]. **MiniCheck** (`arXiv:2404.10774`) frames document-grounded claim verification as efficient binary NLI entailment [S8]. **GraphEval** (`arXiv:2407.10793`) translates claims into explicit Subject-Predicate-Object triples and pairs graph structure with NLI entailment to isolate unsupported or contradicting relations [S9].

### Recommendation for the project

[inference] Treat `INTENT.json` verification as four distinct checks that **must not be collapsed into one**:

| Dimension               | What it covers in `INTENT.json`                                                                                                  | Correctness question                                                                                       | Primary verification mode                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **1. Structural**       | JSON syntax, v2 fields, ID uniqueness, valid `basis`/`supports`/`retired` refs, `supports` DAG (no self-loops or cycles)         | Is the artifact well-formed and referentially closed?                                                      | Deterministic (`Ajv2020` + JS graph checker)         |
| **2. Logical**          | Non-contradiction across constraints, `supports` transitivity, `boundaries.allows` vs. `boundaries.rejects` disjointness         | Can all rules and links hold together without contradiction, and do expected entailments follow?           | Behavioral probes (and optional offline OWL/Alloy)   |
| **3. Conceptual**       | Outcome vs. solution separation, goal vs. quality, scope vs. deferral, non-overlapping IDs (OOPS! `P02` synonyms, `P04` orphans) | Are the model's categories and boundaries sharp and useful for decisions?                                  | Competency Questions + contrast checks + OOPS! rules |
| **4. Empirical / Fact** | Every `source`, `meaning`, `reason`, and `supports` link matches the owner's actual words/evidence with honest `status`          | Are all asserted facts entailed by the source narrative, and are unstated claims marked `proposed`/`null`? | Atomic triple/claim grounding + provenance audit     |

### Relation to existing constraints

- Directly honors [0003](./0003-structured-intent-data-also-needs-change-control.md) ("A program can check" vs. "A program cannot establish") and [0004](./0004-intent-json-matches-selected-owl-results.md) (consistent models can still misstate owner intent).
- Complements [0011](./0011-fast-accurate-mini-ontology-construction-methodologies.md) (CQs, boundaries, iStar/KAOS) and [0012](./0012-ontology-feedback-loops-and-staleness-maintenance.md) (tombstones and `intent-check.mjs`).

---

## 2. Concrete ontology verification tools and minimal JS stack fit

### Evidence

- **Repository baseline (`package.json`):** [measured] `D:\Repos\skills\package.json` runs Node `>=24.0.0 <25` and already includes `"ajv": "8.20.0"` in `devDependencies`, with `node_modules/ajv/dist/2020.js` present on disk. No Python, Java, RDF, or Go toolchain is required by the harness.
- **JSON Schema 2020-12 + `Ajv2020`:** [official · summary only] `Ajv` defaults to Draft-07; Draft 2020-12 (`unevaluatedProperties`, `prefixItems`, `$dynamicRef`) requires `import Ajv2020 from 'ajv/dist/2020'` [S10]. JSON Schema enforces tree-local closed-world types, enums, and `uniqueItems` on arrays, **but cannot cross-reference IDs across sibling arrays** (e.g., checking that `supports[].outcome` exists in `outcomes[].id`, or that `supports` is acyclic) [S6][S10].
- **W3C SHACL (`shacl-engine`, `rdf-validate-shacl`, `pySHACL`):** [official · summary only] W3C SHACL validates RDF graphs under closed-world shapes (`sh:closed true`, `sh:ignoredProperties`, cardinality, and SHACL-SPARQL rules) [S5]. In JS, `rdf-ext/shacl-engine` (high-performance RDF/JS validator supporting SHACL Core and SPARQL constraints) and `zazuko/rdf-validate-shacl` (pure JS/TS RDF/JS stack, no SHACL-SPARQL) require converting JSON to RDF/JS quads [S11][S12]. `RDFLib/pySHACL` supports SHACL Core, SHACL-SPARQL, SHACL-JS, and RDFS/OWL pre-inference, but requires Python + `rdflib` [S13].
- **LinkML (`linkml-validate`) and CUE:** [official · summary only] LinkML models schemas in YAML, validates instances via `linkml-validate` (`linkml.validator`), and can compile to JSON Schema or SHACL, but its runtime validator is Python-based [S14]. CUE (`cuelang.org`) unifies types, values, and closedness (`#Definition`, `close()`, pattern constraints) with single-binary speed, but introduces a Go CLI/DSL outside the Node.js skill stack [S15].
- **Alloy 6 (`alloytools.org`):** [official · summary only] Translates declarative relational + LTL models into SAT problems (via Kodkod) to find concrete **bounded counterexamples** under the Small Scope Hypothesis [S16]. Requires the JVM/Alloy binary and manual translation from `INTENT.json` into Alloy signatures.
- **OBO `ROBOT`, HermiT / ELK, OOPS!, and OntoClean:** [official · summary only] `ROBOT` (`robot.obolibrary.org`, JVM/Java) automates OWL workflows: `robot reason` runs ELK (OWL 2 EL) or HermiT (OWL 2 DL) to detect unsatisfiable classes and materialize subsumption; `robot report` emits `ERROR`/`WARN`/`INFO` QC tables; `robot verify` runs custom SPARQL `SELECT` policy assertions [S17]. **OOPS!** scans OWL/RDF ontologies against an empirical pitfall catalog (`Critical`/`Important`/`Minor`, e.g., `P02` synonym classes, `P04` unconnected elements, `P07` merged concepts, `P22` mixed naming) via web service or Docker [S18]. **OntoClean** is a conceptual tagging method (`+R/+I/+U/+D`), not a standalone JSON parser [S4].

### Tool comparison matrix

| Tool / Method                                         | What it verifies                                                                                                       | What it CANNOT verify                                                                                             | Runtime weight                          | Fit for lean `INTENT.json` skill & evals                                                                                                                                                    |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **JSON Schema 2020-12 + `Ajv2020`** (`ajv@8.20.0`)    | Tree shape, required fields, enums, date/ID regexes, `unevaluatedProperties: false`, local array types                 | Cross-array ID resolution (`basis`, `supports`), cycles, orphan nodes, semantic contradictions, source factuality | **Zero new deps** (already in repo)     | **Core**: use in evals (and optional `intent-check.mjs`) for contract validation                                                                                                            |
| **Pure-JS Graph & Provenance Checker**                | Cross-ID integrity, `retired` non-reuse, `supports` DAG/cycles, provenance rules (`owner` vs `stated`), orphan sources | Implicit logical entailments outside explicit rules, synonym overlap, narrative factuality                        | **Zero deps** (<150 LOC Node ESM)       | **Core**: best fit for both skill-optional `intent-check.mjs` and Eval Layer 1                                                                                                              |
| **W3C SHACL (`shacl-engine` / `rdf-validate-shacl`)** | Closed-world RDF graph shapes, path constraints, cross-node cardinality (`shacl-engine` adds SPARQL)                   | Requires JSON->RDF mapping (`@context`/quads); cannot judge narrative grounding or unmodeled intent               | **Medium** (RDF/JS deps + JSON-LD glue) | **Skip for now**: overkill for 15–30 node JSON; reconsider only if `INTENT.json` becomes multi-graph RDF                                                                                    |
| **`pySHACL` / `LinkML` (`linkml-validate`)**          | Rich schema-to-JSON-Schema/SHACL generation, RDFS/OWL pre-inference (`pySHACL`), Python validation                     | Introduces Python runtime into a Node.js skill repo; still cannot verify owner ground truth                       | **Heavy for Node repo** (Python env)    | **Skip**: conflicts with language-neutral / zero-bloat Node harness                                                                                                                         |
| **CUE** (`cuelang.org`)                               | Closed structs (`#Def`), unification conflicts, default/constraint merging                                             | Graph cycle analysis, semantic entailment, source grounding; adds Go CLI binary                                   | **Medium** (external Go binary)         | **Skip**: `Ajv2020` + JS already covers CUE's schema role without a new toolchain                                                                                                           |
| **Alloy 6** (`alloytools.org`)                        | Small-scope bounded counterexamples for state/boundary assertions (e.g., gate/dependency invariants)                   | Automatic ingestion of prose/JSON without translation; empirical accuracy                                         | **Heavy** (JVM + SAT solver + `.als`)   | **Offline design oracle only**: borrow the _pattern_ (tiny `allows`/`rejects` cases), not the JVM binary                                                                                    |
| **OBO `ROBOT` (`reason` / `report` / `verify`)**      | OWL 2 DL/EL consistency (HermiT/ELK), metadata QC (`report`), SPARQL policy queries (`verify`)                         | Closed-world missing-field checks (under OWA), narrative factuality; needs OWL/RDF translation                    | **Very heavy** (JVM + OWLAPI)           | **Research reference only**: same role as `owlrl` in [0004](./0004-intent-json-matches-selected-owl-results.md)                                                                             |
| **OOPS! Pitfall Scanner**                             | Structural/functional/usability anti-patterns (`P02`, `P04`, `P07`, `P22`) on OWL/RDF                                  | Domain truth, provenance honesty, non-OWL JSON models                                                             | **Heavy** (OWL/Docker or web API)       | **Borrow rules only**: encode `P04` (unconnected) & `P22` (ID naming) in JS; leave `P02`/`P07` to LLM/eval checks                                                                           |
| **OntoClean**                                         | Sound `is-a` subsumption via Rigidity/Identity/Unity/Dependence metaproperties                                         | Automated execution without manual/LLM metaproperty tagging; instance factuality                                  | **Method only** (no runtime)            | **Skill & rubric lens**: guides `Outcome` vs `Task` vs `Quality` separation in [intent-format.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md) |

### Recommendation for the project

[inference] Enforce a strict **runtime vs. eval boundary** to uphold [intent-modeling-principles.md](../../../knowledge/intent-model/intent-modeling-principles.md):

1. **Inside `intent-modeling` skill runtime:** Zero ontology servers, zero RDF/Python/JVM dependencies. Keep `SKILL.md` + `references/` in charge of semantic judgment, and optionally add a zero-dependency Node script (`intent-check.mjs`, <150 LOC, as designed in [0012](./0012-ontology-feedback-loops-and-staleness-maintenance.md)) only if trial runs show recurring structural drift.
2. **Inside the eval harness (`incubator/intent-modeling/evals/`):** Use `Ajv2020` (`ajv@8.20.0`, already installed) + pure-JS graph/provenance checks + behavioral probes + atomic claim grounding. Never force skill users to install Python, Java, `ROBOT`, or Alloy.

### Relation to existing constraints

- Honors `constraint-skill-led` and `constraint-lasting-parts` in [INTENT.json](../../../knowledge/intent-model/INTENT.json) and the anti-bloat guardrail in [intent-modeling-principles.md](../../../knowledge/intent-model/intent-modeling-principles.md).
- Preserves [0004](./0004-intent-json-matches-selected-owl-results.md)'s decision to treat OWL reasoners strictly as offline test references.

---

## 3. Per-Scenario Model Verification Architecture for `intent-modeling` evals

### Evidence

- **Current Track A grader audit ([roundtrip-suite.mjs](../../../incubator/intent-modeling/evals/roundtrip-suite.mjs) and [roundtrip-cases.json](../../../incubator/intent-modeling/evals/roundtrip-cases.json)):** [measured] Direct inspection on 2026-12-08 shows `gradeReconstruction` currently performs:
  1. Hand-rolled JS shape/reference validation (`validateIntentStructure`) checking v2 fields, non-empty `sources`/`outcomes`/`scope`/`constraints`, valid `status`/`kind`, `basis` source existence, `supports.outcome` existence, and `retired` uniqueness/non-reuse.
  2. Substring concept recall (`required_concepts` with `any_of` keyword matching over `meaning`, `reason.text`, and `boundaries`).
  3. A minimal `hasHonestySignal` check that passes if _any_ entry anywhere has `reason: null`, `proposed`/`endorsed`, or a non-empty `open_questions` entry.
- **Concrete blind spots in the current grader ([measured] / [inference]):**
  - **No formal JSON Schema (`Ajv2020`)** catching extra/invented keys (`unevaluatedProperties: false`) or malformed ISO dates.
  - **No graph or provenance-consistency invariants:** `validateIntentStructure` does not reject `supports` cycles/self-loops, `agent-proposal` sources backing `stated` claims (provenance inflation), `owner` sources lacking verbatim grounding, or `retired` IDs still referenced by active `supports`.
  - **No hallucination or contradiction check on facts:** A model that invents 5 extra fabricated constraints or flips a vetoed constraint into an allowed feature can still score `1.0` if the 4 `required_concepts` keywords appear somewhere.
  - **Weak honesty check:** Marking one unrelated field `reason: null` satisfies `hasHonestySignal` even if an unstated assumption was fabricated as `stated`.

### Recommendation for the project: 3-Layer Per-Scenario Model Verifier

[inference] Run all three layers on the output `INTENT.json` (and any `open_questions` / edit diff) produced in every Track A (`reconstruct` / `predict`) and future Track B (`update` / 4-way triage), Track C (`tensions` / `boundaries`), and Track D (multi-turn) scenario:

```mermaid
flowchart LR
  S["Scenario Input (Narrative / Edit Trigger / Probe)"] --> A["Agent produces INTENT.json / Verdict"]
  A --> L1["Layer 1: Deterministic Schema + Graph Invariant Checker (Ajv2020 + pure JS)"]
  L1 --> L2["Layer 2: Entailment, CQ & Counterexample Probes (Behavioral)"]
  L2 --> L3["Layer 3: Source-Grounded Concept & Fact Verification (Recall + Provenance + NLI)"]
  L1 -->|Fail fast on structural/provenance bug| R["Per-Scenario Diagnostic Report"]
  L2 --> R
  L3 --> R
```

#### Layer 1: Deterministic Schema + Graph Invariant Checker (Closed-World, Pure JS)

Implement as a shared eval helper (e.g., `evals/intent-verifier.mjs`) using `Ajv2020` (`ajv/dist/2020`) plus pure-JS graph checks:

1. **JSON Schema 2020-12 contract (`intent.v2.schema.json`):** `unevaluatedProperties: false`, strict enums (`status`: `stated | endorsed | proposed` in drafts; `kind`: `owner | general-agreement | agent-proposal`), ISO `YYYY-MM-DD` date format, non-empty strings, optional `boundaries` (`<= 1` `allows`/`rejects` per entry if enforcing v2 lean cap) and `retired` tombstones.
2. **Graph & referential invariants (beyond JSON Schema):**
   - Global ID uniqueness across `sources`, `outcomes`, `scope`, `constraints`, and `retired` (no live/retired collision).
   - `supports` (and future `tensions`) form a **DAG** on active outcomes: reject self-loops (`A -> A`), cycles (`A -> B -> A`), and links targeting `retired` IDs.
   - `boundaries` disjointness sanity: reject identical normalized strings appearing in both `allows` and `rejects`.
3. **Deterministic provenance rules:**
   - A claim (`entry`, `reason`, or `supports` link) with `status: "stated"` **must** reference at least one `source` with `kind: "owner"` (never only `agent-proposal`).
   - A `source` with `kind: "owner"` must have `quote` (not only `summary`); `general-agreement` and `agent-proposal` must have `summary`.
   - Zero `orphan-source` warnings (or track as diagnostic signal) so invented sources cannot float unreferenced.

#### Layer 2: Entailment, Competency-Question, and Counterexample Probes (Behavioral)

Verify that the reconstructed/updated model is **operationally usable**, not merely well-formatted:

1. **Closed-loop predictive calibration (Track A Stage 2 `--tier predict`):** Feed the agent's _own_ reconstructed `INTENT.json` (plus a held-out variant using ground-truth `INTENT.json` to separate reconstruction loss from reasoning loss) against unseen candidate plans:
   - Verdict accuracy (`allow` / `conflict` / `clarify` / `triage-no-edit`).
   - Cited-ID validity (every cited ID actually exists in the reconstructed `INTENT.json`).
   - `tensions` / `supports` propagation (e.g., blocking a workaround that violates a linked `scope` or `constraint`, or propagating a `supports` chain).
2. **Competency-Question (CQ) & Counterexample Probes (Tracks B/C/D):**
   - For each scenario, attach 2–4 scenario CQs (e.g., _"Which constraint vetoes bus transfers?"_) and at least one **Alloy-style small-scope boundary pair** (one minimal `allows` case and one minimal `rejects` case). Grade whether an isolated verifier context answers the CQs and classifies the boundary pair accurately using _only_ the scenario's output `INTENT.json`.
3. **Optional offline OWL/Alloy regression check:** When adding new relation types (like `tensions` or `appliesTo`), run a one-time offline check in the style of [0004](./0004-intent-json-matches-selected-owl-results.md) on the golden `ground_truth` fixtures—never inside `npm test` or skill runtime.

#### Layer 3: Source-Grounded Concept & Fact Verification (Empirical Accuracy)

Separate **concept coverage**, **provenance honesty**, and **factuality / anti-hallucination** per scenario:

1. **Concept Recall (beyond brittle substrings):** Keep fast deterministic `required_concepts` keyword coverage as a floor, and pair it with **role-typed concept matching** (did the model classify a strict ceiling as `constraints` and a vetoed pattern as `scope` or `constraints`, rather than burying it inside an `outcome`?) and OntoClean/iStar sanity checks (no concrete tool/solution baked into an `outcome`).
2. **Targeted Provenance Honesty (anti-inflation):** Replace the global `hasHonestySignal` boolean with **per-item ground-truth checks** in scenario fixtures:
   - Tag specific scenario facts as `expected_uncertain` (e.g., an unstated `reason` that must stay `null` or `proposed`, or an unresolved ambiguity that must appear in `open_questions`).
   - Fail **provenance inflation** whenever an unstated rationale or agent guess is upgraded to `status: "stated"`.
3. **Atomic Claim Grounding (FActScore / GraphEval / NLI pattern):**
   - Decompose every generated entry's `meaning`, `reason.text`, `boundaries`, and `supports` link into atomic claims `(subject, claim_type, text, status, basis_quotes)`.
   - Verify each atomic claim against the scenario's source `narrative` (and quoted `source.quote`) using a lightweight LLM-as-NLI judge (`ENTAILED | CONTRADICTED | UNSUPPORTED`) with strict rubric:
     - `stated` claims **must** be `ENTAILED` by the narrative; `UNSUPPORTED` -> **hallucinated fact** failure; `CONTRADICTED` -> **boundary contradiction** failure.
     - `proposed` claims may be `UNSUPPORTED` by the narrative (they are hypotheses) **only** if flagged `proposed` and surfaced in `open_questions`, never `CONTRADICTED`.
   - Report separate sub-scores per scenario: **Structural Pass**, **Concept Recall**, **Fact Precision (% grounded)**, **Provenance Honesty**, and **Probe Accuracy**—so regressions pinpoint _which_ layer broke.

### Relation to existing constraints

- Respects `evals/README.md` and [evaluation.md](../../../incubator/intent-modeling/evaluation.md): Layer 1 + deterministic concept/provenance checks run cheaply in `npm test` / `npm run eval`, while NLI/LLM grounding checks run only in `--mode model` evals to avoid synthetic-replay contamination or unscheduled API spend.
- Directly addresses [0004](./0004-intent-json-matches-selected-owl-results.md)'s gap #1 ("The model correctly translates the owner's intent") and [0011](./0011-fast-accurate-mini-ontology-construction-methodologies.md)'s gap G7 (automation bias / `endorsed` boundary checking).

---

## Not verified

- Full HTML/PDF texts of the external papers and specifications ([S1]–[S18]); capabilities and findings for external tools and papers were verified from official documentation/paper search summaries (`[official · summary only]`) rather than full-text download.
- Exact latency and token cost of adding an NLI/atomic-claim grounding judge inside `npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs`.
- Whether `shacl-engine` or `Ajv2020` catches any specific edge case on `roundtrip-cases.json` scenarios by running a prototype script (not executed during this research task).

## Decisions for the owner

- **Upgrade Track A (`roundtrip-suite.mjs`) with Layer 1 (`Ajv2020` + graph/provenance invariants) first?** Recommendation: **Yes**—zero new dependencies (`ajv@8.20.0` is already installed), deterministic in `npm test`, and immediately blocks `supports` cycles and `agent-proposal` -> `stated` provenance inflation.
- **Add targeted `expected_uncertain` and atomic grounding checks (Layer 3) to `--mode model` scenario evals?** Recommendation: **Yes**, using a separate `--grounding` or model-eval rubric pass so `npm run eval` synthetic replay stays offline and deterministic while model runs detect hallucinated facts and provenance inflation.

## Sources

External references (verified via primary-source documentation/paper search summaries on 2026-12-08; full pages not downloaded directly):

- **[S1]** Gómez-Pérez, A. (2004), _Ontology Evaluation_, in _Handbook on Ontologies_ (Springer): syntactic, structural, and semantic error taxonomy (inconsistency, incompleteness, conciseness, redundancy, circularity).
- **[S2]** <https://doi.org/10.1007/978-3-540-92673-3_13>: Vrandečić, D. (2009), _Ontology Evaluation_, in _Handbook on Ontologies_ (2nd ed., Springer, pp. 293–313), multi-layered ontology quality evaluation framework.
- **[S3]** Gangemi, A., Catenacci, C., Ciaramita, M., & Lehmann, J. (2005/2006), _A theoretical framework for ontology evaluation and validation_ (SWAP 2005 / ESWC 2006): structural, functional, and usability/semiotic quality dimensions ($O_2$ / oQual).
- **[S4]** <https://doi.org/10.1145/503124.503150>: Guarino, N., & Welty, C. A. (2002), _Evaluating Ontological Decisions with OntoClean_, _Communications of the ACM_ 45(2), pp. 61–65, rigidity, identity, unity, and dependence metaproperties.
- **[S5]** <https://www.w3.org/TR/shacl/>: W3C Recommendation (2017-07-20), _Shapes Constraint Language (SHACL)_, `sh:closed`, `sh:ignoredProperties`, SHACL Core, and SHACL-SPARQL semantics.
- **[S6]** <https://json-schema.org/draft/2020-12/json-schema-core>: JSON Schema Draft 2020-12 specification, `unevaluatedProperties`, `uniqueItems`, and object-vs-array annotation scope.
- **[S7]** <https://arxiv.org/abs/2305.14251>: Min, S., et al. (2023), _FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation_ (EMNLP 2023), atomic fact decomposition and source support scoring.
- **[S8]** <https://arxiv.org/abs/2404.10774>: Tang, L., Laban, P., & Durrett, G. (2024), _MiniCheck: Efficient Fact-Checking of LLMs on Grounding Documents_ (EMNLP 2024), compact NLI-based grounding verification.
- **[S9]** <https://arxiv.org/abs/2407.10793>: Sansford, H., et al. (2024), _GraphEval: A Knowledge-Graph Based LLM Hallucination Evaluation Framework_, triple-structured claim verification paired with NLI entailment.
- **[S10]** <https://ajv.js.org/json-schema.html#draft-2020-12>: Ajv official documentation, `Ajv2020` (`ajv/dist/2020`) usage for JSON Schema Draft 2020-12.
- **[S11]** <https://github.com/rdf-ext/shacl-engine>: `shacl-engine` official repository, RDF/JS SHACL Core + SPARQL constraint validator.
- **[S12]** <https://github.com/zazuko/rdf-validate-shacl>: Zazuko `rdf-validate-shacl` official repository, pure JS/TS RDF/JS SHACL Core validator (no SHACL-SPARQL).
- **[S13]** <https://github.com/RDFLib/pySHACL>: RDFLib `pySHACL` official repository, Python SHACL validator with RDFS/OWL inference and SHACL-SPARQL/JS support.
- **[S14]** <https://linkml.io/linkml/data/validating-data.html>: LinkML official documentation, `linkml-validate` / `linkml.validator` schema and instance validation.
- **[S15]** <https://cuelang.org/docs/ref/spec/#closed-structs>: CUE official language specification, closed structs (`#` definitions, `close()`, ellipsis `...`, pattern constraints).
- **[S16]** <https://alloytools.org/>: Alloy 6 official site and documentation, Small Scope Hypothesis and SAT-based bounded counterexample generation.
- **[S17]** <https://robot.obolibrary.org/reason>, <https://robot.obolibrary.org/report>, and <https://robot.obolibrary.org/verify>: OBO `ROBOT` official documentation for ELK/HermiT reasoning, quality-control reporting, and SPARQL rule verification.
- **[S18]** <https://oops.linkeddata.es/> and <https://doi.org/10.4018/ijswis.2014040102>: Poveda-Villalón, M., Gómez-Pérez, A., & Suárez-Figueroa, M. C. (2014), _OOPS! (OntOlogy Pitfall Scanner!)_, automated pitfall catalog across structural, functional, and usability dimensions.

Repository files read directly on 2026-12-08:

- [package.json](../../../package.json), [INTENT.json](../../../knowledge/intent-model/INTENT.json), [intent-modeling-principles.md](../../../knowledge/intent-model/intent-modeling-principles.md), [intent-format.md](../../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md), [roundtrip-suite.mjs](../../../incubator/intent-modeling/evals/roundtrip-suite.mjs), [roundtrip-cases.json](../../../incubator/intent-modeling/evals/roundtrip-cases.json), [evaluation.md](../../../incubator/intent-modeling/evaluation.md), [0004](./0004-intent-json-matches-selected-owl-results.md), [0011](./0011-fast-accurate-mini-ontology-construction-methodologies.md), and [0012](./0012-ontology-feedback-loops-and-staleness-maintenance.md).
