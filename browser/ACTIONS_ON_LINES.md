# Actions belong to lines — 27 November 2026

The author reported that internal actions had become independently wired
input/output nodes. That presentation was wrong. Actions now appear as diamonds
on the transition path, with no action sockets or separate action arrows.

The renderer groups each action sequence onto one routed line. It emits one
final direction arrow and draws the existing action records in execution order
along that line. Moving or bending the line carries its diamonds. Shared tails
have one junction and one action sequence, rather than repeated diamonds on
each incoming branch. A shared junction does not move when its action slides.

Drag an action along the same execution slot to adjust its layout without any
semantic edit, writer claim, Build, preview reset or thumbnail request. Drag
past another action to reorder; drag to another line to transfer. Drop on blank
workspace, including blank space inside the flowchart, to stage it with its
configuration preserved. Removal rejoins the previous path. Reconnection uses
the line's final arrow and retains its action sequence; disconnecting the line
preserves detached work. Genuine joins can target an existing line rather than
an action socket.

This is editor ownership and presentation. The public API still receives its
existing action records and next references. No runtime semantics, API fields,
shared-tail duplication, implicit wiring or generated State is introduced.
Existing callable/reusable source is preserved.

Tests cover action centres on actual rendered paths, no action port controls,
insertion/staging, layout-only sliding with stable identity, ordering, deletion,
history, Save/reopen, shared-tail execution, line routing/data colour and final
arrow interaction. Fresh projects and objects are created through normal GUI
controls. Captures/reports: `dist-test/browser/staged-actions/` and
`dist-test/browser/condition-joins/`. Author acceptance and tablet/long-session
qualification remain pending.

Passing runs: 30 model/SVG checks, 18 fresh-project flow GUI checks, 12 staged-
action GUI checks and the aggregate browser regression suite. The GUI includes
two actions on one line with one terminal arrow, drag reordering, same-slot
movement with zero runtime work, deletion and history. Production build passes.

## Flow action scale correction

Flow-origin staged actions now keep the flow drawing scale, including when
placed through the Flow palette on blank workspace and when undocked or reopened.
Their existing saved context carries this ownership. Drop centres account for
the smaller face so undocking does not jump by the State-sized offset.
The insertion preview uses the target flow diamond's dimensions, with explicit
SVG width/height, and scales with the canvas. State faces, State preview sizing
and State placement behaviour are unchanged.

The GUI test measures actual docked/undocked/preview bounds at the same zoom,
checks the original State face dimensions and verifies the flow-to-State size
ratio after fresh Save/reopen. Inspected captures:
`staged-actions/08-flow-sized-preview.png` and
`staged-actions/05-internal-action-staged-again.png` under `dist-test/browser/`.
The extended 13-check GUI journey passes, including physical size comparisons
and fresh reopen. The 30 model/SVG checks and production build also pass.


## Undocked action reinsertion — 27 November 2026

Reinsertion incorrectly checked every flow against typed-callable admission,
although ordinary responses admit actions such as Send event and Send to found
object. Palette availability and reinsertion now share the actual destination
context: ordinary response, shared behaviour, or explicit callable flow. This
retains target validation. A flow draft's saved drawing context describes editor
provenance; it does not force callable execution semantics. Its inspector also
uses the ordinary response adapter.

Flow-origin staged actions render above flow panels. After an accepted or
rejected drop, the drawing resynchronizes with the latest saved editor state.
Rejected edits preserve configuration and restore the staged action's position;
no node is hidden behind the chart. State action sizing and placement are unchanged.

Verification: 31 model/SVG checks, 14 fresh-project staged-action GUI checks,
and 48 actual packaged-worker checks pass. GUI coverage includes repeated
undocking/reinsertion, undo/redo, Save/reopen, topmost hit testing inside the flow
panel, and an injected backend rejection followed by a successful retry.
Inspected captures are `staged-actions/09-staged-above-flow-panel.png` and
`staged-actions/10-rejected-drop-recovered.png` under `dist-test/browser/`.
Worker tests execute both an ordinary Send event receiver and a captured-object
Send input with a typed Amount payload, before and after detach/save/reinsert.
The current ordinary Find/join/send fixture also builds. This supersedes its
previous recorded transport-limit result for this fixture; it does not qualify
all projects or installed hardware. Author acceptance remains pending in
FLOW_AUTHOR_CHECKLIST.md.

## Outer State line dragging — 28 November 2026

