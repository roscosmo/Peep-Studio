# Browser diagnostics foundation

Implemented 24 November 2026 as the first reconstruction increment. See BROWSER_REBUILD_PLAN.md for the remaining diagnostics/performance work. No new graph controls or user projects are part of this increment.

## Use

Open Settings -> Diagnostics. Refresh measurements updates the snapshot on demand. Export diagnostics downloads JSON; nothing is uploaded or saved into the game project. Operation error banners also offer Export diagnostics and identify the failed operation. Export before refreshing the browser for the complete live report. Bounded crash checkpoints survive reload separately under Previous session diagnostics; they do not save or recover project work.

## React native timing cleanup — 30 November 2026

The affected Firefox heap exposed millions of browser-owned development profiling
details. React 19.2 emits rich User Timing measures without clearing their native
history. Studio now consumes new measure batches and clears React Components and
Scheduler records by name, retaining only `reactTiming.releasedMeasures` as a
counter. `performance.reactMeasureObservers` is 1 while the shared observer is
active; `reactTiming.cleanupVersion` is 1 for this implementation. These numeric
values enter normal exports and bounded stall/crash resource samples. The panel
also shows cleanup status and the release count after Refresh measurements.

The observer stores no prop tables, uses no extra timer and drains queued records
on final teardown. It leaves unrelated measures intact and fails closed when
measure observation is unavailable. Avoid `buffered:true` or reading the entire
old timeline on hot reload: that could copy an already enormous native buffer.
Save/Download, refresh and reopen to release all historical entries. This removes
React's native User Timing history while preserving project/undo/preview state.
See [SESSION_PERFORMANCE.md](SESSION_PERFORMANCE.md) for heap evidence and native
Firefox/Node regression results; normal author long-session verification remains.

## Stall evidence capture — 29 November 2026

The author's Firefox export at 16:22 Brisbane time records a 20,426 ms visible-tab
timer delay, 17,105 ms input queue delay, 16,383 ms maximum preview-advance round
trip and 17,160 ms preview-input round trip. The author observed Firefox memory
rise by multiple gigabytes during a lag, then drop on recovery. This is a new
observation, separate from the earlier corrected power-profiler attribution.
The export has no memory measurements and cannot establish which allocation caused it.
The normal 300-event log had already lost the individual slow calls; 23 uncaught
errors had no retained code locations. The artwork-sharing history fix was active.
Frequent lag remains unresolved, not qualified as repaired by this diagnostics change.

Capture version 2 adds an independent incident ledger. A visible heartbeat/input
delay, supported long-task/long-frame observation, or completed operation queue/
execution delay of at least 500 ms creates evidence. Observations within one second
merge for up to five seconds. Retention preserves the worst episode and the latest
five others, even after any number of ordinary operations. Each episode retains:

- Observation UTC time and monotonic time, duration, signal types and workspace.
- Up to eight slow operations (largest delays retained), parent IDs, queue times,
  execution/round-trip times and safe authored paths.
- Up to 16 active operations, 12 prior and 12 recovery events; recovery collection
  stops ten seconds after the last signal.
- Two preceding resource samples, a recovery snapshot and subsequent samples within
  a four-sample bound. The global resource ring holds 24 samples at five-second
  spacing through the existing heartbeat; no extra sampling timer is created.
- Existing history, audio, worker, preview and rendering counts, and up to two
  recent sanitized frontend faults. Supported long-frame observations retain up to
  eight script paths and durations, never invoker names or authored DOM values.

Ordinary preview advances and inputs now link explicitly to their UI operation.
Preview traces record requested elapsed milliseconds and constant-time reply shape
counts: objects, instances, machines, timer events, audio commands, debugger steps,
queued deliveries, locations and framebuffer string length. These are counts, not
payloads or an exact byte-size estimate. No preview/document traversal, JSON encoding
or copy is performed for these summaries. Large catch-up requests and growing reply
collections can therefore be distinguished from small replies with long round trips.

