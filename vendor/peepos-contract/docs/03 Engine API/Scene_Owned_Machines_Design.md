# Scene-Owned Machines

Status: agreed design direction, initially 2026-09-21. API 59 now supports restricted
single-scene firmware execution and public export; see
[[Scene_Machines_API59_Capacity_Handoff]] for current bounds and validation evidence.
Existing API 54 single-machine behavior is unchanged. This document includes future
semantics, particularly conditional entry, replacement and calendar delivery; it is
not an advertisement that every described feature is available in machine packages.

Agreed next design direction (2026-09-27): [[Authoring_Logic_Evolution]] records
explicitly invoked flowcharts, fixed-cadence periodic timers, fresh-entry nested
machines and authored test configurations. These are planned extensions, not
current capabilities. Where the original flat-machine assumptions below differ,
that note governs the future design, without changing existing package behavior.

This supersedes the parallel-region execution proposal in
[[Scene_Memory_and_Parallel_Logic_Design]] where the two differ. Platform authority,
[[Runtime_Logic_State_API_Contract]] and the asset pipeline contract still govern
ownership, bounded execution and packaging. The integration milestone is
[[Virtual_Pet_Vertical_Slice]]. No new runtime scene type or Platform worker is added.

## Scene Boundary

A scene owns its displayed objects, local variables, machines and schedules.
Only the active scene's machines run. Leaving it destroys their active execution
and invalidates their scheduled/queued events. A retained variable can be used
and modified by another scene, but retaining that variable does not continue the
old machine or its schedules. There are no package-running behavior machines in
this increment and no additional package-logic workspace.

Shell pause/resume retains the current scene instance and active machine states.
Relative timers pause; calendar time continues under the existing deferred-delivery
contract. STOP2 is not scene suspension. Package reset starts a fresh session.

An author-facing "keep this value when leaving the scene" choice may expose the
existing package-variable lifetime without requiring authors to reason about RAM.
Other scenes reference the same declaration, not a same-named independent copy.
Do not silently convert existing scene variables or alter API 54 persistence rules.

## Authoring Surface

One scene logic workspace contains visible, named machine groups. Each active machine
has one entry path and exactly one active state. Current machines run for the scene's
lifetime; planned nested machines also depend on their parent state being active. Input and
behavior states are the same state concept, distinguished by the events they handle.
Disconnected nodes do not automatically create independently active machines.

| Connection | Meaning |
| --- | --- |
| Entry through actions/conditions to a state | Initialise that machine |
| State transition inside its machine | Change only that machine's active state |
| Addressed event send | Notify another machine; no transfer of control |
| Timer/calendar handler sending events | Scheduled notification to explicit recipients |
| Scene exit | Replace the entire scene and all its machines |

Transition wires may not cross machine boundaries. Send connections must look
different from transition wires. Group position and drawing order never affect
execution. Source records require stable machine/event/state IDs and separate
layout metadata; moving or renaming a group must not change its references.

Existing single-machine scenes must retain their behavior and bytes unless an
author explicitly opts into the new model. Do not multiply their input delivery
or reinterpret old disconnected states as new machines.

## Data and Presentation Writers

Each mutable variable has one declared writer machine within a scene. Other
machines may read it or send events to its writer. Another scene can designate
its own writer for the same retained variable because the scenes do not run
concurrently. Initial declaration loading is Engine initialization, not a competing
gameplay writer. Machine entry-path writes obey the same writer rule.

Scene-level timer handlers send events or manage schedules; they must not become
a hidden second writer for machine-owned variables. Authoring validation identifies
both the attempted writer and declared owner in a conflict report.

Different machines may control separate object properties. A property must not
have competing underlying writers or simultaneously active overrides from different
machines, even if the values agree. Initial slice: Input owns menu presentation;
Hunger owns the pet hunger appearance/status. This is not a new rendering thread,
automatic presentation reevaluation loop or dynamic text-binding feature.

Keep existing per-machine state override semantics. A state change in one machine
must not reset unrelated machines' state, object animation or state timers. All
machines compose into the same bounded scene/display admission result.

## Addressed Events

- Each send names an event and one recipient machine in the active scene.
- Multiple recipients are an explicit ordered list of sends, not implicit broadcast.
- Input bindings name their receiving machine. A timer expiry names its handler
  or owning state activation, never "whichever machine is listening."
- A receiver handles the event in its currently active state. An unhandled event
  is consumed as no change. It does not block the sender or create a waiting state.
- An unknown recipient/event reference is a source/build error. A declared event
  intentionally unhandled in some states is allowed and should be visible in UI.
- No implicit request/response, cross-machine direct state assignment, state-entry
  action list, variable-change trigger or automatic cross-machine condition polling.
- The first slice needs named events without payloads. Parameterized messaging is
  outside this increment and must not be silently inferred from variable names.

An external event and its immediate addressed-event chain form one transaction
(updated 2026-09-23). Receivers execute sequentially in authored FIFO order against
a private working bank. Each receiver sees earlier receivers' staged writes; this
is not simultaneous evaluation against one shared starting snapshot. Actions within
a receiver see their own earlier writes. There is no recursive event execution.

