# Writing profile

1. Store the user profile (`version: 3`) in `~/.tech-humanizer/profile.json` and the project profile (`version: 2`) in `.tech-humanizer.json` at the project root.
2. Read the existing profiles before you rewrite text or record learning evidence.
3. If a profile file contains malformed JSON, report the error and continue with the valid profile data.
4. Create a missing profile only when authorized learning evidence appears.

## Concept and fact structure

Separate transferable reasoning (`concept`) from scope-bound surface rules and samples (`fact`).

### User profile (`version: 3`)

- `concept.thinking_patterns`: reasoning order, claim-vs-evidence separation, and tradeoff structure (`id`, `pattern`, `mechanism`, `applies_when`, optional `carve_outs`, `confidence`, `evidence_count`, `contexts_observed`, `evidence`, `updated_at`).
- `concept.intent`: stance toward the reader, `reader_contract`, and `uncertainty_posture` (`id`, `stance`, `reader_contract`, `uncertainty_posture`, optional `applies_when`, optional `carve_outs`, `confidence`, optional `evidence_count`, optional `evidence`, `updated_at`).
- `concept.principles`: generalizable editorial principles derived from corrections or repeated facts (`id`, `principle`, `rationale`, `applies_when`, optional `do_not_apply_when`, optional `derived_from_fact_ids`, `confidence`, `evidence_count`, optional `contexts_observed`, optional `evidence`, `updated_at`).
- `fact.preferences`: explicit standing wording, punctuation, or format choices (`id`, `rule`, optional `feature`, `scope`, optional `language`, `confidence: "explicit"`, optional `evidence`, `updated_at`).
- `fact.habits`: context- and audience-bound surface conventions (`id`, `rule`, optional `context`, optional `audience`, optional `language`, `confidence`, optional `evidence_count`, optional `contexts_observed`, optional `evidence`, `updated_at`).
- `fact.do_not_change`: explicit preservation rules (`id`, `rule`, optional `examples`, optional `scope`, optional `language`, `confidence`, optional `evidence`, `updated_at`).
- `fact.voice_samples`: short sanitized style excerpts (`id`, `context`, `excerpt` at most 500 characters, `source_note`, optional `extracted_features`, `updated_at`).
- `candidates`: unpromoted single-source observations (`id`, `kind`, optional `proposed_layer`, `summary`, optional `language`, optional `context`, optional `audience`, `observation_count`, `evidence`, `updated_at`).

Use one of these four base `context` values when scoping `fact.habits`, `fact.voice_samples`, `contexts_observed`, or `candidates`:

| Context              | Includes                                                            |
| -------------------- | ------------------------------------------------------------------- |
| `business-document`  | Proposals, reports, executive summaries, and client deliverables.   |
| `technical-document` | Design documents, RFCs, guides, architecture notes, and procedures. |
| `email`              | Email, scoped by audience and relationship where relevant.          |
| `message`            | Chat, SMS, Slack, Teams, and conversational exchanges.              |

### Project profile (`version: 2`)

- `concept.audience_model`: shared reader profile (`primary_readers`, `assumed_knowledge`, `communication_goal`).
- `concept.intent_principles`: occasion-scoped project principles (`id`, `principle`, `rationale`, `applies_when`, optional `do_not_apply_when`, `confidence`, `updated_at`).
- `fact.terms`: canonical project terms (`term`, optional `preferred_over`, optional `context`, optional `case_sensitive`, `updated_at`).
- `fact.banned_phrases`: forbidden project wording (`phrase`, optional `replacement`, optional `reason`, `updated_at`).
- `fact.local_preferences`: project-scoped surface rules (`rule`, optional `context`, optional `language`, `confidence`, optional `evidence`, `updated_at`).
- `fact.reference_samples`: short project style examples (`id`, `occasion`, `excerpt` at most 500 characters, `updated_at`).

## Voice and precedence

Before you apply profile rules, map the current occasion to its `context` and target `audience` using [channel-style.md](channel-style.md).

Resolve conflicting rules in this six-tier order:

1. Current user instructions.
2. User `fact.preferences` and `fact.do_not_change`.
3. Project `fact.terms`, `fact.banned_phrases`, `fact.local_preferences`, and project `concept.intent_principles`.
4. User `concept.intent`, `concept.thinking_patterns`, and `concept.principles` when `applies_when` matches the current occasion and no `carve_outs` or `do_not_apply_when` entry excludes it (including unseen occasions not listed in `contexts_observed`).
5. User `fact.habits` only when both `context` and `audience` match the current occasion.
6. Occasion defaults in [channel-style.md](channel-style.md).

Follow these boundary checks when applying rules:

1. Before you apply any `concept` entry or `fact.habit`, check its `carve_outs` and `do_not_apply_when` fields.
2. If a `carve_outs` or `do_not_apply_when` condition matches the current audience, occasion, or risk level, skip that rule.
3. Never compress safety warnings, deadlines, or unconfirmed causes to satisfy a brevity habit from another channel.
4. If the current occasion is absent from `contexts_observed`, apply matching `concept` entries to structure the draft, and do not copy a context-bound `fact.habit` into a different audience or unseen occasion.
5. Use `fact.voice_samples` only to match sentence length, punctuation, and plain wording.
6. Do not copy anecdotes, facts, or opinions from `fact.voice_samples` into the rewritten text.
7. Within one tier, apply the narrower scope first; if two explicit rules conflict and materially change the output, ask the user which rule to keep.

