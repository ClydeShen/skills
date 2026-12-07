# Intent model experiment

Date: 2026-12-02. Maturity: experiment. A reasoner checked the link rules. Agent judgment and effects on real work have not been tested.

[INTENT.json](./INTENT.json) records the stable intent of the harness skill set: its outcomes, reasons, scope and constraints. It should change rarely but help agents make judgments. The owner chose the file name and approved this smaller content.

The owner is building a skill set, not a mechanized system. Agents read and reason with this file. It does not need a rule engine, and the project does not include an OWL reasoner.

## Applicability

Use this experiment to understand or question the harness skill set. It is not the standard format for other projects. Use original owner decisions, current project rules and evidence when they differ from the file, and report the difference.

Solutions, skill boundaries and open questions stay in the [concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md). [GLOSSARY.md](../../GLOSSARY.md) defines terms. It complements the intent but does not replace it.

## Use or change it

The draft [`intent-modeling`](../../incubator/intent-modeling/README.md) skill owns the rules for this file. The skill package does not depend on this folder.

- [Judge the work](../../incubator/intent-modeling/candidate/intent-modeling/references/judge.md): use the file without changing it.
- [Create or change INTENT](../../incubator/intent-modeling/candidate/intent-modeling/references/update.md): confirm and save a change.
- [Intent check](../../incubator/intent-modeling/candidate/intent-modeling/references/intent-check.md): keep the file current.
- [INTENT format](../../incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md): check its fields and sources.

For example, ask an agent:

> Read `knowledge/intent-model/INTENT.json` and the "Judge the work" rules linked in this folder's README. Judge a proposal to add an implement skill. Show the IDs used, and do not edit the files.

## Evidence and limits

- [Intent modeling principles](./intent-modeling-principles.md): distilled lean-skill philosophy, anti-bloat guardrails, and links to research notes `0010`–`0013`.
- [Experiment record](../../research/harness/agent-driven-delivery/0004-intent-json-matches-selected-owl-results.md): checks for versions 1 and 2. Do not give this record to an agent that is being tested, because it contains expected results.
- [Structured data research](../../research/harness/agent-driven-delivery/0003-structured-intent-data-also-needs-change-control.md): evidence and limits for structured formats.

Version 2 has only one recorded link between outcomes, so it supports little logical inference. Scope and constraint checks depend on agent judgment.

The owner's source quotes are translations from Chinese. The original conversation is not stored in the repository. The owner has not reviewed the exact wording of version 2.

## Revision record

- 2026-12-01: The owner asked for `INTENT.json` as an experiment in this project's knowledge. The agent wrote version 1 and checked selected results with an OWL reasoner.
- 2026-12-02: The owner approved a smaller version. Version 2 keeps outcomes, reasons, scope and constraints, and one type of link between outcomes. Version 1 is in commit `2c635d90c9a62307fc9c6428f726bcfe03a9ad6c`.
- 2026-12-02: The judgment steps and change rules moved to the draft `intent-modeling` skill. The content of `INTENT.json` did not change.
- 2026-12-08: Added [intent-modeling-principles.md](./intent-modeling-principles.md) distilling research notes `0010`–`0013` with a strict lean-skill guardrail.
