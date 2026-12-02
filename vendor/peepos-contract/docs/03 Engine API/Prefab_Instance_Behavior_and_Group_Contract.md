# Prefab, Placed Instance, Behavior and Group Contract

API162 makes the reusable-object authoring model and its timer support explicit.
This document is authoritative for author-facing terminology. Existing backend
field and command names remain compatible; they are transport names, not labels
Studio should invent for authors.

## Author-facing terms

| Term | Meaning | Owns |
|---|---|---|
| **Prefab** | A complete reusable authored object definition. | Artwork bindings, collision contract, declared properties, Behavior, timer declarations and binding defaults. |
| **Placed object** or **instance** | One placement of a Prefab in a Scene. | Position, current State, property values, visual/runtime overrides and live timer state. |
| **Behavior** | The reusable event/condition/action/State logic inside a Prefab. | Logic only; it does not turn a gameplay Group into an object definition. |
| **Group** | Scene-local membership used by gameplay operations. | Targeting, messaging, aggregation and ordered-turn membership only. |

A Group does **not** own artwork, collision, properties, Behavior or timers.
Selecting a Group may show its members, but it must not masquerade as the
Prefab editor. Several Prefabs may contribute instances to one Group, and one
Prefab's instances may belong to different Groups.

## Public source mapping

The compatibility source names map to the author-facing model as follows:

| Public source | Author-facing meaning |
|---|---|
| `machine_logic.instance_behaviors.behaviors[]` | Scene-local Prefab definitions |
| `project.behavior_definitions[]` | Project-level linked Prefab definitions |
| `machine_logic.instance_behaviors.instances[]` | Placed objects / instances |
| `behaviors[].machine_logic` | The Prefab's Behavior |
| `behaviors[].timers[]` | Shared timer declarations; never shared live deadlines |
| `machine_logic.gameplay_groups` | Separate gameplay Group membership |

The existing `project.behavior.*` and `scene.behavior.*` command names remain
for source compatibility. Studio should present them as Prefab definition and
Prefab link operations. New timer-specific commands deliberately use `prefab`.

## Prefab timers

API162 source version 4 adds fixed, one-shot, action-started timers to Prefabs.
Each placed instance receives independent timer state when its Scene is
prepared. Duplicating a configured placed object therefore copies the Prefab
reference and defaults but creates fresh State, properties and timers.

Timer declaration:

```json
{
  "binding_id": "open_pit",
  "event_type": "time.scene_elapsed",
  "configuration": {
    "delay_ms": 500,
    "start_policy": "action"
  }
}
```

The Prefab's `machine_logic.timer_receivers` explicitly maps the timer ID to
its one local machine. A route using the same `event_ref` handles expiry.

Supported controls are ordinary response actions:

- `start_timer`: arm only when currently unarmed.
- `restart_timer`: arm from the action time even when already armed.
- `cancel_timer`: disarm.

Controls may appear in a route response or inside a bounded callable flow used
by that Behavior. A callable flow may control a timer but cannot wait for it;
expiry starts a later addressed response.

Limits and deferred forms:

- At most 16 timer declarations per Prefab.
- Delay is an integer from 10 through 86,400,000 ms.
- Periodic, random-delay, state-entry and calendar Prefab timers are not part of
  source version 4. Their ordinary-machine support does not imply Prefab support.
- A Scene with no Prefab timers reserves zero timer-array and timer-journal
  storage for this facility. Scenes with timers are sized from authored content.

## Ordering, lifecycle and transactions

- Expiry uses the existing Scene deadline scheduler; it adds no polling loop,
  RTOS timer or thread.
- At the same deadline, an ordinary Scene timer is delivered first. Prefab
  expiries then use placed-instance order and local timer declaration order.
- The one-shot is consumed as part of its expiry response transaction. Failure
  anywhere in the whole response chain rolls back the expiry consumption,
  timer controls, State/property writes, sends and effects together.
