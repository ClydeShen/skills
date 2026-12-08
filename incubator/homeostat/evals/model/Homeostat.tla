---------------------------- MODULE Homeostat ----------------------------
(***************************************************************************)
(* Optional model of the homeostat loop. It checks that the loop works as  *)
(* one feedback loop when a person enters it through any of four entries   *)
(* (daily work, setup, doctor, retro), at random times and in any order.   *)
(* The entries never call each other; they share only persistent project   *)
(* state: the lesson files, the harness and its parts.                     *)
(*                                                                         *)
(* Mapping to the skill (incubator/homeostat/candidate/homeostat):         *)
(*   SKILL.md                  the action contract: which entry does what  *)
(*   assets/harness-readme.md  section "Lesson loop": the transitions table*)
(*   assets/capture.md         Capture, Notify (the two notices), recurrence*)
(*   assets/registry.md        the tombstones under "## Removed"           *)
(*   references/retro.md       Propose, Prove, RecurAfterPrevention,       *)
(*                             RetroRemovePart, RemovePrevention, and the  *)
(*                             owner's decision                            *)
(*   references/setup.md       SetupInit, SetupAddPart, removal reasons    *)
(*   references/effect.md      the Effective date, the prevention works    *)
(* The lesson field Tried is the variable triedTop: the highest rung tried *)
(* with result rejected or recurred. Rung numbers run the other way from   *)
(* the text: here a higher number is stronger, in the text rung 1 is the   *)
(* strongest. Serious: yes and the at-once notice are not modelled.        *)
(*                                                                         *)
(* Assumption: a prevention at the strongest rung (text rung 1, remove the *)
(* cause) works, so Approve forces works there and RecurAfterPrevention    *)
(* never fires at MaxRung. The text keeps this assumption: when a rung 1   *)
(* prevention recurs, the cause was not the one removed, so the agent      *)
(* traces the cause again and the rung rule ignores that Tried item.       *)
(*                                                                         *)
(* Lesson stages use the skill's own keywords: "none" (no lesson),         *)
(* "candidate", "recurring", "strong", "accepted". "proposed" and "proved" *)
(* are stages of the change in the working tree while the lesson file      *)
(* still says recurring.                                                   *)
(*                                                                         *)
(* Fix switches: each BOOLEAN constant turns one fix of the skill text on  *)
(* or off. A config with the switch off must make one property fail, which *)
(* shows that the property can fail and that the fix is what closes it.    *)
(*                                                                         *)
(* Assumption for liveness: after the notice, the rules owner eventually   *)
(* runs retro or accepts the lesson. Retro actions and the owner's         *)
(* decision have weak fairness only when "retro" is in Entries. When the   *)
(* owner keeps a lesson recurring with a reason, the next retro asks again,*)
(* so a refusal is not forever. A proposal is never withdrawn: the owner   *)
(* rejects it (Reject) before accepting the lesson (Accept).               *)
(*                                                                         *)
(* What this model cannot prove: that agents follow the skill text, that   *)
(* the model matches the text, and that people act on notices.             *)
(***************************************************************************)
EXTENDS Naturals, FiniteSets, TLC

CONSTANTS
    Classes,              \* set of problem classes (model values)
    Threshold,            \* recurrence threshold (2)
    MaxRung,              \* highest rung of the decision order (3)
    Entries,              \* subset of {"daily","setup","doctor","retro"}
    MaxNotify,            \* counter cap that keeps the state space finite (4)
    MaxConditionChanges,  \* how often project conditions change (1)
    RecordRecurrence,     \* fix: capture persists a recurrence on a strong lesson
    DateCheck,            \* fix: only an event after the Effective date counts
    SetupReadsRemovals,   \* fix: setup skips a part that retro removed
    NotifyOnce,           \* fix: one notice per notifying transition
    RejectRaisesRung      \* fix: the next proposal goes above every tried rung

ASSUME /\ Threshold \in Nat
       /\ MaxRung \in Nat
       /\ MaxNotify \in Nat
       /\ MaxConditionChanges \in Nat
       /\ Entries \subseteq {"daily", "setup", "doctor", "retro"}
       /\ RecordRecurrence \in BOOLEAN
       /\ DateCheck \in BOOLEAN
       /\ SetupReadsRemovals \in BOOLEAN
       /\ NotifyOnce \in BOOLEAN
       /\ RejectRaisesRung \in BOOLEAN

VARIABLES
    harness,        \* BOOLEAN: setup has run once
    stage,          \* [Classes -> Stages]
    events,         \* [Classes -> 0..Threshold]
    rung,           \* [Classes -> 0..MaxRung]; 0 = no prevention yet
    works,          \* [Classes -> BOOLEAN]: environment, the prevention stops the problem
    approved,       \* [Classes -> BOOLEAN]: the rules owner approved the change in effect
    noticed,        \* [Classes -> {"no","before","after"}]: session memory only
    realRecur,      \* [Classes -> BOOLEAN] ghost: a real recurrence after prevention
    recurred,       \* [Classes -> BOOLEAN] ghost: Capture counted a recurrence
    recurRecorded,  \* [Classes -> BOOLEAN]: recurred-after-prevention is written down
    part,           \* "absent" | "present": one optional harness part
    removed,        \* BOOLEAN: retro recorded the part's removal
    condChanges,    \* number of project condition changes so far
    notifyCount,    \* [Classes -> 0..MaxNotify]: notices given (saturating)
    recurEntries,   \* [Classes -> 0..MaxNotify]: entries into recurring (saturating)
    pendingNotice,  \* [Classes -> BOOLEAN]: a notifying transition not yet told
    triedTop        \* [Classes -> 0..MaxRung]: highest rung tried and rejected or recurred

vars == <<harness, stage, events, rung, works, approved, noticed, realRecur,
          recurred, recurRecorded, part, removed, condChanges, notifyCount,
          recurEntries, pendingNotice, triedTop>>

Stages == {"none", "candidate", "recurring", "proposed", "proved",
           "strong", "accepted"}

Min(a, b) == IF a < b THEN a ELSE b

IsRecurring(c) == stage[c] \in {"recurring", "proposed", "proved"}

-----------------------------------------------------------------------------
TypeOK ==
    /\ harness \in BOOLEAN
    /\ stage \in [Classes -> Stages]
    /\ events \in [Classes -> 0..Threshold]
    /\ rung \in [Classes -> 0..MaxRung]
    /\ works \in [Classes -> BOOLEAN]
    /\ approved \in [Classes -> BOOLEAN]
    /\ noticed \in [Classes -> {"no", "before", "after"}]
    /\ realRecur \in [Classes -> BOOLEAN]
    /\ recurred \in [Classes -> BOOLEAN]
    /\ recurRecorded \in [Classes -> BOOLEAN]
    /\ part \in {"absent", "present"}
    /\ removed \in BOOLEAN
    /\ condChanges \in 0..MaxConditionChanges
    /\ notifyCount \in [Classes -> 0..MaxNotify]
    /\ recurEntries \in [Classes -> 0..MaxNotify]
    /\ pendingNotice \in [Classes -> BOOLEAN]
    /\ triedTop \in [Classes -> 0..MaxRung]

Init ==
    /\ harness = FALSE
    /\ stage = [c \in Classes |-> "none"]
    /\ events = [c \in Classes |-> 0]
    /\ rung = [c \in Classes |-> 0]
    /\ works = [c \in Classes |-> FALSE]
    /\ approved = [c \in Classes |-> FALSE]
    /\ noticed = [c \in Classes |-> "no"]
    /\ realRecur = [c \in Classes |-> FALSE]
    /\ recurred = [c \in Classes |-> FALSE]
    /\ recurRecorded = [c \in Classes |-> FALSE]
    /\ part = "absent"
    /\ removed = FALSE
    /\ condChanges = 0
    /\ notifyCount = [c \in Classes |-> 0]
    /\ recurEntries = [c \in Classes |-> 0]
    /\ pendingNotice = [c \in Classes |-> FALSE]
    /\ triedTop = [c \in Classes |-> 0]

-----------------------------------------------------------------------------
(* Environment: always allowed, no fairness *)

(* A person points out the problem. "after" means after the Effective date *)
(* of the current prevention, "before" means before it took effect.        *)
Occur(c) ==
    /\ harness
    /\ \/ stage[c] \in {"none", "candidate", "recurring", "proposed", "proved"}
       \/ (stage[c] = "strong" /\ ~works[c])
    /\ noticed' = [noticed EXCEPT ![c] =
                      IF stage[c] = "strong" THEN "after" ELSE "before"]
    /\ realRecur' = [realRecur EXCEPT ![c] =
                        IF stage[c] = "strong" THEN TRUE ELSE realRecur[c]]
    /\ UNCHANGED <<harness, stage, events, rung, works, approved, recurred,
                   recurRecorded, part, removed, condChanges, notifyCount,
                   recurEntries, pendingNotice, triedTop>>

(* The session ends without capture: session memory is lost. *)
Forget(c) ==
    /\ noticed[c] # "no"
    /\ noticed' = [noticed EXCEPT ![c] = "no"]
    /\ UNCHANGED <<harness, stage, events, rung, works, approved, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

(* The project conditions named in a removal reason changed. *)
ChangeConditions ==
    /\ removed
    /\ condChanges < MaxConditionChanges
    /\ removed' = FALSE
    /\ condChanges' = condChanges + 1
    /\ UNCHANGED <<harness, stage, events, rung, works, approved, noticed,
                   realRecur, recurred, recurRecorded, part, notifyCount,
                   recurEntries, pendingNotice, triedTop>>

-----------------------------------------------------------------------------
(* Capture: any session that has the capture rule (assets/capture.md) *)

CaptureEntry == Entries \cap {"daily", "setup", "retro"} # {}

CanCapture ==
    \/ ("daily" \in Entries /\ harness)
    \/ "setup" \in Entries
    \/ ("retro" \in Entries /\ harness)

(* Does a noticed event on a strong lesson count as recurred-after-prevention? *)
Counts(c) == IF DateCheck THEN noticed[c] = "after" ELSE noticed[c] # "no"

Capture(c) ==
    /\ CanCapture
    /\ noticed[c] # "no"
    /\ noticed' = [noticed EXCEPT ![c] = "no"]
    /\ \/ /\ stage[c] \in {"none", "candidate"}
          /\ events' = [events EXCEPT ![c] = Min(events[c] + 1, Threshold)]
          /\ IF Min(events[c] + 1, Threshold) >= Threshold
             THEN /\ stage' = [stage EXCEPT ![c] = "recurring"]
                  /\ recurEntries' = [recurEntries EXCEPT ![c] =
                                         Min(recurEntries[c] + 1, MaxNotify)]
                  /\ pendingNotice' = [pendingNotice EXCEPT ![c] = TRUE]
             ELSE /\ stage' = [stage EXCEPT ![c] = "candidate"]
                  /\ UNCHANGED <<recurEntries, pendingNotice>>
          /\ UNCHANGED <<recurred, recurRecorded>>
       \/ /\ stage[c] \in {"recurring", "proposed", "proved", "accepted"}
          /\ UNCHANGED <<events, stage, recurred, recurRecorded,
                         recurEntries, pendingNotice>>
       \/ /\ stage[c] = "strong"
          /\ IF Counts(c)
             THEN /\ recurred' = [recurred EXCEPT ![c] = TRUE]
                  /\ recurRecorded' = IF RecordRecurrence
                                      THEN [recurRecorded EXCEPT ![c] = TRUE]
                                      ELSE recurRecorded
                  /\ recurEntries' = [recurEntries EXCEPT ![c] =
                                         Min(recurEntries[c] + 1, MaxNotify)]
                  /\ pendingNotice' = [pendingNotice EXCEPT ![c] = TRUE]
             ELSE UNCHANGED <<recurred, recurRecorded, recurEntries,
                              pendingNotice>>
          /\ UNCHANGED <<events, stage, triedTop>>
    /\ UNCHANGED <<harness, rung, works, approved, realRecur, part, removed,
                   condChanges, notifyCount, triedTop>>

