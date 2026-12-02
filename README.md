# Peep Studio

Peep Studio is the desktop shell for authoring PeepShow projects and exporting
`.egg` packages. The Electron application is intentionally a client of the
existing Python authoring service; it does not duplicate package validation,
preview execution, or compilation rules in TypeScript.

New agents: read [NEW_AGENT_ALIGNMENT.md](NEW_AGENT_ALIGNMENT.md) before planning
changes. It captures the agreed editor/runtime boundary and GUI design intent;
the sections below describe current implementation status.

## Current dungeon reference — API112, 2026-11-04

Use **New Project** for reconstruction: it creates an incremental project with
one empty Main Scene and its egg entry, without gameplay or automatic preview.
The Dungeon authoring progress shortcut has been removed; use Open → Project or
Reopen saved project for your own files. In Map mode, use the Map palette tool and
inspector dimensions to create an asset, then Paint tile to choose existing
Assets artwork. The top layer controls select Background/Details/Collision and
toggle visibility; collision uses 0/1 and needs no artwork. Stamp, fill, erase,
box selection/move/delete, zoom and pan reuse the normal Map canvas.
Map edits use public transactions, not source-file rewriting. Save is explicit;
**Open → Reopen saved project** discards unsaved changes after confirmation.
With API115, Map properties restores Columns/Rows through public map.update.
API116 adds asset-owned Black/White base colour at creation and in Map properties.
The canvas uses the returned colour behind empty/transparent cells. Attached views
show the effective colour and whether it is inherited or a legacy override. An
explicit Adopt shared colour choice is required before removing existing overrides;
Keep existing colours cancels without editing. Colour warnings are non-blocking.
Tile pixel dimensions remain fixed. Resize preserves cell coordinates and blocks
cropping painted cells; edits remain unsaved until Save. Shared Scene attachments
are preserved, with returned Run/export diagnostics shown in the map inspector.
Scenes initially shows Egg entry → Main. Its New scene palette tool
adds another empty V2 Scene, selects it for editing and leaves
entry selection, map attachment and gameplay untouched. It does not Save or start
preview. States, Placement, Flowcharts and Menus explain when a Scene is needed;
Assets, standalone Maps and package Variables work without one.
To attach a map, drag it from Unattached maps in the hierarchy onto Main.
Select its child reference to open the Scene's map canvas. Attachment adds only
the map reference and layer/grid settings, with empty occupancy, manual camera and
inherited base colour. No objects, States or machines are generated.
Choose Objects in the palette and click a cell to place a plain object. Select it
to name it, edit its grid column/row or choose optional sprite/animation artwork.
Select and drag moves it; Delete removes selected objects. These operations affect
only the Scene's world.entities, never the shared map. Artwork is an explicitly
bound ordinary Scene sprite. No player setup, position writer or gameplay is generated.
Undo/redo is supported and Save remains explicit. Behavior authoring comes later.
`node tests/independent-objects-backend-check.cjs` verifies this slice in a temporary project.
Full Studio restart required after backend/bridge changes. Headless checks:
`tsc -p tsconfig.test.json`, `tsc -p tsconfig.electron.json`,
`node dist-test/tests/mapAssetWorkspace.test.js`, and
`node tests/standalone-map-backend-check.cjs`.

**Open → Dungeon (working copy)** makes a fresh editable copy of the current
PeepOS `examples/authoring/dungeon.peepproj`. The persistent Studio reference at
`authoring/Dungeon authoring.peepproj` has also been replaced with that complete
source; the previous copy was backed up outside the repository. Reopen the
project to load the replacement, and restart Studio to refresh its backend.

This is the completed reference for inspection. Reconstruction uses ordinary
New Project. Existing progress folders remain accessible through Open Project.

The refreshed reference loads through public API112 with no validation or build
issues, and `project.build_package` produces its two-Scene package using
`hw6_authored_maps_v1`. Studio now uses the advertised map profile and whole-project
readiness for its Build/Export controls. The historical limitations below do not
describe API112's current capabilities.

### Graphical Menu authoring — API112, 2026-11-04

The Menus workspace opens V2 object pages on a 168 × 144 canvas. A compact page
tree describes navigation; it is not rendered menu artwork. Use the ordinary
sprite, animation, text and shape palette, then select a graphic to associate it
with a page decoration or an entry. Several objects can belong to one entry.
Entry names are editor metadata and never create visible labels. Existing list
menus remain separate and are not converted when opened or saved.

Select an entry to highlight its graphics. Select a graphic to edit its binding
and ordinary Scene-object properties. Appearance audition distinguishes Normal,
Focused, Chosen (pending) and Unavailable. Visibility, inversion and position
overrides use the discovered Menu schema. Moving a graphic never changes its
directional neighbors. During Run, **Live device** displays the backend framebuffer
and the status strip distinguishes focused entry, chosen draft and applied value.

**Menu settings** contains controls, staged-choice variables and their declared
gameplay owner. Selecting that owner declares previously unclaimed choice writes
in the same public transaction; another writer's ownership is never taken. **Opened
by** links to actual gameplay handlers. **Connect Open Menu action** chooses an
existing empty handler or explicitly creates one for the chosen machine, State
and input. An empty ordinary input response also offers Open Menu in States.
Opening is the sole root action, with no invented relay, transition or global hook.

The inspector's inventory catalog creates/edits named items, starting counts and
capacities. Entries can depend on those items; an inventory association hides the
entry at count zero, and authored conditions can further restrict availability.
A text object's quantity binding reads that item's count directly. Related pickups
show quantity and collector, can be located, and can be bound from already placed
world objects. These are predefined entries/graphics, not generated rows or a
runtime layout system.

Placement and deletion include page ownership/bindings in one undo transaction.
Unfinished pages use the existing saved Menu draft mechanism; missing references
remain inspectable and fixable, and Run reports their authored diagnostics. Public
`scene.menu.scope.set` and `scene.menu.binding.*` operations preserve source identity.
Creating a Menu makes an omitted map visibility default explicit for the pause
host; it does not add gameplay handlers. The existing input/audio consumer remains
responsible for generations, held snapshots and stop acknowledgements.

Acceptance checks: `npm run typecheck`; compile `tsconfig.test.json`, then
`node tests/run-unit-tests.cjs` and `node tests/graphical-menu-backend-check.cjs`.
The latter creates a temporary project from empty through public commands: page
decoration, Sword/Shield graphics, focus/chosen markers, animation, collected Shield
availability, Potion quantity text, explicit Playing/B opening, Caught/B restart,
Apply/Cancel, reopening, interruption, undo/redo, save/reopen and public egg export.
It separately renders all six current canonical pages/inspectors headlessly.
No completed fixture supplies the constructed exercise. Interactive visual/input
and audible acceptance remains manual; the protocol test uses a simulated audio owner.

Public gaps at page-design step 2: discovery has no operation to render an arbitrary
unconnected Menu page/appearance, so design text is an explicitly labelled
approximation; Live device is exact. Existing primitive width/height also has no
advertised public edit operation: sizes can be drawn on creation, but not resized
afterward. Neither gap is bypassed by rewriting private source or executing Menu
logic in Studio. GUI reload loads this editor; no new backend restart is required
when already running the discovered API112 service.

### Response inspection repair — 2026-11-04

States now renders the current ordinary/shared response graphs directly. Select
an event, decision or action to inspect it; **Fit response** frames the selected
response. Branch labels, action order, callable flow references and State/Scene
endings come from saved source. Event tracing uses the selected node/action and
keeps each instance's observed response separate. Rendering errors are contained
so the workspace can recover instead of leaving a blank application.

