# Peep Studio Project And Authoring Architecture

Status: authoring overview reconciled with API 61 and agreed design direction,
2026-09-27. This replaces the original conceptual ODT as the current GUI handoff.
The ODT remains unmodified historical design input.

This document describes the intended author experience. It does not define new
schema fields, service commands, runtime behavior or export permissions.
[[Authority_and_Invariants]] and the specific implementation contracts govern
execution. Live capability discovery and whole-project build readiness determine
which features the selected target supports. Report disagreements to OS rather
than implementing a Studio-only compiler, scheduler or execution workaround.

Read alongside [[Authoring_Logic_Evolution]], [[Callable_Flowcharts_Contract]]
and [[Studio_Callable_Flowcharts_API61]].

## 1. Design Objective

Expose a small set of device-reproducible primitives rather than prescribing one
correct way to build a game. Equivalent behavior can use different combinations
of states, variables, conditions, timers, flowcharts and actions.

- Teach the primitives, not one recipe.
- Preserve equivalent authored constructions; do not silently rewrite them.
- Keep causality visible from event through conditions and actions to output.
- Apply the target's ownership, deterministic execution and resource limits.
- Build examples from the same public primitives exposed to authors.

The basic virtual pet is the current vertical slice. It provides meaningful
examples and regression tests, not pet-specific engine behavior.

## 2. Project Model

Scenes separate substantially different logic contexts. Each scene has one Logic
workspace plus views of its timers, variables and objects. Package variables can
retain values across scenes without keeping outgoing scene logic running.

```text
Package
  Package Variables
  Scenes
    Pet
      Logic: Machines and Flowcharts
      Timers
      Scene Variables
      Objects
    Status
      Logic, Timers, Scene Variables, Objects
    Minigame
      Logic, Timers, Scene Variables, Objects
```

This is the intended project organization, not a claim that every combination is
exportable today. API 61 parallel-machine packages support one scene. Older V2
state-scene packages have separate multi-scene support; do not conflate them.
Multi-scene parallel-machine integration is upcoming OS work.

## 3. Primitive Semantics

| Primitive | Question | Role |
| --- | --- | --- |
| Machine | Which named state is this system in? | Stores its current state and handles events through transitions |
| Flowchart | Given the current conditions, which actions should run? | Executes a bounded stateless decision path when explicitly called |
| Timer | When should an event become due? | Supplies scheduled temporal events, not polled conditions |
| Variable | What value is stored? | Holds a typed mutable value with a defined lifetime and writer |
| Object | What can be presented or manipulated? | Holds scene presentation data controlled by logic |

Input and behavior machines are the same general primitive. Flowcharts are not
machines and cannot wait in a node or run independently. A debug setup menu is
authored content built from these primitives, not a new runtime primitive.

## 4. States And Variables Are Overlapping Tools

| Aspect | Machine state | Variable |
| --- | --- | --- |
| Meaning | Named situation or mode | Stored value |
| Change | Full to Hungry | Assign, add or reset a value |
| Examples | Open/Closed, Happy/Sad, Player/Enemy turn | Health points, gold, menu selection |
| Author choice | Bounded values may be represented as states | Finite choices may be represented as values |

Use a machine when its alternatives and transitions make the behavior clearer;
use a variable when the stored value is the important part. This is guidance,
not a required encoding. Current variable types are integer and boolean.
Object references, strings and other variable types are not implied by this model.

## 5. One Logic Workspace Per Scene

Machines and flowcharts coexist on one canvas. Their visual grouping must make
ownership and connections understandable without creating separate execution
workspaces. Timers, variables and objects have definition/reference views.

Distinguish these connections visibly:

- A state transition stays within its owning machine.
- An addressed event send requests another machine to handle an event.
- A flowchart call enters its decision path and returns to the next caller action.
- A timer reference identifies an event source, not a state-transition destination.

Sending Feed does not directly force Hunger into Full. Hunger's rules determine
whether it accepts food. Sends are queued, not synchronous calls: a chart called
immediately after sending Feed cannot assume Hunger has already processed it.
To inspect Hunger's resulting state, author the call in its receiving transition.

Drawing a connection between different node types must not invent a conversion
or transfer input ownership. Use only supported, explicitly typed relationships.

## 6. Machines And Transitions

An active machine is always in a state. A transition is an instantaneous logical
request, not a duration-bearing intermediate state. Feeding over time should be
an authored Feeding state followed by a later event, not a long-running transition.

For flowchart-enabled machines, execution is:

```text
Event -> Match source and conditions -> Select outcome
      -> Stage destination, if any -> Execute actions in order
      -> Complete bounded event chain -> Admit and publish atomically
```

