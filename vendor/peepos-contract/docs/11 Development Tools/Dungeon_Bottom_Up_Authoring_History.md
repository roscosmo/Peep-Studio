# Dungeon bottom-up authoring milestone history

Historical milestone record preserved from commit `7419d6e`. Status statements
apply to their original checkpoints and are not current capability guidance.
For API112 support, device limits and hardware evidence, read
[[Peep_Studio_Current_Backend_Handoff]], [[Studio_Authored_Map_Export]] and
[[Authored_Dungeon_Hardware_Acceptance]].

## Checked reusable movement, API110

The from-empty recipe declares Patrol's Right/Left destinations with
`scene.behavior.destination.set`, then authors each Turn response using
`destination.clear` and `destination.move`. The map provides the step size;
placing another Patrol retains the definition and supplies its own Self bindings.
The clear branch moves and faces; the blocked branch only reverses State/facing.
The game's explicit move-both/check-both ordering is unchanged.

[[Actor_Groups_and_Behavior_Destinations]] also documents public actor visibility
groups. Tests create/show/hide groups through authoring operations; the dungeon
does not gain unrelated test controls or a new gameplay visibility rule. Both
features are host-preview support; Studio rollout and device export remain held.

## Saved reusable setups, API108

After ordinary construction, the recipe saves Chest, Door and Patrol using
`project.actor_template.capture`. It explicitly links each already Scene-local
Patrol B to the saved Patrol template. Their positions, turn/check/loss
connections and runtime behavior are unchanged. The resulting project contains
the reusable library; it does not depend on retaining the original placed actor.

Public tests place additional template actors, choose typed external bindings,
override interaction defaults, Apply setup to all links, Reset, detach and remove.
Save/reopen and undo/redo preserve the distinctions. See
[[Actor_Template_Contract]] for component-group inheritance and compatibility
limits. This does not enable device export or begin Studio rollout.

For the consolidated current model and a concrete Studio usability review, read
[[Authorable_Dungeon_GUI_Review]]. The increments below record backend construction
evidence; they do not establish that Studio exposes the workflow successfully.

## Reuse Chest and Door, API107

The recipe now creates a placed Chest's Opened response with
`scene.actor.output_response.set`: its own clip and sound, then a direct Unlock
send to Door. Player no longer forwards that output to presentation actions.
The original game still has one Chest/Door pair in each room.

Public tests build another pair by duplicating each object, choosing a new cell,
editing the new Chest's Unlock recipient and the new Door's `solid_when` Chest
property binding, and explicitly clearing the copied room-exit output. Opening
the copy affects only its own clip and selected Door. Approach-side restrictions,
collision, sound, save/reopen, undo/redo, dependency-aware removal and rollback
are exercised through the same service. See [[Placed_Actor_Assembly_Contract]].

## Canonical second Patrol uses complete placement, API106

The recipe now constructs one Patrol and calls `scene.actor.duplicate` to place
the second at column 13 / row 3 in each room, explicitly copying its game
connections. The copied visuals, occupancy, target/output bindings and loss
effect are then saved as ordinary inspectable components. No second manual
setup is used. The journal records the placement as its own authoring step.

Both rooms still have two Patrols, with all moves before all adjacency checks.
Patrol B is a Scene-local placement; the old shared-map marker is unbound, not
another enemy. Position/binding edits now work directly on B. Public tests also
place a third, remove actors and preserve undo/reopen. This supersedes the
API105 note that the reference rooms' source remains unchanged. Preview support
does not qualify the source for hardware export.

## Complete placement removal, API106

Follow placement/editing with `scene.actor.remove`. Inspect the actor's `removal`
report, explicitly choose whether to remove its incoming turn/loss actions, and
retarget any remaining camera/actor/rule dependencies before removal. The command
removes the complete local setup while retaining shared behavior/assets and
imported map markers. Undo restores the setup and its connections together.
[[Placed_Actor_Assembly_Contract]] documents the fields and preview evidence.

