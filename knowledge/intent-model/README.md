# Intent model experiment

Date: 2026-12-01. Maturity: experiment. An OWL reasoner checked selected results. Agent reasoning and effects on real work have not been tested.

[INTENT.json](./INTENT.json) describes the intent of the harness skill set. It tests whether a small structured model can help agents understand what the owner wants, use OWL-style reasoning and find what is missing. The owner chose the file name and this experiment.

The owner is building a skill set, not a mechanized system. Agents read and reason with this model. It does not need a rule engine, and the project does not include an OWL reasoner.

## Applicability

Use this experiment to understand or question the harness skill set, or to compare agent reasoning with and without the model. It is not the standard format for other projects. Use original owner decisions, current project rules and evidence when they differ from the model, and report the difference.

A glossary defines terms. This model also connects desired outcomes, the means to reach them, constraints, sources and unresolved questions. It does not replace [GLOSSARY.md](../../GLOSSARY.md), and the glossary does not replace it. The two complement each other: the glossary explains words that the model uses, and the model records the intent that those words help to express.

## Use the model

`INTENT.json` owns the reasoning steps, result labels and change rules. Read `reasoning` first. For example, ask an agent:

> Read `knowledge/intent-model/INTENT.json` and follow its `reasoning` instructions. What does `harness-evolve` aim to achieve, and which constraints apply to it? Show the IDs used. Keep inferred results, contradictions, gaps, suggestions and unknowns separate.

To examine a change, describe it as a temporary fact:

> Temporarily assume that `project-checks` has `runtimeDependsOn` to `harness-evolve`. What follows, and does the model contain a contradiction? Do not edit the file.

The model uses OWL names for its logical rules, but it does not use an OWL file format. An agent may make mistakes when it applies the rules. Its answer does not have the guarantees of an OWL reasoner. Even a correct inference can be wrong in practice if its premises or axioms are wrong.

## Evidence and open questions

- [Experiment record](../../research/harness/agent-driven-delivery/0004-intent-json-matches-selected-owl-results.md): reasoner checks, limits and the next agent test. Do not give this record to an agent that is being tested, because it contains the answers.
- [Concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md): the wider design and the status of each decision.
- [Structured data research](../../research/harness/agent-driven-delivery/0003-structured-intent-data-also-needs-change-control.md): evidence and limits for structured formats.

The model's open questions are in `openQuestions`. The main design question is which parts of the harness may need a skill during normal work and which must work without one.

The owner's source quotes are translations from Chinese and were copied from the conversation. The original conversation is not stored in the repository. The owner must check the translations. Items marked `endorsed` or `proposed` need particular attention during review.

## Revision record

- 2026-12-01: The owner asked for `INTENT.json` as an experiment in this project's knowledge. The agent wrote the first version and checked selected results with an OWL reasoner. The owner has not reviewed its content.
