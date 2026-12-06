# Peep Studio new agent alignment

## Studio model routing — 6 December 2026

The author approved automatic Studio delegation: Astra for critical authoring,
persistence, graph semantics and runtime integration; Sol for routine UI work;
Luna for bounded evidence/test execution. See STUDIO_AGENT_ROUTING.md and
.codex/VALIDATION.md. Classify changes, not entire files; delegate before doing
all the work, keep review proportional and tie checks to a stable code snapshot.
Reuse existing handoff/feature plans. No forced context/compaction override.
Existing project/OS boundaries remain. Explicit user commit/push requests override
the historical blanket Git prohibition below. This setup changes no application code.

## Scene UI inspector icon consistency — 6 December 2026

Drawing-tool and selected-object identities share sceneArtworkIdentity and the
existing 44px InspectorIdentity layout. Shared text/formatting and paint/fill
fields use supplied icons in both paths; preserve Text identity for baked text.
Geometry uses the supplied position/dimension artwork. Delete shows the actual
selected object type, and Layers uses the supplied delete icon. Keep actual
Sprite previews and source names beside their type artwork; do not replace the
preview with a generic icon. See browser/PLACEMENT_INSPECTORS.md. This is a Studio
presentation change, without new authoring fields or backend capabilities.

## Unfinished Flow action placement — 6 December 2026

Staged actions inside a Flow record flowId as editor layout ownership. Move them
live and persistently with that Flow, including before configuration/connection.
Flow-owned drafts use the internal 40% drawing scale; dragging into the outer
State workspace restores normal size, with the centre preserved. Insertion rings
follow their destination's size. Origin/legacy callable markers do not determine
execution scope or permanently lock a drawing size. Machine movement carries
its Flow and drafts once. Keep all unfinished/unknown action kinds deletable.
Older marker-only drafts inside an existing Flow recover its layout ownership
on an explicit move; already stranded drafts display at normal size and remain
editable/deletable. Do not invent their lost parent or move saved source on load.
See browser/STAGED_ACTIONS.md and tests/run-browser-staged-flow-actions-ui.cjs.

## Condition/action availability audit — 6 December 2026

See browser/AUTHORING_AVAILABILITY_AUDIT.md before changing either picker.
The author requests per-Scene/context filtering, starting with conditions and
then actions. Map tools should not appear as new choices in non-map Scenes.
The author explicitly chose to keep relevant tools available when resources are
missing, with missing-resource guidance. Preserve existing selected/unavailable
work and all references; filtering must not mutate source or invent readiness.
The audit records fresh API168 discovery, all eight current condition types,
41 distinct current action kinds, inconsistent action-picker policy and the
implementation/qualification sequence. Filtering is now implemented through
shared authoringAvailability and ActionKindSelect policy. Keep ordinary local
Flows ordinary; preserve current unavailable selections and fields. The three
transition composition tools retain their containing-transition placement needs.
Staged GUI machine ownership determines permissions; historical placement markers
and temporary inspector definitions must not accidentally impose callable scope.

## Live and shared State entries — 6 December 2026

The entire border includes the rounded corners. freeEntryPort retains their
existing corner capsule approaches, and stateEntryDrop is the shared preview/
admission calculation. Never restore a 12 px exclusion that rejects corner drops
as zoom tolerance shrinks. Temporary native receivers and legacy handle hover
must remain invisible during wiring; show only the actual entry/insertion cue.
Fresh-project regression: tests/run-browser-state-corners-ui.cjs.

Derive visible entries from actual incoming edges, never saved connection pins
alone. Dropping entries or arrows together combines only their border layout;
do not introduce an executable join. Shared entries elongate like the legacy
corner capsules. Capsule selection/dragging handles the whole group, while an
individual incoming arrow selects and separates its member. Deletion shrinks
or removes the entry as live wires disappear. Retain saved dormant positions for
Undo/reconnection. See BROWSER_VISUAL_SYSTEM.md and the fresh-project regression
tests/run-browser-state-entry-groups-ui.cjs for history and Save/reopen evidence.
Ordering is chosen at drop time along the capsule, with a visible insertion cue
and live wire positions. The same rule handles new wires, individual arrows and
whole groups. Preserve a moved group's internal order; never re-sort it by ID.
Allow in-place arrow reordering without first separating the connection. Persist
the explicit order in arrowOrders with the pin edit, and discard preview on cancel.

## Transition clearance correction — 6 December 2026

Self-loops remain outside their own State with an exposed draggable rail. Recover
folded saved loops for display without writing metadata merely on load. Entry
dragging uses the proposed border side and endpoint bounds; reverse connections
must not fold back into either endpoint. Retain preceding action positions/order
while routing the remaining tail. Other manually crossed nodes remain traversable.
See BROWSER_VISUAL_SYSTEM.md and tests/browser-transition-routing.cjs.

## Shared number field interaction — 6 December 2026

Number inputs support horizontal scrubbing while retaining click/type, native
spinner arrows and keyboard adjustment. Reuse StudioNumberScrub rather than
adding per-inspector drag handlers. Preview locally during a drag and commit
once on release using the field's existing authoring path, bounds and step.
Cancellation restores the starting value; this adds no autosave or layout change.
See BROWSER_VISUAL_SYSTEM.md for the shared interaction specification.

## Condition first pass — 6 December 2026

See browser/CONDITIONS_FIRST_PASS.md for scope, inspector icons and qualification.
New checks read existing state and literal thresholds: Facing, Distance and
Probability, plus expanded Cell clear/blocked location controls. Received values,
completion responses, clocks, aggregation and new behaviour-binding semantics
remain deferred. Conditions keep the common icon/type/check canvas layout and
generic Condition icon on the inspector's Check type selector.
API168 qualification found two confirmed public-worker dependencies: ordinary
Machine State false predicates can execute True, and incremental ordinary Cell
offsets are rejected structurally. Do not enable those authoring choices based
only on broad discovery. Preserve their existing source; block unreliable Machine
State preview with an exact diagnostic. Reproduction and re-enable criteria:
browser/CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md. Never patch backend source or
vendored contracts here. Probability uses the supplied probability artwork.
Range is the author-approved permanent icon for Distance as well as range.
No first-pass condition artwork remains missing.

## Ordinary Flows are one-offs — 6 December 2026

Every newly authored Flow is local to its containing response, machine and layer.
A Flow box is an editor grouping of ordinary logic, not an implicit callable
function. Its tools and conditions inherit ordinary-response or owning-behaviour
capabilities; callable restrictions must not leak in through its visual container.
Duplicating a Flow must create independent content. Sharing/reusable callable
behaviour requires a deliberate, named authoring operation and a reason; do not
introduce it automatically when placing, wiring, editing or duplicating a Flow.
Sharing a prefab/behaviour does not make each internal Flow a callable function.
Preserve previously authored shared/callable definitions and their references;
this rule is not permission to silently migrate or sever existing sharing.
Studio may compose supported ordinary response operations for local Flows, while
retaining genuine runtime, ownership and graph limits. Missing condition controls
remain Studio integration work wherever the public ordinary context supports them.

## Scene map creation — 6 December 2026

Game background always offers Map. Choosing it for an unmapped Scene creates a
blank 32 by 24 map with 16px cells, attaches it with the default clamped manual
camera and selects Map background in one undoable operation. Existing maps can
be attached from the Scene map selector or dragged from the hierarchy onto a
Scene Flow card. Map attachment selects Map background. Do not hide this option
merely because a Scene has no map yet. White/Black detach without deleting the
map. Warn first when logic references map resources or objects. Retain dependent
logic and the original camera/occupancy binding in saved Logic workspace metadata
while detached; keep that logic visible/editable, and block Run/export until the
map is reattached or references are resolved. Never discard it to satisfy the API.
Detaching and changing background is one Undo step. Regression: tests/browser-scene-map-creation.cjs.

## Disconnected Scene execution ownership — 6 December 2026

Studio owns the distinction between the complete authoring project and the Scene
execution graph. A disconnected Scene is normal authoring work and must not break
preview of another Scene. Do not send the whole authoring collection to strict
preview and then declare its failure a backend dependency.

PreviewHost prepares an isolated worker project for the selected Scene and its
transitive Scene destinations (including referenced callable definitions). Only
map assets referenced by that graph enter the preview catalogue; unused imported
maps must not force a blank non-map Scene into the map execution profile. The
projection uses current unsaved source and resource bytes, never an implicit Save.
The editor, authoring worker, undo history and saved archive retain every Scene.
Connected unfinished Scenes remain in the projection and must still be validated.
Stop/error closes the extra worker. Editing a projected preview stops it before
changing source; Run creates a fresh projection. Build/export remain explicit and
continue to validate the complete authored project; never export stale/pruned work.
Regression: tests/browser-disconnected-scene-preview.cjs.

## GUI ownership is not runtime membership — 5 December 2026

Placing or assigning an unfinished State to a GUI machine must NEVER publish
scene.machines.set merely to add that State to the API machine. Save GUI State
ownership in logicLayers.stateOwners. Use the existing Logic workspace draft
and structural-connection publication path: disconnected States stay out of
runtime source until connected. Rendering, hierarchy, bounds and movement may
project GUI ownership; command planning must use the unprojected source/view.
Tests include zero API commands from actual State placement, running preview,
package build, explicit archive roundtrip and later connection publication.

## Per-machine Logic layers — 5 December 2026

The approved machine strip replaces global layer tabs. All machines shows each
machine’s remembered layer; machine buttons and multi-layer box badges open the
local chooser. Keep States and positions shared, and layer names/order/removal
local. Unfinished items require machine/layer ownership; no Staged logic workspace.
Preserve old unassigned items in All machines with an explicit ownership picker
and a temporary Needs a machine hierarchy group. New placement uses a selected
machine or the machine box clicked, never a guessed owner. States remain shared
across their machine's layers. See browser/MACHINE_LAYERS_PLAN.md and
tests/browser-machine-layers.cjs. Narrow layouts disclose machines rather than
wrapping controls over the palette.


Collapsed hierarchy palette correction (5 December 2026): palettes remain at
the shared left inset, directly below the hierarchy reopen icon. Clear the real
left toolbar when present; otherwise reserve 50 px for the reopen control. Do
not restore the legacy blanket 58 px palette top or sideways palette offset.


## Asset tags — 5 December 2026

Multiple asset tags supersede spritesheet categories, which migrate on load.
Artwork frames inherit import tags; animations, imported fonts and audio have
their own tags. Search, Any/All filters and bulk tagging live in the existing
Assets toolbar. Terrain is Map's default filter, with an All artwork escape and
automatic fallback when nothing is tagged Terrain. Preserve the current brush.
Tags are layout metadata with Undo/Redo and explicit archive Save/reopen, never
runtime mutations. See browser/ASSET_TAGS_PLAN.md.

## Inspector and Debug peers — 5 December 2026

Inspector and Debug are equal right-panel modes, selected by adjacent artwork
buttons in the panel heading or its collapsed reopen controls. Clicking the active
mode collapses the panel; clicking the other switches modes. Debug is available
in every workspace and preserves its mode across navigation. Remove the old
Properties/Debug text tabs. Scene layers appear only in Inspector mode. Switching
these views performs no runtime action. tests/browser-debug-panel.cjs covers all
workspaces and collapse/reopen; the production build passes.

## Variables workspace — 5 December 2026

Approved mockup is implemented as a Variables title-bar workspace. Package and
Scene declarations share a searchable table with scope and Any/All tag filters;
variable management is removed from the hierarchy. Tags are editor-only layout
metadata, scoped by Scene plus stable variable ID, with Undo/Redo and explicit
archive Save/reopen. Reuse validated initial-value/type authoring. Reference
navigation and guarded deletion preserve runtime validation. No machine declaration
scope, implicit ID rename, live-value editing or runtime tag semantics are introduced.
See browser/VARIABLES_WORKSPACE_PLAN.md and tests/browser-variables-workspace.cjs.

## Emulator controller artwork — 4 December 2026

Emulator A/B/L/R use the supplied button artwork. Four/eight-way pad artwork is
split with CSS clipping into independently labelled/focusable direction buttons;
the original PNGs are preserved. The running Scene selects the pad policy.
Neutral-profile pointer capture supports sector rotation without synthetic neutral,
actual centre/outside neutral, cancellation, and simultaneous joystick/button touch.
Held state follows PreviewHost; keyboard key-up/blur and panel unmount release inputs.
Input sampling/timing remains in the existing public runtime path. State authoring's
DeviceControls layout remains separate. The floating screen fits above the controller
without scrolling the controls out of view. Popout width determines screen height
at 168:144; total height follows the screen and controls. Never squeeze the screen
into a fixed-height box or leave vertical side strips. Targeted mouse/touch/keyboard, theme,
sizing and API168 input-contract evidence: dist-test/emulator-artwork/.

## Scene inspector properties — 4 December 2026

Map, Game background (view_background artwork) and Directional input (four/eight
way artwork) use compact icon/type/value rows. Package entry and Machine starts
belong to the graph and are omitted from Scene properties. Remove the joystick
profile selector: new Scenes use Return to centre. Legacy saved Scenes retain
source until the explicit one-way Return to centre conversion is chosen; never
silently migrate loaded gameplay. Existing graph connections remain authoritative.

## Inspector selection identity — 4 December 2026

Named selections use the supplied 44 px item icon beside two lines: item type
and its name. Names remain editable inline, without a separate Name label or
permanent full-width box. The existing rename callbacks, limits, busy states,
Undo/Redo and explicit Save remain authoritative; read-only identifiers stay
read-only. Creation forms retain ordinary Name fields. Reuse InspectorIdentity
across Scene, Machine, State, Flowchart, Object, Group, Map, artwork, animation,
font, sound and variable selections. Go to Scene uses its exit icon. Do not
invent editable names for selections that have no author-defined name.
Production build, mounted light/dark workspace checks, Map/category checks and
animation creation/history/archive regressions pass. The complete built GUI
authoring journey passes 22 checks, including rename, Undo/Redo and Save/reopen.
Evidence remains under dist-test/workspace-controls/ and dist-test/browser/scene-workflow/.


Palette alignment correction (4 December 2026): when no upper-left workspace
controls exist, start the floating palette at the top inset (Scene flow / Scene
UI). Only reserve vertical clearance for a real left panel. With Project closed,
clear its reopen button horizontally rather than adding an empty row.


Object-box visibility also gates labels (4 December 2026): hiding boxes hides
any enabled labels; showing boxes restores labels only when their Labels setting
is enabled. Preserve that setting while hidden and leave object artwork visible.


## Workspace grouping refinement — 4 December 2026

Scene UI's Grid and Snap both belong in the right View group. Map's left Objects
selector/eye hides the whole object layer; Object boxes belongs in the right
View group immediately after Camera and has its own box-only eye. Showing boxes
must not reveal a hidden object layer. This supersedes earlier left-side Object
appearance grouping. Assets groups primary modes | subtools | Import with visible
separators. Preserve the restored sizes and shared state styling. The updated
plan and mounted-browser checks record these changes.


## Workspace controls visual correction — 4 December 2026

The author rejected the first pass's reduced sizing and inconsistent/bleeding
selection styling. Restore 44 px workspace artwork, original 72 by 76 px palette
buttons and shared 56 px toolbar buttons, with 8 px gaps/padding. Keep floating
placement; compact by disclosure rather than shrinking controls. Selected state
belongs to one button; never tint an entire layer/visibility/appearance group.
Use the common workspace-tool geometry and state rules instead of per-workspace
overrides. See browser/WORKSPACE_CONTROLS_PLAN.md for the correction and evidence.
Earlier automated-completion notes do not claim author visual acceptance.


