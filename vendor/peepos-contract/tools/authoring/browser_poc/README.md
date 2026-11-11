# Browser execution proof of concept

This is an isolated static-site assessment harness for PeepOS's existing public
authoring service. It is not Studio, a replacement executor, or a new firmware
feature. It does not change either canonical example.

## Build and open

Maintainer preparation, from the PeepOS repository:

```powershell
python -B tools/authoring/browser_poc/build.py
```

This writes `build/browser_poc/`: a static page, worker, backend ZIP, example
archives and native reference results. Publish that directory on any static
HTTP(S) host. End users only need a browser. The site makes no authoring RPCs to
the host: Python, editing, preview and egg generation execute inside the worker.
The host only serves files; the pinned Pyodide distribution is fetched from CDN.

For local developer inspection (not an end-user requirement):

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory build/browser_poc
```

Open `http://127.0.0.1:8765`, initialize, run parity checks, and open an example
copy. Run unlocks browser audio. The directional and A/B buttons issue short
press/release pairs, not held controls. Backgrounding pauses preview; Run resumes
it with a fresh held-input snapshot. Stop settles audio before editing/replacement.

Save downloads a project ZIP. Reimport it through the file picker to reopen.
Build downloads an egg. Nothing writes into the original example directories.
Projects currently live in memory; do not close the page before downloading
your work. There is no IndexedDB persistence, offline cache or autosave yet.

## Qualification

`scenarios.py` is shared by native Python and browser Python. Both examples use
public service operations for load, egg build, deterministic input/frame checks,
Scene rename, undo/redo and save/reopen. Separate, explicitly incremental draft
projects test nullable entry and saved unfinished source; Run/build must refuse
those drafts. Legacy examples are not implicitly converted to incremental mode.

Maintainer browser automation uses Playwright and an installed Chromium browser:

```powershell
# Set PLAYWRIGHT_MODULE to your installed Playwright module if not on Node's path.
# Set BROWSER_EXE to an installed Chromium/Edge executable if required.
node tools/authoring/browser_poc/smoke.cjs build/browser_poc
python -B tools/authoring/browser_poc/test_archive.py
```

The automation serves static GET requests only, launches the page, compares eggs
and sampled frames with native references, exercises dungeon menu open/navigation/
back and audio stop receipts, verifies a rename causes zero service-level build
calls, downloads a saved archive and reimports it in a fresh page/worker.
Evidence goes to `build/browser_poc/browser-results.json` and `browser-smoke.png`.
Playwright and the static test server are development tools, not deployed runtime
dependencies. Hearing audio and Android usability require human/device tests.

## Editing and compilation policy

- Apply/Undo/Redo do not automatically Run or Build. Save is separate.
- Applying changes stops preview; its source becomes stale. Run explicitly
  prepares the new source. No speculative edits to the running game.
- Continuing preview sends input/advance operations; it does not rebuild eggs.
- Audio bytes are prepared once per loaded/edited revision before Run and reused
  while navigating. The public audio-audition endpoint currently prepares a
  preview package for each cue. The measurement exposes that duplicated work.
- Measurements count the service module's `build_egg` and
  `build_preview_package` calls. Zero calls does NOT mean zero validation,
  asset processing or readiness computation. Python time and worker round-trip
  time are reported separately; neither measures display or speaker latency.
- No dependency-aware compiler cache or partial-execution policy is introduced.
  Existing preview/export restrictions remain authoritative.

The next performance work should distinguish: presentation-only edits, logic
edits, asset edits, and execution-root changes. Safe reuse needs fingerprints of
the affected dependencies and target profile. An explicit selected execution
scope can exclude unrelated drafts, but incomplete reachable logic must report
readiness errors, never disappear silently. Event receivers, shared behaviors,
Scene exits, menu scopes and resources all participate in dependency reachability.
Do not classify logic as disconnected merely because it has no input arrow.

## Evidence and limits

The completed desktop run also downloaded a renamed project and reopened it in
a fresh worker. Four archive rejection tests passed. Observed Python operation
times in that browser run (small samples, not a performance guarantee):