## Rewrite-only immutability and migration

1. On any rewrite-only turn (no new user-authored sample, standing preference, or style correction), return `user_profile` and `project_profile` byte-identical to their initial state.
2. On a rewrite-only turn, do not migrate a `version: 2` user profile to `version: 3` or a `version: 1` project profile to `version: 2`.
3. On a rewrite-only turn, do not increment `evidence_count`, append `contexts_observed`, or append `evidence`.
4. If `user_profile` is `null` when authorized learning evidence appears, initialize the full `version: 3` object (`concept` arrays empty, `fact` arrays empty, `candidates: []`) before inserting the learned entry.
5. If `project_profile` is `null` when authorized project learning evidence appears, initialize the full `version: 2` object (`concept.audience_model` set to general defaults, `concept.intent_principles` empty, `fact` arrays empty) before inserting the learned entry.
6. Migrate a `version: 2` user profile to `version: 3` or a `version: 1` project profile to `version: 2` only when the user asks to migrate or when authorized learning evidence updates an existing legacy profile:
   - Map `global_voice.preferences` to `fact.preferences` (`confidence: "explicit"`, default `scope: "global"`).
   - Map `global_voice.do_not_change` to `fact.do_not_change`.
   - Map `global_voice.patterns` to `fact.habits` with `context: "global"`.
   - Map each `contexts.<ctx>.patterns` item to `fact.habits` with `context: <ctx>`.
   - Map `candidates` to `candidates` (default `kind: "fact"`, `proposed_layer: "habits"`).
   - Initialize `fact.voice_samples` and all three `concept` arrays (`thinking_patterns`, `intent`, `principles`) as empty arrays `[]`.
   - For a `version: 1` project profile, map `terms` to `fact.terms` and `local_preferences` to `fact.local_preferences`, initialize `fact.banned_phrases` and `fact.reference_samples` as `[]`, initialize `concept.intent_principles` as `[]`, and set `concept.audience_model` to general defaults.
   - Do not invent `concept` entries, `mechanism` text, or `applies_when` conditions during migration.

## Evidence, candidates, and learning

| Evidence                                                                   | Action                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explicit preference, style correction, or revert                           | Save immediately with `confidence: "explicit"`. If the user corrects reasoning order, stance, or uncertainty posture, save a generalizable `concept.principles`, `concept.thinking_patterns`, or `concept.intent` entry with `applies_when` and `do_not_apply_when` or `carve_outs`, alongside any concrete `fact` entry. |
| Single user-authored sample, conversation observation, or self-description | Save one provisional entry in `candidates` (`kind: "concept"` or `"fact"`, `proposed_layer`, `summary`, `observation_count: 1`, `evidence`, `updated_at`). Do not promote from one observation.                                                                                                                           |
| Three independent observations agree                                       | Promote to `fact.habits`, or promote to `concept` when the pattern generalizes across at least two contexts.                                                                                                                                                                                                              |
| Project term, banned phrase, or project-wide principle instruction         | Save in `project_profile`, never in `user_profile`.                                                                                                                                                                                                                                                                       |
| Fact correction, unknown-author draft, or one-off passage instruction      | Do not modify `user_profile` or `project_profile`.                                                                                                                                                                                                                                                                        |

1. Count one conversation or one independently supplied sample as one observation per pattern.
2. Infer sentence or passage habits only from substantial user-authored prose; exclude quotations.
3. Keep sensitive source content out of every profile entry, and date each change as `YYYY-MM-DD`.

## User profile schema (`version: 3`)

