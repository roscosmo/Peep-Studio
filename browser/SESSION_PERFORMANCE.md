# Long-session responsiveness investigation

## Affected Firefox heap: native React timing retention — 30 November 2026

The supplied `101358414.fxsnapshot` was read directly as Firefox's gzipped
CoreDump protobuf, using disk-backed node/edge tables rather than loading the
graph into the affected browser. Its complete census contains 96,164,667 nodes,
132,084,830 edges and 5,386,452,393 bytes of shallow node sizes. These are heap
graph measurements, not process working set or a dominator retained-size total.
There are 60,672,712 strings, 31,611,542 arrays and 3,768,718 plain objects.

The synthetic root has 1,848,696 native `mDetail, holder ...` edges. All 100
evenly spaced sampled detail roots lead through:

`Firefox native detail holder → Object.devtools → Object.properties → Array rows → formatted JSStrings`

The sampled devtools objects all have `color`, `properties` and `track`; 99 have
`tooltipText` and one has `trackGroup`. Their 1,915 property rows lead to 3,559
distinct string nodes. This matches the installed React 19.2.8 development
renderer's component changed-prop tables and scheduler records. Its native
`performance.measure` calls structured-clone these tables into the browser
timeline and never clear them. Thus native profiling entries keep old render
details alive independently of current preview snapshots, React callback cleanup,
workspace changes or Stop. Emulator updates can accelerate their production.
The snapshot omits JSString contents and allocation stacks; track label identity
also relies on installed emitter source and the native API reproduction below.
The sample is not an exact retained-byte attribution for every heap object.

Studio now observes new native measure batches and clears names belonging to
React's Components or Scheduler tracks after delivery. It stores only a numeric
release counter, drains pending records on final teardown and shares one observer
across mounts. It adds no polling timer, copies no old timeline on hot reload,
and preserves unrelated measures. The removed history is the native React User
Timing buffer. Project data, undo history and preview execution are unchanged.

Verification passed:

- An isolated Firefox 161 page using the actual React development renderer
  accumulated 64 native React measures before cleanup. After 10,000 further
  updates with cleanup active, zero React measures remained; 230 new records
  were released and an unrelated control measure survived. React filters fast
  renders, so update count and emitted measure count are different.
- Native Node User Timing retained all 5,000 baseline detail objects after GC.
  With cleanup, 20,000 additional records left zero old/new detail objects alive
  by WeakRef checks after GC, with the unrelated control preserved.
- All 24 diagnostics/crash model checks, the full browser model/packaged-worker
  regression suite and browser production type check/build passed.

Sanitized evidence is in `dist-test/browser/firefox-heap-2026-11-30-summary.json`;
native test reports are `react-timing-retention.json` in the same directory and
`dist-test/firefox-react-timing/report.json`. The original snapshot is unchanged.
Reproduction commands:

```powershell
node --expose-gc tests/run-react-timing-retention.cjs
node tests/run-firefox-react-timing.cjs
python scripts/analyze-fxsnapshot.py '<author-supplied snapshot>'
python scripts/summarize-fxsnapshot-react.py
```

The analysis scripts require Python protobuf and NumPy; outputs stay in Studio.
The native Node guard runs in `test:browser`; Firefox uses a disposable isolated
repository profile and loopback fixture, without opening Studio or user projects.
Save/Download, refresh the page and reopen the saved project to release old native
history and activate this fix. Settings → Diagnostics should show **React timing
cleanup: active**, with a rising release count during development rendering.
The affected-heap ownership path is now established; long-session author
verification remains separate from these isolated automated checks.

## Confirmed graph callback retention repair — 29 November 2026

Following the affected-session profile, a headless reproduction found a concrete
unbounded retention path in both Logic and Scene flow. Graph node data contained
callbacks constructed in the component's rendering scope. The shared lexical
scope included the previous `nodes` state. Rebuilding node data thus linked the
current node array to the previous array, its callbacks, older render scopes,
layouts and source documents. Workspace unmount timing and garbage collection
could not reclaim those objects while the current graph still owned that chain.

A V8 heap snapshot of the actual pre-fix LogicCanvas component shows a strong
path from its node-state slot through:

`nodes → machine.data.resizeStart → closure context → previous render.nodes → machine.data.resizeStart → … → old render.layout`