| Operation | Observed time |
| --- | --- |
| Scene rename | 1,231 ms; zero service-level egg/preview build calls |
| Preview reset | 522 ms |
| Audio audition | 509 ms median across two cues |
| Menu inputs | 19 ms median, 114 ms maximum across six press/release calls |
| Save | 983 ms |

### Diagnosis: edit cost is not just explicit compilation

Plain English: even changing a Scene name repeats substantial map preparation.
This matters because avoiding the Build button alone will not make editing fast.
The browser measurements and a separate native cProfile trace support the
finding; profiler overhead means its times are not browser timings.

Observed: the rename calls neither service-level build entrypoint, but takes
about 1.23 seconds in the tested browser. Expected for a future incremental
editor: preserve unchanged compiled dependencies and avoid full readiness work
for presentation-only metadata edits.

Evidence: native `AuthoringService._project_document_result` called
`build_readiness_issues` twice, including through `_scene_capabilities`. Both
entered `map_export.analyze_readiness -> _encode -> map_qualification._build`.
The profile recorded ten `compile_layered_map`/`compile_tiles` calls and 530
`_pack_frame` calls during one rename. Readiness encoding accounted for about
2.09 of 2.70 profiled seconds; this is instrumented native evidence only.

Root cause: the response's readiness/capability computation repeats encoding and
tile packing on unchanged content. Confidence HIGH for this rename path; no
claim that every edit has the same cost. Next: design dependency-keyed readiness
and asset reuse, then regression-test edits that really invalidate those results.
The initial PoC left the production service unchanged. The follow-up below
addresses that measured edit cost.

Desktop Edge with Pyodide 0.29.3 demonstrated byte-identical pet/dungeon eggs and
matching sampled frames against native Python. It used Pillow 11.3.0, jsonschema
4.23.0, referencing 0.36.2 and rpds-py 0.30.0. Native requirements remain unchanged
(Pillow 12.1.0 and jsonschema 4.26.0): passing these fixtures is NOT general
qualification of the older browser dependency versions. A production runtime
needs pinned, qualified dependency versions and broader asset/validation parity.

Not yet qualified: Android or other browser engines, touch/held input behavior,
large-project memory, precise audio priority/mixing, audible synchronization,
full game-path parity, offline use, durable browser storage, and partial builds.
The simple Web Audio consumer tests playback/stop ownership and volume; it is not
a hardware mixer simulation. This is a host preview, not firmware emulation and
not evidence about STOP2, LPBAM timing or device memory.

Imports are limited to 64 MiB compressed/expanded and 10,000 archive members;
absolute/traversal/duplicate paths and symlinks are rejected. Repeated example
loads remain in the worker VFS until reload, so this prototype is not a
long-session memory qualification. Import copies, undo history, decoded PNGs and
WebAssembly itself all add memory beyond the small egg sizes.

### Follow-up: bounded authoring reuse

The service now owns a context-local LRU cache for successful map readiness,
compiled layered maps and packed image frames. Its limits are 128 entries and
16 MiB of charged retained payload; Python object overhead is additional.
Loading/creating a project or shutting down clears it. It is neither persistent
storage nor a process-global cache. Oversized inputs/results bypass reuse.

Keys cover source content, map roles/budgets, profile and atlas file bytes.
PNG content changes invalidate reuse even when file size and timestamp match.
Imported map snapshots remain authoritative until explicit reimport. Only editor metadata and the
top-level Scene display name are excluded from the readiness key; all other
source changes conservatively recheck readiness. Errors are not cached. Map
record validation still runs on hits, and returned mutable data is copied.

Desktop Edge/Pyodide follow-up measurement: the same Scene rename took 211.9 ms
inside Python (226.5 ms round trip), versus the previous 1231.3 ms Python sample.
These are individual measurements, not latency guarantees. Regression tests
verify rename, undo, redo and Save perform zero readiness encodes and zero frame
packing calls after load. Relevant edits invalidate results. Export still runs
its real encoder; the rename can change source metadata hashes in the egg even
though its executable map admission requirements are unchanged.

The browser checks again passed pet/dungeon egg-byte and sampled-frame parity,
menu open/back, incomplete-project Run/build refusal, and archive save/reopen
in a fresh worker. No firmware or public protocol change is required. This is
reuse of unchanged dependencies, not partial compilation or permission to ignore
invalid connected logic. Android and the limitations above remain unqualified.

