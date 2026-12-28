# Tech Humanizer

Tech Humanizer rewrites technical prose so warnings, decisions, and required actions appear first, while commands, conditions, and qualifiers like "may" stay intact. It also records style corrections in a local JSON profile so later drafts do not keep repeating the same mistakes.

[Example](#example) · [Technical documents](#technical-documents) · [Learning](#learning-your-preferences) · [Comparison](#how-it-compares) · [Install](#install-the-internal-candidate) · [Limits](#limits)

## Example

The outputs in this README are unedited results from test runs of the skill.

**Before:** an agent's draft of a migration guide

```markdown
## Migrating from v1 to v2 storage

1. It is important to note that you should take a backup first by running `dbctl backup --all`.
2. Run `dbctl migrate --to 2`. This usually takes a few minutes.
3. Verify that the row counts match with `dbctl verify`.
4. It is not uncommon for teams to forget that the `legacy_id` column should not be dropped until it has been ensured that no consumers are not reading from it. Dropping it is not something that can be undone without restoring from the backup taken in step 1, so this step is not one to be taken lightly: `dbctl drop-column legacy_id`.
5. Restart the services.
```

**After**

```markdown
## Migrating from v1 to v2 storage

1. Take a backup first: `dbctl backup --all`.
2. Run `dbctl migrate --to 2`. This usually takes a few minutes.
3. Verify that the row counts match with `dbctl verify`.
4. Do not drop the `legacy_id` column until you have confirmed that no consumers are reading from it. Dropping it can only be undone by restoring the backup from step 1: `dbctl drop-column legacy_id`.
5. Restart the services.
```

Only step 4 can destroy data, and the original hid that inside layered negatives. In the rewrite, the condition precedes the consequence and the command. Steps 2, 3, and 5 were left untouched because they were already clear, and "usually" remained in step 2.

## Technical documents

### Structure and weight

Generated drafts often read flat because every sentence gets the same weight. In 12 human-written technical documents we reviewed (all last edited before December 2021, including the bats README, the npm FAQ, and the Q design notes), short statements carrying a warning or decision stood out against longer explanations.

The skill puts what the reader must do, decide, or remember first. Working details follow, and background drops back.

Take this README excerpt, where a retirement notice sat in the final sentence:

```markdown
In summary, `logpack` delivers an intuitive workflow for archiving service logs. Please note that `logpack` is no longer maintained as of 2026-10-01; new deployments should use `logship` v3.1.0 instead.
```

After the rewrite, the notice moves directly under the title:

```markdown
**`logpack` is no longer maintained as of 2026-10-01. New deployments should use `logship` v3.1.0 instead.**
```

Swapping out AI vocabulary alone would have left that notice buried at the bottom.

### Preserving risk-bearing wording

| In your draft                                     | Behavior                                                                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Commands, versions, numbers, dates, status labels | Copied verbatim.                                                                                                      |
| "may fail", "usually pauses", "about 8"           | Doubt, frequency, and approximation stay attached to their claim.                                                     |
| "Do not disable certificate verification."        | Safety instructions and prohibitions stay word for word.                                                              |
| "A rollback script was run"                       | Actor stays unnamed when the draft does not say who ran it.                                                           |
| "Enhanced reliability across various scenarios"   | Shortened to "Improved reliability" with no invented figure.                                                          |
| `canary deployment`, `idempotency`                | Kept intact. Checks a curated catalog of collision-prone terms and respects domain terms outside it used technically. |

### Defaults by document type

| Document             | What leads                                                 |
| -------------------- | ---------------------------------------------------------- |
| README               | Whether the project is still current, then what it does.   |
| Runbook or procedure | The condition or warning, before the step it governs.      |
| Release notes        | What breaks and what to do about it.                       |
| Design doc or RFC    | The decision, then its trade-offs and open doubts.         |
| Pull request         | What changed, why, and how it was tested.                  |
| Client email         | The request or current state, without a template greeting. |

Reference pages and parallel lists stay flat because every entry carries equal weight. When a project calls for ASD-STE100 Simplified Technical English, the skill applies rules inspired by it silently in the rewritten steps without claiming compliance or adding an STE100 label to the output.

### When nothing changes

Passages that already read cleanly come back word for word. The skill does not add jokes, opinions, or varied sentence lengths for effect. A finished rewrite should also survive a second pass unchanged, and tests check repeated passes for lost facts and shifted certainty.

## Learning your preferences

Instead of pasting a voice sample in every session, you can correct a draft once and have the rule saved locally. For example, if the skill replaced "get" with "retrieve", you can reply:

> Keep 'get' instead of 'retrieve' in that sentence. Please remember this correction.

It fixes the sentence and records the rule. This entry comes from that test run:

```json
{
  "rule": "Keep 'get' instead of replacing it with 'retrieve'.",
  "language": "en",
  "confidence": "explicit",
  "evidence": "User explicitly corrected this replacement and asked to remember it.",
  "updated_at": "2026-10-19"
}
```

Subsequent rewrites load that profile automatically.

### Evidence thresholds

| Observation                                  | Result                                        |
| -------------------------------------------- | --------------------------------------------- |
| Stated preference or style correction        | Saved immediately.                            |
| Single habit observed once                   | Noted as a candidate; not applied.            |
| Three independent observations agree         | Applied in that context (for example, email). |
| Those observations span two or more contexts | Applied across all contexts.                  |

A single hurried message will not reshape your profile. Drafts submitted for rewriting never count as evidence because an AI may have written them, and factual corrections do not count either.

### Separate profiles by context

The skill stores separate patterns for technical documents, business documents, email, and messages, and can narrow them by audience. Project terminology is stored separately too. Say this once:

> In this project, the release stage is called 'deployment ring', not 'release wave'. Remember that project term.

That term goes into the project file and stays out of your personal profile.

### Files and overrides

- Personal voice: `~/.tech-humanizer/profile.json`
- Project terms: `.tech-humanizer.json` in the project root (safe to commit and share with a team)

Both files are plain JSON you can read, edit, or delete at any time. After updating either file, the skill reports what it learned in one sentence. Whatever you ask for in the current prompt takes priority over saved preferences, and learned rules apply to surface features and matching reasoning or intent patterns with carve-outs respected, without softening warnings or adding unsupported force.

## How it compares

Tech Humanizer checks more than 40 common AI habits, from "pivotal" and "I hope this helps" to bold lead-in labels on bullets. The main differences from other humanizers are structural:

| Common approach                             | Limitation for technical work                           | Tech Humanizer                                                |
| ------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| Replace AI words and phrases                | A buried warning stays buried.                          | Reorders by what the reader must act on.                      |
| Ban adverbs, hedges, or passive voice       | "Usually" and "may" are often the accurate words.       | Keeps them when they carry meaning.                           |
| Add personality, opinions, or varied rhythm | A runbook needs neither attitude nor surprise.          | Adds nothing; your own asides and humor stay.                 |
| Match a preset voice or a pasted sample     | You repeat yourself in each session.                    | Learns from corrections and repeated evidence, then saves it. |
| Apply one general style everywhere          | A design doc and a chat message have different readers. | Uses document defaults plus your voice for that context.      |

Look elsewhere if you write fiction or personality-led marketing, need a numeric score or CI check, or want to evade AI detectors. This skill does none of those.

## Install the internal candidate

Requirements: Git, Node.js 22.20 or later, and an agent that reads `SKILL.md`. The skill consists of instructions, reference files, and optional zero-dependency local Node.js verification scripts under `scripts/`, with no API keys or external services.

In your test project, enable internal skills and disable install telemetry.

PowerShell:

```powershell
$env:INSTALL_INTERNAL_SKILLS = "1"
$env:DISABLE_TELEMETRY = "1"
```

bash or zsh:

```sh
export INSTALL_INTERNAL_SKILLS=1 DISABLE_TELEMETRY=1
```

Install from your local checkout and pick your agent when prompted:

```sh
npx skills add "<path-to-checkout>/incubator/tech-humanizer/candidate/tech-humanizer" --skill tech-humanizer
```

Start a new agent session and confirm `tech-humanizer` appears in its skill list.

## Common prompts

Rewrite a draft (returns only the finished text, ready to paste):

```text
Use $tech-humanizer to rewrite this runbook for on-call engineers.

[Paste your draft here.]
```

Save a standing preference to start your profile:

```text
Use "use", not "utilize", in everything I write. Remember that.
```

Request a review instead of a rewrite (returns quoted passages, reader impact, and suggested edits):

```text
Use $tech-humanizer to review this design doc. Don't rewrite it. Tell me what is buried.
```

## Limits

- Check warnings and conditions before publishing. A model performs the edit; the rules reduce the risk of meaning drift, they do not eliminate it.
- Facts are not verified. Unsupported claims remain visible as issues rather than being sourced for you.
- The pattern lists and examples are built around English.
- Disk persistence for profiles is not fully verified yet. Tests cover what the skill decides to learn using sample profiles, not real home-directory files, so open `profile.json` after your first correction to confirm the entry.
- Learning only happens during use. The skill does not monitor other work or read past conversations.