## Workspace controls implementation authorization — 4 December 2026

The author approved the final floating layout and resumed implementation.
See browser/WORKSPACE_CONTROLS_PLAN.md for the consolidated agreed scope; it
supersedes earlier paused/proposed/docked-bar wording below. Preserve the
existing title-bar navigation and all prior workspace authoring semantics.
The pass is now implemented: shared floating panels, contextual Map palettes,
independent grouped visibility/appearance and validated sheet-category metadata.
Tests/evidence and qualification limits are recorded in the plan. Earlier
paused/proposed notes below are historical and do not undo this checkpoint.


## Floating workspace panels — author correction, 4 December 2026

Workspace/layer/type controls are anchored top left; viewing controls (Zoom,
View and viewing aids) are anchored top right in their own fitted floating panel.
Keep ownership groups together. Top workspace controls and the left palette are content-fitted floating panels,
not opaque full-width/full-height docked bars. Panels end after their controls;
the workspace continues behind them. Keep their screen-space anchors and logical
groups consistent, and reserve input blocking for actual panel bounds. This
supersedes earlier reserved-strip/rail wording in the audit. Implementation is
paused by the author; only the plan/specimen have been corrected at this point.

## Workspace control placement — 4 December 2026

Workspace navigation icons stay in the existing application title bar; do not
create a separate navigation row. The strip below is for active-workspace controls.
The author approved a top workspace control strip and left palette rail for the
unification pass. In Logic, layer tabs take the main strip, with zoom at the
right. Conditional Return to source navigation and debugging Follow execution
must not displace layers or become permanent leading workspace controls.
Palettes choose tools acting in the space; workspace controls
aid viewing/authoring that workspace. Record current inventory and remaining
design decisions in browser/WORKSPACE_CONTROLS_AUDIT.md. Map layers and Assets type/category selectors share available main-strip space;
avoid an extra permanent row. Compact controls when width is constrained.
Use the supplied view_background, snap_to_grid and refresh artwork. Remaining
grouping/order and narrow-screen treatment stay under specimen review;
acceptance of placement does not approve every proposed consolidation. Preserve
local inspector properties, embedded viewport ownership and emulator controls.

## Contextual Map palette direction — 4 December 2026

The author wants Map's palette to follow the active editing context. Collision
and tile layers do not need Objects placement; Objects mode does not need Paint,
Fill or Erase. Collision has Paint/Fill/Erase and no Select; retain Select for
tile and object contexts. Each Map layer has its own visibility control; Objects
gets a direct eye button distinct from, but adjacent to, the object_boxes
appearance control. Group Objects selection, visibility and appearance together
in the strip; never scatter controls for one item across unrelated groups.
The appearance control contains
(artwork, boxes, labels and box styling). Camera visibility stays with Camera.
Do not replace independent toggles with a global eye. Camera belongs to the Map control strip, not the
palette, independently of the active layer. Selecting/configuring Camera is
distinct from toggling its editor overlay or enabling Live map; no implicit
camera creation, attachment or runtime schema changes are authorized. Context switches preserve unfinished source and
per-context settings, returning to Select when the current tool is irrelevant
(or Paint in Collision, without performing any paint until a new gesture).
This is recorded for the planned control unification, not a live implementation.

## Sheet organization direction — 4 December 2026

The author wants categories within sprite sheets so terrain is easy to find
among character sheets when making maps. Keep this separate from artwork kinds
(Sprite sheets / Sprites / Screen artwork). The specimen proposes optional
user-defined categories shared with Map's sheet picker; assignment, management
and persistence details are still design proposals, not live functionality.
Sprite sheet and Screen artwork icons are supplied as spritesheet.png and
screen_artworks.png. Sprites retains sprite.png.

## Asset edits and running preview — 4 December 2026

Asset-workspace edits use the preview-aware path and honor the runtime's
preview_update result, including Undo/Redo. Creating an unused animation must
not preemptively stop ordinary emulation; the pinned worker preserves that
preview. Changes to assets used by the running program may require restart.
The pinned runtime rejects animation creation during active debugging with
PREVIEW_DEBUG_EDIT_REQUIRES_STOP; stop debugging and retry that rejected edit
without inventing preserved debugger state. No implicit Run or Save.

## Multi-cell animation frames — 4 December 2026

Sprite selection exposes Columns/Rows per animation frame. A complete rectangle
of adjacent, equally sized PNG cells can form larger frames (for example one
column by two rows of 16 by 16 cells creates 16 by 32 frames). Preview the grouped
steps before Create. The inspector also plays the uncreated selection at the
initial 250 ms cadence, with Play/Pause and the shared offscreen/background
timer suspension. Previewing never creates assets or changes source.
Preserve the original import and all existing references;
create a separate asset of larger source rectangles and its ordinary animation
in one public command transaction, with one Undo/Redo step and explicit Save.
Reject gaps and incomplete groups instead of discarding cells. This uses existing
PNG assets and animation semantics, not a new runtime composition capability.
Worker compilation, exact pixels, controls, Undo/Redo, archive reopen and matching
package builds are exercised by tests/browser-animation-cells.cjs.

## Asset organization — 4 December 2026

Artwork has three labelled categories with counts: Sprite sheets (multiple
frames in one import), Sprites (one frame smaller than the logical display),
and Screen artwork (one frame filling the display or exceeding either axis).
Use converted frame sizes against the pinned 168 by 144 display, rather than
the original PNG size. Animations, Fonts and Audio remain separate selectors.
Categories are a view of existing artwork, never a source conversion or new
runtime asset type. Preserve selection, incomplete imports and explicit Save.

## Junction input positioning — 3 December 2026

The outgoing arrow controls only a junction's outgoing direction. Incoming
connections must follow the author's line positioning, including approaches
from any side; never force a manually positioned input back to an assigned
side when the junction rotates or other paths change. Initial routing may
spread untouched paths. Input routing is saved editor layout and must retain
actions, undo/redo and explicit Save/reopen.

## Shared Logic transitions — 2 December 2026

The author chose **shared actions and destination** after a line join. Outer
Logic transitions use a filled junction and a single editable common section;
independent incoming prefixes remain intact. Keep shared identity through
history, workspace changes and explicit Save. `transitionJoins.ts` adapts editor
metadata to public response graphs and tracks publication/source locations;
never create relay events or hidden States. See `browser/STATE_TRANSITIONS.md`
for the interaction, scope and regression commands.

## Emulator and debugger integration principle — 2 December 2026

**Peep Studio's emulator and authoring debugger are an abstraction layer above PeepOS. They must run the same authored program, but Studio may display its execution in a more user-friendly and logical manner.**

PeepOS remains authoritative for program semantics and execution results. Studio owns how authors observe and step through that execution: source-level action highlights, readable values, pause/step controls, and visual or audio presentation of an action's effects. The authoring experience need not reproduce hardware stepping, internal compiler nodes, transaction boundaries or the timing of committed framebuffers.

For example, when a Move has executed in a pending transaction, Studio should show its recorded effect at the Move action step, even if PeepOS commits the framebuffer only when the response finishes. Studio may adapt runtime receipts and map internal checkpoints back to the authored graph. Preserve the raw evidence for diagnostics; distinguish pending presentation from committed state, and clear it appropriately on abort/reset.

This presentation layer must preserve the authored order, conditions, inputs, outcomes and gameplay timing of the same program. It must not invent successful execution, bypass validation, or introduce different game rules. A presentation or trace-format mismatch is Studio integration work, not automatically an OS capability blocker. Escalate only when the execution capability or evidence actually needed is unavailable after checking what Studio can adapt.


## Checked movement editor integration — 2 December 2026

The normal App edit transaction now publishes public captured destinations using `movementEditing.ts` / `checkedMovement.ts`. Existing controls project the native graph into the familiar cell-check/Move UI without executing logic. Direct checks and standard three-node reusable grid checks, including project-linked definitions, preserve identity and action order. Affected shared callers publish atomically. No migration on load or Save. Workspace publishing, inline Animated Move setup, history, instant conversion and archive-reopened inspector are covered by `tests/run-checked-movement.cjs`; production build passes. See browser/CHECKED_MOVEMENT_PLAN.md and browser/CHECKED_MOVEMENT_TESTING.md for precise scope.

**Studio authoring-debugger ownership:** the debugger is a Studio presentation/adaptation layer above the emulator. A worker trace formatting mismatch is not a reason to defer authoring-step display to OS. `debugMovementAdapter.ts` maps the pinned checked-action split locations back to authored action indices and adapts successful recorded origin/destination receipts into presentation writes. Raw receipt location/status is retained for diagnostics; no game logic or commit timing is changed. A real-worker test verifies Check -> Set Facing -> Move displays at the action step before commit. Failed/incomplete receipts are not rendered as successful moves. The older OS handoff is historical, not a blocking dependency.

## API168 prefab visibility and persistent appearance — 2 December 2026

Runtime and all 500 imported contract files pin `241ebccbcfecda8f619ed4b5004edffac37967ab`, API168 / protocol 1. Archive SHA-256 verified against the published checksum: `b11f8894c49bece856c1eb42246b4f29e850059a02e5dcdc10b89561269e6f77`. Fresh worker initialization verifies source and contract revisions and captures discovery in `dist-test/debugger/presentation-discovery.json`.

Behaviour actions expose Show / hide object, Set inversion, Set object artwork, Restore object artwork, and Select base artwork / animation. Self and named owned visual bindings replace arbitrary Scene-object targets. Object inspector → Logic → Behaviour attachment → Visual bindings edits each instance's aliases. Callable appearance actions use writable `visual` parameters. One-shot completion callbacks, prefab projectiles and coordinated attacks remain unavailable. Hide is visual-only; no implicit collision, targeting or lifecycle changes.

`tests/browser-api168-appearance.cjs` uses the packaged worker and mounted inspector: two instances share one behaviour; tests cover isolation, Self/named bindings, static frame restore, animation advancement, history, archive reopen, and selector-conflict diagnostics. Direct appearance builds and callable visibility/inversion/frame/clear/static-selection builds pass. A persistent-frame package rebuilds identically after archive reopen. The original Dungeon attack still passes 37 snapshots through 1750 ms. Runtime/snapshot integrity tests: 13 pass. Target capability tests: 2 pass. Production browser build passes.

**Remaining OS dependency:** animation referenced only by `object.select_visual` in a callable flow previews successfully but export fails `PACKAGE_NOT_READY: SMG1: behavior select_visual references unknown animation`. Direct behaviour animation selection builds. A separately authored control with the animation also bound as an object default builds; Studio does not generate that workaround. Exact reproduction and handoff: `browser/API168_APPEARANCE_HANDOFF.md`; project archive and full error in `dist-test/browser/api168-appearance.*`.

Save applied work before reloading Studio to instantiate the new worker. No new Studio hardware or Android qualification. Visibility packages require ISM1 v8 firmware; persistent appearance requires v9.


## API166 coordinated-presentation runtime correction — 2 December 2026

Runtime and offline contracts now pin `ec5e27390ef9fdc1997d7e7cb3cbe67cb4ca402a` (API166, protocol 1). ZIP SHA-256 verified against OS release. Fresh worker initialization verifies both source and contract revisions. The unchanged `Peep Studio production tests/Dungeon.peepproj.zip` passes `tests/run-dungeon-attack-probe.cjs`: A press starts Sword, attachment places sword 32 pixels ahead, 50 ms advances pass the former 750 ms failure and continue through 1750 ms, completion returns the controller to Idle. Evidence: `dist-test/debugger/dungeon-attack-probe.json`. No authored workarounds or firmware changes. Browser build and all 10 contract-sync tests pass. Existing browser sessions need a reload to instantiate the updated worker; save applied work first. Android/hardware not newly qualified by Studio.


## Machine visibility by Logic layer — 1 December 2026

Only machines with a visible trigger/control on the current layer appear on the Logic canvas. Hide unused machine frames, their State/Entry children and connected edges. All States of a used machine remain available as destinations. This is presentation only: source, wiring and project-tree access remain intact. An empty layer may have no machines on its canvas.

## Fixed gesture exits — 1 December 2026

State controls retain the existing controller arrangement with one icon per source. Each gesture has a fixed, labeled exit beside that control; labels select individual triggers. Physical gestures never become trigger cards. Slot identity depends only on source and gesture, never insertion order, sibling gestures or active layer. State height ignores gesture count and uses the complete non-input route set so layer visibility cannot move existing sockets. Hidden exits retain their positions. Verify with tests/run-browser-gesture-controls.cjs and the muted tests/run-gesture-exits-ui.cjs fixture.

## State input visibility — 1 December 2026

State inspector input icons reuse DeviceControls and EmulatorDock.css exactly as the emulator does. A compact gesture selector switches Press/Short/Long/Release/Repeat
without changing the active Logic layer. Icons toggle visibility for the selected gesture.
Each
icon carries a gesture label: Press, Short, Long, Release or Repeat where the
pinned input profile permits it. Press means immediate down; Short and Long are
OS-classified and exclusive, independent of Press. Canvas controls show a small
gesture badge when needed. Visibility is per State/source/gesture and may include
several layers sharing the same response. Hiding never deletes wiring or affects
execution. Existing exclusive layer assignments initialize visibility without
rewriting source. First use snapshots existing visibility so creating a response
does not reveal unrelated controls. Metadata supports local history and explicit
archive Save; the existing batch move remains an explicit move to one layer.

## Logic layers — 1 December 2026

Logic layers are author-defined Studio presentation metadata, scoped to a Scene.
States, machines, Entry/Go to Scene destinations and their positions remain shared.
Each trigger has a layer assignment; moving it carries its connected response,
including actions, checks and flow placements, without rewriting source or wiring.
Short/Long and cardinal/diagonal triggers may share a layer or be separated freely.
Existing logic defaults to Main. New triggers and unattached flow/action placements
join the active layer. Unused controller placeholders default to Main; new
layers show no inherited buttons or sockets. Clicking an unused control selects
it and exposes Trigger layer; its per-State placement is editor-only, undoable
and saved, without creating a response or changing Build readiness. Add response
explicitly opens authoring for that control. Add Trigger creates an explicit input
on the active layer. Shared State positions remain unchanged; card height follows visible inputs and trigger rows on the current layer. Hidden gestures must not reserve empty row space.
A flow placement used on multiple layers appears on each caller's layer. Layer
removal moves its contents to Main; it never deletes executable logic. Definitions,
names and membership use local Undo/Redo and explicit archive Save. Active layer
selection is view state. Follow execution reveals the pending trigger's layer.
No OS capability or exported package field is added by this feature.
Layer navigation uses visible, horizontally scrolling tabs with keyboard arrows.
Rename/remove live under the pencil control; switching tabs preserves shared
State/machine selection and the camera. Only layer-specific content fades (90 ms
out, 150 ms in); shared State bodies remain mounted and opaque. Outgoing content
is inert during the fade. Rapid switching cancels older transitions. Reduced
motion and debugger locations switch immediately, without delaying execution.
Triggers support Shift/Ctrl/Cmd-click multi-selection, with a Select multiple
inspector toggle for modifier-free mouse/touch selection. Selected controls and
rows use the existing selection outline. The inspector lists the selection and
moves it to one layer in a single local history entry. Mixed authored responses
and unused controls are supported; response identities are deduplicated across
States, while unused controls remain State-specific. Selection is transient and
moving a batch never rewrites wiring or creates responses.



