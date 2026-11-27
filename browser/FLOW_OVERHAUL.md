# Flow overhaul — 26 November 2026

Implemented for author review, using the pinned API159 worker. This supersedes
the earlier audit's implementation status, not its list of remaining abilities.

## What changed

- One internal Condition tool. Variable, Cell clear, Property and Find object
  are check types in its inspector. Changing type retains node identity,
  incoming connections, both branch destinations and layout.
- Cell and Property configure while staged, before a caller exists. Their
  owned reference declarations publish only with connected source. Detachment
  preserves configuration and independent declarations. Boolean values use
  Boolean controls. Collision prerequisites remain explicit authoring choices.
- New charts begin empty. The author connects Entry and creates exits by
  dragging an arrow to the boundary. Existing charts are not rewritten.
  Boundary names appear inside the chart; overlapping sockets are rejected
  inline. No Output palette item, Disconnect button or permanent stub arrows.
- Blue still means execution. Purple accents indicate values available along
  that execution path. A short source label names the value and type, such as
  `Found Enemies / Object` or `Received Amount / Integer`. Hover descriptions
  identify the origin; selecting a continued line expands its label. These
  are read-only cues, not additional sockets or implicit data forwarding.
- A found identity appears only on Found. A shared continuation shows it only
  if every incoming path supplies the same identity. Received-value cues use
  the actual typed receiver/call bindings. No synthetic variables or sends.
- Chart surface, nodes, labels, unfinished treatment and data cues use shared
  light/dark theme tokens. Linework retains the thin local-scale grammar,
  direction arrows, real junctions and crossing bridges.
- Loaded nested-call continuations participate in traversal, retargeting and
  reachability. This does not introduce a nested-call creation palette.

## Evidence and limits

Model/SVG checks cover staging, type changes, reference ownership, joins,
capture scope and loaded nested-call continuations. Packaged-worker checks
cover both Property/Cell outcomes, public history, Save/reopen, package Build
and deterministic rebuild. The fresh-project GUI journey authors its own map,
objects, Collision declarations and Boolean property through normal controls;
it checks staging, deletion/history/reopen, actual framebuffer outcomes,
type changes, dark/light rendering and diagnostic counters. Separate direct
wire and staged-action journeys exercise boundary gestures and insertion.

Commands:

```powershell
npm run test:browser:conditions-model
npm run test:browser:conditions-worker
npm run test:browser:flow-overhaul
npm run test:browser:flow-wires
npm run test:browser:staged-actions
npm run test:browser
```

Logs/captures are under `dist-test/browser/`, particularly `flow-overhaul/`.
Latest focused runs pass: 19 model/SVG checks, 33 packaged-worker checks,
17 fresh-project condition/overhaul GUI checks, nine direct-wire GUI checks
and 11 staged-action GUI checks. Production browser build and the aggregate
`npm run test:browser` regression suite also pass.
The Find object GUI case configures an empty group to inspect data cues; it is
not an end-to-end populated-group gameplay qualification. Received values have
model coverage here, not a newly qualified receiver-creation GUI journey.
Reusable-behaviour conditions need their own full GUI qualification.

Author verification, tablet interaction and long-session performance remain
pending. General parameter/signature editing, new nested-call creation,
probability, aggregation and other audit gaps are not claimed delivered.
The unanswered unwired-success question retains existing execution semantics;
this pass does not silently choose a new branch-completion policy. Current
HW6 Build still needs explicitly authored map-backed Scenes.

## Author correction: Find object facing

Direction now explicitly labels the dynamic choice **Object’s current facing**
in both Find object inspectors. It references the selected object's named
Facing declaration, not its initial direction. The older inspector no longer
disables this choice when Facing is absent: configuration remains unfinished
with a local explanation, without generating a property. The extended fresh
GUI run passes selected-object binding, missing-Facing feedback, switching to
fixed directions, undo/redo and Save/reopen. Log: `find-facing-ui.log`; capture:
`flow-overhaul/04-current-facing.png`. This check validates authored references
and lifecycle; it is not a new dynamic Find-object gameplay qualification.
The author's actual Run test subsequently failed. **This capability is blocked**:
literal Facing source fails callable expansion, while a typed Facing parameter
expands to the wrong field for target-query admission in API159. The preceding
GUI success is configuration/history evidence only and must not be treated as
execution support. See the OS request and public-worker reproduction. The
incomplete Studio parameter-conversion attempt was removed rather than shipped
as a fix. Author retest stays blocked in
[FLOW_AUTHOR_CHECKLIST.md](FLOW_AUTHOR_CHECKLIST.md).


## Ordinary flowchart ownership correction

The earlier blanket callable representation is superseded for new ordinary charts. See ORDINARY_FLOWCHARTS.md: the box is editor metadata and its contents publish as an ordinary response DAG. Existing single-response charts can be explicitly converted; shared definitions stay intact. Native current-facing preview now passes actual runtime turns and fresh-worker reopen. The populated query Build still reaches a separate transport limit; explicit reusable callable Facing retains its recorded API159 defect.


## Internal route layout and data visibility correction

See FLOW_LINE_LAYOUT.md. Entire data-carrying paths and arrows are now purple; short accents are superseded. Internal sections support direct layout-only dragging and bend insertion, with persistent routes and labels placed clear of nodes. Author acceptance remains pending.