This is inspection support. General response-graph editing, actor-output response
tools, templates and map base colour remain separate work. Menu V2 and inventory
integration is described above; Open Menu can be added to an eligible empty input
response. Legacy route forms cannot rewrite other response handlers.

Checks: `npm run typecheck`, the TypeScript unit suite, and
`node tests/response-rendering-backend-check.cjs` after compiling
`tsconfig.test.json`. The latter loads a temporary copy of the current canonical
dungeon, renders both rooms and their shared behaviors, then checks public
response edit/undo/redo/save/reopen. Interactive layout acceptance is manual.

## Direct event authoring (API93 discovery)

### Menu workspace and explicit opening — API94, 2026-10-30

Restart Studio and use **Open canonical dungeon** again to load the updated room
sources. Previously opened/edited copies are preserved; backend restart does not
replace their source. See the API112 reference instructions above for the current
prepared working copy.

The **Menus** header workspace shows pages and ordered entries together. Select
a page or entry to edit its properties in the inspector; choose **Menu settings**
for shared controls, choice bindings, list presentation and navigation sound.
Reach the same workspace from the Scene hierarchy, the Scene/Map component card,
or **Edit Menu pages** on an Open Menu action. Submenu links jump to their actual
page; root/parent relationships and unfinished pages remain visible. Identity and
input IDs are available in a collapsed detail section. The variable owner is an
ownership binding, never a delivery address or an Apply handler.

The current canonical Player has Playing/Caught States. Playing/B explicitly
runs `menu.open(menu_ref="equipment")`. The component has no hidden opening-input
interception. New components start without it; older saved `open` bindings remain
editable and are not migrated. Fresh discovery gates Open Menu to an ordinary
root input response with no other action or State/Scene change. Flowchart and
queued-event opening are not offered. In the Menu workspace, **Opened by** links
back to the actual input response. The component uses Pause → Equipment, where A
stages Sword/Shield. B returns to Pause; Apply and resume confirms, Cancel and
resume or root B cancels. Player owns equipment writes.

The Scene's States inspector also exposes **Add Restart Scene destination** via
`scene.restart.add`. Creation leaves it unwired. Choose that destination explicitly
on an ordinary response; no restart handler is generated.

Editing uses discovered public `scene.menu.*` commands. Label edits and reordering
use entry operations; related page/entry changes validate together. Unconnected
pages and incomplete bindings are saved as Studio drafts and participate in
history. Completing the configuration applies it automatically; Run reports
remaining problems. No navigation States, routes or forwarding events are generated.
Existing State-authored scoped menus remain editable without silent conversion.

Preview negotiates the Menu component's adapter v1, independently of its legacy
`host_preview: false` flag. The existing input generation, held-input snapshot
and audio stop-receipt consumer remains authoritative. The inspector reads live
page, stack, rows, scroll and drafts from `menu_component` in the workspace; none is written into
the authored menu. Supported presentation is the bounded system-font list, with
optional navigation sound. Custom rendering, arbitrary item actions, timers,
Live Overlay and general device export remain unavailable.

After `npm test`, `node tests/menu-component-backend-check.cjs` exercises the
same editor command/draft path against disposable copies: page/choice creation,
label/order/binding edits, incomplete save/reopen, undo/redo, hierarchy, Confirm/
Cancel, parent restoration, shell resume, silent clamping and a new non-map menu
with eight scrolling choices, an explicit opening route and an unwired restart
destination subsequently connected by an explicit edit. `node tests/scope-preview-backend-check.cjs` runs
the complete migrated dungeon. Audio receipts are simulated; these tests do not
establish interactive desktop usability or audible playback.

The construction-order audit is in [DUNGEON_AUTHORING_GUIDE.md](DUNGEON_AUTHORING_GUIDE.md).
Use **Open canonical dungeon** for the current source. The guide lists remaining
from-blank construction gaps; this is not a claim of full authoring parity.

Send-event actions in States and Flowcharts offer explicit Machine and Instance
recipients. Selecting an instance lists its declared inputs (or its legacy local
events excluding bound outputs). Changing recipient clears the old event choice.
The stored `instance_ref`/`machine_ref` and `event_ref` remain visible. No bridge,
handler or broadcast is generated. Existing bridge-based projects are preserved.

The shared-definition inspector exposes an explicit **Declare inputs / outputs**
operation and a role selector for each named event. Output actions use
`emit_output`; converting a legacy self-send requires an explicit author choice.
Each instance has its own editable output connections, including unconnected
outputs. An unconnected output has no receiver. Intermediate interface/action/
connection edits persist in the Studio sidecar, participate in undo/redo and
Save/reopen, and block Run until public backend validation accepts them.

Selecting a direct send reveals the receiving instance's machine once, with its
matching handlers shown as alternatives. Selecting an output follows that
instance's explicit outgoing binding. Teal delivery overlays remain separate from
local State transitions. PeepOS has now migrated the canonical dungeon itself:
direct instance sends, named facing, checked movement, Camera follow and interaction
targets replace its earlier bridge/camera-arithmetic example. Existing user
projects are preserved; opening the new working copy is explicit.

`npm test` covers direct routing and legacy preservation. After compilation,
`node tests/event-authoring-backend-check.cjs` exercises interface drafts,
save/reopen, undo/redo, direct Patrol B delivery and public preview on a disposable
dungeon copy. This is headless/protocol coverage, not visual or audible acceptance.
Restart Studio after updating: Electron's persisted draft format has changed.
Device export availability continues to come from backend discovery.

## Scoped menu preview (API93, adapter v1)

The complete canonical dungeon uses the ordinary States workspace. The machine
inspector exposes gameplay/menu membership, menu input mappings, opening and
Confirm receivers. Select an Open-menu or Confirm action to trace its declared
receiver; Cancel does not invent a gameplay delivery. Menu lifecycle actions
belong alone on a deterministic ordinary-machine transition.

Select a Scene or machine in States to create a gameplay/menu grouping. Setup is
saved automatically as a Studio draft until the backend accepts its membership
and connections; unfinished setup survives Save/reopen and Undo/Redo and appears
in Run/build diagnostics. No members or receivers are chosen automatically.
"Assign remaining members to gameplay" is an explicit bulk assignment. Existing
machines and objects are assigned in the inspector; adding another machine to a
grouped Scene asks which group owns it.

Place an ordinary Action diamond on a State transition, then choose Open menu or
Close menu in its type selector. Close requires an explicit Confirm/Cancel choice.
These types are not offered in flowcharts, shared definitions or weighted routes.
Invalid combinations remain drafts: the backend requires the lifecycle action to
stand alone, with no explicit State/Scene change (including State re-entry).
`node tests/menu-authoring-backend-check.cjs` exercises construction from a blank
project, draft storage, history and public Open/Cancel preview.

Run negotiates the discovered public scope adapter. The serialized consumer
retains input generations, tracks held controls, takes audio commands once and
stops browser voices before acknowledging the backend's stop token. Docked and
popout controls send press/release; SHELL / RESUME GAME exercises interruption.
Edits, undo/redo, project replacement and normal window close settle preview audio.
Committed frames publish before audio preparation. Decoded cue data is cached
within a project revision and invalidated on edits or project replacement;
playback commands are still consumed once. A first uncached cue can hold the
serialized request queue while it is prepared, but does not delay publication
of the committed selection. Menu handoffs publish only after required stop
acknowledgements and the backend's finish operation.
Device export remains independently gated; hardware qualification is not Export.