The inspected old layout was reached through 299 strong-reference edges. The
payloads were independently measured with WeakRefs after forced collection and
an event-loop turn, so the result is not transient allocation before GC. This
also explains why a callback which only sets a small boolean could keep a large
editor snapshot alive: its shared lexical environment contained more than its
explicitly referenced variable.

Node construction now runs in separate module-level builder scopes, with no
previous React node array or rendering scope. Local preview/socket helpers use
one stable forwarder through a latest-callback ref; that forwarder is itself
constructed outside the rendering scope. Current data still owns its necessary
source/metadata, while obsolete generations can be collected. The original Logic
node-builder body is otherwise unchanged. History length, source, transactions,
coordinates, wiring, rendering styles and Save behavior are not changed by this fix.

The reproducible Node harness compiles and invokes the real LogicCanvas/Overview
component functions and their actual node-data callbacks. Only React hook lifetimes
and React Flow context access are modeled; no Studio UI or browser is operated.
It supplies 4,000 synthetic points per layout and 1,000 per document, then replaces
both through 300 updates with no history or backend. The points make retention
measurable; the WeakRefs independently count surviving source and layout generations.

| Probe | Before | After |
| --- | ---: | ---: |
| Logic layouts / documents still alive | 300 / 300 | 1 / 1 |
| Logic extra retained heap | 74,574,816 bytes | about 0.7 MiB |
| Scene flow layouts / documents still alive | 300 / 300 | 1 / 1 |
| Scene flow extra retained heap | 97,277,416 bytes | about 0.7 MiB |

Both corrected probes release all tracked layouts and documents on modeled
unmount. Callback checks exercise State trigger configuration, flow selection,
flow socket movement, State drag/drop and Scene socket commits with exact arguments
and no source mutation. Generated reports are
`dist-test/browser/graph-retention-{logic,scenes}-{baseline,fixed}.json`.
Pre-edit source copies and the optional baseline heap snapshot are diagnostic
artifacts under dist-test/browser, not alternate implementation files.

Verification passed: both retention guards, the full test:browser model and
packaged-worker suite (including history, archive reopening and preview), 13
crossing-renderer model checks, and browser production type check/build. Loopback
networking was required for the watcher and packaged-worker test servers. These
are automated isolated checks, not the author's GUI or long-session acceptance.

The fixed checks run in test:browser and can be run directly:

```powershell
node --expose-gc tests/run-graph-retention.cjs --assert
node --expose-gc tests/run-graph-retention.cjs --overview --assert
```

This is a measured source-level leak repair, not a completed reproduction of the
author's full Firefox heap. The supplied CPU profile cannot enumerate the actual
72.6 million objects' retaining paths. No Firefox long-session acceptance or crash
recovery is inferred from the Node results. Save/Download, browser refresh and
saved-project reopen are required: old mounted node data and callback closures
cannot be repaired merely by replacing their source module. No dev-server restart
is required. Retain the bounded stall diagnostics if another episode occurs.

### Follow-up capture — 30 November 2026, 09:33

The author supplied another unresponsive-window profile. The agent initially
misinterpreted the clarification about the previous session: the author then
explicitly confirmed that the browser/session had been reloaded multiple times
since the previously debugged session. Treat this as a post-reload recurrence;
the prior dismissal as an unrefreshed session was incorrect. It spans 31.836 s;
the Studio page thread has 15,158 cycle-collector ancestor samples out of 31,667,
a maximum event delay of 16.968 s, and a completed CC visiting 74,144,719 GC-managed
nodes with none freed in that collection. A completed major GC reports a
4,246,511,616-byte post-collection JS heap. The PeepOS worker is waiting throughout.
Only React DOM source appears among sampled localhost scripts, so loaded Studio
source revision is not identifiable from these sampled frames. The capture
therefore establishes continuing collector overload after reported reloads, while
the Node repair evidence still applies only to its isolated retention path.
Diagnostic checkpoints do not recover unsaved projects. Sanitized evidence is recorded in
dist-test/browser/firefox-freeze-2026-11-30-summary.json. This capture prompted no
additional runtime change on receipt; further retention investigation is required.

