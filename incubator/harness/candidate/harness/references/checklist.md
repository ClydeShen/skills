# Checklist

Use this list to look for useful parts. It **suggests**; it does not set requirements. The harness owner chooses the parts. Once a part is in use, its condition shows what to check. Accept a different path or tool when it meets the condition.

## Usual starting set

Suggest the smallest useful part of this set for a new project.

| ID                  | Condition                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entry`             | Each agent tool loads one short entry point. It leads to the main commands, rules and records.                                                                   |
| `ownership`         | The harness README gives the parts in use, locations, owners, approvals and maintenance steps.                                                                   |
| `writing-rules`     | A writing rule covers each type of content that agents write.                                                                                                    |
| `rules-one-source`  | Each rule has one full text, and no rules conflict. Each rule says when it applies and how it is checked.                                                        |
| `glossary`          | Each shared term has one clear meaning, including the special terms in INTENT.                                                                                   |
| `intent`            | INTENT contains only confirmed outcomes, reasons, scope and constraints. Each unknown reason is marked.                                                          |
| `lessons`           | Lessons have one known location. Each repeated or serious lesson has a result or a reason to wait. An empty record is valid.                                     |
| `language-checks`   | Suitable lint, format, type or other static checks run without needless overlap.                                                                                 |
| `function-evidence` | Repeatable checks show the results of important functions as a user or caller sees them. Each gap and the need of future product code is recorded.               |
| `start`             | If something can start, a person or agent can start it with a known command or step.                                                                             |
| `one-check`         | One read-only command runs every check that it should include. It fails when any of them fails.                                                                  |
| `commit-rule`       | If the project uses commits, it has a message rule and a check for it.                                                                                           |
| `final-gate`        | The full check runs before work is shared or accepted. The project identifies the final gate and any way to bypass it.                                           |
| `protected-checks`  | A change to a test or check needs visible approval. The project says whether a tool or only an instruction enforces this.                                        |
| `clean-start`       | A clean copy on each operating system that the team uses can get its dependencies, turn on local hooks and run the one check command without hidden local state. |
| `complexity`        | If the project has or will have product code: limits on code size and complexity fit the project. A ratchet covers old violations.                               |
| `safe-files`        | Secrets, local output and machine details stay out of version control. Dependencies are locked where the tools support it.                                       |
| `shared-settings`   | Editor settings, hooks and CI use the same project rules where possible.                                                                                         |

## Add when useful

Suggest an item when the reason in **Consider when** is true.

| ID                  | Consider when                                                                 | Condition                                                                                                           |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `server-gate`       | People share code through a host                                              | CI or another shared gate runs the checks that the team chose.                                                      |
| `tracker`           | Work is managed as tickets                                                    | Specs and tickets have one source, a format, clear states and tested access. An internal source has one task index. |
| `team-handoff`      | Work moves between people or devices                                          | The shared tracker has the state, owner and approval role needed to continue.                                       |
| `epics`             | Several tickets serve one outcome                                             | Each epic has an intent, exit criterion, reason for each block, current order and diagram.                          |
| `epic-intent-check` | INTENT and closed epics exist                                                 | The most recently closed epic has an intent check, including any question that is still open.                       |
| `parallel-work`     | Several agents or people work at once                                         | Work is isolated, conflicts are known, and the combined result is checked.                                          |
| `agent-hooks`       | An agent repeats an error that a tool event can catch early                   | The smallest useful hook runs at the correct event. Its blocking behavior is known.                                 |
| `boundaries`        | Modules, packages or layers have dependency rules                             | A check finds each forbidden dependency.                                                                            |
| `dead-code`         | Unused code or dependencies cause work or risk                                | A check finds them. A person confirms unclear cases before removal.                                                 |
| `duplicate-code`    | Repeated code has caused errors or extra work                                 | A report supports human judgment. Code with different meanings can stay separate.                                   |
| `contracts`         | Separate parts exchange data, or one part has several implementations         | Each part passes the same contract check, including important failures.                                             |
| `user-check`        | The project has a user interface, service or other behavior to run            | Agents can run it, check a real result and keep the evidence.                                                       |
| `security`          | The project has dependencies, secrets, users, private data or untrusted input | Suitable secret, dependency, access and data checks run. Each serious gap has an owner.                             |
| `agent-access`      | Agents run commands, use private data or change external systems              | Permissions match the need. Each added skill, hook and tool connection has a known source and a review.             |
| `logs`              | Agents diagnose a running system                                              | Agents can read the needed logs without wider access or exposure of private data.                                   |
| `release`           | Other people use published versions                                           | Release, user check, failure and recovery steps are clear and tested for the risk.                                  |
| `as-build`          | People need current information that is hard to learn from code               | Readable documents match the project. There is a method to find outdated content.                                   |
| `artifacts`         | People will use agent reports or other output later                           | Each output has a clear purpose. It links to the source of each decision, ticket and current fact.                  |
| `decisions`         | A choice is costly to reverse, surprising and has real trade-offs             | One ADR records the choice and its reason.                                                                          |