`node tests/scope-preview-backend-check.cjs` (after `npm test`) exercises a temporary
copy through the same consumer, with simulated audio receipts. It covers menu,
equipment, chest/room transitions, restart, shell interruption and source history.
This is not a substitute for the user's interactive GUI and audible-output check.
Restart Studio after updating to refresh discovery and load the consumer together.

## Ordinary States integration (API92)

Flowcharts now show ordered yellow checks inside rounded decision cards, green
match arrows to right-hand exits and red failure arrows down to the next check
or bottom Otherwise exit. Select a chart and use **Arrange selected flowchart**
to switch an existing layout to left-to-right; this writes only Studio layout
metadata and participates in layout undo/save. It does not change execution order
or destinations. Inspector Connections are collapsed and selection-filtered.

Flowchart frames now share the machine-map styling and support edge/corner
resizing. Resizing preserves the contents' world positions; dimensions and content
offsets use Studio layout storage with save/reopen and undo. Return movement is
independent of Entry and its action chain. Arrange reserves the complete action
chain before its destination and refits the selected frame. This layout-storage
update requires a full Studio restart, not just a renderer refresh.

Event routing is now selection-inspectable: send captions resolve Scene bridges
to instances/events; a temporary teal trace overlay and inspector show relevant
senders/receivers, navigation, raw routing identity and existing binding fields.
Incoming flowchart branch checks are shown as authored requirements, not runtime
results. Blank-canvas selection clears the overlay. Bridge query details remain
inspectable; this increment does not add a query-construction editor. Shared
flowchart navigation is read-only in this increment. No permanent cross-machine
web or runtime transitions are added. These event-tracing changes are renderer-only.

The selection reveal now displays the actual receiving handler's State diagram
alongside the main canvas, or the sender's flowchart when a received trigger is
selected. Temporary teal connectors anchor to the send diamond and receiving
trigger, with the revealed card as a mounting/offscreen fallback. Local blue
State responses remain separate. Only incoming deliveries are shown for trigger
selection; selecting one send shows only that action's receivers. Reveals are
read-only source projections and do not persist extra handlers or modify bindings.
Resolved handlers are grouped into one delivery card/connector per receiving
instance and event. The card renders the complete receiving machine once and labels
its matching handlers as conditional alternatives. Authoring selects no response
by default. Live preview supplies the actual instance State; instance dispatch
currently omits the chosen route ID, so the UI reports that limitation instead of
guessing a response. An explicitly reported applied route can be highlighted.
Trace machine previews omit the authoring palette. The floating reveal sizes
itself from machine bounds instead of reserving a full-height column; its canvas
fits the complete machine after measurement and on panel resize, without saving
positions or changing the main workspace viewport.

API93 shared-source v3 increment: States now shows Self/Target entity bindings
and existing outgoing event destinations per instance. Existing bindings can be
reassigned within the same map; Target remains read-only to the behavior. Selecting
an adjacency-bearing route exposes its query and required result. These edits use
advertised v3 capabilities and complete `scene.machines.set` transactions, retaining
other definitions, instances and event order. Connection navigation follows explicit
outgoing bindings back to Scene routes and retains instance identity in both directions.
Creation of new adjacency query declarations/outgoing bindings is not yet exposed.
`node tests/shared-v3-backend-check.cjs` verifies public persistence on a disposable
canonical copy after test compilation. General device export remains gated.

The top-level Map workspace uses `assets/maps.png` and displays the selected
Scene's bound map snapshot. Each layer has an independent view-only visibility
toggle in the existing inspector. Mouse wheel zoom is pointer-anchored;
middle-button dragging pans freely. Zoom is bounded to 12.5–800%, with Reset view
available in the toolbar. Viewports are remembered per project/map while switching
workspaces during the current Studio session; they are not yet saved across app
restarts. First view centres and fits the map with a 24-pixel margin; Reset view
uses that same fit. Remembered views are not automatically refitted on return or
resize. These gestures change no authored coordinates.
Tile artwork, labelled authored actor positions, collision overlay,
and an inspector toggle for referenced actor artwork are available. Actor artwork
uses explicit world-position bindings and authored object dimensions, without the
asset-thumbnail size cap. Referenced animations loop as artwork auditions using
their authored frame durations; positions stay fixed. Static objects retain their
default frame. Transparency and binding offsets are preserved; missing or invalid
animation data falls back to the default artwork. Timers stop on unmount and pause
when the document is hidden. No presentation selectors or gameplay are evaluated.
Grid and zoom are supported. Native creation and painting are described below;
this overview does not run gameplay. PNG tileset images are read through a project-confined
desktop bridge; missing images are reported rather than silently omitted.
Restart Studio after this main/preload update. `node tests/map-image-check.cjs`
checks canonical image loading and path confinement after test compilation.

API93 collision increment: flowchart branch collision checks select an existing
Scene query (actor, direction, include-actors) and require blocked or clear.
Checks can be added unconfigured or removed without rewiring the branch. Editing
uses live discovery and normal automatic draft persistence. Query declaration
creation/editing and other world comparisons remain future editor work.
Selecting a shared instance in the hierarchy now highlights its backend-reported
State; selecting the definition alone deliberately has no aggregate highlight.
`node tests/collision-backend-check.cjs` (after test compilation) checks collision
edit/undo/redo/save/reload and both patrol preview projections on a disposable copy.

Unnecessary "Continue" path labels are removed; weighted outcome labels remain.
Scene destination markers use the established Go to Scene icon/name and their
body can be dragged, not just the grip. Movement remains editor layout only.

Flowchart actions now have always-visible descriptions beside their diamonds.
Existing source action groups have readable ID headings and extra separation;
no new execution groups are created. Return endpoints are compact and the repeated
chart title is replaced by a Chart properties control. Saved node positions and
authored ordering are preserved; insertion uses the displayed diamond positions.

State responses now live inside every State listed by their authored scope,
including named events and calendar/timer responses. Their action paths lead to
the authored destination or loop back with "Continue" when the State is unchanged.
That visual continuation does not create a runtime self-transition or re-entry.
Existing positions are retained; Arrange remains an explicit user action. This
supersedes the older floating shared-response and action-tail presentation notes.

World copy/set/add/subtract/min/max and local property actions now have readable
descriptions shared by States and Flowcharts. Flowchart diamonds expose them on
hover/focus; preserved read-only inspector actions show the operation plus exact
authored fields. World and collision checks are described without evaluating them.
This does not enable previously unavailable editors or change authored behavior.

The stacked dungeon explorer is no longer mounted. In the normal hierarchy,
choose a Scene machine or a **Shared definitions** entry; either uses the full
States canvas with the established cards/connections. Instance entries select the
same reusable definition and filter its binding details rather than flattening it
into a copy. Shared definitions currently have no aggregate live-State highlight.

The inspector's **Event and flow connections** follows authored event sends,
flowchart calls and Scene-to-instance bridges. Select a route or machine to narrow
the list; use its source/destination buttons to navigate. Facing-query recipients
are labelled candidates, not broadcasts. These links are source references, not
an execution simulation. Route/action order and original fields are preserved.

Shared definitions support adding States, declaring/renaming events and adding
empty transitions without invented actions or self-destinations. These use public
complete-graph transactions and preserve other definitions, bindings, map fields
and Scene logic. Advanced local checks/actions and instance bindings are inspectable
but still await dedicated editing controls; this is not complete prefab authoring.
Shared-map layout editing is also still pending. Scene tools remain unchanged.

Use a fresh Dungeon working copy to inspect the restructured source. Existing
working copies are not overwritten when PeepOS updates its reference. Renderer
changes hot-reload; restart/reconnect the backend to discover API92.

