# Browser Studio visual and interaction system — design brief

## Scene UI inspector field artwork — 6 December 2026

Use one identity mapping for active drawing tools and selected Scene artwork.
Keep the existing 44px icon/type/value pattern and the same Text, Fill and Colour
field components across both paths. Imported-font bitmap text still identifies
as Text. X/Y and Width/Height keep paired fields with their position/dimension
icons. Preserve numeric scrubbing, direct entry, bounds and edit/history behavior.
Fill is a keyboard-accessible pressed button with filled/unfilled artwork and an
explicit Filled/Outline value; retain the Black/White swatches beside base_colour.
Keep actual Sprite/Animation previews and full source names; type/group icons
supplement those previews. Generic navigation chevrons and reorder handles remain
standard affordances. Use the supplied delete icon and the selected object type.


## Unfinished actions inside Flows — 6 December 2026

A Flow carries all staged actions placed inside it, including unconfigured ones.
Keep a saved editor Flow owner instead of inferring ownership from creation mode.
Follow the Flow live during a drag, and commit all positions together. Moving the
owning machine carries each child once. Actions use 40% scale inside a Flow and
normal State-action size outside; preserve the diamond centre during transfer.
Insertion rings match the destination. Escape restores position, owner and size.
Every action kind retains the icon-and-label Delete action control, even when its
configuration or previous container is missing. Old stranded drafts display at
normal size without rewriting source or guessing their former parent on load.


## Shared State entries — 6 December 2026

Corners are part of the attachable State border. New connections and moved
entries use the existing rounded corner capsules for those positions; do not
clamp every new pin 12 px away from them. StateCard's temporary receiver and
Logic's preview/drop admission share stateEntryDrop, including corner hit regions,
exit clearance and screen-space zoom tolerance. The native receiver is invisible;
only the actual entry/insertion preview supplies feedback. Invisible legacy
handles must not paint an extra hover circle during a connection gesture.
Regression: tests/run-browser-state-corners-ui.cjs, including all four corners
at magnified zoom, exact outer corners, movement, history and Save/reopen.

Only live incoming transitions create visible State entries. Dormant saved pin
positions do not create sockets; Undo/reconnection can reuse them. Dropping one
entry or incoming arrow onto another entry combines their presentation at one
saved border pin, without joining runtime continuations. State entry drops take
priority over nearby wire-to-wire joining. Free entries use the existing green
fill/dark outline and elongate along the border: 16 px for one connection, 28 px
for two, adding 12 px per additional connection up to 96 px. Arrows meet the same
capsule geometry used by its visible face. Legacy corners remain supported.

Ordering follows the drop location along the capsule: above/below on a vertical
edge and left/right on a horizontal edge. Use one insertion rule for new wires,
incoming-arrow moves and whole-group merges. Show the proposed slot and move
the existing approaches live before release. A whole group remains an ordered
block; do not sort its members by identity. An arrow can change slots directly
inside its existing capsule. The entire capsule length accepts ordering drops.
Persist the explicit order with the pin change in one layout edit, with ordinary
Undo/Redo, cancellation and Save/reopen. Preview-only identities must never save.

Click the capsule to select the whole entry and its incoming transitions. Drag
it to move all of them. Click an incoming arrow to select/highlight just that
member; drag that arrow to a free border position to separate it. Clicking makes
no layout edit. Group movement previews every attached wire, commits once and
supports cancellation, Undo/Redo and explicit Save/reopen. Removing a member
shrinks the capsule; removing its last live wire removes the entry entirely.
Regression: tests/run-browser-state-entry-groups-ui.cjs.

## Exposed transitions and endpoint direction — 6 December 2026

