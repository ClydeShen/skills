# Authoring an Editable draw.io File

Target draw.io **v32.6.1** (upstream `84487b4891cbc0f32d7e30f34cf878c87cb1f414`). Use `compile.mjs` with one semantic seed per view. Only page navigation needs XML assembly.

## Exact icon lookup

Bundled catalogs: [catalog.json](../assets/catalog.json) and [vendor-icons.json](../assets/vendor-icons.json). **Never read JSON catalogs or `.mjs` scripts into context**; use batch lookup for ambiguous services and boundaries.

```text
node scripts/find-icon.mjs --batch "API Gateway,Lambda,S3"
node scripts/find-icon.mjs --boundary --batch "AWS Cloud,VPC,Subnet"
```

- **Third-party notices**: check [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md). Keep required attribution on every displayed page; for **Jenkins**, show visible Jenkins-project credit and license links on each page displaying the mark, or use a plain labelled box if a standalone PNG cannot retain credit.
- **Exact match & fallback**: batch lookup resolves known provider aliases to canonical titles. Use `match.vendor` for `vendor` and the human-readable `match.title` for `icon`, never an internal catalog key. Verify any suggestion before using it; never borrow an icon from another provider or a related service.
- **Placement & embedding**: `compile.mjs` handles `72×72` / `40h` sizing, `labelWidth`, and `finalize.mjs` embedding automatically.

## Multi-page links

Compile and verify each view separately. Collect the generated `<diagram>` elements in one `<mxfile>` with unique page IDs. Link overview boxes to detail pages via `<UserObject link="data:page/id,<page-id>">`. Preserve the generated parents, cell IDs, styles and geometry within each page. Run `node scripts/finalize.mjs <diagram.drawio>`, check the combined file and render every page.
