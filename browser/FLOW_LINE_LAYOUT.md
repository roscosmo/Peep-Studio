# Internal line layout and data visibility

## Drag to straighten — 28 November 2026

Implemented after the author's interaction choice: drag a section close to an
adjoining parallel section of the same line. The shared 8 CSS-pixel tolerance
is converted through the outer zoom or internal SVG scale. The actual path
previews straightening; release removes redundant corners in one layout step.
Continuing past alignment uses the original gesture snapshot, so the section
remains freely draggable. No inspector, palette or corner-delete control was
added. Other connections, distant bends and explicit joins are untouched.

Verified: production build and 58 model/SVG checks pass, including five new
straightening cases and the existing patrol/crossing regressions. The fresh
native-pointer journey passes six existing route-drag checks and five new
outer/internal straightening checks at 75% and 249%. It verifies held previews,
dragging past alignment, action identity/order, zero runtime work, exact
Undo/Redo, Escape, actual project Download and fresh-worker archive reopen.
Inspected captures and report: `dist-test/browser/straighten/`.
Author verification and tablet qualification remain separate.

```powershell
npm run browser:build
npm run test:browser:conditions-model
node tests/run-browser-straighten-ui.cjs
```

## Individual transition selection and deletion — 28 November 2026

Internal line and arrow selection now reaches the application inspector. It
identifies that specific source, branch and destination and offers Delete
transition. Whole-flow and placement deletion controls are absent for a selected
transition. Delete/Backspace works on the selected canvas connection, including
after clicking its arrow; boundary socket clicks still edit the exit.
There is no new canvas button or connection-position form.

Deletion uses the existing public graph projection. It removes that connection,
preserves sibling branches and keeps a shared action tail while another incoming
branch uses it. Its last disconnection stages configured work. The joined
continuation can also be selected independently. History and explicit archive
Save/reopen retain the authored graph. Selection sends no semantic, Build,
preview-reset or thumbnail work. Author acceptance remains pending in
FLOW_AUTHOR_CHECKLIST.md.

Verified: production build, 37 model/SVG checks and 33 fresh-project GUI checks
(10 direct-wire, 11 condition/join and 12 overhaul checks) pass. GUI construction
covers separate True/False exits, the actual map Find Object Nothing found path,
each incoming branch and the common action continuation, inspector and keyboard
deletion, staged last-link content, execution, exact history and fresh reopen.
Captures: `dist-test/browser/condition-joins/02-selected-false-transition.png`
and `dist-test/browser/flow-overhaul/04-selected-nothing-found-transition.png`.
The separate API159 exception when changing a connected condition to Find Object
in a Scene with no map is recorded in OS_REQUESTS.md; no content is generated to
work around it. This is not a hardware or long-session qualification.

## Selected transition labels — 28 November 2026

The author's latest correction supersedes the always-visible Found/Entry labels
and fixed-distance side positioning below. Only the selected internal transition
shows its value/type label. Selecting a node, another line, blank canvas, another
workspace or overview detail hides it; the full data-carrying route stays purple.
The label uses the existing data theme at a smaller flow-local size. Dragging
changes both its route fraction and signed distance, so it can be placed farther
from the line. Its leader follows that distance. Existing side-only saved values
retain their automatic side placement until explicitly moved. Everything remains
layout-only, with cancellation, history and explicit Save/reopen.

Verified: production build, 34 model/SVG checks and 21 fresh-project GUI checks
(10 condition/join plus 11 overhaul checks) pass. Pointer tests select the actual
line, drag its label another 110 screen pixels away and compare the released
position, cancellation, history and fresh archive reopen. Selecting a node,
another line or blank canvas hides it. Source and semantic/Build/preview-reset/
thumbnail counters stay unchanged; selection also leaves framebuffer requests
unchanged. Models cover both sides of horizontal/vertical/diagonal lines and
legacy side-only metadata. The condition GUI setup now waits for the current
Delete artwork control instead of its retired Scene inspector CSS selector.
Captures: `dist-test/browser/flow-overhaul/06-draggable-attached-data-label.png`
and `07-selected-transition-label.png`. Author verification remains pending in
FLOW_AUTHOR_CHECKLIST.md; this does not qualify long-session performance.

Author correction, 26 November 2026: the small purple accent was too easy to
miss, labels could sit underneath node faces, and inner routes lacked the
outer graph's direct section editing.

- Drag a line section to reposition it. Double-click a section to add a bend,
  using the same routing helpers and gestures as outer transitions.
- To remove a detour, drag its section into alignment with the adjoining
  parallel section of that same line. Within 8 screen pixels, the preview
  straightens; release to remove the redundant corners. Continuing past it
  resumes ordinary dragging. This works at both graph scales without joining
  separate transitions or changing execution. Escape/cancellation restores
  the original shape; history and explicit Save retain the released result.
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