## API166 input integration — 1 December 2026

Current contracts/runtime: `59c785e9259576b264fc104021c43a8c08fab2d0`, API166/protocol1. See BROWSER_STUDIO.md current checkpoint. Joystick direction policy and gesture profile are separate Scene settings. New projects select neutral_gesture_v1; existing projects preserve authored profiles. Deleting/recreating States does not change the Scene profile. Buttons use OS button edges, neutral joystick uses OS samples with actual neutral and focus identity. No Studio gesture classifier or threshold settings. Logical injection is a separately labelled debugger facility. The user's Firefox Dungeon was not edited; do not claim hardware acceptance from browser tests.

## API165 integration checkpoint — 30 November 2026

Emulated system time: Logic Debug exposes explicit date/time, Use current time and unavailable-clock controls. No host clock polling. Apply only on an idle paused preview, never during pending work or held/queued input; preserve debugger mode/breakpoints. Show committed and pending time separately. The remembered date is Studio testing metadata, not game source and not automatically applied after startup. API165 reset clears time and rejects an initial `local_time`; see browser/EMULATOR_CLOCK.md for the exact OS dependency. Do not hide that gap by replaying Scene entry or late clock setting.

Runtime and contracts now match `e455c1dd078cadf64286905d5ba9a4101b6a712c` (API165/protocol 1). Read browser/API165_INTEGRATION.md for verified integration and remaining presentation work. Calendar admission and fixed-direction Facing invalidation are corrected in the actual bundled worker. The original action-order audit now executes 72/84 cases with preserved order; missing/stale clear proof remains rejected. Do not silently insert checks, reorder actions or substitute raw coordinate writes. Prefer individual action/context discovery over deprecated aggregates. Same-layer artwork ordering uses native z-order edits with live preview; new gameplay triggers omit START and existing bindings require explicit repair. New timer and checked-destination UI is not yet claimed by this checkpoint.

## Current browser authoring decisions — 18 November 2026

Read [BROWSER_AUTHORING_PLAN.md](BROWSER_AUTHORING_PLAN.md) before browser implementation. It consolidates the agreed model and API151 audit. For the browser, New supplies Main, one machine and one State; older incremental/desktop defaults below do not override this. Menus remains the name; Scene is the general presentation workspace. Targeting is general interaction tooling, not a combat-only editor. Follow the plan for current priorities and distinguish planned controls from verified capabilities.


## Browser housekeeping ownership — 27–28 November 2026

Flow connection feedback (29 November author correction): the actual Entry,
check and exit socket faces must respond to hover/drag, independently of the
boundary movement grip. A held wire highlights its source and actual compatible
destination socket/check; a rejected destination gets error feedback, not a false
valid highlight. Preserve the established entry/output colours and geometry.
Preview and release resolve the same hit target and use the same connection
validation. Clear feedback on pointer departure, completion, cancellation and
focus loss. Hover/held feedback is transient: no source, layout/history, Build,
preview-reset or thumbnail changes. See browser/GRAPH_STYLE.md for automated
evidence; author acceptance remains separate.

The Scene canvas **View background** is Studio-only viewing metadata. White,
Black and Map must not send scene.background.set, change map attachment or
readiness, stop preview, rebuild the project or invalidate entry thumbnails.
It is independent of the API159 runtime **Game background** in Scene properties.

Scene placement Snap 8 px is an application preference, remembered across
workspaces, Scenes and page reload/reopen. It never rounds or moves existing
source on selection, preference changes or workspace entry. Apply it only to
new placement or deliberately dragged axes. Clicks, small pointer jitter,
cancellation and a drag returned to its origin must not create an edit. Preserve
coordinates on untouched axes. Once a drag starts, support a final one-pixel
movement even at 100% zoom, with normal one-step Undo/Redo.

Scene artwork must hold its drop position until its own authoring response is
acknowledged and adopted. Releasing pointer capture must not expose old source
coordinates. Pending previews are scoped to the project/Scene; a newer gesture
starts from the displayed position and cannot be overwritten by older replies.
Returning to old coordinates still requires acknowledgement, not just a position
match. Rejected moves clear their provisional preview and use normal diagnostics.
Transient previews must not enter project source or add history steps.
Keep existing authored game backgrounds intact; a saved incompatible map/game
background gets an explicit repair, not a silent source rewrite. Report that
readiness issue before audio preparation so it is not disguised as an audition
failure.

Panel collapse controls belong on their panels. Collapsed panels have only a
corner icon to reopen. Separate workspaces from system tools with a gap, not a
hard divider. Header Build and Problems use the supplied artwork as icon-only
buttons, with accessible names and tooltips. Problems is disabled and greyscale
when there are no reported authoring issues; colour/highlighting is reserved for
actual issues. Text boxes retain their authored dimensions across system/imported
font changes; both types expose the same Width/Height resize fields. Text may
expand a box when needed to fit; changing fonts must not shrink it automatically.

Scene inspector is split horizontally: properties above, Layers below, both
visible with independent scrolling. The divider is resizable and remembered as
a Studio preference; resizing must not send project or preview work. All primary
panel boundaries share one 6 px divider token and the active application colour,
including the Properties/Layers split, sidebar edges, Settings and docked/floating
emulator boundaries. No panel-specific thickness, grey handle or colour override.
Light and dark modes have independent colour preferences in Settings; the toolbar
and footer follow the active preference too. Preserve the old colour for light
mode; dark starts from the existing dark toolbar colour. Placement properties show only the active
artwork tool or selected screen-space artwork. With no artwork selected, leave
that area clear; never fall through to Scene, machine, entry, exit, map or
variable management, including Delete Scene. No tab
switching or introductory instructions. Layers is one front-to-back artwork
stack. Do not expose Foreground/Scene/Background runtime bands or a Layer
dropdown. Visibility is edited through the row eye icon; remove the duplicate
Visible property control. Drag and forward/backward controls work across the
whole stack. Existing projects retain their composition on load; translate an
authored reorder through the existing runtime bands without migrating source
merely on opening. New artwork of every kind joins the front of the stack. Selection in the layer
list must not reset its scroll position. Preserve object identities, State
overrides, logic and one-step user history through bounded public transactions.
Sprite is a stamping tool: clicking over existing artwork places another sprite;
Select owns selecting/moving existing artwork. Capture shape fill checkbox values
at the input event, before queued edits; never read the later restored DOM value.

Scene painting tools and selected artwork share their inspector controls. Sprite
uses the existing grouped artwork picker (search, thumbnails, sheet groups,
Static/Animated filters and sorting) in both contexts, not separate raw Sprite
and Animation dropdowns. Always show the current artwork in a separate preview
with its full resolved asset/animation name above the browser controls. This
value must remain visible while browsing and when search, filtering, collapsed
groups or library scrolling hide the selected tile; do not rely on a highlight.
The object name is separate from its chosen artwork. Its current-artwork row
is the disclosure for the whole browser, including search, filters, results
and Open Assets. Placed objects start collapsed; the Sprite placement tool
starts expanded. Keep the current preview/name visible while collapsed. Opening
or closing is UI state only; selecting another placed object starts collapsed.
Clicking the already selected library content must not edit or restart it.
Use consistent compact paint/fill controls and paired geometry; Text shares its
font/content fields before and after placement; Line directions have readable
labels. Keep existing toolbar colours and typography rather than inventing a
new visual system for each inspector. Reuse unchanged thumbnail pixels across
property edits and animation preview ticks; caches retain only current frames.


## Repository boundary and authorised Codex directory

Studio development stays inside `C:\Peepshow\Peep Studio`. The author
explicitly permits `C:\Users\Rosco\.codex` too (26 November 2026), including
attachments, app-generated pasted-text files, skills and supporting files.
Read supplied text/attachments there directly without asking for re-pasting,
relocation or repeated permission. This standing exception overrides older
repository-only wording for that directory throughout the Studio instructions.
Outside those directories, the boundary applies to reading, writing, patching,
deleting and development work, including tests/helpers targeting external files.
PeepOS and all sibling repositories remain OUT OF SCOPE.
Do not use temporary directories or external project copies as a workaround.
Check command targets and side effects, not just the working directory.

"Fix it", "proceed", and similar instructions authorize Studio work only.
Available tools or granted filesystem permissions do not expand that scope.
Existing public backend API use does not authorize backend source inspection or
modification. When an external change is necessary, stop that part, explain the
dependency, and leave implementation to its owner. Never silently cross the
boundary to complete a task. Only the user's direct, explicit revision of this
rule can change it. This rule supersedes contrary guidance elsewhere in these
documents.

Read this before planning or changing Studio. It records the user's agreed
design intent and working boundaries so a new agent does not restart settled
discussions or mistake implementation limitations for product requirements.
Use the README for current implementation status and verify the relevant code.
Update this document when the user agrees to a change in direction.

## Authoring interface ownership

Studio facilitates game authoring; it is not a raw OS API viewer. Do not propose
OS work unless investigation establishes a specific missing backend capability.
Editor presentation belongs to Studio. In particular, map display names are
Studio project metadata, keyed by stable asset IDs, with normal undo/redo and
explicit Save. Creation and renaming must not rename IDs, rewrite attachments,
change runtime semantics, or require an OS naming operation. Use display names
throughout the GUI, falling back to the asset ID for older unnamed maps.

Animation creation is an undoable animation.upsert transaction, not an invisible
local draft that Undo skips over to remove its source import. Frame selection does
not consume or rewrite the spritesheet. Unapplied animation inspector edits and
mixed-size normalization preparation use local undo/redo before committed project
history, through both the header buttons and keyboard (including animation fields).
Applying a clip creates one backend history step; Save remains explicit. Cancelling
preparation or undoing animation creation must preserve the imported source asset.

## Dungeon integration boundary

Ordinary New Project is the authoring baseline: incremental_v1, one empty V2 Main
Scene and an egg entry connected to Main. No States, objects, machines, maps or
gameplay bindings are generated; preview does not start. Independent assets do
not mean a zero-Scene default. The Dungeon authoring progress Open shortcut is
removed. The user now tests their own projects through New Project, Open Project
and Reopen saved project. Never inspect or modify those projects without their
request; use disposable test projects. Save remains explicit.
Native map source is the OS catalog snapshot;
API116 base_colour belongs to the map asset (missing means white). Expose it
before Scene attachment and render empty/transparent cells over that colour.
Use map.base_colour.set for colour-only edits, not tile-array replacement.
Attachments inherit unless a saved legacy override exists. Preserve both world.map
and machine_logic.map_scene overrides on load/save; display effective colours and
map_colour_issues without treating those warnings as readiness failures. Removing
all overrides for an asset requires the author's explicit Adopt shared colour
choice, then one inherit_attachments:true transaction. Cancellation changes nothing.
never write its virtual source_path or use reimport for native paint edits.
Use public map.create/map.paint/map.tilesets.set and API115 map.update for resizing.
Resize submits every tile layer, preserves coordinates, pads with zero, and rejects
painted cropping. Discover cell/request limits before allocation/submission. Tile
pixel dimensions stay fixed; Scene entities must never be clamped to fit a shrink.
Scene attachment belongs to the project hierarchy, not Map properties. Independent
maps appear under Unattached maps; drag one onto a Scene to attach it. Attached
maps appear beneath each Scene using them, with a Shared indicator for multiple
references to one asset. Selecting a map opens its canvas/properties. Dragging an
existing reference onto another Scene adds a reference; it never steals the first.
Confirm replacement of an existing Scene attachment. The hierarchy's Detach action
removes only that reference, using scene.map.detach; the map returns to Unattached
maps when no Scene uses it. Detach is not asset deletion. Submit scene.map.attach
with discovered native layer roles, or explicit imported-layer choices at the target
Scene. New attachments inherit asset base colour, have empty occupancy and a manual
camera, and create no objects, States, machines or gameplay. No implicit Save or
preview. Existing attachment settings are preserved when replacing its asset
reference. Independent objects are placed explicitly with the Objects palette tool
on a Scene's attached map. A click creates only scene.entity.add: a named object
at grid coordinates, without artwork, a writer, occupancy, a machine, or a setup draft.
The Objects editing layer is a view of that Scene's world.entities, never a layer
written to the shared map asset. Select/move/delete uses scene.entity.set/remove;
Map properties and other Scenes remain independent. Optional artwork creates an
ordinary Scene sprite and explicitly binds visual_ref in the same undoable transaction.
Removing an entity preserves its visual source and gameplay references, as required
by the public operation. Save remains explicit. Incremental machine creation is
explicit scene.machine.set with an empty State list; it does not adopt existing
States, add a Start State or require an object-free Scene. Show unassigned States
on the same logic canvas as machines. Incremental Scenes use the machine canvas
and the same hierarchy categories from the beginning, before machine_logic exists.
Empty rendering defaults are view-only, never source to submit or save. Machine
creation is palette selection then canvas placement (or drag/drop), with its name
edited in the inspector. State placement chooses its owner by the machine box
clicked; it does not select entry automatically. Do not put configuration forms
inside the palette or replace the workspace after the first machine is created.
Machine position and creation form one undoable edit; Save remains explicit.
Show unassigned States
in the hierarchy, with explicit machine membership in the inspector. Machine
entry can be assigned/cleared there. Delete machines through scene.machine.remove,
including the last machine, preserving the independent world. API117 discovery
authoring_foundation.state_editing enables state.delete for the last/entry State
and state.set_entry with null for Scene entry disconnection. Use those public
transactions without client-side membership/route cleanup; refresh the returned
document. Preserve Egg-to-Scene entry and display AUTHORING_STATE_UNRESOLVED
paths for repair. Empty source remains editable/saveable. Keep legacy rules.
Legacy paths
below describe older projects and must not be applied to incremental projects.
For these projects, valid/issues means structurally saveable; execution_issues
and build_issues determine readiness. No gameplay drafts belong in layout data.
An opened project with zero Scenes must still be editable, not treated as closed;
this is supported recovery behavior, not the New Project default.
Keep the Scenes canvas and New scene palette available. Explicit scene.add creates
only an empty V2 Scene; do not select package entry, attach a map, add gameplay,
save, or start preview as a side effect. Incremental Scene selection does not
start runtime preview either. Scene-dependent workspaces distinguish no project,
no Scenes, and no selected Scene; Assets, Map assets and package Variables remain
available without a Scene. Do not request runtime thumbnails for incomplete source.

Current authoring baseline: PeepOS API110 (`1b8d26d` audit). The approved first
construction slice is Scene map attachment and a Scene-local Player, through
the Map canvas palette. Player placement composes an ordinary sprite,
world X/Y/Facing references, occupancy and an explicitly chosen/new controlling
machine. It creates no input routes or gameplay. Missing artwork/placement or
map roles stay saveable drafts, including before a Scene has its first machine.
World placement coordinates and diagram layout remain separate. See
`DUNGEON_AUTHORING_GUIDE.md` for the tested slice and remaining integration scope.
The 2026-11-04 response-inspection repair displays saved ordinary/shared
`routes[].response` graphs in States, with labelled decisions, ordered action
nodules and explicit endings. Selection uses route + node + action identities;
observed highlights require an applied `selected_response` for the correct
instance. These graphs are inspectable, not editable through the legacy route
forms. Do not silently convert them to guarded routes or add empty guards to
the saved source. New response-graph construction/editing remains a separate
authoring slice. Actor-output response editing also remains outstanding.