Once the bounded chain settles, admit its final composed display and ordered audio
effects, then publish the complete bank once. Rejection rolls back all receiver
state, variables, object edits, timer edits and PRNG advancement. An unhandled
event, false guard or weighted remainder is normal, not rejection. The consumed
root is not retried; an already-delivered timer expiry remains consumed. Future
timer expiries start new transactions and cannot hold this one open.

The current implementation allows at most 64 receiver events and 8 audio cues per
chain. Capacity overflow rejects the entire chain without releasing effects.
Physical failure after successful admission/publication remains a Platform fault,
not a promise to undo pixels or audio already emitted. Pause and other external
events cannot interleave with private chain execution.

Scene activation and timer arm identities accompany queued work. Scene replacement,
state exit, cancel and restart invalidate obsolete work as appropriate. API81
widens machine Scene exits: ordinary actions and addressed sends settle privately
in the outgoing Scene before destination admission. Matching destination requests
coalesce; differing destinations reject the whole transaction. No queued trigger,
timer, animation clock or effect from the exited Scene remains active. Only the
defined package values and retained machine State selections transfer. Source
Scene-level handlers send to a machine-owned exit receiver; SceneActivated chains
cannot immediately exit again. See [[Scene_Exit_Transactions_API81]].

Queue exhaustion or event-chain exhaustion must be a reported runtime rejection,
never an overwrite, silent loss, retry loop, forced unsafe commit or implicit wait.
Retain the last usable committed state and system controls. Static validation must
reject cycles in the immediate **(machine, event)** handler graph. API 76 permits
same-machine sends and cross-machine replies when they form a finite chain of
different addresses. All alternative routes, guards, weighted outcomes and called
flowchart sends participate conservatively; a condition is not proof that a cycle
terminates. An unhandled address terminates delivery normally. Scheduled timer and
clip completions are separate roots, not immediate send edges. The existing
32-item queue and 64-event chain bounds still reject excessive acyclic fan-out
atomically. This changes validation, not FIFO execution or ownership.

## Timers and Weighted Choices

Reuse the scene timer/handler and state-activation timer concepts. State timers
belong to a particular machine activation; transitioning Hunger must not cancel
Input's timers. Scene timers survive machine-local state changes and stop when
their scene is destroyed. Calendar modes retain their existing distinct semantics.

Both shared and independent check schedules are required. For this increment,
one-shot scene timers express repetition through an unconditional handler that
restarts the timer and sends check events. The receiver's state/guard/random outcome
does not decide whether the timer is restarted. No new implicit periodic mode,
private hardware timer, polling loop or fixed-cadence catch-up is introduced.

A weighted choice evaluates once when its triggering event is handled. Authored
outcome weights may total less than 100%; the remainder means no change. The editor
shows the remainder (for example, "Otherwise: no change (75%)") without requiring
a self-loop or Stay node. A total above 100% is invalid. No-change consumes the
event without state re-entry, timer/animation restart or transition effects.

A true self-transition is separate and must not be synthesized from the remainder.
Weighted outcomes use authored order and a single sampled value, not independent
coin flips. Explicit guards select an applicable branch before its weighted choice;
do not silently renormalize weights around false outcome guards in this increment.

Randomness is an explicit game operation, not hidden scheduling jitter. Preview,
native tests and firmware require the same versioned PRNG/range mapping and replay
seed semantics before export. Stage the PRNG advancement with the transaction:
rejection cannot partially advance it or cause an implicit reroll/retry. Automated
tests control seed/time rather than requiring users to wait for a random result.

## Implementation Status and Remaining Design

Read-only selection of a sprite from the settled machine states is specified in
[Scene Presentation Selectors](Scene_Presentation_Selectors.md). It is presentation
composition, not a machine that writes other machines' states.

API 58 implements stable source references/commands, writer validation, bounded
event chains, versioned encoding, deterministic weighted choices and public build
admission. The original work areas below remain architectural review topics, not
a claim that those implementations are missing. Extensions still need their own
specified bounds, especially conditional initial entry and scene replacement.

- Source opt-in/version, stable references, machine and event commands, migration
  and deletion protection; declaration of writer ownership and presentation bounds.
- Fixed limits for machines, queues, events per settled chain, states, schedules,
  guards and actions; capacity accounting including active/candidate RAM.
- All-machine initial entry staging and cross-machine read visibility; no arbitrary
  group-order dependency or partially initialized scene publication.
- Arbitration between external input, due schedules, and newly emitted events;
  bounded yield behavior and stale-event cleanup across suspension/replacement.
- Versioned PRNG, unbiased range mapping, seed/reset/replay rules and weight precision.
- New wire representation and decoding, preserving old single-machine content.

Do not infer support from this design document alone. GUI may complete the API 58
single-workspace integration now using shared advertised commands and export bounds.
The Engine must stay reusable; Feed, Hunger and pet graphics belong to
the authored game project, not hardcoded runtime branches.
