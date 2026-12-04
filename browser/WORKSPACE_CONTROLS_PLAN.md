# Workspace controls unification — approved implementation plan

Palette alignment correction (4 December 2026): when no upper-left workspace
controls exist, start the floating palette at the top inset (Scene flow / Scene
UI). Only reserve vertical clearance for a real left panel. With Project closed,
clear its reopen button horizontally rather than adding an empty row.


Object-box visibility also gates labels (4 December 2026): hiding boxes hides
any enabled labels; showing boxes restores labels only when their Labels setting
is enabled. Preserve that setting while hidden and leave object artwork visible.


Approved for execution by the author on 4 December 2026, including the final
floating-panel/top-right View correction. Supersedes pending/paused and docked-bar
wording in WORKSPACE_CONTROLS_AUDIT.md, which retains the source audit and decisions.

## Grouping refinement — 4 December 2026

- Scene UI: Grid and Snap share the right-hand viewing group with background
  and zoom. Snap's grid artwork must not appear stranded in the left panel.
- Map: left Objects selector/eye controls the whole object layer. Object boxes
  moves to the right-hand View group immediately after Camera, with its own
  eye controlling only bounding boxes. Keep box styling/labels in its settings;
  the direct eye replaces the duplicate Bounding boxes checkbox. Hiding boxes
  preserves objects and their artwork; enabling boxes does not reveal a hidden
  object layer. This supersedes the earlier left Objects/appearance grouping.
- Assets: primary modes | contextual subtools/category filter | Import. Use
  visible vertical separators and spacing, without changing established sizes.
  Tabs with no subtools show the one separator before Import where applicable.

Production build and mounted-browser checks pass. Tests exercise independent
visibility on a real map object, right-hand Camera/boxes order, Scene Grid/Snap
ownership and Assets separators in both themes, plus responsive bounds/history.

## Visual correction after author review — 4 December 2026

The author rejected the initial implementation's smaller controls, inconsistent
workspace styling and Objects appearance highlight bleeding into visibility.
The initial automated checkpoint below did not establish visual acceptance.

Restore 44 px artwork throughout workspace controls and palettes. Toolbar icon
buttons use one 56 by 56 px size; palette buttons retain their original 72 by
76 px footprint for artwork and labels. Panel padding and control gaps use one
8 px token. Visibility and disclosure adjuncts retain their smaller artwork,
but share the toolbar's height. Constrained layouts disclose controls without
shrinking their artwork or hit areas. Preserve the agreed floating placement.

Use one neutral/hover/selected/focus treatment across every workspace. Selected
layer styling belongs to its button, never the entire layer/eye/appearance group.
A closed appearance menu is neutral; opening it highlights only its own trigger.
Remove the previous Map-specific sizing overrides rather than layering more
workspace exceptions on them. Nested menu forms retain ordinary form styling.

Verification now checks actual artwork/button dimensions, fitted-panel content
bounds and pointer hit targets in addition to panel-to-panel rectangles. Capture
all workspace routes and every Assets tab in both themes. Exercise Objects
selected with appearance closed/open and independent visibility; verify every
Map layer at intermediate/narrow workspace widths. These checks support review;
they do not replace the author's visual judgment.

## Agreed presentation

- Keep the existing workspace navigation icons in the application title bar.
- Content-fitted floating workspace/context controls anchor top left; viewing
  controls and zoom anchor top right in their own fitted floating panel.
- The fitted floating palette anchors left below the workspace controls. Its
  background ends after its last tool. Neither a full-height rail nor full-width
  opaque control row is allowed; input blocking stays within actual panel bounds.
- Map layers and Assets type/kind/category controls share available horizontal
  space. At constrained widths use compact selectors and View disclosure, not a
  permanent additional row. Preserve local viewport ownership and zoom semantics.
- Use the supplied icons. Retain accessible names, selected/disabled states,
  local theme preferences and panel-reopen clearance.

## Context and ownership

- Logic: layer tabs lead workspace controls; return navigation is conditional;
  Follow execution belongs with debugging settings. Expanded flows share Logic zoom.
- Scene flow: Select/New Scene palette; explicit refresh entry previews is a
  viewing control. Scene placement: existing placement tools; background/Grid
  and Snap are grouped as viewing controls. No Game background/source change.
- Map tile layers: Select/Paint/Fill/Erase; Collision: Paint/Fill/Erase only;
  Objects: Select/Objects. Switch to Select, or Paint for Collision, if necessary.
  A context switch never performs an authoring gesture or discards unfinished work.
- Each Map layer has an independent eye. Objects selector and whole-layer eye
  stay at left. The right-hand Object boxes group follows Camera, with its own
  box-only eye and appearance settings. Overall visibility remains the left eye.
- Camera is not a palette tool. Camera properties, camera overlay visibility and
  camera appearance stay grouped as Map controls independent of the active layer.
  Keep authored camera properties separate from ordinary viewport navigation.
- Assets: Artwork/Animations/Fonts/Audio plus Sprite sheets/Sprites/Screen artwork
  kinds use the shared controls. Imported artwork and animation previews retain
  their behaviour. Fonts and Audio library get no artificial canvas zoom.