Do not infer prefab or general response-authoring support from backend load/build
success. The 2026-11-04 graphical Menu pass adds V2 object pages, inventory bindings
and public map readiness; see the README for its acceptance scope. Map
painting and Player placement remain the first reconstruction slice. A renderer
check against the current loaded canonical source is required before calling
a reference refresh inspectable; backend validation alone cannot prove this.

Menu V2 design is graphical. Page hierarchy is navigation metadata, not its
rendered appearance. Use ordinary Scene sprites/animations/shapes/optional text
on a device-sized canvas and explicit public Menu scope/page/entry bindings.
Decoration need not be selectable; entry names never force text onto the screen.
Focused means cursor location, chosen means pending draft, applied means confirmed
gameplay value. Moving artwork must never infer or change directional neighbors.
Keep legacy list menus separate; do not silently convert either representation.

Inventory menus are bounded authored catalogs. Availability, authored graphics,
quantity text and activation are separate bindings. Counts bind directly to a
named inventory item; do not create count-copy variables, forwarding events,
runtime rows or copied pickup artwork. Pickups reference the same item and their
explicit quantity/collector. Open Menu belongs in a real gameplay input response;
show and navigate its actual handlers, or an actionable Not connected state.
Pause/input lifecycle is the component's responsibility. An explicit Apply owner
may claim unclaimed choice variables; never silently take another writer's data.

The graphical Menu test constructs its exercise from empty public authoring
operations, then checks ordinary preview and readiness/export. Canonical rendering
is a separate read-only compatibility test. Headless success does not establish
interactive design quality or audible acceptance. Design-canvas text remains
approximate until a public arbitrary-page rendering operation exists; Live device
uses the actual backend framebuffer. Do not implement a second Menu runtime or
modify private source to close presentation/editor API gaps.

The 2026-10-29 Pause Menu handoff adds public scope preview adapter v1. Keep menu
machines, lifecycle actions and explicit input/Confirm bindings in ordinary
authoring tools. Hardware-tested reference evidence does not enable general
device export or complete prefabs. Preview must own real input lifetimes and
audio stops: never retag queued input after a focus change, play diagnostic audio
copies, or acknowledge a stop merely because its request arrived. Studio's
consumer is transport/audio ownership, not another game executor. Protocol tests
with a simulated audio owner do not establish GUI or audible acceptance.

API92 authoring direction: shared definitions belong in the ordinary States
workspace and hierarchy, with independent instance bindings. Do not restore a
stacked dungeon-specific viewer that squeezes the Scene map. Expose the primitives
before prefab workflows. Prefabs must eventually distinguish shared instancing
from independent copies; no prefab importer is currently advertised. First-pass
event links navigate explicit source references and label query candidates rather
than implying broadcasts or simulating execution.

API90 supersedes the earlier preview restriction: the complete canonical dungeon
supports public host preview when discovery advertises it. All Scenes must have
map bindings for the current profile. Device export is still unavailable. Never
use build/export issues alone to block supported preview, and never implement a
GUI-side dungeon engine. Preserve returned camera/instance observations.

Extend the existing Assets, object, States and Flowcharts editors for dungeon
authoring. The tested private dungeon fixture is evidence of firmware behavior,
not a public compiler or a GUI template to copy. Read the current PeepOS dungeon
handoff and live discovery before connecting capabilities. Map import, world
properties/position bindings and shared-instance authoring do not imply public
preview, map export, collision roles or resource admission. Keep those distinctions
visible without blocking ordinary editing or inventing connections. Preserve
newer fields that existing inspectors cannot yet represent.

API89 supplies `examples/authoring/dungeon.peepproj` as the complete PeepOS-owned
editable dungeon reference. Use working copies, just as for the pet. Map roles,
collision/occupancy and spatial shared behaviors are now public authored source,
but not public execution/export. Do not describe those source connections as
missing. The first Studio exploration view is read-only and reuses State-map
geometry; it is not completion of the corresponding authoring tools.

## Fundamental: incomplete projects are normal

Project Save is explicit. The Dungeon authoring progress shortcut must never
call project.save, including when that project is already open. Re-selecting the
shortcut keeps the live unsaved document; switching from another dirty project
requires an explicit discard choice or cancellation. Automatic inspector updates
are in-session edits, not permission to save the project to disk.

Object placement is immediate authoring, never a "setup" mode. Store any number
of incomplete objects independently; they remain selectable, movable, deletable
and saveable without artwork or a controlling machine. Missing runtime bindings
are Run/build diagnostics, not editing locks. Never default a placed Player to
creating a machine. Machine creation is an explicit author choice. Preserve
authored machines when deleting objects, while removing the deleted object's
position/facing/occupancy bindings. Queue deletion with object edits so an older
save cannot recreate the deleted object. The design-time map projection is only
for rendering incomplete source; never submit its placeholder objects as runtime
logic. Old single-object drafts migrate to independent records, with implicit
"new machine" defaults cleared. Selecting Move/select activates Objects editing;
background-layer selection must not intercept object clicks in that mode.

Machine deletion must target the selected machine and preserve unrelated Scene
source. Never expose `scene.machines.clear` as a machine-delete control: it removes
the entire `machine_logic` block, including map bindings and object positions.
Keep the independent map attachment after its runtime binding is accepted; an
attachment matching the source is not an unfinished edit. Delete a removable
machine and its States in one public transaction with normal undo/redo. The
current backend requires a machine and assigned States, and rejects dangling
writers/references. Until public authoring supports those incomplete cases,
report the dependency and leave source untouched. Do not erase world data,
invent a replacement machine, or claim last-machine deletion is implemented.

Map authoring uses **Objects**, not Actors, as its visible category. Player is
an object type, not the category: doors, chests and custom objects belong here too.
Use assets/object.png for the Objects palette tool. Keep backend actor identifiers
unchanged. The existing placement implementation still supplies the Player setup;
clicking Objects directly arms placement of a generic object, without a popup.
The selected object's inspector contains its Type dropdown (Custom, Player and
saved Scene custom types). Custom types currently retain artwork/base setup,
not gameplay graphs or live shared behavior. Grid column/row are zero-based and
convert to backend pixel coordinates using each axis's cell size. Custom placement has
no facing reference, occupancy or generated input routes; its author explicitly
chooses a controlling machine for position writes. Types are not inferred from
the object's name. An unfinished placement must remain accessible from
the Objects tool so its artwork and properties can be configured.

Project artwork and packaged content are separate (2026-11-02). Importing a
tilesheet into Assets retains the complete source sheet for authoring; it does
not mean that every tile belongs in the device package. Compilation must collect
the assets actually referenced by the authored game and their dependencies,
including painted tiles, sprite frames, animation frames, sounds and fonts.
Include every possible authored use, not only assets observed during a preview
session; conditional or initially hidden content can still be used at runtime.
Unused library assets stay in the project for later editing and are omitted from
the build output. Never delete source artwork, truncate sheets, silently omit
referenced content, or rewrite authoring IDs to satisfy package limits. Resolve
compact package indexes in the build output and apply device resource limits to
the resulting used set. Host import/resource limits must be explained separately.
Studio owns the library/import UX and uses the public PeepOS compiler for package
semantics; expose any missing public connection instead of creating a private
exporter. API110's additive `asset_library` discovery now advertises the source
frame limit (65,536) and authored-reference package selection. Studio uses that
limit and falls back to 256 per sheet for older backends. It is not a combined
project limit. The compiler preserves library source while selecting referenced
frames, animation dependencies and sounds for output. Map device export remains
gated independently of this selection; never substitute the qualification builder.

Native map authoring is the primary direction (2026-11-01). Authors create and
paint terrain in Studio using spritesheets, then place actors independently in
Studio. Do not require a Tiled-authored Actors layer as an authoring step. Native
map storage may maintain the empty object container needed by the public backend
internally. Import spritesheets once through Assets. The Map palette contains
Paint tile, Paint bucket, Erase tile and Player tools; it no longer has Attach map or a tile
picker popout. Selecting Paint tile reveals sheet and tile selection in the
inspector, using the existing project Assets. Dragging a rectangular selection
creates a multi-tile stamp that preserves the sheet arrangement. Preview its
footprint before placement; drag strokes repeat whole non-overlapping groups and
remain one undo step. Paint bucket sits immediately beneath Paint tile and fills
four-connected matching cells on the selected visible layer in one undo step.
Tile groups repeat as a pattern anchored at the clicked cell. Remember the last
sheet and brush per project/map as local editor preferences across tools and reopen.
The sheet inspector supports pointer-anchored wheel zoom, zoom buttons, Fit width
and middle-drag panning. Integer magnifications stay pixel-sharp; reduced views
use filtering. Escape cancels a map gesture but keeps the current tool, brush and
Scene selection; do not let the global project-selection shortcut handle it in
Map mode. Inspector resizing is limited by the available window space rather
than a fixed 560px cap, leaving a small usable canvas alongside it.
Assets exposes Delete spritesheet on the selected sheet's inspector. Use public
`asset.delete` with normal Undo/Redo and Save; retain source PNGs for recovery.
Name blocking animation, Scene and unfinished-draft references rather than
deleting their consumers. Native maps retain their copied tile images when a
library entry is removed; do not erase painted terrain along with that entry.
Clip to map bounds and skip absent sheet slots. Collision
and erase remain single-cell tools. The unbadged Map palette icon creates
a map when none exists and selects its inspector properties once it exists.
Map dimensions remain inspector properties. All layer controls live in a compact
icon strip on the right of the top Map toolbar, never in the inspector or a dropdown.
Each layer has separate edit-selection and visibility buttons. Background 1,
Background 2 and Collision select the paint/erase target; Actors selects object
editing. Selecting a hidden layer reveals it; hiding a layer does not change the
editing selection. The actor artwork/placeholder toggle also belongs in this strip.
Map wheel zoom uses integer magnifications above 100%, anchored under the pointer.
Reduced views and fractional fit-to-view scales use filtered rendering for both
tiles and actor artwork; integer magnifications retain crisp pixels.
Terrain is composited into a native-resolution bitmap per layer before zooming;
do not filter independently clipped tile images, which exposes seams between cells.
Grid and collision overlays remain separate from terrain artwork. Map palette
artwork, including Move/select and Player, must preserve its aspect ratio.
Show frame/cell-size incompatibility
explicitly; never silently rescale artwork or change the map grid. Preserve source
artwork and painted cells through undo/reopen. Used-tile compilation belongs to
the public package pipeline; native editing does not imply device export support.
Successful map deletion must detach its Studio attachments in the same undo step.
Retain unfinished Player settings with an empty map selection. A missing map ID
must not disable creation: creating a replacement updates both the attachment and
retained world draft. Never discard Player drafts or rewrite runtime references to
make deletion pass; backend reference checks remain authoritative.
On reopening older projects, reconcile Studio-only map attachments/drafts against
the loaded catalogue immediately. Retain the Player draft, mark repaired metadata
dirty, and write it through normal Save; do not require creating another map just
to remove a stale missing-map warning.

Studio is an authoring tool. Incomplete, disconnected and non-executable work is
normal and must remain editable, saveable and recoverable through undo/reopen.
Placing a node creates only that node. Never invent connections, choose an Entry,
assign destinations or reorder execution to make validation pass. Deletion must
not silently bridge the gap either. Only explicit author gestures change wiring.

Preserve what the author made and show diagnostics. Build/export must report
unfinished or invalid work rather than silently omit it or build an older valid
snapshot as if it were current. Preview of a last-valid snapshot must be labelled
as such. Backend runtime validation still owns executable correctness; keep drafts
in Studio-owned storage when the backend cannot accept incomplete records.
Do not confuse a valid runtime package with a valid editing state.
Do not expose internal draft synchronization as Save edits / Apply to runtime /
Discard buttons. Edits belong to the project automatically; normal Save and Undo
handle them. Synchronize valid edits with the shared service and retain rejected
or incomplete edits. Never silently run an older executable snapshot. Routine
creation includes assignment of unclaimed inputs; ask only about genuine conflicts
or changes with a wider/destructive effect. Current implementation scope is in README.

Configuring a variable-writing action implicitly declares its machine/flowchart
as writer when the variable is unclaimed. Preserve existing declarations and never
transfer another writer's ownership automatically. Independent valid edits must
not remain drafts merely because a different edit is incomplete or rejected.
Show persistent, locatable Run/build blockers; do not silently run or export the
older logic while unresolved drafts remain. Saving incomplete work remains valid.

## Agreed States / Flowcharts direction

Flowchart decisions use state-style rounded cards with ordered yellow condition
rows inside. Green arrows exit right when a row matches; red downward arrows
continue to the next check on failure, ending at a bottom Otherwise socket.
Entry is a green top-left corner socket; outputs remain red. Arrow colour denotes
the check result, not the socket type. Overall flow is left to right, with numbered
action diamonds on connections. Preserve all authored predicates and branch order;
layout must never rewrite logic. Card, socket, route and frame measurements share
one geometry model. Arrangement is explicit and saves only Studio layout.

States and Flowcharts are separate header workspaces. Flowcharts displays all
definitions in the selected Scene together, not individual pages. Single-click
selects a check; dragging moves it; double-click opens/focuses its definition.

The intended authoring workflow is to drop an unconfigured check reference on
empty States canvas, initially with one entry and exit, then wire it into a
transition. No forced setup dialog. A reusable definition is agnostic of source
and destination; each reference owns its destination connections. Multiple
outcomes remain visible. Rejection means the State never changed, not a return
transition. Do not claim this whole workflow is implemented: consult README
for the current increment and preserve existing backend semantics while building it.

A newly placed decision starts with one unconfigured condition and unconnected
True/False exits. It must not require an extra "add condition" step or choose a
variable, State or destination on the author's behalf. Selecting it opens the
condition fields directly; chart name, Entry and ownership belong to chart
properties. Additional branches remain optional. Flowchart actions use the same
numbered diamonds and action icons as State transition actions, not full cards.
Creation tools belong in the canvas palette in every workspace, including Map,
matching the States workspace. Reuse the existing palette styling and icons;
click-to-place and drag-to-create must not require configuration first. The
inspector shows properties of the selected item, not a second creation toolbar
or every Scene component at once. Selecting a Player shows its fields; selecting
the map shows map settings/layers. Ordinary dragging moves a placed Player.
For Map specifically, the user requested an explicit **Select / move** arrow in
the palette (2026-10-31). It is the default tool, mutually exclusive with Paint,
Erase and Player placement. Both placement gestures return to Select / move;
Escape also selects it. Unfinished Players remain selectable, movable and
deletable without first choosing artwork. This does not add a Move tool to
States or Flowcharts.
Actions are placed on a transition line, not independent socket-bearing cards.
Dropping an Action tool (or selecting it then clicking a line) creates a generic
`?` diamond at that position. The inspector configures its type afterward. This
applies to States and Flowcharts alike. No default action is chosen. Selecting
and moving in States/Flowcharts are normal interactions, not a separate Move palette tool.
Backend-only `request_render` records remain preserved but hidden. Wiring a
physical input into a check implies assigning an unclaimed input to its source
machine when the draft is activated. Do not require a bookkeeping checkbox;
never take an input already assigned to a different machine.
In draft action inspectors, supported action types must be selectable before
their targets exist. Start references blank; never select the first available
target implicitly. Missing choices remain saveable and are reported before
applying to runtime. Capability restrictions and unsupported editors are distinct
from missing project content. Existing authoring tools create the targets.

## Studio owns the editor experience

Peep Studio is authoring software, not just a viewer for the canonical pet.
The user must be able to construct new logic, not merely inspect logic that
already exists. Preserve and extend the established V2 visual language and
working controls instead of inventing replacement UI layouts.