## Place another complete Patrol, API105

The public dungeon construction can now be followed by `scene.actor.duplicate`:
select a Patrol, choose a new cell and explicitly copy its game connections.
Its visual/animation bindings, property defaults, occupancy, behavior instance
and Caught output come with it. Use `scene.actor.set_position` and
`scene.actor.set_bindings` for independent changes. No raw map edit or compiler
bridge is needed. Inspect the setup with `project.actor.inspect`.

[[Placed_Actor_Assembly_Contract]] defines the command fields, source ownership,
ordering and limits. The third Patrol is exercised by public-operation tests
after empty-project construction, including collision, loss and restart. Both
reference rooms stay unchanged. Shared behavior/assets remain shared; full
assembly inheritance, prefab import and device export remain later work.

## Use collected items in decisions, API103

After defining an inventory item, author an ordinary response decision using
`inventory.compare`, then choose its branch actions and State/Stay destinations.
For instance, check Shield count >= 1 before an equipment-related action. The
same leaf works in callable flow decisions and menu visibility/enabled conditions.
No generated source variable or extra event handler is needed. Use existing
individual response and menu-entry operations; discovery supplies the leaf schema.

The public-operation tests construct these checks from an empty project and
extend the public pickup walkway: no item shows the false branch, walking onto
it changes the next check, rooms preserve the count and restart resets it.
They also exercise nested flow/menu predicates, referenced-deletion rejection,
save/reopen and undo/redo. Collection occurs after the accepted movement event
chain, so checks inside that same chain see the preceding count. The canonical
dungeon remains unchanged; these tests add no Potion-use or health mechanic.

## Create and edit individual inventory items, API102

The canonical recipe now starts with `project.inventory.configure` and an empty
catalog, then adds Potion and Shield through separate
`project.inventory.item.upsert` edits. It produces exactly the same saved dungeon
as API101. Adding or editing one item does not replace another item's definition.
Restart policy can be changed separately without resubmitting the catalog.

Select an item and call `project.inventory.inspect` to locate its actual pickups,
menu entries and quantity graphics. Use the returned identities to navigate;
do not infer links from names or draw all connections permanently. Deleting a
referenced item fails with its remaining source location. Explicitly retarget or
remove the bindings in the same command batch when that is the author's intent.
The command schema and reference report are specified in
[[Inventory_and_Pickup_Contract]]. This changes the editing workflow, not gameplay
or device support.

## Collect placed items into graphic menus, API101

The recipe defines Potion and Shield items through `project.inventory.set`, then
attaches Pickup components to the existing floor objects using
`scene.pickup.upsert`. Each component names Player as collector, the item and a
quantity. Ordinary world-position/visual bindings remain inspectable separately.

Equipment's Shield entry gains `inventory_item_ref: shield`. The Items page has
a display-only Potion entry, an ordinary sprite and a text object whose binding
has `quantity_item_ref: potion`. Ownership drives whether the entry and its
graphics appear. No manually maintained ownership Boolean or event forwarding
is added. See [[Inventory_and_Pickup_Contract]].

Walking onto each object collects once; room changes preserve inventory and
consumed flags. The explicit loss-restart policy restores both room pickups and
initial counts, and resets the declared equipped-item variable. Source edits
and negotiated host preview are implemented; no firmware/export claim follows.

## Build graphic menu connections individually, API100

The dungeon recipe now chooses V2 object presentation once, places ordinary UI
objects, declares their menu ownership through `scene.menu.scope.set`, then
connects each graphic with `scene.menu.binding.upsert`. No subsequent connection
replaces the whole component or changes another item's wiring.

From an empty menu: create pages and entries, place an object, assign menu scope,
choose its page and optional item, then set its chosen/selected/disabled
appearance. Repeat for additional graphics. Keep input opening in the Player's
ordinary response and navigation in the Menu component. See
[[Menu_Component_Contract]] for command fields and disconnect/delete semantics.
These public operations produce the same canonical source as API99; gameplay,
appearance and device readiness have not changed.

