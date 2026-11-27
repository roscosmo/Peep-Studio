# Flow author testing

Unchecked means author verification is still pending, even where automated
checks pass. Reported defects stay open until the author confirms the correction.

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

- [ ] **Passing-value label** — the Found value label stays beside its purple
  route, with a short pointer to that line. Drag the label along the route or
  to its other side. Check Escape cancellation, undo/redo and Save/reopen.

- [ ] **Internal line layout and data visibility** — drag line sections to
  reposition them; verify labels stay clear of nodes. Data-carrying paths and
  arrows should be purple throughout. Check undo/redo and Save/reopen.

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
- [ ] Drag to the boundary to create an exit; move, rename and remove it.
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