PeepOS owns executable behavior, package schemas, device capabilities,
validation, compilation and resource calculations. Studio owns editor
interaction and presentation. These are different kinds of authority.

**The positions of things in the logic diagram are not hardware capabilities.**
The device runs the underlying logic; it does not care where a State card,
timer card or transition-action diamond is drawn in Studio.

| Edit | Ownership and meaning |
| --- | --- |
| Move a State or timer card across the logic canvas | Studio presentation only |
| Move a diamond along its connection or reposition a bend | Studio presentation only; action order and destination remain unchanged |
| Zoom, focus a machine or choose an input-card presentation | Studio presentation only |
| Change a transition destination, reorder actions or change a timer duration | Authored behavior; use the shared service and its validation |
| Move a sprite on the device screen | Authored object placement, not diagram layout; use the shared service |

Some editor metadata is currently saved by the shared authoring service, whose
source happens to live in the PeepOS repository. That location does not make
diagram arrangement firmware behavior or give hardware profiles authority over
the editor's visual design.

If an existing save command cannot store a new diagram position, describe that
as a persistence integration gap, not as an unsupported hardware feature. Work
out how Studio-owned editor metadata should persist and participate in
save/reopen, Save As and undo/redo. Do not claim that moving a card requires
permission or implementation from an OS agent.

This distinction does not authorize inventing runtime/package fields, bypassing
validation, or silently writing arbitrary fields into a service-owned schema.
Machine-map positions, bends and diamond placement now use Studio's versioned
`.peep-studio-layout.json` inside the project directory. It travels with Save As
and participates in normal Undo/Redo alongside backend edits. Existing service
positions remain the fallback. Do not silently substitute installation-local
preferences for portable project layout, or move this metadata into runtime fields.

## Runtime authority remains with PeepOS

Use the shared authoring service for semantic edits, validation, preview and
export. Do not reproduce its compiler, resource calculations or runtime
interpretation in the GUI.

Discover actual capabilities through `service.hello`; version numbers alone
are not feature checks. Gate device export using the machine export profile,
not the broader capabilities of host preview. A missing runtime capability is
a genuine backend concern; a missing editor-layout persistence hook is not
the same thing.

Never alter behavior just to make a diagram easier to draw. In particular:

- Moving an action diamond must not reorder the actions it represents.
- A visual return to the active State must not introduce an explicit
  self-transition, State re-entry or timer restart.
- Machine-wide logic uses the machine group to convey its scope. Do not add
  implied return lines to every State or synthetic junctions for those lines.
- Selection, focus and zoom must not force the emulator into another State.

## Agreed visual language

Event delivery is inspected on selection, not drawn as a permanent cross-machine
web. Send labels resolve authored bridges/outgoing bindings to receiver instance
and event; raw event identity remains editable. Selected sends expose receivers,
received events expose senders, with navigation and binding inspection. Use a
distinct event-delivery trace style, clear it on deselection, and mark query
recipients as candidates rather than broadcasts. Never synthesize transitions,
duplicate handlers, or rewrite bindings for visualization.
An event trace must reveal actual receiving State handlers and their local
checks/actions alongside the selected send, with temporary delivery connectors
anchored to the send and handler. Selecting a received trigger reveals the actual
sender flowchart and its conditions. An annotated action/address list alone is
not tracing. Offscreen destinations need a visible, clickable reveal card.
Keep blue local State response loops distinct from teal event delivery lines.

Do not label ordinary response paths "Continue": staying in a State is not an
extra action. Failed checks have no return transition. Use the established
Go to Scene icon and wording for Scene destinations, distinct from exiting to
PeepOS. The destination marker body must be draggable without changing its target.

Current State-trigger presentation supersedes the earlier shared-response cards:
show named-event, timer-expiry and schedule responses inside each applicable State.
One authored route may appear in several State cards without duplicating its source.
Keep ordered checks/actions on connected paths to explicit destinations. A response
with no destination visibly loops to its own State and means "remain here", not
exit/re-entry or a timer restart. Do not change target_state to draw that loop.
Rejected checks remain rejection, not transitions. Standalone timer/event definitions
are distinct from State responses. The older shared-card notes below are historical
and must not be used to restore floating response cards or disconnected action tails.

A Scene contains machines and objects. A State is a selection within a machine.
Use those terms consistently. For user-facing logic, say timer, schedule, event,
check or transition action rather than calling everything a "handler".

- Reuse the original V2 State card geometry, controller alignment and connection
  components. Basic cards omit input controls from that same design.
- Inputs must be available before connections exist. The inspector's Inputs
  choice exposes authoring controls. Existing physical-input States default to
  input cards; an explicit user choice can retain the trigger-row alternative.
- Green corner entries and red configured exits retain their established
  meanings. Transition actions belong on connection diamonds, with order made
  clear, just as in V2. Conditions remain distinguishable from actions.
- Hexagons for checks and diamonds for actions are temporary placeholders. The
  user will supply custom nodes matching the established icon/card artwork.
  A check can be dropped from the palette onto empty canvas before configuration
  or wiring. Do not require an existing transition or a creation popup. Its
  connections determine its place in the transition path.
  A check may choose several paths. Rejection is no transition: the current
  State remains active, without a return arrow or re-entry. An explicitly wired
  path back to the source State is a different, deliberate outcome. Never
  manufacture that connection as the default for an unconnected/rejected branch.
- Authoring paths start with a trigger: an input or timer expiry can be a State
  exit. A timer exit references its existing timer definition, not a new timer
  started by entering that State. Conditional checks run authored flowcharts and
  belong on the path as visually distinct decision points with their possible
  outcomes visible. Keep action diamonds in authored order. Double-clicking a check
  opens its flowchart for editing; single-click selects it.
  Pure classification events may be presented as outcome connections rather than
  independent cards. Never infer threshold progression from pet names or evaluate
  conditions in Studio. Complex/unsupported structures must remain accessible and
  preserve their authored behavior. See README for the current projection limits.
- Show shared logic once inside its machine group, rather than repeating it on
  every State; State-attached timer exits are references to that shared definition.
  Keep shared checks and ordered action diamonds visibly connected to
  the card by the blue action path, not floating beside it. Removing implied
  State-return lines must not remove the card-to-action connections.
  Draw State/Scene connections only for explicit destinations; do not draw
  transitions merely to express which States the shared logic applies to.
  Preserve exact scope labels for logic restricted to a subset of States.
  State-specific logic stays attached to its State. Backend terminology does not
  automatically justify a new GUI concept; agree further visual abstractions
  with the user before implementing them.
- Do not add dead-end "End of response" arms to represent continued operation.
  State-local visual loops must not change runtime semantics. Machine-wide logic
  needs neither a return fan-out nor an "End of response" node.

## Development now starts with authoring

Events, Scene timers, State-entry timers and calendar schedules start in the
States palette as unconfigured, movable objects. Do not invent a time, receiving
machine or connection. Configure in the inspector; normal Save/Undo preserves
unfinished work. A trigger with no destination is not an implicit self-transition.
Only explicitly authored self-transitions draw return arrows. Preserve ordered
actions without depicting State re-entry.

Reconstruct the dungeon incrementally through the ordinary GUI in **Open →
Dungeon authoring progress**, at `authoring/Dungeon progress.peepproj`. It starts
empty once, then retains the user's saved construction progress. Do not make the
user recreate a blank project each time, reset this project, or populate it from
the canonical dungeon. Automated tests alone use disposable projects. The PeepOS
canonical source remains the inspection reference, not the from-empty authoring
test. Map creation and painting belong in the canvas palette; the inspector edits
the selected map's dimensions, paint layer and selected Player's properties.

Develop one usable slice at a time: create Scene/machine/States and wire physical
inputs first, then flowcharts/checks, timers and cross-machine connections.
Reuse V2's palette, icons, popovers, sockets and drag-to-create interaction.
The author creates pieces and connects exits to entries; Studio composes the
underlying supported records. Named connectors are references to a chosen signal,
not a rule that matching variable names execute logic. Different endpoint kinds
must retain their distinct meanings; cross-machine wiring is not an arbitrary
State jump. Do not expose backend send/receive bookkeeping as mandatory separate
steps when one authoring gesture can create the connection safely.

The agent implements and runs headless tests; the user builds and exercises the
workflow in the app. A step requiring hand-edited project records is an unfinished
authoring workflow, not an acceptable substitute. Current first-slice status and
manual checks are in README.

## The map belongs to the author

Show all machines in a large map. Machine focus is available through the
hierarchy. Single-click selects a State; double-click behavior remains
unassigned. Do not load an arbitrary State into the emulator on double-click.

The author chooses the layout. There is no single correct arrangement. Avoid
forcing all machines into vertical columns. Automatic arrangement is an explicit
user action, not something to repeat during preview, selection or reopening.
Arrange places timer/schedule/event cards and their actions on the left and
States on the right, following the cards' right-facing outputs. A fresh canonical
working copy is initialized with that Studio-only layout; normal Open preserves
existing saved arrangements. Never write this initialization into the PeepOS example.
That order is only a sorting default, not designated or labelled sides. The author
may place cards wherever makes visual sense. Machine frames use left-drag on their
empty background/header to move the frame and its contents; edges/corners resize
with the appropriate cursor. Resizing changes only the frame, not member positions
or scale. Middle-button drag pans anywhere, including over cards and controls.
Frame dimensions are Studio metadata with Save/reopen and Undo/Redo support.
Incoming arrows can be dragged between the existing green corners of the same
destination State. This changes only Studio layout and participates in Save/reopen
and Undo/Redo. Do not allow an arrow drag to change the destination State yet;
semantic retargeting and any confirmation interaction remain a future agreement.
When either connected State moves, automatically choose the shortest route among
the destination State's existing corner approaches. This may replace a manually
chosen corner, but preserves manual bends and diamond ordering/placement. Show
the choice during dragging and save it with the State move as one undoable layout
edit. Whole-machine movement retains its internal corners; preview and selection
alone must not cause automatic rerouting.
Use the existing inspector for selection details, not duplicate selection/action
panels below the map. Arrow dragging is a layout gesture, not an instruction to
open an inspector. Keep measured sockets alive across selection/preview refreshes
so connection components and their active pointer listeners stay mounted.
Preserve the camera and user positions while backend-reported active States are
highlighted. Do not imply event-trace playback that has not been implemented.

Zoom is continuous: fade details progressively while keeping card dimensions,
socket positions, titles, connections and active-State highlights stable. Do not
restore the rejected hard switch between full cards and shrunken overview cards.
Fully faded controls must not intercept clicks or keyboard focus.

The next milestone is V2 authoring parity for the machine view, including
repositioning State cards, machine groups, timers, schedules, named-event cards,
transition diamonds, bends and Scene destination markers. Restore the familiar
wiring and editing interactions rather than redesigning them. Save/reopen and
undo/redo are part of the intended arrangement workflow, not optional polish.
This is the target, not a claim that all these controls already work.

The repositioning pass now covers those map elements using the existing V2
connection renderer. Studio-only layout edits and their Undo/Redo do not invalidate
preview or exported bytes. Semantic edits still use the backend and invalidate
preview. Graphical wiring/retargeting parity is a subsequent pass, not implemented
by the movement work. Headless tests establish persistence and semantic isolation;
the user verifies the actual GUI. Do not automatically rearrange the map or reset
or replay the emulator during layout editing.

## Repositories and reference project

For the migrated dungeon, use `DUNGEON_AUTHORING_GUIDE.md` to identify the actual
prepared source and the construction gaps. Follow the source's direct instance
events, declared interfaces, named facing, checked destinations, Camera component
and interaction targets. Do not reconstruct old compiler bridges, camera arithmetic
or movement flags for their presentation. A reference opening and running does not
prove an author can build it from blank. Record missing creation controls explicitly
and judge a checkpoint only after the user can follow and edit the displayed logic.

The 2026-10-30 canonical source uses `scene.menu_component`, with pages, entries,
shared controls and staged choices. Treat Equipment as a Scene component, beside
Map and Camera. Do not generate navigation States, forwarding events, or an Apply
handler. `apply_owner` authorizes variable writes; it is not an event destination.
API94's rebuilt canonical source supersedes its earlier opening interception:
Player/Playing/B has the sole action `menu.open` with `menu_ref: equipment`.
New components start with no hidden `open` input binding. Preserve older source
instead of silently converting it. Discovery restricts this action to ordinary
root input routes; no flow or queued-event opening is currently supported.
The Menu has a workspace with pages and entries, selected-item inspector fields,
and links to/from its opening action. Its Pause root contains Equipment, Apply
and resume, and Cancel and resume. Equipment's A stages a choice; it does not
confirm until Apply. Player is the equipment writer. The old relay, interaction,
Round, chest-presentation and separate equipment-owner machines are absent from
this rebuilt source; do not recreate them for presentation.
Additions may remain incomplete drafts. Edit through public `scene.menu.*`
transactions and keep the preview's `menu_component` session state separate from
authored source. Use the advertised opt-in preview adapter and existing input/audio
receipts. Reload via Open canonical dungeon for new source; preserve edited copies
and do not run OS migration scripts over them. No separate replacement example.

- Studio: `C:\Peepshow\Peep Studio`.
- PeepOS: `C:\Peepshow\PeepOS`, located through `PEEPSHOW_FIRMWARE_ROOT`.
- `G:\PEEPSHOW` is historical archive material only. Do not import old
  monorepo or fork changes without explicit approval.
- Use the existing PeepOS-owned
  `examples\authoring\virtual_pet.peepproj` as a development reference. It is
  not a special pet API and must not become a competing Studio-maintained example.
- Editing tests use disposable copies. Do not modify the canonical source or
  change PeepOS incidentally during Studio work.

Cosmetic pet work, animated icons, age/discipline mechanics and unsupported
SEQUENCE/PROGRAM features are not part of the current GUI parity milestone.

## Working with the user

Read the repository instructions, this alignment and the relevant README
sections before proposing work. Inspect current code and read-only Git state;
historical delivery-stage descriptions do not establish what works today.
For backend integration, read the relevant contracts in the configured PeepOS
checkout. Preserve working UI and unrelated edits.

