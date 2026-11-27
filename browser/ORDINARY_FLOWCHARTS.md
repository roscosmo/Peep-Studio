# Ordinary response-local flowcharts

New Flowchart placement now creates a response-local editor container. Its
actions and checks publish as the owning response's ordinary bounded DAG,
using `scene.machines.set`. It does not publish a callable definition, a call
node, a signature or caller arguments. The box, sockets, layout and staging
remain Studio metadata saved by explicit Save in `.peep-studio-browser.json`.

The API158 contract explicitly admits ordinary response DAGs, genuine joins
and one shared tail. Projection emits each reachable node once and connects
its existing edges; it does not enumerate paths, clone branches, generate
relay events or add States. Named Facing reads remain ordinary `facing_ref`
references, so Find object can use the origin object's current runtime facing.
Ordinary action configuration no longer consumes the callable eight-parameter
budget. Exact target discovery uses the ordinary-response context.

## Existing source and explicit reuse

Existing callable/shared source is preserved on load. Select an existing
single-response flowchart box and choose **Use only in this response** to
convert it with normal undo/redo. A genuinely shared placement cannot be
implicitly converted; it retains its existing library/callable semantics.
New ordinary boxes cannot acquire multiple callers. Reuse is an explicit
authoring decision, not a consequence of placing a flowchart. This slice does
not introduce an automatic library-extraction or signature editor.

The editor uses a local container adapter internally to retain established
wire gestures, staging, exit naming and inspector behaviour. It is not a
second runtime. PeepOS still owns validation, execution and package semantics.
If saved metadata no longer matches public nodes, native source is retained
rather than overwritten with the old diagram. Undo/redo couples the public
transaction with the corresponding metadata snapshot.

## Evidence and qualification

Model tests check native source, single-copy joins, direct Facing references,
metadata round trips, zero semantic work on unchanged views, rejection of
implicit sharing, compatibility preservation and stale-metadata safety.

The packaged-worker ordinary-flow journey converts a real response, confirms
there are no remaining calls/definitions, executes A (Found), B (turn left),
A (Nothing found), and verifies the shared tail runs once. Public undo/redo,
explicit archive metadata and fresh-worker execution after reopening pass.
The ordinary Cell/shared-action package builds.

**Build limit:** the populated Find-facing fixture passes strict preview but
Build returns `RESPONSE_PROGRAM_UNSUPPORTED: typed: transport limits exceeded`.
This is recorded separately; Find-facing package/hardware qualification is
not claimed. Do not remove source, substitute directions or hide this result.
The callable Facing expansion defect remains relevant to explicit reusable
callable source; it no longer explains ordinary response preview failures.

Fresh-project GUI regression covers placement/configuration, joins and actual
framebuffer changes, first/last detachment, deletion/history/reopen, both
Property/Cell outcomes, themes and data cues. Separate direct-wire and action
journeys qualify boundary exits and insertion. Author acceptance and tablet/
long-session qualification remain distinct.

Latest runs pass: 24 model/SVG checks, the 41-check ordinary-worker journey,
17 fresh-project condition/overhaul GUI checks, nine direct-wire GUI checks,
11 staged-action GUI checks and the aggregate browser regression suite.
Production build passes. These counts do not qualify the Find-facing package
fixture, which retains the explicit Build limitation above.

```powershell
npm run test:browser:conditions-model
node tests/run-browser-api157-check.cjs --ordinary-flow
npm run test:browser:flow-overhaul
npm run test:browser:flow-wires
npm run test:browser:staged-actions
npm run test:browser
```

Evidence: `dist-test/browser/ordinary-flow-worker.json`, `ordinary-flow-ui.log`
and associated GUI captures. Current author checklist: FLOW_AUTHOR_CHECKLIST.md.