(* The end-of-task report tells the owner that a lesson became recurring. *)
Notify(c) ==
    /\ CanCapture
    /\ IF NotifyOnce
       THEN pendingNotice[c]
       ELSE IsRecurring(c) /\ notifyCount[c] < MaxNotify
    /\ notifyCount' = [notifyCount EXCEPT ![c] = Min(notifyCount[c] + 1, MaxNotify)]
    /\ pendingNotice' = [pendingNotice EXCEPT ![c] = FALSE]
    /\ UNCHANGED <<harness, stage, events, rung, works, approved, noticed,
                   realRecur, recurred, recurRecorded, part, removed,
                   condChanges, recurEntries, triedTop>>

-----------------------------------------------------------------------------
(* Setup (references/setup.md) *)

SetupInit ==
    /\ "setup" \in Entries
    /\ ~harness
    /\ harness' = TRUE
    /\ UNCHANGED <<stage, events, rung, works, approved, noticed, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

SetupAddPart ==
    /\ "setup" \in Entries
    /\ harness
    /\ part = "absent"
    /\ (~removed \/ ~SetupReadsRemovals)
    /\ part' = "present"
    /\ UNCHANGED <<harness, stage, events, rung, works, approved, noticed,
                   realRecur, recurred, recurRecorded, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

