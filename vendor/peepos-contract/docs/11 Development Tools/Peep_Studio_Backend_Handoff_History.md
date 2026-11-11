# Peep Studio backend handoff history

Historical milestone record preserved from commit `7419d6e`. Status statements
apply to their original checkpoints and are not current capability guidance.
For API112 support, device limits and hardware evidence, read
[[Peep_Studio_Current_Backend_Handoff]], [[Studio_Authored_Map_Export]] and
[[Authored_Dungeon_Hardware_Acceptance]].

## Asset library / package selection — 2026-11-02

API110 discovery now additionally reports `asset_library`: up to 65,536 source
frames per sheet, `package_selection: authored_references`, and preservation of
unused source. Studio reads this limit instead of rejecting all sheets over 256
tiles. Restart the backend to discover the extension. Existing catalogs and
`asset.upsert` transactions remain the source of truth; no migration is required.

Public builds and preview retain referenced sprite frames, dependent animation
frames and audio cues/assets. Unused library content stays in the saved project.
Package audio capacity and reporting count selected content. See
[[Asset_Pipeline_and_Package_Tooling_Contract]] for the boundary. Device export
support is unchanged; in particular, general map export remains gated.

## Current review baseline — 2026-10-31

The final backend authoring audit is complete. [[Backend_Authoring_Completion_Status]]
separates the finished host scope from later device work.
[[Authoring_Workflow_Audit]] records the passing workflow checks and resolved
Build/Compatibility diagnostics defect. The backend is ready for the consolidated
GUI handoff when the user chooses; Studio usability acceptance remains separate.
[[Pet_Authoring_Review]] records the canonical pet
audit, public from-empty recipe and explicit preview-only response conversion;
the exportable canonical pet has not been silently replaced.

Start with [[Authorable_Dungeon_GUI_Review]]. It consolidates API110 into the
current authoring model, source/preview limits and bottom-up Studio acceptance
tasks. The increment notes below are history, not separate UI instructions to
implement cumulatively. The canonical Potion and Shield are now walk-on pickups;
their item identities connect to menu availability and quantity presentation.
GUI rollout still awaits the user's decision.

## API110 actor groups and behavior destinations — rollout remains held

[[Actor_Groups_and_Behavior_Destinations]] connects named actor visibility groups
and Self-relative checked movement to public edits and preview. The canonical
patrol now uses destination declarations rather than collision queries plus
pixel writes. Preserve one Turn -> clear/blocked decision -> actions/State ending;
do not display lowered query operands as extra authoring nodes. Group visibility
is a presentation control, not a gameplay suspension control. Public device
export remains unavailable. The final workflow audit has passed, including the
corrected structured device-refusal diagnostics. GUI rollout awaits the user.

## API109 ordinary response conditions — rollout remains held

Ordinary event responses now accept machine-State, time-availability and local
time-range conditions directly. See [[Behavior_Event_Response_Contract]] for
field shapes, queued State visibility, unknown-time policy, midnight wrapping and
the existing clock-reconciliation hook. Expose labelled decisions in the response,
not synthetic events or extra helper machines. Shared behavior conditions and
device export remain unchanged. [[Pet_Authoring_Review]] describes the explicit
conversion, now 43 responses and five reused helper flows, with the canonical
flashable pet preserved. No GUI rollout is requested at this checkpoint.

## API108 saved reusable objects — rollout remains held

[[Actor_Template_Contract]] defines Save, Place, Link existing, Apply setup,
explicit component-group overrides, Reset and Make independent. Discover these
under `scene_machines.actor_assembly.templates`. Captured templates include their
own visuals/properties/responses; placements require named external bindings and
retain independent state. Incoming turn policy stays visible ordinary logic.

The canonical public recipe saves Chest/Door/Patrol templates and links both
Patrol B placements without changing their expanded gameplay source. Templates
survive deletion of their original actor. Do not conflate shared definitions,
independent copies and inherited assemblies. Do not hide override boundaries or
require authors to construct template-local role IDs. This is host editing and
preview; device export is still unavailable. No GUI implementation is requested
by this checkpoint.

## API107 Chest and Door reuse

Select the Chest's Opened output to inspect/edit its own response: play its clip,
play sound, send Unlock to the chosen Door, Return. This replaces the canonical
Player-side Chest feedback handler in both rooms. Duplicating the Chest copies
that response and remaps its own visuals; external recipients remain explicit.
`scene.actor.output_response.set/remove` uses the common event-response grammar.
`scene.actor.set_bindings.solid_when` makes the copied Door's key/collision
condition editable without manually rebuilding occupancy. Inspection exposes
owned output responses, occupancy and incoming connections separately.

Show these responses on the placed object and trace their actual recipients.
Preview marks them `context: actor_output` with the authored instance/event and
branch path; the writer machine is ownership information, not a forwarding
machine to display or author. No extra States/machines are required for feedback.
Read [[Placed_Actor_Assembly_Contract]] for scope, copying and removal semantics.
Host preview covers independent pairs and transaction rollback; device export
and linked prefab inheritance remain unavailable. Existing source is not migrated.

The canonical construction now demonstrates complete actor reuse: in each room,
Patrol B is created from A with `scene.actor.duplicate` and explicit connection
copying. Its position is Scene-local and independently editable; the imported
map is unchanged and the former B marker is unbound. Use `project.actor.inspect`
for the actual entity/bindings rather than assuming imported marker identities.
This is an explicit reference-project rebuild using API106, with the same two
Patrols and turn order. It adds no migration, discovery grant or device support.

## API106 complete actor removal and dependency navigation

`scene.actor.remove` completes the place/edit/remove workflow. Inspection now
reports removable incoming connections and remaining source dependencies. Show
authors the affected sends/effects and require the explicit `remove_connections`
choice. Camera, other-actor target and other rule dependencies must be retargeted
first; the operation does not guess replacements or delete those rules.

Removal clears the actor's collision, visuals, bindings and instance together,
while preserving shared definitions/assets, imported markers and other Scenes.
Undo/reopen and the remaining gameplay are tested. Read the API106 section of
[[Placed_Actor_Assembly_Contract]] for fields and ordered repair/removal batches.
This remains host authoring/preview; no GUI rollout or device support is implied.

## API105 complete placed Patrol duplication

Read [[Placed_Actor_Assembly_Contract]]. Discover `scene_machines.actor_assembly`:
select a placed Patrol, duplicate its complete setup, choose a cell and edit its
target/output bindings. Shared behavior/assets stay shared; position, properties
and state are independent. `project.actor.inspect` exposes actual source members
and connections. Authors should not manually recreate collision or visual wiring.

Copying turn/loss connections is an explicit option. The operation adds ordinary
actions beside the source actions, preserving move-all then check-all ordering;
it creates no relay events. New placements belong to the selected Scene, so a
shared imported map and the other room are unchanged. Save/reopen, undo/redo and
host preview are covered. Assembly inheritance and device export are not enabled.
The checked-in reference game remains two Patrols; public-operation tests place
the third. GUI rollout remains the user's decision.

## API104 observed response paths in host preview

Both ordinary/shared `event_responses.preview_trace` discovery entries describe
`machine_execution.trace[].selected_response`. It identifies the saved handler,
originating State, selected nodes, decision ports and ending, including the
actual shared instance. Studio can locate the authored path without interpreting
generated routes or guessing from the resulting State. Rejoining branches and
Scene exits retain their original source identities.

This is observed selection, not per-action completion. Preserve the containing
record's applied/rejected/rolled-back result, honor preview/source revisions, and
keep static possible event connections distinct. Menu request selection also
does not prove menu lifecycle completion. The contract and output schema are in
[[Behavior_Event_Response_Contract]]. Existing gameplay/source and device export
availability are unchanged. No automatic GUI rollout is requested.

