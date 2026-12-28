# Structure and Weight

Run Pass 1 (plan at `SKILL.md` step 2, execute at step 5) before Pass 2 (weight, polish, fidelity). Keep flat references flat ([channel-style.md](channel-style.md), [rewrite-playbook.md](rewrite-playbook.md)); skip if stopped at `SKILL.md` step 4. Code comments: [K1](ai-markers.md#k1-over-commented-trivial-code).

Weight levels: **main point** (act/decide/remember), **working sentence** (step/condition/fact), **background** (skippable context).

## Pass 1: Structural Diagnosis and Representation Plan

At `SKILL.md` step 2, silently inventory facts, claims, citations, numbers, diagrams, and caveats, then triage:

- **`stop-unchanged`**: Zero macro defects, zero AI markers/step 6 habits, main point leads each section.
- **`in-place-polish`**: Sound architecture; fix local order, weight, and markers in place.
- **`structural-reorganization`**: Meta-boilerplate, redundant TOCs, concept-before-table inversions, micro-tables, mechanical numbering, or fragmented sections exist. Draft a silent Architecture Plan and execute it first at step 5.

Carve-outs: keep flat reference order, undecided RFC status after options, chronological debugging sequence, and plain prose in Q&A answers or emails.

Rules A–E for `structural-reorganization`:

- **A. Triage, QUD & Cross-Refs:** Map section questions, merge overlaps, cut fractal summaries (`announce -> state -> recap`), and deduplicate repeated definitions or examples across sections. Drop mechanical numbers (`## 1.`) on topical sections, and update prose/table cross-refs (such as `Section N`) to Markdown anchor links (`[Title](#anchor)`) when headings change without inventing content.
- **B. Opening Grounding & Background Placement:** Strip redundant wiki tables (`| Summary |`, `| Applies to |`), redundant `## Contents` TOCs, and announcement filler while keeping scope and caveats in opening prose. Never repeat a concept definition right after an opening summary; lead with a concrete example or comparison (with brief inline glosses for unfamiliar terms) and move secondary methodology/historical background after the main practical path or into an appendix.
- **C. Concept-Before-Table:** Define unfamiliar terms with a concrete prose example before comparison/diagnostic tables.
- **D. Representation & Concept-to-Action Bridging:** **Prose** for 2–3 definitions/short causal chains (no micro-tables); **lists** for distinct dimensions instead of parenthetical walls or 2-column tables; **tables** for multi-attribute matrices, studies, lookups, decisions, or concept-to-step bridges (keep high-value lookup tables intact); **compact Mermaid or ASCII conceptual views** derived strictly from source definitions for 3+ interacting concepts, matching exact causal arrows and bridging concepts to action steps.
- **E. Anti-Fabrication & Caveats:** Never invent examples, metrics, citations, actors, or recommendations; keep negative caveats (`adds no new requirement`, `not an industry standard`, `cannot be compared directly`) intact.

## Order and Weight

1. **Leading notice:** Put status notices (retirement, deprecation, deadline, breaking change) under title/greeting as bold text (``**`trace-cli` is no longer maintained as of 2026-10-01.**``), never as a `##` heading, before definitions or overviews. Bold only notices, warnings, UI labels, field names, or occasion headings (no trailing period inside bold headings).
2. **Occasion order:** Undecided RFC: bounds -> options/metrics -> undecided status/criteria. Chronological debugging: `context -> problem -> failed attempt -> working fix -> measured result`. Release notes: breaking changes/migrations first. Otherwise: scope/audience -> decision/action -> how/why.
3. **Channel merging:** In forum/Q&A, transcripts, emails, and short non-README prose, merge topical/short headings, bold/numbered lead-ins, meta-hedges, decorative emphasis, and 2–3-item lists into prose keeping `If` branches and closing remarks in one paragraph. Keep multi-item lists unordered in READMEs, docs, and `Launch Post`; in READMEs/docs, merge 1–2-sentence FAQ/feature subheadings into adjacent sections except top notices.
4. **Main point & isolation:** Lead sections with one short main-point sentence (except undecided RFCs/chronological stories), only prerequisites before it, and no competing imperative. Isolate prohibitions (`Operators must not...`) and escalations into standalone blocks on pass 1, keeping step numbers inside numbered procedures and keeping modals and frequency adverbs verbatim.
5. **Lists, tradeoffs & destructive steps:** Put 2+ changed API fields in a list/table; put source-present RCA action items/owners/dates in bullets separate from timeline links without inventing details. Move background after the main point; compress secondary tradeoffs (`However, per-stream buffers increase heap pressure.`). State needed facts before warnings/decisions plus at most one check/pointer sentence. Before destructive commands, state precondition and irreversibility (`Delete old_index only after confirming zero active queries. Dropping an index cannot be undone. Run service index drop old_index.`), stripping litotes (`not uncommon`, `not without risk`).
6. **Closures & pruning:** Answer opened conditions/goals/questions in the same paragraph/step; close/flag open items. Put concluding lessons in a standalone final sentence, never joined by `—` or `-ing`. Exception: keep source order if prerequisites/warnings already precede actions cleanly.
7. **Retention & cuts:** Copy quantitative bounds into opening scope before trimming setup. Cut only verbatim repeats or step 6 habits; never repeat warnings. Keep conditions, warnings, prerequisites, numbers, baselines, modifiers, denials, reporting scopes, activity summaries, actors, and qualifiers. Rewrite non-duplicate vague claims plainly (`Improved reliability.`); keep side remarks.
8. **Sentence flow:** Break dense conditions/numbers with a short sentence, list, or table. Vary/join 3+ consecutive narrative/opinion sentences/paragraphs with identical openers without adding facts; never drop a finite subject+verb leaving an `-ing` fragment (`Raising pool limits from 50 to 200 first, and it made things worse.`) (skip for flat references and `Strict STE`). In informal channels (`Engineering Blog`, `PR Review`, `Team Email`, `Personal Essay / Launch Post`), drop textbook transitions (`However,`, `It simply means`) and use contractions unless formal prose is profiled; never force contractions onto guides. Put parallel tracking in lists/tables; use `respectively` instead of `in that order`. Keep `it`/`this`/`they` next to its antecedent or repeat the noun.

## Compare force and fidelity

Run last, after applying voice:

1. Preserve every source force marker unless told otherwise: modals (never bare imperatives), adverbs, hedges, earned force words, observation framing, negations, numbers, bounds, paired timestamps+timezones, units, status tokens, backticked tokens/versions, `only if`/`unless`/`until`, named actors, causal attributions, approval objects, and condition order. Strip empty hype (`invaluable`, `pivotal`, `groundbreaking`).
2. Keep exact causal attribution (never credit a preparatory upgrade for a config/code fix). Use active voice for named actors (`Alex Rivera deployed worker 2.4`), keeping unnamed passives unnamed; invent zero actors, causes, action items, owners, dates, or claims.
3. Keep doubt, warning strength, humor, refusal, and one clear hedge for unconfirmed understanding (`As I understand it,`).
4. Apply profile rules with `carve_outs` respected (user instructions win); verify order and restore lost details per [Verbatim Preservation](rewrite-playbook.md#verbatim-preservation).

If `Strict STE` applies, its rules win ([asd-ste100.md](asd-ste100.md)).

## Sentence-level problems

- **Correction residue:** strip `(confirmed)`, `updated`, `as you noted`, `now correctly`.
- **Overloaded sentence:** split tangles; dashes: [S4](ai-markers.md#s4-em-dash).
- **Passive voice:** keep when actor is unknown, irrelevant, or receiver is topic ([I5](ai-markers.md#i5-compliance-like-neutrality)).
- **Comparative without baseline:** flag `faster`/`more robust` lacking a baseline.
- **Litotes / denial / trailing -ing:** [L7](ai-markers.md#l7-synthetic-caution), [L3](ai-markers.md#l3-negative-parallelism) (keep misconception denials), and [C4](ai-markers.md#c4-dangling-participial-commentary).
- **Pronoun:** keep one clear antecedent in the prior sentence or repeat the noun.
