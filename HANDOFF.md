# Handoff: intent-modeling as the agent's reasoning reference

Branch `work/homeostat-routers`. Written 2026-12-10. Read first: this file, then [Purpose and success in the intent modeling principles](knowledge/intent-model/intent-modeling-principles.md#purpose-and-success), then the 2026-12-10 entries in [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md) and [`incubator/homeostat/evaluation.md`](incubator/homeostat/evaluation.md).

## State

- On `main`: #76 and #77. The owner trialled that version in `D:\Repos\durable-jev`.
- On this branch only, not yet in a PR: homeostat interpretable context and weight check, the complexity part and its suite, the intent-modeling Turtle export (OWL 2 DL), the redefined intent modeling principles, both evaluation records and this handoff. The diff to `main` is only this work.
- The commit that holds this handoff has the parent named in its own log; nothing is uncommitted after it.

## Owner decisions (keep)

1. INTENT is the reference an agent reasons with to predict unstated intent, next steps and the blast radius of changes; recording decisions is a by-product. Success is prediction accuracy and horizon on unknowns. Loop: setup, consume, contribute, maintain. No path per use case.
2. **The agent is the reasoner. No runtime engine.** The skill's zero-dependency Node script may only retrieve entries and paths. An OWL reasoner (ROBOT/HermiT) is a test oracle outside the skill and projects. A vocabulary of relation meanings enters the skill only if an evaluation shows it improves the agent's derivations.
3. The INTENT schema stays as it is; it already has the ontology shape. No drafts file for now: contributions are confirmed in the conversation at task end.
4. Standards matter (W3C). The Turtle export is auxiliary and rarely used; JSON-LD was compared (results in the intent-modeling evaluation) and is deferred, with the context URL undecided.
5. durable-jev history may be read, read-only, for evaluation if it serves the skill's goal. Its INTENT was built on 2026-12-10 with later knowledge, so a replay must rebuild the model from sources dated before each replay point.
6. Complexity: one limit at the tool's official default; a baseline holds old debt; split by responsibility; no file-length limit by default.
7. Homeostat ICM decisions from #77 stand. One change per PR; "push to main" means the PR flow.

## Findings

- Trial: asked for intent-level risks, the agent reviewed code, then listed gaps, then said INTENT cannot infer unseen risks, then invented inference rules. A bare Gemini given only the Turtle found the open obstacle and untested assumptions. The value is in the model's shape; the skill does not make the agent use it.
- Deductive derivation is possible from the shape: HermiT inferred 9 intent-to-problem facts and all entry types; three injected faults were caught (see evaluation). No agent derivation test has ever run (research 0004, section 5).

## Next steps, in order

1. Build a derivation baseline suite through `npm run eval:*`: deductive questions over an INTENT fixture and seeded variants (purpose chain, risk from an untested or broken assumption, blast radius through `derivedFrom` and `appliesTo`, conflict with a constraint or exclusion), answers computed by HermiT, deterministic grading. Conditions: no skill, current skill, current skill plus a short vocabulary of relation meanings in words. Owner decides whether a fixture may be derived from durable-jev's INTENT or must be synthetic.
2. From the results, change only what fails: trigger (agent does not consult the model), rules (derives wrongly) or retrieval (`query` lacks directional paths). Then the consume step in `SKILL.md` and a use reference that absorbs `judge.md`.
3. Abductive prediction: history replay with a model rebuilt from pre-replay sources, against baselines (no model, documents only).
4. Homeostat items still open: repeat `complexity-suite.mjs`; owner decides on fenced JSON in the shared grader and on the pre-existing text issues; measure the `SKILL.md` "open another file" line.
5. Open the PR when the owner asks; delete this handoff when no work remains.

## Working mode

Discuss before large design changes, and design from all known constraints (check research and memory first) rather than patching the last objection. Evaluate only through `npm run eval:*`, one suite at a time. Opus plans and verifies; Sonnet or Haiku executors edit in separate scopes.
