# Diagram Notation

Keep one visual vocabulary across all pages; omit C4 type tags from canvas.

## Elements and icons

- Keep official icon colours; never crop, stretch or recolour icons.
- Separate named endpoints/resources (inbound/outbound); attach rulesets to resources/`notesTable`, not hop boxes.
- Add a role or type to a caption only to disambiguate.
- Never draw a lonely single-DB standby box without its active counterpart and boundary context. Show fleets with stacked icons.
- Never imply unstated security/subnet properties via lock icons or styles. Nesting: [cloud-conventions.md](./cloud-conventions.md).

## Visual hierarchy

- Network/deployment = thin solid/vendor outline; logical = light fill; whitespace groups peers without outlines. Name boundary kind in title.
- Follow [design-system.md](./design-system.md#typography-scale-h1caption) (`h1 > h2 > h3 >= body > small`); never shrink text to fit.
- **WCAG 2.2**: satisfy SC 1.4.1 (labels, nesting, solid vs dashed stay clear in greyscale) and AA contrast (`4.5:1` text, `3:1` lines/outlines). Check custom pairs: `node scripts/check-colors.mjs '#1F2937' '#FFFFFF'`.

## Connectors

- `compile.mjs` enforces orthogonal `#334155` `1.5px` strokes and single filled `block` arrowheads. Never use dotted lines, double-headed arrows (use two edges), or non-block ends.
- **Two line kinds**: solid (`main`) and dashed (`support`). Ingestion and tunnels are `main`; management is `support`. Split ([composition.md](./composition.md#split-the-view)) before a 3rd kind.

## Key

Required when ≥2 line/end kinds appear (`compile.mjs` places the `Key` in a free space from `spec.json` `key[]`). Omit for one style.

## Step numbers

Keep the original step numbers. For a multi-hop step, preserve every hop after the numbered one. The compiler uses them as labels, independently of placement. Note source discrepancies in `agent-report.md`.

## Labels

- Keep edge labels to 1–3 words; omit `[unspecified]` placeholders; fold normal responses unless failure or essential payload needs a return edge.
- Show DNS as resolution, not HTTP forwarding; separate authentication from application traffic; distinguish origin retrieval from CDN delivery.
- Use `notesTable` only for repeated rules (e.g., firewall allowances) or facts local labels cannot carry.