## Consistent handler endings, API98

All canonical ordinary and shared handlers now use response graphs. Conditions
appear only where the author makes a decision. Interaction, opening the menu,
chest feedback, loss and Door inputs are straight action sequences ending in
Stay or a State. Restart and room changes end at declared Scene exits.

Create the destination using `scene.restart.add` or `scene_exit.add`, then set
the response return node's `scene_exit_ref` and `target_scene` to the returned
values. Never combine that ending with a State target. Game-level handlers own
Scene replacement; reusable objects emit outputs to those handlers.

The source grammar is now consistent across this example. The remaining reusable
Finish player turn flow is intentional composition. Studio still needs to prove
the complete workflow through its UI, and device qualification is separate.

## Individual handler construction, API97

Player movement now uses the same explicit branches as Patrol. Declare four
adjacent destinations (left/right/up/down). On each directional input, check the
corresponding destination: Clear -> set facing, move there, call Finish player
turn, Stay; Blocked -> set facing, Stay. Author these through `scene.response.set`.
The direction is known from the input, so checking does not require changing
facing first or passing scratch coordinates between handlers.

Player owns its position and facing. The reusable Finish player turn flow owns
the turn count and ordered patrol sends; it has no collision decision or movement
action. Sharing that action sequence is deliberate composition, not a target to
remove every flow. The same checked destination must appear in the Move action;
validation rejects a move into a different or unchecked cell.

`scene.response.set` and `scene.response.remove` now edit one ordinary or shared
handler directly. Select an existing machine/event, build its connected response
nodes, and submit that handler. Existing guarded routes require explicit opt-in
to conversion. See [[Behavior_Event_Response_Contract]] for addressing and schema.

The dungeon recipe creates the patrol definition and then adds its two Turn
responses and Check Target response through these commands, in each room.
Check Target is now an explicit adjacency decision: Beside player -> emit Caught
-> Stay; Not beside player -> Stay. Turn delivery order and game rules are
unchanged. Tests still rebuild the whole example from an empty project and drive
its progression; this is not a claim that Studio already exposes these edits.

## Common responses and graphic navigation, API96

Read [[Composable_Logic_and_Menu_Design]], [[Behavior_Event_Response_Contract]]
and [[Menu_Component_Contract]]. Machine count is not an acceptance criterion;
understandable responsibilities and explicit bindings are.

Ordinary machines now support the same event-owned decision graph as Patrol.
Create the trigger, condition and labelled branches, then put ordered actions
and State/Stay endings on each branch. Public tests start with an empty project
and exercise input, named-event and timer responses, save/reopen and undo/redo.

The dungeon recipe now creates V2 menu pages and ordinary screen-space objects:
text and a selection marker on Pause; sword/shield graphics and markers on
Equipment. Bind those objects to page/entry identity and selected appearance.
Define directional neighbors for Equipment. This replaces automatic text-list
rendering without changing the gameplay, drafts or pause policy.

For custom item behavior, add a menu-owned machine and an entry that sends its
declared input. Author the response normally. For collected items, use a bounded
catalog with visible/enabled conditions. No State per entry is required.
`test_composable_authoring` constructs this independently and verifies that menu
timers run, gameplay timers pause, consumed entries disappear and Back still works.
General runtime collection binding and device export remain unavailable.

This is a backend checkpoint for review; another GUI rollout is being held until
the authoring model is agreed. Automated source construction is not proof of
Studio usability.

## Patrol responses, API95

The current recipe authors each patrol Turn as one event-owned decision graph.
See [[Behavior_Event_Response_Contract]] for condition nodes, labelled branches,
actions and State destinations. Construct the Clear branch to Move then Stay,
and the Blocked branch to Face opposite then Enter opposite State. There are no
duplicate Turn handlers in either direction State. Host tests cover persisted
structure, atomic invalid edits and unchanged game progression. Studio must still
prove these operations are usable through its editor.