-----------------------------------------------------------------------------
(* Doctor: read-only (references/doctor.md) *)

Doctor ==
    /\ "doctor" \in Entries
    /\ UNCHANGED vars

-----------------------------------------------------------------------------
(* Retro (references/retro.md) *)

Propose(c) ==
    /\ "retro" \in Entries
    /\ harness
    /\ stage[c] = "recurring"
    /\ \E r \in 1..MaxRung :
           /\ r >= rung[c]
           /\ (RejectRaisesRung => r > triedTop[c])
           /\ rung' = [rung EXCEPT ![c] = r]
    /\ stage' = [stage EXCEPT ![c] = "proposed"]
    /\ UNCHANGED <<harness, events, works, approved, noticed, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

Prove(c) ==
    /\ "retro" \in Entries
    /\ harness
    /\ stage[c] = "proposed"
    /\ stage' = [stage EXCEPT ![c] = "proved"]
    /\ UNCHANGED <<harness, events, rung, works, approved, noticed, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

(* A recurred-after-prevention record returns a strong lesson to recurring. *)
RecurAfterPrevention(c) ==
    /\ "retro" \in Entries
    /\ harness
    /\ stage[c] = "strong"
    /\ recurRecorded[c]
    /\ stage' = [stage EXCEPT ![c] = "recurring"]
    /\ recurRecorded' = [recurRecorded EXCEPT ![c] = FALSE]
    /\ recurred' = [recurred EXCEPT ![c] = FALSE]
    /\ realRecur' = [realRecur EXCEPT ![c] = FALSE]
    /\ triedTop' = [triedTop EXCEPT ![c] = rung[c]]
    /\ UNCHANGED <<harness, events, rung, works, approved, noticed, part,
                   removed, condChanges, notifyCount, recurEntries,
                   pendingNotice>>