## API103 read inventory in ordinary game decisions

Discover `inventory.conditions`: **Inventory count -> item -> comparison ->
quantity**. The saved `inventory.compare` leaf works in ordinary event decisions,
callable flows and menu visibility/enabled conditions. It reads actual collected
counts; authors do not create shadow variables or forwarding events.

Use the existing response/flow/menu editing commands and normal branch actions
and endings. `project.inventory.inspect` now includes those authored conditions
with revision-relative Scene paths. Unknown items and referenced deletion reject
atomically. Shared behavior operands and presentation selectors are unchanged;
discovery identifies those limits. The canonical game is unchanged and device
export remains unavailable. Details: [[Inventory_and_Pickup_Contract]].

## API102 individual inventory editing and source connections

Inventory authoring can now begin with an empty catalog, followed by individual
item definitions. Discover `project.inventory.configure`,
`project.inventory.item.upsert/remove` and explicit `project.inventory.remove`
through `service.hello.inventory.command_schema`. Whole-catalog edits remain
available for existing clients, but ordinary item editing no longer needs them.

`project.inventory.inspect` reports the exact authored pickup, menu-entry and
quantity-object references for each item. Use it to expose the selected item's
connections and navigate to those objects. It is not a runtime event trace and
does not report live counts. Show invalid deletion at the remaining binding;
do not silently delete/rebind other source to make an edit pass.

The public from-empty recipe uses these commands and produces unchanged canonical
source. Read [[Inventory_and_Pickup_Contract]] for fields and atomic batch rules.
No new firmware/export support or GUI rollout is implied.

## API101 named items and placed pickups — host preview only

Read [[Inventory_and_Pickup_Contract]]. Author an item catalog, attach a Pickup to
a placed world object, choose its item/quantity/collector, then bind a menu entry
to the item. The menu does not infer identity from artwork. Equipment stays a
normal staged choice; Potion is display-only. No relay events or scratch
ownership variables are required. Quantities may drive ordinary text objects;
graphics and placement remain optional author choices.

Discover `inventory` and the V2 menu additions. Commands are
`project.inventory.set`, `scene.pickup.upsert/remove`, plus existing individual
menu entry/binding edits. Counts and consumed flags persist between rooms; the
dungeon explicitly resets them and `shield_equipped` on loss restart.
Source/undo/redo/negotiated host preview are supported. Device export, item
consumption, runtime spawning and general collections are not. Updating the
backend does not overwrite a user's existing project; reload the new canonical
source explicitly when the user chooses to review it.

## API100 individual menu object editing — rollout still held

`menu_component.object_editing` advertises public commands and their schema for
explicit ownership and individual graphic connections. Use ordinary object
placement, `scene.menu.scope.set`, and `scene.menu.binding.upsert/remove`.
Connecting one placed graphic no longer requires resubmitting the entire Menu.
The canonical recipe uses these operations and produces unchanged saved source.

Keep navigation, graphic placement and behavior inspectable as separate concerns.
A binding names the object's page, optional item and appearance states. It does
not create a navigation machine. Disconnecting removes page/item appearance
only; the graphic remains menu-owned and uses normal visibility on every page.
Deleting the graphic requires explicit binding removal, ownership update and
object deletion in one batch. Invalid references/writer scopes reject the whole
batch. See [[Menu_Component_Contract]] and [[Dungeon_Bottom_Up_Authoring]].
GUI rollout remains held; host authoring/preview support is not device support.

## API99 graphic menu choice bindings — rollout still held

Object presentation can bind `when_chosen` independently of `when_selected`.
Selected means cursor focus; chosen means the choice value matches the current
menu draft. It is not proof that gameplay has applied that value. The canonical
Equipment page uses a square for focus and an underline for the pending choice,
both ordinary Scene shapes. Authors choose their own artwork and layout.

Expose this as a choice's appearance binding in placement, without generating
States or event wiring. Discover `navigation_wrapper.appearance_overrides` and
`appearance_order`: base -> chosen -> selected -> disabled. Page/entry absence
hides the object. `when_chosen` requires a choice entry. Existing Confirm/Cancel,
owner application and shell interruption semantics remain unchanged. Read
[[Menu_Component_Contract]]. Source/host-preview only; no GUI rollout or device
qualification is implied.

## API98 consistent dungeon responses — rollout still held

The canonical source no longer mixes response handlers and legacy guarded routes.
Every ordinary/shared event uses the response grammar; simple handlers have no
decision node. Show event -> actions -> Stay/State, with Clear/Blocked branches
only where authored. Ordinary return nodes can now select a declared Scene exit,
including a restart destination. Shared behaviors continue to emit game-level
outputs rather than directly changing Scene.

Discover `terminal_kinds` separately for ordinary/shared contexts. A Scene ending
names `scene_exit_ref` and `target_scene`; create exits through the existing public
commands. Retargeting updates bound terminals; deletion refuses referenced exits.
Read [[Behavior_Event_Response_Contract]]. Do not infer device support from this
source change. The GUI rollout remains on hold for user review.

## API97 individual-response editing — rollout still held

Public `scene.response.set/remove` commands edit one ordinary or shared handler
without replacing the Scene machine graph. Both response capabilities advertise
the command schema and explicit legacy-conversion policy. The dungeon recipe
uses them for every patrol response, including an explicit adjacency decision,
and for all four ordinary Player movement inputs. Each Player input leads to its
own Clear/Blocked decision. Both branches face that input direction; only Clear
moves and calls Finish player turn. Keep that shared action flow inspectable;
do not inline its patrol sends into four copies or hide the collision branch.
Read [[Behavior_Event_Response_Contract]] and [[Dungeon_Bottom_Up_Authoring]].
Source edits and negotiated host preview are supported; no device qualification
or change to the user's decision to hold GUI integration is implied.

## API96 backend checkpoint — GUI rollout held

The current review is about composable logic, not fewer machines. Read
[[Composable_Logic_and_Menu_Design]], [[Behavior_Event_Response_Contract]] and
[[Menu_Component_Contract]]. Ordinary machines now expose the same response
grammar as shared behaviors: trigger -> decision -> labelled branches -> actions
-> State/Stay. V2 menus manage selection/hierarchy while normal screen-space
objects supply graphics/text, and explicit menu-owned machines supply custom
behavior. Conditional catalogs are supported; arbitrary runtime collections and
device export are not. V1 menus and guarded routes remain readable unchanged.

Do not derive editor layout from lowered routes or turn page navigation into a
generated State graph. Do not treat editor labels as mandatory rendered text.
Keep Open Menu visible at its game trigger and let authors place menu graphics
with ordinary object tools. This note records tested backend capabilities; the
user is holding the next GUI integration until the model reaches a steady state.

## Patrol event decisions, API95, 2026-10-30

Read [[Behavior_Event_Response_Contract]]. Each patrol direction now saves one
Turn handler with a real response graph: Is the next cell clear? -> Clear/Blocked
-> branch actions -> Stay/opposite State. This is new authored structure, not
labels applied to duplicated guarded handlers. Discover it at
`scene_machines.instance_behaviors.event_responses`. Use the response schema and
public `scene.machines.set` edits; do not display generated compiler routes.

Expose the condition, both labelled branches, branch actions and State endings
on the editable canvas. Verify creating this from an empty behavior, saving,
reopening and undo/redo in Studio. Backend construction and preview tests pass;
Studio usability and device qualification are not claimed. Existing callable
Scene flows still cannot choose caller State; this increment is event-owned
shared-behavior responses, with decisions before actions and no nested calls.

## Empty-project dungeon replacement, API94, 2026-10-30

