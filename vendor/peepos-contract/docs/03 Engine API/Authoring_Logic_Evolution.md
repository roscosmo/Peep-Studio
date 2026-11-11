# Authoring Logic Evolution

Status: decision record updated through API 64, 2026-09-28. Callable flowcharts,
Scene Activated, retained machine selections and bounded multi-scene replacement
are implemented and advertised. The two-scene pet is hardware-confirmed.
Periodic cadence and nested activation remain future direction. See
[[Studio_Machine_Multiscene_API64]] for the exact public export subset.
This records the discussion following review of
`G:/Peep_Studio_Project_and_Authoring_Architecture.odt`, a conceptual proposal.
The document is design input, not an instruction to implement every proposal.
The decisions below narrow its scope, particularly scenarios and persistence.

The reconciled GUI overview is [[Peep_Studio_Project_and_Authoring_Architecture]].
Current flowchart support is described in [[Callable_Flowcharts_Contract]] and
[[Studio_Callable_Flowcharts_API61]]. Existing packages keep their behavior.
No source schema, command spelling, wire version or new numeric budget is defined
by this note. Those require implementation contracts and shared discovery.

Transient object effects (initially invert and shake) are agreed separately in
[[Transient_Object_Effects_Contract]]. They are finite presentation work within
the current scene, with ongoing base animation, replace-on-start behavior and
optional addressed completion. They are not yet implemented or advertised.

## Common Authoring Model

Keep one Logic workspace per scene. Machines, flowcharts and their connections
share that workspace; timers, variables and objects have definition/reference
views, not competing execution workspaces. Objects are manipulated by logic and
do not own behavior. States and variables remain alternative authoring tools;
there is no mandatory recipe for representing a menu or game condition.

Scene logic runs only in its active scene. Package variables may survive scene
replacement without keeping the outgoing scene's machines or timers running.
Input machines and behavior machines use the same general runtime primitive.
Pet-specific names, conditions and graphics remain authored content.

## Explicitly Invoked Flowcharts

Source records, execution/ownership contract and automated acceptance cases:
[[Callable_Flowcharts_Contract]]. API 61 advertises this bounded implementation;
it is not a second authoring execution model.

The current pet sprite selector is the starting point to refine, expand or replace,
not a reason to add another competing appearance system. A state-transition action
can explicitly invoke a flowchart with the `run_flowchart` action. Existing
automatic selectors are not silently migrated.

Agreed behavior:

- A flowchart evaluates only when explicitly invoked by authored logic.
- Conditions choose a path; the path performs ordered outputs/actions and completes.
- An appearance flowchart is an application of this primitive, not a separate
  automatically reevaluated gameplay system.
- Variable changes, rendering, display restoration and elapsed time must not
  silently invoke a flowchart. Time-driven invocation requires a scheduled event.
- Do not introduce competing writes. The existing ownership protection remains
  until an explicit flowchart writer contract replaces or extends it.

### Transition Ordering

Agreed 2026-09-27: each active machine is always in a state. A transition is an
instantaneous logical change, not an intermediate "transitioning" state or a
duration-bearing operation. Work that takes time is represented by an authored
state, such as Feeding, followed by a later event-driven transition to Full.

The execution order for a selected transition is:

1. Match the event and evaluate route conditions against the current working
   state and values. Earlier recipients' staged changes are visible under the
   existing sequential transaction contract.
2. Select the applicable outcome, including any authored weighted choice.
3. Stage the destination state, if the outcome has one.
4. Execute the authored actions in order. A flowchart invoked by an action sees
   that destination state and the variable changes made by preceding actions.
5. Continue bounded transaction processing and admit/publish the complete result
   under the existing atomicity rules.

For Hungry -> Full with an action invoking Appearance, Appearance sees Full.
It must not choose the Hungry appearance because the destination was delayed
until after the action list. This is one consistent execution rule, not an
author-selectable before/after switch.

Targetless action handlers retain the current state. An unhandled event, false
guard or unselected weighted remainder does not enter a destination or execute
its actions. This does not redefine an explicitly targeted self-transition as
"no change"; its lifecycle behavior must remain explicit.

"Instantaneous" describes game semantics, not zero processor time. The private
working state can change during evaluation while the public committed state
remains unchanged. Rejection discards the candidate and preserves the previous
committed configuration; it must not publish a destination without its accepted
effects. A stopped nested child does not execute and is distinct from an active
machine being temporarily between states.

