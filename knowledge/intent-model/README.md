# Intent model experiment

Date: 2026-12-08. Maturity: experiment. The file passes the `intent-check` checker. Agent judgment and effects on real work have not been tested.

[INTENT.json](./INTENT.json) records the stable intent of the harness skill set: its intents, problems, constraints and exclusions. It should change rarely but help agents make judgments. The owner chose the file name and approved this smaller content.

The owner is building a skill set, not a mechanized system. Agents read and reason with this file. It does not need a rule engine, and the project does not include an OWL reasoner.

## Applicability

Use this experiment to understand or question the harness skill set. It is not the standard format for other projects. Use original owner decisions, current project rules and evidence when they differ from the file, and report the difference.

Solutions, skill boundaries and open questions stay in the [concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md). [GLOSSARY.md](../../GLOSSARY.md) defines terms. It complements the intent but does not replace it.

## Use or change it

The draft [`intent-modeling`](../../incubator/intent-modeling/README.md) skill owns the rules for this file. The skill package does not depend on this folder.

- [Use INTENT](../../incubator/intent-modeling/candidate/intent-modeling/references/use.md): reason with the file to predict needs, limits, next steps and blast radius, without changing it.
- [Build or extend INTENT](../../incubator/intent-modeling/candidate/intent-modeling/references/update.md): confirm and save a change.
- [Maintain INTENT](../../incubator/intent-modeling/candidate/intent-modeling/references/intent-check.md): keep the file current.
- [INTENT format](../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md): the current fields, sources and checks.

For example, ask an agent:

> Read `knowledge/intent-model/INTENT.json` and the "Use INTENT" rules linked in this folder's README. Judge a proposal to add an implement skill. Show the IDs used, and do not edit the files.

## Evidence and limits

- [Intent modeling principles](./intent-modeling-principles.md): distilled lean-skill philosophy, anti-bloat guardrails, and links to research notes `0010`–`0013`.
- [Experiment record](../../research/harness/agent-driven-delivery/0004-intent-json-matches-selected-owl-results.md): checks for versions 1 and 2, before the current format. Do not give this record to an agent that is being tested, because it contains expected results.
- [Structured data research](../../research/harness/agent-driven-delivery/0003-structured-intent-data-also-needs-change-control.md): evidence and limits for structured formats.

The file records one link between intents and no signals, assumptions or obstacles, because no source states them. The checker warns that seven intents have no achievement signal. Constraint checks depend on agent judgment.

The owner's source quotes are translations from Chinese. The original conversation is not stored in the repository. The owner has not reviewed the exact wording of the converted file.

## Revision record

- 2026-12-01: The owner asked for `INTENT.json` as an experiment in this project's knowledge. The agent wrote version 1 and checked selected results with an OWL reasoner.
- 2026-12-02: The owner approved a smaller version. Version 2 keeps outcomes, reasons, scope and constraints, and one type of link between outcomes. Version 1 is in commit `2c635d90c9a62307fc9c6428f726bcfe03a9ad6c`.
- 2026-12-02: The judgment steps and change rules moved to the draft `intent-modeling` skill. The content of `INTENT.json` did not change.
- 2026-12-08: Added [intent-modeling-principles.md](./intent-modeling-principles.md) distilling research notes `0010`–`0013` with a strict lean-skill guardrail.
- 2026-12-08: Converted `INTENT.json` to the current INTENT format. Sources and meaning are unchanged: outcomes became intents, one reason became a problem with an actor, the scope item became a constraint and an exclusion, and other reasons were dropped.
