# Write the epic

1. Read the live state just before you write. If an input to the calculation changed, return to the calculation step of the current path.
2. Add or change only the approved text outside the generated section.
3. Write the latest script output:
   - If there is one start marker followed by one end marker, replace the text from `<!-- to-epic:start -->` through `<!-- to-epic:end -->`.
   - If there are no markers, add the section at the end.
   - If the markers are incomplete, repeated or in the wrong order, ask the user.
4. Keep all other text, including each `## Intent check`.
5. Read the epic back.

**Done when** the epic contains the approved text, and its generated section matches the latest script output. If anything failed, was skipped or does not match, report it and the result **incomplete**.

## Template

For a new epic, use this order. Add **Priority** only when a person chose an order and the tracker has no priority field. If the project has its own epic template, put the generated section in a suitable place in that template.

```markdown
## Intent

<What this epic should change, and why. Link to INTENT if it exists.>

## Exit criterion

<A result that a person can observe when the epic is complete.>

## Priority

1. #<ticket>

<The exact script output, including both markers.>
```
