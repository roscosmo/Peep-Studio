# Workspace controls audit and unification proposal

**Execution resumed and final arrangement approved.** See
[WORKSPACE_CONTROLS_PLAN.md](WORKSPACE_CONTROLS_PLAN.md) for the consolidated
implementation authority; earlier paused/proposed wording below is historical.

4 December 2026. **Source audit completed; top control strip and left palette accepted by the author.**
The author accepted those two placement decisions after reviewing the audit.
Detailed grouping/order, compact responsive controls and specimen
review remain planning work. No live workspace controls have been moved in this
pass. Source findings below are not a claim of rendered desktop/tablet acceptance.

## Scope and evidence

The current browser application has five workspace routes: Scene flow, Logic,
Scene placement, Map and Assets. Assets contains Artwork, Animations, Fonts and
Audio. PNG import, audio trim, the Map tile picker, placement artwork picker and
expanded flowcharts are included as embedded editing surfaces.

The emulator, global project toolbar, project tree, inspector and Settings are
boundary checks: inspect their ownership and avoid moving their controls into a
workspace strip. There is no separate current browser Menu workspace route;
menu/property editing must not be turned into an invented workspace by this pass.
Legacy desktop screens are not migration targets in this proposal.

Evidence: `browser/src/App.tsx` workspace routing and palettes; the workspace and
embedded-editor components listed below; `browser/src/styles.css` positioning and
sizes; `assets/` and `browser/public/tool-icons/` contents and identical-file hashes.
Read alongside NEW_AGENT_ALIGNMENT.md, BROWSER_RESTART_HANDOFF.md,
BROWSER_VISUAL_SYSTEM.md and BROWSER_STUDIO.md. Earlier plans describe historical
screens as well as current ones; the mounted browser routes govern this inventory.

## Author correction: left workspace controls, right viewing controls

Use two separate fitted floating panels: workspace/layer/type controls anchored
at the top left; viewing controls, including Zoom and View, anchored at the top
right. Do not leave zoom attached to the left panel. Imports and authoring aids
stay with workspace controls. View-only controls stay with the viewing panel.
Preserve ownership groups: Objects selection/visibility/appearance stay together;
Camera and its visibility stay together. The left palette remains fitted/floating.
This updates the specimen/plan while live implementation remains paused.

## Author correction: fitted floating panels

Top and left describe placement, not docked full-edge bars. The author wants
floating panels fitted to their controls: the palette ends after its last tool;
the top panel ends after its controls. Neither paints an opaque full-height rail
or full-width row. The editing surface continues behind these screen-space
panels. Keep logical groupings and the same top/left anchors across workspaces.
This supersedes the earlier reserved-strip/docked-rail recommendation below.
Fit calculations and hit regions must respect the floating panels without
turning their bounding row/column into a blocking canvas surface.

Live execution remains paused at the author's request; this correction updates
only the plan and specimen until work is resumed.

## Ownership rules

| Kind | Meaning | Examples | Proposed home |
| --- | --- | --- | --- |
| Palette tool | Chooses how the author interacts with the workspace | Select, Paint tile, State, Sprite, Condition | Fitted floating left palette |
| Workspace control | Helps view, navigate or author this workspace without being a placement tool | Zoom, Fit, Grid, Snap, Colour view, Import | Fitted floating top panel |
| Context navigation | Chooses the content/layer being worked on | Artwork categories, Logic layers, Map active layer | Named group in the top strip, or its consistent second row |
| Contextual properties/actions | Configures the selected tool/item or commits a draft | Brush, conversion, camera position, animation timing, Delete | Inspector; draft actions beside the relevant draft |
| Runtime/system controls | Controls the running program or application | Play, Stop, steps, Save, Build, panel collapse | Existing owning panel/global toolbar |

A shared appearance must not merge operations with different effects. Import is
a workspace action, not a persistent placement tool. Select remains first in a
palette even though it is not creation. Map properties is currently in a palette
but selects a property context; moving it needs a specific decision.

## Complete workspace/surface inventory