## Empty-project reconstruction, API94, 2026-10-30

This section supersedes the migration notes below. The canonical path remains
`examples/authoring/dungeon.peepproj`. `tools/authoring/author_dungeon.py` builds it
from `project.create`, raw map/media and public edits. Completed project, Scene
and catalog documents are not recipe inputs. The older construction test copies
declarations and reconstructs an existing graph; it is regression coverage, not
empty-project authoring proof.

| Author decision | Public operation / saved concept | Visible result |
| --- | --- | --- |
| Create project | `project.create`, Scene schema 2; optional `initial_scene_id` | Empty Scene |
| Create Player | Inputs, States, `scene.machines.set` | Playing/Caught; all game controls belong here |
| Import assets | `asset.upsert`, `animation.upsert`, audio operations, `map.import` | Raw art, sound, map grid/layers/entities |
| Bind Player and camera | `map_scene`, `world_positions`, named facing, occupancy, camera component | Spawn viewport, Follow and clamp |
| Author movement | Directional response, destination clear/move, `facing.set` | Each input shows Clear/Blocked; successful branches share Finish player turn |
| Add objects | Behavior definitions, instance/entity/target bindings, declared inputs/outputs | Chest, Door and two independent Patrols |
| Set turn order | Direct instance sends in successful-move flow | A turn, B turn, A adjacency, B adjacency |
| Add loss and destinations | Player handlers; `scene.restart.add`, `scene_exit.add` | Caught/B restart; Door Opened room change |
| Add Pause Menu | `scene.menu.set`, page/entry edits, draft binding | Pause root and Equipment submenu |
| Connect opening | Playing/B: `{"kind":"menu.open","menu_ref":"equipment"}` | Visible game-to-menu action |

`scene.machines.set` remains the public transactional graph-edit transport. The
recipe constructs source records through it; it does not load a completed graph,
assemble binary instructions, infer relay events or execute alternate game rules.
Studio must expose actor/grid bindings and graph edits individually rather than
requiring manual JSON or a call to this whole-dungeon recipe.

Facilities connected while building:

- **Open Menu** names the component on an ordinary root input route. It uses the
  component's visibility policy and existing pause/input/audio lifecycle. It must
  be the sole action of a deterministic route without State/Scene change. Flow
  and queued-event opening remain unavailable and must be reported explicitly.
- `scene.restart.add {scene_id, display_name?}` creates an unwired destination
  for fresh activation of that Scene. Connect a route to its returned
  `scene_exit_id`/`target_scene`. Package variables survive; no handler is invented.
- Player can own confirmed equipment changes; a separate empty owner is unnecessary.

At Equipment, A stages a choice and B returns to Pause. Apply and resume commits;
Cancel and resume/root B discard. Navigation belongs to the component; opening
belongs to Player's visible B handler. These responsibilities stay inspectable.

Each recipe checkpoint verifies undo/redo and save/reopen. Playable checkpoints
also start public preview. `test_dungeon_from_empty` exercises normal inputs for
collision, ordered turns, progression, room change, pause and restart, then
compares the built documents with canonical source. **Studio usability must still
be accepted by repeating the sequence in the actual UI.** Complete object
prefabs/overrides, the UI's binding tools and discoverable Menu workspace are not
proved by a script. Device export remains refused; do not claim full authoring
completion from successful preview.

## Earlier migration notes (historical)

Current Studio integration steps and the distinction between public preview,
reference hardware evidence and unavailable general export are in
[[Studio_Dungeon_Pause_Menu_Integration]]. Continue with the same canonical source.

