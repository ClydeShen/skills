# Diagram Notation

Keep one visual vocabulary across all pages; omit C4 type tags from canvas.

## Elements and icons

- Name the service exactly in `icon`; the compiler resolves it and prints fixes (`find-icon.mjs --batch` looks names up first; `--boundary --batch` for boundaries). Keep official colours; never crop, stretch, recolour, or borrow icons; use plain-box fallback if none fits.
- Separate named endpoints/resources (inbound/outbound); attach rulesets to resources/`notesTable`, not hop boxes.
- Keep node captions nouns-only (no edge verbs: `forward`, `route`, `query`, `inspect`); add role/type only to disambiguate.
- **Repeated & standby**: represent repeated stacks once; use a standby same-stack component with `role: "workload"`, `icon: null` and no vendor, plus components for actual differences. Never draw a lonely single-DB standby box without its active counterpart and boundary context. Show fleets with stacked icons.
- Keep people and external systems outside deployment boundaries. Never imply unstated security/subnet properties via lock icons or styles. Nesting: [cloud-conventions.md](./cloud-conventions.md).

## Visual hierarchy

- Network/deployment = thin solid/vendor outline; logical = light fill; whitespace groups peers without outlines. Name boundary kind in title.
- Follow [design-system.md](./design-system.md#typography-scale-h1caption) (`h1 > h2 > h3 >= body > small`); never shrink text to fit.
- **WCAG 2.2**: satisfy SC 1.4.1 (labels, nesting, solid vs dashed stay clear in greyscale) and AA contrast (`4.5:1` text, `3:1` lines/outlines). Check custom pairs: `node scripts/check-colors.mjs '#1F2937' '#FFFFFF'`.

## Connectors

- `compile.mjs` enforces orthogonal `#334155` `1.5px` strokes and single filled `block` arrowheads. Never use dotted lines, double-headed arrows (use two edges), or non-block ends.
- **Directionality**: calls and queries → callee or database; message, secret, config and repository pulls → reader (`resource -> reader`); writes → store.
- **Two line kinds**: **Solid** (`main`) = requests, data, ingestion, tunnels; **Dashed** (`support`) = DNS, deployment, management, telemetry, secrets, replication. Split ([composition.md](./composition.md#split-the-view)) before a 3rd kind.

## Key

Required when ≥2 line/end kinds appear (`compile.mjs` places the `Key` in a free space from `spec.json` `key[]`). Omit for one style.

## Step numbers

Use the original step numbers on their corresponding interactions in `spec.json`. For a multi-hop step, number its first new interaction, not an earlier entry chain, and preserve every subsequent hop. The compiler uses them as labels, independently of placement. Note source discrepancies in `agent-report.md`.

## Labels, forbidden symbols & unconfirmed claims

- **Forbidden symbols**: NEVER use `→`, `↔`, `->`, `·`, or `•` in any visible text.
- Keep edge labels to 1–3 words; omit obvious forwarding and `[unspecified]` placeholders; fold normal responses unless failure or essential payload needs a return edge.
- Show DNS as resolution, not HTTP forwarding; separate auth/DNS from app traffic; distinguish origin retrieval from CDN delivery.
- Use `notesTable` only for repeated rules (e.g., firewall allowances) or facts local labels cannot carry. Keep unconfirmed claims in `agent-report.md`.
