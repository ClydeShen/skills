# Writing profile

Store `user_profile` at `~/.tech-humanizer/profile.json` and `project_profile` at `.tech-humanizer.json`; read before rewriting/learning. On malformed JSON, report and use valid data; create missing profiles only on authorized learning evidence.

## Concept and fact structure

Separate transferable reasoning (`concept`) from scope-bound rules/samples (`fact`). Closed schemas (`additionalProperties: false`); base `context` values (`business-document`, `technical-document`, `email`, `message`) scope `fact.habits`, `fact.voice_samples`, `contexts_observed`, and `candidates`. Optional keys omitted below: `feature`, `language`, `examples`, `extracted_features`, `derived_from_fact_ids`, `case_sensitive`, `reason`, `applies_when` on `intent`.

## Voice and precedence

Map occasion to `context` and `audience` via [channel-style.md](channel-style.md). Six-tier precedence:

1. Current user instructions.
2. User `fact.preferences`, `fact.do_not_change`.
3. Project `fact.terms`, `fact.banned_phrases`, `fact.local_preferences`, `concept.intent_principles`.
4. User `concept.*` (`intent`, `thinking_patterns`, `principles`) when `applies_when` matches and no `carve_outs`/`do_not_apply_when` excludes it (including unseen occasions).
5. User `fact.habits` when `context` and `audience` both match.
6. Occasion defaults ([channel-style.md](channel-style.md)).

Checks: skip matched `carve_outs`/`do_not_apply_when`; never compress warnings, deadlines, or unconfirmed causes; on unseen occasions, apply matching `concept` without copying `fact.habits`; use `fact.voice_samples` only for length, punctuation, and plain wording; apply narrower scope first, asking on material explicit conflicts.

## Rewrite-only immutability

On rewrite-only turns, return profiles byte-identical (`node scripts/check-profile.mjs unchanged <before> <after>` via [check-profile.mjs](../scripts/check-profile.mjs)) without changing `evidence_count`, `contexts_observed`, or `evidence`. Initialize missing profiles only on authorized learning evidence.

## Evidence, candidates, and learning

- **Explicit preference/fix/revert:** Save (`confidence: "explicit"`); if reasoning/stance/uncertainty changed, also save a `concept` entry (`applies_when` + `carve_outs`/`do_not_apply_when`).
- **Single sample/observation/self-description:** Save one `candidates` entry (`observation_count: 1`). Never promote from one observation.
- **Three independent observations agree:** Promote to `fact.habits`, or `concept` across 2+ contexts.
- **Project items / Fact, unknown author, one-off:** Save project rules in `project_profile` only; leave profiles unchanged on fact/unknown/one-off turns.

One conversation/sample = one observation per pattern; infer habits only from substantial user prose (no quotes), omit sensitive data, and use `YYYY-MM-DD` dates.

## User profile schema

```json
{
  "version": 3,
  "concept": {
    "thinking_patterns": [{ "id": "tp1", "pattern": "Facts first", "mechanism": "Bounds risk", "applies_when": "Outages", "carve_outs": ["No invented owners"], "confidence": "observed", "evidence_count": 3, "contexts_observed": ["email"], "evidence": ["S1"], "updated_at": "2026-10-19" }],
    "intent": [{ "id": "i1", "stance": "Direct", "reader_contract": "Status", "uncertainty_posture": "Mark unconfirmed", "carve_outs": ["PR ack"], "confidence": "explicit", "updated_at": "2026-10-19" }],
    "principles": [{ "id": "p1", "principle": "Boundary first", "rationale": "No blame", "applies_when": "Defects", "do_not_apply_when": ["Verified"], "confidence": "explicit", "evidence_count": 1, "updated_at": "2026-10-19" }]
  },
  "fact": {
    "preferences": [{ "id": "f1", "rule": "Use 'use'.", "scope": "global", "confidence": "explicit", "updated_at": "2026-10-19" }],
    "habits": [{ "id": "h1", "rule": "No greeting.", "context": "message", "audience": "teammate", "confidence": "explicit", "updated_at": "2026-10-19" }],
    "do_not_change": [{ "id": "d1", "rule": "Keep 'get'.", "confidence": "explicit", "updated_at": "2026-10-19" }],
    "voice_samples": [{ "id": "vs1", "context": "technical-document", "excerpt": "Deploys halt.", "source_note": "Runbook", "updated_at": "2026-10-19" }]
  },
  "candidates": [{ "id": "c1", "kind": "concept", "proposed_layer": "thinking_patterns", "summary": "Decision first.", "context": "email", "audience": "client", "observation_count": 1, "evidence": ["Draft"], "updated_at": "2026-10-19" }]
}
```

## Project profile schema

```json
{
  "version": 2,
  "concept": {
    "audience_model": { "primary_readers": ["engineers"], "assumed_knowledge": "deploys", "communication_goal": "clarity" },
    "intent_principles": [{ "id": "pp1", "principle": "Rollback near breaks", "rationale": "Recovery", "applies_when": "Releases", "do_not_apply_when": ["Tables"], "confidence": "explicit", "updated_at": "2026-10-19" }]
  },
  "fact": {
    "terms": [{ "term": "canary", "preferred_over": ["gradual"], "context": "Release", "updated_at": "2026-10-19" }],
    "banned_phrases": [{ "phrase": "seamless", "replacement": "predictable", "updated_at": "2026-10-19" }],
    "local_preferences": [{ "rule": "Service as subject.", "context": "technical-document", "confidence": "explicit", "updated_at": "2026-10-19" }],
    "reference_samples": [{ "id": "r1", "occasion": "Release Note", "excerpt": "Uses gRPC.", "updated_at": "2026-10-19" }]
  }
}
```

## Schema caps and updates

Max `30` per `concept` list and `fact.reference_samples` (`excerpt` <= `500` chars); max `50` per user `fact` list (`voice_samples.excerpt` <= `500`), `candidates`, and `fact.local_preferences`; max `100` in `fact.terms` and `fact.banned_phrases`. Read full file, merge duplicates, prune oldest low-confidence at cap, validate via `node scripts/check-profile.mjs validate <file> --kind user|project` ([check-profile.mjs](../scripts/check-profile.mjs)).
