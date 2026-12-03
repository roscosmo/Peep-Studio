# Individual State transitions — 28 November 2026

Deleting a transition disconnects it and leaves its configured actions at their
canvas positions as independent, editable actions. An action can be dragged to
another transition or deleted separately. Incoming junction paths retain their
own actions; the shared continuation remains with the other inputs. Deleting a
shared continuation stages its actions once. Flowchart actions also remain in
place when their transition is deleted. Undo/redo and explicit Save preserve
these edits. Building reports unattached actions instead of silently omitting
them.

## Shared transition sections — 2 December 2026

Drag a transition arrow, or an output socket, onto another transition line in
its machine. Drop before the actions that should be shared. A filled junction
marks the join: branch actions before it remain independent; actions and the
State/Scene destination after it are edited once for every incoming path.
Dragging a previously routed line starts from its exact saved corners and moves only the selected segment. Dragging the line itself moves its segment; the arrow handle previews endpoint
changes using the line rather than a floating connector. Dropping an endpoint or output onto an existing dot attaches it to that junction, including at low zoom. Existing junctions also accept additional incoming connections. Drag an arrow
to a State to reconnect it, or release over blank canvas to cancel without changing the transition.
Escape cancels the gesture. Deleting one incoming transition preserves the
other approaches and the common section. When one incoming path remains, its
shared continuation is folded into that path and the dot disappears. Junctions
move with their machine.

State entrance arrows meet the edge of the rotated corner socket directly.
Multiple arrivals use separate positions and hit areas on the relevant side;
their lines stay orthogonal instead of gaining fixed diagonal fan stubs.

Hovering near a junction reveals its move ring. Drag the ring to move the
junction, its centre to connect the shared outgoing path, or its arrow to choose
the outgoing direction (left, right, up or down). Direction is saved as editor
layout; existing projects without it keep their original right-facing default.
The initial layout spreads incoming paths where possible. Drag an incoming line
near the junction to choose its approach; Studio retains that placement and its
actions, including when the outgoing arrow is turned. The centre can connect to a State, transition line, or
another junction that already has an outgoing path. The target highlights during
the gesture; Escape or a drop on empty canvas cancels it. Dragging a junction
onto another highlights the target and
merges their incoming lines. The target supplies the shared continuation;
different actions previously after the dragged junction are retained on its
incoming paths before they enter the target. Identical shared continuations are
not repeated. Escape cancels a junction drag. Joins must remain in one machine
and cannot create a recursive transition.

Outer joins currently target ending lines (actions leading to a State or Go to
Scene), including named flow outputs. Internal flow outputs can be dropped on
existing internal lines as well as input sockets. No new palette tool is needed.
Joins remain within one machine; recursive continuations are rejected atomically.

Inside a flowchart, joining onto a line keeps its existing route before the
join. Junctions use the same centre, move ring and direction arrow controls;
incoming lines can be positioned independently. Dropping a junction onto
another retains the incoming actions and uses the target continuation. An
empty-space drop cancels the gesture, and deleting a transition leaves its
actions staged. Selected and debug traces continue through junctions. Geometry
is saved as Studio layout and does not add runtime operations.

The editor retains common-section identity in `Layout.transitionJoins` and
publishes the existing public response graphs. Convergence within one response
uses one native tail; separate trigger responses receive their corresponding
public continuation. There are no relay events, generated States or new runtime
semantics. Source locations map published nodes back to common action diamonds.
Successful publication records its final projected form, including action
splitting. Later external source changes are not overwritten by stale metadata.

Focused checks: `node tests/run-transition-joins.cjs` (shared editing, removal,
bindings, custom outputs, loops, archive/history and publication mapping),
`node tests/run-transition-joins-ui.cjs` (actual mouse join and inspector edit,
Undo/Redo, workspace return, download/reopen, worker results and package build).
The protected UI fixture intercepts its archive download in memory and blocks
Electron downloads; it does not open desktop download prompts.
The existing internal-flow UI suite also tests dropping onto a line:
`node tests/run-browser-condition-joins-ui.cjs`. These tests use disposable
projects and muted hidden windows; no user project is changed.

