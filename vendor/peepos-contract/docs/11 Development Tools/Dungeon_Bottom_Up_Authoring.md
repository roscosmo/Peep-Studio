# Dungeon bottom-up authoring

New-model design: [[Authoring_Foundations_Contract]] defines the runnable starter and reversible unfinished workflow, reusable flow parameters/outcomes, terminal State changes, linked definitions and preview debugging. These are agreed future semantics, not replacements for the implemented workflow below until explicitly delivered and migrated.

API114 extends the opt-in [[Incremental_Authoring_Foundation]] workflow: standalone
map assets, independent Scene attachments/entities, persisted unfinished source,
explicit-save tile transactions and individual machine deletion. Actor/template
editing and visibility groups now use those independent entities. Read that
contract and per-Scene discovery: group visibility remains preview-only; supported
actor expansions use normal public export readiness.
Existing dungeon source and its API112 hardware qualification are unchanged.

Existing dungeon workflow: API112, 2026-11-04. The supported authored map path can be edited,
previewed and exported through public operations, and the reference has passed
hardware checks. [[Studio_Authored_Map_Export]] defines its exact device subset;
[[Authorable_Dungeon_GUI_Review]] defines Studio acceptance. Historical milestone
notes are retained in [[Dungeon_Bottom_Up_Authoring_History]], not used as current
feature restrictions.

## Build from an empty project

`tools/authoring/author_dungeon.py` starts with `project.create`, imports artwork
only, and constructs the game using public editing commands. It is reproducible
backend evidence, not a shortcut that Studio should require an author to run.
At each stage, save/reopen, undo/redo and preview through the public service.
Studio must expose those individual author operations without private JSON edits.

1. **Create the Scene and import the map.** Bind its world grid, two visual layers
   and collision cells. Add/configure the Scene camera; actors use world cells,
   UI uses screen coordinates. Choose White or Black base colour in map settings
   without using a tile layer. This is `machine_logic.map_scene.base_colour`, set
   with `scene.machines.set`; omission is white. See [[Map_Base_Colour_API112]].
2. **Place Player and author movement.** Give it named facing. For each directional
   input, check a named adjacent destination. Clear changes facing, moves to the
   checked destination and finishes the turn; Blocked changes facing without
   consuming a turn. No author-managed temporary coordinates or collision relay
   events are needed. Configure camera Follow/offset/clamp and verify spawn view.
3. **Build one Patrol.** Create Right and Left States. Each has one Turn handler
   into a Clear/Blocked decision. Clear moves and stays; Blocked reverses facing
   and enters the opposite State. Use `scene.behavior.destination.set` and
   `destination.clear` / `destination.move` with the instance's Self binding.
   Keep check-target/loss behavior inspectable. See [[Behavior_Event_Response_Contract]].
4. **Place another Patrol.** Duplicate the complete actor using
   `scene.actor.duplicate`, change its position and review copied external
   connections. State remains independent while assets/behavior are shared.
   Finish player turn explicitly sends Turn to A then B, then checks A then B;
   the engine does not invent turn order. Offscreen instances still participate.
5. **Add Chest and Door.** Configure occupancy and eligible approach sides; the
   dungeon chest opens from below with Player facing Up. Interact ahead selects
   an eligible actor and delivers its input. Chest feedback belongs to its object
   setup; named outputs bind to game-level progression. Keep key/door behavior,
   loss feedback, restart and room exits ordinary authored responses.
6. **Save reusable assemblies.** Capture a complete Chest/Door/Patrol setup with
   `project.actor_template.capture`. Place a linked instance and supply external
   bindings. Exercise Apply, explicit component-group overrides, Reset and Make
   independent. These are different from independent duplication; see
   [[Placed_Actor_Assembly_Contract]] and [[Actor_Template_Contract]].
7. **Build Pause and its submenus.** Add a root and Equipment/Items pages. Connect
   an explicit `menu.open` action from Playing/B; Caught/B remains Restart. Place
   ordinary screen-space graphics, declare menu ownership with
   `scene.menu.scope.set`, and bind objects with `scene.menu.binding.upsert`.
   Entry labels need not be rendered. Configure navigation/Back without a State
   per entry. Keep cursor focus, pending choice and confirmed value distinct.
   Apply writes through the declared gameplay owner; Cancel leaves it unchanged.
   See [[Menu_Component_Contract]].
8. **Add pickups and inventory-driven entries.** Configure a bounded inventory,
   add item definitions using `project.inventory.item.upsert`, and attach Pickup
   components to placed objects with collector/item/quantity bindings. Add menu
   entries referring to those items and optional quantity text. Walk onto each
   pickup, inspect actual counts and disappearance, then test room persistence
   and the configured restart reset. Do not mirror counts into extra Boolean
   variables. See [[Inventory_and_Pickup_Contract]].
9. **Preview complete transactions.** Test both movement branches, independent
   patrols, Chest/Door outputs, collection, menus and restart/Scene endings. Inspect
   `machine_execution.trace[].selected_response` in the originating instance/State
   context; a selected response can still be rolled back. Static delivery links
   and local State transitions must remain distinguishable.
10. **Export the edited game.** Query fresh discovery and whole-project
    `build_issues`, then call `project.build_package` with the current revision.
    Save its `.egg` and checksum. Install with compatible firmware, then test the
    actual edited game, including menu/shell recovery and STOP2. No private
    qualification builder or canonical source identity is required.

## Device scope versus editing scope

The hardware-tested reference uses explicit cardinal adjacent destinations,
configured camera Follow, approach-restricted interactions, V2 object menus and
bounded inventory. Public device export supports one to eight map-bound Scenes,
all with V2 object menus or all without menus; inventory requires the menu path.
The exporter reports unsupported combinations and exact authored paths.

Runtime camera actions, facing-relative/explicit-cell destinations, general
world/layer/group visibility, interaction No target delivery, legacy list menus
and legacy explicit scopes remain preview-only for this device profile. Ordinary
object visibility and Pause's world-hide/restore work on device. Previewable edits
must remain saveable even when device readiness is false.

General runtime collections/repeated rows, nested prefabs, spawning, smooth
movement, timed camera pans, animated terrain and distance-based activation are
later features. Complete assembly templates currently cover single-behavior
Chest/Door/Patrol setups, not arbitrary multi-behavior or menu/pickup assemblies.

## Evidence and acceptance

[[Authoring_Workflow_Audit]] preserves the API110 host audit. Later public export
and hardware results are in [[Studio_Authored_Map_Export]] and
[[Authored_Dungeon_Hardware_Acceptance]]. Those results do not prove Studio's UI is
understandable. Its acceptance exercise must construct the game through ordinary
editing operations, report the first missing facility, and preserve the author's
rules rather than exposing generated bridge events or binary operands.