Read the canonical README and [[Dungeon_Bottom_Up_Authoring]] before the older
notes below. The dungeon is rebuilt through `project.create` and public edits:
one ordinary Player machine (Playing/Caught), explicit B -> Open Equipment and
Caught/B -> Restart Scene, a checked-movement flow, Chest/Door behaviors and two
Patrol instances. Turns are direct sends inside the successful-move flow, with
no patrol relay. Pause has a root and Equipment child page. Player applies equipment.

Discovery adds `menu_component.opening` (`menu.open`, `menu_ref`, ordinary root
route), `scene.restart.add`, and optional `project.create.initial_scene_id`.
Legacy menu `open` bindings remain readable but cannot coexist with explicit
Open Menu actions. Existing user projects are not silently rewritten.

Expose **Open Menu** in the normal State action picker with a named Menu target.
Selecting it must reveal the component/page workspace. Keep this connection
distinct from a State transition. That workspace needs page/item construction,
preview and reachable navigation; the inspector edits selected properties and
must not be the only place the whole menu is authorable. Show parent/root Back,
staged values and Apply/Cancel. Do not generate navigation States or compiler
events. These are functional requirements, not a UI layout prescription.

`author_dungeon.py` and its tests prove API construction/persistence/host preview.
Repeat its sequence in Studio as a separate usability acceptance. Complete object
prefabs and device export remain unfinished; historical hardware/STOP2 evidence
does not qualify this rebuilt source. Reload canonical explicitly, preserving
any user-edited copy.

## Earlier handoffs (superseded where different)

## Menu component source/editing and host preview, 2026-10-30

Read [[Menu_Component_Contract]], particularly **Implemented source/editing and
host preview increment**. V2 Scenes now accept `menu_component` version 1. Public `scene.menu.*`
commands construct hierarchical pages/entries, shared input mappings and typed
draft/apply bindings without generating navigation States or forwarding events.
Save/reopen and undo/redo are connected. Discover these through the additive
`service.hello.menu_component` and per-Scene capability records.

Fresh discovery reports `status: host_preview_opt_in`. Its `preview_adapter`
enables navigation, scrolling, staged choices, atomic Confirm/Cancel and bounded
system-font list rendering with `scope_host: {version: 1}`. Ordinary Scene
machines are required; map and non-map machine Scenes are supported. Respect
per-project readiness and the existing input-generation/held-snapshot and real
audio stop-receipt requirements. Legacy preview without negotiation is refused.

Present this as pages, entries, shared controls and draft bindings, not generated
States or forwarding events. The `menu_component` preview snapshot supplies page,
selection, scroll, visible rows and draft values; inspect those directly. Back
returns through page history, with root Back cancelling. No author-wired handlers
are needed for each item. See the contract for exact renderer limits.

Both canonical room files now contain the Menu component. Reload them explicitly;
updating the backend cannot replace a loaded or edited Studio copy. Equipment is
one page with Sword/Shield choice entries, an initial-draft binding, shared
previous/next/activate/back controls and the `equipment` apply owner. Its two
navigation States, initialization/apply events and forwarding routes are gone.
Show a component/page inspector, not an empty old machine or generated transitions.
The apply owner is a variable-ownership binding, not an event handler to locate.

`navigation_sfx` preserves selection feedback using the existing audio consumer;
discovery limits menu audio to that operation. A clamped unchanged selection is
silent. Device execution/export, menu-owned timers, other item audio/actions and
Live Overlay remain unavailable. The source migration is complete; hardware
qualification is not. See [[Studio_Dungeon_Pause_Menu_Integration]] for controls
and the exact public migration path.

## Current integration handoff, 2026-10-29

Start with [[Studio_Dungeon_Pause_Menu_Integration]]. The canonical source now
uses direct instance inputs, behavior outputs, named facing, checked destinations,
approach-aware interaction and a camera component. Reload the actual source;
updating the backend alone cannot migrate an already loaded Studio project.
Public editing and negotiated preview are available. This migrated source is
not device-qualified: the operator-tested Pause Menu and latency correction
(`b5a57f9`) belong to source `0f7d6fe`. Discovery identifies that historical
reference explicitly. New facility device connections, general scoped-map export
and complete object prefabs remain separate milestones.
The dated source/preview checkpoints below remain history where superseded.

## Authorability work, 2026-10-27

### Canonical dungeon now includes Equipment Pause Menu

Open the existing `examples/authoring/dungeon.peepproj`; no separate example is
needed. In both rooms, B while Playing opens Equipment; arrows select Sword or
Shield, A confirms, B cancels. B while Caught still restarts the room. Confirmed
equipment persists across rooms/restart but does not alter combat yet.

Inspect ordinary **Pause menu** and **Equipped item owner** machines, their
States/actions, and `execution_scopes`. The menu owns the tentative Scene value
and cursor; the gameplay owner alone applies the package equipment value. No
manual forwarding/disable-event list is needed for lifecycle. Show these authored
connections normally, not as a special dungeon or menu executor.

Use the negotiated host protocol below. The world hides and gameplay pauses;
menu selection sound remains active. Submitted audio must stop with a matching
receipt before the corresponding transition commits. Shell Resume restores the
open menu/selection. The project saves/reopens and its public construction is
undoable. This is a concrete Pause Menu composition, **not a reusable prefab**.
Legacy preview and public device export explicitly refuse the full source; do not
strip its scopes to produce an egg. The later explicit OS qualification builder
now runs the complete source on hardware; see the current handoff above.

`test_dungeon_pause_menu` covers the actual complete source with public requests,
including chest/door progression, pause during chest feedback, next-room equipment,
Confirm/Cancel and nested shell interruption. Audio receipts use a simulated
consumer, not real audible-output evidence. Small gameplay/native tests deliberately
use a test-only menu-free projection, which is not a production export fallback.

### Current: opt-in public gameplay/menu preview

Studio can now execute scoped menus through public service requests. Discover
`scene_machines.execution_scopes.preview_adapter` version 1 and negotiate
`scope_host:{version:1}` on `project.preview_reset`. The source-only milestones
below are historical; the legacy `host_preview=false` still protects clients that
have not implemented this protocol. Device export, scoped calendar schedules,
Live Overlay and the Pause Menu prefab remain unavailable.

Read the **Public scoped preview adapter** section of [[Authorable_Dungeon_Design]]
and `schemas/authoring/scope-preview-host-v1.schema.json` before enabling Run.
The required client work is concrete:

1. Send an initial full held-input snapshot. Stamp input events with their enqueue
   `focus_generation`; display the bounded focus/lifecycle records in snapshots.
2. Play only commands taken once through `project.preview_audio_take`, not their
   diagnostic copies in input/timer results. Existing `project.audio_audition`
   accepts the same `scope_host` option to obtain cue WAV data without playing it.
3. Stop/invalidate the requested scoped audio work, then acknowledge its exact
   token through `project.preview_audio_stop_complete`. Never auto-ack receipt.
4. Finish a pending menu using `project.preview_menu_finish` with its token and
   a fresh held snapshot. Use `preview_advance` for the bounded virtual wait;
   `preview_menu_cancel` cancels an unfinished transition, not an open menu.
5. Shell Resume requires a fresh snapshot and completed audio stop. Before edits,
   reset or project replacement, suspend and acknowledge submitted audio; otherwise
   the service returns `PREVIEW_AUDIO_STOP_REQUIRED` without invalidating it.

`scene_capabilities[*].scope_host_preview` gives scope-specific eligibility and
diagnostics; other compiler/map restrictions still apply. Non-negotiated preview,
thumbnails and placement-only preview remain refused for scoped projects.
Public service tests now cover map/non-map menus, Confirm/Cancel, generation
fences, exact stop receipts, timeout/failure and shell interruption without private
hooks. They do not prove audible output or device behavior. Implement and test
the Studio host consumer before advertising this profile as usable in Studio.

### Historical foundation checkpoints (superseded for negotiated preview)