For the next menu authoring model, see [[Menu_Component_Contract]]. Public
`scene.menu.*` commands now add Scene Menu source, hierarchical pages/entries,
choice/apply bindings and presentation configuration. Save/reopen and undo/redo
are connected. Negotiate `scope_host: {version: 1}` to preview navigation,
hierarchical Back, scrolling, staged choices and Confirm/Cancel in an admitted
machine Scene. Existing input/audio handoffs remain required. Studio should
inspect component pages/entries and the `menu_component` snapshot, not reconstruct
navigation with handlers. Device execution remains unavailable. Both canonical
rooms now use the component: one Equipment page, two typed choices, shared
controls, a navigation cue and the gameplay apply-owner binding. Reload the
checked-in source explicitly; updating the backend does not rewrite a loaded copy.

To author this menu from nothing, declare the equipped package variable and its
gameplay writer, add a Menu with an opening condition, bind one draft to that
variable, and add the Sword/Shield choice entries. Set initial selection from the
draft, stage-on-navigation, and Confirm-on-Activate. Map Previous/Next/A/B once.
No initialization events or per-item navigation States are needed. A submenu
adds a page and an entry referencing it; the engine retains selection, drafts
and Back behavior. The ordinary State-based menu path remains compatible for
authors who explicitly choose it.

## Current semantic source

The canonical rooms now use the supported author-facing facilities, rather than
only demonstrating their legacy lowering. Start with a map/camera component and
Player world position/facing. A directional input sets facing and invokes one
checked-destination flow. Successful movement sends the explicit patrol-turn
policy; its four actions address the actual patrol instances. No manual bridges
or numeric facing dispatch are needed.

Add Chest and Door behavior inputs/outputs and approach configuration. Chest
Opened runs its presentation and unlocks Door; Door Opened changes room. The
concrete source still has separate presentation bindings: this is not yet a
complete Chest prefab that packages all those references. The menu workflow
below uses the same public source and scopes. Camera no longer needs a machine.

`migrate_dungeon_semantics.py` demonstrates a reversible migration of the known
reference using public edits. It is not proof of an empty-project Studio workflow;
that remains a separate usability acceptance. See the current handoff for exact
source fields and device limitations. Older numeric/bridge examples below are
historical compatibility material, not instructions for rebuilding this dungeon.

## Current menu preview workflow

The canonical dungeon now demonstrates this directly in both rooms. B while
Playing opens Equipment; arrows choose Sword/Shield, A confirms, B cancels.
B while Caught retains room restart. Equipment is package state, not a new combat
rule. No additional menu example needs to be opened.

The public-command construction is `tools/authoring/add_dungeon_pause_menu.py`:
add screen-space menu objects and selection States, a menu-owned tentative value,
an equipment-owner machine and package value; then connect initialization,
selection, Confirm/Cancel and the scope declaration in one editor transaction.
It refuses projects that already have scopes. The checked-in dungeon already
contains this result. `test_dungeon_pause_menu` verifies construction, undo/redo,
save/reopen and execution of the complete source. Primitive gameplay tests keep
their menu-free setup explicitly in test code, never in the production exporter.

Authored gameplay/menu scopes can now run through the public service when Studio
negotiates `scope_host:{version:1}` on `project.preview_reset`. Discover
`execution_scopes.preview_adapter` and follow its input-generation, held-snapshot,
audio-stop and menu-completion protocol; see [[Authorable_Dungeon_Design]]'s
**Public scoped preview adapter** section. Do not call private executor methods.

Build menu-owned choice variables, a gameplay-owned Confirm handler, an optional
menu entry initializer, then ordinary input routes containing `menu.open` and
`menu.close`. Test open/select/Confirm, reopen/Cancel and shell interruption via
public service requests. The opening/closing held input must not leak. Input
acceptance is not a completed menu transition; inspect lifecycle `committed`.
The world and accepted inventory apply publish before gameplay regains controls.

This is host execution support, not a finished prefab or firmware export. Studio
still needs its host audio/input consumer. Scoped calendars, Live Overlay and
general device export remain unavailable. The explicit qualification build has
now run on hardware; this does not qualify arbitrary edited projects. Old preview clients receive explicit
refusal. The source-only checkpoints below record the implementation sequence,
not the current negotiated host capability.

## Historical foundation checkpoints