RetroRemovePart ==
    /\ "retro" \in Entries
    /\ harness
    /\ part = "present"
    /\ part' = "absent"
    /\ removed' = TRUE
    /\ UNCHANGED <<harness, stage, events, rung, works, approved, noticed,
                   realRecur, recurred, recurRecorded, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

-----------------------------------------------------------------------------
(* Rules owner, inside a retro review *)

(* The owner keeps the change. A pending event happened before the new     *)
(* prevention took effect, so it counts as "before".                        *)
Approve(c) ==
    /\ "retro" \in Entries
    /\ stage[c] = "proved"
    /\ stage' = [stage EXCEPT ![c] = "strong"]
    /\ approved' = [approved EXCEPT ![c] = TRUE]
    /\ noticed' = [noticed EXCEPT ![c] = IF noticed[c] = "no" THEN "no" ELSE "before"]
    /\ \E w \in (IF rung[c] = MaxRung THEN {TRUE} ELSE BOOLEAN) :
           works' = [works EXCEPT ![c] = w]
    /\ UNCHANGED <<harness, events, rung, realRecur, recurred, recurRecorded,
                   part, removed, condChanges, notifyCount, recurEntries,
                   pendingNotice, triedTop>>

(* Rejecting returns to recurring without a new notice. *)
Reject(c) ==
    /\ "retro" \in Entries
    /\ stage[c] = "proved"
    /\ stage' = [stage EXCEPT ![c] = "recurring"]
    /\ triedTop' = [triedTop EXCEPT ![c] = rung[c]]
    /\ UNCHANGED <<harness, events, rung, works, approved, noticed, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice>>