Gameplay/menu ownership checkpoint: discovery now includes
`scene_machines.execution_scopes`. The optional
`machine_logic.execution_scopes` declaration partitions ordinary machines,
behavior instances and presentation objects into gameplay/menu, and maps menu
input action IDs directly to menu machine/event recipients. Edit it through
`scene.machines.set`; save/reopen and undo/redo are supported. The complete shape
and ownership constraints are in [[Authorable_Dungeon_Design]] and
`schemas/authoring/execution-scopes-v1.schema.json`.

This is **source-only**, not a working pause control. Do not enable executable
Pause Menu or Live Overlay. Open/close source editing is described below.
Project `scene_capabilities` reports resolved
`execution_scope_ownership`, `preview_issues` and whole-project preview readiness.
Any scoped Scene currently disables project preview with
`EXECUTION_SCOPE_PREVIEW_UNAVAILABLE`; device paths report
`EXECUTION_SCOPE_DEVICE_UNAVAILABLE`. Existing unscoped projects keep working.
Scope membership is lifetime/time ownership, not a new writer permission or
proof that arbitrary cross-scope connections are executable. Separate relative
clocks and visual timing now have private host qualification inside the existing
executor. Discovery reports `timing_foundation=private_host_qualification_only`.
Discovery also reports `input_foundation=private_host_qualification_only`: private
tests cover exclusive menu addressing, held-control fences, stale-event rejection,
shell-resume snapshots and atomic focus/clock changes. Public input adaptation,
full focus notifications, audio-owner adaptation, public menu execution and scoped calendar reconciliation
remain pending. This progress does not enable a Studio pause toggle or public preview;
do not route around the explicit unsupported-execution diagnostics.

`audio_foundation=private_host_qualification_only` now covers scoped SFX request
ownership, bounded atomic publication, stop receipts before focus transfer, stale
request/completion rejection and shell stop without replay. Tests supply the stop
acknowledgements; there is no connected GUI audio consumer or device stop bridge.
An empty request outbox is not evidence that sound has stopped. Existing unscoped
preview SFX events are unchanged. Do not consume both the private outbox and its
diagnostic event copies, or advertise this as executable Pause Menu support.

`menu_lifecycle_foundation=private_host_qualification_only` adds coordinated private
open/close: preflight, audio stop, held-input fencing, relative-clock hold, world
mask restoration and final presentation before control transfer. Timeout/failure
keeps the previous published scope; shell preemption returns to that committed
state. Tests use virtual wait budgets and injected owner receipts, not hardware
timing. Full lifecycle notification coverage and public adapters remain
pending. `pause_menu`, `host_preview`, `runtime` and `export` remain false for scoped
source; do not implement Studio controls by calling these internal test methods.

Inventory binding checkpoint: `execution_scopes.menu.confirm_receiver` optionally
names the actual gameplay machine and named input event that accepts staged menu
choices. Edit/save/undo it through `scene.machines.set`; resolved ownership exposes
`menu_confirm_receiver`. That recipient's handlers may only check variables and
write its owned variables; State changes, sends, flows and other side effects are
rejected for this first slice. No forwarding events or inferred turn are added.
The private lifecycle qualifies Confirm apply plus restored presentation atomically,
Cancel without apply, rollback, retries and shell interruption. Ordinary menu state
holds selections; the optional entry binding below initializes a new session.
Discovery reports `inventory_apply_foundation=private_host_qualification_only`.
This does not change execution readiness.

Public source editing now accepts `menu.open` (optional Boolean `hide_world`,
default true) and `menu.close` (required `disposition`: `confirm` or `cancel`).
Use the `execution_scopes.lifecycle_actions` discovery and its action schema,
not the general device-executable action list. These requests must be the sole
action of a deterministic ordinary-machine route without a State/Scene change;
open belongs to gameplay, close to menu. Private execution is root-dispatch only,
not queued forwarding, flows, shared-instance actions or Scene activation.

Optional `menu.entry_receiver` names a menu initialization handler. It may set
owned variables and explicitly select its own base State before a new menu is
published; shell Resume never reruns it. Resolved ownership exposes
`menu_entry_receiver`. Save/reopen and undo/redo work for actions and this binding.
Tests now drive ordinary inputs through those authored requests, including map
visibility, pending audio and failure rollback. Public preview/export remain
unavailable: edit these as source-only features, do not call private methods.
Accepted input is only request admission; `waiting_audio` is not an open menu,
while lifecycle `committed` means the requested transition finished.

[[Authorable_Dungeon_Design]] is the accepted direction for direct event
recipients, named facing, destination checks, first-class camera, complete object
prefabs, visibility and Pause Menu scopes. Most facilities are planned, not
advertised capabilities. The existing dungeon remains the behavior regression
reference. Do not add more UI routing plumbing to compensate for missing public
authoring operations; use discovery and each increment's supported contract.

First connected increment: `scene_machines.event_addressing` (also under
`flowcharts` and `instance_behaviors`) advertises direct recipient sends.
Use `{"kind":"send_event","instance_ref":"patrol_b","event_ref":"turn"}`
for an instance input, or the existing `machine_ref` form for a Scene machine.
Never supply both. When `interface` exists, offer only its `inputs`, using the
behavior event display labels. For legacy behaviors without it, use named events
excluding events bound as outputs for that instance. No sender-side
event declaration or static bridge is needed. State transition and callable flow
actions support this form; restricted behavior-local actions do not gain new
permissions. Save/reopen, undo/redo and scoped map preview are connected.

API93 remains the envelope. Inspect `event_addressing.instance_send`: public
device export is false and hardware qualification is pending. The canonical
dungeon remains unchanged for regression; converting existing sends must be an
explicit undoable edit, not silent load-time rewriting. Camera components now
support host preview as described below; menus remain pending.

Second increment: `instance_behaviors.interfaces` describes optional v3
`behaviors[].interface = {inputs:[...], outputs:[...]}`. Offer `emit_output`
inside that behavior; bind each instance's declared output via `outgoing`.
Internal events are not external inputs; unbound outputs are no-ops. No extra
forwarding machine is needed. Behaviors without interfaces keep legacy semantics.

`scene_machines.facing` describes `semantic:"facing"` on actor world-reference
declarations or v3 Self properties. Offer cardinal names for `facing.set` and
`facing.compare` (EQ/NE). Use `reference_ref` in Scene transitions/flows/selectors
and `property_ref` in behavior routes. These use the existing storage and writers;
Studio must not invent enum mappings. `storage_values` is adapter metadata for
imported defaults/numeric preview snapshots, not a designer-facing integer control.
Save/reopen, undo/redo and map preview are supported. Both capabilities explicitly
keep public export false and hardware qualification pending. See
[[Authorable_Dungeon_Design]] for examples and validation rules.

Third increment: `scene_machines.destinations` (also under `flowcharts`) exposes
named adjacent destinations. Offer **Destination is clear / blocked**
and **Move to destination**, with the same destination selected in both. The
declaration selects an occupancy actor, direction and whether blocking actors
count. Grid size and coordinate bindings come from the map. Do not make authors
enter a pixel step or maintain a scratch result.

Source is `machine_logic.destinations`; schema and examples are in
[[Authorable_Dungeon_Design]]. Checks use route `guards` or flow `world_guards`;
move uses normal actions. Moves must be reached through a clear check on every
path in that route/flow, without an intervening occupancy write. A flow call or
event boundary does not carry check results. Display `DESTINATION_INVALID` at
the authored path rather than hiding the restriction with generated wiring.

Facing-relative movement is now connected: use
`cell:{kind:"adjacent",direction:"facing",facing_ref:"player_facing"}` with
a semantic-facing reference belonging to the actor. This is one authored
check/move flow, not four duplicated input handlers. Turning after the check
requires another check. Both X/Y must have the same declared writer.

