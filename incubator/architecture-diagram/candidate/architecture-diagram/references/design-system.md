# Diagram Design System

Typography, palette, spacing, and presets live in [design-tokens.mjs](../scripts/design-tokens.mjs) and are applied by `compile.mjs` (query via `node scripts/find-icon.mjs --presets`).

## Blur Test & Alignment Rails

Blur the diagram until text is unreadable; focal points, grouping surfaces, and visual weight must convey the architecture:

- **Depth (Top → Bottom)**: entry/control → core compute/APIs → storage/queues/support.
- **Main spine (Left → Right)**: primary request or data flow.
- **16-unit rails & proximity**: place coupled nodes adjacent; `compile.mjs` snaps geometry to `SPACING.grid = 16`.

## Prose-on-Canvas Anti-Pattern

Never put explanatory paragraphs or callout notes on canvas; put rationale, assumptions, trade-offs, and doubts in `agent-report.md`.

**Allowed text only**: `h1` title, `h2`/`h3` boundary titles, `body` icon captions, `small` connector labels/steps, and `caption` `Key` rows.

## Typography Scale (`h1`–`caption`)

`h1 > h2 > h3 >= body > small` and 5-layer Z-depth (`L0` `#FFFFFF` canvas, `L1` `#64748B` outer boundaries, `L2` `#F8FAFC`/`#EFF6FF`/`#F0FDF4` inner groups, `L3` `#334155` edges with `#FFFFFF` label background, `L4` vendor icons / `#94A3B8` fallback) satisfy WCAG 2.2 AA (`>= 4.5:1` text, `>= 3:1` strokes) and SC 1.4.1 non-color cues. For manual XML styles, run `node scripts/find-icon.mjs --presets` or `--preset <name>`.