## Dungeon preview (API90)

Automatic playback schedules the next frame using backend effect/clip `next_ms`
and object animation `remaining_ms`, with a 250 ms maximum step. It does not
interpret invert/shake phases in the GUI. Completed/paused effects no longer
request faster frames. Requests are serialized; slow backend responses can slow
host playback rather than skipping the requested animation boundary. Manual
250 ms stepping is unchanged. This renderer-only change needs no backend restart.

Restart the backend (or fully restart Studio) to rediscover API90 capabilities.
The dungeon working copy now runs through the ordinary public preview operations;
Studio adds no game engine. Map preview requires every Scene to have explicit map
bindings, as advertised by discovery. Unbound or mixed projects remain refused.
Device export is still blocked independently; build issues do not disable supported
host preview. Camera and instance snapshots are retained as backend observations.

`npm run test:dungeon` now checks a public input-only playthrough through chest
interaction, room transition and restart after edit/save/reload, plus export
refusal and unchanged canonical hashes. The user still verifies GUI input,
framebuffer presentation and audible cues; headless tests are not hardware proof.

The API88/89 descriptions below record the earlier authoring increments; API90
supersedes their preview-unavailable statements, not their device-export limits.

## Dungeon exploration (API89)

Restart Studio, then use **Open → Dungeon (working copy)**. This copies the
PeepOS-owned reference to a temporary directory; Save As keeps your own copy.
Select either room and open **States → Explore world and shared behavior logic**.
Choose a shared behavior to see its State cards and connections using the existing
map renderer. Select an ordered event route to inspect all checks, actions and
destinations. Expand its instances/incoming Scene events, local properties and
collision queries to trace the bindings. Map occupancy, world references,
presentation bindings and complete Scene logic are also inspectable.

This is a read-only exploration increment, not complete shared-behavior editing.
The structured details retain exact source fields rather than inventing new visual
semantics. The ordinary Scene editors remain below; the exploration projection is
never submitted as a Scene. Shared-behavior graph editing and dedicated collision
painting remain future work. Public dungeon preview/export are still unavailable.

`npm run test:dungeon` verifies the canonical graph projections, a complete-graph
edit, undo/redo, save/reload, execution refusal and unchanged source-file hashes
using a disposable copy. These checks are not GUI or hardware acceptance.

## Dungeon authoring integration (API88)

Assets now includes **Maps**: import a finite orthogonal Tiled JSON map, inspect
map/layer/entity identities and typed properties, edit or reset property overrides,
and explicitly reimport the source. The JSON and its image dependencies must
already be inside the project folder; the picker does not copy or rewrite them.
Import creates no actors, routes, collision roles or behavior connections.

A sprite's existing object inspector offers **world positioning** against an
imported entity, with signed offsets. The backend owns validation of competing
position writers and State overrides; Studio does not remove them automatically.
Unknown world references, shared behaviors and world guards are preserved.
Shared-behavior and world-condition authoring are not implemented in this pass.

These are public **authoring-only** capabilities, not a playable dungeon export.
Imported maps currently block public preview/export. Validation shows the backend
world-authoring report; resource analysis is not inferred from map dimensions.
No private dungeon fixture assembly is used. Availability follows discovery,
not API numbers, and device export retains the machine-profile checks.

**Restart the full Studio app** for the new map-file picker. Verify with
`npm run typecheck`, `npm test` and `npm run test:world`. The latter uses disposable
canonical copies to test import, typed edits, conflict rollback, reimport,
position binding, undo/redo, save/reopen and preview/export refusal. These are
headless checks, not GUI or hardware evidence.

## States and Flowcharts workspace increment

The States palette includes Event, Scene timer, State-entry timer and Calendar
tools (timer availability follows discovered host capabilities). Click to place,
or drag onto the canvas. Select the object to configure it in the inspector.
Name, receiving machine and timing start unset; no routes or destinations are
created. Incomplete objects persist through Save/reopen and Undo/Redo and appear
in Run/build diagnostics. Completed definitions become available in the existing
trigger/action selectors. Direct graphical event connections are not part of
this increment. Legacy definition fields remain available for existing projects;
their creation buttons have moved to the palette.

Destination-less State triggers no longer draw synthetic loopbacks. Explicit
self-transitions still do; action-only paths retain their ordered diamonds
without a State-entry arrow. This increment changes Electron layout storage:
restart the full Studio app before testing it.

The Logic tab is now **States**. Single-click a check to select it; drag its body
to move it; double-click (or Enter) to open and focus its definition in the new
**Flowcharts** tab. Selecting a check no longer replaces the States map.

Flowcharts shows all definitions in the selected Scene together. Drag a chart's
header to arrange it, or drag its internal nodes; middle-drag pans and Fit all
frames the workspace. Positions use Studio layout storage with undo/redo and
save/reopen, without changing runtime logic or resetting preview.

Checks can now be dropped onto empty States canvas without a setup dialog.
They begin as Studio-only drafts with one input and one output. Connect a State's
physical input socket to the draft and its output to a State entry, in either
order. Double-click opens the draft in Flowcharts. Select Condition or Actions
from the palette: Conditions go on the canvas; Actions go on a transition line.
Dragging the tool onto the corresponding target also
works. Clicking outside the box extends the selected chart. New nodes are
unconnected: Entry and all existing connections remain untouched. Configure the
node and its branches in the inspector; edits are stored automatically. Decisions have
green input and red output sockets; actions have no sockets. Drag output to input with a live wire, or click output
then input. The Entry connector can be wired the same way. Escape cancels wiring
or placement; dropping a wire on empty space makes no edit. Node-body dragging
only moves the node. The inspector retains exact branch/next-node choices.

Creation tools now occupy the top-left canvas palette. A new decision includes
one blank variable condition and unconnected True/False sockets. Its inspector
opens directly on the condition; chart-level settings are under Chart properties.
Variable comparisons appear on the node (for example `level = 2`). Extra branches
remain available. Action sequences use the State transition diamonds, icons and
number badges along their connection, with no full action-card background.
Action order and existing graph connections are unchanged by this presentation.
In both States and Flowcharts, the Action tool inserts a generic `?` diamond on
the chosen line. Configure it in the inspector; valid edits synchronize with the
backend automatically. Unconfigured actions persist as Studio-only drafts
and block build/export. Selection and movement need no Move tool.
Backend redraw requests stay hidden and are preserved unchanged. Disabled action
choices distinguish unavailable editing support from missing content. In State
transition drafts and Flowcharts, supported actions can be selected before any
targets exist. Target fields start blank and show what to choose; create targets
with the existing authoring tools and select them afterward. Save preserves the
incomplete draft; inline/status messages report missing choices and backend errors.
Other semantic checks, including write ownership, remain backend-owned.
Completing a wired check assigns an unclaimed physical input to its source
machine automatically; an existing assignment to another machine remains a conflict.

Drafts have Pass and Reject leaves. Pass follows the State connection; Reject
does not leave or re-enter the State. Configuration/wiring automatically submits
the composed input route, chart and destination through the service. Add trigger
and input wiring also assign unclaimed inputs without a second checkbox. A
connection with multiple possible input event kinds still asks which event to use.
Conflicting owners are never silently replaced.