Save/reopen, undo/redo and map preview are connected. `facing_relative` is true;
`explicit_cell` is now true; `behavior_local` remains false. Menus and device camera
execution are still pending. Public device
export remains false (`DESTINATION_DEVICE_UNAVAILABLE`); facing-relative source
also explicitly refuses hardware qualification (`FACING_DESTINATION_DEVICE_UNAVAILABLE`).
The canonical dungeon
and firmware have not been changed. Existing collision queries remain readable.

First-class camera: use discovery `scene_machines.camera` (also `flowcharts.camera`
and `map_scene.camera_component`). Opt into `map_scene.camera` instead of legacy
`initial_camera`, and explicitly remove camera-coordinate writers. Follow selects
a registered map actor; Manual selects a world-pixel focus position. Offset is
also world pixels; clamping defaults true. Follow centers on the actor origin plus
offset, so `(16,16)` centers a 32-pixel sprite. Do not infer a sprite-center policy.

Offer `camera.follow` with `target_ref` and optional `offset`, and `camera.look_at`
with `position:{x,y}` in ordinary transition/flow action lists. Look at enters
Manual; Follow resumes tracking. Position denotes viewport center, not top-left.
Commands preserve action order, with the last executed command winning; Follow
resolves after the accepted event chain before presentation. No camera machine or
extra turn event is required. Invalid actions/ownership report `CAMERA_INVALID`;
readiness and qualification report `CAMERA_DEVICE_UNAVAILABLE`. Save/reopen,
undo/redo and host preview are connected, but device execution/export are not.
The canonical dungeon still uses its tested legacy flow. Do not silently migrate
it. Menus and timed panning remain separate work.

World/layer visibility: discovery `scene_machines.visibility` (also `flowcharts`
and `map_scene`) now advertises host editing/preview. Add `map_scene.visibility`
with optional `world` Boolean and `layers:[{layer_ref,visible}]`. `{}` means world
visible with imported layer defaults. Use background layer IDs, not array indices.
Offer `visibility.world` and `visibility.layer` actions with Boolean `visible`.
These work in ordinary transitions and callable flows, not shared behavior bodies.

World masks backgrounds and `world_positions`-bound sprites, not screen-space UI.
Keep existing `object.set_visibility` for individual actors; group controls are
not yet supported. Do not rewrite child flags when toggling the parent. Snapshot
`world.visibility` distinguishes layer `visible` from `effective_visible`.
Hidden visuals skip composition, but collision, interaction, gameplay, timelines
and audio remain active. A hidden world is not a Pause Menu. Public save/reopen,
undo/redo and preview are connected; invalid edits report `VISIBILITY_INVALID`,
device readiness/qualification report `VISIBILITY_DEVICE_UNAVAILABLE`. Device
restoration budgets and read/power savings are unqualified. The canonical source
remains unchanged; authoring this configuration is an explicit edit.

Explicit destinations use `cell:{kind:"cell",x:8,y:6}`. Offer a map-grid cell
picker or integer X/Y controls, **not pixel coordinates**. These are literal
zero-based cell indices; dynamic expressions are not yet supported. Use the same
clear/blocked checks and move action. X/Y require a common writer and update
atomically. This checks only the landing cell, not the path crossed: discovery
explicitly reports no pathfinding or swept collision. Ordinary walking should
continue to use adjacent cells. Out-of-map destinations are blocked; malformed
or unrepresentable coordinates are errors. Host persistence/preview is connected,
but qualification refuses with `EXPLICIT_DESTINATION_DEVICE_UNAVAILABLE`.

Interaction increment: `scene_machines.interactions` (also `flowcharts`) now
exposes `machine_logic.interactables` and `interact_ahead`. Configure a target's
behavior instance, actual input, allowed approach sides and optional target-local
Boolean eligibility condition. Offer **Interact ahead of [actor]** with that
actor's semantic facing reference. No manually authored bridge is needed.
For this chest, choose `approach_sides:["below"]`: the player must face Up.
Wrong-side/no-target attempts do nothing by default; an optional `no_target`
endpoint sends a named event to a Scene machine.

Targets currently require stationary, grid-aligned positions. Overlapping target
cells are refused even if one is conditionally disabled. Selection includes
offscreen targets and does not depend on visibility. Delivery is queued: selection
runs on query delivery, and the selected input is appended after already queued
work. Display the actual selected recipient/input, not the compiler's internal
address. See [[Authorable_Dungeon_Design]] for the full source and ordering rules.

Persistence, undo/redo and map preview are supported. Runtime/export remain false;
`INTERACTION_DEVICE_UNAVAILABLE` prevents qualification/export from silently
losing approach rules. API93 remains the service envelope; discover this additive
capability rather than infer support from the API number. The existing canonical
source is not migrated by this change.

## 2026-10-26: current dungeon handoff

Discovery correction: fresh `service.hello.scene_machines.instance_behaviors`
now advertises `source_version: 3`, `source_versions: [1, 2, 3]` and
`schemas_by_version`. `schema` and `spatial_schema` point to
`schemas/authoring/instance-behaviors-v3.schema.json`; the parent machine-logic
schema accepts it. API93's service envelope is unchanged: inspect these capability
fields rather than treating the API number or successful loading as permission.

New `target_bindings`, `adjacency_queries` and `outgoing_events` capability groups
describe the version-3 editing surface. Target is a distinct entity on the same
map, supplies exactly one read-only integer X/Y pair, and must be null when unused.
Adjacency compares one cardinal cell (not diagonal or overlapping), regardless
of visibility. Outgoing events bind each instance's local endpoint to a named
Scene-machine event and use the existing ordered queue; they are not broadcast.
Use the existing `scene.machines.set` transaction and preserve unrelated fields.
Save, undo/redo and preview remain supported; runtime/export flags remain false.
The schema describes source structure; project validation remains authoritative
for references, graph rules, writers and bounded event chains. Existing version-1
and version-2 projects remain supported; no implicit migration is performed.

Open `examples/authoring/dungeon.peepproj`. Public editing, save/reopen and
preview are supported; general device export remains disabled in discovery.
The explicit qualification build is not a replacement Studio export API.

Player uses ordinary cardinal input routes and a shared movement decision flow.
Camera following remains an authored copy/offset/clamp flow. The successful-turn
sequence is player -> camera -> move Patrol A -> move Patrol B -> check A ->
check B. A blocked move updates facing without advancing the patrols.

Both patrols reuse ONE definition with independent State and property bindings.
Each binds Self to its enemy and read-only Target to the player. The local
`check_target` event evaluates `beside_target`; a true result sends `caught`
through an explicit per-instance outgoing binding to Round/Caught. Round accepts
the report only while Playing, avoiding duplicate loss feedback. There is no
Scene-wide `check_caught` flowchart or hand-wired separation arithmetic per enemy.
Offscreen patrols still participate; distance-based activation is deferred.

Studio should expose Self/Target bindings, the adjacency condition and outgoing
event connection in the normal logic workspace. Preserve declared event order;
do not replace queued events with synchronous callbacks or implicitly clone
definitions. This remains explicit instance wiring, not a generic broadcast API
or a prefab import workflow. Chest and Door retain their existing definitions.

The operator accepted both patrols on hardware, then reported equivalent gameplay
with the new adjacency-report dungeon installed. A separate failed-load recovery
fix was also tested: rejected packages leave shell controls usable. These checks
do not prove a 250 ms deadline or qualify arbitrary edited projects for export.
See [[Authored_Dungeon_Hardware_Qualification]] for artifact details.

Map validation now applies the same map-presence, instance-map identity,
collision-grid and querying-actor occupancy checks to shared source versions 2
and 3. Invalid edits must be rejected, not silently normalized. The following
dated entries describe earlier milestones; their
`check_loss` sequencing and pending hardware statements are superseded above.

