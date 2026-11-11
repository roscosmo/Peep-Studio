# Machine startup and participation - API122

Status: implemented for host authoring and preview. Device export is explicitly
blocked for this opt-in contract. Existing API120-compatible projects, including
the canonical pet and dungeon, retain their source, execution and export behaviour.
This is a bounded increment of [[Authoring_Foundations_Contract]], not the complete
planned authoring_v2 execution model.

## Create from the public service

Call `project.create` with `path` and `execution_semantics: "machine_startup_v1"`.
This selects `authoring_mode: "incremental_v1"`. An incompatible authoring mode is
rejected. Default creation supplies one Scene `main`, one machine `main` and one
State `start`. Egg entry points to the Scene; the machine entry points to start.
A custom initial_scene_id still works. `create_initial_scene:false` creates an
unfinished empty project which can be saved but cannot Run yet.

Omitting execution_semantics keeps previous creation behaviour. Existing projects
are not upgraded on load, edit, normalization or Save. The legacy pin operation
cannot switch between contracts. No migration command is provided yet.

## Authoring connections

For this contract, Scene `entry_state` remains null. Studio displays Egg -> Scene,
then one initial-State connection per participating machine. There is no primary
machine and no required Scene -> State connection. The initial machine and State
are ordinary editable content, not permanent entry anchors.

Use `project.apply_commands` with the current project_revision and this command:

```json
{
  "kind": "scene.machine.set_entry",
  "scene_id": "main",
  "machine_id": "main",
  "state_id": "start"
}
```

The State must exist and belong to that machine. `state_id:null` disconnects the
machine without deleting its States, handlers, flows, input bindings or timers.
Use existing `state.add` and `scene.machine.set` operations to create or change
membership, then set_entry to connect. `scene.machine.remove` can replace the
original starter using the existing explicit removal rules. No replacement entry
is selected automatically. `state.set_entry` is rejected for this new contract;
it retains its old meaning for legacy projects. Deleting a machine's entry State
clears that entry through the existing reversible State deletion operation.

All changes use normal atomic command batches, revision checks, undo/redo and
explicit Save. Preview projection never modifies saved source. The command schema
is `schemas/authoring/incremental-commands-v1.schema.json`.

## Participation and Strict Run

A machine with a non-null valid entry participates; one with null entry is inactive.
At least one participating machine is required in each executable Scene. Participating
machines start at their own entries, with existing retain_state behaviour preserved
when explicitly authored. Changing one entry never changes another machine's entry.

Inactive machines contribute no preview input subscriptions, timer subscriptions or
handlers. Their unfinished logic remains saveable. Uncalled ordinary flowcharts are
excluded from execution admission. Active logic referring to an inactive machine
blocks Run; it is not silently skipped or retargeted. Diagnostics identify the
reference, including MACHINE_TARGET_INACTIVE where applicable.

This is not full graph reachability: all Scenes and all States owned by connected
machines are still checked. Shared behavior instances retain their existing explicit
activation semantics. Scene components, visuals, world entities, maps, variable
ownership and bindings are preserved; disabling a machine does not hide its artwork
or transfer its ownership. References from those components may require the machine
to remain connected. Full reachable-only Strict Run comes in a later increment.
There is no Draft Run, partial transaction execution or stepping/debugger addition.

## Preview and compatibility

Preview reports each participating machine's State through `machines`. Scene snapshot
`state_id` and `state_index` are null; Scene display_name names the Scene. Use
`scene_elapsed_ms` for Scene time and each machine's elapsed_ms for its State time.
The legacy transport needs a private neutral entry record, but that record owns no
machine or actions, is never saved, and is not a selectable authored State.

Response semantics remain API120-compatible: destination-before-actions, existing
flow restrictions, bounded queued delivery and transactional rollback. Terminal-time
State changes, typed flow parameters/exits, shared-handler precedence and the full
authoring_v2 model are NOT enabled by machine_startup_v1.

Device readiness and public build reject this contract with
MACHINE_STARTUP_DEVICE_UNAVAILABLE. Firmware and package formats are unchanged.
Existing legacy export remains governed by its existing profile/readiness checks.

## Discovery and acceptance

`service.hello.execution_semantics.supported_values` includes machine_startup_v1.
Its contracts row publishes creation parameters, entry command/schema, null-entry
participation, Scene snapshot semantics, preserved ordering and device_export:false.
Project document responses include machine_participation keyed by Scene ID, listing
machine_id, initial_state and connected/inactive participation. This report is not
source data. Global incomplete_preview remains false.

Tests construct projects through public commands and cover starter preview; replacing
and disconnecting entries; inactive unfinished routes and flows; timer and input
subscription removal; active-to-inactive diagnostics; stale/invalid atomic edits;
undo/redo and save/reopen; preserved maps/objects; and map/non-map preview. The API120
fixture compares canonical pet/dungeon source, preview and compiled egg identities.
These are host tests, not new hardware qualification. The existing map-preview
profile still requires world references (the map test places an entity); adding
only a map without entities/references does not establish runnable map preview.

## Private installed qualification connection (2026-11-10)

`installed_startup.prepare` now reuses the strict host participation projection:
connected machines keep their own initial States; disconnected machines, their
owned States/routes and input/timer subscriptions are omitted from the private
executable copy. Active references to disconnected owners fail with original
source-path diagnostics. Maps, entities, artwork and authored source remain intact.
An all-disconnected Scene still cannot execute. This is not Draft Run.

The existing native runtime already initializes every included machine from its
own entry. MPR1/SCN1 still require one concrete State for presentation bookkeeping;
the private copy uses the first connected machine's entry for that field. It is
not a primary-machine execution rule, does not initialize the other machines and
is never saved or offered as a separate Scene-entry choice. Multi-machine visuals
use the complete State vector. The preview's neutral record is unchanged.

Private ordinary-package qualification opts in with
`encode_machine_package(..., _machine_startup=True)`. Map inspection uses
`build_startup_inspection_egg(..., scoped=...)`, projecting participation before
world bindings, instance indexes and scope masks are compiled. Neither entry is
a public export operation. Terminal-order source is explicitly refused by the
ordinary container until its complete response-program compiler is connected;
this prevents silently interpreting new source using legacy route order.

Qualification covers source preservation, disabled unfinished logic/subscriptions,
active-to-inactive reference errors, changed per-machine entries, byte identity
with the equivalent legacy executable, real package admission, and scoped dungeon
startup with RSB1 response association. These are native software tests, not
hardware qualification. Public readiness/discovery remain preview-only for the
new source contracts until the remaining export semantics are connected.
