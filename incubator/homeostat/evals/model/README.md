# Homeostat model check

An optional TLA+ model of homeostat's loop across its four entries: daily work, setup, doctor and retro. The entries never call each other and share only persistent project state. TLC checks safety and liveness properties over every order in which people enter the loop.

## When to run it

Run it when you change homeostat's lesson states, loop transitions, entries or notices. It is not part of `npm run check`.

```text
node incubator/homeostat/evals/model/check.mjs
```

Name configs to run only those: `check.mjs without-record text`.

## What it needs

Java 11 or later (`JAVA_HOME` or `java` on `PATH`). On first use the runner downloads TLC v1.7.4 into the ignored `.cache` folder and verifies its SHA-256. Set `TLA2TOOLS_JAR` to use a jar you already have. Without Java the runner prints `not checked` and exits 2.

## Red-green proof

Each fix in the skill text has a switch in `Homeostat.tla`. `text*.cfg` and `setup-and-retro-only.cfg` turn every fix on and must pass. Each `without-*.cfg` turns one fix off and must fail on the property that fix protects, so the property is shown to be able to fail. `runs.json` lists every config, its expected result and why.

## Mapping

| Model                                                                                                                    | Skill                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| stages `none`, `candidate`, `recurring`, `strong`, `accepted`                                                            | lesson `State` in the transitions table of `assets/lesson-loop.md`                                                                          |
| stages `proposed`, `proved`                                                                                              | a change in the working tree while the lesson still says `recurring`                                                                        |
| `Capture`, `Notify` (daily work, any capture entry; two notifying transitions)                                           | `assets/capture.md`, which daily work reaches through the root routing line and the capture row of `assets/harness-agents.md`               |
| `SetupInit`, `SetupAddPart` (setup)                                                                                      | `references/setup.md`                                                                                                                       |
| `Doctor` (doctor, read-only)                                                                                             | `references/doctor.md`                                                                                                                      |
| `Propose`, `Prove`, `RecurAfterPrevention`, `RetroRemovePart`, `RemovePrevention`, `Approve`, `Reject`, `Accept` (retro) | `references/retro.md`, the transitions table of `assets/lesson-loop.md`                                                                     |
| `triedTop`, `RejectRaisesRung`, `rung`                                                                                   | lesson field `Tried`; the next proposal goes above the highest tried rung. A higher model rung is stronger; in the text rung 1 is strongest |
| `removed`, `ChangeConditions`, `SetupReadsRemovals`                                                                      | tombstones under `## Removed` in `assets/registry.md`                                                                                       |
| `noticed` before/after, `DateCheck`                                                                                      | the Effective date in `references/effect.md`                                                                                                |

## What it cannot prove

That agents follow the skill text, that the model matches the text, and that people act on notices. The model assumes that daily work has the capture rule; the routers provide it, and `evals/routing-suite.mjs` measures whether agents follow them. Liveness assumes the user eventually runs retro or accepts a lesson after the notice.

## Keep it in step

When the transitions table in `assets/lesson-loop.md` changes, change `Homeostat.tla` and `runs.json` in the same change.