```json
{
  "version": 3,
  "concept": {
    "thinking_patterns": [
      {
        "id": "tp-1",
        "pattern": "Separate confirmed facts from unconfirmed hypotheses",
        "mechanism": "Keeps diagnostic certainty bounded and prevents speculative blame",
        "applies_when": "Reporting incidents, failures, or unclear root causes",
        "carve_outs": ["Do not invent missing owners or causes"],
        "confidence": "observed",
        "evidence_count": 3,
        "contexts_observed": ["email", "message"],
        "evidence": ["Sample 1", "Sample 2", "Sample 3"],
        "updated_at": "2026-10-19"
      }
    ],
    "intent": [
      {
        "id": "int-1",
        "stance": "Direct, boundary-conscious partner",
        "reader_contract": "State what is confirmed and needed without filler",
        "uncertainty_posture": "Mark unconfirmed causes explicitly",
        "applies_when": "Incident reports or external requests",
        "carve_outs": ["Keep brief peer acknowledgment in external PR reviews"],
        "confidence": "explicit",
        "evidence_count": 1,
        "evidence": ["User stance correction"],
        "updated_at": "2026-10-19"
      }
    ],
    "principles": [
      {
        "id": "pr-1",
        "principle": "Put the confirmed failure boundary before the workaround and keep uncertainty explicit",
        "rationale": "Prevents burying unconfirmed causes or hardening tentative language",
        "applies_when": "Defects or incidents whose root cause is unconfirmed",
        "do_not_apply_when": ["Root cause is already verified"],
        "derived_from_fact_ids": ["pref-1"],
        "confidence": "explicit",
        "evidence_count": 1,
        "contexts_observed": ["technical-document"],
        "evidence": ["User correction on defect note"],
        "updated_at": "2026-10-19"
      }
    ]
  },
  "fact": {
    "preferences": [
      {
        "id": "pref-1",
        "rule": "Use 'use' instead of 'utilize'.",
        "feature": "wording",
        "scope": "global",
        "language": "en",
        "confidence": "explicit",
        "evidence": "User standing preference",
        "updated_at": "2026-10-19"
      }
    ],
    "habits": [
      {
        "id": "hab-1",
        "rule": "Omit greetings in an active team chat thread.",
        "context": "message",
        "audience": "teammate",
        "language": "en",
        "confidence": "explicit",
        "evidence_count": 1,
        "contexts_observed": ["message"],
        "evidence": "User chat preference",
        "updated_at": "2026-10-19"
      }
    ],
    "do_not_change": [
      {
        "id": "dnc-1",
        "rule": "Keep 'get' instead of replacing it with 'retrieve'.",
        "examples": ["get the latest token"],
        "scope": "global",
        "language": "en",
        "confidence": "explicit",
        "evidence": "User reverted replacement",
        "updated_at": "2026-10-19"
      }
    ],
    "voice_samples": [
      {
        "id": "vs-1",
        "context": "technical-document",
        "excerpt": "Deployments stop when the health check fails twice in 30 seconds.",
        "source_note": "Sanitized runbook excerpt supplied by the user",
        "extracted_features": ["short active sentences", "explicit timing threshold"],
        "updated_at": "2026-10-19"
      }
    ]
  },
  "candidates": [
    {
      "id": "cand-1",
      "kind": "concept",
      "proposed_layer": "thinking_patterns",
      "summary": "State the decision first, then explain the forcing constraint.",
      "language": "en",
      "context": "email",
      "audience": "client",
      "observation_count": 1,
      "evidence": ["Single user-authored email draft"],
      "updated_at": "2026-10-19"
    }
  ]
}
```

## Project profile schema (`version: 2`)

```json
{
  "version": 2,
  "concept": {
    "audience_model": {
      "primary_readers": ["platform engineers"],
      "assumed_knowledge": "familiar with deployment pipelines",
      "communication_goal": "actionable operational clarity"
    },
    "intent_principles": [
      {
        "id": "proj-pr-1",
        "principle": "Keep rollback commands and verification checks adjacent to breaking changes",
        "rationale": "Lets operators validate and revert a failed rollout quickly",
        "applies_when": "Release notes or deployment runbooks",
        "do_not_apply_when": ["Read-only reference tables"],
        "confidence": "explicit",
        "updated_at": "2026-10-19"
      }
    ]
  },
  "fact": {
    "terms": [
      {
        "term": "canary deployment",
        "preferred_over": ["gradual rollout"],
        "context": "Release engineering",
        "case_sensitive": false,
        "updated_at": "2026-10-19"
      }
    ],
    "banned_phrases": [
      {
        "phrase": "seamless experience",
        "replacement": "predictable behavior",
        "reason": "Avoid vague marketing claims in release documentation",
        "updated_at": "2026-10-19"
      }
    ],
    "local_preferences": [
      {
        "rule": "Use the service name as the grammatical subject in incident updates.",
        "context": "technical-document",
        "language": "en",
        "confidence": "explicit",
        "evidence": "Team postmortem convention",
        "updated_at": "2026-10-19"
      }
    ],
    "reference_samples": [
      {
        "id": "ref-1",
        "occasion": "Breaking-Change Release Note",
        "excerpt": "The exporter now uses gRPC by default. Update your collector config before upgrading.",
        "updated_at": "2026-10-19"
      }
    ]
  }
}
```

## Schema caps and profile updates

Enforce these exact item limits and field rules:

1. Keep at most `30` entries in each `concept` list (`thinking_patterns`, `intent`, `principles`, and project `intent_principles`).
2. Keep at most `30` entries in project `fact.reference_samples`, with each `excerpt` at most `500` characters.
3. Keep at most `50` entries in each user `fact` list (`preferences`, `habits`, `do_not_change`, and `voice_samples` with each `excerpt` at most `500` characters), in `candidates`, and in project `fact.local_preferences`.
4. Keep at most `100` entries in project `fact.terms` and `100` entries in project `fact.banned_phrases`.
5. Keep only the schema keys shown above when writing `version: 3` user profiles or `version: 2` project profiles; do not add extra top-level or item keys.
6. Read the complete current file before updating it, merge duplicate entries, and remove the oldest low-confidence entry first when a cap is reached.
7. Remove or revise preferences when the user asks, then parse the saved JSON and confirm the updated rule can be read back.
