# Dungeon authoring reference

## Reconstruction restart — API114

Use ordinary **New Project**, which creates Egg entry → Main with an empty V2
Scene and no gameplay. The managed progress shortcut has been removed; use
Open Project or Reopen saved project for your own files. First milestone:
create a map asset from the Map palette, choose its
dimensions in the inspector, choose imported Assets artwork with Paint tile,
paint the three fixed layers, explicitly Save and reopen. Open → Reopen saved
project discards unsaved work with confirmation. Creation/painting must never
generate a player, machine, Scene attachment or gameplay layout draft.
API114 native map edits use map.create/map.paint/map.tilesets.set with normal
revision/history; no .tmj source file is written. API115 restores Columns and Rows
in Map properties via map.update. Tile pixel size stays fixed. Shared attachments
and object positions are preserved; painted cropping is rejected.
Maps appear in the project hierarchy under **Unattached maps**. Drag the named map
onto **Main** to attach it; Main expands and shows the map as a child. Select that
child to open its canvas and properties. Map properties no longer contain attachment
controls. Imported maps ask for layer roles at the target Scene; native maps use
their fixed layers. Replacing a Scene's map asks first. The unlink control detaches
the reference without deleting the asset. Shared maps appear under every Scene using
them, with a Shared badge. Attachment adds no objects or machines, leaves base colour
inherited, supports undo/redo and requires explicit Save.
Next, select the map beneath Main, choose **Objects** in the palette and click a
cell. Use **Select** to click or drag the new object. Its inspector exposes Name,
Column, Row and optional Artwork. Name it Player if desired; the name does not
install movement, collision responses, machines or input handlers. Artwork can
be assigned after importing it into Assets. The Objects layer belongs to Main,
not to the shared map asset. Box select and Delete affect only selected objects;
the inspector also provides Delete object. Undo/redo works normally; Save explicitly
when ready. Deleting an entity keeps its visual source and any gameplay references.
The older recipe below is legacy-reference
context, not instructions for configuring the incremental editor.

## Current reference — API112, 2026-11-04

Use **Open → Dungeon (working copy)** to inspect a fresh editable copy of the
current PeepOS canonical dungeon. The persistent
`authoring/Dungeon authoring.peepproj` reference has also been refreshed from that
source, with the previous copy backed up outside the repository. Restart Studio
for the updated backend and reopen the project; an already loaded document is
not replaced in memory.

The two-room reference loads without validation or build issues and builds
through public `project.build_package` under `hw6_authored_maps_v1`. Studio's
export-readiness UI still needs integration with that profile.

Use the complete reference as the target, and your own ordinary new project to
test construction. Agents test disposable projects, not the user's acceptance project.

The States workspace now supports inspection of the current response graphs.
Select a Player input, use **Fit response**, and follow Clear/Blocked through
its action nodules to the ending. Click an action to inspect its authored fields;
double-click a callable-flow action to open that flowchart. Select a send action
to reveal its receiver in the selected instance's context. Shared Patrol
responses use the same renderer. Nothing is inferred as executing in authoring
mode; observed branch highlights require a successful backend trace record.

Map actor selection covers imported map entities and Scene-local placements.
Click the Player, either Patrol, Chest, Door or a pickup with artwork shown or
hidden to see its selection outline and inspect its position, artwork and binding.
Inspection does not require movement/deletion support. Existing local placement
editing remains available; imported actor movement/deletion is still unfinished.
Unbound map markers are dashed and labelled separately, including the old imported
Patrol B marker beneath the Scene-bound instance. Selecting never rewrites bindings
or removes those markers. This selection fix needs a GUI reload, not a backend
restart. `node tests/map-actor-inspection-backend-check.cjs` checks both rooms after
compiling the tests with `tsc -p tsconfig.test.json`.

This pass does not add response-graph editing or the remaining Menu v2,
inventory/pickup, actor-output/template and export controls. Do not use the old
transition forms to replace a response. The two-room renderer and source
round-trip checks pass; the visual layout still needs interactive acceptance.

## API110 integration: first construction slice (2026-10-31)

This construction slice began with the API110 audit, commit `1b8d26d`. The older API94
walkthrough below is historical; its Menu/flowchart details do not establish
support for the current response graphs or graphic Menu v2. Those integrations
are separate work.

Historical API110 workflow below: its managed progress shortcut has been removed.
For current construction use ordinary New Project and explicit Save.
Do not use the populated canonical example as the acceptance test for creation.

