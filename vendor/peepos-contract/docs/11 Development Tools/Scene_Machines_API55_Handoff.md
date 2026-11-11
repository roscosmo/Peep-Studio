# Scene Machines: API 55

Current export boundary: [[Scene_Machines_API58_Export_Handoff]]. API 58 admits
the restricted single-scene development subset. API 55 false flags below are history.

Status: shared source editing and host preview implemented in API 55. Internal
single-scene firmware/encoding now supports the four-machine pet bench, with
hardware-observed care actions, scheduled minute wakes, shell preservation and
reset behavior. Public machine runtime/export advertisement remains false.
This is part of [[Virtual_Pet_Vertical_Slice]], under [[Scene_Owned_Machines_Design]].
Existing projects remain unchanged unless explicitly opted in.

## Checkout and Source Handoff

API 54 does not contain this interface. API 55 first landed in commit
`c4a829e3dcd25506ee118a9b6c23b77a21d9ad77`. Include the later preview projection
limit correction in `bc4c4eb` when integrating the four-machine fixture; the
initial two-machine tests did not exercise its 20 projected bindings. OS HEAD
at this handoff is `28d054f` (also includes the START recovery firmware fix).
Integrate the shared backend normally and confirm `service.hello` reports
`service_api_version=55`; changing a frontend version label is insufficient.

Generate the hardware-tested authored source from the OS repository root:

```powershell
python tools/authoring/build_pet_machines_fixture.py
```

Open/copy `G:\PEEPSHOW\build\machine_pet_bench\pet.peepproj` through the normal
project workflow. It contains `project.json`, `scenes/pet.state.json`,
`assets/catalog.json` and `assets/pet.png`. The generated directory is ignored;
the committed generator is the reproducible source. Studio should keep its
adaptation in its own examples directory, not edit this disposable output.
See [[Scene_Machines_Pet_Bench]] for controls and probabilities. The internal egg
builder is an OS bench tool, not a Studio export workaround.

The source has Input, Mood, Hunger and Hygiene machines with eight total states
and fifteen routes. Use separate owned objects for state animations/indicators;
do not introduce competing writers for one pet-body animation. Preserve the
addressed event and timer semantics while improving presentation.

## GUI Integration

- Read `service.hello.scene_machines` and per-scene `scene_machines` capabilities.
- `host_editing=true`, `host_preview=true`, `runtime=false`, `export=false`.
- `project.build_package` reports `SCENE_MACHINES_EXPORT_UNSUPPORTED` for the
  whole project. The ordinary V2 development builder also rejects machine source;
  the dedicated internal machine bench encoder is not a public export capability.
- Use the existing scene logic workspace, with named machine groups.
- Transition wires stay inside a group. Draw `send_event` connections distinctly:
  the sender does not leave its state unless it also has a target.
- Show weighted remainder as "Otherwise: no change", not a self-transition.
- Use normal `project.apply_commands`, undo/redo, save/reopen and preview calls.
  No Studio-owned executor, timer or compiler is needed.

The first entry subset is a declared initial state for each machine. Conditional
machine-entry graphs are not supported yet. Per-scene `entry_graph` is null and
`scene_entry_modes=["fresh_machine_states"]` for opted-in scenes. Existing
single-machine entry graphs remain supported as before.

Please use the four-machine source above for the canonical Studio pet project.
Do not replace older fixtures or bypass public export blocking. The current OS
hardware subset is a single scene; preview scene replacement/calendar behavior
below must not be interpreted as new hardware validation.

## Commands and Source

`scene.machines.set` takes `scene_id` and a complete `machine_logic` document.
Updating a machine, event name, route, writer or group position replaces this
document atomically, with project revision checks and undo/redo. IDs are stable;
display names are not references. `scene.machines.clear` takes `scene_id`.
Batch legacy route/handler removal and model installation together. Conversely,
batch clear with any necessary replacement legacy handlers. Nothing is silently
migrated, deleted or inferred from disconnected states.

The scene retains normal objects, states, variables, input actions, event bindings,
policies and exits. Project `variable_model=scoped_v1` is required. Scene `routes`
and `event_handlers` must be empty and `entry_graph` absent with `machine_logic`.

| Model Field | Meaning |
| --- | --- |
| `model` | `scene_machines_v1` |
| `seed` | Integer 1..4294967295, initialized on fresh scene entry |
| `machines` | 1..4 machine declarations |
| `events` | Up to 16 `{event_id, display_name}` named events, no payloads |
| `input_receivers` | Every input action ID mapped to one machine ID |
| `timer_receivers` | Every event binding ID mapped to one machine, or null for a scene-level schedule handler |
| `routes` | Up to 16 ordered receiver routes |
| `layout` | Optional machine-ID keyed `{x,y}`, integers -100000..100000 |

Each machine declares `machine_id`, `display_name`, `states` (scene state IDs),
`entry_state`, `variable_writes` and `object_writes`. Every state belongs to exactly
one machine. Scene `entry_state` must be the entry of its owning machine; it selects
only the compatibility summary in preview, not which machines run. Initial states
become active together. Machine array order and layout never affect execution.

Writer declarations:

```json
{
  "variable_writes": [{"scope":"package","variable_ref":"hunger"}],
  "object_writes": [{"object_ref":"pet_hungry","properties":["visible"]}]
}
```