Menu preparation is now editable as optional `machine_logic.execution_scopes`:
assign every machine, instance and presentation object to gameplay or menu;
give each timer an explicit machine receiver; map menu input action IDs directly
to menu-owned machine events. Shared behavior definitions stay shared. See
[[Authorable_Dungeon_Design]] for the exact source shape.

This checkpoint tests public edits, save/reopen, undo/redo, ownership diagnostics
and explicit refusal of unsupported execution. It does **not** yet satisfy the
inventory Pause Menu acceptance step. Opting in disables whole-project preview
and export until scoped timing/input/audio lifecycle is connected. Do not add
manual disable-event lists or convert the canonical dungeon to compensate.

The timing increment privately tests the existing executor with separate
gameplay/menu clocks: relative timers and animation/effect progress hold while
the other scope advances, and shell-style suspension preserves that selection.
The source-editable open/close increment is described below. Public
preview/export remain unavailable for scoped source; hardware is unchanged.

The input increment privately qualifies exclusive menu delivery through those
declared mappings. Unmapped controls cannot reach gameplay; held controls and stale
queued events cannot cross focus changes. Shell Resume retains menu focus and waits
for a fresh input snapshot. These are internal executor tests, not public open/close
commands: audio-owner adaptation, input adaptation and public menu execution still
need connection before the bottom-up Pause Menu step is executable.

The audio increment privately qualifies stop-and-discard at focus boundaries:
queued gameplay cues are removed, submitted requests require a matching stop
receipt, menu cues retain separate ownership, and shell Resume never replays
discarded sounds. These are simulated owner acknowledgements, not audible or
hardware evidence. Public scoped preview and export remain unavailable.

The lifecycle increment privately coordinates open/close without a Scene reload:
world parent masks are saved/restored, normal input is fenced, relative clocks hold
during the audio-stop wait, and the target frame publishes before focus changes.
Timeout/cancellation/failure keeps the prior scope; shell interruption returns to
the previously committed menu/gameplay state. These tests do not yet provide the
public inventory Confirm/Cancel workflow.

The inventory increment adds a saved optional `menu.confirm_receiver` inside
`execution_scopes`: choose a gameplay machine and its named apply event. Construct
menu-owned selection variables and gameplay-owned equipment variables, then author
guarded apply handlers on that owner. For now those handlers may only write owned
variables, without State changes or other effects. Private tests prove Confirm
applies once before controls resume, while Cancel/failure leaves gameplay unchanged.
Staged menu state survives a failed close and shell interruption. It is not implicitly
reset on reopen without the explicit entry handler described below. Save/reopen
and undo/redo work, but public scoped preview/export remain explicitly unavailable.

The action increment makes this construction source-editable:

1. Give the gameplay B route the sole action `menu.open`.
2. Bind `menu.entry_receiver` to a menu initialization event. Author its guarded
   variable assignments and, if desired, an explicit target for the base menu State.
3. Map controls to menu receivers and author ordinary selection/submenu logic.
4. Give base-menu B the sole action `menu.close` with `disposition: cancel`;
   a confirm route uses `disposition: confirm` and the declared gameplay apply owner.

New-open initialization commits once before presentation; shell Resume preserves
the staged choice instead of initializing again. Requests cannot share a route
with other actions/State changes or arrive through queued forwarding in this first
slice. Private tests drive this through normal input dispatch, including maps.
Source save/reopen/undo/redo work, but this is still not executable public preview:
input/audio adapters and scoped calendar policy remain unconnected. Do not replace
the readiness diagnostic with private calls or hand-built disable-event chains.

The accepted next-step contract is [[Authorable_Dungeon_Design]]. The existing
construction regression below proves source persistence and execution, not that
its compiler-shaped forwarding/bridge workflow is usable by a game designer.
New acceptance must construct the relevant logic from an empty graph through
meaningful public operations. Preserve the current example as a behavior reference
until its replacement passes that workflow and hardware qualification.