The invisible SVG path used to position action diamonds inherited the edge's
stroke hit testing. It intercepted clicks on the visible rail centre, covering
the section-drag target. That geometry-only path now ignores pointer input.
The baseline hit trace records this obstruction; moving slightly off centre
could already start a held drag through the test's State block. This does not
establish a physical node-collision rule or fully reproduce the author's layout.
The baseline also confirms that Escape incorrectly committed a moved rail.

A section drag now owns its pointer on the stable canvas after the movement
threshold, with capture-phase listeners as a fallback. Passing over States and
action overlays cannot take over the gesture. Escape, pointer cancellation,
focus loss and lost capture restore the original route without history. Capture
starts only after movement so ordinary clicks and double-click bend insertion
retain their existing targets. Action overlays ignore pointer input during the
owned rail gesture; their normal editing returns when it ends. Machine-content
measurement waits until release instead of rebuilding bounds for each preview.
No routing policy, action order, wiring, visual controls or runtime API changes.

The disposable GUI regression starts with New, places a Rectangle, authors an A
self-transition and configures two actions through their normal inspectors. It
places two other States, starts at the actual visible rail centre, verifies a
carried action crosses a State face, and continues beyond the block. Assertions
cover fixed node positions, retained action configuration/order, one layout edit,
zero semantic/Build/preview-reset/thumbnail requests, no bounds changes during
the held drag, history, all four cancellation paths, a subsequent gesture,
double-click bend insertion and fresh-worker archive reopen.
The same journey is exercised with both blockers staged and with both explicitly
connected into the same machine.

```powershell
npm run browser:build
node tests/run-browser-route-drag-ui.cjs
$env:STUDIO_TEST_ROUTE_DRAG_CONNECTED = '1'
node tests/run-browser-route-drag-ui.cjs
$env:STUDIO_TEST_ROUTE_DRAG_CONNECTED = $null
```

Evidence: `dist-test/browser/route-drag/baseline/`, `current/` and `connected/`, including hit
targets, pointer/capture traces and held-crossing screenshots. Author verification
of the reported crowded layout, Firefox/touch and long-session performance remain
pending; this targeted correction does not close those issues.

Passing checks: browser production build, 43 model/SVG checks, six dedicated GUI
checks in each of the two fresh-project variants, and eight existing State
transition GUI regressions. No user project was opened or edited.

## Directional patrol-route barrier — 28 November 2026

The author removed the actions and supplied Dungeon.peepproj.zip for diagnosis. The
repository copy reproduces the exact Right clear? / Blocked → Moving left
return in Left-right patrol: its long horizontal section stops at y = −57,
24 px below the bottom output, although the pointer requests about y = −382.
The surrounding States/flows are not collision barriers. Manual reconstruction
was replacing an authored rail to enforce the socket's departure direction.
The previous pointer-handling correction did not resolve this cause.

Manual routes now retain the section's requested coordinate. Endpoint direction
is maintained by inserting short leads and bends outside the measured endpoint
face, rather than clamping the moved section. Manual rendering and Save/reopen
also preserve authored sections instead of deleting them at a self-intersection.
Automatic routing keeps its existing lane choices. Styling, sockets, action
order and gameplay source are unchanged; movement remains one layout history edit.

The exact-project GUI regression first fails against the old production build,
then verifies the upward move above both patrol States/flows, stationary nodes,
unchanged gameplay and other saved routes, zero semantic/Build/preview-reset/
thumbnail work, one-step Undo/Redo and fresh-worker Save/reopen. Seven additional
model tests cover endpoint crossings, reflections/rotations, repeated rendering,
bend editing and persistence. The author confirmed that the reported patrol
transition works on 28 November. This confirms that correction, not every route
arrangement or broader touch/long-session qualification.

Evidence: `dist-test/browser/patrol-route/baseline/` and `fixed/`. The authorized
ZIP copy stays at `dist-test/browser/patrol-route/input-Dungeon.zip`; the original
external archive is never edited. The diagnostic runner requires that local copy:

```powershell
node tests/run-browser-patrol-route-ui.cjs
npm run test:browser:conditions-model
```

Passing verification: production browser build, 50 model/SVG checks, three
exact-project GUI checks, six fresh-project outer-drag checks and the existing
23-check condition/flow GUI regression. The original and repository-copy ZIP
SHA-256 values remain `80c73f34bf582fbdd118217ce31de99f2dea7ac40844fe62874b35c94d8b465b`.
