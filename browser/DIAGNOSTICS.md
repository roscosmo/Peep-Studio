# Browser diagnostics foundation

Implemented 24 November 2026 as the first reconstruction increment. See BROWSER_REBUILD_PLAN.md for the remaining diagnostics/performance work. No new graph controls or user projects are part of this increment.

## Use

Open Settings -> Diagnostics. Refresh measurements updates the snapshot on demand. Export diagnostics downloads JSON; nothing is uploaded or saved into the game project. Operation error banners also offer Export diagnostics and identify the failed operation. Export before refreshing the browser: telemetry belongs to the current page session and is not persisted.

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
