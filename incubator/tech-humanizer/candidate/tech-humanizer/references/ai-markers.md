# AI Writing Marker Reference

Signal catalog for technical docs, emails, PR replies, and prose. Judge by purpose, meaning, and voice.

## Operating Rules

- Clusters outweigh single words (`robust` alone is weak; clustered markers are strong). Protect domain terms ([technical-terms.json](technical-terms.json)); check [ai-style-lexicon.json](ai-style-lexicon.json) for phrase lists.
- Never invent facts; narrow, flag, or ask. Suggest concrete edits without blaming the writer. Use [scripts/check-prose.mjs](../scripts/check-prose.mjs) (`scan`) for sweeps and [scripts/format-report.mjs](../scripts/format-report.mjs) for reports.

## Severity Levels

- **High**: Service language, cutoff disclaimers, leaked tokens (`turn0search0`, `oaicite`, `contentReference`), placeholders (`[Your Name]`), broken markup/citations, decorative glyphs.
- **Medium**: Repeated tells — unsupported importance, vague attribution, AI clusters, dangling `-ing` glosses, generic balance, decorative bold, inline headers, stacked hedging, trivial comments. Rewrite on multiple signals or human-voice targets.
- **Low**: Weak signals — one transition, isolated em dash (`—`) in clean human prose (never blocks `stop-unchanged` at `SKILL.md` step 4; rewrites apply `S4` unless profile-mandated), one 3-item list, one _note that_, or a real table. Keep unless artificial.

## Content Markers

- **C1 Importance**: legacy/testament claims without facts; use metrics/behavior or delete. **C2 Attribution**: `source_laundering_phrases`; name source or state author position. **C3 Promotional**: hype (boasts, vibrant, groundbreaking); use concrete facts.

### C4. Dangling Participial Commentary

Trailing `-ing` glosses (highlighting, showcasing, underscoring) adding no cause/action; delete restatement or make concrete.

- **C5 Openers**: essay/meta openers (In the realm of, At its core, This article will, Please find below); open with claim/action. **C6 Variation**: synonym rotation; repeat exact technical noun. **C7 Balance**: pros/cons without criteria; name tradeoffs, users, criteria; recommend only if grounded.
- **C8 Exhaustiveness**: shallow sweeps; foreground key items, flag unelaborated ones, drop filler. **C9 Background**: primer before answers; start at reader level, put background after action, drop verbatim repeats only. **C10 False Specificity**: unsourced superlatives/rankings/dates; verify, or narrow with `[Needs source: ...]` ([source-and-markup-integrity.md](source-and-markup-integrity.md)).

## Language Markers

- **L1 AI Vocabulary**: clustered `high_density_ai_vocabulary` (`check-prose.mjs scan`); use action verbs/facts, keep domain uses ([technical-terms.json](technical-terms.json)). **L2 Copula**: serves as, represents -> _is_; features -> _has_/_includes_.

### L3. Negative Parallelism

Rhetorical Not X, but Y / Not only X, but also Y; state positive claim or join with _and_. **Exception**: keep scope caveats/non-requirements (`is a guide, not a standard`).

- **L4 Triads**: generic triads or forced 3-bullet symmetry; keep distinct items with real constraints. **L5 Transitions**: stacked openers (Moreover, Furthermore, Additionally); drop filler. **L6 Register**: `inflated_formality`; prefer plain words unless domain/profile requires formal register.

### L7. Synthetic Caution

Stacked hedges (may, might, could potentially, typically) or litotes (not unlikely, not without risk); keep real uncertainty and single source modals, cut filler.

- **L8 Repetition**: adjacent restatements, empty wrap-ups, pleonasms (`cost of X is not free` -> `X has a cost`), heading echoes; keep clearest statement once.

## Style and Formatting Markers

- **S1 Title Case**: capitalized common words mid-sentence; lowercase except acronyms, products, headings, sentence starts. **S2 Decorative Bold**: strip decorative bold/italics from prose/definitions; keep bold only for top deprecation notices, warnings, UI labels, field names, or occasion headings (no trailing period inside bold headings). **S3 Inline Headers**: 3+ `- **Label**: description` bullets; use prose, unbolded list, or table.

### S4. Em Dash

