---
name: tech-humanizer
description: Make prose read as human, not AI. Re-shape it so the main point leads, remove AI wording and assistant habits, and apply the user's evidenced voice. Use for humanization, AI-style reviews, rewrites in the user's voice, and learning writing preferences from conversation and samples.
metadata:
  internal: true
---

# Tech Humanizer

Re-shape AI prose so the main point leads, detail uses the clearest representation, and assistant habits/repeated claims go. Keep facts, conditions, citations, numbers, code/diagrams, caveats, and terms; never fabricate, add force, or turn statements into commands.

## Two-Pass Execution Contract

- **Pass 1 (Plan at step 2, execute at step 5):** Triage depth (`stop-unchanged`, `in-place-polish`, `structural-reorganization`) and draft a silent fact inventory and Architecture Plan ([Pass 1](references/structure-and-weight.md#pass-1-structural-diagnosis-and-representation-plan)).
- **Pass 2 (Cleanup, weight, voice, verification):** Apply cleanup, weight/flow, voice precedence, and fidelity checks per the linked `references/`.

## Rewrite

1. Classify occasion via [channel-style.md](references/channel-style.md) (`business-document`, `technical-document`, `email`, `message`), noting language, audience, and relationship; keep guides impersonal.
2. Load profiles ([profile.md](references/profile.md)), occasion defaults, and [structure-and-weight.md](references/structure-and-weight.md). Inventory facts, citations, numbers, diagrams, and caveats silently; run **Pass 1a** (plan only).
3. Protect technical vocabulary via [technical-terms.json](references/technical-terms.json) and unlisted domain terms. Lock verbatim: backticked tokens, expansions/modifiers, modals (`may`, `might`, `can`, `must`, `should`) without bare imperatives, conditionals (`only if`, `unless`, `until`), modal adverbs, approximations, hedges, bounds, scopes, limits, paired timestamps+timezones, `[Name]`, citations, code/diagrams, caveats, future actions, and prohibitions.
4. Check all relevant categories in [ai-markers.md](references/ai-markers.md), [ai-style-lexicon.json](references/ai-style-lexicon.json), step 6 habits, and Pass 1a defects. Edit spoken text (praise/asides/restatements) and short Q&A/handbook prose (1–2-sentence headings, decorative emphasis, 2–3-item lists). Stop verbatim only if: (a) Pass 1a found zero defects, no markers/habits/repeated claims apply, and main points lead (isolated `—` in clean human text does not block; keep plain idioms); or (b) `Strict STE` applies to a compliant procedure ([asd-ste100.md](references/asd-ste100.md)).
5. Unless stopped at step 4, run **Pass 1b** first (flat-reference, short-Q&A, undecided-RFC, and debugging carve-outs intact): strip boilerplate/redundant TOC keeping caveats, introduce concepts before tables, pick clearest representation, update cross-refs, and repair flow; then apply [rewrite-playbook.md](references/rewrite-playbook.md).
6. Remove occasion-inappropriate habits and unnecessary em-dash (`—`) interruptions in rewritten prose unless profile-mandated or stopped unchanged with an isolated `—` (`S4`; use commas, colons, parentheses, or split sentences; keep quoted/code text):
   - Cut announcement openers, meta-pointers, and corporate salutations/apologies (unless profile-mandated); keep opening scope/duration, `[Name]`, decisions, next steps, call offers, and closing contrasts; drop generic closes/promises; brief peer ack in `PR Review / Dev Reply`.
   - In forum/Q&A, transcripts, emails, and short non-README prose, merge 1–2-sentence headings, bold/numbered lead-ins, header-echoing chatter, premise-hedges, and 2–3-item lists (with branches/closings) into prose. Keep 3-item `Launch Post` bullets and README lists; in READMEs/docs, merge 1–2-sentence headings and drop list-label padding.
   - Strip decorative bold/italics from prose/definitions; keep bold only for top deprecation notices, warnings, UI labels, field names, or occasion headings (no trailing period inside bold headings).
   - Convert `=`/`is`-chained rows to a table or `System: value`; strip repeated row prefixes keeping item numbers and status/dependency tokens (`Waiting`, `Blocked by #N`). Replace trailing `in that order` with `respectively`; cut praise, clichés, empty hype, and cost pleonasms while keeping grounded force adjectives.
7. For prose, follow Pass 2 weight/flow ([sentence-level problems](references/structure-and-weight.md#sentence-level-problems)): bold top deprecation notices under title; lead with main point (except undecided RFCs and debugging stories); breaking changes first in release notes; isolate prohibitions/escalations keeping step numbers; destructive steps: precondition/irreversibility before command, strip litotes; keep flat references flat; preserve attribution, vary 3+ identical openers without `-ing` fragments, active voice for named actors, adjacent antecedents, concluding lessons as standalone final sentence.
8. Apply the 6-tier `concept + fact` precedence ([profile.md](references/profile.md#voice-and-precedence)), falling back to [channel-style.md](references/channel-style.md); contract negatives/auxiliaries when contractions apply.
9. Compare the result with the source: check [force and fidelity](references/structure-and-weight.md#compare-force-and-fidelity) and [final-rubric.md](references/final-rubric.md). With shell tools, run `node scripts/check-prose.mjs diff <source> <rewrite>` (`--allow-em-dash` if profile-mandated) and `node scripts/check-profile.mjs`; else check directly. Confirm zero fabrication, no unnecessary `—` (unless profile-mandated or isolated `—` stopped unchanged), silent STE100, and preservation of citations, numbers, bounds, timezones, code/diagrams, hedges, modifiers, denials, caveats, and narrowed vague claims; delete/mark unsupported extrapolations. Narrow unsupported specificity with `[Needs source: <missing detail>]`, whereas silently strip leaked retrieval/tracking tokens (`contentReference`, `oaicite`, `turn0search`, `utm_source`) without `[Needs source]`. Fix failures first.
10. Record learning only when **Learn** allows a profile update.

Read [source-and-markup-integrity.md](references/source-and-markup-integrity.md) for claims, citations, links, or markup. Apply `Strict STE` ([asd-ste100.md](references/asd-ste100.md)) **only** to operational procedures (runbooks, migration guides, CLI sequences, STE100 requests), **never** to conceptual/strategic lists, takeaways, checklists, or improvement frameworks. Format qualifying procedures as numbered steps (`1.`, `2.`) keeping step numbers on prohibitions, one instruction per sentence, condition before action, modals, conditionals, maintenance verbs (`replace`, `restore`), and protected tokens/safety conditions intact without added bridge lines; keep flat references flat and non-procedural bullets unordered; return compliant blocks unchanged; never emit `ASD-STE100-inspired` or STE100 labels.

## Output

1. Return only rewritten text: no preamble, change list, edit summary, offer, question, or STE100 label.
2. If step 4 stops the rewrite, return the passage verbatim.
3. Explain only when asked or in Review mode; never quote removed AI phrases.
4. Without text to rewrite, reply in one short sentence with the saved preference/habit; for a project term only, reply `"Saved project term: '<term>' (preferred over '<alternative>')."`. Standing rules (`"always use X"`) are preferences; samples/self-descriptions are one observation in `candidates`.

## Review

Read [ai-markers.md](references/ai-markers.md), [ai-style-lexicon.json](references/ai-style-lexicon.json), [technical-terms.json](references/technical-terms.json), [structure-and-weight.md](references/structure-and-weight.md), and profiles. With shell tools, run `node scripts/check-prose.mjs scan <file>` and `node scripts/format-report.mjs render`; else use [detection-report-template.txt](assets/detection-report-template.txt).

Report observable patterns with marker ID (or none), quotes, impact, and edits; quote buried main points and where they belong. Keep `[Needs source: ...]` distinct from style issues and stripped retrieval tokens. Report density only when requested (flagged sentences, not authorship). Use [weighted review](references/ai-markers.md#weighted-review-heuristic) for triage and [detection notes](references/ai-markers.md#detection-notes) for counting.

## Learn

During each use, inspect user-authored conversation outside the rewrite request for recurring voice habits, standing preferences (`"always use X"`), style corrections, reverts, and samples. On rewrite-only turns, return `user_profile` and `project_profile` byte-identical: `null` when initially `null`, or the exact initial object unchanged without modifying schema, keys, or counts. Never learn from one-off instructions or text to rewrite, even if the user says `"I wrote this"`.

Follow [profile.md](references/profile.md) for evidence, promotion, storage, and precedence (verify via `node scripts/check-profile.mjs` with shell tools). Save concise rules in `user_profile` and terms in `project_profile`. Report updates in one short sentence after text, never inside it.

## Completion

Preserves facts, modality, attribution, bounds, citations, caveats, and precision, resolves defects and AI habits without unnecessary em dashes, matches evidenced voice and occasion, emits no STE100 label, and returns clean passages unchanged.