New direct-send construction: once two patrol instances exist, a turn response
can contain `send_event(instance_ref="patrol", event_ref="turn")`, then the same
action for `patrol_b`, then each instance's `check_target` input. These are ordered
queued deliveries, not inline calls. Authors choose recipients and their inputs;
they do not add `enemy_step` forwarding events. The JSON form, discovery and
remaining limitations are specified in [[Authorable_Dungeon_Design]]. The legacy
construction regression below is retained as a behavior reference, not a required
workflow for new authors.

For newly authored v3 behaviors, declare the public `interface` inputs/outputs
first. Patrol exposes `turn` and `check_target`, and emits `caught`; each instance
connects that output to the game-level receiver. Internal events are not choices
in an instance-input picker. Mark actor-facing references/properties with
`semantic:"facing"`, then use named `facing.set`/`facing.compare` operations in
movement, behavior logic and presentation predicates. The integer transport
mapping stays inside the backend/adapter. Existing source is not auto-converted.

For new cardinal movement, declare a destination against the placed map actor,
then build a flow: change facing if desired, check `destination.clear`, and on
the clear branch run `destination.move` followed by the authored turn event.
The blocked branch can return or perform authored feedback. The destination
supplies the map-grid step; no copied X/Y arithmetic or collision-result variable
is needed. Keep check and move in the same flow, and recheck after any actor
position/solidity write. `destination.blocked` is available for explicit rejection
responses. Named-cardinal and facing-relative Scene destinations are supported
in host preview. For one "move forward" flow, use `direction:"facing"` and the
actor's semantic `facing_ref` in the destination cell. Turn before checking;
turning between check and move requires another check. X/Y share the flow's
writer. Explicit-cell destinations use `cell:{kind:"cell",x:8,y:6}` in map-grid
units, with the same check/move flow and common X/Y writer. This checks the chosen
landing cell only: it does not find a path or check cells crossed. Use adjacent
cells for walking. Literal cell coordinates, persistence and host preview are
supported; behavior-local destinations and device execution remain pending.
The existing low-level construction tests below are retained as a reference.

For a new map camera, explicitly set `map_scene.camera` to Manual or Follow instead
of legacy `initial_camera`. Follow selects a placed occupancy actor, optional
world-pixel offset and default-on clamping. The viewport centers on actor origin
plus offset; `(16,16)` centers a 32-pixel sprite. No camera-coordinate writer or
camera flow is needed. A transition or callable flow can use `camera.look_at`
with a world-pixel focus position, then `camera.follow` to resume tracking.
Accepted movement updates the follow viewport before presentation; rejected
transactions leave both unchanged. `test_camera_source` constructs this through
public edits and covers preview/save/reopen/undo/redo. The existing canonical
camera flow below remains supported, not silently converted. Device camera
support and timed panning remain pending.

For visibility, add `map_scene.visibility:{}` and author `visibility.world` or
`visibility.layer` actions with Boolean `visible`. Select a background layer by
its stable ID; the collision layer is not a visual target. World visibility masks
backgrounds and world-bound sprites while leaving screen-space HUD/menu objects
alone. Continue using `object.set_visibility` for individual actors. Restoring
the parent preserves each child's settings. Hidden walls/actors still collide,
interactions and sound still work, and gameplay/timelines keep running. This is
a presentation control, not a pause implementation. `test_visibility_source`
constructs the controls through public operations and checks persistence,
transactions, rendering and gameplay independence. Actor groups and device
visibility/preparation support remain pending.

For interaction, first place a stationary behavior instance and declare its input.
Add it to `machine_logic.interactables` with permitted approach sides, then add
`interact_ahead` to the player's A response, selecting the player entity and its
named facing reference. The chest's `below` side means player-facing-Up. Optional
eligibility uses a Boolean property of that target; no match is a no-op or an
explicit queued Scene event. The action also works inside a callable flow.
Do not reconstruct legacy query bridges. Discovery `interactions` and
[[Authorable_Dungeon_Design]] specify current stationary-target, ordering and
host-only boundaries. `test_interaction_source` exercises public construction,
save/reopen and undo/redo without migrating the canonical example.