- Map tile-picker zoom and waveform temporal zoom remain local, with shared icons
  and control treatment. Conversion scale is not viewport zoom.

## Sheet categories

Use optional author-defined category names per sheet, edited in the sheet
inspector. Provide existing-name suggestions and Characters/Terrain/Props/UI
suggestions, plus All sheets and Uncategorized filters. Do not auto-classify
content, duplicate sheets or reinterpret categories as runtime asset types.
Share category membership with Map's sheet selector; each view remembers its own
filter. Preserve the current map brush even if a different category is filtered.
Store membership as validated project editor metadata, with ordinary local
Undo/Redo and explicit archive Save/reopen. Missing metadata leaves old projects
uncategorized. No runtime RPC, emulator stop or implicit Save for category edits.

## Execution and acceptance

1. Shared floating panel / zoom presentation and supplied artwork.
2. Migrate Scene flow, Logic, Scene placement, Map and Assets; keep the graph,
   runtime semantics, imports and contextual properties intact.
3. Add sheet metadata, inspector assignment and shared filters; preserve history
   and archive roundtrips.
4. Verify mounted controls in representative wide/narrow and light/dark layouts,
   panel collapse, direct mouse interactions, no toolbar-to-canvas event leakage,
   independent eyes, contextual palettes, camera and category workflows.
5. Run production build and focused existing regressions; record actual evidence
   and any remaining qualification separately. No claim of author visual/tablet
   acceptance follows from automated checks alone.

## Implementation checkpoint

Implemented in WorkspaceControls.tsx, with shared panel slots and zoom icons.
Scene flow and Logic use one graph zoom adapter. Scene and Map Fit leave room for
floating panels; graph canvas sizing and stacking remain isolated from overlays.
Map uses contextual palettes, independent layer eyes, adjacent object display
settings and camera controls outside the palette. Assets has supplied artwork-kind
icons and category filters, with category assignment in the inspector. Filters
preserve the current Map brush and label it when outside the chosen category.
Categories validate/prune through Layout, clone/history and explicit archive
roundtrips; generated animation-frame assets inherit their source sheet category.
Fonts/Audio keep meaningful local controls only; PNG comparison viewing is in the
view panel, and waveform/tile-picker zoom remain local with shared artwork.

At constrained workspace widths, View compacts viewing controls and Tools compacts
workspace controls. These are transient overlays, not permanent extra rows.
Escape closes them, workspace changes reset them, and collapsed-panel reopen
buttons retain clearance. Only actual panel bounds block pointer events.

Evidence: tests/browser-workspace-controls.cjs (mounted application routes and
panel layout); tests/browser-workspace-control-details.cjs (contextual Map,
visibility/camera, shared filters, native pointer non-painting, category history
and archive roundtrip, wide/narrow dark captures). Supporting preview lifecycle,
artwork crop and animation authoring regressions remain separate tests.
Screenshots are in dist-test/workspace-controls/. These are automated desktop
browser checks; physical tablet and author visual acceptance are not claimed.

## Final verification — 4 December 2026

- Production browser build, TypeScript and pinned runtime verification pass.
- Mounted application workspace-route checks and detailed control/category checks
  pass, including final fitted-panel styles, native pointer isolation, wide/narrow
  layouts, independent eyes, contextual palettes, category Undo/Redo and archive
  reopen. Captures: dist-test/workspace-controls/.
- The complete built-GUI authoring journey passes all 22 checks: real input-driven
  Scene transitions, running-preview navigation, objectless Map game Build,
  explicit Save/reopen, layout-only changes, history, unfinished-work retention,
  light/dark and fractional browser zoom. Report/captures:
  dist-test/browser/scene-workflow/.
- Animation cell grouping/creation, visibility-aware preview lifecycle, artwork
  kinds and pixel-accurate crop regressions pass. These preserve the preceding
  asset-workspace fixes during control migration.
- The authoring regression now locates icon controls by accessible names and
  verifies destination execution from recorded runtime state. Its obsolete
  Active States popup and unsupported Start-button trigger assumptions were
  updated to the current UI and pinned runtime; no execution semantics changed.

Implementation and automated desktop-browser verification are complete. Save
applied work before refreshing Studio to load the changes. Physical tablet and
final author visual acceptance remain unqualified by these automated checks.

## Visual correction verification

The production build and updated mounted-browser checks pass. Every workspace
and every Assets tab is captured in light/dark themes. Assertions verify 44 px
artwork, the restored palette footprint, consistent toolbar geometry and selected
colours, actual control containment and unobstructed pointer targets. Legacy dark
palette colours were removed after these comparisons exposed their override.
Map layer/appearance/visibility checks pass at 1400, 1100, 1000, 850 and 700 px
window widths, alongside category/history regressions. Objects closed/open
captures: dist-test/workspace-controls/objects-{light,dark}-{closed,open}.png;
small toolbar captures: objects-toolbar-{light,dark}.png. These record the
correction; author visual acceptance is still separate.
