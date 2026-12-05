---
name: carryon
description: Resume a session from a handoff file that an earlier session wrote. Use when the user invokes carryon or gives a handoff path to continue.
---

# Carryon

A **handoff** is a Markdown file in the system temp folder (`%TEMP%` on Windows), named `<topic>-handoff-YYYY-MM-DD.md`, with a suffix `-b`, `-c` and so on for later sessions of the same day. It records the owner's decisions, the Git state, the findings and the ordered next steps.

## 1. Find the handoff

1. Use the path the user gives. Otherwise list the `*handoff*` files in the temp folder, newest first, and ask which one.
2. Read it whole. Read an earlier handoff only where this one says to.

**Done when** one handoff is read and its next step is known.

## 2. Verify state

1. Run `npm run git:check`, `git log -1 --oneline` and `git status --short`.
2. Compare the branch, HEAD and uncommitted files with the handoff.

**Done when** the state matches the handoff, or each difference is reported to the user before any edit.

## 3. Load context

1. Read the files that the next step names, and the `AGENTS.md` rules for that kind of change.
2. Keep the handoff's owner decisions: re-ask only what it marks open.
3. Work as the handoff's working mode says. By default, plan and verify yourself, and give execution to Sonnet or Haiku subagents with separate write scopes for small, light and quick tasks.

**Done when** each file the next step changes has a known location and owner rule.

## 4. Start

- `carryon` with a task or `start`: do the handoff's next steps in order, and stop where it says the owner decides.
- `carryon` alone: give four lines (branch and HEAD, working tree, next step, open owner decisions) and wait.

## 5. Close

1. Run the checks that `AGENTS.md` names for the change, at least `npm run check`. Report each failure with its output.
2. Commit by `.github/commit-instructions.md`. Push when the handoff or the user allows it.
3. When work remains, write the next handoff beside the old one with the next suffix. Give: what to read first, the owner's decisions, branch, HEAD and uncommitted state, findings, the ordered next steps, the step where the owner must decide, and the working mode. Tell the user its full path.

**Done when** the check results are reported, the work is committed, and the user has the next handoff path or knows that no work remains.
