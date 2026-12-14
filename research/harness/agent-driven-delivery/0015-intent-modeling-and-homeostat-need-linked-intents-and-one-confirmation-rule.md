# Plan: give intent-modeling linked intents, and give it and homeostat one confirmation rule

Date: 2026-12-14. Status: **implemented in the incubator packages, not released; real-agent trials open**. Authority: the owner approved the direction on 2026-12-14 and first asked to start after the `tech-humanizer` rework; the same day they moved this plan ahead of the rest of that rework. The wording below is the proposal; the packages hold the final text, and the section Result says where it differs. Inspection baseline: `d84a50f` for the skills and `ec9872a` for the INTENT file of the trial project, durable-jev.

Conclusion: the two skills are consistent in concept but not at three points where they meet, and the model that intent-modeling builds can be too flat to predict from. Part A lets the agent propose missing links between intents. Part B removes the contradictions between the skills. Both parts ship together.

## Design principle

Owner decision, 2026-12-14: the two skills are **not bound, but in tune**. Each is self-consistent alone, and both together are too.

- They meet only through shared project files: the INTENT format, `origin` and `derivedFrom`, entry IDs and the same confirmation rule. Neither skill names the other or requires it.
- Each reacts to what the project holds (a file, a script, a routing line), not to which skill is installed.
- Judge every change in three modes: homeostat alone, intent-modeling alone, and both in either install order.

## Owner answers, 2026-12-14

1. **Contribution links: yes.** In the trial project, achieving the three intents about the system helps achieve the one about what the audience should recognize. So A1 and A2 stay, and these three `contributesTo` links are the right answer for the rebuild comparison. The four still have no priority order: never infer a precedence between them.
2. **Registry link: yes.** The trial project's rule R-0011 (dependency boundaries) enforces its intent about layered decoupling. So B3 stays.

## Part A: intent-modeling proposes missing links

Evidence: the trial model has 4 intents and 8 constraints, and no problem, assumption, obstacle, exclusion, `contributesTo` or `derivedFrom`. A `query` on one intent returned empty `up` and `down` paths, so the model supports no prediction of the real intent or of what comes next. `check` warned only about signals. This is one project, and the owner confirmed that real links are missing (answer 1).

### A1. `scripts/intent-check.mjs`: warn about an isolated intent

```js
const supported = new Set(intents.flatMap((e) => list(e, 'contributesTo').map((link) => link.intent)));
// in the existing loop over intents
const addresses = Array.isArray(entry.addresses) && entry.addresses.length > 0;
if (!addresses && !list(entry, 'contributesTo').length && !supported.has(entry.id)) {
  warn(at, 'isolated: names no problem it addresses and no intent it contributes to');
}
```

`list()` keeps only objects and `addresses` holds ID strings, so do not use `list()` for it. An intent that others contribute to is exempt; otherwise a linked top goal would warn forever. Add tests to `evals/intent-check.test.mjs`.

### A2. `references/update.md`: infer the link

Add to step 3:

> **Link each intent.** For a drafted or related intent that names no problem and no link to another intent, infer what it serves: the problem it addresses or the intent it contributes to. List these links after the edit, not inside it: one line each, marked **inferred**, with the reason and any assumption the link depends on. If you find no link the sources support, say that the intent stands alone. Never invent a link to clear a warning.

Add to step 4:

> One confirmation covers the edit and the listed links, except those the user strikes. Save accepted links as `endorsed`.