- Pause Menu and shell suspension freeze the remaining duration. Resume does
  not replay elapsed wall time or create a backlog.
- Preview's private behavior evaluators contribute authored timer bindings only.
  Copies of Scene movement used during response transactions do not create extra
  completion roots. The Scene owns animation pause state and final-frame receipts;
  a copied animation deadline must neither fire as a Prefab timer nor hide a
  later authored timer. This is a scheduling correction, not a new timer type.
- Scene restart or recreation resets each instance's timer state. Ordinary
  pause/resume preserves it.
- Removing an instance removes its live timer state. Editing a shared Prefab
  declaration affects every linked placement on the next preparation, without
  sharing their deadlines.

## Public editing operations

All operations use `project.apply_commands`, normal project revision checks,
one atomic transaction, undo/redo and explicit Save:

- `project.prefab.timer.set`
- `project.prefab.timer.remove`
- `scene.prefab.timer.set`
- `scene.prefab.timer.remove`

Project operations edit `project.behavior_definitions[]`; Scene operations edit
a local Prefab in `machine_logic.instance_behaviors.behaviors[]`. A linked
Prefab must be edited through the project operation. Adding the first timer
upgrades each affected source envelope from version 3 to version 4 without
changing instance identity, artwork, collision, properties, Groups or unrelated
logic. Removing the last timer does not silently downgrade the envelope.

Schemas:

- `schemas/authoring/instance-behaviors-v4.schema.json`
- `schemas/authoring/behavior-library-v1.schema.json`
- `schemas/authoring/behavior-library-command-v1.schema.json`

Discovery:

- `scene_machines.instance_behaviors.authoring_model`
- `scene_machines.instance_behaviors.timers`
- `execution_semantics.contracts.terminal_order_v1.behavior_library.authoring_terms`
- `execution_semantics.contracts.terminal_order_v1.behavior_library.timer_editing`
- `target_authoring.actions.prefab_timers`

Studio should use these fields to label and gate controls. It must not infer
Prefab ownership from Group membership or expose periodic/random timer options
for a version-4 Prefab.

## Support status

| Surface | API162 status |
|---|---|
| Authoring and Save | Supported through public commands and schemas |
| Undo/redo and save/reopen | Supported |
| Strict preview | Supported, including independent placements and callable-flow controls |
| Package export | Supported through the existing installed instance path |
| Installed device execution | Implemented and native-tested |
| Hardware qualification | Trap subset confirmed on HW6 on 2026-11-29; scope below |

The user confirmed warning SFX followed by STOP2, a timed wake for opening/fall
animation and audio, visible Player fall playback above the pit, fall SFX/VFX
when entering an already-open pit, and trap reset on reboot. Short START shell
entry freezes the armed relative timer; returning continues its remaining
delay. Shell entry also pauses animation and returning resumes it.
See [[Prefab_Timer_Trap_Hardware_Fixture]] for the fixture and evidence limits.
This does not claim hardware coverage of every Start/Restart/Cancel sequence,
simultaneous expiry, two-instance timing combination or an authored pause menu.
It is not calendar/RTC-schedule qualification: these are relative Scene timers.

Actual API164 Edge/Pyodide worker qualification also confirms a Prefab timer can
stop at the debugger's timer breakpoint before its expiry response, then commit
once while the other placement remains untouched. See
[[Preview_Debugger_Foundation]] for the Pause next protocol and artifact identity.

## Acceptance workflow

1. Create one trap Prefab with a fixed action-started timer and expiry response.
2. Place two instances from the same Prefab.
3. Arm the first, advance half the delay, then arm the second.
4. Verify the first expires while the second remains armed, then the second
   expires independently.
5. Verify callable-flow Start/Restart/Cancel, transaction rollback, deterministic
   simultaneous expiry, pause/shell freeze and Scene-restart reset.
6. Undo/redo the authored timer edit, Save, reopen and build.
7. Confirm a timer-free Scene reserves no Prefab timer storage.
