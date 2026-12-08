# Research: structured intent data also needs change control

Date: 2026-12-01. Subject: should intent modeling save its result as structured data? Context: the owner wants this for the [harness skill concept](./0002-an-intent-model-anchors-the-harness-skills.md#37-a-small-stable-record-for-judgment). Their reasons are that research suggests agents change structured data by accident less often than prose, and that programs can use it more easily.

Conclusion: [inference] use structured data as the saved form of the intent model. Programs can check its shape, references and changes, so this choice does not depend on JSON itself preventing accidental edits. The evidence for that effect is limited. Schema checks, comparison with an accepted version and proof of who approved a change provide the protection. Discuss the intent in natural language before saving it as data.

Confidence markers:

- **[official]**: a reader agent opened the source page and reported its text. The integrating agent did not open the page.
- **[official · summary only]**: a model-written summary of the source page was used because the page text was not available.
- **[inference]**: the author's judgment, with no direct evidence.

Separate web reader agents opened the sources below. This note uses their reports, and no experiment was run.

## Overview

| Question                                          | Recommendation                                                              | Strength of evidence                             | Confidence  |
| ------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------ | ----------- |
| 1. Does JSON prevent accidental changes?          | Treat it as a possible benefit, not a protection                            | weak: one practical report and related results   | [official]  |
| 2. Can programs use structured data more easily?  | Use IDs, types and references for checks and impact analysis                | strong for what programs can do; result untested | [inference] |
| 3. Should the agent do all its reasoning as data? | Discuss and reason in natural language, then save the result as data        | mixed                                            | [official]  |
| 4. What protects the meaning?                     | Compare changes, prove authority and check the source as well as the schema | design reasoning; needs a trial                  | [inference] |

## 1. Evidence on accidental changes

### Anthropic's long-running agent harness

[official] In an article published on 2025-11-26, Anthropic describes a feature list with `category`, `description`, `steps` and `passes` fields. After some experimentation, the team chose JSON because "the model is less likely to inappropriately change or overwrite JSON files compared to Markdown files." [S1]

[official] The article reports no controlled comparison or measurements. Agents were also told to change only the `passes` field, with a strong instruction not to remove or edit tests. [S1] [inference] The observation supports the owner's idea, but it does not show how much of the effect came from JSON, the limited field or the instruction. It also says nothing about YAML.

### DELEGATE-52

[official] DELEGATE-52 tests long editing workflows across 52 domains by making edits and then reversing them. It reports better results in programmatic domains and worse results in natural language and niche domains. [S2]

[official] The evidence does not show that structured formats are always safer:

- The study does not compare the same content in JSON and prose. Domain, content and scoring method also differ.
- In a separate analysis of one model and single round trips, the category averages were 95.56 for Code & Configuration, 94.36 for Creative & Media, and 91.52 for Structured Records. Structured Records scored below Creative & Media.
- Structural density had a small positive correlation with the score in that analysis (Cohen's d = 0.119). This does not show cause and effect.
- The authors describe the problem as sparse but severe errors. Critical errors accounted for 80–98% of the total degradation. [S2]

[official · summary only] The page summary also reports worse results for larger documents and for tested agentic tool use. Its numbers were not verified, so they are not used here. [S2]

[inference] This supports small records, checks after each change and comparison with an accepted version. A valid file can still contain a serious error.

## 2. Evidence on generating structured output

[official] "Let Me Speak Freely?" reports weaker reasoning under format restrictions, but better results on some classification tasks. Its two-step method answers in natural language before converting the answer to a format. For most tested models, its results were nearly the same as unrestricted natural language. The study used simple schemas, limited datasets and models that did not include more powerful options. [S3]

[official] A rebuttal from .txt, a group that works on structured generation, says that the study used different prompts and confused structured generation with JSON mode. In its tests on one 8B model, structured generation scored higher than unstructured generation. It did not report variation between runs. [S4]

[inference] The results conflict and do not test intent modeling. Reasoning in natural language first is still a useful default, because it lets a person explore an unclear idea before the structure fixes it. The conversion can also lose meaning, so it needs its own check.

### Comparing formats

[official] KG-LLM-Bench tested seven models on questions about a graph of 200 relationships. JSON had the highest average score (0.42). Turtle scored 0.35 and JSON-LD scored 0.34. Average input size was 4,505 tokens for JSON, 2,903 for YAML, 8,171 for Turtle and 13,503 for JSON-LD. Results varied by model: Claude 3.5 Sonnet did best with Turtle, and Nova Pro did best with JSON-LD. Its tasks were questions about a graph. They did not test accidental edits, and the reader agent's summary reports no tests of creating or editing graphs. [S5]

[official · summary only] The summary gives YAML a score of 0.406. [S5]

[official] CallNavi compared JSON and YAML input and output in four quantized local models. JSON output was valid more often than YAML in most results, but not all. Some results were not explained. Its tasks were function calls, not intent records. [S6]

[official] JSON-LD uses JSON syntax, but its arrays are unordered by default. Turtle allows several ways to write the same relationships. SHACL checks RDF graphs. YAML comments are not part of its data. [S7–S10] [inference] JSON and YAML can represent the current model with stable IDs and references. RDF formats add value when the project needs global identifiers, shared vocabularies or RDF tools.

[inference] For this model, agents and programs use many small, connected items. JSON is a good first choice. Plain YAML is an alternative if people often edit the file. A mostly YAML file with a short Markdown section can work, but the Markdown must not repeat or change the structured meaning. No test compared these choices for intent modeling.

## 3. What structured data does and does not provide

[inference] Structured data is useful even if its format does not prevent accidental changes:

| A program can check                                                                 | A program cannot establish                                                     |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Required fields, types and allowed values                                           | Whether the user wants the stated outcome                                      |
| Missing or broken references between sources, outcomes, actions, examples and plans | Whether an action will really cause the outcome                                |
| A confirmed item without the required evidence                                      | Whether a statement is true or accurately summarizes the evidence              |
| A risky unresolved question, when its risk is recorded                              | Whether the risk was judged correctly or an important question is missing      |
| A changed field, deleted item or linked evidence that may need another check        | Whether wording changed the meaning, or whether every affected item was linked |
| An approval from a verified person, when a trusted system provides it               | Whether that person understood the choice                                      |

Text inside JSON is still prose. A schema can accept an incorrect sentence, and an agent can change `assumed` to `confirmed` without making the file invalid. Keep the user's original words separate from the agent's interpretation.

## 4. Recommendation for the project

The owner later stated that the harness is built with skills and is not a mechanized system. These protections are options, not required programs. Agents use the model directly. Add a small check only when a real problem justifies it. The [INTENT.json experiment](./0004-intent-json-matches-selected-owl-results.md) uses no schema or command.

### Separate conversation, record and view

| Layer                | Form             | Purpose                                                                                   |
| -------------------- | ---------------- | ----------------------------------------------------------------------------------------- |
| **Conversation**     | Natural language | Explore the intent with questions, examples and trade-offs                                |
| **Intent record**    | Structured data  | Store the accepted meaning, its evidence and unresolved questions for agents and programs |
| **Readable summary** | Generated text   | Let people review the record without reading or editing data                              |

The record is the source of truth for the modeled result. The user's original words remain evidence. The readable summary is generated and is never edited as another source. If someone corrects the summary, update the record after someone with authority confirms the meaning.

JSON is a possible storage format. Anthropic's observation compared JSON with Markdown, and JSON Schema can check the record in many programming languages. This does not show that JSON is better than YAML. The final format needs a trial. A typed definition or another source can create the schema, but maintain only one definition by hand.

### Keep the model small

Use stable IDs, types and explicit references. Include only the parts that the task needs:

- **Sources:** the original words or evidence, with a link
- **Outcomes:** the desired change and its reason
- **Solutions:** proposed actions and the outcomes they should produce
- **Distinctions and invariants:** differences and conditions that must stay true
- **Examples:** a starting state, action and result that test an outcome or invariant
- **Claims:** facts and interpretations, their evidence and status
- **Questions:** unresolved choices and who can decide them

For example, a user asks for a refresh button. The request is confirmed, but its outcome is still an assumption:

```json
{
  "schemaVersion": 1,
  "id": "intent-refresh-list",
  "sources": [
    {
      "id": "source-request",
      "kind": "user-request",
      "quote": "Add a refresh button to the list.",
      "reference": "issue-12"
    }
  ],
  "outcomes": [
    {
      "id": "outcome-current-list",
      "change": "The user can trust that the list is current.",
      "reason": "The list may be missing updates.",
      "status": "assumed",
      "basis": ["source-request"],
      "decider": "user"
    }
  ],
  "solutions": [
    {
      "id": "solution-refresh-button",
      "action": "Add a refresh button.",
      "serves": ["outcome-current-list"],
      "status": "requested",
      "basis": ["source-request"]
    }
  ],
  "examples": [
    {
      "id": "example-source-change",
      "given": "The source changes while the list is open.",
      "when": "The user refreshes the list.",
      "then": "The list shows the new source data.",
      "checks": ["outcome-current-list"]
    }
  ],
  "questions": [
    {
      "id": "question-when-used",
      "text": "Would you press the button when updates are missing, or to choose when updates appear?",
      "decider": "user",
      "affects": ["outcome-current-list", "solution-refresh-button"]
    }
  ]
}
```

This example shows the relationships, not an approved schema. `basis` means that the source led to the interpretation, not that it proves it. A program can find that the outcome is still `assumed` and that a question affects it. A person must decide whether trust in the list is the real goal.

Do not add a general graph model, ontology language or rule engine. The later experiment uses OWL names for the model's rules, so agents can apply them. It does not use an OWL file format or add an engine. Add a direct reference or small check only when needed.

### Control changes

If trials show a need, consider these protections:

1. **Check the schema and references.** Stop when a required record is invalid, missing or cannot be checked.
2. **Compare the change with an accepted version.** Show each changed meaning by item ID. File formatting does not count as a change of meaning. Do not reuse an ID for a different meaning.
3. **Limit status changes.** Only evidence of the right decision can change `assumed` to `confirmed`. A schema check alone is not enough.
4. **Verify authority outside the record.** Refer to evidence that an agent cannot create for itself, such as a user's reply or an authenticated issue comment or approval. Check the author at the team's shared gate. A `confirmedBy` field written by an agent does not prove approval.
5. **Keep the source words.** If a quotation needs correction, point to the source and make the change visible. Let verify read the source, not only the summary.
6. **Find outdated evidence.** When an item changes, find linked plans, examples and results that need another check. A missing link does not prove that nothing else is affected.

On one device, the conversation or a local record may be the only evidence. An agent with write access may be able to change both the record and its evidence. Local checks reduce mistakes but cannot prove who approved a change. A shared gate provides stronger evidence.

Let agents edit the file directly at first, and check every change. Add a command that changes only approved fields if tests show that direct edits cause enough problems. The command must use the same checks, because an agent may bypass it.

### Place the record and handle conflicts

[inference] For a team, consider this split:

- The issue tracker owns the request, discussion, assignment and status.
- The repository owns the structured intent record and links to the issue.
- The issue shows a generated summary or a link. Product and business team members can review it without editing JSON.

This is a possible change to the earlier idea that request-specific intent stays in the plan or issue. The owner has not decided it. Small tasks may need no record. Decide later whether to keep request records after delivery. Keep only meaning that remains useful across tasks as shared project knowledge.

Use one file for each independent record and stable item IDs to reduce merge conflicts. Two valid changes can still conflict in meaning. Compare both with their shared earlier version, then ask the person with authority when the meaning conflicts. Do not settle it by the latest timestamp. Recheck the merged record.

Version the schema when its structure changes. A migration must preserve meaning, and its result needs checking. If a reader does not support a version, it stops instead of ignoring fields.

## 5. Test before adopting

Test format and protection separately:

| Format          | No change control | Same change control  |
| --------------- | ----------------- | -------------------- |
| Markdown        | Baseline          | Effect of protection |
| Structured data | Effect of format  | Combined effect      |

Use the same meaning, tasks, model, tools, instructions and limits. Markdown change control needs stable section IDs, and it must detect the same changes and use the same approval evidence. Include long sessions, unrelated edits, context compaction, parallel changes and a valid-looking change of meaning. Also include a small task that needs no record. If YAML is considered, test it as another format.

Measure:

- Unwanted changes to meaning, and how many the checks find
- Meaning lost when the conversation becomes data
- False alarms and unnecessary stops
- User effort, total time and context use
- Time needed to recover after a change or merge conflict

People who do not know which format was used should compare changes in meaning with the source and the accepted version. Schema validity is not a measure of meaning.

## Relation to existing constraints

- The existing [setup checklist](../../../knowledge/harness/setup-checklist.yaml) and lifecycle checklist already pair YAML with schemas. They show that the repository can use structured records, but not that the format prevents accidental edits.
- The [shared skill research](../skill-repository/0004-shared-skills-need-a-project-contract-and-load-checks.md) proposes a project contract that other skills can read without the modeling method. Structured data is a possible form of that contract.
- The draft [does not need an ontology service or graph database](./0002-an-intent-model-anchors-the-harness-skills.md#32-what-the-intent-model-is). Structured data keeps that limit.

## Not verified

- Any effect of JSON, YAML or Markdown on accidental changes to an intent record.
- The unread parts of the DELEGATE-52 and format restriction papers. No numbers in this note come from summaries of those parts.
- The schema, checks, authority evidence and storage locations described here.
- Whether .txt's commercial interests affected its rebuttal. The page promotes structured generation but does not state product pricing.

## Decisions for the owner

- Which storage format should the first trial use? Recommendation: JSON with JSON Schema, with YAML as another option to compare if people need to edit the file.
- Should the repository own a request's structured intent record while the tracker owns its discussion and status? Recommendation: test this with a team workflow. Use a repository record for one person only when the task needs one.
- Who can confirm different kinds of meaning, and what counts as their approval? Recommendation: the user confirms the desired outcome; in a team, name a person with authority and check their approval at the shared gate.

## Sources

Opened by reader agents on 2026-12-01:

- **[S1]** [Anthropic: Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents): the practical report about JSON and the limited feature list.
- **[S2]** [LLMs Corrupt Your Documents When You Delegate](https://arxiv.org/html/2604.15597v1): selected sections and appendices. The middle of the paper and its last part were available only as summaries.
- **[S3]** [Let Me Speak Freely?](https://arxiv.org/html/2408.02442v3): the main text and the start of the appendices. The rest was available only as a summary and was not used.
- **[S4]** [Say What You Mean](https://blog.dottxt.ai/say-what-you-mean.html): the full rebuttal.
- **[S5]** [KG-LLM-Bench](https://arxiv.org/html/2504.07087): the main results and Table 3. Table 5 and the limitations were available only as a summary.
- **[S6]** [CallNavi](https://arxiv.org/html/2501.05255): Section 8.5 and Table 8.
- **[S7]** [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/), **[S8]** [RDF 1.1 Turtle](https://www.w3.org/TR/turtle/), **[S9]** [SHACL](https://www.w3.org/TR/shacl/) and **[S10]** [YAML 1.2.2](https://yaml.org/spec/1.2.2/): selected page text. Summaries of unread parts were not used.