Accept(c) ==
    /\ "retro" \in Entries
    /\ stage[c] \in {"candidate", "recurring"}
    /\ stage' = [stage EXCEPT ![c] = "accepted"]
    /\ UNCHANGED <<harness, events, rung, works, approved, noticed, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

(* Retro removes the registry entry that a strong lesson's Prevention      *)
(* names, and the owner approves: the lesson becomes accepted. The other   *)
(* choice, a new prevention in the same change, keeps the lesson strong    *)
(* and is not modelled. No fairness: removal is an optional owner choice.  *)
RemovePrevention(c) ==
    /\ "retro" \in Entries
    /\ harness
    /\ stage[c] = "strong"
    /\ stage' = [stage EXCEPT ![c] = "accepted"]
    /\ UNCHANGED <<harness, events, rung, works, approved, noticed, realRecur,
                   recurred, recurRecorded, part, removed, condChanges,
                   notifyCount, recurEntries, pendingNotice, triedTop>>

OwnerDecision(c) == Approve(c) \/ Reject(c) \/ Accept(c)

-----------------------------------------------------------------------------
Next ==
    \/ \E c \in Classes :
           \/ Occur(c)
           \/ Forget(c)
           \/ Capture(c)
           \/ Notify(c)
           \/ Propose(c)
           \/ Prove(c)
           \/ RecurAfterPrevention(c)
           \/ Approve(c)
           \/ Reject(c)
           \/ Accept(c)
           \/ RemovePrevention(c)
    \/ ChangeConditions
    \/ SetupInit
    \/ SetupAddPart
    \/ Doctor
    \/ RetroRemovePart

(* The gate is the rules owner: after the notice, the owner eventually     *)
(* runs retro or accepts the lesson. Occur, Forget and ChangeConditions    *)
(* have no fairness.                                                       *)
Fairness ==
    /\ (CaptureEntry => \A c \in Classes : WF_vars(Capture(c)) /\ WF_vars(Notify(c)))
    /\ ("setup" \in Entries => WF_vars(SetupInit))
    /\ ("setup" \in Entries => WF_vars(SetupAddPart))
    /\ ("retro" \in Entries =>
            /\ \A c \in Classes : WF_vars(Propose(c))
            /\ \A c \in Classes : WF_vars(Prove(c))
            /\ \A c \in Classes : WF_vars(RecurAfterPrevention(c))
            /\ WF_vars(RetroRemovePart)
            /\ \A c \in Classes : WF_vars(OwnerDecision(c)))

Spec == Init /\ [][Next]_vars /\ Fairness

-----------------------------------------------------------------------------
(* Safety *)

EffectNeedsApproval ==
    \A c \in Classes : stage[c] = "strong" => (approved[c] /\ rung[c] >= 1)

DoctorReadOnly == [][Doctor => UNCHANGED vars]_vars

RungNeverDrops == [][\A c \in Classes : rung'[c] >= rung[c]]_vars

NoFalseRecurrence == \A c \in Classes : recurRecorded[c] => realRecur[c]

NotifyAtMostOncePerEntry ==
    \A c \in Classes : notifyCount[c] <= recurEntries[c]

(* Liveness *)

RecurringResolves ==
    \A c \in Classes :
        (stage[c] = "recurring") ~> (stage[c] \in {"strong", "accepted"})

RecurrenceHandled ==
    \A c \in Classes :
        recurred[c] ~> (stage[c] # "strong" \/ ~recurred[c])

LoopSettles ==
    \A c \in Classes :
        <>[](stage[c] \in {"none", "candidate", "strong", "accepted"})

PartSettles == <>[](part = "present") \/ <>[](part = "absent")

=============================================================================