An edit either updates backend logic and Studio metadata together, or retains
the incomplete/invalid draft with diagnostics. Both paths are undoable. Normal
project Save and Save As preserve drafts, including disconnected nodes and
unconnected Entry. There are no separate Save edits / Apply / Discard controls
for flowcharts or transition-action diamonds. Rapid field edits are serialized:
the next queued edit waits for the saved project/layout revision to reach the
editor, not a timer delay. Older responses cannot replace newer local fields.
Storage failures show the actual error and retain the current fields for Retry;
they are not treated as connection failures or retried in the background.
Preview is stopped for semantic edits and blocked while drafts remain; it never
silently runs the previous executable version. Build/export also blocks unfinished
work. Layout-only changes without logic edits leave preview alone. No PeepOS
source changes.

This automatic-edit increment covers flowcharts, transition-action diamonds and
input assignment. The older machine-properties, text, appearance-selector and
schedule inspectors still have their own Apply controls; simplifying those is
the next pass, not implemented here. Ownership-conflict and shared-destination
warnings remain deliberate.
Synchronization makes one bounded pass per authoring edit or normal Save. Each
draft gets its own backend validation attempt; an unrelated rejection does not
hold a valid edit in Draft. Variable actions automatically declare an unclaimed
machine/flowchart writer; existing owners are never reassigned. Saved draft
diagnostics identify remaining blockers in the map, project validation and beside
the docked emulator. Preview/build remain blocked until all drafts are resolved.
No background retry loop is installed. Normal Save rechecks retained drafts after
prerequisites are edited elsewhere. This metadata change requires a full GUI restart.

Current executable slice: physical-input press, one source and one Pass destination
within the same machine. Activation converts this draft to ordinary backend-owned
records. Shared reusable definitions with independent per-reference destinations,
additional State outcomes and timer-source wiring are not implemented yet.
Complex activated graphs retain the existing conservative map presentation.

Manual verification: select/drag/double-click a check, return to States, arrange
two flowcharts and their nodes at different zoom levels, then undo/redo and
save/reopen. Check that preview continues during layout-only changes. Automated
tests are headless; these interactions require user verification.

## Current shell

- creates a valid writable `.peepproj` with one starter STATE scene, or opens a
  `.peepproj` directory or a writable temporary copy of the checked-in
  STATE example;
- adds blank STATE scenes from the Scene hierarchy, with Python-owned IDs and
  relative source files created on Save;
- lists authored scenes and starts a selected-scene preview directly;
- renders the exact 168x144 1bpp framebuffer returned by Python;
- injects logical A/B/L/R and joystick-cardinal input and advances deterministic preview time;
- shows a package scene-flow graph with Python-rendered scene thumbnails separately from each scene's local logic graph;
- provides placement editing with a fixed project-panel preview, object hierarchy, large editable-area preview, selectable overlays, selected-object inspector, exact X/Y fields, arrow-key nudging, and Python-backed pixel-snapped element movement;
- saves editor-only scene-flow node positions without changing package behavior;
- shows runtime state, variables, validation issues, and package facts;
- saves opened projects in place or copies them with Save As;
- supports bounded undo/redo for service-owned edit commands;
- edits STATE display names, transition targets, existing conditions, and
  existing ordered effects through Python service commands;
- adds actionless scene-flow exits by dragging an empty output slot, retargets existing exits by drag, and deletes selected exits from the keyboard;
- builds and exports the authoritative `.egg` bytes produced by Python.

Device installation, SEQUENCE, and PROGRAM authoring remain outside the current
shell.

## Current backend integration

### Historical dungeon construction (API110)

The managed progress shortcut used by this older workflow has been removed.
Use ordinary New Project for current construction; existing files can be opened
through Open Project. The following describes the older API110 tools.

In Map, the palette's **New map** creates a blank layered grid. Paint/Erase edit
the chosen background or collision layer; select the map for size/layer settings.
Drag Player onto a cell, then select artwork in its inspector. Save retains
unfinished setup too. No movement handlers are generated. See
[the construction guide](DUNGEON_AUTHORING_GUIDE.md) for the current scope.
`npm run test:native-maps` exercises the public backend from empty through
map editing, Player placement, undo/redo, save/reopen and preview.

### From-scratch authoring: first slice

New projects still use the backend's native blank Scene creation. Open its Logic
view and choose **New machine** in the creation palette. The untouched starter
State becomes that machine's Start State; scoped variables and machine ownership
are enabled in one validated, undoable batch. Existing authored V2 logic is not
automatically converted. New machines in an existing machine Scene receive their
own initial State. Use **Add State** to choose the owning machine and name.

State inspectors expose Rename State and the existing Inputs presentation switch.
Enable Inputs, then drag an unused physical-input socket to a green entry corner
of another State in the same machine. Choose press/release/hold/repeat from the
backend-advertised options and explicitly confirm ownership for a newly created
input. **Create transition** adds the input, receiver and destination together.
The chosen green corner is saved in Studio layout and undoes with that connection.
An input owned by another machine is not reassigned. Existing transitions are
still edited in the inspector; arrow dragging remains same-State corner placement,
not semantic retargeting. Check-outcome wiring is described below; cross-machine
wiring remains a later slice.

Manual first-slice check (user runs the app):

1. New project → open Main's Logic view → New machine → enter a name.
2. Add State → choose that machine → name the second State.
3. Select Start and enable Inputs. Drag A's socket to the second State's green
   corner, choose press and confirm its input assignment. Create transition.
4. Enable Inputs on the second State; wire B back to Start in the same way.
5. Start/reset the emulator; use A/B and watch the active-State highlights.
   The framebuffer is blank until visual objects are authored. The backend blocks
   device export of the empty object table; host preview is not export readiness.
6. Undo/redo a creation or connection, save/reopen, and verify names, ownership,
   States and transitions. Semantic edits stop playback; restart explicitly.

`npm run test:authoring` creates a new temporary project through the backend,
uses the same command helpers as the GUI, tests both input transitions and a
second machine, atomic undo/redo, rejected-edit rollback, save/reopen and the
empty-object export rejection. It does not copy the canonical project, operate
the desktop app or provide hardware evidence.

### From-scratch authoring: variable actions

Drag the palette's **Variable action** diamond onto a transition line. The drop
position determines its order among the numbered action diamonds; confirm or
change that position in the form. Choose a Scene/project variable, **Set** or
**Add**, and its value. Boolean variables support Set only. The backend owns
range/clamping behavior and validates the complete edit.

If the variable has no writer, explicitly confirm allowing this machine to write
it. Creation and ownership assignment are one undoable command batch. Variables
owned by another machine or flowchart cannot be taken over through this tool.
Create variables in the existing Variables workspace first.

Drops work on ordinary machine transition paths, the incoming path before a
recognized check, and its outgoing outcome paths. On the incoming path, the new
action runs before the check, even if it rejects. On an outcome path, it runs only
when that outcome is selected. Shared paths affect every caller. Weighted routes,
Scene exits and complex action sequences are not rewritten by this first tool.
Existing inspectors still edit the resulting actions. Matching saved bends,
destination corners and existing diamond order are preserved. Semantic edits stop
preview; restart explicitly. Layout/history and save/reopen use the normal project
workflow. The diamond artwork remains a placeholder.

Manual exercise: create Scene number `count` with initial 0 and range 0–100.
On an A transition, create a check `count` At least 2 with Otherwise = No transition.
Drop a variable action on the incoming line before the check, choose Add 1, and
confirm the machine's write ownership. Restart the emulator: the first A leaves
the State active with count 1; the second reaches count 2 and takes the accepted
path. Add an action on that outgoing path to verify it only runs on acceptance.
Check cancellation, undo/redo, and save/reopen manually as well.