A called chart sees the staged destination and preceding variable writes.
Rejected work does not publish a partial state or effects. This ordering must not
silently reinterpret older package versions; see [[Callable_Flowcharts_Contract]].

Supported input events and temporal events can drive the same machine. Availability
comes from the backend, not from treating a state as exclusively an input node.
Targetless handlers execute actions without state re-entry. An unhandled event,
false guard or unselected weighted remainder does not take a transition. An
explicit targeted self-transition is not interchangeable with a targetless action.

State-entry actions are not introduced by this design. Actions remain on authored
routes/handlers and flowchart paths. A deliberate input lock can be authored by
not handling that input in the current state; entering a flowchart never creates
an input lock or a persistent new execution state.

## 7. Timer Architecture

Timers are named event sources with stable references. Temporal forms and their
support must be distinguished:

| Form | Meaning | API 61 machine-package status |
| --- | --- | --- |
| Relative one-shot | One expiry after an elapsed duration | Supported within advertised scene/state lifetime rules |
| Explicit restart | An action establishes another deadline | Supported; not a fixed-cadence periodic guarantee |
| Fixed-cadence periodic | Repeated deadlines anchored to an original cadence | Agreed future increment |
| Local calendar schedule | An event at a local date/time rule | Supported elsewhere in V2, not yet in machine packages |

Timers remain one-shot unless authored behavior explicitly restarts them. For
future periodic mode, deadlines follow the original cadence rather than handler
completion; missed intervals produce one check and advance to the next future
cadence point, not an unbounded catch-up burst. See [[Authoring_Logic_Evolution]].

A shared marker does not broadcast an event to every connected machine. Use an
explicit receiving handler and ordered addressed sends for multi-machine checks.
Reference highlighting must not imply different delivery semantics.

Time-of-day predicates are evaluated when authored logic invokes them, not polled
continuously. Neither this statement nor a calendar UI grants unsupported machine
calendar actions. Future random deadlines should be chosen once when armed, not
rerolled while waiting.

## 8. Timer View And Visual Identity

The Timer view is a configuration and cross-reference view, not another freeform
logic workspace. Show the timer's name, form, lifetime, arming policy, configuration
and references. Make the receiving handler and subsequent event sends discoverable.

Shape can identify temporal form and colour can distinguish timer identities;
include names or other non-colour cues. Selecting a timer highlights its references.
Editing a definition updates its references, but must not silently change one-shot
repetition into periodic scheduling or change scope based on canvas placement.

## 9. Variables And Scope

Use one variable editor with name, type, initial value, scope, declared writer,
references and preview value. Scope and type are independent.

- Scene variables belong to the active scene lifecycle; fresh scene entry resets them.
- Package variables retain values across scenes within the game session.
- Shell pause/resume preserves both; restart/reset starts a fresh session.
- Retaining a variable does not retain a machine, timer or scene execution.
  The planned machine-level Retain State option separately remembers only that
  machine's state selection across scene changes.

The UI may phrase package scope as keeping a value across scenes, but the source
scope change must be explicit and use the shared backend. Do not infer it from
duplicate names or drag position. Retention is not nonvolatile saved-game storage.

Each variable or mutable object property has one declared writer within the scene.
Readers and callers can be numerous. A chart can own a write and be called by
several machines; those callers do not independently acquire its write permission.

## 10. Objects And Presentation

Sprites, runtime system-font text, boxes, lines and other supported objects belong
to the scene. Objects do not own authored behavior. Derive Used By references from
logic, rather than attaching a state icon to an object for every affecting state.
Selecting an object can highlight its writers, overrides and chart actions.

Appearance can be selected from machine states and variables through an explicitly
called flowchart. A value change, rendering pass, scene load or display restoration
does not automatically call it. Defaults must be valid before any call occurs.

For the supported visual selection, only the final accepted appearance publishes.
An unchanged clip preserves phase; a changed clip starts at frame one. Intermediate
selections inside an event chain do not become visible. Existing automatic
presentation selectors remain supported separately; do not silently migrate them
or give a selector and chart competing ownership of the same visual property.

## 11. Authoring Freedom: Menu Example

A menu may use Item 1, Item 2 and Item 3 states with input-driven transitions.
Alternatively, a Menu state can handle input by updating a selection variable and
explicitly invoking cursor-placement logic. Both remain valid if they satisfy the
shared contracts and target limits. Neither should be automatically rewritten.

Conditions and actions implement any wrapping or clamping behavior; the editor
must not invent hidden menu logic. Cross-scene remembered selection can use a
package variable or, once supported, the general machine-level Retain State
option. Neither requires a special remembered-menu execution mode.

