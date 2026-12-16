# Diagram Notation

Keep one visual vocabulary across all pages; omit C4 type tags from canvas.

## Elements and icons

- Keep official icon colours; never crop, stretch, recolour, or borrow icons; use the plain-box fallback if none fits.
- Show fleets with stacked icons; split a repeated stack only when its differences matter.
- Keep people and external systems outside deployment boundaries. Never imply unstated security/subnet properties via lock icons or styles. Nesting: [cloud-conventions.md](./cloud-conventions.md).

## Visual hierarchy

- Network/deployment = thin solid/vendor outline; logical = light fill; whitespace groups peers without outlines. Name boundary kind in title.
- Follow [design-system.md](./design-system.md#typography-scale-h1caption) (`h1 > h2 > h3 >= body > small`); never shrink text to fit.
- **WCAG 2.2**: satisfy SC 1.4.1 (labels, nesting, solid vs dashed stay clear in greyscale) and AA contrast (`4.5:1` text, `3:1` lines/outlines). Check custom pairs: `node scripts/check-colors.mjs '#1F2937' '#FFFFFF'`.

## Connectors

- **Two line kinds**: **Solid** (`main`) = requests, data, ingestion, tunnels; **Dashed** (`support`) = DNS, deployment, management, telemetry, secrets, replication. Split ([composition.md](./composition.md#split-the-view)) before a 3rd kind.

## Key

Required when ≥2 line/end kinds appear: list them in `key[]`. Omit for one style.

## Step numbers

Number (`step` in `spec.json`) only when order matters, **after** layout, matching real execution order (note source discrepancies in `agent-report.md`).

## Labels & unconfirmed claims

- Keep edge labels to 1–3 words; omit obvious forwarding and `[unspecified]` placeholders; fold normal responses unless failure or essential payload needs a return edge.
- Show DNS as resolution, not HTTP forwarding; separate auth/DNS from app traffic; distinguish origin retrieval from CDN delivery.
- Use `notesTable` only for repeated rules (e.g., firewall allowances) or facts local labels cannot carry. Keep unconfirmed claims in `agent-report.md`.