Headless authoring tests use these same action helpers, rather than hand-writing
the actions/ownership. They verify prefix and outcome execution, rejection without
re-entry, atomic action/ownership undo, and persistence. Unit tests cover type,
scope and conflicting-writer rejection, capability discovery, form callbacks and
layout preservation. GUI drag interaction remains user verification.

### From-scratch authoring: conditional checks

Create a variable in the existing **Variables** workspace, then return to Logic
and drag the palette's **Conditional check** hexagon onto a physical-input
transition line. Its position relative to existing action diamonds determines
the insertion order; the form lets you confirm/change that order before creation.
Name the check, choose its condition and When true destination. Otherwise defaults
to **No transition (rejected)**, not the source State. Creation and the dropped
diagram position form one undoable edit. No variable writer is assigned.

The map displays a compact SVG-outlined hexagon with labelled outcomes. Hexagons
and numbered diamonds are temporary artwork awaiting the user's custom designs.
Rejected outcomes have no outgoing connection; explicit destinations do.
Click the check to edit its original flowchart. Drag an outcome's red socket
to a green corner of a State in the same machine and confirm **Connect outcome**
to change its destination. The new destination and corner undo together and save
with the project. The confirmation warns that a shared flowchart's other calls
use the same outcome destination. This does not enable arbitrary transition-arrow
retargeting or cross-machine State jumps.
Adding another State keeps these private, whole-machine outcome connections
available without broadening unrelated input or explicitly restricted routes.

Insertion currently accepts a single-State physical-input route with a direct
State destination and either no actions or only variable/render actions, without
weighted outcomes. Actions before the dropped check execute first; rejection
skips later actions and leaves State activation unchanged. Accepted paths retain
the remaining actions in their original order. Existing guards
and unknown surrounding fields are preserved. More elaborate routes retain their
existing editors. Choosing the source State explicitly is still a real
transition, distinct from rejection. Existing authored self-transitions are not
automatically converted; to change an older check to rejection, open its flowchart
and point its default branch to the existing Return node, then Apply flowcharts.
The helper composes ordinary flowchart calls and queued addressed outcomes. The
backend evaluates conditions and processes the event chain; Studio does not
execute the flowchart or add package fields. Export admission is unchanged.

Manual check using the scratch project:

1. In Variables, add a Scene number `level`, range 0–2, initially 0.
2. Drag the palette hexagon onto the A transition from Start to your second State:
   `level` **At least** 1; When true → second State; Otherwise → No transition.
3. Start/reset the emulator and press A: Start remains highlighted. Set the
   variable's initial value to 1 in Variables, save that edit, and restart the
   emulator; A should now select the second State. This edits the initial value,
   not the running emulator's variable.
4. Return to the map; drag the True outcome socket to Start and confirm. Restart
   and press A: Start remains selected. Undo/redo, save/reopen, and check both
   the connection and its chosen corner. Cancel a proposed connection and verify
   that its destination does not change.
5. Click the check, edit its condition through the existing flowchart inspector,
   Apply flowcharts, and return to the map. The branch label should reflect it.

`npm run test:authoring` now also tests both conditional outcomes in backend
preview, capability denials, atomic creation and outcome-rewiring undo/redo, and
save/reopen execution. These are headless tests; GUI interaction remains user
verification. No canonical records are copied or edited.
The ordered-path fixture additionally proves rejection retains the source
activation, executes prefix actions, skips suffix actions, and runs suffix actions
only on acceptance. Unit tests check that rejection creates no return wire.

### Machine-map first pass

The Logic workspace shows every machine as a group of State cards. Single-click
selects a State; double-click has no emulator action. Select a machine through
the hierarchy to focus it; **Return to map** restores the previous camera.
Pan/zoom are user-controlled, with **Fit visible** available explicitly. Zooming
out progressively fades controls and action details, retaining titles, transition
lines and backend-reported active State highlights. Cards keep their full-size
layout and sockets at every zoom; there is no compact-card switch. Fully faded
controls are not clickable or keyboard-focusable. Selection and runtime activity
have separate outlines. Zoom updates paint properties without rebuilding map
data or remeasuring sockets. Connection geometry is shared and cached, with
invalidation when positions or sockets change through editing.

**Arrange map** gives the current Scene a spatial starting layout: State
destinations determine left-to-right layers from each machine's entry State,
branches sit alongside one another, and machine groups are packed into a wider
map. Timer/schedule/event cards and their action chains are placed on the left,
with States on the right, matching their right-facing outputs. Cycles terminate,
disconnected States stay visible, and long chains wrap.
This is a layout heuristic, not a prescribed execution order or a change to logic.
Opening a fresh canonical working copy initializes and saves this Studio layout
inside that copy. Normal Open retains existing saved positions; use Arrange map
explicitly to update an older working copy. Fresh maps with no saved machine/State
positions also start with this spatial layout.

Arrangement replaces the current Scene's manual positions and connection bends
with the starting layout; one Undo restores them. Save persists it. Return from
machine focus before arranging. The camera stays put; use **Fit visible** afterwards.
Arrangement does not change authored logic or stop the emulator. It is a Studio
presentation operation, independent of hardware capabilities.

Machine cards reuse the original `StateCardNode` renderer and its existing CSS,
controller glyphs, corner entries and measured physical-socket anchors. Basic
cards omit the input sections of that same component; there is no separate
machine-card controller layout to align or maintain.

States with existing physical-input handlers default to input cards; other States
start basic. Explicit presentation choices take precedence, so disabling **Inputs**
keeps the trigger-row alternative. Select any State and enable **Inputs** to expose
physical controls, including unused ones. Click a control or **Add trigger** to
author a handler; click an existing trigger or its blue transition to edit checks,
actions and destinations in the existing route inspector. New input ownership
requires explicit confirmation, and inputs owned by another machine are not
silently reassigned. Named events and addressed timers can also be added to a
State. This is generic authoring, not a canonical-pet-specific interface.

Elapsed timers now appear as blue timer exit references on their applicable
State cards, including configured duration/range and recurrence. These reference
one existing timer definition; they do not create per-State timers or restart it.
The State inspector separates Timer / schedule, Existing event and Physical input
sources. Timer configuration remains in the Scene inspector.
Other shared responses appear once beside their owning machine's States.
Calendar schedules retain the original calendar card, and received named
events use compact receive markers. Each card labels its exact State scope.
Physical inputs remain on State cards, as do responses restricted to one State in a
multi-State machine. Single-State machines also use the shared area for other events.
Click a card to edit its original checks, actions and destination in the existing
inspector. State inspectors retain links to all applicable responses.

State, timer and event paths reuse the original **StateTransitionEdge** renderer:
dashed blue connections, condition diamonds, ordered transition-action diamonds
and endpoint arrows. Map action diamonds retain their action-specific symbols
and add order numbers matching the selected transition's action list. Hover for
descriptions; click to select the original route. Calls, event sends and timer
start/restart/cancel operations are actions on these paths, not extra States.
Weighted outcomes keep separate branches, weights and ordered actions.

Conditional checks with explicit State outcomes have a separate blue hexagonal
decision point, labelled branches in authored order and an Otherwise exit.
Double-click the check to open the original flowchart; click an outcome
connection to edit its destination route. Prefix actions stay before the check.
Decision positions, branch bends and destination corners use Studio layout storage.
The canonical Hunger/Happiness classification checks use this presentation, replacing
their separate Classify receiver cards. This is generic structure recognition,
not a pet-specific rule or a prediction of the active State.