The links stay outside the edit because ablation round 3 put open points into the proposal and six cases drafted them as entries ([evaluation](../../../incubator/intent-modeling/evaluation.md#ablation-round-3-2026-12-11)). Make the rule "draft only what the user decided" and the **Done when** of step 3 agree with the new text.

## Part B: one rule where the skills meet

Line numbers refer to `incubator/homeostat/candidate/homeostat/` at the baseline.

| ID  | Finding                                                                                                                                                                                                                                                                                                                                                                               | Change                                                                                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | **Confirmation contradicts; most serious.** `references/setup.md:94` and `:132` write INTENT from the confirmed playback and confirm it in the diff review, with one reply for everything. `assets/approval.md:20` sets a change of INTENT meaning to `ask`. intent-modeling saves only after the user confirms the exact edit, and a confirmed meaning does not confirm its wording. | Setup shows the exact INTENT entries and saves them only after the user's reply. The approval table covers creating INTENT, not only changing it. The take-effect text agrees.                                                                                                                                 |
| B2  | **Two routes to INTENT.** The root line in `references/setup.md:104` fires only "before you change it" and is the only line the harness adds. `assets/harness-agents.md:19` links the raw JSON. intent-modeling adds its own line: query INTENT before answering about goals, scope, priority, risk, impact, trade-offs or done. The trial project rewrote the router row by hand.    | The root line and the router row fire on those kinds of question. The row says to read INTENT through its query script when the project has one, and the file otherwise. Each skill adds a routing line only when no existing line leads to INTENT, so step 5 of intent-modeling's `update.md` may change too. |
| B3  | **Links unused.** Both scripts accept each other's IDs, but the trial project's 16 registry rules and 8 INTENT constraints do not refer to each other. This is only a lead, because its INTENT was rebuilt after its registry.                                                                                                                                                        | When a new registry rule enforces an intent or constraint in INTENT, fill `Derived from` with its ID. Confirmed by answer 2.                                                                                                                                                                                   |
| B4  | `references/checklist.md:18` requires a check script that homeostat does not ship. `references/doctor.md:37` uses the old word "outcome".                                                                                                                                                                                                                                             | Make the script requirement conditional, and use the current term.                                                                                                                                                                                                                                             |

## Verify

1. **Rebuild comparison (Part A).** Put an anonymized snapshot of the trial project's six sources in the evals. Run the old and new text through `npm run eval:nvidia` with `--repeat 3 --cache off`. The owner marks once which links are right; grade automatically after that. The case replaces a low-value one, so the count stays flat; propose which one to the owner.
2. **Regression.** Run the change suite and watch false edits and extra questions. Run the existing consult suite and homeostat's router suite for B2.
3. **Three modes (Part B).** In each mode there is one confirmation rule, one route to INTENT, no duplicate line and no reference to something absent.
4. **Repository checks.** `npm test`, `npm run check` and `npm run skill:check`. The two `intent-format.md` copies stay identical.
5. **Keep or revert.** Keep Part A only if right links rise and invented links and false edits do not clearly rise.
6. **Real agents.** The owner runs the Claude Code and Codex trials.

Change only the incubator packages. The published snapshots change through the release sequence. Show the owner the diff and results before the PR.

## Result, 2026-12-14

- **A1** is implemented as proposed. It is the part that makes the agent propose the missing links.
- **A2** is three short passages instead of the proposed text. The longer text did not raise right links on a rebuild from sources (14 of 15 against 13 of 15), so the owner asked to keep only what works. On an existing flat model, the short text keeps the links marked **inferred** and free of invented problems ([evaluation](../../../incubator/intent-modeling/evaluation.md#linked-intents-2026-12-14)).
- **B1** keeps setup at two decisions: the diff review shows the exact INTENT entries, and they are saved after the reply, together with the router row and the links that name them.
- **B2, B3 and B4** are implemented as proposed ([evaluation](../../../incubator/homeostat/evaluation.md)).
- **Open:** the real-agent trials (Verify, item 6), and the low-value change case that the flat-model case replaces.

## Considered and not planned

| Proposal                                                            | Decision                                                                                                                                                                                                       |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A field for capacity limits against policy constraints              | No: `origin` and `derivedFrom` express it. Possible later: say that tightening a root forces its derived rules to change, while relaxing it only prompts a review of each.                                     |
| Necessary and alternative refinement (`allOf`, `anyOf`)             | Deferred: a script cannot find a missing intent that nobody declared, without domain templates.                                                                                                                |
| Context states and transitions, and a `predict` command             | No: too heavy, and the script retrieves paths while the agent reasons. Possible later: record what would show that an assumption is broken.                                                                    |
| A contrast question for every gap                                   | Only when two readings lead to different work, and "neither" is a valid answer.                                                                                                                                |
| AsciiDoc, DOT, CUE, Datalog, Parquet, EDN or Org files in homeostat | No: the files must work for any agent with plain reads, and no project has shown a need.                                                                                                                       |
| Numbered stage folders, a generated `AGENTS.md` and a progress log  | No: changing folders does not clear a session's context, a generated entry file goes stale and collides between sessions, and a step log is bookkeeping. A project with a repeated pipeline may choose stages. |
