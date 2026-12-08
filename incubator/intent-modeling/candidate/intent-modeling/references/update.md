# Build or extend INTENT

Say the user's intent back, find what the model is missing for it, and save the confirmed result in INTENT.

## 1. Play back

State the user's intent in your own words, in a few sentences:

- **Problem:** who has it, and in what situation
- **Outcome:** what should change, and why
- **Limits:** what must stay true or is out of scope
- **Solution:** what they suggested, if anything

Mark each part with its provenance. If one misunderstanding would change the work, end with the one question that resolves it. If the user corrects you, play back only the corrected part. If the user asked only for a playback, stop here. When they stated decisions about intent, such as a goal, a limit, a bet or a precedence, continue with steps 2 and 3 in the same reply.

**Done when** the playback covers each known part with its provenance, including any correction.

## 2. Separate the intent from the solution

A feature, screen, app or other deliverable is a solution, even when it is called a goal. If the request names one, find the change it is meant to cause before you draft anything. Check whether the solution causes that change or only treats a symptom, rests on a false assumption, repeats something that exists, or conflicts with INTENT. Recommend the smallest response that reaches the outcome; it can be to build nothing. The user chooses.

**Done when** the intent is stated without its solution, or the user chose the solution knowing the trade-off.

## 3. Draft from what was decided

Compare the intent with the related part of INTENT (`query`). Draft entries only for what the intent owner decided: an intent (goal or quality, with its signal if they gave one), its actor and problem, a constraint, a rejected direction with a lasting reason, a bet they accept, a precedence between intents, or a known obstacle. A deferral such as "not now" belongs in the tracker, not in INTENT. A rule from outside the project, such as a law or a supplier's terms, becomes a constraint only after its source is checked or the owner adopts it as their own decision.

A part the owner has not decided stays out of the draft. Ask about it only if the current work cannot go on without it; otherwise list it as open.

Find project facts yourself. For an existing system, model only the part the current change touches. Code and old documents show behavior, not intent: mark an unexplained rule or quirk **unknown** and ask the intent owner before you keep or remove it.

**Done when** each draft entry rests on a decision of the intent owner, and each undecided part the work needs is a question or listed as open.

## 4. Confirm

1. Find the intent owner in the project's instructions or harness README. If none is named, ask once: "Do you decide this project's intent?" If no intent owner is available, keep the file unchanged and report the open question.
2. Write the draft in the [INTENT format](intent-format.md), with only what a source supports, and show the exact edit, the affected IDs and their sources.
3. Wait for the intent owner's confirmation of the shown edit. Save at once only when the intent owner told you to make this change to INTENT, in concrete, bounded terms, and the edit holds nothing more. A change you infer from what they said, such as a retirement, a rewording or a state change, waits for confirmation. Approval of a plan, code or pull request confirms an intent change only if it names that change.

**Done when** the intent owner confirmed the exact edit, or the file is unchanged and the open question is reported.

## 5. Save and check

1. Use the file the agent instructions name. For a new file, use the user's choice, then `harness/INTENT.json`, and add its path to the agent instructions as part of the confirmed change.
2. Apply only the confirmed edit. Set `updated`, and `reviewed` on each entry the intent owner confirmed.
3. Keep the ID when only the wording becomes clearer. For a changed meaning, add a new ID and move the old entry to `retired`: `replacedBy` names the one entry that takes its place, such as the entry kept in a merge; `consider` lists the entries after a split.
4. Run `check`, fix each error and read the changed entries back.

**Done when** the saved file matches the confirmed edit and `check` reports no errors.