This first pass recognizes a final flowchart call whose root decision's leaves
each send one event to an unconditional, actionless State-destination route covering
the whole machine. Additional senders/callers, extra effects, nested decisions and
other shapes retain the original editable presentation. In particular, the canonical
Need Check rate-selection chain is not yet folded into the classification check.
Queued event dispatch remains queued; Studio does not execute predicates or flatten
arbitrary event chains. The route inspector links to its original flowcharts.

A State-local path with no direct destination shows its actions and returns to
its source State. Shared machine logic instead keeps its checks and numbered
action diamonds connected to its card by a blue dashed action chain, with no
implied State-return lines or junction. Connections follow the measured output
socket and diamond positions, including calendar and countdown card geometries.
Click a diamond to select the existing inspector; these local diamonds move with
the card. The machine group conveys scope; restricted subsets retain their exact
scope labels. Explicit State and Scene destinations still draw connections.
Actions can cause indirect changes through flowcharts or events; this presentation
does not invent destinations, State re-entry or timer restarts. Existing saved
positions are retained; obsolete return-node/bend metadata is ignored, not erased.

Timer exits display the **configured duration** (or random delay range) and
recurrence; hover for the start policy. They are not live remaining-time readouts.
This pass does not add timer-entry wiring or timer-start simulation. Start,
restart and cancel operations remain explicit authored actions. Zooming out
fades action diamonds and card details without modifying the underlying paths.
Shared cards initially appear beside the States in a derived lane. Drag their
left-hand grips to reposition them individually. They also move with their machine.
Existing positions are retained on opening; moving one card does not rearrange
its neighbours. Arrange map is optional, not required to enable movement.

Green corner sockets mark entries; red sockets mark configured triggers. Blue
paths show checks and transition actions leading to a State, continuation return
or authored Scene exit.
Selection uses the existing inspector, with no duplicate selection/action panel
below the map. Flowcharts open individually;
Scene schedules and presentation selectors remain available below the map.
Drag-to-wire and animated event-trace playback remain future passes.

Drag a State card, a machine's empty box area/header, or the grip beside a timer, schedule, event or
Scene destination marker. Select a connection to expose its bend handles; drag
them to reroute the line, double-click a line section to add a bend, or select a
bend and press Delete to remove it. Drag check/action diamonds along their path
without changing action order. Moving a machine carries its cards and internal
manual bends together. Machine-local actions without a destination are displayed
beside their card rather than on an editable connection.

Drag an incoming arrow to another green corner of its existing destination State
to change where the connection arrives. Both approach directions at each corner
use the original V2 sockets. Dropping away from those sockets cancels the move.
The chosen corner is Studio layout: Save/reopen and Undo/Redo retain it without
changing the transition destination or interrupting preview. Dragging to a
different State is not enabled yet.
Arrow dragging does not select/open an inspector on pointer-down or after a drag;
a stationary click still selects the transition. Selection and preview refreshes
retain measured sockets so they do not unmount connections during a gesture.
Moving either connected State automatically chooses the shortest route to an
existing corner of the same destination State, updating while you drag. A move
can replace a manually chosen corner; saved manual bends and diamond positions
are retained, so the route is shortest subject to those bends. The State position
and new corners save together as one Undo/Redo edit. Whole-machine moves retain
their internal corners, and selection/preview alone never rearrange connections.

Machine boxes have real canvas bounds matching their visible borders. Left-drag
an empty part of the box to move it and all its contents. Hover an edge or corner
for the corresponding resize cursor, then left-drag to resize the frame without
moving/scaling its cards or bends. Shrinking stops at the existing contents;
cards are not clipped. Middle-drag anywhere in the map, including over cards,
diamonds and resize edges, to pan. Left-drag on empty canvas does not pan.
Frame sizes save with the project and participate in Undo/Redo. There are no
labelled timer/State sides: Arrange's left/right order is only a starting layout.
Overlaps remain allowed; moving or resizing a box does not displace neighbouring
machines. Hierarchy focus remains available for crowded areas.

Machine-map layout is saved in Studio's `.peep-studio-layout.json` inside the
project directory, separate from the service-owned project document. Existing
service-saved positions remain the fallback until overridden. Save/reopen and
Save As retain the layout. The normal Undo/Redo controls combine diagram gestures
and semantic edits in one bounded, 32-edit history. Each completed drag is one edit.
Layout changes and their Undo/Redo leave the emulator and build results intact;
semantic edits still invalidate backend preview. No runtime fields are added.
Malformed/future layout files and external file changes are reported, not silently
overwritten. A failed layout save remains dirty and can be retried after resolving
the error. Pan, zoom and selection do not edit the project.

Card presentation and the overview camera are Studio-local preferences keyed by
project path. They survive reopening that path on this installation, but are not
embedded in `.peepproj`, carried to a different Save As path, or included in
project undo/redo. Project schema fields have not been added for them.

Manual checks (user verification, not automated GUI evidence):

1. Open a canonical working copy, use Fit visible, then focus a machine through
   the hierarchy and return. Confirm the overview camera is restored.
2. Select a State, enable Inputs, and inspect an unused control. Double-click a
   State and confirm it neither loads a State nor changes zoom.
3. Move a State, timer/schedule/event card and machine. Select a line, move a bend
   and action diamond. Undo/redo each gesture; neighbours should stay put and
   the emulator should keep running. Save/reopen and Save As should retain the
   arrangement. Optionally try Arrange map, then Undo to restore manual positions.
4. Start the emulator and use its controls. Watch active-State highlights across
   machines without camera movement. Zoom out and back: controls and action
   details should fade progressively while card dimensions, sockets and paths
   stay put. Fully faded controls should not intercept clicks or keyboard focus.
5. Select a trigger, inspect its destination/actions, and open a flowchart call.
   Return to the map and confirm the overview has not been rearranged.
6. In the Input machine, confirm Check Time, morning and bedtime each appear
   once beside the States, not as repeated rows. Check Time is a named event;
   morning/bedtime show daily 08:00/20:00 schedules. Inspect Need Check's timer exits
   on the Hunger States and Poop Due/Care Due in Hygiene for periodic/random details.
   Exits select the existing route inspector; they do not duplicate the timers.
7. Inspect Need Check's two path diamonds: hunger flowchart call, then Check
   Happiness event send. Its complex call is still shown in the existing form.
   Check Hunger/Happiness classification decision points: conditions and Otherwise
   connect to their authored State outcomes, with no separate Classify cards.
   Double-click a check to open its original flowchart. Move a check, branch bend and
   destination corner; save/reopen should preserve them. No timer should restart
   merely because its action path ends. Shared cards must still connect to their
   actions, without machine-scope fan-out or a black return junction.

`npm test` includes headless map/card/helper and Studio layout/history tests.
`npm run test:canonical` checks Studio layout save/reopen, Save As, restart,
mixed undo/redo, preserved preview and unchanged package bytes on disposable
canonical copies. It also retains coverage of legacy service-owned layout edits
(which invalidate preview) and new-input authoring. These are not GUI test results.

### Backend capabilities

Open **Canonical pet (working copy)** from the Open menu to copy the configured
PeepOS checkout's `examples/authoring/virtual_pet.peepproj` into a temporary
directory and initialize its Studio-only machine-map layout. Every use creates a
fresh copy; use Save As and then Open Project to retain your own edited example.
Save edits there, or use Save As to keep a working project. The
PeepOS-owned example is never edited by this command. The older Example menu
entry remains available.

Machine Scenes use the shared object-editing and preview capabilities while
device export remains gated by the machine export profile and whole-project
readiness. Fields without a supported inspector are displayed as preserved,
read-only records; editing surrounding supported records keeps them.

