# Diagram Design System

Typography, palette, spacing, and presets live in [design-tokens.mjs](../scripts/design-tokens.mjs) and are applied by `compile.mjs` (query via `node scripts/find-icon.mjs --presets`).

## Blur Test & Alignment Rails

Blur the diagram until text is unreadable; focal points, grouping surfaces, and visual weight must convey the architecture.

## Prose-on-Canvas Anti-Pattern

Never put explanatory paragraphs or callout notes on canvas; put rationale, assumptions, trade-offs, and doubts in `agent-report.md`.

**Allowed text only**: `h1` title, `h2`/`h3` boundary titles, `body` icon captions, `small` connector labels/steps, and `caption` `Key` rows.

## Typography Scale (`h1`–`caption`)

`compile.mjs` applies `h1 > h2 > h3 >= body > small` and a WCAG 2.2 AA palette. For manual XML styles, run `node scripts/find-icon.mjs --presets` or `--preset <name>`.