Status: public API93 construction path with reusable patrol target reports,
updated 2026-10-26. Public device export remains separate.

The dungeon must be constructible from ordinary States, events, checks, actions,
flows and bindings. Opening the completed example is not sufficient evidence.
Studio owns the visual editing experience; PeepOS owns validation and execution.

## What is now tested

`tools/authoring/tests/test_dungeon_construction.py` removes all gameplay routes,
bridges and executable flow nodes, then builds the logic through
`project.apply_commands` with `scene.machines.set`. Each accepted stage is saved,
loaded from disk and opened again through the public service:

1. Scene machine owners, State membership and event declarations, without routes.
2. Map roles, collision/occupancy, world references and presentation bindings.
   Flow-owned properties initially reference declared flows that only return.
3. Unbound shared definitions with local States/properties and empty handlers.
4. Chest, Door and Patrol checks/actions, before binding any instances. Player
   movement uses ordinary Scene routes and collision decisions, not an instance.
5. Each independent entity instance, bound to its shared definition.
6. Named Scene-to-instance event bridges and per-instance outgoing Caught
   connections to Round. Both patrols bind the player as their read-only Target.
7. Camera and movement flow nodes. Adjacency is a reusable Patrol condition,
   not a Scene flowchart that enumerates enemies and subtracts coordinates.
8. Scene handlers, grouped by their owning machine.
9. Fresh-entry event connection.

The resulting graphs equal the canonical source, including route precedence.
Public preview then checks player movement, patrol response, restart, chest
opening and door transition to the second room. A bridge to an absent instance
is rejected without changing the project or its revision.

This test uses the existing canonical art, imported map, objects, variables,
State declarations and Scene destinations as a scaffold. It reconstructs logic
from the canonical source specification; it does not invent new gameplay or
prove the complete new-project/import UI. The existing dungeon preview tests
remain responsible for detailed collision, loss and presentation regressions.

## GUI implementation contract

- Use the ordinary States workspace for both Scene machines and shared behavior
  definitions. A definition can exist before it has instances or incoming events.
- A UI action such as Add transition edits the source graph and sends
  `scene.machines.set`; a separate backend command per graphical gesture is not
  required. Preserve unrelated graph fields. Use the current project revision.
- Keep the author-visible operation small even though the transport replaces a
  complete graph. Add a State and assign its machine ownership in one
  `project.apply_commands` transaction: all Scene States must have owners.
- Declare an event before connecting it. A declared event with no handler is not
  a missing reference. A bridge naming an absent instance is a missing reference
  and must not silently execute as a no-op.
- Show explicit source and destination event names for bridges. Show instance
  bindings separately from reusable logic and from Scene-owned presentation.
- Preserve action and route order. In particular, movement completion must follow
  the actor's move, and the patrol receives a turn only after a successful move.
- Use discovery for supported checks/actions. Shared behaviors currently support
  local property actions, collision/property checks and named events, not the
  complete Scene action set. Audio/effects/presentation remain Scene-owned.

## Boundaries still open

Unbound definitions are supported; arbitrarily broken references are not. There
is no public persisted prefab/draft document with unresolved entity bindings,
no prefab import wizard and no automatic binding prompt contract. Do not claim
these based on successful incremental construction. A future prefab layer must
compose these primitives and explicitly distinguish shared instancing from an
independent copy.

Public dungeon preview is supported; device export remains unavailable. These
construction checks do not change firmware, qualify hardware timing or require
a flash. API93 discovery is unchanged by this handoff update.

## Focused verification

From the PeepOS repository in PowerShell:

```powershell
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:PYTHONPATH = 'tools/authoring;tools/authoring/tests'
python -m unittest test_dungeon_construction -q
```

Expected: one passing integration test. Its multiple persisted construction
stages are sub-checks, not separate test cases.