In **Map**, click **New map** in the canvas palette. This immediately creates a
blank 16 × 12 grid with 32-pixel cells, two backgrounds, collision and actors.
The same Map palette icon selects the existing map's properties in the inspector;
it does not create another map. Use the palette's **Paint tile** and **Erase tile**
tools, choosing **BG1**, **BG2** or **Collision** using the icon buttons at the right
of the top Map toolbar. **Actors** returns to object selection/movement. Each
layer has its own eye button to show/hide it without changing the editing selection;
selecting a hidden layer reveals it. The image button beside Actors switches between
artwork and placeholders. Each stroke is one undo step.
Wheel zoom above 100% steps through 200%, 300% and so on, up to 800%, around the
pointer. Reduced views use filtering to keep detailed tiles readable. Reset view
still fits and centers the map, including fractional scales when needed.
Import spritesheets once through **Assets → Sprites**. Select **Paint tile** and
choose the existing sheet in the inspector. Click one tile, or drag a rectangle
across tiles to make a group stamp. Hover over Background 1 or Background 2 to
preview the group, then click to place it. Dragging repeats whole groups anchored
to the first press; it does not smear overlapping copies. One stroke is one undo
step. Stamps clip at map edges, and empty slots in a partial spritesheet row are
skipped. Clicking a single tile returns to a one-tile brush. The initial white/black
brushes remain available. Group stamping requires a **full Studio restart** for
the main-process paint transaction update.
The palette uses the supplied paint-tile, erase-tile and Player icons; the camera
icon identifies the existing follow-camera setting. Collision
painting remains a separate red blocking brush. Actor placement is independent;
Studio creates the empty backend object container internally. No Tiled setup is
needed for this workflow.

