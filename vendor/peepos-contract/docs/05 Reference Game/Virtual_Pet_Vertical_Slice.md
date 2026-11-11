# Virtual Pet Vertical Slice

Status: API 58 single-scene vertical slice integrated, 2026-09-25.
Studio's normal public build is byte-identical to the hardware-tested pet package.
See [[Scene_Machines_API58_Export_Handoff]] for source/artifact identity, evidence
and the development-restricted export boundary. No separate MSC transport or
shipping qualification is implied by this result.

API 59 now provides eight machines, 64 total states and 128 routes per scene:
[[Scene_Machines_API59_Capacity_Handoff]]. Expand this same pet project within
advertised package and transaction budgets; maximum-capacity hardware evidence
is still pending.

Engine design: [[Scene_Owned_Machines_Design]]. The shared Studio project now has
Input, Mood, Hunger and Hygiene, addressed events, scheduled probability checks
and one selector-controlled pet sprite. GUI can complete integration of this
advertised subset without another runtime feature increment. Earlier API 55
host-only restrictions are historical, not the current public export status.

## Goal

Next design checkpoint, 2026-09-27: [[Authoring_Logic_Evolution]]. Explicit
flowchart invocation, nested-machine activation and periodic cadence must have
clear execution contracts before further scene/presentation integration. Test
configuration menus use ordinary authored logic; full save-state/checkpoint
infrastructure is deferred. GUI merging is currently held while these semantics
are settled; the API 59 implementation remains the supported baseline.

One readable, Studio-authored virtual pet project grows with the feature set.
Use normal public authoring, preview, save/reopen, export, MSC install and runtime
execution. No OS-only compiler, GUI-local executor or hand-edited egg is an
integration success. Record the source commit and built artifact hash together.

The same project supplies the hardware example, GUI usability example and automated
integration coverage. New focused fixtures remain acceptable for malformed content,
fault injection and boundary tests, but run automatically instead of becoming manual
button sequences for the user. Do not replace this project with unrelated boxes.

## First Increment: Input and Hunger

The following records the original incremental design, not the current fixture's
complete feature list. Conditional machine entry remains a future extension.

One Pet scene, one logic workspace, two visibly named machine groups:

| Machine | States and responsibilities |
| --- | --- |
| Input | Menu selection; receives normal controls; sends Feed to Hunger |
| Hunger | Full and Hungry; receives Feed and Check; owns hunger data and appearance |

Initial pet is Full. The authored Input Feed action sends an addressed event; it
does not forcibly set Hunger's state or variable. Hungry + Feed becomes Full.
Full + Feed is no change in this initial game. Input stays interactive in either
case. No Feeding wait state, food rejection dialogue or response protocol yet.

A scene timer's independent handler restarts that timer and sends Check to Hunger.
For Full + Check, a weighted choice has 50% become Hungry, otherwise no change.
Hungry + Check does nothing. Future checks continue in all cases. The interval is
authored content, not a firmware constant; automated tests advance virtual time.
Do not ask the user to wait a particular interval or hope for a random outcome.

Hunger's explicit entry path establishes its initial state from the chosen initial
or retained hunger value. The variable has Hunger as its only writer in this scene.
Input may read status but changes it through Feed. State and variable updates commit
together. No hidden active-state persistence is introduced.

## Presentation and Usability

- Show an actual pet sprite and a labelled Full/Hungry status, not anonymous boxes.
- Show the selected Feed menu command and its real control binding on screen.
- If a development status area is used, label the latest check/outcome and intended
  behavior. Counters are diagnostics, not unexplained gameplay graphics.
- User observation is: feeding a hungry pet makes it full while the menu remains
  usable; a scheduled check can change hunger without navigating the menu.
- Use existing system-font text, assets and state-driven visibility where possible.
  A variable text-binding feature is not implicitly required by this milestone.
- Use existing audio only where it communicates an action/outcome. No placeholder
  noise or requirement to infer internal state from a tone.

Studio and OS use the same source project. GUI owns its author-facing construction
and visual refinement; backend owns source validation, semantics, budgets and export.
Agree a single canonical project path when the shared model is available; do not
create competing GUI and OS versions with similar names.

## Automated Acceptance