### Preview-aware editing (API118)

The public `preview_editing` capability now distinguishes metadata-only edits
from execution changes. Scene renames and editor layout edits preserve the
running preview instance and revision, including through undo/redo. The PoC
qualification exercises live rename/undo before suspending preview. Clients
must adopt the new project revision without resetting the preserved preview.

See `docs/11 Development Tools/Preview_Aware_Editing_API118.md` for outcomes,
audio-stop requirements and limitations. API119 adds a narrow live visual
subset: active screen-object default position and visibility, using the same
renderer without resetting execution. See
`docs/11 Development Tools/Live_Visual_Editing_API119.md`. The PoC displays
`preview_snapshot` from accepted edits and exercises visual edits and undo in
both fixtures. World/menu objects and other changes still require restart.

### Scene dependencies (API120)

The PoC also edits Room 2 while Room 1 keeps running, checks the stale-destination
report and verifies undo clears it without rebuilding preview. The service
blocks entry to edited destinations until an explicit restart; shared dependency
changes invalidate their users. See
`docs/11 Development Tools/Scene_Dependency_Editing_API120.md` for the public
response/error contract, conservative dependencies and remaining limitations.

### Preview rendering and scheduling

Browser preview renders visible results, not firmware LPBAM/sleep preparation.
Machine event-chain candidates defer raster composition until the accepted root
transaction is ready to commit. Final rendering still occurs on the private
candidate, so rendering failure cannot publish its state. One immutable map
background buffer is retained per executor and copied before sprite composition;
map identity, camera position and world/layer visibility invalidate it.

Preview snapshots include `next_update_ms`, a relative scheduling hint covering
animation phases, effects/clips and timers, capped at one second. The browser
uses elapsed monotonic time, subtracts time spent processing from the next delay,
and synchronizes time before input. It does not reset animation phase or replay
intermediate frames to catch up. Processing slower than an animation deadline
can still skip visible frames; Android performance must be measured on-device.
The hint does not change game timing or export/readiness semantics.

## API134 debugger qualification

`build.py` now runs `debugger_scenarios.py` natively and records its results in
`manifest.json`. `smoke.cjs` invokes the same public-service scenarios in the
Pyodide worker and requires exact parity. It uses disposable ordinary-machine
and map projects; canonical sources are not migrated. The worker `debugger`
operation is a PoC test hook, not a new public service command.

Build a separate test bundle (the normal build output need not be replaced):

```powershell
python -B tools/authoring/browser_poc/build.py --output build/browser_debug_qualification
node tools/authoring/browser_poc/smoke.cjs build/browser_debug_qualification
```

Use the existing `PLAYWRIGHT_MODULE` / `BROWSER_EXE` environment overrides if
Playwright or the browser is not available at its default location. Results are
written into that output directory as `browser-results.json` and
`browser-smoke.png`; the manifest records native expectations.

2026-11-06: desktop Edge with Pyodide 0.29.3 passed startup, input, stepping,
breakpoints, abort, timer advance, operand evidence, stale cursors and source
preservation parity, plus the existing pet/dungeon preview/build/edit checks.
This is automated worker/service qualification, not a Studio debugger UI or an
Android debugger test. See `docs/11 Development Tools/Preview_Debugger_API134_GUI_Handoff.md`
for precise scope, compatibility and the unrelated historical SFX golden mismatch.

## Combat workflow qualification (2026-11-09)

The example selector and parity checks now include the separate combat example.
`combat_scenarios.py` compares ordering, seeded results, pickups, progression,
menu/shell interruption, audio bytes, persistence and export refusal between
native Python and Pyodide. `smoke.cjs` also checks the real Web Audio stop receipt
and menu resume consumer. Pet/dungeon and debugger regressions remain included.

Desktop Edge qualification passed. See
`docs/11 Development Tools/Combat_Browser_Qualification.md` for exact scope and
reproduction. Android combat performance and device export are not claimed.
The separate tested bundle is `build/browser_combat_qualification`; the ordinary
build command also includes combat. Existing canonical projects are unchanged.