The author subsequently suggested that the emulator may have been running and
accumulating memory. Treat earlier playback as a plausible contributing path;
an idle worker during capture does not exclude earlier allocations or UI retention.
The capture's embedded Studio screenshot shows a displayed game frame, which
alone does not distinguish running from paused playback.

A new isolated probe (`node --expose-gc tests/run-preview-retention.cjs`) exercises
5,000 actual PreviewHost advances with 500 synthetic objects per reply and 5,000
EmulatorDock/Frame component-function updates. WeakRefs find one current host
snapshot and zero after Stop; the modeled UI retains at most its initial/current
snapshots and releases them on unmount. The real framebuffer loop paints 5,000
frames using one reusable pixel buffer with a fake canvas/transport. The existing
audio resource probe also passes 100 Run/Stop cycles. Results are under
dist-test/browser/preview-retention.json and the new probe runs in test:browser.
This is a negative reproduction of straightforward snapshot/frame accumulation,
not evidence that Firefox, mounted React/DOM, the complete editor or the backend
preview lifecycle is qualified. No new runtime fix is claimed from these tests.
At that stage the remaining ownership question required a Firefox heap snapshot;
the subsequent native timing retention finding above supplies that evidence.

## Author Firefox freeze profile — 29 November 2026, 19:06

The supplied Firefox profile now confirms the immediate blocker in an affected
author session. This supersedes earlier statements that Studio-process memory
growth or collector involvement was wholly unconfirmed. It does not identify
the original allocator or retained-object owner, and does not establish a fix.

Analysis matched localhost:5174's inner window to process 8052, GeckoMain thread
18796, and its packaged PeepOS DOM Worker thread 11384. The profile spans 25.488 s.
Of 24,996 page-thread samples, 22,490 (89.97%) have nsCycleCollector::Collect in
their ancestry, with CCGraphBuilder::BuildGraph/MarkRoots and pointer-table work
dominating the hot stacks. GC and CC samples overlap and must not be added.
The main thread accounts for 22.42 s sampled CPU; its maximum recorded event
delay is 20.947 s. The worker has one waiting stack across all 24,996 samples.

A completed CC summary reports visiting 72,649,718 GC-managed and 3,805,111
reference-counted nodes, freeing 61 and 1 respectively in that collection.
A completed major GC, reason ALLOC_TRIGGER, reports post_heap_size 4,266,037,248
bytes and post_malloc_heap_size 1,939,392,546 bytes. These fields are distinct
collector metrics, not Windows working-set measurements. The accumulated malloc
counter in this content process ranges from 7,942,423,264 to 12,586,352,816 bytes
(7.40–11.72 GiB); its visible movement is about 4.33 GiB. This counter is not RSS.

The dominant interrupted JavaScript ancestry is React Flow's mousemove/drag path:
contextListener → mousemoved → gesture → update → updateNodes → updateNodePositions.
Collection is running inside a JS interrupt at that point. This identifies where
the collector interrupted the editor, not proof that the drag/library allocated
or retained the accumulated graph. Inspection must trace ownership and retention
across Studio graph node data/callbacks, mounted graph resources and development
session lifecycle, rather than changing drag semantics on this evidence alone.

The author reports the window became blank after this capture. No crash reason
or OOM conclusion is established by the sampled profile. The supplied profile
contains no allocation-stack samples or heap retaining paths. A sanitized numeric
summary, source hash and local callsites are recorded in
dist-test/browser/firefox-freeze-profile-summary.json; unrelated tab URLs and the
original browser profile are not copied into the repository. No app behavior was
changed during this profile analysis.

## Current evidence

The author reports lag across all workspaces after the window has been open for
more than 30 minutes. It remains after stopping preview. The earlier roughly
10 GB attribution was corrected to the power profiler; it is not Studio memory
evidence. The cause must not be reduced to Logic, line editing or preview alone.

A confirmed accumulation defect was found in Studio's editor history. Imported
original PNGs are stored in `Layout.artworkSources`. Every history step used
`structuredClone` for both its before and after layout, including all those image
strings. Even a small position change retained two new copies of unchanged image
data. Dirty/no-change checks also serialized that data repeatedly. This affects
history shared by all workspaces and grows with editing, not just elapsed time.

## Measured repair

The isolated Node benchmark uses one 1 MiB synthetic original-artwork payload and
100 small position edits, then forces garbage collection before measuring retained
heap. This measures JavaScript history retention, not the whole Firefox process.

