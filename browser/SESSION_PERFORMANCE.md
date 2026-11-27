# Long-session responsiveness investigation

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
