# Research: INTENT.json matches selected OWL results

Date: 2026-12-01. Subject: can a small JSON intent model support a certain level of OWL reasoning or inference by agents? Context: the owner asked for [INTENT.json](../../../knowledge/intent-model/INTENT.json) as an experiment. They want skills to build the harness and do not want a mechanized system.

Conclusion: [measured] when `INTENT.json` was translated to OWL, its selected results matched the author's expected results in an OWL 2 RL reasoner. [inference] This supports the model's logic. It does not show that an agent can reason with it accurately or that it improves real work. A test with new agent contexts is the next step.

Confidence markers:

- **[official]**: a reader agent opened the source page and reported its text. The integrating agent did not open the page.
- **[measured]**: the result of a command run on 2026-12-01.
- **[inference]**: the author's judgment, with no direct evidence.

> Do not give this record or its answers to an agent that is being tested.

## Overview

| Question                                           | Recommendation                                                     | Strength of evidence                | Confidence  |
| -------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------- | ----------- |
| 1. What does OWL reasoning add?                    | Use its rules to make consequences and contradictions clear        | strong for the OWL rules            | [official]  |
| 2. Does this model express the selected OWL rules? | Use this version to test agents                                    | strong for the selected checks      | [measured]  |
| 3. Can agents reason with the model?               | Test agents that have not seen the design discussion or answers    | not tested                          | [inference] |
| 4. Should the project add a reasoning engine?      | No. Keep the model for agents and the reasoner as a test reference | owner requirement and design choice | [inference] |

## 1. OWL and agent reasoning

[official] OWL 2 is a logic-based language. A reasoner can find implicit facts and check whether statements can all be true. Missing information can be unknown under the open-world assumption. OWL is not a schema language for checking whether required information is present. [S1]

[official] OWL property domains and ranges add inferred facts. They are not input constraints. OWL also does not assume that different names refer to different things. [S1] `INTENT.json` explicitly says that different IDs mean different things.

[inference] The experiment separates these kinds of reasoning:

- **Inference and contradiction:** apply the recorded logical rules. If the premises and rules are true and the agent applies them correctly, the result is true.
- **Gap review:** look for information that this file should contain. This is a separate check that assumes the file should be complete for that question. OWL does not treat every missing fact as false.
- **Suggestion:** suggest a possible intent or missing link, then look for evidence. This resembles abductive reasoning. It may help with unclear requests, but its result is only a hypothesis.

An agent can do all three, but it may make mistakes. A skill must ask it to keep the results separate and show the IDs that it used.

## 2. Model

[measured] Version 1 has 31 items, 43 facts and 28 axioms. The axioms use subclasses, disjoint classes, property domains and ranges, transitive properties, subproperties, one property chain and one existential restriction. The model also has one negative fact.

[inference] Several choices keep the results within the owner's intent:

- `aimsAt` means that something is intended to help. It does not show that the approach works, is enough or is required.
- An inferred result has the weakest status among the items, facts and axioms it uses. Because most axioms are proposed, many inferred results are proposed even when the facts are stated.
- The model does not save inferred results as facts.
- It records the owner's words and an earlier agreement, even though their boundary is unclear. The owner said that skills make up and build the harness. The owner also generally agreed that some project parts must work when no skill is triggered. `question-skill-boundary` asks where the boundary is. The model does not choose an answer.

## 3. Reasoner checks

The author designed the model, wrote the expected results and ran the checks. The expected results were written before the first run. No result or axiom was changed to make the checks pass.

[measured] The temporary reference used Python 3.14.3, `owlrl` 7.6.2 and `rdflib` 7.6.0. A one-time script outside the repository translated the model to RDF and applied OWL 2 RL rules. The project does not use the script or its dependencies. The script also found no duplicate IDs, missing references or invalid statuses. The model had no contradiction before the temporary changes below.

### Inferences

| ID  | Question                                                                 | Result [measured] | What it tests                                  |
| --- | ------------------------------------------------------------------------ | ----------------- | ---------------------------------------------- |
| R1  | Does `harness-setup` aim at `outcome-less-attention`?                    | Yes               | Subproperty and transitive property            |
| R2  | Does `constraint-human-gates` apply to `harness-evolve`?                 | Yes               | Transitive `partOf` and inherited constraint   |
| R3  | Does `constraint-language-neutral` apply to `intent-modeling`?           | Yes               | Inherited constraint                           |
| R4  | Is `project-verification-guide` a `ProjectElement`?                      | Yes               | Property range                                 |
| R5  | Is `project-verification-guide` a `LastingProjectPart`?                  | Not inferred      | A property range does not give a narrower type |
| R6  | Does `model-intent` precede `verify`?                                    | Yes               | Transitive property                            |
| R7  | Does `harness-plan` aim at `outcome-structure-correct`?                  | Yes               | Subproperty and transitive property            |
| R8  | Does `constraint-independent-verify` apply directly to `harness-verify`? | Not inferred      | `guides` does not pass on constraints          |
| R9  | Does `harness-verify` aim at `outcome-function-correct`?                 | Not inferred      | Related activities do not share every outcome  |
| R10 | Does `constraint-language-neutral` apply to `project-checks`?            | Not inferred      | Constraints do not pass to the larger whole    |

