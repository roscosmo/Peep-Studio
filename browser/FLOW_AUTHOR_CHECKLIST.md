# Flow author testing

Unchecked means author verification is still pending, even where automated
checks pass. Reported defects stay open until the author confirms the correction.

- [ ] **Crossings and flow boundary colours** — cross State routes, Scene links
  and internal flow lines. Each unconnected crossing should have a clear jump;
  actual joins retain their dot. Select either path, zoom and switch themes:
  the jumping path must stay consistent, including purple data lines. Flow
  entries are green and exits red, pale when unwired. Connect, disconnect,
  undo/redo and Save/reopen; no invented self-transition should appear for a
  response that simply finishes. [Automated evidence](GRAPH_STYLE.md).

- [ ] **Crash diagnostics** — after reopening Studio, Settings can export the
  previous session checkpoint before opening a project. This preserves timings,
  not unsaved project work. Automated crash/reload/export passes; author review pending.

- [ ] **History artwork retention** — save and refresh to load the corrected
  history implementation. Normal layout edits should preserve artwork and complete
  undo/redo without copying every original image into each step. Automated model
  and real PNG/pointer/history/reopen tests pass; author verification pending.

- [ ] **Long-session performance — author verification pending**: preview ran for a while, then
  Firefox remained laggy after Stop. The 10 GB attribution was corrected to the
  power profiler; the confirmed problem is age-dependent lag across workspaces. Short/accelerated
  Electron tests do not reproduce it. Do not treat this as fixed or line-specific.

- [ ] **Undock and reinsert** — drag a configured action off its flow line,
  then onto the line again. Its settings must survive. Try blank space inside
  the chart: the staged action must stay visible and draggable. Repeat after
  undo/redo and explicit Save/reopen.

- [ ] **Flow action scale** — an action placed from the Flow palette stays the
  same size when undocked, staged and reopened. The insertion circle should
  match the flow diamond. State palette/action sizes should be unchanged.

- [ ] **Actions live on lines** — diamonds have no independent input/output
  sockets. Slide an action along its line, reorder two actions, drag one off to
  stage, then reinsert it. Check deletion, undo/redo and Save/reopen. Moving a
  line should carry its actions; its final arrow should retain the sequence.

- [x] **Patrol return moves upward — author confirmed 28 November** — Right
  clear? / Blocked → Moving left now moves beyond the surrounding States and
  flows. The exact archive test also passes one-step Undo/Redo and fresh
  Save/reopen without gameplay changes. This confirms the reported directional
  barrier; other arrangements, attached-action editing and touch retain their
  separate author checks. [Evidence](ACTIONS_ON_LINES.md#directional-patrol-route-barrier--28-november-2026).

- [ ] **Passing-value label** — a compact label appears only for the selected
  transition; selecting a node, another line or blank canvas hides it. Purple
  data routing remains visible. Drag the label along the route, to either side
  and farther away; its pointer stays attached. Check Escape cancellation,
  undo/redo and Save/reopen, including older saved label positions.

- [ ] **Internal line layout and data visibility** — drag line sections to
  reposition them; verify labels stay clear of nodes. Data-carrying paths and
  arrows should be purple throughout. Check undo/redo and Save/reopen.

- [ ] **Drag to straighten** — add a detour, then drag its section close to the
  adjoining parallel section. Check the straightened preview, continue past it
  without getting stuck, then return and release to remove the corners. Repeat
  on outer transitions with actions and inside a flow. Check cancellation,
  one-step undo/redo and Save/Download/reopen; other bends and connections must
  stay intact.

- [ ] **Ordinary flowchart ownership** — new charts belong only to their response.
  For an existing single-response chart, select its box and choose **Use only
  in this response**; verify undo/redo. Shared definitions remain unchanged.
- [ ] **Find object: current facing** — ready for ordinary-response preview
  retest after conversion. Worker execution follows a live turn. The current
  ordinary Find/join/send fixture also builds. Reusable callable Facing retains
  the separate API159 expansion defect.
- [ ] Create a Flowchart, then place a Condition inside it.
- [ ] Configure Variable, Cell clear, Property and Find object before wiring.
- [ ] Changing check type preserves position and existing branch connections.
- [ ] Place/configure actions, then drag them onto a line.
- [ ] Drag arrows to connect, retarget and disconnect.
- [ ] **Connection feedback** — hover the actual flow Entry and check sockets,
  then drag Entry → check, check → check and check → exit. The source and valid
  destination socket/check highlight; moving away clears the destination. An
  invalid loop shows error feedback. Release connects to the highlighted target;
  Escape/focus loss cancel. Check light/dark and Undo/Redo.
- [ ] **Individual transition selection/deletion** — select each branch by its
  line or arrow. The inspector identifies that connection and offers Delete
  transition, without whole-flow deletion controls. Delete/Backspace on the
  canvas targets the selected connection too. Check separate Found/Nothing
  found exits, shared tails, last-link staging, undo/redo and Save/reopen.
- [ ] **State transition selection/deletion** — select individual State lines
  and arrows; Delete transition/Delete/Backspace must preserve the trigger and
  sibling outputs, including two outputs connected to the same State. Check
  plain State connections, last-link staging, flow input reattachment, unfinished
  Go to Scene links, history and Save/reopen. [Evidence](STATE_TRANSITIONS.md).
- [ ] **Project Download after line editing** — move a custom flow-output line,
  its actions and its destination arrow, then Save and Download. The ZIP must
  reopen with the exact layout and unfinished work intact. Repeat for configured
  and unfinished Go to Scene lines; these editor keys must never become a
  project-readiness blocker. [Evidence](STATE_TRANSITIONS.md).
- [ ] Drag to the boundary to create an exit; move, rename and remove it.
  Moving one exit too close to another should retain its previous position,
  with only a brief status-bar message. No persistent or zoomed warning should
  cover the chart; Escape or the next interaction clears the message. Check
  the next valid move, undo/redo and Save/reopen.
- [ ] Join branches into one shared action and verify it executes once.
- [ ] Found paths show data cues; Nothing found and uncaptured joins do not.
- [ ] Flow surfaces, nodes and labels are readable in dark and light modes.
- [ ] Delete, undo/redo, Save and reopen preserve the authored result.
- [ ] Moving nodes, panning and zooming stay responsive without project rebuilds.
- [ ] Problems identify the affected Scene/node and what needs fixing.
- [ ] **Find-facing package Build** — retest the authored project. The current
  automated ordinary Find/join/send fixture builds; an earlier populated fixture
  hit a response-program transport limit. Neither is hardware qualification.

Automated evidence and remaining API/context limits: [FLOW_OVERHAUL.md](FLOW_OVERHAUL.md).
Ordinary workflow and conversion instructions: [ORDINARY_FLOWCHARTS.md](ORDINARY_FLOWCHARTS.md).
Tablet interaction and long-session performance remain unqualified.
