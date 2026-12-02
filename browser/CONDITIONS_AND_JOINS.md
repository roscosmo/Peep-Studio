# Conditions and shared tails — 26 November 2026

Conditions belong inside flowcharts. The outer Logic palette offers Flowchart;
there is no separate Condition shortcut or component type. Select a flowchart,
zoom to its editable detail, then use its internal Condition tool. Configure
its variable and comparison before connecting it. New variable� creates a
variable without leaving the condition. Integer comparisons and Boolean
equality use the existing public API159 semantics.

Unconnected ports show sockets only. No persistent stub line, arrow or hidden
arrow drag target is generated for them. Drag from the socket to begin a wire;
only that active gesture has a temporary line. Actual authored connections keep
their directional, directly draggable arrows.

Inside an expanded flow, Condition also places an independent draft. Its
configuration and links save in the Studio sidecar until flow Entry can reach
it. Reachability includes every structural branch, irrespective of the value
currently selected during execution. Disconnected pre-existing compatibility
source is preserved rather than silently migrated.

Drag either branch onto an existing node's input to share that node and its
following tail. This keeps one source identity; there are no cloned actions,
relay events or hidden States. A filled junction marks the shared approach. Each incoming branch has its own
grabbable arrow, with one arrow on the common leg. Adjacent arrow hit regions
are clipped so a branch cannot steal its neighbour's drag.
Crossing routes use jump bridges and do not acquire a junction. Actions can
also be inserted on the common leg using the existing staged-action drop.

Drag the arrow itself to reconnect a branch to another node. Drop it on blank
workspace to detach. Removing one incoming link keeps the shared tail live;
removing the last stages it with configuration and internal links intact.
There is no contextual Disconnect line button.

Drag an arrow to the flowchart border to create and wire an exit, with a live
preview before release. Drag an exit core to another border position to move
the same exit; drag it away to remove it. Clicking an exit opens its existing
name field. There is no Output tool in the palette. Exit creation and wiring
share one history step; border movement is layout-only. A new exit never reuses
a deleted exit identity or silently reconnects its old caller wiring.

Unused output declarations and caller tails remain editor drafts when their
internal paths are disconnected through existing compatible source. Explicit
exit removal retires the port; its disconnected caller tail is preserved in the
sidecar/history without rendering a ghost wire or silently restoring it to a
new exit. Undo restores the original connection. A flow with no remaining exits
or nodes is saved locally as unfinished work, without manufacturing an output
to satisfy the public schema. An attached call remains truthfully unfinished
until the author reconnects a node/output.

Explicit deletion, undo/redo and Save/reopen use the existing editor/public
transaction history. Escape, pointer cancellation and focus loss cancel a
pending wire before it commits.

Cycles and the published local DAG limits are checked before committing a wire.
A rejected gesture preserves the previous graph and reports a brief message in
the existing screen-space status bar. No warning panel is drawn over the
zoomed chart. The message clears after four seconds, on the next pointer
interaction, Escape, window blur or leaving editing detail. A refused exit
overlap restores its original position without source, layout or history work.
Escape cancels a pending wire. PeepOS remains the authority for expanded
calls, whole-chain budgets, readiness and atomic runtime execution.

Internal paths use the shared routed line painter: blue paths, 8/5 dashes,
the same filled directional arrow and selected treatment, rounded bends and
jump bridges. Linework scales naturally with the flowchart contents, including
its arrows, dashes, bridges and join dots. Do not compensate for the internal
SVG scale: that makes connectors disproportionately chunky at editing zoom. Actual joins have one common approach arrow. Node and socket
positions remain authored layout; no automatic rearrangement is introduced.
Selected flow internals become interactive at 200%, with overview detail fading
beforehand and no geometry change. Layout movement does no runtime work.

## Exit-move warning correction - 28 November 2026

Implemented: gesture feedback uses the existing status bar and cannot scale
with or obstruct the chart. The production build and 53 model/SVG checks pass.
All 12 fresh-project exit-gesture GUI checks pass, including an actual rejected
overlap at 207% and 249%, four-second dismissal, pointer/Escape dismissal,
unchanged source/layout/history/runtime counters and the next valid move with
Undo/Redo and Save/reopen. Inspected capture:
`dist-test/browser/flow-wire-gestures/06-exit-collision-closer-zoom.png`.
Author verification remains pending in FLOW_AUTHOR_CHECKLIST.md.

## Evidence

- Implemented: ordinary embedded-flow variable conditions, staged internal
  fragments, real joins, shared connector rendering and complete node editing
  lifecycle described above.
- Automated model checks: nine, covering detached configuration, first/last
  connection ownership, compatibility preservation, caller-tail restoration,
  shared identity, common-leg insertion/removal, local limits and deferred typed writer claims.
  A separate SVG check verifies shared arrow/dash/bridge dimensions across both drawing scales and theme contexts.
- Packaged API159 worker: 25 checks. Both Integer and Boolean branch outcomes
  execute distinct branch actions followed by one shared tail. An unconfigured
  condition also connects and saves before variable selection; strict Run reports
  its unfinished configuration. Public history,
  unfinished archive persistence, explicit map-backed Build and deterministic
  fresh-worker rebuild pass.
- Fresh-project GUI: ten checks covering flowchart-first condition placement and inline variable creation,
  configuration before attachment, real mouse joins, actual framebuffer
  execution, first/last detach and reconnect, deletion/history/reopen, loop
  rejection, Escape cancellation, Boolean controls, dark mode and fractional
  zoom are exercised through the built interface. Captures and the exact check
  list are in `dist-test/browser/condition-joins/`.
- Existing aggregate browser regression and the 11-check staged-action GUI
  journey pass. The latter includes real expanded-flow insertion and detachment.
- Fresh blank-flow direct-gesture GUI: eight checks cover visible arrows, removal
  of the context/palette buttons, direct detachment, empty-flow history/reopen,
  boundary preview and cancellation, atomic creation, click-to-rename,
  layout-only exit movement, fresh identities and retargeting to a staged node.
  Captures/report: `dist-test/browser/flow-wire-gestures/`.
- Author verification is pending. These desktop checks do not qualify tablet
  gestures or long-session performance.

## Scope still to qualify

The new staging layer handles embedded definitions; the ordinary-machine GUI
is the qualified journey. Reusable-behaviour containers use the same projection
helper, but their full condition/join authoring journey is not claimed tested.
Project-linked shared definitions, actor-output authoring, richer target/cell/
property condition creation, queued sends and failing-chain rollback need
their own GUI acceptance slices. Existing source remains visible/preserved.

Per-section bend editing inside flowcharts is not added by this increment;
internal routes respond to authored node/socket positions. Variable declaration
deletion is a separate existing lifecycle gap, not a new deletion capability.
Non-map strict preview passes; current HW6 terminal-order Build still requires
explicitly authored map Scenes. Tests attach a map only in the explicit Build
part; Studio never adds one to satisfy readiness.

Run:

```powershell
npm run test:browser:conditions-model
npm run test:browser:conditions-worker
npm run test:browser:conditions
npm run test:browser:flow-wires
npm run test:browser:staged-actions
npm run test:browser
```


## Flow overhaul follow-through — 26 November 2026

See FLOW_OVERHAUL.md for the current consolidated Condition inspector, staged Cell/Property references, typed data cues and dark/light tokens. These supersede the richer-condition creation gap and implicit pass-through descriptions above. Normal UI-created flowcharts now start without nodes, outputs or Entry wiring. Direct-arrow GUI coverage now includes that empty initial state. Remaining behaviour/receiver/general API journeys remain separately qualified.