| Surface and source | Palette / direct authoring | Workspace controls and context | Current placement / inconsistency |
| --- | --- | --- | --- |
| Scene flow — `SceneOverview.tsx`, `GraphZoomControls.tsx` | Select Scene; New Scene; direct wiring and movable ports | Zoom out, percentage/reset, zoom in, Fit; Refresh entry previews | Palette upper left; old text zoom lower left; refresh upper right. Refresh generates derived thumbnails, not a palette tool. |
| Logic — `App.tsx`, `LogicCanvas.tsx`, `LogicLayerControls.tsx` | Select, Machine, State, Action, Flowchart, Go to Scene; direct line/node operations | Zoom out, percentage/reset, zoom in, Fit; layer tabs, Add layer, Edit layer, Follow execution; return-to-source navigation | Palette upper left; duplicated old text zoom lower left; layers span top from left 130px; contextual return also starts near left 128px/top 12px. Competing top-position rules need rendered overlap review. |
| Expanded flowchart within Logic — same sources plus `FlowCanvas.tsx` | Palette changes to Select, Condition, Action; back to Logic tools; direct wiring/exits | Uses the parent Logic viewport; expansion/detail follows existing graph zoom | Do not introduce an independent flow viewport or an extra zoom strip. Back-to-tools is navigation currently mixed into the palette. |
| Scene placement — `PlacementWorkspace.tsx` | Select, Sprite (static/animated picker), Text, Rectangle, Oval, Line | View background White/Black/Map; Grid; Snap 8 px; Zoom out, percentage/reset, zoom in, Fit | Palette upper left within placement surface; view controls upper right; old text zoom lower left. Controls and palettes have different positioning owners. |
| Map canvas — `MapWorkspace.tsx` | Map properties, Select, Paint tile, Paint bucket, Erase tile, Objects, Camera | Canvas zoom/reset/Fit; Live map; Colour/Dither; Show camera and camera appearance; Grid and grid appearance; BG1/BG2/Collision/Objects active layer; visibility; object artwork/boxes/labels and appearance | Left palette; bottom-left old zoom; dense wrapping upper-right controls; split buttons have bespoke widths/heights. Active layer, visibility and appearance share the cluster but are distinct operations. |
| Map tile picker — `MapWorkspace.tsx`, `MapTilePicker.tsx` | Brush/stamp selection, black/white/transparent brushes; single-tile fill mode | Sheet selector; its own Zoom tiles out/in and percentage | Inspector-local old Lucide +/- controls. This zoom affects the brush picker, not the map canvas; moving it to the main strip would be wrong. |
| Artwork library — `AssetsWorkspace.tsx` | Frame/rectangle selection; sheet/card selection | Artwork/Animations/Fonts/Audio selectors; Sprite sheets/Sprites/Screen artwork tabs with counts; new icon zoom out/in and static percentage; Colour/Dither; Import PNG | Header combines type selectors and tools; category row beneath. No clickable 100% reset or Fit control currently. Library scroll/layout is different from a single canvas. |
| Animations library — `AssetsWorkspace.tsx` | Clip selection | Same type selectors and new zoom icons/percentage; Colour/Dither | Shares Artwork header, hides PNG import. Zoom changes preview-card size. All visible clips play; hidden/offscreen/background playback stops. |
| Animation creation/editor — `AnimationCellSelection.tsx`, `AnimationEditor.tsx` | Selected cells; Columns/Rows per animation frame; Create; frame selection/order/repeat/remove/append; rename/delete | Local playing preview, Play/Pause; committed animation cadence | Inspector-local forms and timeline. Draft preview uses initial cadence; creating commits assets. These controls do not belong in the global workspace strip. |
| PNG import/edit — `ArtworkImport.tsx`, `ImportSheetViewport.tsx` | Sheet grid dimensions/counts, gaps/borders; conversion settings; custom pattern painting; palette loading/mapping | Inherited Artwork header zoom; local Colour/PeepOS/Compare view; drag/pinch/wheel viewport navigation | Header zoom and nested comparison toolbar; Import sheet/Cancel footer; options in inspector (inline fallback when absent). Output scale is conversion, not viewing zoom. |
| Fonts — `FontWorkspace.tsx` | Font selection; preview text; rename/delete; Place text in Scene | Shared asset navigation and Import font icon | Header follows asset pattern. No viewport zoom. Do not add a meaningless zoom group to fill space. Place text is an explicit cross-workspace action, not a font-view control. |
| Audio library — `AudioWorkspace.tsx`, `SoundAudition.tsx` | Cue selection; rename/volume/delete | Shared asset navigation and Import WAV icon; per-cue audition | Header follows asset pattern; audition stays attached to the cue. No library canvas zoom. |
| WAV import/trim — `AudioWorkspace.tsx`, `AudioImportWaveform.tsx` | Trim boundaries; name/start/end; Normalize/Peak; Import SFX/Cancel; Reset trim/Trim silence | Waveform zoom out/in, slider, Fit full waveform, multiplier and visible time range; Play/Stop sound | Waveform controls below waveform, using 28px Lucide buttons; trim commands below canvas; commit/audition in inspector. Separate temporal zoom implementation. |
| Placement artwork picker — `PlacementArtworkPicker.tsx` | Chooses static frame/animation for Sprite tool | Search/filter, collapsible sheet/animation sections, Open Assets | Inspector-local contextual picker. Do not flatten its navigation into the workspace header; no zoom controls to migrate. |
| Emulator — `EmulatorDock.tsx`, `DeviceControls.tsx` | Physical device input buttons/joystick | Play/Pause, Pause next, Stop, Logic step, State step, dock/float, drag/resize | Emulator-owned header and panel. Not a canvas palette; runtime controls stay here. |
| Project/tree/inspector/Settings | Global navigation, document actions, selection properties | Panel reopen/collapse; inspector Properties/Debug; multi-trigger selection; settings | These are not additional workspaces. Preserve on-panel collapse ownership and the reserved reopen controls. |