2026-10-25 shared Patrol reuse example: the canonical dungeon now binds
`patrol` (object:5) and `patrol_b` (object:8) to the SAME `patrol` behavior.
There are three definitions and four instances per Scene, not two copied patrol
graphs. Each instance owns its independent state and X/Y/Facing bindings.
Patrol B starts at (416,96) in the upper-right corridor; Patrol A remains at
(192,224). Both use the existing patrol artwork/animation assets.

The ordinary sequencing machine sends `enemy_step`, then `enemy_b_step`, then
`check_loss`: player -> camera -> A -> B -> loss. Blocked player movement sends
neither turn. The existing loss decision flow checks adjacency to either enemy;
loss feedback shakes both enemies, inverts the player and plays ONE loss sound.
Both actors are solid and both reset on restart. Reuse is explicit via each
instance's behavior reference and entity binding; Studio should display those
links rather than copy the definition implicitly. No new prefab API is implied.

The source is editable and previewable through existing public schemas/commands;
`add_dungeon_patrol.py` records the public-command transformation. Preview tests
prove different directions/states, blocked movement, second-enemy loss and
restart; native full/receipt launches prove both receive a successful turn and
neither moves on a blocked turn. Existing room completion still passes.
The two-enemy hardware check is pending. The prior ordinary Player conversion
and restart-during-effects fix were accepted on hardware. Public device export
discovery remains gated; use the explicit qualification build below.

2026-10-25 collision restructuring continuation: native world projection and
the instance Scene coordinator now carry explicitly admitted ordinary Scene
query access, including activation. Targeted native tests cover projected
output, commit/cancellation and read failure. Scene-owned operand decoding,
bounded storage and terrain-session attachment now pass targeted native tests.
The qualification exporter also preserves ordinary query operands, including
Scenes with no shared behaviors. Generated eggs pass native full inspection,
receipt-based launch and ordinary movement decisions. This does not change
API93's public device/export availability. The canonical Player now uses its
ordinary Ready State: four cardinal routes set Facing, call Try movement,
then Finish movement. One decision flow checks four Scene collision queries;
clear movement updates position/Turns/Moved, then camera and patrol run in order.
Blocked movement retains Facing without consuming a turn. The Player shared
definition, instance and forwarding events are removed; Chest/Door/Patrol remain
three shared instances at that checkpoint. The user subsequently accepted
the Player conversion on hardware; the two-patrol follow-up above supersedes
that instance count.

2026-10-25 API93: ordinary Scene collision checks can now be authored, saved,
undone/redone and previewed without shared definitions or instance bridges.
Discover `scene_machines.collision_queries`. The canonical Player conversion
above supersedes the earlier instance-only movement graph.

Author-facing meaning: **Cell blocked? Actor: Player; Direction: Right;
Include actors: Yes**. A single Right input can call a decision tree: clear ->
move; blocked -> remain in place (or update Facing without consuming a turn).
This is a read-only condition evaluated against the current transaction's
positions, painted collision grid and optional conditional actor occupancy.
It is not a stored Boolean or another machine. Off-map cells are blocked;
invalid query evaluation rejects the transaction, never silently means clear.

Public representation:
`machine_logic.collision_queries` declares
`{"query_id":"right_cell","entity_ref":"object:2","direction":"right","include_actors":true}`.
A route's `guards`, or a decision branch's `world_guards`, can contain
`{"kind":"collision.compare","query_ref":"right_cell","operator":"eq","value":false}`
to test clear. Branch guards are ANDed with its existing `when` predicate.
Directions are left/right/up/down; comparisons are Boolean eq/ne. Grid size
comes from `map_scene`; the actor must have an occupancy declaration with
typed X/Y world references, even for terrain-only checks. Existing exclusive
writer rules still govern movement actions. Presentation selectors do not
accept collision queries. Schema: `scene-collision-queries-v1.schema.json`.

Use `scene.machines.set` for declarations/routes and `scene.flowcharts.set`
for decision trees. `test_scene_collision_source.py` constructs an ordinary
input -> decision -> movement graph through public editing commands and checks
walls, boundaries, actor blocking, terrain-only checks, persistence and invalid
edits. This is a backend contract for Studio's normal condition editor, not a
new GUI layout or a prefab abstraction.

Device support is deliberately **not** advertised. Public build readiness stays
blocked; the separate hardware qualification encoder now emits complete ordinary
query semantics. Its native test runs a publicly authored input -> decision ->
movement graph through inspection, retained launch, terrain loading and Runtime
dispatch, checking clear movement, walls, map bounds and solid actor occupancy.
IO and display owners are simulated: this is not hardware timing, visible
rendering or STOP2 evidence. Hardware acceptance of the Player conversion remains.

2026-10-25 ordinary-collision connection: native Scene presentation/dispatch now
accepts an explicitly admitted query context, preserving staged reads and atomic
rollback. Source/preview and native Scene preparation/session binding are now
connected, with the Player conversion described above but no new device discovery capability. See
[[Scene_Machines_Native_Core]] for the tested boundary and test-suite caveat.

Authoring follow-up requested by the user: expose named integer values (for
example Facing: Left=0, Right=1, Up=2, Down=3). These are labels for stored
integers, not extra machines. A public enum/label schema and discovery contract
are not implemented by this collision change; Studio must not infer labels for
arbitrary integers or rely on a hardcoded property name.

2026-10-25 canonical movement cleanup (no API change): Player movement now has
one Ready State. Facing remains a property used by presentation selectors.
Each direction has clear/blocked alternative routes; neither changes State.
This removes the four-way duplication shown in Studio without changing turn
ordering, collision or controls. The broader ordinary-machine conversion is
still pending: native collision query binding and facing-target routing are
currently instance-specific. Do not advertise that conversion as complete.

2026-10-24 API92 hardware preparation: [[Authored_Dungeon_Hardware_Qualification]]
provides the exact-source candidate and operator sequence. Native install/launch
checks and the Debug build pass; hardware acceptance is pending. This explicit
qualification tool does not enable public device export or substitute the older
fixture's logic for the canonical source.

2026-10-24 API92 construction follow-up: [[Dungeon_Bottom_Up_Authoring]] records
the tested incremental construction path. Unbound shared definitions, empty
handlers, instance binding and later event connections can be saved separately.
The public-service regression rebuilds the logic on the canonical asset/Scene
scaffold, saving/reopening each stage, then plays through movement, restart,
chest opening and the door's room transition. This is not a blank-project wizard
or unresolved-prefab persistence claim. No new API or device export is enabled.

2026-10-24 API92: the canonical dungeon now separates Player controls, Patrol
turn sequencing, Interaction, Chest presentation, Round outcome, Camera and test
controls. Shared Player, Patrol, Chest and Door definitions remain independently
instanced, with meaningful States and explicit collision checks. The old
coordinate-specific caught routes are replaced by an authored separation/check
flow. See the canonical project's README for the complete event sequence and
ownership explanation. This supersedes API91's remaining-decomposition note.

World discovery adds integer `world.subtract`: destination `reference_ref` minus
the current value at `source_ref`, with transaction rejection on int32 overflow.
Private numeric action 6 is additive; old decoders reject it. Boolean actions and
single-writer rules are unchanged. The two calculation properties are part of
both the imported map snapshot and its TMJ source, so reimport is not destructive.

GUI should expose Scene machines and shared behavior definitions using its
ordinary State/transition/check/action tools. Bridges explicitly connect the
Scene input/turn sequence to instance-local events; presentation bindings remain
Scene-owned. No prefab importer or behavior-local effects/flowchart support is
claimed. Device export remains blocked; no firmware flash is requested here.

