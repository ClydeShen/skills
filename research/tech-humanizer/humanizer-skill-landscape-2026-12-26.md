# Research: How Tech Humanizer differs from established humanizer skills

Date: 2026-12-26. Subject: Which humanizer skills are widely used, and what gives a first-time user a reason to choose `tech-humanizer`? Context: the package README needs a comparison that holds up when a reader checks it.

Confidence markers:

- **[official]**: the skill's own instructions or README were read at the listed revision.
- **[measured]**: the result of a command run on 2026-12-26.
- **[inference]**: the author's judgment, with no direct evidence.

No skill was run against another. This note compares written instructions, not output quality.

## Overview

| Question                       | Recommendation                                                                                                                         | Strength of evidence | Confidence            |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------- |
| 1. What do users already have? | Assume the reader knows a pattern-list humanizer. Do not present AI-word removal as a differentiator.                                  | strong               | [official][measured]  |
| 2. What is different here?     | Lead with order and weight, then technical terms, evidence-based voice learning and stability. Present fidelity as shared, not unique. | medium               | [official][inference] |
| 3. Where do others do better?  | Say so in the README: scoring, CI gates, fiction and strong personality.                                                               | strong               | [official]            |

## 1. Established skills

Stars and revisions come from the GitHub API and shallow clones. **[measured]**

| Skill                                 | Stars  | Revision  | Approach **[official]**                                                                   |
| ------------------------------------- | ------ | --------- | ----------------------------------------------------------------------------------------- |
| `blader/humanizer`                    | 84,526 | `772ddef` | 26 patterns, general English prose, voice sample, strong rules for protecting claims      |
| `op7418/Humanizer-zh`                 | 25,625 | `f4518a8` | Chinese adaptation; cloned, instructions not reviewed                                     |
| `hardikpandya/stop-slop`              | 19,845 | `8da1f03` | Short list of bans and a 50-point self-score                                              |
| `AIScientists-Dev/academic-humanizer` | 8,065  | `63e1582` | Papers and grant proposals; ties hedging to evidence                                      |
| `conorbronsdon/avoid-ai-writing`      | 7,062  | `31c6a9a` | 78 pattern categories, detector, CI gate, preservation validator, voice profile input     |
| `Nanako0129/sepia`                    | 4,151  | `c2d7c3d` | Fiction structure, plus domain rules for release notes, postmortems, tickets and articles |
| `Dodaios/ste80-humanizer`             | 1,459  | `cec946b` | AI patterns, then sentence rules at "80%" of ASD-STE100, with a linter                    |
| `Aboudjem/humanizer-skill`            | 352    | `0a5f1c8` | 55 patterns, 0 to 100 score, five preset voices, fact check in the CLI                    |

The skills CLI search on the same day listed `op7418/humanizer-zh` with 65.8K installs and `blader/humanizer` with 18.2K. **[measured]**

## 2. Differences

### Order and weight

Tech Humanizer makes main-point order a step of every prose rewrite and gives retirement and breaking-change notices a fixed place. Others address order more narrowly. `blader/humanizer` pattern 26 leads with the answer in a reply. `ste80-humanizer` puts conditions and paragraph topics first. `avoid-ai-writing` has a structure mode that reports without editing and skips docs and release notes. `sepia` sets structure through its domain files. **[official]**

### Fidelity is shared, with real exceptions

Protecting meaning is not unique. `blader/humanizer`, `ste80-humanizer`, `sepia` and `avoid-ai-writing` all tell the agent to keep certainty, and `avoid-ai-writing` also ships a validator that Tech Humanizer lacks. **[official]**

Some instructions do conflict with technical fidelity: **[official]**

- `stop-slop` says "Kill all adverbs. No -ly words. No softeners, no intensifiers, no hedges" and allows no passive constructions. Applied literally, that removes "usually" from an operating instruction.
- `blader/humanizer` says "you can add a fact you know to be true even when the draft and supplied sources don't mention it". Tech Humanizer never adds a claim.
- `Aboudjem/humanizer-skill` rewrites text "as a specific, opinionated human", and its `--aggressive` option says to "kill all hedging". It exempts technical and reference text from forced opinions.

### Technical terms

Tech Humanizer ships a catalog of 614 entries and a project vocabulary file. `Aboudjem/humanizer-skill` protects jargon by rule and can load preferred terms from `humanizer-context.md`. `ste80-humanizer` allows technical names. No comparable term catalog was found in the reviewed skills. **[official]**

### Voice

Samples and presets are common. `avoid-ai-writing` accepts a profile made by a separate skill and says never to save one. No reviewed skill was found to record corrections in a profile and promote habits by repeated evidence. **[official]** The search covered instructions and documentation, not every script, so state the README claim as what Tech Humanizer does, not as "the only one". **[inference]**

### Unchanged text and repeated passes

Returning clean text unchanged is shared by `blader/humanizer` and `avoid-ai-writing`. `avoid-ai-writing` and `Aboudjem/humanizer-skill` offer limited iteration. Tech Humanizer adds a convergence criterion and a four-pass drift suite. **[official]** Results are in the [evaluation record](../../incubator/tech-humanizer/evaluation.md).

## 3. Where others are stronger

- **Mechanical checks:** `avoid-ai-writing`, `ste80-humanizer` and `Aboudjem/humanizer-skill` ship checkers that do not depend on a model.
- **Fiction:** `sepia` has a full narrative workflow.
- **Adoption and release status:** the listed skills are public. Tech Humanizer is an internal candidate.

### Recommendation for the project

- Keep the package README's comparison by approach. Star counts and quoted rules go stale, so they stay in this dated note.
- Do not write "the only" or "better than" until a blind comparison exists.

## Not verified

- Output quality of any reviewed skill on the same drafts.
- Whether the quoted rules change real output as their wording suggests.

## Decisions for the owner

- Whether to run a paired comparison with `blader/humanizer` and `avoid-ai-writing` through the shared evaluation runner before release.

## Sources

- https://github.com/blader/humanizer: `SKILL.md`, read in full.
- https://github.com/hardikpandya/stop-slop: `SKILL.md` in full; `references/phrases.md` and `references/structures.md` in part.
- https://github.com/conorbronsdon/avoid-ai-writing: README, `SKILL.md` and `docs/preservation-validator.md`, in part.
- https://github.com/Dodaios/ste80-humanizer: `SKILL.md`, read in full.
- https://github.com/Nanako0129/sepia: `skills/sepia/SKILL.md`, in part.
- https://github.com/Aboudjem/humanizer-skill: README and `SKILL.md`, in part.
- https://github.com/AIScientists-Dev/academic-humanizer: `SKILL.md`, in part.