The agent programs and runs headless tests. The user verifies the desktop app.
Explicitly tell the user when a change requires restarting the GUI. Electron
main/preload changes do not hot-reload with the renderer; distinguish a full
Studio restart from renderer-only updates when handing off changes.
For browser Studio, explicitly state whether each delivery needs **no reload**,
a **browser refresh and saved-project reopen**, or a **dev-server restart**.
Ordinary interface Fast Refresh must retain the same page-owned browser worker
and preview consumer. React effect cleanup is not permission to close/recreate
the backend while keeping the old document visible. Backend/client/runtime-pin
changes require an explicit save/download and browser refresh; do not silently
replace the running session or replay source to reconstruct it. A full refresh
does not preserve unsaved work. Changes to React hook structure or application
bootstrap can force a full component remount: give the save/reload notice before
making those changes, rather than assuming Fast Refresh will preserve the UI.
Session/operation failures must be visible in
the workspace, not disguised as unrelated unfinished-connection diagnostics.
The browser hierarchy, canvas, inspector and edit controls must agree on project
availability. A retained document alone is not proof of a loaded backend session.
Open another project must have a clear Cancel path; a lost session must show
persistent recovery without stale editing controls. Dismissing an error must not
restore those controls. Preserve unfinished logic as editable source, and never
replay queued edits against a replacement project.
Preview does not automatically pause when Studio loses focus, a tab is hidden,
or the project chooser is opened. Expose Pause/Resume and Stop visibly. On focus
loss, clear held input and send the current snapshot without synthesizing gameplay
release actions. Keep backend focus generations and audio acknowledgements intact.
The browser rebuild retains the established Electron layout responsibilities:
device emulator above the left project hierarchy, editing canvas in the centre,
and selected-item properties in the inspector. The emulator has its own controls
and show/hide toggle; do not put it back into the inspector or treat hiding it as
stopping execution. Consult the existing desktop presentation before inventing
a different location for an established tool.
Keep the existing illustrated Studio logo/icons and global toolbar grouping.
Browser State cards also follow the desktop PeepShow presentation: green corner
entries and physical-input controls with authored trigger sockets. A trigger can
be explicitly wired back to the same State. Keep action diamonds on its loop and
distinguish this from a blocked condition. Moving a destination arrow between
corners of the same State is saved, undoable Studio layout; it never invokes an
authoring transaction or stops preview. Do not generate input handlers merely to
draw the physical controls.
Both side panes resize independently as UI preferences; showing the emulator must
not change the selected hierarchy width. Keep palettes dark and tools consistently
selectable. Do not fill normal canvases, hierarchy or inspectors with unsolicited
instructions (for example, how to select, drag or pan). Use concise labels, values,
relevant state and actionable errors. Optional explanations belong in tooltips or
explicit Help, not permanent paragraphs or extra collapsed instruction panels.

Do not use computer or browser automation to operate the app unless the user
explicitly changes that arrangement. Distinguish implemented code, passing
tests, user-observed GUI behavior and hardware evidence.

Keep communication direct. Explain concrete behavior and consequences instead
of introducing unexplained terms or unnecessary coordination. When an actual
cross-repository change is needed, name the exact code responsibility and why;
do not turn an editor task into an automatic handoff to another agent.

Do not execute Git state changes. At coherent checkpoints, provide exact
PowerShell commands with explicit file paths for the user to stage and commit.
Use `git diff --cached --stat` for the short summary; do not routinely ask the
user to print the entire patch. Do not push unless separately requested, and
provide the commands rather than executing them.


State control exposure follows the desktop interaction: a basic State has no
physical controls. Add trigger → Inputs reveals the whole controller (L/R,
Start, A/B and directions) with stems and sockets. This is Studio layout only,
persisted with explicit Save and local undo/redo. Unused controls are pale and
unused sockets pink; authored buttons are orange and sockets red. Green corners
are State entries. Dragging a socket to a destination creates the public response;
unused sockets do not block Run. Existing physical responses reveal the controller
without generating more responses. Never silently delete authored logic.

Browser canvas rendering: rounded CSS borders/backgrounds have produced internal
cross-line artefacts at fractional zoom (reported at 75%). Do not use that rendering
path for new or replaced zoomable node surfaces, buttons or selection rings.
Use SVG geometry: CanvasSurface for content-sized panels, or the State input SVG
faces for fixed controls. Keep HTML content and hit targets; surfaces must not
intercept input. Keep connectors outside button faces. Check compact, expanded,
selected and hovered appearances at fractional zooms, including 75%, before
claiming visual acceptance. The exact browser rasterizer cause is not proven;
this is a project rendering constraint based on the observed failures.

Flowchart presentation: expanded flows show internal logical paths, not explanatory
paragraphs. Use compact expressions (=, ≠, <, ≤, >, ≥); use coloured branch arrows
and a stop marker for rejection. Do not duplicate True/Pass or add False/Blocked/No
State change text. Keep useful accessibility labels and hover descriptions off the
canvas. Selection sets editing context; flowcharts expand only when selected at 200%
canvas zoom or above. Selection at normal arranging zoom must keep them compact.

Machine entry is distinct from Scene entry and Egg entry. It uses its own Start
marker, not the scene_entry artwork. Its position is Studio layout (entries keyed
by machine ID); dragging, Save and undo/redo must never change runtime source or
interrupt preview. Moving a machine carries its entry marker with its States.

Machine boxes contain their local States, entry, uniquely referenced flowchart
instances, rendered transition paths, action diamonds and labels. Bounds must use
rendered geometry so routing clearance and label width are not guessed. Edge/corner
resizing cannot cut through those contents. Store manual dimensions in Studio
layout only, with explicit Save and local undo/redo; never restart preview or send
a backend authoring command for a resize. Resizing leaves child positions unchanged.

Browser Map mode follows the desktop map interaction: properties at the top of
its palette, layer selection plus visibility in the top controls, imported-sheet
tile selection in the inspector. Maps are independent assets; Scene references
are set from the Scene inspector or hierarchy drag/drop, never map properties.
Painting queues strokes without resetting the tool. No map operation generates
objects, machines or gameplay. Browser map names stay in the Studio archive
sidecar with normal Save and undo/redo. Public readiness errors remain visible;
never create hidden gameplay to make a newly attached map executable.


## Browser placement versus map objects

Follow the desktop workspace distinction. Placement composes screen/UI graphics:
sprites, animations, text and shapes. Map gameplay objects are placed, selected,
moved and deleted directly in Map mode using its Objects tool/layer. They start
without artwork or a movement controller; configure these in their inspector.
Do not require a UI sprite to be placed first, then converted into a map object.
The public backend's separate visual/entity records are implementation details,
not a reason to send authors between workspaces to create one gameplay object.

Keep the Map Objects tool visible even when no Scene is attached; expose the
Scene context in its inspector instead of silently hiding the tool. Scene's
palette must expose the actual sprite, animation, text, rectangle, oval and line
workflows with the desktop icons. Renaming a generic Object button is not a
replacement for implementing those tools. Verify rendered palette contents as
well as backend commands; backend acceptance alone cannot prove tool visibility.

## Browser boundary interaction correction — 24 November 2026

Scene, State and flow endpoint layout belongs on the canvas. The socket core is the wiring target; its labelled grip moves the endpoint unit around the boundary. Support pointer/touch dragging and keyboard access through that grip. Do not substitute inspector side/position dropdowns or sliders, or add permanent implementation/status instructions to selected-item properties. This supersedes the earlier proposed inspector alternative in the visual plan.

## Actual Scene workflow verification — author instruction, 24 November 2026

For the screenshot-driven Scene repair, the author explicitly instructed: “test the actual authoring workflow before handing it back.” This authorizes the built Studio GUI regression in a disposable repository-local test session for this work. It does not authorize reading/changing user projects or operating unrelated apps. Run `npm run test:browser:authoring` for the actual New, link, Run-repair, explicit machine/State/Start, A transition and Save/reopen journey; backend construction tests alone do not satisfy it. Keep author acceptance distinct from automated GUI evidence.

Scene cards follow the approved compact landscape specimen. Do not cap a named endpoint to a tiny strip or substitute a tooltip for readable text. Scene endpoint labels/grips sit beside their connecting paths and move with their sockets; long text wraps. Physical State controls remain inside their State. Readiness errors name the Scene and relevant machine, explain the next explicit repair, and retain all original diagnostic paths. A Scene-wide error must not become an unnamed generic instruction.


## Author-confirmed Go to Scene model — 24 November 2026

The author specified: “logic machines can have a 'go to scene' node, which changes scene. if a 'go to scene' is added in logic it should create a corresponding labelled scene exit.”

Go to Scene is authored in Logic. Its matching labelled Scene-card exit is the overview projection of that same operation, not an independently created prerequisite. One palette placement creates the Logic node and its labelled overview projection; an unconfigured node is a saved Studio draft, and selecting its destination creates the public exit declaration; incoming trigger/response wiring remains explicit. The runtime representation is an ordinary response return with matched scene_exit_ref/target_scene when connected. Do not invent a new runtime opcode. An unconnected node remains saveable and its overview exit remains visible. Naming and targeting must stay consistent in both views. Selecting the projection can locate the Go to Scene node even without incoming responses; connected responses also retain exact machine/State/trigger/branch tracing.

Callable helpers return outputs to their caller; a caller continuation can reach Go to Scene. Shared behaviours cannot directly change Scene. Editor-only Go To references are visual aliases and must not be confused with executable Go to Scene logic.

All labels stay inside Scene cards. Double-click opens Logic; no Open Scene buttons or separate + Exit workflow. Use existing SVG surfaces, sockets and line styling. This slice must not introduce another card redesign. The previous agent's machine-start rows and 320 × 240 size were implementation decisions, not author-approved requirements. Layout and names stay editor metadata with zero semantic/build/framebuffer/reset work. Preserve incomplete source, explicit Save, undo/redo and stable identities. Referenced-node removal must require explicit disconnection; never silently replace the response with Stay.

The previous “Latest Scene correction” text incorrectly treated the agent's decisions as agreed rules. This section replaces it. Broader Scene lifecycle, visual acceptance, tablet and long-session qualification remain separate.


## Fresh-project Go to Scene placement correction — 24 November 2026

Place Go to Scene directly in a machine before choosing a destination. A fresh project has only its starter Scene: do not require another Scene, silently choose Restart, or fabricate a target. The unconfigured node and its labelled overview exit are saved Studio draft metadata (goToDrafts), with local history and no semantic RPC. The published API requires a real destination for scene_exit.add, so the public declaration is created only when the author selects one. Keep the draft name, placement and machine ownership when configuring it. Wiring may precede destination selection. Explicit input wiring creates a genuine unfinished response and a saved editor connection to the pending Go to Scene; no destination or Stay is invented. Pending nodes stay selectable, renameable, removable and saveable/reopenable. The shared Scene inspector lists pending exits too.

Configured nodes retain machine ownership in goToOwners. Both pending and configured nodes placed inside a machine are its children and contribute to frame containment. Machine movement carries their saved positions. Layout pruning must retain draft metadata and draft overview ports through Save/load and unrelated semantic changes. Do not lose unfinished nodes merely because there is not yet a backend exit identity.

The prior GUI test pre-created a destination and placed outside the machine; it did not cover the reported fresh-project interaction. The new test starts before any other Scene exists, places inside Main, checks an empty destination, renames, verifies the matching overview exit, inspects saved source for zero fabricated exits/routes, reloads/reopens, then tests removal/history. The normal journey configures a node placed inside the machine and wires it through actual Run. See dist-test/browser/scene-workflow/00-fresh-machine-draft.png and 00-fresh-overview-draft.png. User acceptance remains separate.


## Global authoring interaction rule — author instruction, 24 November 2026

Place first. Configuration, movement and wiring should not impose an unnecessary order. Go to Scene accepts input wiring before its destination is configured. This is the default direction for every authoring tool, not a special case for Go to Scene. Preserve unconfigured items through local history and explicit Save/reopen. If the public API cannot represent an incomplete item, use truthful Studio draft metadata until it can be configured; do not invent runtime records or silently pick values. Do not make pre-placement configuration or a workspace detour a prerequisite for ordinary creation. Existing tools must be checked against this rule as their slices are rebuilt; recording this rule does not claim every existing tool has already been corrected.

When a reference requires another authorable item, offer New in its inspector picker where the public API supports creation. Keep the current editing workspace, item and unfinished work. Create only the requested item and its author-approved defaults. New Scenes include one machine, one initial Start State and its connected Start marker (author correction, 25 November). Do not generate artwork, objects or gameplay responses. The author wants a convenient and fun game-making workflow. Verify discovery and the real fresh-project journey, not only backend acceptance or preconfigured fixtures.
## Destination workflow increment — 25 November 2026

The destination workflow reuses Go to Scene's existing destination label as a navigation link; double-clicking its face also opens destination Logic. Wiring sockets retain their role. A contextual return control names the source Scene/operation and focuses the exact source node. No Open Scene card footer, inspector navigation clutter, new card geometry is introduced. Creating a destination in the picker keeps source editing context. New Scene includes one machine and one initial Start State with Start connected. Maps and gameplay remain author-created. Navigation must not edit source, compile, reset preview or request entry framebuffers. Return context is bounded ephemeral editor state, not runtime data.

The fresh-project GUI journey passes 22 checks, including unfinished destination Save/reopen, named readiness repairs, exact source return, actual transition and objectless-map Build/reopen/Run. See browser/SCENE_FLOW.md for evidence and limits. This is implemented and automated-tested; author acceptance of this increment is pending, as are tablet and long-session qualification. Existing graph visuals have not received a new blanket approval through these tests.


## New Scene default machine — author correction, 25 November 2026

The author instructed: “if a scene requires a machine, it should be created with one”. The first correction added an empty machine; the author rejected the subsequent missing-State error too. Both Scene-palette placement and New Scene in destination pickers now include exactly one ordinary machine, one Start State owned by that machine, and its connected Start marker. This supersedes both earlier no-machine and empty-machine defaults. Do not attach maps, create objects or add gameplay responses as part of this default. Existing loaded Scenes are not repaired implicitly. Preserve unfinished Save/reopen. Scene and default machine undo/redo together; destination selection remains the next separate history action. This changes the approved creation default, not navigation, graph styling or runtime semantics.

## Complete editing lifecycle — author instruction, 25 November 2026

The author instructed: “when something is implemented it must be undoable as well as deletable”. Creation alone does not complete an authoring feature. Include deletion, undo/redo and Save/reopen in each implementation slice, preserving independent content and explicit reference handling. Report a confirmed public-API deletion dependency before calling a slice complete. That blocker was verified on API154 and is historical: the API157 integration now exposes public scene.delete with undo/redo. Studio deletion controls are the next lifecycle slice; the backend integration alone does not complete the GUI. See browser/API157_INTEGRATION.md for tested scope and browser/OS_REQUESTS.md for resolution status. Do not substitute editor hiding, archive rewriting or local-backend changes for public deletion.


## API157 integration — 25 November 2026

Current worker and contracts pair at 7db10aa90b83b934d1858180afa9c9c457897a59. This release supplies Scene deletion, targeted entry thumbnails and typed received/callable bindings. Scene deletion preserves incoming references as diagnosed unresolved source, clears deleted package entry, permits zero Scenes, and preserves independent assets. Implement the GUI lifecycle next with its complete undo/redo and Save/reopen journey. Existing target-scoped discovery remains authoritative. Received-value runtime writes saturate to declared bounds; do not add a routine Clamp option. No dynamic outgoing payload construction is supported. The frontend for these new controls has not been implemented by the integration. Do not keep reporting the API154 deletion or thumbnail backend gaps as current.


## Scene deletion GUI — 25 November 2026

Delete Scene is implemented in the shared Scene inspector for Scene flow and Logic, admitted by fresh lifecycle discovery. Use one public deletion edit. Resolve the visible editor Scene and edit context consistently after deletion; do not automatically open Problems for a deleted destination. Preserve returned diagnostics for the explicit Problems/Run/Build paths. Undo/redo restores/removes exact source identity and editor layout together, including pending drafts, without changing independent assets. Missing destinations keep their authored Go to Scene and incoming responses; offer a direct repair action on that node with exact returned paths. Entry deletion never picks a replacement. The last Scene may be deleted; an empty project can Save/reopen and recover through explicit Scene creation and entry wiring. Empty Run reports readiness without an invalid preview request. The slice is automated-tested (11 fresh-project GUI checks and 24 Scene model tests); author verification remains pending. Other authoring lifecycle slices, tablet and long-session qualification remain separate.

API157 has a separately confirmed export issue: after deletion of a previously saved Scene, project.export retains that old unreferenced Scene file although the manifest and freshly loaded public source exclude it. Scene counts must follow project.json.scene_sources. Preserve this distinction in reports and forward the public reproduction in browser/OS_REQUESTS.md. Do not privately filter or rewrite backend files to conceal it.