2026-10-24 API91: the canonical dungeon's Camera is now a separate ordinary
machine calling an ordered flowchart: copy player coordinates, apply offset,
clamp, return. World action discovery adds integer `world.copy` (`source_ref`),
`world.min` and `world.max` (literal `value`). Reads see earlier writes in the
same transaction; destinations retain exclusive writer ownership. These are
generic source primitives, not a camera-specific executor. Boolean actions
remain SET only. The private numeric table adds operations 3/4/5 without changing
record layout; older readers reject those unknown operations. Studio must use
API91 discovery before offering or previewing them. Device export remains
unavailable; native evaluation tests do not establish hardware qualification.

This is the first author-driven refactor, not the completed dungeon cleanup.
Player, patrol, interaction and outcome decomposition remain next. Prefab import,
binding prompts and configurable map-extent references are not advertised yet.

2026-10-24 API90: public host preview now executes the canonical dungeon's map,
collision/occupancy, spatial shared behaviors and Scene interactions. Start with
[[Dungeon_Preview_API90]] for the supported profile, commands and diagnostics.
Device export remains blocked. The API89 notes below describe the earlier
editable-only milestone, not the current preview capability.

2026-10-24 API89: open `examples/authoring/dungeon.peepproj` for the complete
editable dungeon, including spatial shared behaviors, collision and occupancy.
See [[Dungeon_Authoring_API89]] for commands, schemas and diagnostics. Editing
and persistence are supported; public map/instance preview/export remain blocked.

2026-10-24 dungeon handoff: start with [[Dungeon_Slice_Studio_Handoff]] for the
hardware-tested real-art reference, authoring semantics and remaining public
export connection. Combined actor effects, audio and bound text passed operator
testing. This does not enable public map/instance preview or export: use live
service discovery and schemas. Older version-specific limitations below remain
historical context, not overrides of current discovery.

2026-10-18 additive update: service API87 exposes authoring-only world-property
references, guards/actions and readiness diagnostics. Start with
[[World_Property_Authoring_API87]] for that increment. It does not enable map
preview/export or change target capabilities. The API83 baseline below is retained
as history; use current service discovery and subsequent dated handoffs.

Updated 2026-10-13 for service API83 / machine profile20.
This is the current integration entry point, not a new capability grant or an
audit of controls implemented in the separate Studio repository. Historical
API handoffs remain evidence for their own versions only.

[[Variable_Presentation_Selectors_API83]] implements scoped-variable sprite
comparisons, including shared preview/export and native checks. Threshold/reset
and STOP2 bench checks passed on 2026-10-14; broader hardware qualification remains
pending. [[Bounded_Presentation_Bindings_Contract]] still describes future typed
text/clock tokens. Do not parse sigils independently or enable dynamic text yet.
Studio's current reconnection work can continue without changing existing projects.

## Checkout, discovery and authority

- PeepOS: `C:/Peepshow/PeepOS`; Studio: `C:/Peepshow/Peep Studio`.
- Studio selects PeepOS with `PEEPSHOW_FIRMWARE_ROOT`. Do not duplicate compiler,
  schemas or canonical pet ownership. `G:/PEEPSHOW` is historical archive only.
- Active firmware: `firmware/peepshow_hw6_fw0/`; FW1 is CubeMX design input.
- Transport protocol1, service API83, target `hw6_fw0_development` profile4,
  machine export profile20. Rediscover capabilities on sidecar restart; version
  numbers alone do not determine supported actions.
- PeepOS owns runtime/package semantics, validation and budgets. Studio may
  combine existing features, not invent behavior or a second admission calculator.

Use `scene_machines.export_profile` / `package_export.machine_profile` for
device export. Host editing/preview can be broader: the host action list includes
`exit_to_shell`, but machine export has `authored_shell_exit: false`. System
shell pause/resume is separate. Preview success is not device export readiness.

## Vocabulary and model boundaries

A **Scene** contains objects, machines, schedules and local variables. A **State**
is a selection inside a machine; changing State need not replace the Scene.
Machines settle a bounded external-event transaction before visual publication.
The underline is an ordinary object, not a firmware special case.

The canonical path is `STATE_SCENE` / `REACTIVE`, source `scene_machines_v1`,
wire execution model3. Reactive work yields when settled; Platform selects sleep.
Autonomous display animation is not continuously running game logic.
SEQUENCE and PROGRAM remain future work.

The host still exposes model1/model2 tools and `hw6_v2_resident_v1`; these are
not the current installed-machine contract. Reader-only installed startup rejects
non-machine eggs. Retained old APIs/fixtures are not a legacy compatibility
commitment. Do not apply model2's limits or action rules to machine projects.
Mixed execution models are not supported by machine export.

## Available backend surfaces

Export remains development-restricted. Preserve advertised validation statuses;
take numeric limits from discovery and compatibility reports.

| Area | Current contract/discovery |
|---|---|
| Machines and variables | `scene_machines`: explicit writers, addressed events, guards, weighted State outcomes and bounded chains. Scene variables reset on fresh Scene entry; package variables and opted-in `retain_state` selections survive for the package session, not across reset. |
| Visual selection | `.presentation_selectors`: first match with fallback; unchanged selection preserves phase. `.flowcharts` are explicit bounded calls, not a new scene type or an always-running program. |
| Objects | Sprites, shapes and runtime text. `object_clipping` preserves full source pixels/masks and off-screen phase; signed positions rasterize only their viewport intersection. Matching FW0 firmware is required. |
| Inversion | `object_inversion` supports normal/inverted/toggle, followed by scene inversion. Double inversion cancels on covered pixels; transparent coverage stays transparent. Persistent polarity differs from a transient invert effect. |
| Runtime text | `scene_object_authoring.runtime_text`: built-in printable ASCII plus newlines, integer scale and fixed authored text/bounds. No dynamic strings, interpolation, arbitrary fonts, automatic wrapping or shrinking. Build-time text sprites remain separate. |
| Clips/effects | `.object_clips` / `.object_effects`: finite sprite clips, restore/hold-last, invert/shake effects and addressed completion. This is not the generic `timeline.animation_complete` binding. Respect device limits, writers and cancellation rules. |
| Time | `.relative_timers`, `.calendar_schedules`, `.local_time_conditions`: one-shot/periodic timers, bounded random one-shot delays, calendars and explicit reconciliation. Relative shell-pause and calendar catch-up semantics differ; consume each contract. |
| Scene activation/exits | `.scene_activated`, `.scene_replacement`: fresh-entry event; direct-input, timer, named-event and clip-completion exits. Up to seven ordinary actions before exit. Matching Scene requests coalesce; conflicting destinations reject the transaction. See [[Scene_Exit_Transactions_API81]]. |
| Lifetime | Departure cancels outgoing timers/triggers/effects. Only defined retained session values/selections survive; no suspended Scene stack. System shell pause/resume is not Scene replacement. |
| Sampled audio | `play_sfx`, symbolic assets/cues and exact packaged-byte audition. Reader-backed machine playback does not require the whole egg in RAM. No implied music, looping/procedural or resumable audio. |
| Diagnostics | `package_export.admission_diagnostics`: failed exports retain Scene/choice/contributor attribution and upper bounds. See [[Authoring_Admission_and_Diagnostics_Contract]] for API82 fields. |

## Budgets and historical names

Machine profile ID `hw6_machines_resident_v1` is historical;
`package_loading: verified_flash_reader` describes loading. Its `resident_audio`
flag is not a RAM measurement. Use compatibility `budgets.audio.residency`.

The machine package-storage ceiling is 5,242,880 bytes, with a 4,194,304-byte
sampled-audio ceiling within that total. Neither reserves RAM nor guarantees
arbitrary contents fit the active working set. The whole-egg 64-KiB restriction
is removed on this path. The remaining 32-KiB metadata-bank capacity is not a
universal egg/asset-size limit; RAM cleanup remains separate work. Exact
destination admission still protects Scene replacement.