The existing machine/flowchart inspectors now include capability-discovered
local-time availability/ranges, time reconciliation, random one-shot delay
maximums, finite sprite clips with restore/hold-last and addressed completion,
and persistent object/Scene inversion. Signed placement works through coordinate
entry, dragging and nudging when the backend advertises viewport clipping.
Scene destinations are offered for supported machine input, timer, named-event
and completion routes, not weighted outcomes or direct Scene schedule handlers.
Scene activation cannot immediately depart. The backend validates complete event
chains and conflicts; Studio does not reproduce transaction execution.

Ownership remains explicit. A clip requires the sprite's Appearance write;
object inversion requires its Inversion write; Scene inversion belongs to one
machine. Set these in Write ownership / Scene inversion ownership before adding
actions. State inversion overrides also require their machine to own that
property. Variable-action writers are assigned automatically when unclaimed;
object and Scene-inversion ownership remains explicit. A timed invert effect is separate
from persistent inversion. Host editing does not grant device export: both
advertised machine export profiles must admit the features in the project.

The reviewed backend is now service API85 / machine profile22. Availability is
still capability-discovered, not inferred from those version numbers. Generic
appearance predicates support explicitly scoped Boolean/integer variable
comparisons. Text objects support ordered literal/variable tokens alongside the
existing literal-text editor. PeepOS resolves and validates text, including
declared-range box fit and shared memory; Studio does not format variable values
or estimate token budgets. Unknown predicates/tokens remain read-only and are
preserved by surrounding edits. These are not pet-specific controls.

The canonical Status view is a State within the existing Scene, not another
Scene. Its visibility, heart selectors and decimal care-mistake text use those
generic capabilities; other machines and timers continue running.

The project inspector's **Backend resources / Check resources** requests the
shared compatibility report, including when device export is blocked. Build
failures retain structured issues and their report across IPC. Reports show
backend statuses, units, bounds, contributors, source checksums and target hash;
they are invalidated by edits, reloads, profile rediscovery and backend restart.
This is on-demand analysis, not filesystem monitoring or hardware qualification.
All Scenes are included. API85 animation-profile counts are diagnostics, not
combination-count limits. Live-only LPBAM resources retain their not-applicable
status even when a numeric bound exceeds an autonomous limit. Shared working-set
RAM and package bytes are reported separately; no local admission calculator or
percentage-based warning is added.

The reconnect button beside the API indicator restarts the backend, rediscovers
capabilities and reloads the last saved project. Save or undo project changes
first: reconnect is disabled while the backend project is dirty. A backend exit
invalidates preview, build and undo/redo state; unsaved backend edits cannot be
recovered after that process exits. Reconnect does not replay edits automatically.

Headless verification from the Studio root:

```powershell
npm run typecheck
npm test
npm run test:canonical
```

`npm test` runs every TypeScript unit-test file, including headless inspector
callback/rendering checks, plus audio, sidecar/preload lifecycle and
checkout-resolution tests. `test:canonical` uses disposable copies
of the PeepOS example for edits, undo/redo, save/reopen, preview and public export;
it verifies the reviewed canonical hash and confirms the source is unchanged.
Neither command launches or controls the desktop GUI.

Existing Node/Python integration harnesses resolve PeepOS through
`PEEPSHOW_FIRMWARE_ROOT` with the sibling fallback. Browser fixture imports use
the same root through Vite's `@peepos` alias. Historical fixture tests still need
their named examples/generated benches; they are not canonical-pet acceptance.
Legacy fixture generators with `--create` now write under Studio's
`dist/fixtures`, never into PeepOS. Generated exports stay under Studio's `dist`.

Manual app checks (user verification):

1. Open the canonical working copy; select its Scene and inspect Placement and
   machine logic. Confirm the pet preview and input selection work.
2. Change one object property, undo/redo, save, then reopen the copied project.
   Newer clip/time/inversion fields should remain present and unchanged.
3. Build and export the unchanged pet: expect 94,664 bytes and SHA-256
   `b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7`.
4. Reconnect after saving. Confirm API discovery and project preview return,
   while Export stays disabled until a fresh build. Confirm reconnect is
   disabled while edits are unsaved.

These checks establish host/editor behavior, not hardware qualification.

Step-2 manual checks (use a canonical working copy and undo changes afterward):

1. Placement: set a sprite's X to -5, then move it across an edge with dragging
   or arrow keys. Check clipping and undo/redo. Toggle its default Inverted
   property; verify a State override only after declaring its machine writer.
2. Logic: inspect the Day/Night flowchart's nested Local time available/range
   conditions. Change a range, Apply flowcharts, then undo. Ranges may wrap
   midnight; the end is exclusive. Changing a range alone does not run it.
3. Select the Scene's machine inspector: inspect Local-time reconciliation and
   the random timer's maximum delay. Edit/apply/save/reopen on the working copy.
   Random delay is one-shot only; disable it before choosing periodic recurrence.
4. In the appearance flowchart, inspect finite clip end policies and completion
   machine/event fields. In the Light machine's transition, inspect persistent
   Scene inversion. Check Apply and undo without dropping surrounding fields.
5. For a working project with another machine Scene and a declared Scene exit,
   inspect a timer/named-event/completion transition's Scene destination. Weighted
   outcomes still select States. Export remains subject to shared backend checks.

The headless canonical checks cover placement, inversion, time, timer and clip
field edits, undo/redo, save/reopen and public export, while preserving the
original example and its exact export identity. Scene-exit eligibility is covered
by unit tests; the multi-Scene app check above remains manual. The tests do not
launch the app. API85 checks also cover variable-selector and token-text edits,
Status entry/return, continued timer work while Status is selected, inspector
server rendering and a real failed-export resource report on a disposable copy.
The unmodified PeepOS source is hashed before and after the checks.

For this increment, the short manual smoke check is: open a fresh canonical
working copy, press Down then A to view Status, then B to return. Inspect the
care-mistake text without a crash, and request Backend resources from the project
inspector. The broader frontend/logic-layout redesign remains separate work.
Animated icons, age/discipline mechanics and cosmetic pet changes remain deferred.

## Run

From the Peep Studio repository root:

```powershell
npm install
npm run dev
```

Peep Studio consumes the shared authoring service, schemas, examples, and
capability contracts from the PeepOS repository. When the repositories are
checked out as siblings under `C:\Peepshow`, no extra configuration is needed.
Otherwise set the firmware repository explicitly:

```powershell
$env:PEEPSHOW_FIRMWARE_ROOT = 'C:\path\to\PeepOS'
```

Use `PEEPSHOW_PYTHON` to select a Python executable when `python` is not the
correct command. The sidecar runs from the firmware repository:

```powershell
python -u "$env:PEEPSHOW_FIRMWARE_ROOT\tools\authoring\egg_tool.py" service
```

The Python process uses protocol version 1 and is owned by the Electron main
process. The React renderer has no Node.js access.

## Ownership

- `electron/main.ts`: desktop lifecycle, project/save dialogs, Python process,
  and filesystem export. Shared authoring paths resolve from
  `PEEPSHOW_FIRMWARE_ROOT`.
- `electron/preload.ts`: narrow context-isolated IPC bridge.
- `src/`: presentation and user interaction only.

The PeepOS repository is the authority for the editor-to-OS boundary. Studio
may expose only capabilities already published by PeepOS; it may combine
existing capabilities into friendlier UI abstractions, but it may not invent
new egg fields, package semantics, runtime behavior, or target capabilities.
If Studio needs a new capability, add and document it in PeepOS first, then
consume the resulting contract here.