Unnecessary em-dash (`—`) breaks in rewrites unless profile-mandated; replace with commas, colons, parentheses, or split sentences. An isolated `—` in clean human prose stays `stop-unchanged` ([structure-and-weight.md](structure-and-weight.md#sentence-level-problems)). Keep quotes/code.

- **S5 Curly Quotes**: mismatching target style; match ASCII (code/plain) or established typographic quotes; keep quotes. **S6 Skipped Headings**: jumps (`#` to `###`); increment one level. **S7 Redundant Rules**: `---` before headings/dividers; delete. **S8 Table Overuse**: 1-row/col or 2–3-row micro-tables; follow [Pass 1 rules](structure-and-weight.md#pass-1-structural-diagnosis-and-representation-plan) (tables for matrices, studies, lookups).
- **S9 Over-Sectioned**: excess headings (Overview, Conclusion) on short prose; use paragraphs. **S10 Summaries**: unrequested Key takeaways/TL;DR repeating prose; delete unless adding decision/next step. **S11 Register Shift**: abrupt tone/vocabulary swings; match natural register. **S12 Glyphs** (**High**): `●`, `▪`, `◦`, `①②③`, `➤`, `▶` outside quotes; use `-` or `1.` (`check-prose.mjs`).

## Communication Intent Markers

- **I1 Service**: `assistant_service_language`, generic closers; strip framing, keep substance/next steps. **I2 Cutoff**: `knowledge_cutoff_disclaimers`; remove or give dated fact. **I3 Placeholders**: `placeholder_patterns`, Insert X here (except `[Name]` sign-offs); fill, omit, or ask. **I4 Meta Hedges**: It is important to note, Notably, Crucially; lead with claim, keep notes for real notices.

### I5. Compliance-Like Neutrality

Actorless compliance phrases (It is advisable to, Care should be taken to); name source actor (`Operators should...`) with modal force intact; keep passive only if unknown/irrelevant or style requires ([structure-and-weight.md](structure-and-weight.md#sentence-level-problems)).

## Markup, Citation, and Source Markers

Per [source-and-markup-integrity.md](source-and-markup-integrity.md): **M1 Raw Markup** (`**bold**`, HTML, unclosed links, tables in plain targets: convert/strip); **M2 Broken Markup** (`[[link]]`, `{{template}}`, unclosed `<ref>` in non-wiki targets: text/valid markup); **M3 Token Leaks** (`internal_reference_leaks`, `+1`: strip silently without `[Needs source]`, keeping tracking params only in URL discussions); **M4 Unusable Sources** (unverifiable titles/links, incomplete citations: `[Needs source: ...]` or narrow); **M5 Source Laundering** (`source_laundering_phrases`: name source or drop).

## Review and Comment-Style Markers

For issue/PR comments, release notes, neutral edits: **W1 Talk-Page Tone** (I understand your concern, Thank you: state stance — accept/reject/ask evidence/edit); **W2 Conflict Avoidance** (long preambles: brief opener max, then reason); **W3 Abstract Policy** (abstract best practices: state rule/effect); **W4 Generic Summaries** (Improved clarity: name exact change).

## Code Markers

### K1. Over-Commented Trivial Code

Line-by-line comments (`// increment i` above `i++`) or change narration in code; delete trivial comments, keep _why_ (constraints/workarounds/invariants), move change narration to commit/PR notes.

## Humanization Strategy

Follow [SKILL.md](../SKILL.md#rewrite) and [rewrite-playbook.md](rewrite-playbook.md); fix High markers first.

## Weighted Review Heuristic

Triage heuristic (report passages/edits, not scores):

| Bucket     | Pts | Signals                                                          |
| ---------- | --- | ---------------------------------------------------------------- |
| Structure  | 5   | Templates, even weight, passives: C3, C4, C8, L5, L8.            |
| Tone       | 2   | Buried points, service, caution, balance: C5, C7, C9, I1–I5, L7. |
| Vocabulary | 2   | Hype, synonyms, vague authority: C1, C2, C6, L1–L4, L6.          |
| Formatting | 1   | Caps/bold, headers, rules/tables, glyphs: S1–S12.                |

Count hits once in primary bucket (unlike `#detection-notes`). Review paragraph at 5 pts or doc at 12 pts; fix highest bucket first (max 3 passes). Fix markup/source issues first, apply profile punctuation, report items needing evidence/choice.

## Detection Notes

- Count flagged sentences once for density (`flagged / total`, rounded %), unlike [Weighted Review Heuristic](#weighted-review-heuristic).
- Run `node scripts/check-prose.mjs scan <file>` for sweeps; format via [scripts/format-report.mjs](../scripts/format-report.mjs).
- Protect domain terms first; report markers as style risk, not authorship; separate `rewrite needed` from `verification needed`.