## Quiet deleted destinations — author correction, 25 November 2026

The author rejected large automatic error panels and authoring blocks after deleting a destination. Treat the surviving Go to Scene as unfinished: keep its node/wires/source, display Choose destination on the existing node and picker, retain a small unfinished indicator, and let the author keep editing and Save. Clicking the node prompt opens that node's inspector without opening Problems. Keep exact backend diagnostic paths available on demand. Strict Run/Build readiness remains authoritative; no-op execution, automatic replacement destinations and silent wiring changes are not permitted.

The former machine_logic crash came from displaying a fallback Scene while edits used a cleared Scene ID. The active editor identity is now resolved once for rendering and edits, separately from package entry. Independent variable/asset edits use document-level public transactions when no Scene exists; do not manufacture an empty Scene to support them. The fresh-project GUI test covers deletion without a panel, Logic editing immediately after deletion without reselection, direct destination picking, source-preserving history/Save/reopen and independent variable creation/history with zero Scenes. Author verification remains separate.


## Wire Go to Scene before configuration — author correction, 25 November 2026

The author rejected destination configuration as a connection prerequisite. A newly placed Go to Scene must accept ordinary input wires before choosing any destination. Keep genuine unfinished public responses and preserve their pending target connections in Studio metadata; never invent a destination, Stay action, relay or executable placeholder. Existing Go to Scene nodes whose target was deleted remain wireable through their preserved declaration. Choosing a destination converts the existing pending connections into normal public Scene-ending responses, retaining source identities and actions. Configuration, removal and wiring each support undo/redo and explicit Save/reopen. Reuse the existing node, socket and route treatment; this is not another graph primitive.

The fresh-project GUI verifies two physical inputs wired before configuration, unfinished reopen, removal/history, one-step configuration undo/redo, and actual A/B transitions after destination selection. A separate public-worker test exercises callable Out/Blocked persistence and execution and a new input connected to an existing exit with a deleted destination. Other unsupported contexts, including direct shared-behaviour Scene changes, remain outside normal admission. Author verification remains separate.

## Logic workspace staging — author decision, 25 November 2026

The author clarified that placing something on the Logic workspace does not put it in the executable project: connection to machine logic does. States must be placeable and configurable on the background too. Placement within a machine's rectangle is not itself a connection. Detached nodes and connections between detached nodes remain Studio workspace drafts, preserved by explicit Save/reopen and undo/redo. This supersedes earlier placement-based ownership and immediate public creation rules for these Logic nodes. It does not change the expressly approved connected starter machine/State supplied by New Scene, or the independent asset/object workflows.

The author selected: “Return to staging with configuration preserved” when a node loses its last connection to a machine. Keep any detached connected group together, including its internal wires, actions and configuration. A cycle among detached nodes does not make it part of a machine. Other live connections prevent premature detachment. Attachment/detachment is an explicit wire edit with one coherent Studio undo/redo result, not an effect of movement, selection, resize, zoom, validation or Save. Never invent Start links or execution order. Connecting an unfinished supported node remains possible; represent admitted unfinished source truthfully and retain editor drafts for details the public API cannot yet express.

Use the pinned public API to materialize and remove executable source, with revision checking and failure rollback before publishing the editor result. Do not leave stale executable copies behind after detachment, privately rewrite backend source, or delete independent/referenced definitions as cleanup. Keep Studio draft identities stable across attachment, detachment and history. Derive machine containment from actual attachment, including Go to Scene placed outside its eventual machine. Pure staging edits and layout changes issue no semantic, Build, preview-reset or framebuffer work. Public readiness remains authoritative for attached source; detached experiments must not cause executable-project readiness failures.

The first implementation now covers ordinary States, embedded flowcharts, their route actions and Go to Scene. These use saved workspace records and public attach/detach projection; ownership follows connections, not placement. Existing disconnected/Any State/unresolved source is preserved rather than silently migrated. See browser/LOGIC_WORKSPACE.md for the ten-check fresh GUI journey, 22 public-worker checks, model/compatibility evidence and limits. Author verification, tablet and long-session qualification remain pending. Do not treat this as proof that every older palette/inspector or execution context has been converted.


## Standalone actions — author correction, 25 November 2026

The author explicitly extended place/configure/attach to actions. Action placement on blank Logic or flow workspace now creates a saved staged diamond, configured through the existing inspector. Drag onto the desired real transition/flow path with an insertion-order preview; drag off to stage again or transfer between paths. Rectangle overlap does not publish it. Reuse the shared SVG action face, existing value controls and target discovery. Preserve deletion, one-step attach/detach history, explicit Save/reopen and Escape cancellation. No inspector position forms, fake runtime owners or generated parking responses. See browser/STAGED_ACTIONS.md for 11 fresh-project GUI checks, public-worker execution/Build evidence and remaining limits. Author verification is pending.


## API159 integration and bringup - 26 November 2026

Runtime and contracts now pair at 06d9e76c4ad443f53ec41a0f9171406a65380c45. See browser/API159_INTEGRATION.md for verified checksums, public-worker tests and existing fresh-project GUI regression evidence. API158 advertises genuine bounded-DAG convergence; preserve one shared node/tail rather than cloning actions, creating relays or hidden States. API159 adds Scene background presentation (white/black/map) and per-visual cell alignment/nudges, distinct from animation frame pivots. These new controls remain planned, not implemented by the worker upgrade. Continue to gate normal authoring on discovery in the exact context. Current HW6 terminal-order Build still requires map-bound Scenes even though non-map preview works. Do not infer non-map package delivery from general background hardware qualification or generate maps to bypass readiness. The API157 saved-deleted-Scene ZIP retention issue also reproduces on API159. Keep authored-path diagnostics and incomplete Save intact. No new Studio hardware/tablet/long-session qualification is claimed.


## Scene Background controls - 26 November 2026

White/Black/Map is a Scene property, discovered through authoring_foundation.scene_background and authored only through scene.background.set. Preserve effective compatibility defaults and explicit unfinished combinations; never auto-detach/attach maps or generate fill objects/gameplay. White/Black render on the placement canvas; controls, diagnostics, source preservation, deletion/history of ordinary artwork, Save/reopen and runtime Map Build pass the fresh-project GUI journey. Scene/background/map-colour/camera thumbnail invalidation is local/selective and never generates frames on layout edits. Map camera imagery beneath editable screen-space artwork remains blocked by API159's missing isolated-world render hook; complete entry frames already contain that artwork. Keep the map editor limitation explicit, and report the confirmed OS rendering dependency rather than claim the whole overlay slice complete. See browser/SCENE_BACKGROUNDS.md for evidence and browser/OS_REQUESTS.md for the requested public surface. Author/tablet/long-session qualification remains pending.


## Background control discoverability - author correction, 26 November 2026

The author saw only the Map-unavailable notice and no controls in the placement workspace. Background must remain directly accessible in the Scene canvas toolbar beside Grid/Snap, regardless of selected artwork or active tool. Reuse one shared field with Scene properties and the same public command/history; do not make the author select the Scene in the inspector first. Keep the Map rendering limitation a compact contextual status rather than a large standalone message. Verify the actual canvas control and preserve current artwork selection when changing it.


## Map camera editor view - correction, 26 November 2026

The author rejected a Map control that still showed a placeholder. The prior claim that an OS map-only framebuffer was required was an audit error: the existing Map editor tile compositor and cameraViewport can supply the authored presentation. That OS request is withdrawn and supersedes earlier blocked statements. Scene placement now reuses these components to draw a cached 168x144 authored camera/world image below separate editable screen artwork. No gameplay execution, backend compilation/reset, generated content or new runtime semantics are involved. Never regenerate it for pan/zoom/selection or screen-artwork movement. Preserve source diagnostics and bounded image ownership. Use the emulator for canonical running state; authored view uses authored camera/entity values and first animation frames. See browser/SCENE_BACKGROUNDS.md for the actual GUI and pixel/source comparisons.


## Author checkpoint - 26 November 2026

The author confirmed the corrected Map background works and requested a commit checkpoint. This confirms that reported authoring result, not blanket acceptance of all presentation/logic tools or hardware/performance qualification. Stage API159 integration, matching vendor snapshot, Background/map-camera implementation, tests and documentation together; exclude unrelated desktop, assets and authoring projects. Git commands remain the author's action under the recorded workflow.


## Conditions and branch joins — 26 November 2026

The author requested conditions and genuine joins with the existing staging and visual rules. The normal Condition tool reuses an embedded flow container with a variable check; it is configurable before machine attachment. Internal loose conditions/actions and their links remain saved editor drafts until structurally reachable from flow Entry. First-link removal preserves a shared tail; last-link removal stages it. Unused outputs and caller tails are preserved locally and restored on reconnection rather than silently rerouted. Shared paths use one node identity and one common approach arrow; crossings use bridges without a junction. Loop rejection is inline and atomic. Internal connectors now share line dimensions, dashes, arrows and bridge paint with Scene routes; ordinary outer Logic dashes use the same token. Internal editing begins at the agreed 200% threshold. See browser/CONDITIONS_AND_JOINS.md for implementation, automated evidence and remaining context/lifecycle qualification. Author verification remains pending.


## Flowchart line scale — author correction, 26 November 2026

The author found internal connectors too chunky at the zoom required to edit flows. Reuse the shared line grammar in local SVG units, letting stroke, dashes, arrows, bridges and join dots scale with the internal nodes. Do not counter-scale these decorations to outer workspace dimensions. Preserve the larger invisible hit areas for selection, wiring and staged-action drops. This correction supersedes the equal-workspace-size wording above.


## Direct flow arrows and boundary exits — author correction, 26 November 2026

28 November correction: every individual internal transition has its own
selection in the contextual inspector. Entry, each condition/Find branch and
the joined continuation must not leave the inspector on whole-flow properties.
Show its source/branch/destination and the normal Delete transition action;
Delete/Backspace on the selected canvas connection deletes that connection.
Do not expose whole-flow/placement deletion for a selected transition. Selecting
is view-only. Deleting one incoming branch preserves any shared tail still in
use; the last disconnection stages configured work. Preserve normal history
and explicit Save/reopen. Keep direct arrow reconnection and boundary gestures;
do not restore the rejected Disconnect line button on the canvas.

The same individual selection/deletion applies to outer State transitions.
Selecting a line or arrow identifies the specific connection in the inspector;
Delete transition and canvas Delete/Backspace remove that connection, rather
than the complete trigger response. Trigger deletion remains an explicit action
when the trigger itself is selected. Preserve sibling outputs, shared paths,
configured actions, history and explicit Save/reopen. The last input connection
to a flow stages its configured response and flow; an explicit State input wire
reattaches that response. Last-link States return to staging. Unfinished Go to
Scene links remove only their own saved connection, preserving trigger and draft.
See browser/STATE_TRANSITIONS.md for implemented and automated evidence.

The author rejected the contextual Disconnect line button and the Output palette tool. Flow arrows must be visible clear of sockets and directly draggable to another node or blank workspace. Dragging to the box boundary previews and creates a connected exit in one history step. Dragging an exit along the boundary moves its existing identity; dragging it away removes it. Click the exit for its existing name field. No inspector placement/connection form or replacement context button. Individual branch arrows have separate hit regions at joins; the common leg remains one shared node path. Exits do not reuse deleted identities or revive retired caller wiring. Preserve removed caller content in editor history/sidecar, with no ghost connections. Empty flow drafts remain saveable without fabricated outputs. Escape/cancel/focus loss restores the pre-gesture graph. Keep thin local-scale linework and useful invisible hit areas. See browser/CONDITIONS_AND_JOINS.md for actual evidence; author acceptance is separate.


## Conditions stay inside flowcharts; no stub arrows — author correction, 26 November 2026

The separate outer Condition shortcut and persistent arrows on unconnected node exits were agent additions, not agreed design. Both are removed. Create/select a Flowchart, then place and configure Condition nodes inside it. Unconnected ports show sockets only; start a connection by dragging from a socket. Show a temporary wire only during that gesture. Actual authored connections retain draggable directional arrows and genuine joins. Do not add loose-end stubs as stand-ins for connections. Existing one-check flowcharts remain editable as flowcharts; do not migrate or rewrite author projects to remove the palette shortcut. This supersedes earlier descriptions of a normal outer Condition tool and stub-arrow gestures.


## Audit before further flowchart work — author instruction, 26 November 2026

The author requires the remaining flowchart interactions to be checked against the prior agreement before implementation continues. Do not add controls or behaviours that were not discussed. Variable, Cell clear and Property checks should be treated as types of one internal Condition node, rather than distinct author-facing entities. An API node kind or capability does not automatically justify a new palette item. See browser/FLOWCHART_INTERACTION_AUDIT.md for the inspected API159/source inventory, tested versus missing coverage, staging/binding and nested-call gaps, and the proposed limited consolidation. This audit changes no application behaviour. Find object also captures an identity; any consolidation must preserve that result and dependent references. An unresolved question about unwired success branches is recorded in the audit; do not choose its execution behaviour without the author.


## Reviewed flow overhaul — 26 November 2026

The author approved trying the consolidated Condition model and a visual cue for available data. One internal Condition tool now selects Variable, Cell clear, Property or Find object in its existing inspector. Preserve node identity, branch wiring, placement, staged configuration and declaration ownership across type changes and history. New UI charts have no implicit Entry-to-Out connection. Cell/Property references remain staged until their checks are connected. Purple line accents and short typed source labels indicate available values alongside blue execution paths; they do not author variables, sends or automatic payload forwarding. Captured identities must not appear on Nothing found or on a join reached without them. Chart/node/text/cue colours use shared light/dark tokens. See browser/FLOW_OVERHAUL.md for the implementation, evidence and remaining abilities; author acceptance is pending. The unwired-success question retains existing semantics until answered.


## Find current-facing execution — author failure, 26 November 2026

The author disproved the inspector/history-only qualification of Find current facing. API159 literal facing_ref fails typed callable expansion; a correctly typed Facing parameter expands to reference_ref/property_ref while target admission expects facing_ref. The actual packaged-worker reproduction fails strict preview and Build; fixed-direction preview executes against the same valid populated group. See browser/API159_FIND_FACING_OS_REQUEST.md and browser/FLOW_AUTHOR_CHECKLIST.md. Studio also needs proper typed caller binding after the OS fix. Do not claim this feature works, substitute a fixed direction, modify the backend, or mark author verification complete. The attempted partial Studio conversion was removed.


## Ordinary flowchart ownership — author correction, 26 November 2026

The author requires ordinary flowcharts to organise one response; reuse is explicit. New UI charts are response-local editor containers and publish their reachable contents as ordinary response DAG nodes, with one shared identity per internal node. Do not force callable signatures/arguments or the callable parameter budget on ordinary logic. Preserve the box, sockets, staging and history in explicit saved Studio metadata. Existing callable/shared source is not migrated on load; an existing single-response box offers Use only in this response as an explicit undoable conversion. Shared definitions remain intact. See browser/ORDINARY_FLOWCHARTS.md for actual worker/GUI evidence and limits. Ordinary Find current-facing preview now executes through native target source and follows runtime turns; the populated-query Build fixture still returns the distinct transport-limit diagnostic. The callable expansion defect remains for explicit callable source. Do not conflate these results or claim package/hardware qualification.


## Internal route editing and data colour — author correction, 26 November 2026