Autonomous animation has independent ceilings: 12 combined steps, 18 payload
chunks, 10,512 bytes. Six spatial chunks cover a full display; this is not a
three-frame or 18-object limit. Cadence, extent, movement and reuse affect the
backend's bounds. Show returned values and guidance, not React calculations or
invented warning thresholds. No over-budget awake fallback or silent suppression.

Every included Scene is checked, not just entry. Unknown analysis is not zero
demand. Proven live-only choices do not inherit autonomous-cycle failures, but
their settled visuals and other restrictions still matter. Contributors are not
a minimal set of individually offending objects. Preview does not prove power,
latency, exact packing or runtime RAM usage.

## Canonical project and evidence

Open `examples/authoring/virtual_pet.peepproj` in PeepOS. Rules and acceptance:
[[Canonical_Virtual_Pet_Slice]]. Do not substitute historical pet benches or make
a separately maintained Studio pet.

From the PeepOS root, `python tools/authoring/build_virtual_pet.py` builds
`build/virtual_pet/virtual_pet.egg` and inspection PNGs. Those PNGs are preview
output, not runtime assets. Do not use `--embed-c` for normal USB installation.

Current care-mistake egg: **92,664 bytes**, SHA-256
`899ef1d1fa60edaa273d6b769aeacd1ffe32ebe7cb504d48210d038e86bb6b7d`.
Reinstall after content changes even when the filename is unchanged. API82 and
this documentation update change neither egg nor firmware.

Implemented: selection, day/night, Light, Hunger/Happiness, Eating/Playing, poop,
Clean and care-mistake timing. Nighttime Feed/Play refusal presentation remains
to be authored with existing capabilities. Animated icons are deferred; keep
working static icons/selection. Later minigame Scenes are not prerequisites.

Target reports cover reader-only launch above 64 KiB, poop arm/cancel,
clipping/off-screen STOP2 return, inversion and scoped Scene-exit acceptance.
Shell-resume errors were fixed and user-retested at `462a353`. This is not
exhaustive action/audio/timer/power qualification. Natural 30-minute care expiry
and overnight recurrence remain untested on hardware. Keep broad `pending`
validation flags; detailed evidence lives in the feature contracts.

API82 checks: 96 focused tests passed; the wider 154-test run had 152 passes and
two pre-existing stale V2 assertions, recorded in the diagnostics contract.

## Remaining gaps and integration checks

Not available for machine device authoring: SEQUENCE/PROGRAM, hierarchical
State/Open/Return stacks, reset-persistent saves, generic device-active/inactive/
resume bindings, typed battery/step/orientation inputs, generic animation/audio
marker events, or direct peripheral/native-code execution. Calendars and addressed
clip/effect completion **are available** despite old blanket exclusions.

Host `project_settings.runtime_preferences` are persisted-only, not permission
to override inactivity. Machine export admits continuous interaction only.
Shipping qualification, production installer guarantees and a conformance-qualified
hardware twin are not granted by this handoff.

This review did not inspect or modify Studio; its UI status must be checked there.
Do not restart completed UI work from the historical stage checklist. Acceptance:

1. Restart/discover; load the canonical source using the configured PeepOS root.
2. Typed edits, save/reopen, undo/redo; reject stale project revisions.
3. Preview a selected Scene without playing the whole egg. Use advertised input,
   time/local-time and suspend/resume operations; preserve preview revisions.
4. Export unchanged canonical size/hash; show readiness and pending qualification.
5. Below/at/over budgets, failed-build details, non-entry errors and unknown
   analysis. A warning or successful preview must not unblock rejected export.
6. Scene-exit conflicts; clearly distinguish State and Scene destinations.

Read next: [[Peep_Studio_PeepOS_Link_Contract]],
[[Authoring_Admission_and_Diagnostics_Contract]], [[Display_Edge_Clipping_API79]],
[[Studio_Object_Inversion_API80]], [[Scene_Exit_Transactions_API81]],
[[Canonical_Virtual_Pet_Slice]].

## Superseded design status preamble

Public connection, API111 / 2026-11-03: [[Studio_Authored_Map_Export]] defines the
supported installed source subset, ordinary service/CLI export, readiness and
discovery. Both the canonical source and construction from an empty project use
that path. The historical qualification-only statements below are superseded for
this subset; exact native resource admission and testing of edited games remain.

Device connection checkpoint, 2026-11-02: the current, unchanged canonical source
now produces a complete scoped qualification egg with configured camera Follow
and approach-restricted interaction. TMB1 v3 carries the camera policy; ISM1 v5
carries each target's input, allowed directions and optional Boolean eligibility.
Runtime resolves Follow from accepted actor positions inside the existing world
transaction, reserves two derived camera writes, and initializes the spawn
viewport before initial projection. Legacy authored camera writers remain valid
without the component; competing writers with the component are rejected.
Interaction still uses bounded queued delivery and staged property reads.

This is **not hardware-ready**: Cortex-M33 execution of the real preparation path
measures 65,920 bytes per current room against the existing 65,536-byte Scene
arena. At the actual limit preparation refuses at terrain admission (stage 7),
before activation. Larger software-only test storage proves initialization and
the `(0,64)` spawn camera, not device fit. See
[[../11 Development Tools/Dungeon_Pause_Menu_Hardware_Test]] for reproducible
evidence. No RAM limit, peripheral owner, power policy or public discovery flag
has been relaxed. Camera retarget/Look at actions and authored No target delivery
remain explicitly refused by the qualification exporter; existing host editing
and preview support is unchanged.

Saved-assembly milestone, 2026-10-31: API108 implements host capture/place/link,
explicit component-group overrides, Apply setup, Reset override and Make
independent for the current Chest, Door and Patrol assemblies. See
[[Actor_Template_Contract]] for the public operations, Scene-scoped behavior
compatibility and atomic updates. The canonical recipe saves all three templates
and links both Patrol B placements without changing expanded gameplay logic.
This advances the assembly milestone; device export remains unqualified and
Studio rollout remains held at the user's request.

Placed-actor milestone, 2026-10-31: API105 supports complete placed Patrol
duplication through public commands, followed by independent position and
external-binding edits. It copies authored visual/property/occupancy setup and,
when explicitly selected, turn and loss connections. Behavior/assets stay shared.
See [[Placed_Actor_Assembly_Contract]] for Scene-local placement and host-preview
evidence. API108 adds the saved-assembly workflow above; device export remains unimplemented.

Current source milestone, 2026-10-29: both canonical rooms now use direct instance
inputs, named outputs/facing, a single checked destination, configured interaction
approaches, and the camera component. The former bridge events, camera machine
and Moved scratch flow are removed from saved source. See
[[Studio_Dungeon_Pause_Menu_Integration]] for the actual bindings and limitations.
This supersedes earlier checkpoint statements below that the canonical source
was deliberately unchanged. Complete prefab composition is still unfinished;
the migrated camera/destination/interaction paths are host-previewable but not
device-qualified. Hardware evidence remains pinned to source `0f7d6fe`.

Menu source milestone, 2026-10-30: [[Menu_Component_Contract]] now has a versioned
schema, public page/entry editing, typed draft bindings, validation and persistence.
Negotiated host preview now connects hierarchical navigation, scrolling, typed
draft Confirm/Cancel and list rendering to existing input/audio/pause ownership.
It requires ordinary Scene machines and presentation admission; device support,
menu-owned timers and arbitrary item actions remain unconnected. A named
navigation cue uses existing menu audio ownership. Both canonical rooms now
replace the Equipment State machine with one component page, two choices and
shared controls. The explicit public-command migration preserves equipment and
gameplay semantics; its prior hardware evidence does not qualify the component.
