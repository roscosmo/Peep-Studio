# Internal line layout and data visibility

Author correction, 26 November 2026: the small purple accent was too easy to
miss, labels could sit underneath node faces, and inner routes lacked the
outer graph's direct section editing.

- Drag a line section to reposition it. Double-click a section to add a bend,
  using the same routing helpers and gestures as outer transitions.
- Arrows still reconnect the graph. Line-body movement changes only layout.
  Escape, pointer cancellation or focus loss restores the original route.
- Authored routes are saved in the existing validated wire-layout metadata,
  scoped to the flowchart and edge identity. They follow endpoint movement
  and are retained by explicit Save/reopen and layout undo/redo.
- A data-carrying path is purple throughout, including its arrow, joins where
  data is common to all incoming paths, and crossing bridges. Execution-only
  paths stay blue. This supersedes the earlier short-purple-accent treatment.
- Value/type labels stay beside their own route, with a short pointer to the
  attachment. Drag a label along that route or across it to choose its side.
  Automatic placement considers nodes, actions, boundary labels and other lines;
  it never searches unrelated blank space. Labels follow route edits and retain
  the full origin description on hover. No new inspector controls,
  sockets or permanent unconnected stubs are added.

Model/SVG checks cover authored-route precedence, endpoint/source preservation,
label clearance and complete route/arrow/bridge colour. The fresh-project GUI
journey drags an actual Found path, verifies its native source stays identical,
checks undo/redo and Save/reopen, compares the visible line/arrow colours and
checks that the data label does not overlap any node. The semantic, Build,
preview-reset and thumbnail counters remain unchanged by the route edit.

Passing focused runs: 27 model/SVG checks, 18 fresh-project flow GUI checks,
nine arrow/boundary GUI checks and 11 staged-action GUI checks. Production
build passes. The inspected captures include the actual dragged route after
fresh Save/reopen, rather than a prepared visual specimen.

Captures inspected in light and dark modes:
`dist-test/browser/flow-overhaul/02-found-object-data-dark.png` and
`05-editable-purple-data-line.png`. Author acceptance remains pending.
Existing Build/hardware and long-session/tablet limitations are unchanged.


## Action ownership correction

Internal action sequences now live on one routed line. They have no independent ports or per-action arrows; route editing carries their diamonds. Shared tails remain single-copy after their junction. See ACTIONS_ON_LINES.md for insertion, ordering, staging and history evidence.


## Passing-value label correction — 27 November 2026

The previous free-space search could put Found beside Nothing found. Its SVG
also disabled pointer interaction. Labels now attach by route fraction and side,
with a short themed pointer. Dragging updates existing Studio flow-point metadata;
it does not publish source, rebuild, reset preview or request framebuffers.
Escape, pointer cancellation and focus loss discard the drag. History and explicit
Save/reopen retain the attachment. No new inspector or runtime fields are needed.
Author verification remains pending in FLOW_AUTHOR_CHECKLIST.md.


Verified: production build, 32 model/SVG checks and 19 fresh-project GUI checks
(10 condition/join plus 9 overhaul checks) pass. The label journey uses real
pointer dragging, Escape cancellation, undo/redo and explicit archive Save/fresh
reopen. It compares native source and semantic/Build/preview-reset/thumbnail
counters before and after the label edit. Inspected captures:
`dist-test/browser/flow-overhaul/02-found-object-data-dark.png` and
`06-draggable-attached-data-label.png`. Layout keys use the existing archive-safe
identifier rules and are preserved by layout ownership checks and pruning.