The author rejected unreadable overlapping data labels and the single purple accent. Internal line bodies now reuse outer-transition section dragging and double-click bend insertion; arrows retain reconnection semantics. Persist routes in existing validated wire-layout metadata and keep route movement strictly layout-only, with history and explicit Save/reopen. Colour the complete data-carrying path, direction arrow, common-data join and crossing bridge purple; execution-only paths stay blue. Place typed read-only labels inside the chart clear of node faces and boundary labels. This supersedes the earlier short-accent rule, without adding inspector controls or data sockets. See browser/FLOW_LINE_LAYOUT.md for actual GUI/model evidence and pending author review.


## Actions live on lines — author correction, 27 November 2026

The author rejected internal actions as independently connected input/output nodes. Render each action sequence as diamonds carried by one routed transition, with no action sockets or separate per-action arrows. Keep a shared action tail once after its junction. Dragging along the same execution slot is layout-only and preserves identity; crossing another action changes order explicitly. Dragging onto blank workspace stages it, including inside the flowchart. Final-arrow reconnection retains the sequence; removing an action rejoins the line. Wire-to-line joins remain supported without action input controls. Preserve API action records, native response semantics, cancellation, history and explicit Save/reopen. See browser/ACTIONS_ON_LINES.md for evidence and author-review status.


## Flow action scale — author correction, 27 November 2026

Flow-palette actions retain the shared flow drawing scale while staged or undocked, including placement on blank Logic workspace. Use their existing saved editor context rather than inferring size solely from DOM containment. Preserve the drop centre when docking/undocking. Flow insertion rings use the flow diamond dimensions and inherit the same canvas zoom, with explicit SVG sizing. State action dimensions, State insertion preview and State palette behaviour remain unchanged. Verify physical rendered bounds through docking, undocking and Save/reopen; see browser/ACTIONS_ON_LINES.md and FLOW_AUTHOR_CHECKLIST.md.


## Flow action reinsertion — 27 November 2026

A staged action's Flow drawing provenance must not force callable execution.
Validate insertion against the actual destination context, consistently with
its palette. Keep undocked flow actions above chart panels. A rejected drop must
preserve configuration and restore the visible staged position; retry, history
and explicit Save/reopen must work. See browser/ACTIONS_ON_LINES.md for tested
evidence and browser/FLOW_AUTHOR_CHECKLIST.md for pending author acceptance.


## Passing-value labels — 27 November 2026

Keep each value/type label visibly attached to its own route, never placed in
unrelated free space beside another branch. The 28 November author correction
requires a compact label shown only while that transition is selected. Selecting
a node, another line or blank canvas hides it; data-carrying lines stay purple.
Authors can drag the label along its route, to either side and farther away;
the pointer follows it rather than imposing a fixed distance. Route fraction
and signed distance are Studio layout metadata with cancellation, undo/redo and
explicit Save/reopen. Preserve older side-only saved positions;
label dragging must cause zero semantic, Build, preview-reset or thumbnail work.
See browser/FLOW_LINE_LAYOUT.md and browser/FLOW_AUTHOR_CHECKLIST.md.

## Directional manual-route correction — 28 November 2026

The author approved drag-to-straighten on 28 November. Drag an outer or internal
line section near its immediately adjoining parallel section to preview and
remove the redundant corners on release. Snap within 8 CSS pixels, converted
through the actual graph/SVG scale. Every move uses the original gesture
snapshot so continuing past the alignment restores free movement. Never use
global self-intersection simplification: distant bends, manual crossings and
the confirmed patrol-route movement must remain intact. Preserve socket
directions, actions/order, labels, cancellation, one-step history and explicit
Save/Download/reopen. This is editor layout only and must cause zero runtime
work; no inspector or palette control is added.

The supplied Dungeon archive reproduced a bottom-output patrol return that
could not move upward. A fixed socket stem must not clamp or erase the rail
being dragged. Manual editing, rendering and Save/reopen now preserve authored
sections and add endpoint bends outside measured faces when necessary. Automatic
route choices and runtime source remain separate. The prior pointer-capture
patch did not solve this directional barrier. The author confirmed the corrected
patrol transition works on 28 November. Exact-project GUI evidence and the
remaining separate author checks are recorded in browser/ACTIONS_ON_LINES.md
and browser/FLOW_AUTHOR_CHECKLIST.md.

## Shared crossings and flow sockets — 28 November 2026

Save/Download validation must accept the editor's own connection identities
consistently across bends, action positions, endpoint pins and arrow order.
These keys are opaque Studio metadata, not runtime capability names; do not
maintain independent feature-prefix allowlists. Preserve exact layout through
archive creation and initialization, including custom outputs and unfinished
Go to Scene links. Never delete metadata to make export succeed. Any malformed
record must identify its Scene, field and key. See browser/STATE_TRANSITIONS.md.

Flow gesture refusals use the existing screen-space status bar, never a panel
inside the zoomed chart. Clear the notice after four seconds, the next pointer
interaction, Escape, window blur or leaving editing detail. A rejected socket
move preserves its previous position and creates no source/layout/history work.

All visible unconnected graph crossings use the shared jump painter, including
Scene links, outer State/flow routes and expanded internal paths. Use rendered
curves, deterministic connection identities and theme-aware clearance; retain
purple data colour and local flow drawing scale. A real join keeps its dot.
Painting order and transient label visibility must not flip bridge ownership
when selecting a line or action. Keep decoration out of hit testing and source
geometry, with bounded weak caches and no runtime requests or idle polling.

Flow boundary entries use active/unused green and exits active/unused red,
following actual external wiring at every zoom. A return that only finishes its
response has no invented external self-transition. Explicit self-transitions
remain visible. Normal behaviour check cards follow the same socket convention.
This is implementation and automated evidence, pending author verification;
see browser/GRAPH_STYLE.md and browser/FLOW_AUTHOR_CHECKLIST.md.


## Crash diagnostics and memory investigation — 27 November 2026

29 November update: the author directly observed Firefox memory rise by multiple
gigabytes during a lag and fall on recovery. Treat this as new correlation evidence,
separate from the older corrected profiler observation, not allocator attribution.
The supplied session export confirms up to 20.4 s visible-tab delay and 17.1 s
input queue delay; its normal event ring had lost the slow calls. Diagnostics capture
version 2 independently retains the worst and five recent stall episodes, nearby
operations/resources, preview workload counts and Firefox ErrorEvent fallback
locations, including bounded crash checkpoints. Save/Download and refresh/reopen
are required to activate it in an existing session. Lag remains unresolved; no
allocation stacks or worker-internal timing are available from these measurements.
See browser/DIAGNOSTICS.md for bounds, verification and browser limitations.

Later 29 November, the author's 19:06 Firefox profile confirms collector work in
the actual Studio content process: 89.97% of page-thread samples contain cycle
collection, a completed CC visits 72.65 million GC-managed nodes, and major GC
reports a 4.27 GB post-collection JS heap. The PeepOS worker is waiting throughout.
The interrupted JS stack is React Flow node dragging; this is not allocator or
retaining-path attribution. The later blank window has no confirmed crash reason
in this capture. Read browser/SESSION_PERFORMANCE.md's profile section and the
sanitized dist-test/browser/firefox-freeze-profile-summary.json before treating
earlier negative reproductions as representative of the affected session.

The subsequent source investigation reproduced a graph callback retention chain
in the actual LogicCanvas and Scene flow component functions: node.data callbacks
retained a rendering scope containing the preceding nodes array, recursively
keeping old layouts and documents alive. Builders now run outside that scope and
local helpers use a stable latest-callback bridge. Headless 300-update probes
retain one layout/document generation instead of 300, and release them on modeled
unmount; they do not clear or truncate project history. See the repair section in
browser/SESSION_PERFORMANCE.md for exact measurements, heap path and limits.
Activate with Save/Download, browser refresh and saved-project reopen. Full author
Firefox-session acceptance is still separate from this measured leak repair.

30 November correction: the author confirms multiple browser/session reloads
since the earlier debugged session. Do not dismiss the 09:33 follow-up profile as
an old unrefreshed session; that was the agent's misinterpretation. Collector
overload recurred (74.1 million GC-managed nodes visited; 4.25 GB post-GC JS heap).
Earlier emulator playback remains a candidate despite the worker being idle in
the capture. Isolated 5,000-update client/emulator probes do not reproduce growing
snapshot counts. The subsequently supplied 600 MB Firefox heap snapshot identifies
1,848,696 native timing-detail roots: sampled paths retain devtools property-row
arrays and formatted strings, matching React 19.2.8 development Performance
Tracks. Studio now clears new React measure batches through one shared native
observer, with numeric cleanup status/counters in Diagnostics. Actual Firefox
React and native Node WeakRef tests verify cleanup; full browser tests/build pass.
Save/Download then refresh/reopen is required to release the old native buffer.
This complements the real callback/history repairs; do not dismiss recurrence as
an old page or claim full author long-session acceptance. Read the affected-heap
section of browser/SESSION_PERFORMANCE.md and keep diagnostic payloads bounded.

The author reports lag across all workspaces after the browser has been open for
more than 30 minutes, persisting after preview stops. The later correction
attributes the roughly 10 GB observation to the power profiler; Studio memory
growth is unconfirmed. A blank page was also reported. This remains
unresolved; smaller Electron/Firefox fixtures are not proof of a fix. Preserve
bounded crash-surviving diagnostic checkpoints without saving/replaying projects.
Retained diagnostics from older hot-reload code must remain readable. Avoid redundant
flow rendering and identical framebuffer repainting; keep history and API semantics.
API159 Stop currently suspends rather than disposes the backend preview. Do not
restart the worker or discard undo history silently to free memory. See
browser/DIAGNOSTICS.md and browser/OS_PREVIEW_MEMORY_REQUEST.md for evidence,
limits and the explicit backend lifecycle request. The original failing project
may help reproduce the slowdown, but investigation must cover the whole session
and more than 30 minutes of actual elapsed time.


## Session-wide lag and original-artwork history — 27 November 2026

The author's corrected symptom is lag across workspaces after more than 30 minutes
of window uptime, persisting after preview Stop. The 10 GB reading was likely the
power profiler and must not be attributed to Studio. Original artwork was being
deep-copied into both snapshots on every history step; 100 position changes with a
1 MiB payload retained roughly 201 MiB of extra heap. History/layout cloning now
shares immutable source image strings while cloning all mutable metadata. Exact
byte-change dirty checks, undo/redo, deletion and explicit Save/reopen remain intact.
Do not reintroduce full artwork serialization/cloning into ordinary layout edits.
See browser/SESSION_PERFORMANCE.md for measured evidence and qualification limits.
The original long-session author experience still needs verification; short or
accelerated tests are not a substitute for more than 30 minutes of actual uptime.

## Emulator stepping — author correction, 29 November 2026

Debugging uses the existing emulator inputs. Keep Logic Step and State Step compact
in its playback header, reuse Play for Continue, and show the OS execution location
on the Logic canvas. The separate debug input/event selectors, raw trace/value
panel and host-receipt console were rejected and removed. Do not reintroduce them.
Mark the next operation distinctly from committed active States, using returned
route/node/action identities and existing flow publication mappings. Keep canvas
layout and source unchanged. Retain only the release belonging to an admitted
physical press for explicit stepping; do not queue extra presses or retag releases
after focus changes. See browser/DEBUGGER.md for current implementation and tests.

The author explicitly permits Studio-only SFX audition during debugging. Play a
cue after the OS reports its SFX action executed; suppress its later committed
copy. Do not request an OS feature for this presentation behaviour. Earlier
prohibitions on diagnostic audio copies do not apply to this approved debug-only
audition. Do not change normal Run timing, source or the OS's transaction rules.
Inspection must not replay sound; abort/rollback cannot undo sound already heard.

The author also authorizes Studio-only visual stepping for Move and Set Facing.
Use successful recorded action results to draw a temporary authoring preview;
do not treat the absence of a pending backend framebuffer as an editor blocker.
Keep source, execution and committed snapshots unchanged. Clear the temporary
image on abort/Stop and replace it at commit. Gameplay time remains frozen during
these action previews; do not invent evaluation results.

The author extends this requirement to all available actions. Visual actions show
their effects at their own step; nonvisual writes, timer operations and sends show
compact applied results on the existing Logic marker, not a separate debug console.
Explicit clips/effects may use a finite Studio drawing clock while gameplay stays
paused. Repeated inspection must not restart it; Stop/abort/commit must cancel it.
Do not treat absent partial frame publication as an editor-feature blocker.

## Unified emulator playback — 29 November 2026

Play, Pause and debugger stepping share the same live preview. Pause opens Logic
inspection without reset; Play completes the paused response and resumes from
its resulting state. Keep compact step controls beside playback, using the real
emulator inputs. No separate Debug start or Continue workflow. This is Studio
host orchestration of the existing public preview/debug API, not a backend change.

Pause and Pause next are separate controls (author clarification, 29 November).
Global Pause freezes immediately for inspection, including idle State clocks.
Pause next continues actual-time playback until input or a timer produces logic,
then disarms and freezes before execution. Pause cancels an armed Pause next.
Show the playback state explicitly. Disable both step buttons without pending
work; Logic Step from stopped may start at Scene entry. Paused emulator inputs
may queue work for stepping. No idle step ticks or speculative time jumps.
RTC integration is deferred to the upcoming API bundle at the author's request.

Emulator dock cleanup (29 November): Live map belongs in Map workspace controls.
Remove the limited Active States dock dropdown. Runtime inspection belongs in
the Logic inspector's Debug view, with all machines/behaviour instances, scoped
variables and instance properties. Distinguish committed and current-step data;
read actual preview evidence without re-evaluating actions or mutating source.

Debug objects (29 November): include machine-controlled map objects such as the
player, not only behaviour instances. Display coordinates in map cells using
the actual per-axis cell dimensions, retain fractional cells, and show Facing
as named directions only for semantic Facing bindings. Raw values may remain
in tooltips. Distinguish runtime coordinates from displayed artwork positions;
never substitute authored initial properties for unreported current values.

Action-order audit (29 November): see browser/ACTION_ORDER_AUDIT.md. API159
06d9e76c preserves the tested emitted orders but rejects fixed Clear Down ->
Facing -> checked Move, and checked Move before its clear check. These remain
OS dependencies; do not reorder user actions, insert implicit checks or replace
checked moves with raw writes. The author requires checks to observe state at
their authored execution point. Studio now reports public execution issues
before audio preparation. A no-op reusable call did preserve a check in this
bundle; do not repeat the earlier blanket claim that every call invalidates it.

## Workspace return memory — 1 December 2026

Workspace navigation must not discard unapplied attack/projectile setup or artwork import configuration. The browser uses project-scoped session memory for those drafts, Assets tab/zoom/selection, Map creation and editing choices, and Scene placement view/options. Workspace tabs restore the workspace's selected item and Scene; switching no longer resets Logic/Scene tools. Pointer gestures and running previews are not retained as drafts. Memory is replaced when a different project opens. This is session retention, not autosave: Apply and explicit Save remain separate, and these uncommitted forms are not persisted through browser reload. Regression: tests/run-attack-form-ui.cjs unmounts the full inspector, returns, verifies draft/placement retention and tests project replacement clears drafts.

Movement display regression: App active Scene must come from the already projected displayDoc. Rebuilding workspaceScene without project.flowchart_definitions leaves linked captured actions unrecognized (Choose object). Actual App archive-import/canvas/inspector/instant-conversion/Undo/workspace-return regression is now in tests/browser-movement-editor.cjs.
