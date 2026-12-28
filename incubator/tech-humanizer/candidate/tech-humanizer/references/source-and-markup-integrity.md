# Source and Markup Integrity

Apply to citations, links, markup, HTML, statistics, dates, or authorities. Expose missing evidence; never polish unsupported claims.

## Source Integrity Outcomes

- **Verified**: keep claim and citation when named source supports it.
- **Needs source**: narrow scope with `[Needs source: <missing>]`, or flag in review.
- **Narrowed**: rewrite to weaker supported claim.
- **Removed**: delete only decorative/verbatim repeats; route unsupported claims to Needs source or Narrowed.

## High-Risk Source Patterns

- **Vague authority**: `source_laundering_phrases` ([ai-style-lexicon.json](ai-style-lexicon.json)). Name source or drop claim.
- **Unverifiable specifics**: unsourced superlatives (first, largest, millions of users, widely regarded), dates/rankings/metrics, or incomplete citations (missing author/publisher/date/URL/DOI/ISBN/page). Narrow with `[Needs source: <missing>]` or flag in review.
- **Mismatched citation**: broad source for narrow claim, missing page, dead/unrelated link, or per-sentence repeat. Keep only where supporting; else flag verification-needed.

## Markup and Token Cleanup

- **Non-Markdown targets**: `**bold**`, `### Heading`, tables, backticks in email/plain text; convert to target format or strip.
- **Broken markup/HTML**: unclosed `<ref>`, `{{template}}`/`[[link]]` in non-wiki targets, raw `<span>`/`<div>`/`<br>`/entities, stray transclusions; convert to text/valid markup or escape literal syntax.
- **Retrieval/tracking leaks**: `internal_reference_leaks` ([ai-style-lexicon.json](ai-style-lexicon.json)) and stray `+1`. Strip silently and **never** emit `[Needs source]` when sentence/link stands alone; keep tracking params only in URL discussions.
- **Placeholders**: `placeholder_patterns` ([ai-style-lexicon.json](ai-style-lexicon.json)), bare `URL`, `[citation needed]` in standard prose; request details or drop scaffolding.

## Detection Report Guidance

Separate `style issue` (formatting), `source integrity issue` (unsupported claim), and `target-format issue` (Markdown/markup/HTML mismatch). Never hide unverified claims behind clean rewrites.