Map object duplicate/delete and Scene/object configuration stay contextual. Direct
socket, arrow, line-bend and resize interactions stay on their existing objects;
this pass is not permission to replace them with toolbar forms.

## Zoom audit: share the controls, retain the viewport adapter

| Target | Current behaviour | Proposed shared treatment |
| --- | --- | --- |
| Scene flow | React Flow, 25–300%; percentage resets to 100%; Fit nodes | Existing gestures/range retained; use new icons and common placement |
| Logic / expanded flow | React Flow, 25–800%; percentage reset; Fit graph | Same visual group, own viewport adapter; preserve zoom-dependent editing detail |
| Scene placement | 25–800%; 25 percentage-point buttons; centre reset; Fit 168×144 display with reserved space | Keep pixel/placement semantics and anchor; recompute Fit's usable area if controls become docked |
| Map | Viewport buttons/pinch/wheel; percentage reset; Fit map; pinch clamp 6.25–800% | Preserve existing range/gesture policy in this pass; review differences separately, not silently normalize them |
| Artwork/import | `sheetZoomStep`, 25–800% in quarter-scale levels; static readout | Add consistent reset UI only with a defined scroll/anchor behaviour. Define Fit before adding it. |
| Animation library | Same levels, but scales 64px preview cards | Label as preview size in accessible help. Do not pretend this is an authored-pixel canvas. Fit has no clear current meaning. |
| Map tile picker | Integer scale 1–8 | Local copy of the same styled controls, explicitly labelled Tile picker zoom |
| Audio waveform | 1–16× temporal magnification; buttons halve/double; pointer-anchored wheel; slider; Fit full duration | Use common zoom/Fit artwork and target sizes; retain temporal units, slider and whole-clip Fit semantics |
| Fonts / Audio library | No existing zoom target | Omit zoom |

Fit and 100% are different commands. Fit must name its subject and not move source
objects. For an artwork library, decide whether Fit means cards per available width
or selected sheet; do not implement an ambiguous library-wide Fit by analogy.
No new Hand/pan tool is assumed. Pointer/touch pan discovery is a separate decision.

## Author correction: independent visibility and object appearance

The singular visibility control in the earlier specimen was misleading. Preserve
independent visibility for BG1, BG2 and Collision, and add a direct visibility
button alongside the Objects layer selector. Selecting a layer and toggling its
visibility are separate actions; an eye toggle must not change the editing context.
Camera visibility stays attached to Camera, rather than becoming one global eye.
Grid retains its own view toggle. Keep these in the same single control strip.

Group the Objects selector, its visibility button and object_boxes appearance
button together as one contiguous strip group. Do not put object appearance
controls in a distant general View group. Controls belonging to the same item
stay adjacent; this ownership rule also governs camera/grid appearance controls.