Self-transitions must retain an exposed rail outside their own State. An inward
rail drag stops with 32 px of space outside that State; other nodes can still be
crossed by a manually dragged route. Recover a folded saved self-loop for display
without an implicit metadata edit. Preserve usable manual bends and action order.
Automatic routes must leave and approach sockets on their outward-facing sides,
including right-to-left connections. During entry dragging use the proposed
border side and the destination bounds for both the preview and committed path.
Keep the route through preceding actions, then plan the remaining tail outside
the destination. This is editor geometry only; it authors no gameplay commands.
Regression: tests/browser-transition-routing.cjs (96 cardinal routing cases and
mounted ActionEdge pointer gestures), plus tests/run-browser-route-drag-ui.cjs.

## Number field dragging — 6 December 2026

Native number fields support horizontal dragging: right increases, left decreases.
Allow 5 px before scrubbing begins, then use one declared field step per 4 px.
Keep the field's minimum, maximum and decimal step. A plain click still focuses
text entry; native spinner buttons and keyboard Up/Down retain fine adjustment.
Dragging previews locally and releases through the existing field commit path
once, preserving Undo and explicit Save. Escape, pointer cancellation, loss of
focus or hiding the page restores the original value. Disabled/read-only fields
do not scrub, and a vertical gesture remains available for scrolling. No field
sizes or layout change. The global interaction lives in StudioNumberScrub;
data-number-scrub="off" is available for exceptional numeric controls.

## Logic socket consistency — 6 December 2026