| Check | Required result |
| --- | --- |
| Feed while Hungry | Hunger becomes Full; Input's state/selection remains usable |
| Feed while Full | No state re-entry or unwanted repeated effects |
| Scheduled Full check, forced transition draw | Becomes Hungry without button input |
| Scheduled Full check, forced remainder draw | Remains Full; next check still scheduled |
| Check while Hungry | Remains Hungry; next check still scheduled |
| Menu selection changes | Hunger state and independent deadline unchanged |
| One schedule, explicit multiple sends | Declared recipients and authored order only |
| Independent schedules | Each retains its own deadline and owning activation |
| Variable/property written by another machine | Shared validation reports both writers |
| Unknown recipient or cross-machine transition wire | Source/build rejection |
| Declared event unhandled in the active state | Consumed; no hidden wait or retry |
| State exit/cancel/restart | Obsolete state-timer delivery invalidated |
| Scene exit | Old machines/schedules/messages stop; retained data stays available |
| Shell pause/resume | No machine re-entry; relative timer remainder retained |
| Admission failure | No partial variables/state/random advancement/cues/messages |
| Full queue or excessive immediate event chain | Reported bounded rejection; no lockup |
| Save/reopen/undo/redo | IDs, ownership, graph order and separate layout retained |
| Normal public build | Deterministic supported bytes; correct capabilities and budgets |

Weighted boundary cases and seeds must be reproducible, not statistical pass/fail
tests. Run the same semantic cases in shared preview and native firmware tests.
Use labelled FAIL reasons and report the triggering event, recipient and prior state.

Hardware checks cover actual pixels, controls, audible effects where used, and
low-power scheduling. Use a bounded owner-routed GDB test request only where hardware
automation is needed; no peripheral calls from GDB or hidden debug polling. Debug
modifications that prevent sleep cannot serve as measured low-power evidence.

## Delivery Sequence

The original sequence below has reached public-build closure, including Mood and
Hygiene. Hardware observations apply to the matching internal artifact; public
Studio bytes were independently verified identical. General multi-scene lifecycle
acceptance rows above remain targets, not claims of current machine export support.

1. Shared source/service/preview: named machines, addressed events, writer checks,
   timer targeting and weighted choice. Retain explicit unsupported runtime/export
   status until those implementations are delivered. GUI builds the one Pet project.
2. Bounded native runtime and versioned encoding: identical semantics, automated
   rollback/capacity/replay tests; old single-machine fixture regressions unchanged.
3. HW6 execution: use that project, confirm event-driven changes and responsive
   input, independent schedules and sleep behavior. Promote only tested subsets.
4. Public Studio export/install closure: record source and egg identity and evidence.
5. Extend the same project with Mood and Cleanliness, not separate replacement demos.

Mood extension follows the user's diagram: Happy checks have 10% become Bored;
Bored checks have 25% become Sad; Play returns Bored/Sad to Happy. Cleanliness:
Clean checks have 25% become Dirty; Clean returns Dirty to Clean. Unassigned
probabilities mean no change. Balance/cadences are authored game decisions.

Read-only machine-state inspection for presentation is implemented through selectors.
Deferred: cross-machine acceptance/rejection dialogues, request/response waits,
persistent saves, background machines in inactive scenes, full scene resume and
parallel runtime threads.

## Recommended Next Bring-Up Targets

This is a proposed order, not new capability advertisement or approved semantics.

1. Capacity headroom for the same pet: the existing four-machine example consumes
   all eight states and fifteen of sixteen routes. Measure native structure/RAM
   and admission costs before choosing larger bounds. Expand enough for a useful
   care interaction, rather than blindly increasing every limit. Keep GUI budgets,
   source validation, encoding and firmware bounds consistent.
2. One complete care interaction: grow this project with a Feed interaction that
   keeps other machines independent, uses addressed events and communicates the
   outcome through animation/SFX. Prove current timer/event semantics first; define
   explicit completion/reply semantics only if the authored flow requires them.
   No pet-specific runtime branches or implicit animation-completion behavior.
3. Machine scene replacement and conditional entry together: a second meaningful
   scene should preserve retained package data, discard old scene execution, and
   initialize fresh machines from that data. Keep shell Resume distinct from scene
   entry. Old timers/messages must not reach the destination. Do not introduce
   remembered-state storage as a shortcut or run inactive-scene machines.
4. Calendar delivery to machine handlers: integrate existing local-time scheduling
   with addressed events, including unset time, clock edits, overdue shell-resume
   delivery and STOP2 wake. Use one visible time-of-day pet behavior; no polling.

GUI can improve the existing workspace, ownership diagnostics, addressed-event
connections, selectors and deterministic preview while OS measures capacity.
Do not wait for these later targets to finish API 58 editor integration, and do
not expose their unsupported controls ahead of shared capabilities.

Optimization remains periodic and evidence-led. Investigate perceptible lag and
energy regressions; do not stall feature completion chasing a few milliseconds
without presenting cost/benefit or alternative priorities.
