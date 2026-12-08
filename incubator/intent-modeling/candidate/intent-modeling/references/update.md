# Create or change INTENT

Use this maintenance workflow to create `INTENT` or keep `INTENT.json` aligned when execution feedback, an epic check, or an owner decision changes stable project meaning.

Change `INTENT` only when its stable meaning changes. The **intent owner** is the person who may confirm the project's intent, and must confirm the exact change before you write. These reasons can lead to a change:

- the intent owner changes an outcome, reason, scope item, constraint or link between outcomes;
- execution feedback or evidence disproves an assumption, and the intent owner decides what should change.

Before editing `INTENT.json`, triage any mismatch into four cases:

1. **Implementation bug** (code disagrees with confirmed intent) -> report a code problem; do not edit `INTENT`.
2. **Unmodeled obstacle** (work met acceptance or hit an obstacle not in the plan) -> fix the plan or assumptions first; do not edit `INTENT`.
3. **Model wording defect** (`INTENT` wording is unclear while the underlying intent stayed the same) -> clarify wording under the same ID after owner confirmation.
4. **Owner-confirmed intent shift** (the intent owner explicitly changed the outcome, scope, constraint or reason) -> edit `INTENT` under a new ID and retire the old ID without reusing it.

## 1. Prepare

1. Find the intent owner in the project's instructions or harness README. If the project names no one, ask the user once: "Do you decide this project's intent?" Use the answer for this task. If the intent owner is not known or available, keep the file unchanged and report the open question.
2. Find the file with the project's agent instructions. If it exists, keep its location and format unless the intent owner asks for another one. If several files exist, ask the intent owner which one to use.
3. For a new file, use the user's chosen location, then the project convention, then `harness/INTENT.json`.
4. For a new file, read the [INTENT format](intent-format.md). Include its path in the agent instructions as part of the proposed change.
5. For an existing file, use its own format. Read the [INTENT format](intent-format.md) if the file uses that format.
6. Draft only the requested change. If a source does not support part of the meaning, leave that part out and mark it as a question. Ignore off-topic small talk and random tangents; do not turn unrelated remarks into scope exclusions or constraints.
7. For an existing legacy or brownfield system (stale docs, undocumented quirks, workarounds):
   - **Slice, do not boil the ocean:** model only the active slice needed for the current change (`maturity: "experiment"`), not the whole monolith.
   - **Observed behavior is not confirmed intent:** code, configs, and old docs are behavioral evidence of current implementation, not owner-confirmed intent. Draft inferred purposes as `proposed` (`agent-proposal`) and never save them unconfirmed or mark them `stated` until the intent owner confirms them (becoming `endorsed` or `stated`).
   - **Chesterton's fence:** do not assume an unexplained legacy constraint or quirk is either useless or sacred—surface it as an open question (`unknown`) for the intent owner before removing or codifying it.

**Done when** any mismatch is triaged, the draft has a source for each change of meaning, and the intent owner is known.

## 2. Confirm

1. Show the exact edit, affected IDs and sources.
2. When proposing an `endorsed` (agent-worded) entry—or when the intent owner says "sure, go ahead and record it" to vague, unbounded prose (such as "keep workshops engaging")—do not write it as `stated` yet; test one concrete `allows` / `rejects` contrast first so both sides agree on what the wording rules in and out.
3. If the intent owner's request already states concrete, bounded new meaning and the edit adds nothing else, use the request as confirmation. Otherwise, wait for explicit owner confirmation after boundary testing before writing.
4. If the intent owner corrects the edit, return to step 1.

Confirmation must cover the meaning. Approval of a plan, code or pull request does not confirm the meaning unless it names the intent change. A name or status in the file does not prove confirmation. If the confirmation did not come from the intent owner found in step 1, keep the file unchanged and report this.

**Done when** the intent owner has confirmed the exact edit, or the file is unchanged and the open question is reported.

## 3. Save and check

1. If the project has no version history, get the intent owner's approval before you remove old text.
2. Apply only the confirmed edit and update the file's date.
3. Keep the same ID when only the explanation is clearer. Use a new ID when the intent is different, record the replaced ID in `retired`, and never reuse a retired ID for a different meaning.
4. Remove entries and links that the confirmed edit replaces. Remove a source when no entry uses it.
5. Read the file back. Check it against the rules for its format. For the INTENT format, use its **Done when** condition.
6. Find each open epic that uses a changed part. Report the effect. Change an epic only after its owner approves the exact change.

**Done when** the saved change matches the confirmed edit, the file passes its format check, and each affected open epic is reported. If you cannot read the epics, report that they were not checked.