Flow and condition entries use the State entry green (#40c057) with a dark
outline (#2c312e), including unwired entries. Condition outlines stay solid
when disconnected. Condition exits use the State exit treatment: pale red when
unwired, red when connected, with the same dark outline. Selection and wiring
feedback may highlight the outline without changing the socket's meaning.

Condition content uses one layout: the type icon at left, a short type label
beside it, and the specific check below that label. Variable, Cell clear/blocked,
Property and Group in range share this presentation. Long checks wrap to two
lines with the full text available on hover. Keep existing node dimensions and
socket coordinates. Blank checks retain their Unconfigured icon and label.

## Inspector selection identity — 4 December 2026

Named selections use the supplied 44 px item icon beside two lines: item type
and its name. Names remain editable inline, without a separate Name label or
permanent full-width box. The existing rename callbacks, limits, busy states,
Undo/Redo and explicit Save remain authoritative; read-only identifiers stay
read-only. Creation forms retain ordinary Name fields. Reuse InspectorIdentity
across Scene, Machine, State, Flowchart, Object, Group, Map, artwork, animation,
font, sound and variable selections. Go to Scene uses its exit icon. Do not
invent editable names for selections that have no author-defined name.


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


## Workspace controls — approved 4 December 2026

Follow browser/WORKSPACE_CONTROLS_PLAN.md for the completed control unification.
Workspace/context controls float at top left, viewing/zoom controls at top right,
and the fitted contextual palette at left. These are fitted panels, not full-edge
solid bars; workspace navigation stays in the existing title bar. Keep controls
for one item adjacent, with Objects/eye at left and Camera/eye/style then Object boxes/eye at right.
Map Collision has Paint/Fill/Erase only, Objects has Select/Objects, and tile
layers have Select/Paint/Fill/Erase. Camera is a workspace control, not a palette
tool. Local waveform/tile-picker viewports retain their own zoom semantics.


25 November Logic staging increment: node placement and rectangle overlap do not establish machine ownership. Reuse existing State, flow, Go to Scene, socket and route surfaces for staged material; do not invent another visual grammar. The existing hierarchy groups detached material under Staged, and State's existing Machine property reads Staged. Derived machine bounds include uniquely connected outside nodes and their local rendered paths. Pure layout/staging edits do not request backend authoring, Build, preview reset or framebuffers. See browser/LOGIC_WORKSPACE.md for implemented/automated-tested scope; author, tablet and long-session acceptance remain separate.

Updated 23 November 2026. **This is a design constraint for the next planning pass, not a completed component library.** Audit the desktop reference and current browser implementation, agree a token/component system, then implement it. The author has repeatedly had to correct default graph styling; that must not recur.

## One grammar across Logic

Current delivery and evidence baseline: [BROWSER_REBUILD_PLAN.md](BROWSER_REBUILD_PLAN.md). The additions below record the author's restart decisions; they are not claims of implementation.

| Meaning | Required treatment |
| --- | --- |
| State | Existing PeepShow State card language: clear border, entry sockets, trigger controls exposed only when relevant, active-State indication. |
| Machine | Container that holds States and local routing; resizable and movable, with children and local route layout retained. |
| Flowchart | Logic component on a machine route; compact at overview scale, readable editable internal graph at close zoom. Same visual family as machines and States. |
| Condition | Distinct decision shape/colour; concise expression such as `Health ≤ 0` or `if movement_enabled`. The check occurs inside/before its branches. |
| Action | Diamond on a route or internal flow edge, icon matched to action, ordered, movable, selectable. Label on hover/selection or where necessary for comprehension. An unfinished action is visibly red and skipped; a genuinely broken configured action remains reported. |
| Local State/flow connection | One consistent line/arrow/port vocabulary, reused by both outer and inner graphs. No browser defaults or arbitrary colours. Flow internals can use direct, clean splines; outer routes may use controlled bends. Neither may fold over itself or cross node text. |
| Event delivery | Visually distinct from local State transitions. Show selected sender/receiver route, with one destination card per instance and alternative responses inside it. Hide unrelated delivery links. |
| Unwired branch | Visible port/unfinished connection where it matters. A failed check that simply ends leaves the State unchanged; no invented loopback and no “false blocked return” prose. |

## Geometry and zoom

- Flow value/type labels are compact and visible only for the selected transition.
  Purple routing remains visible without selection. Drag labels along their own
  route, to either side and farther away, with an attached leader that follows
  the authored distance. Selecting a node, another line or blank canvas hides
  the label. Position, cancellation, history and Save/reopen are editor-only.
- Keep text, border, arrow and socket proportions legible at all supported zoom levels. Never scale text differently from its node or make ports tiny at low zoom.
- A graph container may be resized only while keeping all authored contents reachable inside it. Dragging a machine carries its local flows/actions/routes. A flow can shrink to a useful overview size; title dominates when internal detail is too small to read. Zooming must not cause layout jumps.
- Keep ports movable around a node or flow border where supported. Click to select; drag intentionally to move; starting a wire must not trap the user. Panning uses the background; touch targets need tablet-sized hit areas without huge visual dots.
- Lines have visible direction and enough separation to follow multiple paths. Arrowheads must not pile up on one socket. Bend/edit controls appear only in the relevant editing context and cannot cover the line.
- No redundant text such as both “True” and “Pass” for one outcome. No explanatory paragraphs on the canvas for obvious operations. Properties belong in the contextual inspector.

## Interaction rules

- Place once, then return to Select unless the tool is explicitly a continuous paint tool. Click an existing item to select/move it, including after creation. Moving an item must never create wiring.
- Drag output to input to connect. Click an action path to insert at that point. Reorder actions with a visible threshold/preview without pushing unrelated diamonds around. Deleting an action rejoins its path.
- Flow socket faces respond to hover and wiring, separately from their movement
  grips. During a wire drag, highlight the actual source socket and compatible
  destination socket/check with the existing selection outline. An invalid
  destination uses the existing error colour, never a valid-target highlight.
  Keep entry/output colours and socket geometry intact. Moving away, releasing,
  Escape and focus loss clear transient feedback; highlighting alone never
  authors wiring.
- Drag a line section into alignment with its adjoining parallel section to
  straighten that detour. Use a small screen-space snap distance and show the
  straightened line before release. Release removes redundant corners in one
  history step; moving past the alignment continues normally. This applies to
  State transitions and flow internals. Only adjoining sections of the same
  connection coalesce; crossings and genuine logic joins keep their meaning.
- Palette offers creation tools; inspector edits the selected thing. The same action must not appear in an unexplained popup or a second unrelated palette. A context switch changes the existing palette.
- Internal transitions select individually by line or arrow, including each
  incoming branch and the joined continuation. The contextual inspector shows
  that connection and its Delete transition action; it must not retain whole-flow
  deletion controls. Delete/Backspace deletes the selected connection on canvas.
  Selection is view-only; deletion preserves other branches and shared content.
- State transitions use the same selection and Delete transition interaction.
  Deleting a line must not delete its whole trigger or sibling outputs. The
  inspector distinguishes connection selection from trigger selection. Last-link
  detachment preserves configured work in staging, with normal history and Save.
- Pointer, touch and keyboard workflows must produce the same authored result. Hover-only information needs a selectable/touch equivalent. Esc cancels the current wire or drag without silently deselecting the Map paint tool.
- During an edit, no global grey flash or preview restart for pure layout changes. Errors point to the actual item on canvas and use author-facing language.

## Implementation audit targets, not permission to copy defects

- Browser graph: `browser/src/LogicCanvas.tsx`, `browser/src/FlowCanvas.tsx`, `browser/src/StateCard.css`, `browser/src/styles.css`, and graph layout modules.
- Desktop reference: `src/MachineMapView.tsx`, `src/machineMap.css` and related route/action components. Inspect actual behavior and styling before reproducing it; desktop is a design reference, not proof that every behavior should be copied.
- Current browser outer routes use React Flow `smoothstep` with blue dashed edges in several branches; internal flows use `.flow-inner-wire` SVG paths. This split is exactly why a consolidated connector specification is needed. Specify semantic tokens, path shape, marker, selected/hover/active states, hit area, socket geometry and zoom behavior in one place.
- Reuse one implementation or shared tokens where feasible. If different geometry is required for inner flow versus machine route, document the reason and keep their colour, arrow and selection semantics aligned.

## Review gate for every new visual primitive

Before implementation, show a small mockup or in-app prototype beside existing State/machine/flow visuals. Check normal and dark themes at overview, 100%, 150% and high zoom, with selected, hovered, active and unconnected states. Test drag, wire, resize, pan and touch. Verify route readability on a multi-branch flow and on a machine with several inputs. The author reviews the grammar once; future components follow it instead of reintroducing browser defaults.

## Agreed movable boundaries and Scene overview

Scene flow shows titled cards with cached entry framebuffer thumbnails and labelled inter-Scene links, following desktop SceneInspection.tsx SceneCardNode. Opening a Scene enters its workspace; do not nest all its machines in its overview card. Single-click selects; provide a visible Open action for touch/keyboard as well as desktop double-click.

Scenes, States and flows support entries/outputs around all four sides. State physical controls default to their familiar controller positions, but the icon/label, stem and socket move together: B can move to the top without changing B's trigger or response. Other named triggers have the same movable labelled endpoint model. Author positions remain authoritative; automatic arrangement is explicit. This supersedes automatic State-corner reassignment after movement for the rebuilt browser.

Socket repositioning is distinct from starting a wire. Proposed interaction: core socket drags a wire; selected control/label grip moves its whole endpoint unit, with pointer/touch dragging and keyboard arrows on the same canvas grip. Do not add inspector side/position forms. Preview placement and reject overlap rather than silently exchanging identities. Exact grip appearance is for specimen review.

All layout participates in local undo/redo and explicit archive Save/reopen. Layout, selection and zoom trigger zero semantic RPCs, package builds, thumbnail regeneration or preview resets. See the rebuild plan for cache dependencies and instrumentation assertions.

## Shared tokens and components to implement

Use semantic tokens rather than inline styles. Initial specimen values: local route blue #4c9ce5; entry green #40c057; authored output red #fa5252; unused output pink #ffc9c9; condition yellow #ffdf64. Event delivery uses a distinct teal dashed trace. Match/failure arrows are green/red while output sockets retain their own meaning. Selection blue and runtime-active green remain separately visible. Light/dark pairs require contrast review.

One SVG surface, socket face, directional arrow, path-state treatment and numbered action diamond must serve inner and outer graphs. Initial geometry: 2px borders, 2.5px paths, 14px output faces, approximately 40px diamonds and 4/8/12/16/24px spacing. Hit targets are independent and tablet-sized; at close overlap use explicit selection/zoom rather than ambiguous overlapping hit regions. These dimensions are proposed for the specimen, not visually qualified values.

Outer routes use rounded controlled bends and measured label/node clearance. Inner routes may use short clean splines; both use the same colour/direction/selection semantics. Committed local paths use the same deliberate PeepShow pattern; pending drag wires use a distinguishable temporary treatment. Do not inherit library defaults. Show a single direction arrow per approach without stacked arrowheads; crossing bridges/clearance must not imply junctions.

Actions have no independent visible sockets. Preserve authored action order while moving a diamond along a segment; reorder only after deliberate threshold and insertion preview. Deleting an action rejoins its path; deleting a flow/check does not create replacement wiring. Unwired failure means finish without State change, with no invented loopback. An explicit self-transition is visibly different.

Use SVG geometry for zoomable surfaces, including rounded frames, controls and selection rings. HTML remains responsible for text and accessible interaction. No CSS-rounded replacement surface that reintroduces fractional-zoom cross-line artefacts.

Keep node footprint, sockets and stored positions stable across detail changes. Selected flow internals become editable at 200% and above; detail may fade progressively beforehand without hidden controls intercepting input. This follows NEW_AGENT_ALIGNMENT.md and supersedes historical 150% browser thresholds. States reveal relevant trigger content without rebuilding geometry merely for selection/preview. Scenes open rather than expand into nested logic.

Review the crowded specimen specified in BROWSER_REBUILD_PLAN.md before implementing these primitives. Colours, dash rhythm, arrow dimensions and grip appearance remain specimen-review details; semantic ownership and movable control identity are agreed.

## Intersections and jump lines

28 November implementation: Scene links, outer State/flow routes and expanded
flow internals share the rendered-path crossing painter, including temporary
wires. Bridges paint after base paths, independently of selected-edge stacking.
Selection reserves the same clearance as the largest selected stroke, so it
cannot change bridge ownership near a face. Transient labels paint above the
bridge layer without changing crossing eligibility. Geometry caches are weak
and scoped to current routes; drawing never changes saved bends or wiring.
See [browser/GRAPH_STYLE.md](browser/GRAPH_STYLE.md) for evidence and pending
author checks.

Unconnected paths that intersect use a small rounded jump bridge. One path remains straight; the other rises over it with a short background clearance beneath the bridge. The bridge retains its path's semantic colour, stroke, selection and dash treatment. It never receives a junction dot. This applies to Scene links, State routes, flow internals and selected event traces, including dark theme.

Choose the jumping path deterministically from stable connection identity; selection, hover and preview activity must not flip which path jumps. Compute crossings from the rendered route geometry. Use one shared crossing renderer and theme-aware background clearance, not white patches. Keep the bridge and clearance out of node faces, labels, sockets, action diamonds and arrowheads. Reroute tightly clustered crossings or overlapping segments instead of stacking illegible bridges. Shared endpoints are not crossings; genuinely connected branches use their explicit authored node/socket rather than a jump.

Initial specimen geometry is an 8px-radius semicircular bridge with clearance extending 2px beyond its stroke at 100%. Scale it consistently with the graph and review at 75%, overview and close zoom. Routing remains editor presentation only; adding a jump never changes wiring. Acceptance includes horizontal/vertical and curved crossings, several nearby lines, selected/event paths, light/dark themes and stable bridges while dragging. The specimen's crossing key demonstrates the convention; it is not runtime routing implementation.

Flow boundaries use the State socket convention at overview and editing detail:
entry green #40c057, unused entry pale green #b2f2bb, exit red #fa5252, unused
exit pale red #ffc9c9. Activity follows actual external wiring, independently
of hover, selection and preview activity. Declaring a flow output or finishing
a response without changing State does not create an external connection.
Interior condition ports retain their existing colours.

Physical button artwork and labels remain inside the State near their chosen edge. The short stem meets the boundary socket. Moving a control never leaves its button floating outside the State.

## Scene specimen enforcement after author review — 24 November 2026

The implemented Scene overview uses the specimen's 270 × 190 landscape proportions, an upper-left title, an aspect-preserving cached thumbnail, and a small Open footer. Named Scene endpoint grips are readable beside their connecting paths; use 13px text and wrapping, not the rejected 48px cap/ellipsis. The whole grip/socket unit moves through direct manipulation. The socket core remains the separate wiring target. Physical State controls stay inside the State.

Use SVG faces/selection geometry and the shared path tokens. Arrowheads must remain visible before the green entry face. Verify actual label bounds and screenshots in light/dark and at fractional zoom. Do not replace this with tall placeholder cards or inspector socket-position forms. `npm run test:browser:authoring` supplies the actual browser journey and screenshot evidence for this Scene slice; author acceptance, dense layouts, tablet and long-session qualification remain independent.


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
## Destination navigation increment — 25 November 2026

Reuse the configured Go to Scene node's destination text as its link into destination Logic; its face supports double-click navigation. Keep socket interaction separate. This increment retains the existing SVG face, dimensions, sockets, routes and inside labels. It adds no generic Open Scene footer or new Scene-card treatment. A screen-space contextual return control names the source Scene and authored operation, then selects/focuses that exact node. Navigation is view-only and must not rebuild source or cached framebuffers. These implementation details remain subject to the author's upcoming real authoring test; automated fresh-project checks do not confer visual approval on unrelated graph controls.


## Action staging and insertion — 25 November 2026

Staged and transition actions share ActionDiamond's SVG face, icon, selected outline and unfinished treatment. Canvas placement and dragging use that same diamond; do not introduce an inspector-based placement control or a separate staged-node design. Labels retain the existing selection/hover policy. Dragging near an executable path shows the existing insertion circle plus its execution number before release. An uncommitted preview does not author a connection. Escape/cancel restores the original position. Expanded flow paths can receive the same configured diamond; the preview does not resize the flow or change its saved internal layout. Inspected captures: dist-test/browser/staged-actions/01-insertion-preview.png, 02-ordered-on-transition.png and 06-place-first-inside-flow.png. These are automated desktop-browser evidence, not new author visual approval or tablet qualification.


## Condition/join implementation evidence — 26 November 2026

Flow internals now use the shared routed connector painter and shared arrow dimensions: blue 2.5 workspace-pixel lines, 8/5 dashes, 3.5 selected width, a filled 10-by-12 arrow and rounded bends. Internal SVG drawing-scale compensation preserves the same size as outer routes. Ordinary outer Logic dash values now use the shared token. A real join has a filled dot, separate incoming branches and one common directional approach. Unconnected intersections use the shared cleared jump bridge; no dot is inferred from proximity. Node/socket layout stays authored, with no automatic rearrangement. Selection permits internal editing at 200%; below it, internal content remains an overview without hidden interactive controls.

Inspected fresh-project captures: dist-test/browser/condition-joins/02-real-join.png and 04-dark-boolean-condition.png. Node movement, zoom, cancellation and first/last disconnection have automated coverage. These are implementation evidence, not author visual approval. Inner per-section bend manipulation and broader context/tablet qualification remain separate; see browser/CONDITIONS_AND_JOINS.md.


## Flowchart line scale — author correction, 26 November 2026

The author found internal connectors too chunky at the zoom required to edit flows. Reuse the shared line grammar in local SVG units, letting stroke, dashes, arrows, bridges and join dots scale with the internal nodes. Do not counter-scale these decorations to outer workspace dimensions. Preserve the larger invisible hit areas for selection, wiring and staged-action drops. This correction supersedes the equal-workspace-size wording above.


## Direct flow arrows and boundary exits — author correction, 26 November 2026

The author rejected the contextual Disconnect line button and the Output palette tool. Flow arrows must be visible clear of sockets and directly draggable to another node or blank workspace. Dragging to the box boundary previews and creates a connected exit in one history step. Dragging an exit along the boundary moves its existing identity; dragging it away removes it. Click the exit for its existing name field. No inspector placement/connection form or replacement context button. Individual branch arrows have separate hit regions at joins; the common leg remains one shared node path. Exits do not reuse deleted identities or revive retired caller wiring. Preserve removed caller content in editor history/sidecar, with no ghost connections. Empty flow drafts remain saveable without fabricated outputs. Escape/cancel/focus loss restores the pre-gesture graph. Keep thin local-scale linework and useful invisible hit areas. See browser/CONDITIONS_AND_JOINS.md for actual evidence; author acceptance is separate.


## Conditions stay inside flowcharts; no stub arrows — author correction, 26 November 2026

The separate outer Condition shortcut and persistent arrows on unconnected node exits were agent additions, not agreed design. Both are removed. Create/select a Flowchart, then place and configure Condition nodes inside it. Unconnected ports show sockets only; start a connection by dragging from a socket. Show a temporary wire only during that gesture. Actual authored connections retain draggable directional arrows and genuine joins. Do not add loose-end stubs as stand-ins for connections. Existing one-check flowcharts remain editable as flowcharts; do not migrate or rewrite author projects to remove the palette shortcut. This supersedes earlier descriptions of a normal outer Condition tool and stub-arrow gestures.


## Flow theme and available-data cues — 26 November 2026

Flow surfaces, nodes, labels and unfinished states use the shared flow theme tokens in both light and dark modes. Execution paths remain blue with the established local-scale dashes, arrows and jump bridges. A purple accent on the same path signals an available value; a short read-only label names its origin and type, for example Found Enemies / Object. Continue with small line accents, showing the full label on selected lines; do not add data sockets or repeated button-like markers. Use type text as well as colour. Data scope follows actual typed bindings and branch/join availability; these cues do not synthesize runtime forwarding. Boundary labels remain inside the chart, with movable sockets and no permanent unwired arrow stubs. Inspected dark/light captures: dist-test/browser/flow-overhaul/02-found-object-data-dark.png and 03-found-object-data-light.png. Author review remains pending.


## Internal route editing and data colour — author correction, 26 November 2026

The author rejected unreadable overlapping data labels and the single purple accent. Internal line bodies now reuse outer-transition section dragging and double-click bend insertion; arrows retain reconnection semantics. Persist routes in existing validated wire-layout metadata and keep route movement strictly layout-only, with history and explicit Save/reopen. Colour the complete data-carrying path, direction arrow, common-data join and crossing bridge purple; execution-only paths stay blue. Place typed read-only labels inside the chart clear of node faces and boundary labels. This supersedes the earlier short-accent rule, without adding inspector controls or data sockets. See browser/FLOW_LINE_LAYOUT.md for actual GUI/model evidence and pending author review.


## Action attachment to lines — 27 November 2026

Actions are diamonds on a continuous routed line, not independently wired graph boxes. Do not draw action input/output sockets or an arrow for each action. Draw the final line arrow, retain execution ordering, and carry the diamonds when the line moves. Shared tails appear once after a junction. Staged actions retain the same diamond face and configuration; dropping on blank space detaches and rejoins the original path. This supersedes earlier endpoint-based internal action rendering. See browser/ACTIONS_ON_LINES.md and the inspected staged-actions/07-actions-on-one-line.png capture.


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
unrelated free space beside another branch. Use the data theme and a short pointer.
Authors can drag it along its route and choose either side. Fraction/side are
Studio layout metadata with cancellation, undo/redo and explicit Save/reopen;
label dragging must cause zero semantic, Build, preview-reset or thumbnail work.
See browser/FLOW_LINE_LAYOUT.md and browser/FLOW_AUTHOR_CHECKLIST.md.
