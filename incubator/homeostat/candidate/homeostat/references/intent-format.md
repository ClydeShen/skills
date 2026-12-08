# INTENT format

Use this format for a new project INTENT. It keeps stable meaning only: outcomes, reasons, scope and constraints. Keep solutions in plans or ADRs, progress in the tracker and term definitions in the glossary.

The **intent owner** is the person who may confirm the project's intent.

```json
{
  "version": 2,
  "id": "order-status-intent",
  "title": "Order status intent",
  "updated": "2026-01-31",
  "maturity": "experiment",
  "glossary": "GLOSSARY.md",
  "sources": [
    {
      "id": "source-support-talk",
      "date": "2026-01-31",
      "kind": "owner",
      "quote": "Customers keep asking us where their order is. I want them to find out without contacting us."
    }
  ],
  "outcomes": [
    {
      "id": "outcome-self-service",
      "meaning": "Customers can find out where their order is without contacting support.",
      "status": "stated",
      "basis": ["source-support-talk"],
      "reason": {
        "text": "Customers keep asking support where their order is.",
        "status": "stated",
        "basis": ["source-support-talk"]
      },
      "supports": [
        {
          "outcome": "outcome-lower-support-load",
          "status": "stated",
          "basis": ["source-support-talk"]
        }
      ]
    },
    {
      "id": "outcome-lower-support-load",
      "meaning": "Support handles fewer order-status questions.",
      "status": "stated",
      "basis": ["source-support-talk"],
      "reason": null,
      "supports": []
    }
  ],
  "scope": [],
  "constraints": []
}
```

## Fields

- **File metadata:** set `version` to `2`, and include `id`, `title`, `updated` and `maturity`. Add optional `glossary` (such as `"GLOSSARY.md"`) only when the project keeps product terms in a glossary file.
- **Entries:** each outcome, scope item and constraint has `id`, `meaning`, `status`, `basis` and `reason`. An outcome also has `supports`.
- **`id`:** use a unique, stable ID.
- **`basis`:** list one or more source IDs.
- **`reason`:** give its `text`, `status` and `basis`. If the reason is unknown, use `null`.
- **`supports`:** add a link only when a source says that one outcome is intended to help achieve another. Each link is an object `{ "outcome": "<outcome-id>", "status": "stated", "basis": ["<source-id>"] }`, not a bare string ID.
- **`boundaries` (optional on an entry):** add `{ "allows": ["..."], "rejects": ["..."] }` only when needed, with at most one concrete example each. This is most useful on `endorsed` entries to prevent boundary misunderstandings.
- **`retired` (optional top-level array):** add `[{ "id": "...", "reason": "..." }]` only when an ID is removed and needs a tombstone. Never reuse a retired ID for a different meaning.
- **Rejected request:** when the intent owner rejects a requested feature, record a scope item whose `meaning` says what the project does not do, with a lasting reason. "Not now" is a deferral and belongs in the tracker. Add `requests`: links to each request for the same idea. When a new request matches it by meaning, not wording, quote the item and its reason, and ask whether the decision still holds. If it holds, add the link. If not, change or remove the item. Do not record a request that was closed because the feature already exists. Ignore off-topic small talk, random tangents, or casual remarks; record a scope exclusion only when the intent owner explicitly rejects a relevant request or direction.

| Evidence                                        | Source `kind`       | Source text | Status     |
| ----------------------------------------------- | ------------------- | ----------- | ---------- |
| The intent owner said it                        | `owner`             | `quote`     | `stated`   |
| An agent worded it, and the intent owner agreed | `general-agreement` | `summary`   | `endorsed` |
| An agent suggested it, without confirmation     | `agent-proposal`    | `summary`   | `proposed` |

A `stated` meaning can be a summary or translation of its source. For a translated quote, add its original language as `translatedFrom`. An `endorsed` entry can still have open details. Use `proposed` only in a draft, and save only confirmed entries (`stated` or `endorsed`). In **all** `INTENT.json` `status` fields—entry `status`, `reason.status`, and `supports[].status`—use only `stated`, `endorsed`, or draft-only `proposed`; never use conversation playback labels (`inferred`, `verified`, `unknown`) or non-schema labels (`assumed`).

Keep secrets and unnecessary personal data out of the file. For a sensitive source, use a short summary. Link to it only if the readers have access.

**Done when** the JSON is valid, each ID is unique, each reference exists, retired IDs are unique and never reused by active entries or sources, no `proposed` item remains, and the intent owner has confirmed the exact content. Each entry must be likely to stay valid when the solution changes.
