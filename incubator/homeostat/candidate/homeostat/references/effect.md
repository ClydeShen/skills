# Take effect

Use this after a set of changes is made, and proved as far as possible, in the working tree. The set includes every change that must take effect together.

## 1. Decide

1. Compare `git status` with the record from before your changes. Confirm that the set contains only your changes and that other local changes are preserved.
2. Show one review:
   - the exact diff, and each action outside the files, such as an install, hook setup or server setting;
   - the reason, evidence and named authority for each change;
   - each problem, and each part that was not checked;
   - how to undo each change;
   - each test that must run after the change takes effect;
   - what each relaxed or removed check protects.
3. Wait for each named authority. A choice of scope, silence or general support is not approval. If their request already states the exact change, and they know its evidence and effect, use that request. A change with a problem or an unchecked part also needs its authority to accept that gap.
4. If someone approves only part of the set, prove that part again if the choice could affect it. If anything changes, show the new review.

**Done when** each change is approved, rejected or waiting. Only approved changes can take effect.

## 2. Keep and confirm

1. Undo each rejected change. Undo each waiting change too, unless its authority asks you to leave it in the working tree. Preserve all other changes.
2. Make each approved action outside the files, such as turning on a hook.
3. Keep an old rule or check until its replacement and connection are proved and its removal is approved. Some connections can be proved only after they take effect.
4. Compare the result with what was approved.
5. Replace `Effective: pending` with today's date in each new or changed registry entry.
6. Run the one check command, if there is one.
7. Run each approved test that was possible only now. Then complete each approved removal that was waiting for its result.
8. Run [doctor](doctor.md) on the changed parts as a read-only step.
9. If something fails, undo it only as approved. Otherwise, report it and ask the named authority. Take any new change through **Decide** again.
10. Remove the temporary files that you created.

**Done when** what was kept matches the approval, and each kept part has current evidence or a gap that its named authority accepted. Report each other problem.