The supplied object_boxes.png opens object display options (Artwork, Bounding
boxes, Labels, box colour/thickness). These options are separate from the Objects
layer's overall visibility button. Remove the duplicate Show objects option from
that appearance menu when implementing the direct Objects visibility control.

Collision's palette has Paint, Fill and Erase only; Select is not relevant there.
Entering Collision activates Paint if the previous tool is unavailable, without
performing any paint operation until a deliberate canvas gesture. Tile/Object
contexts keep Select as appropriate. This supersedes the earlier blanket Select
rule and the initial specimen's omission of per-layer visibility.

## Author direction: Camera is a workspace control

The author classifies Camera as a Map workspace control. It is not a layer-specific
placement tool: the map view always has a camera/view frame. Remove Camera from
the Map palette and keep its controls in the main strip, available independently
of BG1/BG2/Collision/Objects editing context.

Distinguish three operations:
- Camera: select/reveal camera properties in the inspector and its existing direct
  controls on the map. Treat this as control/selection context, not object creation.
- Show camera: toggle the editor's camera-frame overlay without changing source.
- Live map: show runtime positions/camera evidence; keep its existing runtime scope.

Camera position, follow target and clamp remain actual authored configuration in
the inspector. The viewport used to browse a map remains separate from the authored
runtime camera; ordinary panning/zooming must not rewrite it. Showing or selecting
a camera must not generate a new camera, object, binding or Scene attachment.
For unattached map assets, keep truthful view-camera presentation and existing
Scene-dependent configuration eligibility; no new persisted camera schema or
implicit runtime configuration is authorized by this layout decision.

The specimen places Camera in the strip, separate from Show camera and Live map.
Clicking Camera reveals its properties without changing the active editing layer.

## Author direction: contextual Map palette

The Map palette is dynamic, driven by the active editing layer/mode. Do not show
irrelevant tools merely to keep the palette identical across contexts.

| Active context | Relevant contextual tools | Hidden tools |
| --- | --- | --- |
| BG1 / BG2 tile editing | Paint tile, Fill, Erase | Objects creation tool |
| Collision editing | Paint collision, Fill collision, Erase collision | Select; Objects creation tool |
| Objects | Objects placement | Tile/collision Paint, Fill, Erase |

Select is available for tile and object contexts; Collision omits it. Camera is a Map workspace control,
not a palette tool; the camera direction below supersedes the earlier shared-tool
proposal.
Changing context must not create/delete objects, paint tiles, alter collision,
rewrite camera configuration, discard unfinished work or start preview. Retain
useful per-context brush/selection settings. If the current tool is unavailable
in the new context, return to Select (Paint for Collision); never reinterpret an in-progress gesture as another
authoring operation. Clicking Objects placement activates the Objects context,
consistent with the current live Map interaction.

Acceptance: switching BG1/BG2/Collision/Objects updates the palette immediately;
Objects placement switches context; irrelevant tools are absent from mouse,
keyboard and touch interaction; layout remains stable with the same left rail.

## Sheet organization proposal

The author wants sheet organization to avoid searching character sheets while
making maps. Keep artwork kinds (Sprite sheets, Sprites, Screen artwork) separate
from optional author-defined sheet categories (for example Characters, Terrain,
Props, UI). The specimen proposes a compact Sheet category filter in the existing
strip and the same category vocabulary in Map's sheet picker. Filter selections
are local to each view; category definitions/membership would be shared project
editor metadata, with normal history and explicit Save, not inferred from size.
Assignment and category-management interactions still need agreement before live
implementation. Keep All sheets and Uncategorized so older imports remain findable.
Supplied spritesheet.png and screen_artworks.png fill the previously identified
artwork gaps; sprite.png already exists. These icons are now used in the specimen.

## Author correction: preserve title-bar navigation

Scene flow, Logic, Scene UI, Map and Assets retain their existing icon navigation
in the application title bar. Do not add a separate workspace-navigation row.
The proposed workspace control strip below it contains only controls for the
active workspace. The specimen's earlier text-navigation row was an error,
not a proposal the author approved.

## Author correction: conserve vertical editing space

Map layers and Assets type/category controls must use available horizontal space
in the main strip. Do not introduce a permanent second row while the first is
largely empty. Keep zoom at the right; use compact context selectors and View
disclosures when width is genuinely constrained. This supersedes the optional
second-row proposals below. Assets keeps its labelled category tabs at desktop
width. Supplied view_background.png, snap_to_grid.png and refresh.png replace
the provisional controls in the specimen. This remains a planning pass.