The first observation of each episode immediately checkpoints the bounded report;
the existing five-second checkpoint updates the completed calls and recovery context.
If a checkpoint exceeds 192 Ki characters, routine samples and nearby event detail
are reduced first, then older non-worst episodes if needed, with `contextReduced:true`.
Oversized routine context no longer disables crash capture. Storage refusal still
disables persistence safely. Nothing runs while the main thread is blocked: an OOM
that kills the page before recovery can leave only the last successful checkpoint.

Firefox ErrorEvent filename/line/column is used when `event.error` is missing.
Reports state whether an Error object was available, and classify fixed memory-
exhaustion, recursion, ResizeObserver-loop and generic script-error signatures.
Messages themselves remain excluded. Missing or cross-origin locations remain unknown.

`memory.pageHeapSupported:0` explicitly records unavailable heap telemetry, including
normal Firefox sessions. Where `performance.memory` exists, only three numeric page
heap estimates are sampled. They are not total browser, worker or WASM memory and
cannot identify allocations. The report marks allocation stacks and worker-internal
execution timing unavailable. A browser profiler may still be required to establish
an allocator or CPU stack; the app must not claim causal proof from overlapping RPC
latency and a main-thread stall. See [MDN memory limitations](https://developer.mozilla.org/en-US/docs/Web/API/Performance/memory)
and [long-frame script attribution limits](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming/scripts).

Activation requires explicit Save/Download, browser refresh and saved-project reopen;
no dev-server restart is required. An older hot-reload-retained diagnostics instance
remains readable and Settings says it needs refresh; it is not silently replaced.
Tests cover rollover, repeated lesser stalls, before/recovery samples, Firefox error
fallback, optional heap/long-frame support, shared monitor cleanup, immediate episode
notification, saturated storage, crash recovery and actual runtime/PreviewHost trace
propagation through a fake transport. No GUI automation or failing-project reproduction
is claimed for this increment.

Verification commands:

```powershell
node --experimental-strip-types --test tests/browser-diagnostics.test.cjs tests/browser-crash-diagnostics.test.cjs
node tests/run-browser-stall-transport-tests.cjs
node tests/run-browser-preview-resource-tests.cjs
npm run browser:build
```

## What is recorded

- All BrowserRuntime initialization, RPC and transport requests: operation ID, queued time, execution/round-trip time, success/error code, and revision where supplied. Semantic edit and Map-edit requests link to their UI operation ID. Other client calls have independent IDs; there is no ambient asynchronous context that could falsely associate concurrent work.
- Safe authored location from the first command's stable identity where available. Full backend target_issues and authored diagnostics remain in the existing Problems view. Export does not copy arbitrary error messages/details because those may contain project values or local paths.
- Layout history operations and end-of-gesture layout move CPU time; history entry count, selections and workspace switches.
- Actual semantic transaction requests, explicit package-build requests, preview reset requests, public render requests and emulator framebuffer decode/draw operations. These are counters at the executing boundaries, not counts of React renders. No Scene thumbnail cache/rendering pipeline exists yet; its future boundaries must use the same ledger.
- Worker instances/failure subscriptions, the preview scheduling timer, performance observer ownership and main-thread long tasks where supported.

UI state scheduling measures synchronous adoption, not React paint completion. Framebuffer decode/draw measures CPU canvas work, not display scanout. Worker timing includes its round trip and does not identify individual backend phases. A long task identifies a stall, not its cause.

## Bounds and overhead

Keep the last 300 completed operations and a separate last-50-errors ring so normal preview activity does not immediately erase failures. Track at most 128 active-operation details, 64 operation groups, 128 recent duration samples per group, 64 counters and 64 gauges. Aggregate counts/means/maxima cover the page lifetime; p50/p95 use the bounded recent sample. If active details truncate, the snapshot says so. Instrumentation does not drop or cancel semantic edits.

No request/response bodies, document copies, artwork, framebuffers, archive bytes, property values or filesystem paths are copied to telemetry. Authored identities can appear in safe paths. Snapshots and percentile sorting occur on demand, not on each event. No diagnostic polling timer, animation-frame loop or per-operation React subscription is added. One reference-counted long-task observer serves mounted app instances and disconnects on final cleanup.

Project history retains its existing authoring semantics; diagnostic bounds do not truncate Undo. Queue telemetry observes existing queues, without changing their scheduling or introducing backpressure yet.

## Incremental verification

1. Node diagnostic tests: deterministic queue/execution timing, parent/error identity, 10,000-operation bounded retention, redaction, cancellation/draining, failure preservation and 100 observer lifecycle cycles.
2. Packaged UI acceptance: open Settings, click Export diagnostics, inspect actual JSON and runtime identity. Five real pointer drags commit State layout with no semantic/build/render/reset/device-paint counter increase.
3. Worker regression: 100 local layout/history edits plus undo cause zero forbidden requests; real backend error resolves to the exported operation ID/error record. Existing source/history/reopen/preview regression suite continues to run.
4. Production browser type check/build and screenshot inspection of the Settings panel.
5. Built-app Scene workflow: four actual endpoint drags each produce one local commit; undo/redo and Escape preserve semantic/build/preview/thumbnail counters. Temporary gesture listeners and post-drop click guards drain to zero. `layout.socketDrags`, `layout.socketDrops`, `layout.socketCancels`, `graph.socketGestureListeners` and `graph.socketClickGuards` expose the gesture lifecycle. See `dist-test/browser/scene-workflow/report.json` and `npm run test:browser:authoring`.

Generated evidence: dist-test/browser/diagnostics-acceptance.json and diagnostics-settings.png. Test profiles and projects are disposable and repository-contained. The short hosted fixture measured layout move CPU work around 0.1ms in one desktop run; this excludes paint, is a tiny sample and is not general performance qualification.

Checkpoint result: production build/type check, all four diagnostic unit tests, 144 existing model tests, inspector/watcher/target checks, full test:browser worker workflows and hosted diagnostics export/pointer checks pass. Author verification remains pending. No 60-minute soak or tablet result is claimed.

## Still pending

- 60-minute mixed-workload soak, early/late comparisons on populated projects and actual tablet measurements.
- Complete gesture-to-React-commit/presentation timing and parent propagation for all file/import/preview operations.
- Per-workspace subscription/resource accounting, audio buffers/voices, asset URL ownership, response sizes and backend internal phases where public telemetry exists.
- Scene overview now records explicit thumbnail requests, cache size, stale-result rejection and image painting. Broader asset dependency qualification remains pending.
- Persistent issue navigation improvements and a guided performance baseline comparison.

This increment supplies evidence collection and bounded retention. It does not establish that the previously reported long-session slowdown is repaired or that its cause is known. Refresh Studio to load these frontend changes; no backend restart is needed.

## Checkpoint commands

These explicit files also contain earlier uncommitted browser work. Review their complete changes before staging. User projects, desktop files, vendored contracts and caches are excluded from this list. The agent has not staged or committed anything.

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
git diff --stat -- browser/src/diagnostics.ts browser/src/DiagnosticsPanel.tsx browser/src/runtime.ts browser/src/preview.ts browser/src/App.tsx browser/src/layout.ts browser/src/StudioSettings.tsx browser/src/EmulatorDock.tsx tests/browser-diagnostics.test.cjs tests/run-browser-tests.cjs tests/browser-runtime-check.cjs tests/browser-website.cjs tests/browser-host-entry.ts browser/DIAGNOSTICS.md BROWSER_STUDIO.md BROWSER_REBUILD_PLAN.md
git add -- browser/src/diagnostics.ts browser/src/DiagnosticsPanel.tsx browser/src/runtime.ts browser/src/preview.ts browser/src/App.tsx browser/src/layout.ts browser/src/StudioSettings.tsx browser/src/EmulatorDock.tsx tests/browser-diagnostics.test.cjs tests/run-browser-tests.cjs tests/browser-runtime-check.cjs tests/browser-website.cjs tests/browser-host-entry.ts browser/DIAGNOSTICS.md BROWSER_STUDIO.md BROWSER_REBUILD_PLAN.md
git diff --cached --stat
git commit -m "Add bounded browser diagnostics and performance tracking"
```


## Reported long-session lag — 27 November 2026

Author reports persistent lag across all workspaces after more than 30 minutes
of browser use, remaining slow after Stop. The roughly 10 GB observation was
later attributed to the power profiler and is not evidence of Studio memory use. Root cause and author acceptance remain unresolved.

Active telemetry now names queued/executing operations with bounded IDs, parent
IDs and ages, without retaining payloads. A single reference-counted visible-tab
heartbeat reports event-loop delay even without longtask support. Hidden tabs and
visibility transitions are excluded. Logic content measurements, changed bounds,
node rebuilds, flow renders and route-layout CPU time are also recorded. These
are diagnostic changes, not evidence that the reported long-session lag is fixed.

Six diagnostics model tests and production build pass. The fresh-project GUI
journey passes 20 checks; after it settles, a 1.5-second idle sample reports zero
flow renders, node rebuilds, bounds changes or content measurements.
`tests/run-browser-api157-check.cjs --preview-soak` exercises 3,000 PreviewHost
advances and 6,000 inputs, Stop and worker disposal. Renderer working set was
roughly 260–320 MB in this Electron run; worker disposal released additional memory.
`--preview-complex-soak` repeats 3,000 advances and 6,000 inputs through a map,
ordinary Find/current-facing query, shared tail and captured typed receiver. Its
49 worker checks pass; sampled renderer working set peaks around 388 MB.
Reports are `dist-test/browser/preview-soak.json`,
`preview-complex-soak-memory.json` and `flow-overhaul/idle-performance.json`.
These accelerated Electron cases do not qualify Firefox, an author's project,
wall-clock long-session use, or hardware. Capture timings from the affected live
tab before refresh, then compare with the new active-operation/stall telemetry.


## Crash recovery and Firefox investigation — 27 November 2026

The previous in-memory-only diagnostics could not be exported once the page went
blank. Studio now writes a bounded diagnostic checkpoint every five seconds and
on uncaught/rejected/render errors and page exit. Two session records are retained,
each at most 192 Ki characters, with 24 rolling samples, 60 recent events, 20 errors
and 64 active-operation details. No source, assets, request values or project saves
are written. Storage refusal/quota failure disables that recorder without breaking
authoring. After reopening, Settings offers **Previous session diagnostics** and
**Export previous session**, before any project is opened. A renderer OOM can only
leave the last completed checkpoint; this is not recovery of unsaved project work.

A root React error boundary also provides a diagnostic export when a render fails.
A confirmed hot-reload compatibility bug was fixed: a retained diagnostics instance
from before active-operation detail was added could make the updated Settings
panel dereference a missing field and throw. A legacy-shaped instance is now handled
without replacing the worker or the project. This does not establish the reason
for the reported long-session lag.

A Firefox test harness launches an isolated repository-contained profile and
samples only that instance's process tree. It never attaches to the author's
Firefox profile. Current runs:

- Direct worker and PreviewHost: 10,000 advances each, without 10 GB growth.
- Rendered editor: 5,000 input cycles, including actual UI scheduling and Stop.
- Expanded Logic with the map/Find/typed receiver fixture: 2,000 input cycles and
  Stop. The earlier baseline was bounded by a 180-second test ceiling, with samples
  through at least 2,200 cycles. The corrected run finishes within that ceiling.
- Mixed source work: 1,000 visual edits against a 256-frame spritesheet, with
  periodic source undo/redo and preview restarts. No multi-gigabyte growth reproduced.

These test profiles use roughly 1.0–1.2 GB across Firefox processes; the largest
individual-process readings are test measurements only. The earlier roughly
10.7 GB attribution was corrected to the power profiler.
This is a measured negative reproduction, not long-session or project qualification.
The reported failure is now understood to occur across workspaces after more than
30 minutes. Short or accelerated tests do not establish its cause or resolution.

## Confirmed client work and retention fixes

At 1,200 expanded-flow input cycles, the baseline performed 7,314 flow renders/
route layouts and 2,464 framebuffer paints. Stable FlowCanvas props and memoization
reduce that to 11 flow renders and 12 paints. Framebuffer drawing now depends on
pixel content/dimensions, does not reset unchanged canvas dimensions, and reuses
one ImageData allocation. Unchanged snapshots no longer repaint the device.
Decoded audio buffers now release on Stop or a restart-required invalidation;
Pause/Resume retains them. Resource tests cover 100 Run/Stop cycles.

The backend preview remains resumable after client Stop because the public API
only supplies suspension. See [OS_PREVIEW_MEMORY_REQUEST.md](OS_PREVIEW_MEMORY_REQUEST.md)
for the confirmed public-command evidence and the requested disposal operation.
This is not proof of the cause of the age-dependent lag.

Commands (all use disposable repository-contained profiles/projects):

```powershell
node --experimental-strip-types --test tests/browser-crash-diagnostics.test.cjs tests/browser-diagnostics.test.cjs
node tests/run-browser-crash-recovery.cjs
node tests/run-browser-preview-resource-tests.cjs
node tests/run-firefox-preview-soak.cjs
node tests/run-firefox-preview-soak.cjs --raw
node tests/run-firefox-preview-soak.cjs --editor
node tests/run-browser-api157-check.cjs --preview-complex-fixture
node tests/run-firefox-preview-soak.cjs --editor --complex
node tests/run-firefox-preview-soak.cjs --mixed
```

Production build and 12 diagnostic model tests pass. The actual UI test simulates
an old diagnostics instance, deliberately crashes its renderer, reloads and exports
the recovered report, with no automatic project save/replay. The 20-check flow GUI
journey passes after the render changes. Firefox reports and memory samples live
under `dist-test/firefox-preview/`; crash captures/reports and render comparisons
are under `dist-test/browser/`. Author verification of long-session responsiveness remains open.


Frontend faults retain at most 10 records with at most 12 sanitized frontend code
locations each. Exception messages, origins, URL queries, filesystem paths and
request values are excluded. The crash UI check also forces a React render failure,
checks the export fallback and verifies that those code locations persist.


## Updated session-wide scope and history finding

The author's corrected report is lag across workspaces after more than 30 minutes;
the 10 GB observation is not Studio evidence. See [SESSION_PERFORMANCE.md](SESSION_PERFORMANCE.md)
for the measured original-artwork history-copy defect, its repair and the real-time
window-aging test. A 1 MiB artwork payload previously added about 201 MiB of retained
heap over 100 position changes. The corrected history adds about 0.2 MiB of metadata
and preserves all undo steps and original artwork versions. Real PNG import, pointer
movement, full undo/redo and fresh archive reopening pass.

Window age and passive input-to-next-frame measurements now supplement backend
operation and heartbeat timings. The listener/timer test verifies cancellation on
hide and teardown. Reopening Settings must not be required before a stall for these
measurements to enter the bounded crash checkpoint.


The real-time session run completed at 36.15 minutes with 216 workspace switches.
Its median switch time was 14 ms both early and after 30 minutes, with no sustained
age-only slowdown reproduced. Read `dist-test/browser/aged-session-summary.json`
for the phase/workspace breakdown and qualification limits. The original-artwork
history defect was measured separately and fixed without truncating undo history.

## Scene artwork thumbnails

`artwork.thumbnailRenders` counts actual thumbnail PNG encodes in the Scene
canvas, layer list, selected-artwork picker and animation previews. It should
stay unchanged during ordinary property edits, selector search/sort and preview
ticks when their pixels are unchanged. Each consumer drops removed frames from
its cache and releases the cache on unmount. Collapsing the artwork browser
drops hidden library previews; reopening may encode those thumbnails again.
This is separate from runtime
framebuffer drawing and does not add a telemetry timer.

## Author-facing diagnostics

Studio resolves API paths to stable authored identities before presenting errors.
Names always come from the current project. A diagnostic has a reusable explanation,
a linked source chain, optional affected object/property, and untouched technical evidence.
Links select the workspace, logic layer and item; property links focus its inspector control.

Use publication records for response-local flow nodes, never split generated IDs or
guess a source by a similar name. Ambiguous, stale or absent records fall back to the
closest verified route/Scene. Unknown errors retain their evidence and navigation;
do not invent a remedy. Validation never changes the project.

Initial coverage: Scene/machine/State/trigger chains, direct response nodes and
ordinary-flow publication records; directional occupancy and Facing restrictions.
Use this common context in execution, target and build cards. Other existing specific
explanations remain intact. Future reason adapters extend this model, not the UI.
Nested callable expansions and diagnostics with only a package-wide path remain
coarser until an exact public/source mapping can be established.
