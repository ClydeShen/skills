# Doctor

Answer two separate questions:

1. **Do the parts in use work?** Find problems in what the project relies on now.
2. **What would help next?** Suggest at most one item: an addition, a change or a removal. An unused checklist item is not a problem.

Keep the project **unchanged**. Files, Git data, settings, dependencies, reports and external systems are all part of its state. Output that Git ignores, such as a cache or build output, may change. Report each such change.

## Read-only rules

- Use commands that cannot change the project state. For Git, use `git --no-optional-locks`, because an ordinary `git status` can update the index.
- Run a check, test or build only if it changes nothing except ignored output. If it could change more, do not run it, and report the check as "not checked".
- Use the dependencies that are already installed. If one is missing, report the check as "not checked". Do not install it.
- Read a tracker or CI only when the check needs it and you already have access. Keep project content away from other outside services.
- Run `node harness/scripts/loop-check.mjs` if it exists. It is read-only. If it does not exist, report that. Report each error as a problem, and put each signal in the **Signals** section of the report.
- If the user also asks for a fix, finish the diagnosis first. Then follow **Select one action** in `SKILL.md`.

## 1. Find the parts in use

1. Read **Parts in use** in `harness/README.md`. If it does not exist, use the project's instructions and current connections.
2. Find other parts that the project uses, such as connected checks, rules, hooks and gates. If a part is in use but not listed, include it. If the README should list it, report this difference as a problem.
3. If the user names a target, select only that part and the parts that it needs. If the target is not in use, say so. Skip to step 4. Otherwise, select every part in use.
4. Read the [checklist](checklist.md). Find the condition for each selected part. If it has no checklist item, use its stated purpose.
5. Record the state outside the project. Include file paths, sizes and modification times. Include hashes of the selected files under `harness/`, their Git status, the current commit, branches, tags and the index hash. If the project does not use Git, omit the Git data.

**Done when** each part in use is selected or is outside the user's target, each selected part has a condition, and the starting state is recorded.

## 2. Check each part in use

Check these stages in order for each selected part. Skip a stage only when it cannot apply. One passed stage does not prove the next.

1. **Exists:** find the file, command, setting or rule.
2. **Connected:** follow each link and call from its starting point to the actual check or record. Look for checks that can be skipped, ignored errors, and commands that pass when a tool is missing.
3. **Works:** if the one check command is selected or needed, run it under the read-only rules. The [proof method](proof.md) adds temporary errors to files. Use it for a selected check or connection only if the user agrees to that temporary change. Otherwise, report its red-green proof as "not checked". You may reuse evidence only if you confirm that the check, its configuration and its tool versions are unchanged. Say when you reuse evidence.
4. **Makes sense:** use evidence to judge each question that applies to the selected parts:
   - Does the glossary explain the special terms in INTENT?
   - Does another project record show a way to reach each INTENT outcome? If not, report a question, not a proved problem.
   - Does INTENT contain only stable meaning?
   - Are rules, checks, terms and records current, consistent and free of repeats?
   - Does each line of the entry point meet **Always-loaded instructions** in the [writing rules template](../assets/writing-rules.md)? Report each line that repeats another file, copies what one look shows, or points without a clear case.
   - Does each rule say when it applies and how it is checked?
   - Is each lesson, rule and check still useful?
   - Does `harness/registry.md` match the configuration in both directions? For ESLint, run `npx eslint --print-config <file>`; for another tool, use its equivalent. Report each check without an entry and each entry without a check.
   - Do two entries cover the same class? Is a text rule fully covered by a proved check?
   - Does each `text` or `review` entry have `Interim for`?
   - Does each `recurring` lesson have a proposal? Has a `strong` lesson's class happened again?
   - If the registry has a budget, is it over?
   - Does function evidence show the result that a user or caller sees?
   - If intent checks are in use, does the most recently closed epic have one?
   - If the context warning log is in use, is it smaller than 1 MB? Old sessions are rarely needed. If it is larger, report it, and offer `node context-window.mjs prune`, which keeps the last 7 days. The log is outside the project, but run the command only if the user agrees.

Diagnose the project's rules, checks, hooks and lessons only. Do not judge the whole product or plan. If a product test fails, report a product failure. Diagnose the test tool separately.

**Done when** every stage that applies to every selected part has evidence, a problem, or "not checked" with a reason.

## 3. Give each part one result

Use the first result that applies:

| Result          | Use when                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------- |
| **Problem**     | Evidence shows that it is absent, disconnected, ineffective, outdated, conflicting or unclear |
| **Not checked** | A stage that applies has missing or unclear evidence, or could not run safely                 |
| **Passed**      | Every stage that applies has current evidence                                                 |

If a part has the result **Problem**, also report each stage that was not checked.

**Done when** each selected part has one result and its reason.

## 4. Review coverage and choose one next item

1. If the user did not name a target, compare the project's current needs with the checklist items that are **not in use**. Put each one under **could help now**, with its reason, or **no known need now**. These are suggestions, not results. If the user named a target, compare only checklist items that relate to it.
2. If a serious problem needs action now, choose it.
3. Otherwise, choose a problem in a part in use before an addition.
4. If the main risk was not checked, choose the missing check before an addition.
5. Otherwise, compare each item that could help now. The item may be an addition, a change or a removal. Score each value from 0 to 3:
   - **Need:** 0 means that the problem is not expected. 3 means that it repeats or affects current work.
   - **Harm:** 0 means no real harm. 3 means serious harm or harm that is hard to reverse.
   - **Cost:** 0 means almost no work to add and maintain. 3 means a high lasting cost.
6. Choose the highest `Need + Harm - Cost`. If there is a tie, choose more harm. If there is still a tie, choose less cost. If no action is useful, say so.

These scores support judgment. Use them only to compare possible items. They do not measure project health.

Choose the action that owns the next item:

| Finding                                                             | Next action                                                  |
| ------------------------------------------------------------------- | ------------------------------------------------------------ |
| Useful addition, absent or disconnected part, or changed conditions | `setup`                                                      |
| Ineffective check, repeated lesson, outdated rule or conflict       | `retro`                                                      |
| Surplus or removal: covered text, overlap, `review-due` entry       | `retro`                                                      |
| Unclear, outdated or unchecked intent                               | `intent-modeling` if available. Otherwise, the intent owner  |
| Wrong dependency or order in an epic                                | `to-epic` if available. Otherwise, a tracker task            |
| Missing evidence                                                    | The missing check, with the access or approval that it needs |
| Product failure                                                     | Normal product work                                          |

**Done when** each checklist item in this step's scope that is not in use is under one coverage heading, and you have chosen one next item or stated that no action is useful.

## 5. Confirm and report

1. Compare the current project state with the recorded state.
2. If the state changed, report each difference. Give its cause if there is evidence, or say "unknown". Ask before any cleanup in the project.
3. Report in this order:
   - one sentence with the result for the parts in use;
   - the next item, its reason, evidence, action and the person who can approve it;
   - **Signals**: each loop-check signal and each signal from [capture](../assets/capture.md) that you found, in the lesson format of [capture](../assets/capture.md). Write them to no file;
   - **Parts in use**, grouped by result. Put problems and parts that were not checked first;
   - **Coverage**, kept brief and separate from the results;
   - reused evidence and other limits.

Give no total score. Do not claim that the project is safe or healthy.

**Done when** every selected part is in the report, coverage is separate from the results, the state comparison is reported, and the project is unchanged or each difference is listed.