Historical pre-flowchart boundary: at commit `4c729d91`, native
`PS_SceneMachines_Stage()` in `Core/Src/ps_scene_machines.c` invokes `Actions()`
before staging `target_state` and its state-timer activation. Host
`MachinePreview._apply_chain()` updates its machine-state map before invoking
the legacy `_execute_route()` path; that alone does not establish full host/native
ordering equivalence. API 61 now implements and tests destination-before-actions
for flowchart-enabled packages while preserving older wire-version behavior.
The historical observation is not a description of current flowchart execution.

Execution decisions (implemented for flowcharts; nested activation remains future):

- Flowchart path evaluation and return to the next caller action, using the
  destination-before-actions rule above. Specify ordering of nested activation,
  state timers and presentation overrides without a second partial-write executor.
- Addressed sends are queued, not synchronous calls. Invoking Appearance immediately
  after sending Feed cannot assume Hunger has already handled Feed. The first
  implementation uses explicit calls from recipient transitions; several calls
  may occur in a transaction, but only the final accepted presentation is published.
  A separate deferred or after-everything invocation mode is not needed initially.
- Flowchart ownership/caller permissions, allowed outputs, path termination and
  bounded work. Do not assume loops, recursive calls, waits or event bubbling.
- Explicit migration/capability handling for existing automatically settled
  presentation selectors. Do not silently reinterpret installed packages.

## Retain State Across Scene Changes

Agreed 2026-09-27: expose **Retain State** on the selected machine, not on
individual states and not as a special menu feature. API 63 introduced authoring
and preview; API 64 adds device/export advertisement. It supersedes the earlier assumption that every machine
must always return to its default state when its scene is revisited.

| Situation | Machine behavior |
| --- | --- |
| First activation in a game session | Follow its authored initialization path, or declared default state |
| Leave its scene | Stop execution and invalidate outgoing queued events and timers |
| Revisit with Retain State enabled | Restore its last committed state selection; bypass initialization |
| Revisit with Retain State disabled | Initialize fresh |
| Shell pause/resume | Preserve the running configuration regardless of Retain State |
| Restart game, reset or new package session | Discard all retained selections |

Retention remembers a state selection only. It does not keep the machine running
outside its scene, replay the transition that originally selected the state, or
preserve animation phase, timer remaining duration, pending events or PRNG progress.
Scene variables still reset on scene replacement; package variables retain their
existing session lifetime. There is no requirement to duplicate a remembered
machine state in a package variable. Authors may still use variables and explicit
entry decisions when those better express their game.

Timers follow fresh activation rules for the restored state and scene. An
action-start timer remains unarmed unless explicitly started again; it does not
restart merely because it was previously running. Animations start fresh on scene
return. None of these fresh-activation rules apply to shell Resume.

Retained selections belong to their package session, scene and machine identity.
They are not flash save data or a full scene snapshot. A rejected scene replacement
must leave the source and its committed retained selections intact. Candidate
states must never become remembered states merely because preparation began.
Storage must be bounded from validated package definitions, not allocated on demand.

### Presentation Initialization Boundary

Restoring Hunger to Hungry must not leave presentation claiming Full. All machine
state selections must be established before destination presentation is admitted.
Normal state-owned overrides follow the restored states, but callable flowcharts
still execute only through explicit authored calls. Do not replay historical
transition actions, automatically call every chart, or add state-entry actions as
a side effect of retention.

[[Scene_Activation_Event_Contract]] defines the explicit Scene Activated event.
API 62 introduced source/preview and internal native startup processing; API 64
advertises device export after hardware validation. This event is distinct
from first-use machine state selection: retained machines will skip that selection,
while a newly created scene still runs its explicitly authored activation handler.
API 63 adds retained-state preview and private native destination preparation.
Internal live machine-scene replacement now uses private destination admission
and stable alternate banks. The readable two-scene pet passed hardware testing;
API 64 admits the bounded public subset. See [[Studio_Machine_Multiscene_API64]].

### Acceptance Cases

- First visit starts in the declared initial condition.
- Leave Hungry, then return: retained Hunger is Hungry without a duplicate variable.
- A non-retained machine returns to its default on the same scene replacement.
- Two scenes with identically named machines cannot share retained selections.
- Scene variables reset and package variables persist independently of retention.
- Old events cannot reach the new activation; timers do not retain old deadlines.
- Restoring a state does not replay its previous SFX or variable mutations.
- Failed destination admission changes neither the visible source nor retained state.
- Shell Resume preserves states, values and relative timer/animation progress.
- Restart clears retention and uses first-activation initialization again.

Nested parent-state activation remains a separate future contract below. Retain
State across scene changes does not silently enable remembered nested children.

## Periodic Timer Cadence

Timers remain named scheduled event sources, not polled conditions. Shared checks
can use the existing explicit ordered addressed sends; no implicit broadcast is
introduced by drawing one timer marker on several transitions.