## Save and Download layout correction

Studio's archive validator previously rejected valid `output:`, `scene-ending:`
and `pending-scene:` connection IDs created by the editor. Moving such a line
could therefore block Save and Download with "Invalid transition layout."
Related checks for action positions, endpoint pins and arrow ordering had the
same outdated prefix lists. They now share a safe editor-key shape check,
independent of runtime capabilities or the connection's feature name.

Geometry and configuration remain exact; no line or authored content is deleted
to make the ZIP pass. Finite coordinates, valid fractions/ports and distinct
arrow-order entries remain checked. A malformed record identifies its Scene,
metadata field and connection key. Endpoint pins belong to the response and
target, so a custom flow output is no longer mistaken for a source State and
dropped during reopening or an unrelated edit.

Focused archive checks cover every current edge kind, mixed layouts, history,
repeated Save/reopen and malformed metadata. Run:

```powershell
node tests/run-browser-transition-layout-tests.cjs
node tests/run-browser-layout-download-ui.cjs
```

The download journey starts from New through normal controls, moves a custom
output's route/arrow, configures and slides an action, writes the actual toolbar
download inside the disposable test area, then reopens those bytes in a fresh
worker. Reports and ZIPs are in `dist-test/browser/layout-download/`. Author
verification remains separate.

## Individual connection editing

The outer canvas previously selected a route ID for every line in a response.
Its inspector consequently offered Delete trigger, which removed all connected
branches. Connection selection now carries the specific edge identity to the
contextual inspector. It shows the source, branch and destination, with the same
Delete transition action as an internal flow. Whole-trigger deletion is hidden
for a selected connection. Canvas Delete/Backspace targets that connection too.
No new canvas controls, connector styles or inspector positioning forms are added.

Only the selected approach/ending is disconnected through existing public graph
operations. Other outputs and configured actions retain their identities. Paths
are inspected independently, so deleting the primary output does not hide or
remove other outputs. Shared endings keep their other incoming paths. A loaded
multi-State response can lose one source without deleting its shared response.

Removing the last State-to-flow input stages the complete response and flow in
the existing Logic workspace metadata. Explicitly wiring a State input back to
that staged flow restores its configuration and branches through one normal
transaction. Staged destination States can attach through a flow output; their
last link returns them to staging. Loaded zero-source compatibility responses
are preserved rather than migrated simply by opening or moving the diagram.

An unfinished Go to Scene connection removes only its own saved draft link,
with no public semantic work. Its trigger, draft name and destination settings
remain available. None of these gestures create handlers, replacement States,
relay events or implicit wiring. Save remains explicit; selection is view-only.

Implemented and automated-tested with the pinned API159 worker. Author acceptance
remains pending in FLOW_AUTHOR_CHECKLIST.md. This is not hardware, tablet or
long-session qualification.

Focused commands:

```powershell
npm run browser:build
npm run test:browser:conditions-model
node tests/run-browser-state-transitions-ui.cjs
node tests/run-browser-flow-overhaul-ui.cjs
```

The model suite checks independent primary/custom outputs, shared response ends,
retained action settings, multi-State sources, complete response staging and
reattachment, compatibility preservation and unfinished Go to Scene identity.
The dedicated GUI journey constructs its project from New through normal palette,
inspector and pointer interactions. It checks two outputs to the same State,
inspector and keyboard deletion, exact history, fresh archive reopen, response
reattachment, actual strict Run and entering a newly authored State, plus a plain
State transition and a pending Go to Scene link. Selection and pending-link
deletion assert zero semantic/Build/preview-reset/thumbnail work.

Captures and reports are in `dist-test/browser/state-transitions/`.

Passing final runs: production browser build, 43 model/SVG checks, eight dedicated
fresh-project State GUI checks and the existing 23-check flow/condition GUI
regression. The latter retains shared-action execution, staging, map Find Object,
data/line layout, themes and draggable label history/reopen coverage.
