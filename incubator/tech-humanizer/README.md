# Tech Humanizer

Tech Humanizer is a skill for revising technical drafts when the facts are right but the prose buries a warning, repeats itself, or reads like a template. It puts decisions and actions first, cuts filler, and keeps technical terms, commands, versions, conditions, and uncertainty intact. If a draft says a service _may_ time out, the rewrite does not turn that into a certainty.

## Before and after

Operations update:

**Before**

> The rollout is scheduled for Tuesday. We want to take a moment to highlight an important consideration for the rollout. `order-sync` 4.12 may time out if the queue exceeds 10,000 jobs.

**After**

> `order-sync` 4.12 may time out if the queue exceeds 10,000 jobs. The rollout is scheduled for Tuesday.

The risk comes first. Version, threshold, and Tuesday rollout stay as written.

## When to use it

| Document                   | What leads                                                                      |
| -------------------------- | ------------------------------------------------------------------------------- |
| README or release note     | What changed, whether it affects the reader, and what to do next.               |
| Runbook or incident update | The warning, current state, or next action, plus the conditions that govern it. |
| Proposal or decision memo  | The decision or recommendation ahead of the supporting detail.                  |
| Email or team message      | The request or update, matched to the audience.                                 |

## Quick start

Tech Humanizer is an internal candidate. [Install it from a local checkout](./candidate/tech-humanizer/README.md#install-the-internal-candidate), paste a draft into your agent, and name the reader.

```text
Use $tech-humanizer to rewrite this release note for developers.
Put the rollout risk first and keep the version, threshold, and timing.

[Paste your draft here.]
```

Ask for a rewrite when you want copy-ready text; passages that already read clearly and pass the style checks come back unchanged. If you want to edit the draft yourself, ask for a review instead. You get the quoted lines, how they affect the reader, and suggested fixes.

To push the wording closer to your own style, give the agent a writing sample labeled as a voice reference or state a standing preference. The skill relies on preferences backed by your examples and corrections, and uses format defaults when it has no evidence yet.

## Status

Check the first output against your source before sharing it, especially where a qualifier or safety instruction matters. Model evaluations have covered rewrite quality and meaning drift over repeated edits, but clean client workspace installation and profile behavior in a real user directory still need verification.

Results and open checks are in the [evaluation record](./evaluation.md). For how this approach compares with established skills, see the [humanizer skill landscape](../../research/tech-humanizer/humanizer-skill-landscape-2026-12-26.md).