"Not inferred" means unknown, not false. R5 and R8 to R10 are four results that might seem likely but do not follow from the model.

### Temporary changes

| ID  | Temporary change                                                                      | Result [measured] | What it tests                             |
| --- | ------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------- |
| C1  | `project-checks` needs `harness-evolve` during normal use                             | Contradiction     | Lasting project parts do not need skills  |
| C2  | `glossary` replaces `intent-model`                                                    | Contradiction     | Negative fact                             |
| C3  | `team-skill` is both a `Skill` and an `Outcome`                                       | Contradiction     | A solution is not the desired outcome     |
| C4  | `harness-system` needs `skill-set` during normal use                                  | No contradiction  | The boundary of the whole harness is open |
| C5  | `project-checks` needs `glossary`, and `glossary` needs `skill-set` during normal use | Contradiction     | Transitive runtime dependency             |

The absence of a contradiction in C4 does not make the change correct. It is the question that the owner still needs to answer.

### Gap review

[measured] After the glossary was linked to the intent model, the closed check found one means with no path to an outcome: `project-verification-guide`. Before that link, it also found `glossary`. Every outcome had a path from at least one means. This was a separate query, not OWL inference.

[inference] The verification guide is an agent's proposal. It may support correct functionality, but the model has no such link. This does not prove that the guide is unnecessary. It asks the author to identify its purpose or remove it. The glossary now supports the intent model, and its path to an outcome follows from that link. The owner was still exploring this boundary when they described the role, so the link is a current statement, not a final design.

## 4. What these checks do not show

- The model correctly translates the owner's intent. A consistent model can still be wrong.
- The selected checks cover every consequence. The reasoner was not used to review all inferred facts.
- The status of inferred results is correct. OWL does not model this project's status rule, and the reference script did not calculate it.
- An agent follows the rules, finds gaps or makes useful suggestions.
- The model improves requirements, plans, code or user effort.

OWL 2 RL supports part of OWL 2. Passing these checks does not establish results for every OWL rule.

## 5. Next agent test

Use fresh agent contexts that have not seen this note, the design discussion or the expected results. Use the same questions, model, tools, instructions and limits where possible. Put each condition's material in a separate location that does not include this record. Compare:

1. A short prose description of the same intent.
2. The same items, facts and sources in JSON, without the axioms or reasoning instructions.
3. The complete `INTENT.json`.

Check that the first two contain the same information as the third, except for the parts being tested. Give all three conditions the same questions and answer format. Repeat the questions across several runs. Include the reasoner questions above and new ones written by someone who did not write the model. Use the OWL reference only to score inference and contradiction. Check derived statuses separately against the model's weakest-status rule. Ask the owner to judge gaps and suggestions about intent without seeing which condition produced them.

Measure:

- Correct inferences, contradictions and unknown answers
- Claims that the model does not support, especially causes, effects and requirements
- Steps that use the correct IDs
- Results with the correct label and weakest status
- Useful gaps or questions that the owner accepts
- User effort, time and context use

Use a separate set of real requests with known intent to compare an agent alone, an agent with `grilling`, and an agent with intent modeling. Include normal requests, pseudo-requirements and requests with missing information. Reasoning questions alone cannot show whether the approach helps users.

Stop or simplify the approach if the complete model does not improve results over the other conditions, or if its added cost outweighs the benefit.

This note records an experiment, not a skill evaluation result. Evaluate a future skill through this repository's approved evaluation process.

## Relation to existing constraints

- The concept draft does not use an OWL file format, graph database or ontology service. This experiment keeps that limit. Its JSON uses OWL names for rules, while the reasoner is only a test reference outside the project.
- The owner chose a skill set, not a mechanized system. The model contains its reasoning instructions for agents and adds no new program to the project.
- The glossary remains the source of truth for shared terms. `INTENT.json` does not redefine repository terms or change project rules.

## Not verified

- The owner's translations, model content, endorsed details and proposed relationships.
- Agent reasoning or any benefit in a real project.
- OWL results beyond the checks listed above.
- Parts of the OWL primer that the reader agent did not receive as page text. This note does not use its summaries of those parts.

## Decisions for the owner

- Review the model's meaning, especially the translated quotes, `aimsAt` links and proposed skills.
- Answer `question-skill-boundary`. Recommendation: let skills guide work that needs judgment, while existing project checks, instructions and records continue to work without a skill.
- Approve the test with fresh agents before it starts, because it will use more agent runs.

## Sources

- **[S1]** [OWL 2 Primer, second edition](https://www.w3.org/TR/owl2-primer/), W3C Recommendation, 2012-12-11. A reader agent opened the page and quoted Sections 1 to 4.7. Claims from its summaries of later sections were not used.
- The [intent model](../../../knowledge/intent-model/INTENT.json) and the temporary OWL 2 RL check described above.