| Measure | Before | After |
| --- | ---: | ---: |
| Extra retained heap | 210,939,464 bytes | about 194,000 bytes |
| Original payload | 1,048,576 characters | unchanged |
| Undo steps | 100 | 100 |

Run `node --expose-gc tests/benchmark-layout-history.cjs current --assert` for the
current implementation. Reports are under `dist-test/browser/history-*.json`.

History now shares unchanged immutable image strings. Editable settings, palette
arrays, source slicing, positions and graph metadata remain independent snapshots.
Exact original-byte comparisons preserve changed-image detection and the saved/
unsaved checkpoint. The history is not truncated. Explicit Save still writes the
complete original artwork into the browser archive; no source or runtime semantics
are changed. Layout transformations use the same clone helper to avoid temporary
full-image copies during movement and staging.

The actual GUI test imports a real PNG (602,140 original characters), performs
21 pointer-driven State moves, undoes and redoes all moves, then saves and reopens.
It preserves exact original image bytes, performs no semantic/Build/preview-reset/
thumbnail work during movement and records about 0.8 MiB of retained renderer-heap
growth. See `dist-test/browser/artwork-history-ui.json` and
`node tests/run-browser-artwork-history.cjs`.

Save and refresh Studio to activate the new history implementation in a page that
was already open. Existing history objects keep their old class methods across
hot reload. The code does not clear the live undo stack or replace its worker.

## Window-aging test

`node tests/run-firefox-preview-soak.cjs --session` runs a real-time 36-minute
Firefox session: 12 minutes each with preview idle, running and stopped. It changes
among Logic, Scene, Map, Assets and Scene flow every ten seconds. The isolated
profile, fixture and reports stay inside the repository. Timers, listeners,
observers, event-loop delay and workspace-render delay are recorded. The preview phase advances an idle game fixture rather than continuous gameplay
input. This fixture was created through public API operations and lacks the editor-original-artwork
cache responsible for the history-copy defect, so this run isolates aging and
workspace lifecycle rather than proving the complete author's workload fixed.

Use `node tests/summarize-browser-session.cjs` for the current/completed summary
in `dist-test/browser/aged-session-summary.json`. Completion and results must be
read from that report; do not call a still-running or short test a passed soak.

A focused lifecycle check rotates through 150 workspaces and explicitly collects
garbage. Observers return to baseline and listener counts remain stable. Initial
raw observer counts rose before GC, so those counts alone are not proof of a leak.
See `dist-test/browser/session-lifecycle-resources.json` and
`node tests/run-browser-session-lifecycle.cjs`.

## Diagnostics and acceptance

Settings now records window age, input queue delay and input-to-next-frame delay,
including in Firefox where long-task observation is unavailable. Passive input
listeners store no key, pointer, target or request values. They coalesce to one
pending frame, cancel when hidden, and release on teardown. Bounded crash
checkpoints include these numeric measurements.

Implemented and automated-tested: artwork history repair; complete undo/redo,
source replacement/deletion, Save/reopen; passive input timing and cleanup.
The broad browser regression suite and action-staging GUI checks pass.
Author verification of long-session responsiveness remains pending. This confirmed
history defect must not be described as proof that every instance of lag has been
resolved. Whether the slowdown also occurs with the power profiler closed is still unknown;
the author is not sure. No causal attribution to that tool is claimed.


## Completed real-time run

The run completed after 36.15 minutes and 216 workspace switches, with 12 minutes
in each phase. Early workspace changes had a 14 ms median and 61 ms 95th percentile.
After the 30-minute boundary, those values were 14 ms and 68 ms. The largest timer
delay was 3 ms. Listener counts for each workspace matched their starting values;
the two owned intervals remained stable. No sustained age-only slowdown appeared
in this fixture. This does not qualify the complete original-artwork authoring
workload or prove every reported lag instance resolved.

The history fix passes the broad browser regression suite, 14 action-staging GUI
checks, real PNG import plus pointer/history/reopen verification, and the retained-
heap regression guard. Diagnostics tests and crash/reload/fallback export checks
also pass. The remaining author check is normal long-session authoring after a
saved-project refresh, with recovered diagnostics available if lag returns.
