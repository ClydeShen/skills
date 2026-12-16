# Authoring an Editable draw.io File

Target draw.io **v32.6.1** (upstream `84487b4891cbc0f32d7e30f34cf878c87cb1f414`). Default to `compile.mjs` + `spec.json`; use manual XML only when `spec.json` cannot express multi-page links or exotic geometry.

## Exact icon lookup

Bundled catalogs: [catalog.json](../assets/catalog.json) and [vendor-icons.json](../assets/vendor-icons.json). **Never read JSON catalogs or `.mjs` scripts into context**; query ALL services and ALL boundaries in one batch call each:

```text
node scripts/find-icon.mjs --batch "API Gateway,Lambda,S3"
node scripts/find-icon.mjs --boundary --batch "AWS Cloud,VPC,Subnet"
```

- **Third-party notices**: check [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md). Keep required attribution on every displayed page; for **Jenkins**, show visible Jenkins-project credit and license links on each page displaying the mark, or use a plain labelled box if a standalone PNG cannot retain credit.
- **Exact match & fallback**: batch lookup resolves known provider aliases to canonical titles. Copy `match.vendor` and `match.title` into the spec. Verify any suggestion before using it; never borrow an icon from another provider or a related service.
- **Placement & embedding**: `compile.mjs` handles `72×72` / `40h` sizing, `labelWidth`, and `finalize.mjs` embedding automatically. Manual XML requires `node scripts/finalize.mjs <diagram.drawio>` after every edit for offline draw.io/Lucidchart compatibility.

## Manual XML fallback

Use raw XML only for multi-page links or layouts `spec.json` cannot express:

- `<mxfile version="32.6.1">`, one `<diagram>`/`<mxGraphModel>` per page, cells `0`/`1`, unique page IDs, `<UserObject link="data:page/id,<page-id>">` on overview boxes.
- Parent children to `container=1` boundaries (parent-relative coords); place `--boundary` markers at returned offset with empty label and title space ([cloud-conventions.md](./cloud-conventions.md#boundaries)).
- Fetch presets via `node scripts/find-icon.mjs --presets`; edges need `source`/`target` and `edgeStyle=orthogonalEdgeStyle`; `Key` uses `keyTable` + `shape=tableRow` + `legendRowCell` + `sourcePoint`/`targetPoint`. Run `finalize.mjs`, `check-*.mjs`, and `render.mjs`.
