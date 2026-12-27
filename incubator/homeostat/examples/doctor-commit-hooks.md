# Doctor on this repository's Git hooks

A recorded run of the released `homeostat` on 2026-12-27, quoted by the [package README](../candidate/homeostat/README.md). The target was a clone of this repository at `96d24cf`, separate from the working copy. The agent was Claude Code, in the session that wrote the README. The run shows typical output and is not a measurement; scores are in the [evaluation record](../evaluation.md).

## Request

> /homeostat doctor Check only the Git hooks. You may add temporary errors in this clone.

## Report

Two of the three hooks do what they claim. The pre-push hook can approve a commit that is broken.

**Next:** make the pre-push hook check the commit that is pushed. Refuse the push while files have uncommitted changes, or run the check on a clean copy of the commit. Run `/homeostat retro` to change it; you approve the diff.

**Problem**

- **Pre-push hook:** `problem: it checks the files on disk, not the commit being pushed`. I committed a broken link: the hook refused the push. I repaired the link on disk without committing: the hook passed, and the commit still held the broken link. With the repair committed, it passed correctly.

**Proved**

- **Commit message hook:** red on `updated stuff`, green on `docs: explain setup`.
- **Pre-commit hook, branch and secret rules:** red on `main`, green on a task branch; red on a planted fake token, green on plain text.

**Not checked**

- **Pre-commit hook, formatting and skill validation:** `not checked: outside scope`. This run planted no error for them.

**Limits**

- The hooks ran as Git runs them, with the same arguments and input. Nothing was pushed.
- A new clone has no active hooks until `npm ci` or `npm run git:setup` runs. The hooks can be bypassed; the project documents this and repeats the checks in CI.
- The errors and test commits exist only in the temporary clone.
