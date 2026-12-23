# Diagram Design System

Typography, palette, spacing, and presets live in [design-tokens.mjs](../scripts/design-tokens.mjs) and are applied by `compile.mjs` (query via `node scripts/find-icon.mjs --presets`).

## Blur Test & Alignment Rails

Blur the diagram until text is unreadable; focal points, grouping surfaces, and visual weight must convey the architecture:

- **Depth (Top → Bottom)**: entry/control → core compute/APIs → storage/queues/support.
- **Main spine (Left → Right)**: primary request or data flow.
- **Spacing**. The compiler measures captions and boundaries on a four-unit subgrid of the default 16-unit grid. Ports align to the actual symbol bounds.

## Prose-on-Canvas Anti-Pattern

Never put explanatory paragraphs or callout notes on canvas; put rationale, assumptions, trade-offs, and doubts in `agent-report.md`.

**Allowed text only**: `h1` title, `h2`/`h3` boundary titles, `body` icon captions, `small` connector labels/steps, and `caption` `Key` rows.

## Restrained colour

Colour supports the structure and never decorates. `compile.mjs` picks every tint from the seed; do not choose or add one.

| Surface                                                        | Tint                  | Meaning                 |
| -------------------------------------------------------------- | --------------------- | ----------------------- |
| Logical group or cluster that directly holds a workload        | Light blue `#E8F1FD`  | Your own code runs here |
| Logical group or cluster that directly holds only `data` roles | Light green `#E9F7EF` | Data is kept here       |
| Any other logical group or cluster                             | Light grey `#F1F5F9`  | Grouping only           |
| Cloud, account, region, network                                | Outline or vendor art | A real boundary         |

- Icons and provider boundaries keep the vendor's colours. The strongest colour on the page is an icon, never a surface.
- Tints are pale, flat and without gradients or shadows. Components without an icon stay white, so they stand out on a tint.
- A tint repeats what the title and nesting already say, so it needs no `Key` row and the diagram still reads in greyscale.

## Typography Scale (`h1`–`caption`)

`h1 > h2 > h3 >= body > small` and 5-layer Z-depth (`L0` `#FFFFFF` canvas, `L1` `#64748B` outer boundaries, `L2` [tinted groups](#restrained-colour), `L3` `#334155` edges with `#FFFFFF` label background, `L4` vendor icons / `#94A3B8` fallback) satisfy WCAG 2.2 AA (`>= 4.5:1` text, `>= 3:1` strokes) and SC 1.4.1 non-color cues.
