# Working draft: an intent model anchors the harness skills

Date: 2026-12-01, updated 2026-12-02. Question: what must a collection of harness skills achieve, and which ideas should shape it? Context: this draft records a design discussion between the owner and an agent. Authority: the owner asked for this draft; they have not reviewed the document. Section 11 proposes a skill split, but the owner has not decided it. On 2026-12-02, the owner separately asked the agent to write three skills: [`harness`](../../../incubator/homeostat/README.md), [`intent-modeling`](../../../incubator/intent-modeling/README.md) and [`to-epic`](../../../incubator/to-epic/README.md). Their packages own the current instructions. This draft records the design and its status, and does not authorize a release.

Conclusion: the collection should leave a verification system in the project. The system starts from what the user wants to change, keeps that meaning intact through planning and code, and checks the result in real use. Correctness comes from two interactions that share a plan: plan with implement, and plan with verify. Whether this keeps a project stable over time is the core hypothesis and has not been tested.

## How to read this draft

The discussion was in Chinese. This draft translates and organizes it.

| Status         | Meaning                                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Stated**     | The owner said it.                                                                                                           |
| **Endorsed**   | The agent worded it, and the owner replied with general agreement. The direction is accepted; not every detail is confirmed. |
| **Proposed**   | The agent suggested it, and the owner has not clearly answered. It is not a decision.                                        |
| **Hypothesis** | It needs evidence, even if the owner agrees with the direction.                                                              |

A status at the start of a section or table applies to all of it, except where an item has its own status.

Existing [harness knowledge](../../../knowledge/harness/README.md) shows what the design must consider. It is the minimum, not text or structure to copy. pstack is a reference target ([cross-check](./0001-pstack-adds-verification-upkeep-but-no-enforced-gates.md)). The design must also consider the real development environment. (Stated)

**Stated:** pstack and Matt Pocock's skills are the good examples to inherit, extend or complement. A skill set should not slow agents down or reduce their reasoning. **Proposed:** treat low process and context cost as a quality criterion.

**Stated:** the owner's existing projects were built at different times, with different levels of understanding and without this skill set. They show what projects look like without it. Their present shapes are not templates. Later, the skill set should help to standardize them and fill their gaps. **Endorsed:** a feature that appears in several of them is not proof of need.

## 1. Purpose

**Stated:** the skills should help with three things:

1. Set up the harness of any new project.
2. Keep improving verification and learning while the project runs.
3. Extend the same system to a team that uses many people, agents and devices.

After setup, the system should form a positive loop. One person should carry less mental load across many sessions. A team should need less and less attention for code review, while the project develops steadily within the limits of its harness.

**Endorsed:** success means that people spend less attention while escaped problems do not increase. Use evidence to decide where less review is safe. Passing checks or installed tools do not prove success.

**Endorsed:** the project must keep its checks, instructions and records. They must work in a new session, with another agent, on another device, and when no skill is triggered. Skills set up, maintain and extend this system.

**Stated:** this is not a mechanized system. The whole harness verification system is made up of a series of skills, and the skill set builds it. Agents use the skills to reason and work. Existing tools such as linters, tests and hooks support them.

The boundary is open: which parts may need a skill during normal work, and which must work without one? **Proposed:** skills guide work that needs judgment. Existing checks, instructions and records continue to work without a skill.

## 2. How the system produces correctness

```text
              user intent
                   ⇅   elicitation, intent model, judgment
                  plan
              ⇅          ⇅
         implement      verify
     correct function   correct structure and meaning
              └────┬─────┘
       integrated result → real use
                   │
                   └→ correct the source of a deviation; learn
```

**Stated:** plan with implement makes the function correct. Plan with verify keeps structure and meaning correct. Neither result comes from one stage alone. The user → (orchestrator) → planner layer handles the risk that the plan itself is wrong. The orchestrator is optional.

**Endorsed:** implement and verify can both agree with a plan that is wrong. Passing both only shows that the result matches the plan. Evidence from outside this loop, such as user decisions, reliable external facts and real use, must be able to challenge the plan.

## 3. Find the intent

### 3.1 People often cannot say what they want

**Stated:** most users probably cannot say clearly what they want. The `grill-me` skill turns the interaction around: the agent helps the user express it. The owner considers this a very successful way to use agents.

[official] In version 1.3.1 of the installed skills, `grill-me` starts `grilling`. `grilling` follows decisions in dependency order and asks every question that is ready in each round. Each question has a recommended answer. The agent finds facts, and the user makes decisions. The skill waits for the user to confirm a shared understanding before it acts.

[inference] Three points affect the design:

- **An intent may form during the conversation.** The task is not only to extract a finished answer. The [Meta Thinking guidance](../../../knowledge/meta-thinking/meta-thinking-guidance.md#applicability) also notes that expressing and comparing options can shape preferences.
- **Interviewing does not replace a check of the request.** `grilling` works through the decisions in a plan or idea. Its text does not explicitly ask whether the request is a pseudo-requirement.
- **A short "yes" is weak evidence when the user is unsure.** `grilling` words each question so that "yes" accepts the recommendation. This saves effort, but it can steer the user. For an important choice, use a concrete contrast, example, consequence or prototype to learn what the user wants.

The design needs all three parts (Proposed):

| Part             | Question                                                                           |
| ---------------- | ---------------------------------------------------------------------------------- |
| **Elicitation**  | How can the user discover and express what they want with little effort?           |
| **Intent model** | What might be missing, confused, contradictory or ineffective?                     |
| **Judgment**     | Is there enough evidence to proceed, or should the agent investigate, ask or stop? |

The default depth of elicitation is open. `grilling` explores every branch, while [low-load proposals](../../../knowledge/harness/judgment-practices.md#9-low-load-proposals) limit questions, and Meta Thinking is meant for occasional use. **Proposed:** ask only questions whose answers could change the plan, use deeper elicitation when the risk or uncertainty justifies it, and let the user request or stop it. Popularity does not measure effectiveness; compare the methods on real tasks.

### 3.2 What the intent model is

**Stated:** this is the concept behind "mini ontology". It borrows useful ideas from ontology to build a system of meaning for cross-checking:

- What are the intent and concepts behind the request?
- If this is a pseudo-requirement, what does the user really want?
- After the intent is clear, is the resulting plan correct and executable?

**Stated:** the glossary in the existing knowledge cannot replace the intent model.

**Proposed:** the two have different purposes:

| Glossary                           | Intent model                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| Says what a term means             | Explains what should change, why it matters and why an action should change it |
| Keeps names consistent             | Finds gaps between the request, the intent, the plan and the result            |
| Can be correct for a wrong request | Can show that the request may be wrong, unnecessary or incomplete              |

The model may use glossary terms, but agreement on terms does not establish intent.

**Stated:** the two also complement each other. When a project has an intent model, the glossary explains the words that the model uses. The owner said they are still exploring these boundaries and finding what they want through the discussion. **Proposed:** let the intent model use a glossary term and link to it. Record only intent-specific meaning in the model, so that the same definition does not appear in two places. If a term needs a definition and the glossary lacks it, ask for the glossary to be updated. The model does not become a second glossary.

**Endorsed:** the model separates the **outcome** that the user wants from the **solution** that the user suggests:

```text
someone, in a situation, has a problem
  → wants a state to change, for a reason
  → suggests an action on an object
        does this action cause the desired change?
```

**Proposed:** use these questions to guide judgment. They are not fields to store for each request:

1. What does the user want to change, and why does it matter?
2. Which objects are involved, and which similar objects are different?
3. How does the current state become the desired state, and what must remain true?
4. Why should the plan be enough to cause the change, and what would disprove it?
5. Which claims come from the user or reliable evidence, and which are assumptions?

If the answer is already clear, no new record is needed. [Section 3.8](#38-layers-and-awareness) sets the two layers of intent. Only confirmed meaning that remains useful across epics becomes part of the project intent. Link to a type, schema or state machine that already expresses the meaning instead of copying it. Do not introduce OWL, a graph database or an ontology service unless a demonstrated need justifies it. (Endorsed)

The method combines ideas from three fields. The combination is this draft's design judgment. [inference]

- **Ontology** makes concepts, relationships and constraints explicit. Competency questions define what an ontology must be able to answer. [secondhand]
- **Goal-oriented requirements engineering** connects the reason for a request with what must be done. [secondhand]
- **Domain-driven design** gives people and code a shared language, and recognizes that a word can have different meanings in different contexts. [secondhand]

### 3.3 Cross-check 1: from the request to the intent

These signals suggest a possible pseudo-requirement. They do not prove one. (Endorsed)

| Signal                                                    | Possible meaning                                        |
| --------------------------------------------------------- | ------------------------------------------------------- |
| There is a solution but no desired change                 | A solution may have been mistaken for the need          |
| The action cannot affect the desired state                | The solution may not solve the problem                  |
| Only a symptom changes                                    | The need may be closer to the cause                     |
| One term mixes concepts, or one concept has many names    | People may mean different things                        |
| An assumption is false                                    | The problem may not exist, or may need a new definition |
| Existing behavior already provides the outcome            | Access, explanation or visibility may be missing        |
| The request conflicts with another intent or a constraint | The user may need to choose a trade-off                 |

The agent presents a likely reading and its evidence. The user decides what they want. If the user understands the trade-off and still wants the original solution, the agent follows that decision within safety limits and existing authorization. Building nothing can be the right result, but the user decides. (Endorsed)

For example, a user asks for a refresh button. This is a hypothetical example. (Endorsed)

| Possible intent                                                     | Better response                             | Is the button needed? |
| ------------------------------------------------------------------- | ------------------------------------------- | --------------------- |
| The list should always be current but misses updates                | Repair synchronization                      | Possibly not          |
| The user wants to know whether the list is current                  | Show when it was updated or its sync status | Not enough by itself  |
| The source cannot report changes, and the user needs them on demand | Refresh manually and show the result        | Yes                   |
| The user wants to prevent changes while reading                     | Refresh manually, or announce new content   | Yes                   |

First find out how synchronization works. If the intent is still unclear, ask one question that separates the possibilities: "When would you press it: when content is missing, or when you want to choose the time of an update?"

### 3.4 Cross-check 2: from the intent to the plan

Correct and executable are different properties. (Endorsed)

| Check                 | Question                                                                        |
| --------------------- | ------------------------------------------------------------------------------- |
| Meaning is preserved  | Does the plan use the objects, actions and states that the user meant?          |
| Nothing is missing    | Does each important intent have an action and an acceptance condition?          |
| Nothing is extra      | Does each piece of work serve the intent, a constraint or an established risk?  |
| The plan is enough    | If every step succeeds, will the desired state occur? Under which conditions?   |
| Nothing contradicts   | Does the plan conflict with ownership, constraints, invariants or another step? |
| The plan can run      | Are the prerequisites, access, environment, decisions and order in place?       |
| The plan can be wrong | Which example or check would expose an error?                                   |

The first five rows test correctness. "The plan can run" tests whether it is executable. The last row makes the conclusion testable.

A plan can succeed at every step and still fail. A refresh button can call an API and show a loading state, but if the API returns cached data, the list stays out of date. A suitable acceptance example changes the source, refreshes the list and checks the new content. (Endorsed)

For a higher-risk plan, an agent with a fresh context can read only the plan and state the user, the problem, the desired change and the exclusions. Compare its answer with the user's original words and the confirmed intent. This can reveal lost meaning. It does not prove that the plan is correct, because the source facts may be wrong and models may make the same mistake. (Endorsed)

### 3.5 Judgment

**Stated:** judgment belongs in this layer.

**Endorsed:** assess each claim that can change the plan. First find who or what can decide it:

| Claim                                          | Deciding evidence                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| Desired outcome, business meaning or trade-off | The user, or a person authorized to decide for the team                   |
| Behavior of an external system                 | Official documentation or an observed result                              |
| Current behavior of the code                   | The code and its observed results                                         |
| Earlier project decision                       | The current decision record; report conflicts                             |
| Reversible technical choice                    | Constraints, evidence and engineering judgment, within existing authority |

Code shows what the system does, not what it should do. Project history shows what happened before, not what the user wants now.

The [four-dimension confidence score](../../../knowledge/harness/judgment-practices.md#1-four-dimension-confidence) must not replace this evidence. Suppose the business meaning has an owner score of 0 and the other three scores are 1. The total is 3, so the current rule allows an agent to act and report afterward, even though only the owner can decide the meaning. **Proposed:** evaluate this gap as a possible change to the knowledge. This draft does not change that rule.

After judgment, the agent proceeds within its authority, investigates a fact, asks for a decision, or revises the plan. If development may not be needed, it presents the evidence and lets the user decide. Stop asking when another answer would not change the plan. (Endorsed)

### 3.6 A possible shared intent-modeling skill

**Stated as a design idea, not a decision:** consider layers of skills and reuse through a contract. An `intent-modeling` skill could provide a method that other skills try to reuse, in the way Matt Pocock's skills reuse `domain-modeling`.

**Endorsed:** start with a self-contained skill. Extract a shared skill only when two real workflows need its method, not only its result, and a comparison shows that sharing is better. Keep the method separate from the project record. Other skills read the record and report contradictions, but do not change the intent to pass their own work. If a required method does not load, stop. If it is only helpful, continue and report what was not checked. The [reuse research](../skill-repository/0004-shared-skills-need-a-project-contract-and-load-checks.md) gives the evidence, known failures and full conditions.

### 3.7 A small, stable record for judgment

**Stated:** the intent must change rarely but help with judgment. It should be structured data. The owner's reasons are that research suggests agents change structured data by accident less often than prose, and that programs can use it more easily. It would be best if it also helped agents do a certain level of OWL reasoning or inference. The [structured data research](./0003-structured-intent-data-also-needs-change-control.md) shows that the format alone does not protect the meaning.

**Endorsed:** the project intent keeps only outcomes, reasons, scope and constraints. Solutions stay in plans or ADRs, progress stays in the tracker, and the present state stays in code and as-build documents.

**Proposed:** keep stable facts separate from changing work and general rules:

| Part                                       | Location                     | Changes                              |
| ------------------------------------------ | ---------------------------- | ------------------------------------ |
| Outcomes, reasons, scope and constraints   | Project `INTENT`             | Rarely; a person confirms            |
| General reasoning rules                    | The intent skill             | When the method changes              |
| The proposed request, epic, plan or ticket | A temporary input, not saved | Each time the agent makes a judgment |

For a judgment, the agent temporarily connects the proposed work to the intent and asks:

1. Which outcome does it support, directly or through another outcome?
2. Does it go outside the scope or conflict with a constraint?
3. Which missing or unconfirmed fact could change the decision?

The agent gives its reasons and the IDs used. It does not save the inferred result as intent. OWL-style rules can follow recorded links between outcomes. Whether the work really supports an outcome, stays in scope or follows a constraint still needs judgment. No recorded link to an outcome is a question, not proof that the work is wrong.

The record separates what the user said, what the user confirmed and what an agent suggested. Its history and the confirmation by an authorized person protect changes. An agent cannot prove approval by writing it in the file. The format for other projects, the form of the epic intent and the approval evidence are open.

**Endorsed:** [INTENT.json](../../../knowledge/intent-model/INTENT.json) now follows this smaller design. It keeps outcomes, reasons, scope and constraints, and one type of link between outcomes. A reason without evidence is `null`. The draft [`intent-modeling`](../../../incubator/intent-modeling/README.md) skill holds the judgment steps and change rules. [measured] The structure and selected link results passed a temporary check. With only one recorded link, it supports little logical inference, and scope and constraints depend on agent judgment. The [experiment record](./0004-intent-json-matches-selected-owl-results.md) covers both versions. Agent judgment has not been tested.

### 3.8 Layers and awareness

**Stated:** use two layers: the intent of the whole project and the intent of an epic. A ticket is too small to have its own intent.

**Endorsed:** keep the project intent in the repository. Keep the epic intent in the epic with its exit criterion, and refer to the related parts of the project intent.

**Stated:** agents need to notice early when intent needs attention. Waiting until a decision is hard to reverse is too late. The triggers are:

- each in-depth discussion;
- a discussion that keeps returning to the same point;
- the user asks the agent to state the user's intent in its own words.

**Proposed:** a trigger starts a small check, not full modeling or an update. The agent states the intent in its own words, and the user compares it with what they mean. Go deeper only when there is a mismatch or an important uncertainty.

### 3.9 Keep the intent current

**Stated as questions:** does completed ticket work require an INTENT update? How can the project make sure that updates happen? What if updates stop, or INTENT stays out of date for a long time?

The answers below are **Proposed**:

- **Update meaning, not progress.** A completed ticket does not normally change INTENT. Update it only when an authorized person confirms a change to an outcome, reason, scope or constraint. This includes a change that follows from evidence against an assumption. If code and INTENT differ, find out which is wrong. Do not change INTENT to match the code. If work meets its acceptance conditions but not its outcome, check the solution and the assumptions first. After a change, check the open epics that use the changed part.
- **Record a check at the end of an epic.** Compare INTENT with the owner's decisions and real results. Record the result in the epic. Include each question that is still open.
- **Confirm what is needed now.** At the start of an epic, ask the intent owner about only the parts that it uses. Do this if the most recently closed epic has no check or its record cannot be read, an open question affects these parts, or the evidence conflicts. If no epic has closed and the evidence agrees, use INTENT. Do not use dates to find old epics, and do not check each one again. Review related decisions only when evidence conflicts. Until a part is confirmed, use the owner's current explicit words or the confirmed epic intent. If neither is enough, ask before doing the affected work.
- **Rebuild or stop.** After two epics in a row cannot resolve the same gap, the authorized person chooses a new, smaller INTENT or only epic intent. If the project INTENT stops, mark it clearly and remove it from the entry file. Two epics is a starting value that has not been tested.

The intent skill owns updates, and `to-epic` checks before use. If intent checks are in use, doctor checks that the most recently closed epic has one.

## 4. Plan, implement and verify

| Stage         | Responsibility                                                                                                                       | Status                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| **Plan**      | Help ensure correct function. Define the intended behavior, acceptance examples, boundaries, ownership and precision.                | Role in functional correctness stated; details endorsed |
| **Implement** | Make the function correct. Provide evidence that can be repeated, or records from a real environment. Pass the automated checks.     | Functional responsibility stated; details endorsed      |
| **Verify**    | When the function is correct, check that structure, meaning and the other requirements from knowledge are still in the right places. | Stated                                                  |

The rules below are endorsed:

1. **Functional evidence is the entry condition for verify.** Rerun repeatable evidence in a clean environment and check the records of real-environment tests. A claim from implement is not enough.
2. **Plan sets the acceptance examples.** Implement may add tests but cannot weaken these examples.
3. **A structural fix can break the function.** Verify reports problems, and implement changes the code. Check the affected function again before repeating the affected verification. Check the integrated result too.
4. **Return each problem to its source.** The source may be the user's intent, the plan, the implementation or a check. Ask why an earlier step did not find it.
5. **Use the plan to settle differences, but allow evidence to challenge it.** Change a wrong plan openly. The user decides a change to the intent or scope. Verify can use project rules and established principles, but personal preference cannot block work.
6. **Evidence must match the current plan and code.** Recheck what a change affects. If its effects are unclear, check more widely.
7. **Match the detail to the risk.** The plan is a shared agreement. It does not always need a separate file or agent. Verify must not review its own implementation.

### 4.1 Correct distribution

The owner agreed with these nine dimensions (Endorsed):

| Dimension        | What verify checks                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Boundaries       | Action, design and interface, module, and code boundaries stay separate                           |
| Ownership        | Data and state have one owner; a function belongs with the data it changes                        |
| Semantics        | Names match domain concepts; similar code does not make different concepts the same               |
| Knowledge source | A rule has one source, with no outdated copies                                                    |
| Complexity       | First principles, KISS and YAGNI remove unnecessary abstractions, state and defensive code        |
| Precision        | Eventually consistent work is not too exact; non-idempotent or ordered work is exact              |
| Contracts        | Modules trust their agreed contracts, and dependencies point in the right direction               |
| Expression       | Structure and names explain the code without unnecessary comments                                 |
| Harness          | Checks are not weaker, and each new rule is in the right place: architecture, a check or guidance |

The plan defines the important boundaries before coding. Verify looks for deviations and problems that the plan missed. Automated checks run during implementation, so verify covers what needs judgment. When part of a recurring problem can be checked reliably, automate that part. (Endorsed)

Function and meaning can overlap. In the practice project, opening a Git stash as an ordinary commit omitted its untracked files and left out the pop, apply and drop actions. Reusing the code did not make the two objects mean the same thing. The missing files were a functional error, the missing actions were a boundary error, and treating a stash as a commit was the semantic cause. (Endorsed)

### 4.2 Find dependencies from intent, behavior and tests

**Stated:** splitting work with skills such as `to-spec` and `to-tickets` mostly gives technical dependencies and misses application dependencies. For example, when the database structure is fixed, a write API and a read API look independent. In practice, the write may have to come first. Only then can a test store data and show that the read returns the correct data. Strengthen the blocking logic from a DDD and TDD view.

**Stated:** intent is another basis. It can answer the question "An order already exists. Which real behavior produced it?" Apart from hard technical dependencies, most dependencies are soft. As the owner understands it, OWL inference from the intent suits these dependencies and the execution logic.

**Stated:** this design must stay simple and address the core problem. The dependencies found without human intervention are the default. If the project needs a different order or a person adjusts the result, use the algorithm again to calculate a new order.

**Proposed:** the core problem is that tickets can look independent when one cannot be truly verified without the other. Add one question to the usual technical checks:

> Which real state does this ticket's key acceptance start from, and which behavior produces it?

TDD gives the starting state, DDD gives the behaviors that can produce it, and intent shows which one matters. The steps are (Proposed):

1. **Find.** The agent uses the question to find dependencies. If an unfinished ticket produces the state and there is no credible alternative, that ticket blocks this one. If two tickets need each other for acceptance, put their smallest shared path in one ticket. Give each block a short reason. Ask a person when the business meaning is unclear.
2. **Calculate.** The algorithm uses the dependencies to calculate the default order, find possible parallel work and draw the epic diagram. Parallel work must also have no known change conflict. No known dependency does not prove that parallel work is safe.
3. **Adjust if needed.** A person can change a dependency or priority in the tracker. The algorithm reads the change and calculates again. The live tracker is the source, and later analysis keeps its links. If a link differs from the old generated section, report the difference without guessing its cause. Add a link only after approval. It can report a loop or an acceptance condition that can no longer be met, but it does not undo the choice.

**Endorsed:** the order example uses these slices. A write often needs a read to prove its result, so T1 contains both:

| Ticket | Behavior                                        | Blocked by |
| ------ | ----------------------------------------------- | ---------- |
| T1     | Create the simplest order and read it correctly | None       |
| T2     | Filter and page orders                          | T1         |
| T3     | Change an order and read the change             | T1         |

**Proposed:** the agent uses OWL-style reasoning when it finds dependencies: a ticket needs a state, a behavior produces that state, so there may be a dependency on the ticket that delivers the behavior. This needs no reasoner, new relations in `INTENT.json` or separate dependency model. Add structure only if real use shows that it is needed. [`to-epic`](../../../incubator/to-epic/README.md) is the first draft of this method. It includes a small script that calculates the order. Its effect has not been tested.

[measured] A temporary OWL test on 2026-12-02 used one handmade order example. A precise state gave the expected dependency, and a vague state gave too many. When a fact was missing, the result had no dependency and no contradiction. The test did not cover agent reasoning or real projects. The script is not stored in the repository.

**Proposed:** use this with any ticket skill or with handwritten tickets. With Matt Pocock's skills, check the split when `to-tickets` asks the user to approve it, before publication. [official] At commit `fe3b143d813e0d9f0b22531e4e4c5f239745d643`, `to-tickets` asks for vertical slices that can be verified on their own, but does not ask where the starting state for acceptance comes from. `implement-spec` runs unblocked tickets with as much concurrency as possible. [inference] A missing dependency can therefore cause wrong parallel work.

The [planner standard](../../../knowledge/harness/planner-standard.md) lists technical and decision reasons for a hard dependency and leaves other relations to the suggested order. If this method becomes knowledge, revise that rule too. A keyword search on 2026-12-02 of current research, knowledge and the practice project did not find this method stated explicitly. It did not cover past conversations or all issues.

## 5. Set up the harness

**Stated:**

- Define the harness and verification early in the software development life cycle, and write product code later.
- The method does not depend on a programming language. Node.js and TypeScript are only an example.
- The owner's setup process is the default for a new project that starts from zero. If the user gives paths or preferences, follow them.
- Agent hooks and Git hooks automate tools such as ESLint and code complexity limits. First principles, KISS, YAGNI and DRY help simplify the structure.
- During setup, choose automated checks, including complexity limits, by the project's type and scope. The skill does not force them. A scored checklist helps decide when each type of harness tool is useful.
- Delete code comments by default.

**Endorsed:** support new and existing projects. In an existing project, record current violations as a baseline that can only shrink, and apply strict checks to new changes.

### 5.1 Default layout

This table combines the owner's setup process (Stated) with the location and management changes that the owner accepted (Endorsed). The reader and manager details that the owner did not give are **Proposed**.

| Location                         | Content                                                                           | Main reader               | Managed by                                         |
| -------------------------------- | --------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------- |
| `harness/`                       | Lessons, rules, gate scripts, `INTENT` and other material that agents need        | Agents                    | Agents, within the limits in section 5.3           |
| `.agents/`                       | Project skills that several agent tools can use, usually installed with skills.sh | Agents                    | Project and skill installer                        |
| `.claude/`, `.codex/` and others | Settings and hooks for each tool                                                  | Each tool                 | Project; permission and hook changes need a person |
| `artifacts/`                     | Longer-lived agent output, such as plans, research and reports                    | People; agents may use it | Agents                                             |
| `docs/as-build/`                 | Current state of the project, kept up to date, readable and well structured       | People                    | Project                                            |
| `docs/adr/`                      | Decisions and their reasons                                                       | People and agents         | Agents draft; a person with authority decides      |
| Root `GLOSSARY.md`               | Shared terms                                                                      | People and agents         | Agents draft; a person confirms changes of meaning |
| Root `AGENTS.md`                 | A short entry point with commands, necessary rules and links                      | Agents                    | Project                                            |

- **Proposed:** use the table as a map of locations, not a list of folders to create. Create a location only when it has content, and only for tools that the project uses.
- Keep the glossary and ADRs where `domain-modeling` looks for them by default. Do not create `CONTEXT` by default. In the Pocock version read, `CONTEXT.md` is the old name of `GLOSSARY.md`. (Endorsed)
- Keep the text of each rule only in `harness/rules/`. Other locations link to it. Where possible, editor settings use the project configuration instead of a copy. (Endorsed)
- **Proposed:** follow the user's explicit request first, then existing project conventions, then these defaults. If a chosen path can stop another skill from finding a file, explain the effect once and follow the user's choice. Record the actual paths in the entry file, and let doctor check those paths.
- **Proposed:** `artifacts/` can be long-lived, but it must not become a second source of truth for tickets or ADRs. Keep temporary drafts elsewhere and do not commit them by default.
- **Endorsed:** add content to `docs/as-build/` when there is real code to describe.

### 5.2 Minimum setup and order

Setup must leave checks and rules that really run. (Endorsed) **Proposed:** the harness owner chooses a small scope. Make and prove it in the working tree. Show the diff and evidence, then ask the named owners what to keep. Setup is complete when each chosen part was kept or rejected by its owner, and each kept part has evidence or a gap that its owner accepted. The checklist only suggests parts. Doctor can recommend one useful addition at a time.

**Stated:** the owner's own process creates the folder structure, lint and other common tools for the language, `AGENTS.md`, the ignore file, VS Code settings that follow the project, the testing tool, a start command and a one-command check. Lint starts with the lightest general rules, adjusted to the project. The owner also named a commit convention and its check, GLOSSARY, INTENT, the harness folder and rules for managing that folder as possible parts of the minimum setup.

**Endorsed:** use this order for a new project:

1. **Understand the project.** Confirm its intent, type and scope in a few sentences. This becomes the first draft of the project intent and guides the choice of tools.
2. **Set ownership.** Create the layout, management rules and writing rules.
3. **Create the entry point.** Keep `AGENTS.md` to commands, necessary rules and locations. Do not add a project overview.
4. **Choose the lightest tools.** Include lint, formatting, tests, commit rules, the ignore file and editor settings.
5. **Connect them.** Set up the start command, one-command check, Git hooks and any agent hooks that are needed.
6. **Prove that they work.** Show that a deliberate error is stopped and correct code passes.

A spec source of truth, inside the project or in an external tracker, is optional. If one is chosen, define its ticket template and ordering method. An internal source also needs a task index. For an external source, check MCP or other read and write access. (Stated) Also add CI and epic analysis when the project needs them. Choose complexity checks and their limits by project type and scope. (Endorsed)

The [playbook validation](./harness-playbook-validation-2026-10-17.md) supports one check command and a small start that grows after real failures. The [source-study validation](./harness-source-study-validation-2026-10-18.md#22-repository-knowledge-and-context-files) reports a study in which context files did not significantly improve overall success and raised cost by about 20% or more. The original sources were not checked again for this update. The research read for this update does not prove which minimum setup is best. The set above combines the owner's process, knowledge and design judgment. [inference]

### 5.3 Who may change the harness

**Endorsed:** agent autonomy depends on what a change affects, not only on its folder.

| Change                                                             | Authority                                                                                                                                       |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Record a lesson or organize agent output                           | The agent may act                                                                                                                               |
| Add a rule or gate                                                 | The agent may draft it. Show that a new gate catches the real error and accepts correct code. A person confirms a change that affects the team. |
| Change or remove an existing gate, its configuration or exceptions | A person confirms, because it is hard to tell reliably whether the change makes the gate stricter or weaker                                     |
| Change the meaning of GLOSSARY or INTENT                           | The agent drafts, and a person confirms                                                                                                         |
| Change agent permissions or hooks                                  | A person confirms, because an agent could increase its own access                                                                               |

### 5.4 Writing rules

**Stated:** setup includes at least one writing rule for what agents write in the harness. For example, rules use the features and strengths of ASD-STE100. The owner confirmed the approach below (Endorsed):

| Content                                | How to write it                                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Rules, steps and acceptance conditions | Give one action in each sentence. Put conditions first and use one meaning for each word. Give steps a completion condition. |
| Lessons                                | Give the observed problem, evidence, cause and prevention. Mark an unconfirmed cause.                                        |
| ADRs                                   | State the decision first, then its reasons and trade-offs.                                                                   |
| As-build documents                     | Write for people. Use a clear structure and describe only the present state.                                                 |
| INTENT                                 | Use structured data. Separate what the user said, what the user confirmed and what an agent inferred.                        |

Each rule also says when it applies and how it is checked. GLOSSARY supplies the project terms. This borrows from ASD-STE100, which covers only English, and does not claim full compliance.

### 5.5 Doctor

**Stated:** the owner wants a fairly complete checklist that checks how complete the concepts are, similar to the `doctor` command in many CLI tools.

**Endorsed:** start with doctor as a read-only check inside setup, not a separate skill. Both use the same checklist:

| Question                                  | Example                                                                       | How to check                 |
| ----------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------- |
| Does it exist?                            | The entry file, INTENT and one-command check exist                            | Tool                         |
| Is it connected?                          | Links work, and the hook runs the check                                       | Tool where possible          |
| Does it work?                             | A deliberate error is stopped                                                 | Run it in isolation          |
| Are the concepts complete and consistent? | Terms are explained, outcomes have means, and rules do not conflict or repeat | Agent judgment with evidence |

**Proposed:** doctor gives two separate answers. For the parts that the project uses, each result is passed, problem or not checked. An absent part that is listed as in use is a problem. For the other checklist items, doctor says whether each could help now or has no known need. These are suggestions, not failures. Doctor recommends at most one next item.

A score only helps to choose an addition and does not measure effectiveness. Normal gates do not depend on doctor. Run doctor after setup, at the end of an epic or after a large harness change. (Endorsed)

## 6. Connect to the real environment

**Stated:** consider the agent tool, its mechanisms, and external sources of truth that can be reached through MCP. This includes Claude Code.

**Proposed:** define each capability separately from its tools. For each environment, find the available mechanisms, choose the most reliable connection, and test that it works. If it is missing, use a fallback and record the gap.

| Kind of fact                       | Possible source of truth                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| Request, claim and status          | An issue tracker such as GitHub Issues or Jira                                 |
| Code, review and merge             | The code hosting platform                                                      |
| Shared check results               | CI                                                                             |
| Behavior and escaped problems      | Production monitoring, logs and user reports                                   |
| Design intent                      | The agreed design tool                                                         |
| Intended and actual data structure | Migration files for intended structure; the database for its current structure |
| Third-party behavior               | Official documentation and observed results                                    |
| Long-lived project decisions       | The repository                                                                 |

A source of truth owns a fact. MCP, a command-line tool or an API only gives access to it. If the connection fails, do not replace the source with another copy. Treat external content as data, limit write access, and do not use MCP as the final merge gate. (Proposed)

[official · summary only] On 2026-12-01, excerpts from the Claude Code documentation listed lifecycle hooks for events such as tool use, stopping, task completion and context compaction. Some can block, but others can only report. They also said that project settings and MCP configuration can be shared, while some parts still need each user's trust or approval. [inference] Check whether a mechanism is configured, loaded and able to stop a known failure. These are separate checks, and hooks are not a security boundary ([security research](./agent-runtime-security-and-extension-supply-chain-2026-10-18.md)). Check official sources and real behavior again before implementation.

**Proposed:** CI or the code hosting platform should be the shared team gate. An environment agreement can list each source of truth, access method, capability location and fallback. It must not contain personal credentials or device details. Recheck the environment on each new device, after a tool upgrade, or when its self-check fails.

### 6.1 Handoff

**Stated:** `HANDOFF.md` supports continued sessions or several agents on one device. Team handoff uses an external source of truth, such as GitHub or Jira.

**Proposed:** `HANDOFF.md` adds local context and links to the source of truth, without copying its status. Before work moves to another person or device, update the shared record and make the code available, within the user's authorization. The receiver compares the handoff with the actual branch, commit and working tree before continuing. With several local agents, one agent writes the handoff file.

## 7. Work alone, with many agents or in a team

**Stated:** the two extreme scenarios are examples, not the full scope:

- One person talks only to an orchestrator, which works with one planner, four executors and two reviewers.
- A team has one product manager, one business analyst, four developers and two QA members, and needs to build a project quickly.

**Stated:** the orchestrator talks with the user, clarifies requirements and organizes work outside the project code. Developers in a team may each use many agents. **Endorsed:** when an orchestrator is present, it passes the user's original words, unresolved questions and confidence to the planner, not only a summary.

**Proposed:** do not build fixed roles, numbers or agent structures into the skills. Use the conditions below to choose how to work:

- How many people and agents work at once
- Whether work moves between sessions, devices or people
- The level of trust between participants
- The cost of an error and whether it can be undone
- How stable the requirements and interfaces are
- Which mechanisms the environment provides
- Which step has the least capacity

These conditions can change during the project. A small task can use one agent.

Parallel work also needs clear ownership, isolated files and runtime resources, protected shared interfaces, integration checks, recovery and limits. Capacity depends on independent tasks, isolation, verification, integration, acceptance, budget and human attention, not only on the number of executors. Teams coordinate shared commitments, interfaces, evidence and merge gates; each developer chooses their own tools and agent setup. Who dispatches and integrates work is open. (Proposed)

Use the extreme scenarios and others, such as open-source contributions, overnight work and taking over an old project, as tests of the design. Useful failure drills include stopping the orchestrator, claiming one task twice, changing a requirement during work, combining changes that pass alone but conflict, disconnecting MCP, weakening a test and filling the acceptance queue. (Proposed)

## 8. Keep the system stable

**Stated:** stability means that the verification system keeps helping across long projects, sessions, people and devices.

**Endorsed:** stable does not mean unchanged. After a change, the system finds deviations, corrects their source and prevents them from building up. Its own maintenance cost must also stay under control.

| Deviation      | Compare with                                                        |
| -------------- | ------------------------------------------------------------------- |
| Meaning        | The user's intent, current decisions and results from real use      |
| Implementation | The current plan, evidence and integrated code                      |
| The harness    | Known failures, escaped problems, false alarms and maintenance cost |

The owner accepted these seven mechanisms as the general direction (Endorsed):

1. **Keep reliable evidence and allow corrections.** An agent's summary does not replace user decisions, reliable facts or observed behavior. Update them openly.
2. **Check each conversion.** Make it possible to trace important results from intent to plan, code, integration and real use. Match the detail to the risk.
3. **Invalidate only what changed.** If the effects are unclear, check more widely.
4. **Correct the source.** Do not only repair the result later in the process.
5. **Limit correction loops.** Stop after repeated rework, alternating fixes or an exceeded budget. Check the assumptions or ask the person who can decide.
6. **Control what the system learns and remove what no longer helps.** A correction is first a clue. Find its cause and scope before making a lasting change. Record what the mechanism prevents, how it was tested and when to review it. A serious problem does not need to happen twice, but its cause and fix still need evidence.
7. **Verify the verification system.** Test known failures, confirm that hooks, CI and connections run, and report a missing or unexecuted check as unverified, not passed. Only a person may approve a relaxed gate.

Evidence from outside the loop is essential. If agents only check their own plans, tests and lessons, they can repeat the same error reliably. User decisions, external facts, known failures and real use can expose it. (Endorsed)

### 8.1 Turn lessons into useful rules and checks

**Stated:** `harness/` collects content over time, but a later maintenance procedure must also organize and distil it.

**Endorsed:** when a problem repeats or is serious, consider these options in order. Compare their cost with the risk:

1. Remove the complexity that causes the error.
2. Change the structure so that the error cannot happen.
3. Add a reliable automated check.
4. Add precise guidance where judgment is needed.
5. Record and accept the remaining risk, or leave the decision to a person.

When a check replaces a written rule, remove the rule from instructions and explain its intent in the check's message. (Endorsed)

**Proposed:** daily work only records lessons. A serious problem can be handled at once. Otherwise, use `/harness retro` at the end of an epic, when doctor finds a problem, or when the content is hard to use. Do three things:

1. **Combine** repeated lessons and report conflicts.
2. **Turn** repeated or serious problems into a fix, check or short rule.
3. **Remove** outdated text and text that a check covers, but keep useful lessons.

Show that each new check catches a deliberate failure and accepts correct work. Follow the authority rules in [section 5.3](#53-who-may-change-the-harness), then run doctor and the one-command check. An agent hook may suggest maintenance but cannot decide that a lesson is valid.

### 8.2 Signals

No single number proves stability. Read these signals together, and consider changes in project size, usage and risk. (Endorsed)

| Signal                  | Good direction                                       | Warning                                                            |
| ----------------------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Rework caused by intent | Fewer misunderstandings                              | More questions without less rework                                 |
| Escaped problems        | The same type of problem stops returning             | Checks pass, but real problems increase                            |
| Human attention         | Less repeated review; attention goes to real choices | Less review and more escaped problems                              |
| Harness effectiveness   | Known failures are still caught                      | Checks do not run, are bypassed, or never fire for unknown reasons |
| Maintenance cost        | Rules, false alarms and run time stay manageable     | The system grows without better results                            |

## 9. Decisions that need a person

**Endorsed:** the need for confirmation depends on risk, reversibility and subjectivity. Reversible work can proceed, but interface and product judgments are confirmed first. Only a person may relax a gate. The need for human merge approval can decrease when evidence supports it.

**Endorsed:** security and data, public interfaces, irreversible actions and relaxed gates always need human attention. Other areas may need less review when there is enough evidence.

None of this expands an agent's existing authority. Permission to spend, send messages or use other external services must be given separately. (Proposed)

## 10. Lessons from practice

The practice project is one source of experience. A rule's presence there does not prove that it works elsewhere, and some of its rules are not fully enforced ([cross-check](./0001-pstack-adds-verification-upkeep-but-no-enforced-gates.md#6-check-of-the-practice-project)).

**Endorsed:** the owner said that the agent's summary of the first two items was close to their meaning:

- **Separate four boundaries.** Decide the action, design and interface, module, and code boundaries separately. Reusable code must not decide what an action means. When a user has opened an object, its common next actions should be available there.
- **Choose precision by the operation.** For idempotent or eventually consistent work, a simple state such as "work remains" can be checked at natural boundaries. Keep non-idempotent and ordered operations exact.

The owner asked for generic lessons about common agent mistakes. The agent proposed these from the practice project (Proposed):

- A successful load or passing check is treated as completed work.
- Values, APIs or methods come from memory instead of a source.
- Current code is treated as the requirement, or a confirmed decision is changed without asking.
- One copy changes, but other copies or old rules do not.
- Work adds states one at a time or covers only the forward path.
- The agent adds unrequested features or keeps inherited behavior without questioning it.
- Written rules are used where a reliable check is possible.

## 11. Proposed skill split

**Stated:** the skill set only fills the needs of harness setup and team expansion on different projects. It does not build every part of a project's workflow. Implementation has many methods and tools, so no implement skill is needed. A glossary can come from pstack, Matt Pocock's skills or another source, and keeping it is simple record keeping, so it is not glue. Setup should still create the file because it is needed in essence. Later maintenance can be left to other skills and contributors.

[INTENT.json](../../../knowledge/intent-model/INTENT.json) records this as `scope-fill-gaps`. Apply it before adding a skill: first ask whether the project or an existing skill already does the work well enough. A related open question is whether setup should create a project verification guide or use an existing skill that does so.

**Stated (2026-12-02):** use three commands because their purposes differ:

- `/harness setup`, `/harness doctor` and `/harness retro` form one closed loop. Their purpose is to strengthen and manage the harness system.
- `/intent-modeling <text>` is a separate skill.
- `/to-epic` is separate and uses a format similar to `to-spec` and `to-tickets`. Its purpose is not to manage the harness.

The owner then asked the agent to write these skills together. All three packages are at the `draft` stage. On 2026-12-02, the owner also asked for the skills to be improved with the `writing-for-agents` skill, and for some content to use ASD-STE100 ideas for clear instructions. The owner has not reviewed their details. The other boundary details in this section are Proposed, unless marked otherwise.

The owner agreed with the direction of the core problems below. (Endorsed) Remove anything that does not directly help with them. The other columns are Proposed:

| Skill                         | Core problem                                                                               | Use it when                                                                         | Complete when                                                                                                          | It does not                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `/harness setup` and `doctor` | The project has no checks and rules that really run, so people must keep reminding agents  | A project needs a harness, its conditions change, or it needs a doctor check        | For setup, the chosen checks run and catch known failures. For doctor, the results and one recommended item are given. | Install every possible tool, or change files during a doctor check                                              |
| `/intent-modeling`            | Users may not be able to say what they want, so an agent can fully build the wrong request | A trigger in section 3.8 occurs, or intent is needed for an important judgment      | The important meaning is confirmed, or the open question is clear. INTENT changes only when its stable meaning does.   | Store solutions or progress, design the solution, or decide for the user                                        |
| `/to-epic`                    | Tickets may look parallel when they cannot each be truly verified                          | Tickets need a dependency check, or a person changes their dependencies or priority | Each block has a reason, unclear parts are marked, and the order and epic diagram match the current choices            | Write the spec, create the first ticket split, undo a person's choice, change the intent, or write product code |
| `/harness retro`              | Lessons accumulate without becoming useful rules or checks, and eventually become a burden | A condition in section 8.1 occurs                                                   | Useful lessons are kept, old or repeated content is handled, and each new check is shown to work                       | Fix the current product problem, or relax a gate without human approval                                         |

Do not create `harness-verify` at first. Test whether an existing review skill such as `code-review`, with project rules and intent, can meet the responsibility of verify in [section 4](#4-plan-implement-and-verify). Existing skills write specs and split tickets.

These boundaries prevent overlap:

- **Intent and plan:** `intent-modeling` performs cross-check 1 and checks whether a plan has moved away from the intent. `to-epic` reads the intent, and checks the slices and whether the plan can run. If the intent does not explain which behavior matters, it returns the question to someone who can ask the user. The exact division of cross-check 2 is open. The owner's choice of separate skills replaces the earlier suggestion to start with intent modeling inside the plan workflow.
- **Setup and retro:** use `setup` when project conditions change, `doctor` to find problems without changing files, and `retro` when results show a problem. If a whole capability is missing, `retro` gives its evidence to `setup`.
- **Verify and retro:** verification, with or without its own skill, examines the current change. It can report a lesson but does not change the rules that it uses. `retro` improves the harness for later work.

### 11.1 Commands and actions

The owner asked whether skill arguments could simplify commands, and then chose the three commands above. They also want to keep the MVP design and add no extra content to INTENT for now. (Stated)

This is possible in Claude Code:

- [official] Both users and Claude can pass arguments to a skill. If the skill has no placeholder for them, Claude Code adds them to the end of the skill content. Claude Code also documents subcommands for a bundled skill, such as `/claude-api migrate`. The pages read do not describe a general subcommand system for custom skills, so the skill instructions must choose the action.
- [official] The Agent Skills specification has no argument field or placeholder. [official · summary only] Codex documentation supports explicit `$skill` use, but the summary that was read does not mention arguments. [inference] Text after `$harness` can probably still reach the agent as part of the user's message. This has not been tested.
- [measured] This repository's skill check rejects `arguments` and `argument-hint`.

**Proposed packaging:**

- `harness` is one skill with three actions. Its `SKILL.md` contains only the action choices and shared rules, and loads one action file when needed, such as `references/setup.md`. `setup` and `retro` change files only when the user asks, and they work in the working tree. `doctor` never changes the project. It runs only checks that change nothing except ignored output. These are instructions, not enforced permissions.
- `intent-modeling` and `to-epic` are separate skills. Allow model use for `intent-modeling` because conversation can trigger it. Allow it for `to-epic` because an agent may need it before tickets are published.
- Use the text after a skill name as normal input, such as an action, request, epic or folder. Do not use Claude-specific placeholders or argument fields. Without `argument-hint`, the menu does not show possible input. A normal request can also start a skill or choose an action.
- If `/harness` has no known action, use the request to choose when it is clear. Otherwise, list the three actions and make no change.
- The three `harness` actions share a description, release and installation. Test each action. Split one later only if real use shows that it needs a different trigger, permission or release. In a Claude Code plugin, a command includes the plugin name. Check for name conflicts before release.

### 11.2 How the skills connect

The skills are separate and optional. They connect through files and records that the project keeps. (Proposed)

| When                                 | Connection                                                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Setup                                | `harness` can use `intent-modeling` for a confirmed project INTENT. Without it, setup uses the same small format.                |
| Before tickets are published         | `to-epic` gives advice without changing the tracker. If the needed INTENT parts must be confirmed, it can use `intent-modeling`. |
| After tickets are published          | `to-epic` analyzes the live tickets again. After approval, it writes and reads back the links, then creates the epic.            |
| Daily work                           | The project's own entry file, rules and checks work without these skills.                                                        |
| When an epic is ready to close       | `to-epic` compares the result with the exit criterion, and suggests an intent check and `harness retro` when they apply.         |
| When the harness needs to be checked | `harness doctor` checks the harness and recommends one next item, which may use another skill.                                   |

### 11.3 Testing order and shared methods

Implementation uses project instructions, the plan, checks and a project-specific verification guide. Team use is a setup condition supported by the issue tracker, CI and project contract. An orchestrator is a role, not a fixed skill. Judgment and handoff rules belong at the points where skills need them. This does not remove the goal of team use. Create another skill only if testing shows daily team or orchestration work that this design cannot support.

At first, each skill keeps the method files that it needs. Compare a shared skill only after trials show that it meets the [extraction rules](../skill-repository/0004-shared-skills-need-a-project-contract-and-load-checks.md#when-to-extract-a-shared-skill).

**Proposed:** now that the three drafts exist, test the smallest complete flow before adding more: one unclear request, intent, epic, implementation, verification and one real improvement. Then test setup and doctor in a separate small project. Compare the results with the same agent without these skills, and remove instructions that do not help. This is the order for testing the skills. In a real project, the harness still comes before product code.

### 11.4 Root causes found in review

On 2026-12-02, an agent reviewed the skills from a first-time user's view. It had some project context and did not use the skills. Its findings were checked against the files. One script problem was also reproduced. The owner asked for the root causes and high-level need before any fixes. After they saw the analysis, they agreed to make changes in this direction. (Endorsed)

> People decide what they want and what may take effect. Agents use reliable facts. They do not fill missing facts with guesses or promise results without evidence.

The first design focused on one agent finishing one run without problems. The need also covers later sessions, other people and devices, changes made by people, and failed steps. Most design findings came from three causes:

| Cause                                                     | Example                                                             | Design choice                                                                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Missing facts were filled with guesses                    | A missing link was treated as a person's choice                     | Name the source of each fact. Report a missing cause as unknown.                                    |
| Approval followed the process, not its effect             | A setup plan was approved before the exact rules were shown         | Separate the scope from what may take effect. Prove changes before they take effect where possible. |
| A skill's own limits were treated as the project's limits | Seventeen suggestions became requirements; outside work was ignored | Check what the project uses. Use an epic for order, and all known active work for safety.           |

Some findings were only unclear instructions. Earlier checks tested the chosen design and single decisions. They did not test whether the design was right or what happened across sessions and failures. Clearer wording could not correct those choices.

Before a change, ask these questions. They help people review the design; they are not more steps for the skills:

1. **Fact:** do we know this, or are we guessing?
2. **Decision:** does a person need to decide this? What takes effect after the decision?
3. **Promise:** what evidence supports this claim? What was not checked?

If a mechanism causes the problem and can be removed, remove it before adding an exception.

The new design was checked by reasoning through five cases. This was not a real trial. [inference]

| Case                                     | Expected result                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Links are only partly written            | Publication stops before it writes the generated section. A new epic without that section is analyzed again. In an existing epic, a new link that failed may need the failure report. |
| A person removes a link                  | The calculation uses the live link state and reports the difference. The cause is unknown unless there is direct evidence. The skill does not add the link without approval.          |
| The most recent epic has no intent check | The intent owner confirms only the parts that the new epic needs.                                                                                                                     |
| A small project uses three parts         | Doctor checks those parts. Other checklist items are only suggestions.                                                                                                                |
| Outside work in progress conflicts       | A known conflict keeps the open ticket and the work that needs it out of the order. Unknown outside work is not called safe.                                                          |

## 12. Hypotheses to test

| ID  | Hypothesis                                                                                                             | What could disprove it                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| H1  | The full system reduces human effort over time without more escaped problems                                           | Comparable long-running work shows no improvement, or maintenance cancels out the savings                                          |
| H2  | Elicitation with an intent model finds more wrong or unnecessary requests than either one alone                        | In comparisons with each part alone, errors do not decrease, or the added user effort outweighs the benefit                        |
| H3  | Reading a plan in a fresh context finds lost meaning that ordinary plan review misses                                  | It finds no additional confirmed problems on plans with known errors                                                               |
| H4  | Correct function before verify leads to clearer roles and less rework                                                  | Functional errors still often reach verify, or the total amount of rework increases                                                |
| H5  | Returning problems to their source prevents more repeats than fixing only the result                                   | The same types of problems return at a similar rate                                                                                |
| H6  | One method works for individuals and teams in different environments                                                   | A common scenario needs different core rules, not only a different setup                                                           |
| H7  | Adding agents improves delivery when the parallel-work conditions are met                                              | On comparable tasks, total time, cost or rework is worse than with one agent                                                       |
| H8  | A shared intent method with a project contract preserves more meaning than one built into each workflow                | Meaning is lost at a similar rate, loading is unreliable, or the total cost outweighs the benefit                                  |
| H9  | Structured data with change control reduces unintended changes of meaning compared with Markdown and the same controls | Meaning changes at a similar rate, conversion loses more meaning, or the added effort outweighs the benefit                        |
| H10 | Replaced by H12. It tested the axioms in version 1 of `INTENT.json`, which version 2 does not have                     | Not applicable                                                                                                                     |
| H11 | Intent, DDD and TDD together find more real dependencies than ticket splitting alone, without too much extra blocking  | The same dependencies are missed, false dependencies reduce safe parallel work too much, or the added effort outweighs the benefit |
| H12 | A small project INTENT that changes rarely helps agents make better judgments than no project INTENT                   | Judgments do not improve, agents rely on outdated parts, or its upkeep outweighs the benefit                                       |

Define tasks, measurements, baselines and limits before testing. Count user effort, false alarms and maintenance, not only successful results. A quiet period may only mean that problems were not reported.

## Open decisions

| Topic                    | Decision needed                                                                                                                                                                                                                                                             | Agent proposal                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skill composition        | Which details of the three skill drafts need to change?                                                                                                                                                                                                                     | The owner chose the commands and their purposes. Use the owner's review and real trials of the three drafts to settle the rest. Do not create separate implement, verify, team or orchestrator skills at first.                                                                                                                              |
| Elicitation              | How deep should it go by default? When should it stop? The owner has stated when to start.                                                                                                                                                                                  | Ask only what can change the plan; go deeper for higher risk or uncertainty, or at the user's request                                                                                                                                                                                                                                        |
| Meta Thinking            | How should the new work relate to its existing [intent exploration](../../../knowledge/meta-thinking/meta-thinking-guidance.md#applicability)?                                                                                                                              | Compare their purpose and triggers before choosing a boundary                                                                                                                                                                                                                                                                                |
| Intent data              | Should `scope-fill-gaps` mention `/intent-modeling` and `/to-epic`? It now names only harness setup and team expansion, and `/to-epic` is separate from harness work. Is JSON the first format for other projects? Does the epic use structured data? What proves approval? | Yes, but only after the owner confirms the wording. Until then, do not use the scope alone to reject these two skills, because the owner chose them explicitly. Use JSON for the first project-level trial. Consider plain YAML if people often edit it directly. Choose the epic form after a trial, and check approval at the shared gate. |
| Terms                    | Is "intent model" the final term? Does "verifier" replace "reviewer" in this design?                                                                                                                                                                                        | Use "intent model"; combine verifier and reviewer. Change the glossary only after the owner decides.                                                                                                                                                                                                                                         |
| Existing workflow        | How should this verify stage fit with the current reviewer and planner verification after merge?                                                                                                                                                                            | Compare the stages and handoffs before changing the knowledge                                                                                                                                                                                                                                                                                |
| Learning                 | What starts learning and maintenance? Who may confirm each change that needs a person?                                                                                                                                                                                      | Use the triggers in section 8.1 and the authority rules in section 5.3. The specific people are not proposed.                                                                                                                                                                                                                                |
| Dispatch and integration | Who dispatches and integrates work?                                                                                                                                                                                                                                         | The orchestrator dispatches but does not integrate code; projects choose how to integrate                                                                                                                                                                                                                                                    |
| Environments             | Which agent tools and external systems should be supported first?                                                                                                                                                                                                           | Claude Code and Codex first; GitHub, then Jira and a production monitoring tool                                                                                                                                                                                                                                                              |
| Test policy              | When may a regression test be skipped or a flaky check rerun?                                                                                                                                                                                                               | Not proposed                                                                                                                                                                                                                                                                                                                                 |
| External actions         | Who may approve spending, messages and other external actions?                                                                                                                                                                                                              | Require explicit authorization; the approvers are not proposed                                                                                                                                                                                                                                                                               |

## 13. Path to release

**Stated:** write the first version to release standards, then run an internal beta and a public beta.

**Endorsed:** use these conditions for moving forward:

| Phase                  | Condition for the next phase                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First version, own use | It sets up a second project and completes several cycles from a problem to a check                                                                                  |
| Internal beta          | Another person can take over from the project's files alone, and results agree across devices                                                                       |
| Public beta            | New users can install and use it without help, and it passes the [repository release checks](../../../docs/REPOSITORY-STRUCTURE.md#installation-and-release-checks) |

If no other person is available for the internal beta, several devices and agents can test mechanisms. They cannot show that team agreements work or satisfy the takeover condition. (Endorsed)

These phases do not replace the repository's [incubation stages](../../../docs/REPOSITORY-STRUCTURE.md#incubation-stages). This draft creates no initiative and assigns no stage. Match the phases to the stages when the owner approves an initiative. [inference]

## Replaced ideas

Do not use these earlier suggestions from the discussion as requirements:

- A split into three skills. It was only an early suggestion, and composition is still open.
- Extending the existing setup checklist or copying the knowledge structure. Knowledge is input.
- A rule engine or other mechanized system as the core of the design. Agents use a skill set, and tools support them.
- A mini ontology used mainly to store definitions. Its main purpose is to cross-check intent and the plan.
- An orchestrator that integrates code. It works outside the project code.
- A reviewer that acts as the main check of functional behavior. Plan and implement are responsible for correct function.
- A team version of `HANDOFF.md`. Team handoff uses an external source of truth.
- Fixed roles and numbers of agents. The scenarios are examples.
- A separate intent for each ticket. Use project and epic intent.
- Starting intent modeling only when a decision is hard to reverse. Use the earlier triggers in section 3.8.
- Using features that repeat across the owner's projects as the target design. The projects show the state without this skill set.
- Treating `artifacts/` as partly short-lived files mainly for agents. It holds longer-lived output that people read or use.
- Storing changing solutions and general reasoning rules in the project INTENT. Keep only stable meaning, and add the work to be judged temporarily.
- Updating INTENT after every ticket or changing it to match the code. Update it only when the meaning changes.
- Guessing why a link is missing from an old generated table, or keeping a record of removed links. Use the live tracker and report the difference.
- Checking every old epic after a missed intent check. Confirm the parts needed now.
- Treating the harness checklist as requirements. Check the parts in use, and keep suggestions separate.
- Treating approval of a setup plan as approval for its changes to take effect. Show the exact changes and evidence first.
- Preparing and proving harness changes in a sandbox, a separate copy of the project. On 2026-12-02 the owner removed this from setup, doctor and the lesson action. Users work in their own working tree, use Git and the final diff as the safety net, and keep or undo changes.
- The action name `evolve`. On 2026-12-02 the owner renamed it to `retro`.
- Treating the ordering algorithm as the main value of plan. First find the dependencies that real acceptance needs.
- A separate dependency model with behavior and state relations in `INTENT.json`, many relationship types, and stored estimates of change areas. The owner found the design too complex.

## Not verified

- Every hypothesis in section 12, including long-term stability.
- The effectiveness of `grill-me`. The earlier [skill design research](../skill-repository/pocock-skill-design-2026-10-25.md#3-limits-of-brevity-transferability-and-effectiveness) describes the author's experience but found no effectiveness evaluation.
- The original works on ontology, goal-oriented requirements engineering and domain-driven design. Only search summaries were read.
- Claude Code behavior on a real device. Documentation was read only as Context7 excerpts. Other agent tools and MCP services still need checks against official sources.
- Dependency analysis from intent, DDD and TDD on a real epic. The OWL test used one small example made by the agent. It did not test agent reasoning.
- `harness`, `intent-modeling` and `to-epic` with an agent, project or tracker. Their package formats, evaluation graders and the `to-epic` ordering script were checked. No model has run their cases.
- Text after a skill name in Claude Code or Codex. The evidence comes from documentation.
- Team use with several people.
- The owner's acceptance of each endorsed detail. General agreement does not confirm every item.

## Sources

Read directly or as documentation excerpts:

- Owner discussion, 2026-12-01 and 2026-12-02: the requirements, corrections and replies summarized in this draft. The conversation is not stored in the repository.
- `grill-me` and `grilling`, version 1.3.1 of the `mattpocock-skills` plugin: both installed files were read in full. See the [Matt Pocock skill research](../skill-repository/pocock-skill-design-2026-10-25.md) for an earlier upstream version.
- Matt Pocock's [`skills` repository](https://github.com/mattpocock/skills/tree/fe3b143d813e0d9f0b22531e4e4c5f239745d643) at `fe3b143d813e0d9f0b22531e4e4c5f239745d643`: the main files of `to-spec`, `to-tickets`, `implement-spec`, `setup-matt-pocock-skills`, `domain-modeling` and `tdd`, plus `domain.md` and `tests.md`. `tests.md` gives an example that verifies a write through a read. The skills were not run.
- [Claude Code skills](https://code.claude.com/docs/en/skills): argument excerpts were read through Context7 on 2026-12-02. A reader agent read part of the page directly and the rest as a summary. The [Agent Skills specification](https://agentskills.io/specification) was read in full by that agent.
- [Codex skills](https://developers.openai.com/codex/skills), redirected to [Build skills](https://learn.chatgpt.com/docs/build-skills): a reader agent used a summary for invocation details on 2026-12-02.
- [Claude Code hooks](https://code.claude.com/docs/en/hooks), [settings example](https://code.claude.com/docs/en/settings-example) and [MCP](https://code.claude.com/docs/en/mcp): read as Context7 excerpts on 2026-12-01; the pages were not opened.

Leads from search summaries; the pages were not opened:

- Ontology: [What is an Ontology?](https://www.ukma.edu.ua/~gor/courses/AIUS2008/Ontologies/What%20is%20an%20Ontology.htm) and [Enterprise Modelling Methodology](https://eil.mie.utoronto.ca/theory/enterprise-modelling/entmethod).
- Goal-oriented requirements engineering: [van Lamsweerde's guided tour](https://webperso.info.ucl.ac.be/~avl/files/RE01.pdf) and a [KAOS presentation](https://www.cs.scranton.edu/~mccloske/courses/se507/vanLams_kaos_presentation.pdf).
- Domain-driven design: [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html).