This increment supports regular PNG grids matching the map cell size, without
margins or spacing. Set cell size before adding sheets; columns and rows remain
resizable afterward without losing tile references. Images are kept as immutable
project source so import, painting, undo/redo and save/reopen preserve artwork.
Selecting an Assets sheet creates its required map-image dependency internally,
with the same converted pixels/alpha and a stable Assets identity. No second asset
import is required. Reselecting the sheet refreshes changed artwork while retaining
tile IDs; incompatible frame-grid changes are diagnosed rather than remapping paint.
The picker lists incompatible sheet sizes with an explanation. For example, a
16px source imported at 2× has 32px frames and requires 32px map cells.
The public backend remains responsible for preview and package compilation;
used-tile device packaging is not implemented by this editor increment and general
map device export remains gated. A full Studio restart is required for the new
spritesheet import bridge.
The current public preview also rejects terrain-only Scenes without any world
reference/position binding (`world_logic_source.prepare` reports "requires exactly
one map asset"). Studio does not invent a Player/binding to bypass this; painting,
saving and Map workspace inspection remain available. Rendered-preview coverage
uses an explicitly authored Player. This is a backend integration gap for OS.
Shrinking across painted cells is rejected rather than silently discarding them.
**Attach map** and the separate tile-picker popout have been removed from the
canvas palette. Existing imported map records remain preserved; **Assets → Maps**
remains their library editor. Native creation is the primary construction workflow.

Native maps use Studio-owned source under `assets/studio-maps/` and the public
`map.import` / `map.reimport` transactions. Accepted backend snapshots remain
authoritative. Undo/redo and reopen synchronize that source; runtime and validation
stay with PeepOS. No private fixture compiler or GUI game engine is used.

Drag **Player** from the canvas palette to a cell, or select its tool and click
the map. Configure the placed Player's sprite or animation in its inspector. Choose
an existing controlling machine or the explicit **Create Player machine** option.
World X/Y, named facing, occupancy and the world-to-artwork binding are created
together. Optional **Camera follows this Player** uses the public camera component.
The new machine has no movement routes: input/decision authoring is the next slice.
Map attachment and layer assignments are saved independently of Player setup.
A Player without artwork remains selectable and editable without blocking terrain
attachment. Before the Scene has a machine, the complete attachment is stored in
Studio's project metadata; no machine or wiring is invented to satisfy the public
runtime schema. Once a machine exists, saving synchronizes its public map binding.
Run/build reports unfinished Player configuration or the missing Scene machine;
those requirements do not prevent attaching, painting or saving a map.

The palette's **Select / move** arrow is the default tool. Both drag-to-place and
click-to-place return to it; Escape also selects it. Click the Player artwork/marker
to edit its properties, then drag directly to another cell. Delete/Backspace on
the focused canvas or **Delete Player** in the inspector deletes the selection;
undo restores it. These interactions also work before artwork is configured.
Deleting a configured Player removes its own map bindings, preserves machines
and other logic, and retains backend diagnostics for any remaining references.
Wheel zoom and middle-button pan remain available. The inspector shows the selected
item's properties; the full Scene-components panel remains in the States workspace.
This placement inspector edits the Scene-local Players
created by this tool. Imported actors and their existing bindings are preserved.
Existing artwork can still be edited through the ordinary object tools.

Removing a map in Assets clears its Studio attachment and map selection while
preserving an unfinished Player's settings. Click the Map palette icon to create a
replacement; the retained Player draft then references the new map. Undo/redo
restores map records and their Studio attachments together. This also recovers
older saved projects reporting a missing bound map: reopening clears the stale
editor reference immediately, retaining Player setup and marking the repair for
normal Save. Source files are retained,
and maps referenced by executable logic remain subject to backend deletion checks.
This deletion/replacement update requires a **full Studio restart**.

Incomplete setup is stored as a Studio draft, included in Save and undo/redo.
Run reports the specific missing binding or backend diagnostic. New public records
are submitted atomically with `project.apply_commands`; existing routes, event
ordering, presentation, scopes and other actor definitions are preserved.
Typechecks, unit tests and a disposable from-empty public-service integration
test cover placement, undo/redo, save/reopen and preview. Desktop interaction
acceptance remains a user check. The original first-slice update required a full
restart for main-process draft persistence. The persistent progress shortcut and
native map tools also require a **full Studio restart** (main/preload changes).
`npm run test:native-maps` checks creation from empty, painting/erasing, collision,
resize, Player placement, undo/redo, save/reopen and public preview in a disposable
project, without copying the canonical source. Desktop acceptance remains with
the user.

## Earlier integration reference

Use **Open canonical dungeon** for the inspection/rebuild exercise. The shortcut
opens an editable copy of the current PeepOS source. The canonical rooms were
rebuilt from public creation operations on 2026-10-30 (API94); reopen them after restarting
Studio. Existing loaded/edited projects are not silently replaced. The persistent
reference was subsequently refreshed for API112 as described above.

This is a reference for developing the ordinary authoring tools. It is not yet
proof that every part can be recreated from a blank project through the GUI.
The missing construction tools are listed below.

## Read and rebuild in this order

| Piece | Where to inspect | Authored relationship |
| --- | --- | --- |
| World and actors | Map; Scene components; object bindings | Map layers, grid and collision; independent Player, Patrol A/B, Chest and Door objects. World coordinates and screen presentation are separate. |
| Player | States → Player | Playing/Caught; one owner of game inputs. Each cardinal input sets named Facing, then calls one movement flow. |
| Movement | Flowcharts → movement flow | While Player is Playing, check `next_cell`. If clear: move, add 1 to Turns, then send directly to patrol instances. Blocked movement updates facing but consumes no turn. |
| Destination | Scene components → Checked destinations | `next_cell` is the adjacent cell in Player's facing, including terrain, bounds and actor occupancy. The check and move use the same binding. |
| Camera | Scene components → Camera | Follow Player with authored offset and map clamping. No Camera machine or camera event is needed. |
| Patrol sequencing | Successful movement branch | Four ordered sends: A Take turn, B Take turn, A Check player adjacency, B Check player adjacency. No relay machine or Patrol turn forwarding event. |
| Patrol behavior | Select a send; open its receiving instance | One Left/Right definition, two independent instances. Self binds each enemy; Target binds Player read-only. On Take turn, move if clear or reverse if blocked. These are alternative responses to one delivery. |
| Caught | Patrol adjacency response and instance outputs | Each patrol checks adjacency and explicitly reports Caught to Player. Player accepts it only while Playing. |
| Interaction | Player/Playing/A; Scene components → Interaction targets | A invokes Interact ahead. Chest is eligible from below, facing Up. No eligible target is a no-op. |
| Chest and Door | Shared definitions/instances; Player event responses | Chest emits Opened. Player plays its feedback and sends Unlock to Door. Door emits Opened to Player's room transition. |
| Collision | Scene components → Collision occupancy | Chest stays solid. Door's solidity depends on the authored key/chest-open condition. Collision, interaction eligibility and visibility are separate properties. |
| Pause menu | Player/Playing/B → Open Equipment → Menus workspace | Pause contains Equipment, Apply and resume, Cancel and resume. A stages a choice in Equipment; B returns to Pause. Apply confirms through Player's variable ownership; root B cancels. No hidden opening interception or separate equipment owner. |
| Restart | Player/Caught/B | An explicitly wired same-Scene restart destination. Add one through the Scene inspector; creation does not invent a response. |
| Presentation | Existing object, appearance, sound and text inspectors | Facing chooses directional artwork independently of State. Keep effects, audio, text, appearance and output wiring in the source. Shared behavior is not a complete object prefab. |

After each constructed piece, inspect its bindings, exercise one response,
undo/redo an edit, and save/reopen before adding the next piece. Start the blank
rebuild with **one Player, one input and one movement check**; a blocked and a
clear cell must produce visibly different results before adding patrols.

## What this Studio pass exposes

- A Menu workspace reachable from the hierarchy, header and Open Menu action:
  add pages/entries/submenus, edit named choices and their values, reorder items,
  change shared controls and inspect the actual State input opening connection,
  initial selection, staging, confirmation, list presentation and navigation sound.
  The source's equipment draft maps Sword to false and Shield to true on package
  `shield_equipped`. Adding a third distinct equipment value requires an integer
  binding; it cannot be represented by this Boolean choice. The editor retains
  invalid intermediate mappings with backend diagnostics rather than inventing
  another variable or changing gameplay.
- For hierarchy, Add page creates an unconnected page. Add submenu entry lets the
  author select its destination. Every non-root page must have one parent. The
  current Equipment page highlights on navigation and stages on A. Its parent
  owns Apply/Cancel. Optional stage-on-navigation requires a choice-only page.
  Back/history/scroll restoration are component behavior, not wiring.

- Direct Machine/Instance recipient and declared event input selectors, output
  interfaces and per-instance outgoing connections. Canvas, inspector and trace
  resolve the authored address; no compiler bridge is inserted.
- Named facing, checked movement and interaction actions in the ordinary action
  selector. New actions have empty bindings until the author selects them.
- World property action fields, including the movement flow's Turns increment.
  Choices use existing declared property bindings; editors do not transfer writers.
- Camera target/offset/clamp; destination binding; interaction input, approach and
  eligibility; and conditional collision occupancy in the Scene/Map inspector.
- Existing shared response input, State membership, destination, collision result,
  property action values and named facing. Existing adjacency and event-output
  controls remain available.
- An automatically spaced lane for unarranged multi-send self-response paths.
  Saved manual bends and diamond placement still take precedence. Event traces
  occupy a dock beside the local graph and fit flowcharts to their available width.

Unfinished component/interface/flow/action edits stay in the editor sidecar and
survive save/reopen. Public validation determines whether Run can proceed and
reports the relevant problem. No handler, connection or State transition is
invented merely to make an incomplete design executable.

## Construction gaps still to close

- Map assets can be imported, but there is no **Attach map to Scene / choose collision
  layer and grid / Add occupancy actor** control. `SceneComponentsInspector` edits
  existing `map_scene` records and occupancy conditions. Public `scene.machines.set`
  accepts these source records; this is a missing Studio creation flow. Native map
  painting is also unfinished, separately from importing the recipe's raw map.
- There is no **Add world reference / typed property / writer binding** control.
  `WorldPositionInspector` binds existing map entities to objects; it does not declare
  the facing/property references consumed by action and condition selectors. These
  are public `scene.machines.set` source edits, not missing runtime operations.
- There is no **New shared definition / Add independent instance / Add property or
  collision query** creation flow. `SharedBehaviorInspector` adds States/events/routes
  only to an existing definition and presents its local properties/queries as records.
  `SharedInstanceFields` edits existing bindings. The public transport is
  `scene.machines.set` with `instance_behaviors`; the creation controls are missing.
- `SharedRuleFields` edits existing shared property actions, but lacks the complete
  add/remove/reorder action palette. Constructing the recipe's Chest/Door/Patrol
  responses therefore remains an incomplete Studio workflow.
- Complete object prefabs that include artwork, presentation, audio and bindings.

Keep these as concrete editor tasks. Do not replace them with pasted source,
private exporters, hidden runtime behavior or automatic wiring.

## Evidence and handoff

Full Studio restart is required after this pass: Electron's draft persistence
format changed. Use **Open canonical dungeon** again; separately edited projects
are not migrated or overwritten on launch.

Historical preparation on 2026-10-29 used PeepOS HEAD
`d899cefc316d4d2df2654b2051df52f4e16b67cf`, with an already modified canonical
`project.json`. Its manifest SHA-256, also verified on the prepared copy, was
`C9E0410C7C5DB1E9FE5A5E7CEC89671829D521A9606EF437EC8A70EE5859AE7A`.
This is a manifest hash, not a hash of the room files. It does not identify the
current Menu migration. Acceptance compares complete loaded documents and reloads
the current canonical rooms through public project.load.

Headless checks cover complete source preservation, incomplete draft storage,
undo/redo, save/reopen, direct patrol delivery, and a public input-only dungeon
playthrough: menu/Confirm/Cancel, gameplay suspension, shell interruption,
chest/room progression, caught restart and equipment persistence. Audio receipts
are simulated. These checks do not establish GUI usability or audible output.

The next user review should trace Player input → movement check → direct patrol send →
one patrol receiver, then Chest → presentation → Door, and edit one rule in each.
Also open the Menu workspace from Player's Open Equipment action, rename a choice, add a linked page,
change a control, undo/redo, save/reopen and Run. Runtime page, selection, scroll
and staged values appear in the workspace without changing source.
Keep other event connections hidden. Review the resulting diagrams before calling
this a usable authoring checkpoint.

Public host preview is supported through the negotiated adapter. General device
export remains gated. Historical hardware qualification does not qualify this
migrated camera/destination/interaction source for general Export.