Agreed periodic behavior:

- Repeated deadlines follow the original cadence, not completion of the previous
  handler, wake or display work.
- If several intervals were missed, deliver one check, not a burst of historical
  checks, then use the next strictly future deadline on that cadence.
- A no-change condition or weighted remainder does not stop the periodic schedule.
- One-shot timers and explicitly authored restart operations remain distinct;
  existing packages must not silently acquire periodic semantics.

For an anchor A, positive interval P and current elapsed time N at/after A, the
next future cadence point is A + (floor((N - A) / P) + 1) * P. Implementation must
use bounded arithmetic and handle overflow. Advancing the schedule must not loop
once per missed interval. Define the initial anchor/arming and failure behavior
in the implementation contract.

Retain existing clock distinctions: STOP2 advances elapsed time, shell suspension
pauses relative timers, and calendar time continues. Cadence uses the timer's own
time basis, not an accidental wake-completion timestamp. Calendar schedule policy
and manual clock changes are not redefined by this periodic elapsed-time decision.

Current repetition through one-shot restart actions does not establish this new
fixed-cadence guarantee. The user reported phase drift; this note records desired
semantics, not a measured diagnosis of the current wake path.

## Nested Machine Activation

Use the same machine primitive with an explicit parent-state activation
relationship. A nested machine belongs to a particular state of its parent.
Visual nesting alone must not create this relationship or change behavior.

Agreed initial lifecycle:

| Event | Child behavior |
| --- | --- |
| Parent enters the containing state | Start children fresh at their declared entry states |
| Parent leaves the containing state | Stop children and their descendants |
| Parent re-enters | Start fresh again; do not restore the previous child configuration |
| Event targets an inactive child | Consume without executing that child |
| Child changes its own state | Parent remains in its containing state |

Stopping invalidates queued work addressed to the old child activation and cancels
child-owned timers. Work from an earlier activation must not become valid merely
because the child starts again. Apply these lifecycle rules at every nesting level
using bounded, non-recursive runtime traversal. Parent/child activation changes
must be part of the existing transaction, never a partially published configuration.

Do not cancel an unrelated shared scene timer merely because one child stops.
Timer ownership must be explicit. Retaining a package variable does not retain
the child's active execution. Fresh child entry does not implicitly reset every
scene/package variable that the child can write.

Each active machine has one active state; inactive descendants have no executing
state. Multiple children may be active under the same containing state, subject
to the eventual advertised bounds. Parent relationships must be acyclic and
references valid. State-transition wires stay within their owning machine;
communication between machines remains addressed events.

Remembered child states, pause/retain-on-parent-exit, event bubbling and inherited
transitions are deferred. Shell pause/resume is different: it preserves the active
game configuration and must not recreate children on resume.

Before implementation, specify nesting depth/count accounting, parent self-transition
behavior, nested timer references, inactive-state conditions and withdrawal of
child presentation contributions. Do not infer that stopping a child stops already
emitted audio or erases arbitrary object properties without an authored contract.

## Authored Test Configurations, Not Save States

Prioritise loading useful test configurations through an authored in-game test
menu using ordinary variables, events and machine logic. For example, a setup
event lets each recipient establish its own test condition. This does not grant
arbitrary cross-machine state assignment or privileged OS writes.

A test configuration establishes selected game conditions; it is not an exact
snapshot of pending events, animation phase, timer deadlines and PRNG execution.
Do not introduce an OS snapshot loader, automatic reboot restore, flash checkpoints
or a shared canonical save-state serializer for this increment. Full persistence
is deferred and is not a prerequisite for authoring/debugging this slice.

Reset continues to start a fresh game/session. Shell pause/resume preserves it.
Any future Continue/save feature must be explicit and separately specified.

## Work Sequence And Verification

GUI can integrate API 64 multi-scene parallel-machine packages, retention and
explicit activation using shared commands and the normal export path.
Nested activation and periodic cadence retain their own unresolved details,
implementation contracts and tests; this record does not enable them.

Use automated host/native tests for ordering, rollback, inactive-child delivery,
stale activation events, descendant timer cancellation, re-entry, shell resume,
and missed periodic deadlines. Develop the existing readable pet example rather
than introducing timed button choreography or unrelated visual fixtures.

Transition-order coverage must include source-state guard evaluation, destination
visibility inside an invoked flowchart, preceding variable writes, targetless
actions, no-change outcomes, explicit self-transitions and whole-chain rejection.
Queued sends must not be mistaken for completed recipient execution. Future
nested-machine coverage must prove no observable partially activated hierarchy.
