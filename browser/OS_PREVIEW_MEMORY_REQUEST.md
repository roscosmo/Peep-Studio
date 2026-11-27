# PeepOS request: release stopped preview without losing authoring history

API159, pinned revision `06d9e76c4ad443f53ec41a0f9171406a65380c45`.
This is a request, not an implemented public capability.

The author reports long-session lag across all workspaces, persistent after Stop,
and a blank page. The roughly 10 GB memory attribution was later corrected to
the power profiler and must not be treated as Studio allocation evidence.
The age-dependent slowdown is not yet reproduced. Do not label this report a
confirmed PeepOS memory leak.

## Confirmed lifecycle issue

Studio Stop currently sends `project.preview_suspend`, completes admitted audio
stops, then clears the client's snapshot and held-input state. API159 discovery
lists suspend/resume/reset and debugger operations, but no preview discard or
dispose operation. The actual packaged worker retains a resumable preview after
this client Stop. Closing the worker releases additional process memory, but that
would destroy the live authoring session and undo history, so Studio must not do
that silently as a Stop workaround. Reset starts gameplay and is not disposal.

`node tests/run-browser-api157-check.cjs --preview-soak` proves retention using
a fresh project and an ordinary Rectangle, after 3,000 advances and 6,000 inputs.
It intercepts returned public preview snapshots, calls Studio Stop, restores the
last suspended snapshot to a test consumer, then resumes without any reset.
The original preview resumes successfully; the preview-reset counter is unchanged.
The test then stops and disposes only its disposable worker.
See `dist-test/browser/preview-stop-retention.log` and `preview-soak.json`.

Equivalent public lifecycle:

1. `project.allocate`, then `project.create` with `terminal_order_v1`.
2. Add an ordinary Rectangle with `object.add` through `project.apply_commands`.
3. `project.preview_reset` with returned project revision, Scene `main` and
   `scope_host:{version:1}`. Retain returned preview revision/scope generation.
4. Advance/input using returned revisions, then `project.preview_suspend`.
   Complete any returned audio-stop handshake; no audio is needed in this probe.
5. `project.preview_resume` with the returned revision and, when negotiated,
   `focus_generation` plus `held_sources:[]`. The same preview still exists.

## Requested capability and qualification

Expose an explicit public preview-disposal operation, discoverable as such, which:

- Stops input/timers/audio through their existing ownership handshake.
- Discards live preview instances, event queues and preview-owned allocations.
- Preserves loaded project source, file transport, asset identity and undo/redo.
- Does not execute Scene entry or start a replacement preview.
- Returns authored readiness separately from resource/lifecycle diagnostics.

Also expose bounded preview resource counts and allocation telemetry where possible,
so Studio can distinguish project history, compiled assets and live preview growth.
Exercise repeated Run/Stop, source edits, undo/redo, audio, dynamic objects and
populated maps in the actual packaged worker, including Firefox. No hardware
qualification is inferred from this browser request.


The later Studio investigation found and repaired repeated copies of original
artwork in editor undo history. This request remains a separate lifecycle/resource
improvement; it is not established as a prerequisite for resolving the reported
lag. See [SESSION_PERFORMANCE.md](SESSION_PERFORMANCE.md).