Reads need no ownership. Unwritten variables may remain read-only. Each written
variable/property has one owner in that scene, including overrides and underlying
object actions. Properties are `x`, `y`, `visible`, `visual_ref`. Changing or deleting
references must leave the whole project valid; otherwise the batch is rejected.

## Routes

Routes require `route_id`, `machine_ref`, `event_ref`, `from_states`, `guards`.
Input/timer events use existing binding IDs; named events use IDs from `events`.
These namespaces cannot overlap. Machine routes require states from their machine.
Scene-level schedule routes use `machine_ref=null` and `from_states=[]`; each such
schedule requires exactly one handler. A state timer must name a machine.

Ordinary routes have `actions`, optionally `target_state`, or a declared exit
(`target_scene` plus `scene_exit_ref`). No target means no state re-entry. An explicit
target equal to the current state is a real self-transition. Guards select the
first applicable route before any random draw. Existing ordered actions retain
shared semantics; the new action is:

```json
{"kind":"send_event","machine_ref":"hunger","event_ref":"feed"}
```

Sending never blocks or transfers control. Unknown references are errors;
declared but unhandled events are consumed unchanged. Scene-level handlers can
manage timers and send events, but cannot write machine data/presentation. Scene
exits remain SFX-only and replace all scene machines.

A weighted route replaces actions/target with `outcomes`:

```json
{
  "route_id":"full_check", "machine_ref":"hunger", "event_ref":"check",
  "from_states":["full"], "guards":[],
  "outcomes":[{"weight":50,"actions":[],"target_state":"hungry"}]
}
```

There are 1..8 outcomes, each with integer `weight` 1..100, `actions`, optional
same-machine `target_state`. Sum <=100. Remainder means no actions/re-entry/reset.
Outcomes have no guards or scene exit in this increment. A selected targetless
outcome can perform actions; that differs from the empty remainder.

For periodic pet checks, use an unconditional scene timer handler with ordered
`restart_timer` followed by `send_event(Check)`. A receiver's guard/random result
then cannot stop subsequent checks. Shared schedules use ordered explicit sends;
independent timers work the same way.

## Execution and Bounds

Preview calls establish external ordering. Each input or due timer drains its
addressed FIFO before the next external event. `preview_advance` orders simultaneous
deadlines by compiled binding index (stable binding order). No background polling.

- Queue 32; at most 64 events per external chain. Immediate send cycles are
  conservatively rejected, including conditional cycles.
- Existing 64-state, 32-combined-variable, eight-guard/action limits still apply,
  along with existing timer/calendar configuration limits.
- Host projection additionally allows <=32 total inputs, authored event bindings
  and lowered route outcomes. `MACHINE_BUDGET` rejects overflow. These are not
  promised firmware RAM limits. Private `machine.N.M` bindings are removed from
  scheduling and cannot be controlled by authored timer actions or exported.
- Updated 2026-09-23: one external event and its immediate addressed FIFO form
  one transaction. Later receivers see earlier staged writes. Display admission,
  outgoing capacity or receiver failure rolls back the whole chain. No hidden retry.
  Only the settled display and ordered cues are published; physical output failure
  afterwards is not reversible. The audio batch allows eight cues per chain.
  Discovery reports `transaction_boundary=external_event_chain` and
  `maximum_chain_audio_cues=8`; runtime/export are still false.
- Consumed one-shot expiry is not retried after rejection; a rejected restart
  does not take effect. Preview reports failures explicitly.
- Shell-exit actions with pending/emitted messages are rejected before commit.
  Successful shell exit preserves relative timers. Scene replacement invalidates
  old queued messages and schedules; destination machines initialize afresh.
- Shell suspension preserves machine state and relative time; calendar time
  continues and overdue delivery waits for resume. This is not HW6 validation.

PRNG `xorshift32_reject100_v1`: unsigned 32-bit state, shifts left13/right17/left5,
truncating left shifts. Reject samples >4294967200, at most 16 draws per sample.
Map accepted nonzero `s` to `(s-1)%100`. Seed 1 yields 68,88,60,94,32. Fresh scene
uses authored seed; local transitions/resume do not reseed. Weighted remainder
commits PRNG advancement, rejected transactions do not. Native/firmware must match
before export support is advertised.

## Results and Tests

Snapshots retain existing scene/object/variable/framebuffer fields and add:

- `machines`: ID/name, active state ID, activation count, elapsed milliseconds.
- `machine_execution.seed`: committed PRNG state.
- `machine_execution.trace`: last external chain, addressed events, result,
  route ID and sampled percentage where relevant.
  Earlier private results discarded by rejection are labelled `rolled_back`, not
  `applied`; their sampled percentages did not advance committed PRNG state.
- `machine_execution.rejection`: reason or null for the last chain.

Machine positions persist; state positions use existing layout commands. Machine
route rails/token layout is not advertised (`route_layout=false`). No new preview
operation is needed. Automated tests use public commands, virtual time, controlled
seeds, failure injection and save/reopen:

`python -m unittest discover -s tools/authoring/tests -p test_scene_machines.py`

Tests are logic/presentation checks, not physical pixels or measured-current proof.