## Author correction: Logic layer priority

The Logic top strip is primarily for layer tabs, with zoom at the right.
Return to source is conditional navigation after following a Go to Scene link;
it must not permanently reserve this space. Follow execution is debugging-related
and must not displace layer navigation. The first specimen incorrectly promoted
these secondary controls into the main strip; that arrangement is withdrawn.

## Recommended layout for review

Use **content-fitted floating panels** at the top and left. They stay in screen
space when content pans, scrolls or zooms, but do not occupy solid full-width or
full-height bars. Canvas remains available outside each actual panel.

| Top strip, from left to right | Main content | Inspector |
| --- | --- | --- |
| Workspace context; workspace actions/view controls; flexible gap; zoom group | Palette rail at left where relevant; editing surface fills remaining space | Selected tool/item properties and local previews |
| Layers, asset types and categories share the main strip | Canvas itself contains authored material and direct handles | Local Apply/Create/Delete and draft cancellation |

1. The left palette keeps a single predictable order: Select, then workspace tools.
   It is owned by workspace chrome, not by a panning/scrolled content element.
2. Type selectors, import and viewing controls remain together in Assets, preserving
   the arrangement just requested by the author. Category tabs stay labelled.
3. View toggles live before zoom, in stable semantic groups. Use the same ordering
   for common controls (for example Colour/Dither, Grid) wherever they appear.
4. Zoom is the rightmost group: Out, percentage/reset where meaningful, In, Fit
   where defined. Keep it visible rather than relegating it to an overflow menu.
5. Keep Map layers and Assets categories in the main strip. Use compact controls
   when width is constrained instead of adding a permanent second row.
6. At narrow widths, keep primary context and zoom reachable; use a labelled View
   disclosure for secondary appearance settings and horizontal context scrolling.
   Exact breakpoints and minimum viewport size need specimen review.
7. Secondary view settings stay on their owning control (Grid with grid settings;
   Camera visibility with camera display settings). Keep source Camera properties
   in the inspector. Do not overload one button to perform both jobs.
8. Main buttons should share a proposed 48px hit-target token, existing icon artwork
   and selection language. Compound controls and text tabs get suitable width;
   icon optical sizing is independent of the hit target. Existing Map 76×56 groups,
   layer 32×36 buttons and waveform 28px buttons need explicit migration decisions.

This is a proposed placement system, not an approved new skin. Preserve existing
panel-divider/theme/selection semantics and use gaps between semantic groups.
Do not replace all contextual text commands with icons just because icons exist.

## Do-not-unify list

- Camera editing tool vs camera-overlay visibility vs Live map.
- Active Map layer vs hide/show layer vs authoring a layer/object property.
- Logic layer navigation/Follow execution vs emulator playback/step controls.
- Scene View background vs authored Game background or map attachment.
- Colour/Dither viewing vs source conversion Method, Output scale or palette.
- Canvas zoom vs tile-picker zoom vs waveform temporal zoom vs preview-card size.
- Draft animation Play/Pause vs game/emulator Play/Pause vs sound audition.
- Select vs Create/Import; direct placement tools vs inspector configuration.
- Entry-thumbnail refresh vs Run/Build or automatic runtime restart.
- Map runtime bands vs Scene's existing front-to-back Layers panel.

## Icon and artwork audit

| Status | Artwork / action |
| --- | --- |
| Supplied and in browser tool icons | zoom_in, zoom_out; colour/dither; grid; camera; map_live; layers/layer_1/layer_2; collisions; visibility eyes; three import icons; asset types; existing palettes |
| Supplied at root, not yet wired in browser tool-icon directory | `spritesheet.png`; `screen_artworks.png`; `zoom_fit.png`; `edit.png`; `view_background.png`; `snap_to_grid.png`; `refresh.png`; `row_icon.png`, `column_icon.png`. The latter two are contextual grouping controls, not automatically toolbar controls. |
| Existing aliases, not missing art | select/map-select = move-select; map = maps; paint = paint-tile; fill = paint-bucket; erase = erase-tile; machine = machines; flow = flowchart; exit = go_to_scene. Verified by identical-file hashes. |
| Needs a semantic decision before art | Follow execution; back-to-Logic/source navigation; comparison mode. Existing text/Lucide controls may be retained pending review. |
| Existing standard UI symbols | Expand/disclosure, add/remove/close, playback/stop/steps, search. Decide which merit supplied custom artwork; do not make custom art a blocker for consistent placement. |
| Only if approved as new functionality | Explicit Hand/pan tool or new Fit variants; these have no approved new button in this pass. |

