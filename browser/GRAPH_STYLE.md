# Shared graph crossings and boundary sockets

## Flow connection feedback — 29 November 2026

Implemented: the actual Entry/check/exit socket faces highlight on hover and
while wiring. A compatible destination socket and its check face share the
existing selection outline; an invalid loop uses the existing error colour.
The movement grip stays separate. Socket colours, sizes and action-on-line
semantics are unchanged. Internal socket connection marks follow real links;
boundary activity still follows external caller wiring.
An unused compatibility exit has no incoming line to reconnect: it must not
advertise a valid node target or silently delete itself on that drop. Moving it
along the border or dragging it away keeps the existing move/remove interaction.

The held preview and release resolve the same hit target and use the same pure
connection operation. Validation runs when the hovered input changes, rather
than cloning the graph on every pointer move. Feedback clears on moving away,
release, Escape, pointer cancellation, focus loss or leaving editing detail.

Automated: `npm run test:browser:conditions-model` passes 60 checks, including
source-preserving preview admission and socket connectivity. The fresh-New
`node tests/run-browser-flow-feedback-ui.cjs` passes 10 native-pointer checks:
actual core hover, held Entry/check connections, departure/cancellation,
one-step Undo/Redo, invalid loops, boundary exit targets/sources, dark mode,
existing arrow retargeting and action-bearing arrow/line targets. Actions keep
their diamond face without independent sockets. The existing flow-wire gesture
suite also passes its 12 exit/retarget/deletion/history/Save-reopen checks.
Hover/held previews cause zero layout/history, semantic, Build, preview-reset
or thumbnail work. Captures/report: `dist-test/browser/flow-feedback/`.

Author verification remains unchecked in FLOW_AUTHOR_CHECKLIST.md; these desktop
browser checks do not qualify tablet interaction or long-session performance.

Implemented 28 November 2026. Author verification remains unchecked in
[FLOW_AUTHOR_CHECKLIST.md](FLOW_AUTHOR_CHECKLIST.md).

Scene links, State/flow routes and expanded flow internals use one jump painter,
including temporary connection wires. It measures the rendered rounded SVG
path, rather than the bend-control polygon. Unconnected crossings, self-crossings
and overlapping spans receive bridges/detours; genuine joins and shared endpoints
do not. Close crossings are grouped, with clearance around node and action faces.
Bridges retain their route's blue/purple colour, dash pattern and selected width.
They use the actual theme/container background, rather than white patches.

Outer routes register current geometry in a canvas-local registry. One decorative
overlay paints after every base edge so selected-edge stacking cannot obscure a
bridge. Internal charts use the same ordering inside their SVG. Selection uses
fixed maximum stroke clearance for geometric decisions. Transient labels paint
above bridges without changing which path jumps. Invisible interaction paths,
arrows, actions and saved bends retain their existing behaviour.

Flow entries are green and exits red, with pale unused variants. Activity means
actual external wiring, at both overview and editable zoom. Internal links and
output declarations cannot make an unused external socket look connected. Normal
behaviour check cards share this convention. A response that simply finishes no
longer displays an invented State self-transition; explicit self-transitions
remain visible. These are presentation changes, with no source migration.

Automated evidence:

- 13 crossing geometry/SVG checks cover curves, short sections, overlaps, clusters,
  self-crossings, real joins, obstacles, near-arrow fallback, selection-stable
  ownership, semantic colour, themes and local scale.
- 53 condition/model/SVG checks include the boundary socket contract. Scene
  authoring model checks pass 28/28. An old retargeting fixture was corrected to
  include the Scene's actual State list; production authoring semantics are intact.
- Fresh-project native-pointer GUI checks construct States, configured actions,
  crossing routes and a staged flow through normal controls. They verify colours,
  connection/deletion, Undo/Redo, explicit Save/fresh-worker reopen, light/dark
  themes and settled idle counters. Selection/theme checks assert zero semantic,
  Build, preview-reset or thumbnail requests.
- The separate component gallery mounts actual Scene cards/connectors and an
  expanded FlowCanvas to inspect crossings, genuine join dots, purple bridges,
  selection/order stability, themes and zoom. It is a visual fixture, separate
  from the fresh-project authoring workflow.
- The existing fresh-project condition/join and flow-overhaul GUI regression
  passes all 23 checks, including action staging, typed conditions, execution,
  individual branch deletion and movable selected data labels.

Commands, from the Studio repository:

```powershell
npm run browser:build
npm run test:browser:conditions-model
node tests/run-browser-graph-crossings-tests.cjs
node tests/run-browser-scene-tests.cjs
node tests/run-browser-graph-style-ui.cjs
node tests/run-browser-graph-gallery-ui.cjs
node tests/run-browser-flow-overhaul-ui.cjs
```

Run the last three GUI commands sequentially. Tests use only disposable profiles
and artifacts in `dist-test/`; they do not edit author projects. Fresh-project
reports/captures are in `dist-test/browser/graph-style/` and
`dist-test/browser/route-drag/`; gallery evidence is in
`dist-test/graph-gallery/evidence/`.

Caches use weak route/point/pair keys, with bounds rejection. The 50-route,
30-drag-frame geometry measurement is diagnostic evidence, not a long-session
performance qualification. More than 30 minutes of actual browser uptime,
tablet interaction and author visual acceptance remain separate checks.
No worker, contracts or runtime capability changed.
