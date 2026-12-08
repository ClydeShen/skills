# Intent check

An **intent check** finds out whether stable meaning still matches what the intent owner wants. Use it when execution feedback raises a mismatch, when an epic starts or ends, or when evidence shows that INTENT may be outdated. A completed ticket alone is not a reason for a check. The **intent owner** is the person who may confirm the project's intent.

If the project has no active INTENT, use the epic intent and stop.

## When an epic ends

Do this before the epic closes.

1. Compare INTENT with the intent owner's decisions and the epic's real results.
2. If the meaning may have changed, use [update](update.md).
3. Find open questions in the intent check of the most recently closed epic. Add each one that is still open.
4. Prepare a line for `## Intent check` in the epic, outside its generated section. Include the date and **no change**, **updated** with a link, or **unresolved**. For **unresolved**, give each question and the person who can decide. If there was an update and questions are still open, include both results.
5. Show the exact line and its epic. Write it to the tracker after the user approves it.

The record shows that someone checked. It does not prove that the check found every change.

**Done when** the approved record was read back from the epic. If it was not approved or could not be written, report the proposed line and the gap.

## When an epic starts or INTENT may be outdated

1. Select only the INTENT parts that the current work uses.
2. If an epic is starting, read the intent check of the most recently closed epic.
3. Confirm these parts with the intent owner if **any** of these is true:
   - an epic is starting, and the most recently closed epic has no intent check, or you cannot read its record;
   - an open question affects these parts;
   - other evidence conflicts with these parts.

   If none is true, use these parts. This includes the first epic, when no epic has closed yet.

4. To confirm them, play back these parts and ask what they mean **now**. If the owner's answer conflicts with other evidence, review the related decisions. Code and test results can show a mismatch, but not what the owner wants. For an unexplained legacy constraint or quirk, surface it as an open question (`unknown`) for the intent owner before removing or codifying it.
5. If the meaning changed, use [update](update.md). If it is confirmed without a change, use it for this work and leave the file unchanged.
6. If the intent owner cannot confirm a part, use their current explicit words or the confirmed epic intent. If neither is enough, pause the affected work and report the question. Continue unrelated work.

Earlier epics without a record stay as they are. The intent owner's current confirmation takes priority over an older record. When you evaluate a temporary compromise or exception during feedback, compare it directly against the original root outcome—not only against the last compromise—to prevent incremental drift.

**Done when** each selected part can be used, was updated, or has an open question, the person who can decide and the source to use until then.

## If a question stays open

If the same question is still open after two epics in a row, or after the project's own limit, stop patching INTENT. Two is only a starting value.

1. Find the cause: no one can decide, the direction changed, the file has too much detail, or nobody uses it.
2. Ask the intent owner to choose:
   - **Rebuild:** confirm a smaller INTENT for what they want now. Follow [update](update.md).
   - **Stop:** mark INTENT as stopped, remove its path from the agent instructions and use only epic intent. Show the exact edits. Apply them after the intent owner confirms them.
3. Until they choose, keep the file unchanged. Follow step 6 of **When an epic starts or INTENT may be outdated** for the affected parts.

**Done when** the intent owner's choice was applied and read back, or their decision is reported as open.