Use a semantic icon mapping so internal filename aliases do not propagate into
components. Keep toolbar artwork separate from executable action icons and device
input artwork. Create missing art after agreeing meaning and size, with an icon
sheet reviewed in light/dark and disabled/selected states. No artwork generation
has been performed in this planning pass.

## Implementation proposal, after design agreement

1. Review the layout on four representative specimens: Logic with a selected
   expanded flow and return navigation; Map with layers/appearance controls; Assets
   in library and PNG comparison-import states; Audio with a trimmed/zoomed waveform.
   Include Scene flow and Scene placement as simpler cross-checks, plus Fonts.
2. Agree top-strip placement, palette rail, control ordering, responsive behaviour,
   zoom semantics and icon list. Record accepted decisions in the visual system;
   do not overwrite it with this unapproved proposal.
3. Add shared chrome/button/group/zoom presentation components and tokens. Viewport
   adapters remain workspace-owned. Chrome components must not call backend RPCs,
   change source, stop preview or capture canvas gestures.
4. Migrate Scene flow and Logic zoom first: they already have matching behaviour.
   Keep the rest of the graph rendering untouched.
5. Migrate Scene placement and Map, including Fit bounds, panel reopen clearance,
   layer/context row, and preservation of tool state and view preferences.
6. Migrate Assets and import controls, then local tile-picker and waveform controls.
   Check Fonts/Audio/animation contexts for empty or misleading groups.
7. Remove superseded controls and positioning CSS only after every route is
   accounted for. Leave no invisible duplicate controls or legacy shortcut logic.

Each slice should be reviewable without moving unrelated authoring properties.
Pure presentation changes do not change runtime/package semantics, project data,
Save behaviour or source history. Keep existing permitted preview lifecycles.

## Acceptance and evidence required

- Every route/submode in the inventory has an owner and a visible-control capture.
  Capture actual mounted UI in light/dark, wide/narrow desktop and representative
  tablet sizes, including closed project/inspector panels. Use disposable fixtures.
- Zoom controls have one presentation, order, hit-target language and accessible
  naming scheme. Range, anchor and Fit subject remain correct for their target.
- Wheel/pinch/pan and direct mouse/touch gestures still work. Interacting with any
  toolbar or its disclosure never also paints, places, selects or pans the canvas.
- Context rows do not overlap palettes, return navigation, reopen buttons, the
  inspector or the editing surface. Long layer names and many tabs remain usable.
- Selection, active tool, draft imports and camera/zoom survive workspace switches
  according to existing preference/session rules; no accidental source/history work.
- View controls do not trigger project mutation, Save, Build, Run or emulator stop.
  Explicit import/commit/property actions retain their actual authoring effects;
  thumbnail refresh retains its explicit derived-preview work.
- Animation previews stop offscreen/hidden/in background; audio audition stops on
  teardown; refactoring chrome adds no duplicate observers, timers or event listeners.
- Preserve existing authoring/regression coverage, with focused interaction tests
  for chrome hit regions, zoom adapters and responsive overflow where changed.
- Author reviews the specimens before migration is considered approved. Automated
  browser evidence does not establish subjective visual or tablet acceptance.

## Decisions to settle before implementation

1. **Accepted, corrected:** fitted floating top controls + fitted floating left palette. The remaining
   decisions below are not implied by this acceptance.
2. **Corrected by the author:** Map layers and Assets type/category navigation
   share the main strip. Do not add a permanent second row.
3. Keep local zoom attached to embedded tile/waveform surfaces?
   Recommendation: yes, with shared appearance and explicit target labels.
4. Which library Fit operations should exist? Recommendation: omit undefined Fit
   commands in the first migration; retain currently supported ones.
5. Which standard UI symbols need custom artwork? Recommendation: review a concrete
   icon sheet after layout/semantics approval; reuse already supplied Fit artwork.
