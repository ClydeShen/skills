# Close an epic

Closed tickets show that work ended. The **exit criterion** shows whether the epic achieved its result.

1. Read the live state. List each ticket that is still open.
2. Check the exit criterion against the real result. Show the evidence.
3. Compare the estimated and the real context cost of each closed ticket, if the tickets record it. Report the sizes that were often wrong, so that the next split can correct them.
4. If the result does not meet the criterion, list what is missing. Suggest a new ticket or a decision. Keep the epic open unless the user accepts the exact gap and has authority to do so.
5. Suggest each item that applies:
   - If the project has INTENT and this epic has no `## Intent check`, suggest an intent check. Use `intent-modeling` if it is available. Otherwise, suggest that the person who may confirm the project's intent does the check.
   - If the epic has useful lessons, suggest `/homeostat retro` if `homeostat` is available. Otherwise, suggest a review of the lessons.
6. Start a suggested item only when the user asks for it.
7. Close the epic only when both conditions are true:
   - The user asked you to close it.
   - It meets its exit criterion, or the user with authority accepted the exact gap. If tickets are still open, the user also decided what to do with each one.
8. If you closed the epic, read its state back.

**Done when** the exit criterion has evidence or an accepted gap, each open ticket and suggested item is reported, and the epic's live state is confirmed. If the user did not ask you to close the epic, or a condition for closing is not met, confirm that its state is unchanged.