## 12. Preview And Debugging

Use the shared preview backend, not a frontend execution model. The desired UI can:

- Highlight each active machine state and the last evaluated transition/chart path.
- Identify scheduled event delivery and show variable values.
- Highlight references when selecting a timer, variable or object.
- Explain rejected work using backend diagnostics without altering the authored graph.

Distinguish an evaluated path from accepted effects. A scheduled thread or received
event alone does not prove a rendered frame, audible cue or low-power behavior.
Direct preview-state overrides, arbitrary quick-start states or snapshot restore
require their own advertised backend support; they are not granted by this overview.

## 13. Authored Test Configurations

Prioritise an in-game debug setup menu made from ordinary variables, addressed
events and recipient transitions. For example, Set Unhealthy can ask the three
condition machines to establish their own states. Each recipient still owns its
rules; the menu does not acquire arbitrary cross-machine state assignment.

This establishes useful conditions, not an exact snapshot of queues, timer
deadlines, random-number state and animation phase. Full editor Scenarios/save-state
capture is deferred and is not a required project collection in this increment.

## 14. Lifecycle And Nested Machines

The agreed multi-scene direction includes an optional **Retain State** setting
on each machine. First activation follows its initialization path or default;
on a later scene visit, a retained machine restores its last committed state
without repeating that initialization. A non-retained machine starts fresh.
All outgoing scene logic stops; nothing runs in the background.

Scene variables reset and package variables persist. Timers and animations start
fresh under their activation rules; queued events are discarded. Retain State
does not preserve a scene snapshot or replay old transition actions. Restart
clears remembered selections; shell Resume preserves the running configuration
regardless of this setting. See [[Authoring_Logic_Evolution]] for the agreed cases
and [[Scene_Activation_Event_Contract]] for explicit presentation initialization.
API 62 adds preview/internal native support for that event, not state retention.
API 61 does not yet expose this option or multi-scene machine export.
This is not full scene resume.

Nested machines are agreed future direction, not advertised API 61 support:

| Parent event | Child behavior |
| --- | --- |
| Enter containing state | Start child fresh in its declared entry state |
| Leave containing state | Stop child and descendants; invalidate their old work |
| Re-enter containing state | Start fresh again |
| Send to inactive child | Do not execute the child |

Nesting requires an explicit activation relationship; visual enclosure alone is
not behavior. Parent and child remain the same machine primitive and communicate
through addressed events. Shell pause/resume preserves the configuration and is
not equivalent to leaving a parent state. Remembered children, event bubbling and
inherited transitions are deferred. Detailed timer/property handling must follow
the future implementation contract, not assumptions made by the editor.

## 15. Persistence Is Deferred

Do not implement a canonical save-state serializer, automatic flash checkpoints,
low-battery game restore or reboot restoration as prerequisites for this authoring
work. Reset currently means a fresh game session. Any future save/continue feature
needs its own explicit data, ownership, compatibility and storage contract.

The editable project retains source assets, names and layout metadata. An egg is
the compact executable package, not a complete project backup. Egg-to-project
conversion is a reference/recovery aid, not the preferred authoring workflow.

## 16. Validation And Availability

Studio uses shared commands, source validation, build issues, capability discovery
and export readiness. Check references, types, writer conflicts, supported event
forms, bounded execution and resource budgets. Report limitations without silently
dropping authored behavior or adding frontend scheduling/compiler workarounds.

API 61 callable flowcharts support the restricted single-scene machine profile.
[[Studio_Callable_Flowcharts_API61]] supplies exact bounds and the hardware-tested
reference artifact. Capability support does not make every project exportable;
whole-project readiness and runtime admission still apply.

The broader hierarchy in this document is direction, not permission to enable
multi-scene machines, periodic cadence, nesting, reference variables or snapshots.
No new runtime capability is introduced by publishing this overview.

## 17. Recommended Scene Hierarchy

```text
Scene
  Logic
    Machines: Input, Hunger, Mood, Hygiene
    Flowcharts: Choose Appearance
  Timers: Care Check
  Scene Variables: temporary scene values
  Objects: pet sprite, status labels, menu/cursor graphics
```

Show package variables at package level, with scene references available locally.
Nested machine visualization can extend the same Logic workspace once supported;
it does not require another independent logic editor.

## 18. Core Authoring Rule

Expose what PeepShow can execute without prescribing one way an author must think.
Keep semantics explicit and causality visible. Preserve the author's construction,
subject to the shared runtime contracts, ownership rules and advertised bounds.
When intent exceeds implementation, retain it as a clearly labelled design goal
and raise the backend requirement rather than inventing competing behavior.
