# Judge the work

Calibrate and judge a request, epic, plan or ticket against the intent. Leave INTENT unchanged (read-only).

The **intent owner** is the person who may confirm the project's intent.

## 1. Choose the source

1. Find INTENT with the project's agent instructions. If they give no path, look in the project's usual locations, including `harness/INTENT.json`. If you find several files, ask the intent owner which one is current.
2. If an epic is starting, or evidence shows that INTENT may be outdated, do the [intent check](intent-check.md) first. Check only the parts that this judgment uses.
3. If there is no INTENT, or it is marked as stopped, use the confirmed words in the conversation or epic. Then do step 3. You do not need a file for this judgment.

**Done when** the intent source is known, and you know which of its parts you can use.

## 2. Compare with INTENT

Do this step only if there is an active INTENT.

| Status       | Meaning                                                                         |
| ------------ | ------------------------------------------------------------------------------- |
| **stated**   | The intent owner said it. The wording can be a translation or summary.          |
| **endorsed** | An agent worded it, and the intent owner generally agreed. Details can be open. |
| **proposed** | An agent suggested it, and it is not confirmed.                                 |

If the file uses another format, use its own status meanings.

1. Treat the proposed work as temporary input.
2. Name the outcome that the work is intended to support, and give the evidence. Mark this link `proposed` unless the intent owner confirmed it.
3. Follow each recorded `supports` link forward. If the work supports A and A supports B, infer that the work supports B. Each link works in one direction only.
4. Compare the work with every scope item and constraint. If an entry has `boundaries` (`allows` / `rejects`), test the work against them. Use judgment and give evidence.
5. Find each missing or unconfirmed fact that could change the decision. Missing information is **unknown**, not false. Find project facts yourself. Ask the intent owner about intent only when the answer could change the decision.
6. Give each inferred result the weakest status among the facts that it uses. From strongest to weakest, the order is `stated`, `endorsed`, `proposed`.
7. Present each result smoothly: lead with the plain-language calibration call on the plan or requirement, and attach entry IDs, `supports` links, `boundaries` (`allows` / `rejects`), and status (`stated`, `endorsed`, or `proposed`) inline as brief evidence. Do not dump robotic lists, raw JSON, or mechanical tables unless asked. Classify each finding as one of:
   - **Inferred:** follows from recorded links.
   - **Conflict:** disagrees with a scope item, constraint, `boundaries.rejects` rule, or other confirmed fact.
   - **Unknown:** a needed fact is missing or not confirmed.
   - **Suggestion:** a possible answer that needs evidence or a decision.

"Supports" records a purpose. It does not prove that work succeeds, is enough or is required. If no link leads to an outcome, report a question, not a conflict. A correct inference can still give a wrong answer if one of its facts is wrong.

**Hard conflict vs. soft trade-off:** separate a **hard conflict** (breaks a `constraint`, `scope` item, or `boundaries.rejects` rule: flag and block unless the intent owner changes intent) from a **soft trade-off** (two valid outcomes pull against each other: state the trade-off plainly and let the intent owner choose).

If INTENT conflicts with the intent owner's current explicit words, report the conflict. Use their current words for this work. If the words came from someone else, ask the intent owner. A conflict alone does not authorize a file change.

**Done when** the work was compared with every outcome link that applies, every scope item and every constraint. Each result has a clear category and inline evidence, and each inferred result shows its status.

## 3. Test the work

Answer each question in plain language with inline evidence from step 2:

1. Which outcome does the work support? Why should the work cause that change?
2. Is any work outside the scope, or in conflict with a constraint or `boundaries.rejects` rule?
3. Is any work missing? Does each part serve an outcome, a constraint or a real risk?
4. If every step succeeds, how could the outcome still fail? Which example would show the failure?
5. Which missing or unconfirmed fact could change the decision?

Route each mismatch using the 4-way triage:

- **Implementation bug:** fix or report the code; leave INTENT unchanged.
- **Unmodeled obstacle:** fix the plan or assumptions; leave INTENT unchanged.
- **Model wording defect:** report the unclear wording and route to [update](update.md) only if confirmed by the intent owner.
- **Owner-confirmed intent shift:** report to the intent owner and route to [update](update.md) for confirmation.

Keep INTENT unchanged in this workflow. When work conflicts with the intent, correct the work if the user asked you to; otherwise, report the problem or ask the intent owner.

**Guardrail, not a complete proof:** passing every entry in `INTENT.json` confirms alignment with recorded intent, not zero other risks. Flag obvious unmodeled risks (such as security, privacy, data loss, or safety hazards) briefly when noticed.

**Done when** each question has an answer with inline evidence or is marked "unknown", each mismatch has a 4-way triage source, and INTENT remains untouched. Then do **Finish** in `SKILL.md`.
