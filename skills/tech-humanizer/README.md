<div align="center">

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/tech-humanizer/poster.svg" alt="Tech Humanizer poster: structure, polish, and verification flow" width="900">

# Tech Humanizer

**Rewrite AI-generated technical prose so warnings, decisions, and required actions lead, while commands, numbers, conditions, and caveats stay intact.**

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 24+](https://img.shields.io/badge/node-24%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Agents: any skills.sh agent](https://img.shields.io/badge/agents-any%20skills.sh%20agent-D97757)](#install)
[![Output: rewritten prose and detection reports](https://img.shields.io/badge/output-rewritten%20prose%20%C2%B7%20detection%20reports-3b82f6)](#see-it-work)
[![Standalone](https://img.shields.io/badge/standalone-no%20other%20skills%20needed-10b981)](#faq)
[![skills.sh](https://img.shields.io/badge/skills.sh-tech--humanizer-000000)](https://www.skills.sh/clydeshen/skills/tech-humanizer)

![Technical docs](https://img.shields.io/badge/-technical%20docs-1f2937?style=flat-square)
![TOON catalogs](https://img.shields.io/badge/-TOON%20catalogs-6f42c1?style=flat-square)
![Zero em-dashes](https://img.shields.io/badge/-zero%20em--dashes-0078D4?style=flat-square)
![Fact fidelity](https://img.shields.io/badge/-fact%20fidelity-F08705?style=flat-square)
![Agent skill](https://img.shields.io/badge/-agent%20skill-0ea5e9?style=flat-square)

[Install](#install) · [Why use it](#why-use-it) · [How it works](#how-it-works) · [See it work](#see-it-work) · [Try it](#try-it) · [FAQ](#faq)

</div>

---

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into and handles the rest:

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill tech-humanizer
```

Start a fresh agent session and confirm that `tech-humanizer` appears in its skill list. The skill needs an agent that reads `SKILL.md` and Node.js 24 or later to run the optional verification scripts under `scripts/`.

## Why use it

Word-swap humanizers replace a few AI clichés and leave the real problem untouched: buried warnings, flattened certainty, and padded steps that hide what the reader must do.

| Without it                                   | With it                                                                                          |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Warnings sit at the bottom of a section      | Decisions, deprecation notices, and destructive conditions move to the front.                    |
| Hedges like "may" or "usually" disappear     | Modals, conditions, bounds, timestamps, and approximations stay attached to their claims.        |
| Technical terms get swapped for synonyms     | Protected terms from `technical-terms.toon` and unlisted domain vocabulary stay intact.          |
| Em dashes and bold lead-ins clutter prose    | Unnecessary em dashes, filler openers, and decorative bolding are removed unless a profile asks. |
| You repeat style preferences in each session | Explicit corrections and repeated patterns save locally in JSON profiles separated by context.   |

## How it works

Tech Humanizer runs a two-pass workflow backed by TOON catalogs under `references/` and zero-dependency local scripts under `scripts/`:

```mermaid
flowchart LR
  S["Source draft<br/>and optional profiles"] --> P1["Pass 1<br/>structure and representation"]
  P1 --> P2["Pass 2<br/>AI-tell cleanup, silent STE100<br/>on steps, zero em dashes"]
  P2 --> V["scripts/ checks<br/>check-prose.mjs · check-profile.mjs<br/>format-report.mjs"]
  V --> O["Rewritten prose<br/>or detection report"]
```

- Pass 1 triages depth (`stop-unchanged`, `in-place-polish`, or `structural-reorganization`), inventories facts, numbers, code, citations, and caveats, and picks the clearest layout for the document type.
- Pass 2 removes assistant chatter, cataloged AI phrasing (`ai-style-lexicon.toon`), and unnecessary em dashes. For operational procedures, it applies silent simplified-step rules without printing compliance labels.
- Local scripts verify output deterministically: `check-prose.mjs` scans or diffs prose, `check-profile.mjs` checks profile JSON structure, and `format-report.mjs` renders review reports.

Clean passages that pass Pass 1 and Pass 2 return unchanged.

## See it work

> These examples are illustrative of the output format, not recorded runs.

### Runbook step rewrite

**Before:**

```markdown
## Migrating from v1 to v2 storage

1. It is important to note that you should take a backup first by running `dbctl backup --all`.
2. Run `dbctl migrate --to 2`. This usually takes a few minutes.
3. Verify that the row counts match with `dbctl verify`.
4. Do not fail to ensure that no consumers are still reading from `legacy_id` before dropping it. Dropping it cannot be undone without restoring from the backup taken in step 1: `dbctl drop-column legacy_id`.
```

**After:**

```markdown
## Migrating from v1 to v2 storage

1. Take a backup first: `dbctl backup --all`.
2. Run `dbctl migrate --to 2`. This usually takes a few minutes.
3. Verify that the row counts match with `dbctl verify`.
4. Do not drop `legacy_id` until no consumers read from it. Dropping it can only be undone by restoring the backup from step 1: `dbctl drop-column legacy_id`.
```

Steps 2 and 3 stay verbatim. Step 4 moves the condition and irreversibility warning in front of the command while keeping the step number and backup reference intact.

<details>
<summary><strong>Review mode detection report</strong></summary>

**You say:**

> Use `$tech-humanizer` to review this release note draft. Do not rewrite it.

**What you get back:**

```text
Document type: technical-document (release notes)
Findings:
- Buried breaking change (structure): "Token expiry changed from 24h to 1h" appears in paragraph 3. Move it to the top under Breaking changes.
- Wordy opener (AI habit): "It is important to note that users must re-authenticate." Cut the opener and lead with the required action.
- Unnecessary em dash (punctuation): Remove the interruption in sentence 4 and split into two sentences.
Fidelity notes:
- Keep "1h" and "24h" verbatim.
- No missing source tags needed.
```

</details>

## Try it

Rewrite a draft directly (returns only the finished text):

```text
Use $tech-humanizer to rewrite this runbook for on-call engineers.

[Paste your draft here.]
```

Request a review instead of a rewrite:

```text
Use $tech-humanizer to review this design doc. Do not rewrite it. Tell me what is buried.
```

Save a standing preference to your local profile:

```text
Use "use", not "utilize", in everything I write. Remember that.
```

## FAQ

<details>
<summary><strong>Does it need other skills or external APIs?</strong></summary>

No. It runs standalone using `SKILL.md`, `references/`, `assets/`, and optional zero-dependency Node.js scripts under `scripts/`. No API keys or network calls are required.

</details>

<details>
<summary><strong>Will it change numbers, commands, or warnings?</strong></summary>

It locks commands, versions, dates, numbers, bounds, timezones, citations, conditionals, and prohibitions verbatim. A model still performs the edit, so review warnings and conditions before publishing.

</details>

<details>
<summary><strong>Where do learned style preferences live?</strong></summary>

Personal voice rules go in `~/.tech-humanizer/profile.json`, and project terms go in `.tech-humanizer.json` at the project root. Both files are plain JSON that you can edit or delete at any time. Current prompt instructions take precedence over saved profiles.

</details>

<details>
<summary><strong>Does it add an STE100 compliance label?</strong></summary>

No. On operational procedures (runbooks, migration guides, CLI sequences), it applies simplified step structure silently without claiming ASD-STE100 compliance or adding labels.

</details>

<details>
<summary><strong>How well does it work?</strong></summary>

In NVIDIA evaluation runs documented in the [evaluation record](https://github.com/ClydeShen/skills/blob/main/incubator/tech-humanizer/evaluation.md), the 31-case suite scored 87/93 (94%) on both behavior and quality, the 4-pass drift suite passed 4/4, and the 50-pair blind A/B benchmark finished 43-3-4 against five peer humanizer skills. Natural activation, real home-directory profile writes, and clean-checkout installation remain open items.

</details>

## License

[MIT](./LICENSE).

A warning moved to the wrong spot, or a term rewritten when it should stay fixed? Share the prompt, the input, the output, and your agent and model in [a new issue](https://github.com/ClydeShen/skills/issues/new).
