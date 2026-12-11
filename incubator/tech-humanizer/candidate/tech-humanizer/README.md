# Tech Humanizer

Tech Humanizer helps writers make technical documents, emails, and messages read naturally while keeping their meaning and technical vocabulary. It can rewrite a passage, review it for AI-style patterns, and adapt wording to your evidenced writing preferences. Review the result against the source, especially for technical claims and safety instructions.

## Install the internal candidate

Install from a local checkout with Git and Node.js 22.20 or later. Open a terminal in your test project and enable internal skill discovery and disable install telemetry. In PowerShell, set `$env:INSTALL_INTERNAL_SKILLS = "1"` and `$env:DISABLE_TELEMETRY = "1"`. In bash or zsh, run `export INSTALL_INTERNAL_SKILLS=1 DISABLE_TELEMETRY=1`.

Replace the path with the candidate package in your checkout and choose your agent when prompted.

```sh
npx skills add "<path-to-checkout>/incubator/tech-humanizer/candidate/tech-humanizer" --skill tech-humanizer
```

## Start

Ask your agent to use the skill and provide the passage, audience, and any style preferences. For example:

> Use $tech-humanizer to rewrite this release note for developers. Keep the warning and command intact: “We are delighted to announce that users should back up their data before running `dbctl migrate`.”

The result should make the backup instruction easy to find and retain the command and warning. You can also ask for a review with quoted passages and suggested edits.
