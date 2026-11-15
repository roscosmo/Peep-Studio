# Live screen-object editing (API119 baseline, API143 extension)

Extends [API118 preview-aware editing](Preview_Aware_Editing_API118.md).
[API120 Scene dependencies](Scene_Dependency_Editing_API120.md) subsequently
allows unrelated Scene edits to preserve preview with guarded destinations;
the other-Scene restart restriction below describes the API119 baseline.

`service.hello.preview_editing.version` is now 4 (API119 originally reported 2;
API120 reported 3). Its `live_visual_patch` object advertises `object.defaults`
properties `x`, `y`, `visible`, and `inverted`, for screen-space
objects in the currently active Scene. Use existing `object.set_defaults`
commands, normal project revision checks, undo/redo and explicit Save.

## Successful update

The edit response returns `preview_update: "visual_updated"`, the unchanged
`preview_revision`, and `preview_snapshot` containing the refreshed framebuffer
and runtime snapshot. Adopt the new project revision and display that snapshot.
Do not reset preview, advance its clock, re-enter States, replay input, or stop
and replay audio. This uses the existing renderer and executor, not a separate
editor rendering implementation. The candidate is privately copied and rendered
before source/history publication; no preview package build is invoked.

Machine state, variables, inventory, elapsed time, timers, animation phases,
effects, input focus and audio ownership are retained. Existing effects and
State masks keep their normal precedence. Changed defaults persist in the
preview's source copies so later activation does not restore obsolete defaults.
Undo/redo use the same classification and staging; Save persists source normally.
The `preview_snapshot` field is null when no live visual result is available.
Like `preview_update`, document-only responses may repeat the last result.

## Conservative limits

Restart remains required for:

- World/variable-position-bound actors and menu-owned objects.
- Changes outside the active Scene, dimensions, assets, animation bindings,
  frame selection, text content, logic and all other executable source changes.
- Edited properties currently differing from their authored defaults at runtime,
  or overridden by an active State.
- A pending menu transition, or a mixed batch containing unsupported changes.

A restart-required change still follows the existing audio-stop handshake.
There is no partial application of a mixed transaction. If a supported patch
fails to render, `PREVIEW_VISUAL_UPDATE_FAILED` rejects the edit without changing
source revision, undo/redo history or the running preview. Structural validation
and readiness restrictions remain intact. Readiness may encode changed source;
this feature avoids replacing the live executor, not all validation work.

The browser PoC consumes the refreshed snapshot and checks live visual edits and
undo in pet and dungeon. Native regression tests cover position/visibility,
state and audio retention, save/reopen, restart fallbacks and rendering failure.
This does not qualify Android performance or firmware live editing. Deep-copy
staging adds transient host memory cost; large-project costs remain to measure.

## API143 authored inversion extension

Use the existing public transaction, not a temporary gameplay effect:

```json
{"kind":"object.set_defaults","scene_id":"main","object_id":"sprite","properties":{"inverted":true}}
```

Missing `defaults.inverted` means false. Undo restores an originally omitted key,
not a newly authored false value. Undo/redo apply to the current running game;
they do not rewind time, State, variables, clips or effect phases. A temporary
invert effect still composes with the authored base through the normal renderer.
A live change neither cancels nor restarts that effect or an active clip.

Inversion additionally refuses live patching when the executable graph declares
an inversion writer for the object, or contains a legacy inversion action for it.
This is deliberately conservative even before that writer executes: a runtime
write equal to the previous default is not evidence that the property is unowned.
Other property writers (for example clip frame selection) do not exclude inversion.
World-bound objects, menu-owned objects, active-State inversion overrides and
pending menu transitions retain the restrictions above. Debugger edits still
require stopping the debugger. No gameplay or export semantics change.

`preview_update_reason` is null for successful live/preserved updates or no running
preview. Restart-required results can report `world_object`, `menu_object`,
`inversion_writer`, `runtime_override`, `state_override`, `pending_modal`, or
`execution_change` for changes outside the live subset. Discovery publishes the
reason field and visual exclusion codes. Reasons describe eligibility, not a
failed authored transaction. As before, a successful restart-required edit accepts
the source but invalidates preview; Studio must not silently restart it. Audio stop
acknowledgement can be required before that edit is accepted.

Apply the returned project revision and `preview_snapshot` for `visual_updated`.
Do not send a reset, extra time advance or audio replay. History uses identical
eligibility rules; an override that becomes active later can exclude a live undo.

The actual API143 packaged worker passed public command, active invert-effect,
State/time preservation, undo/redo (including after time advancement), ZIP
Save/reopen and same-value runtime-writer exclusion tests in desktop Edge.
Host tests also cover simultaneous clip/effect preservation and existing render
failure atomicity. This does not establish Android latency. The tested candidate
must be committed and published before Studio can consume the extension.

## API143 transaction cost correction

The public operation and response contract are unchanged. Defaults-only command
batches retain unchanged asset records; mixed batches retain the general private
copy path. All existing final validation still runs. Execution projection privately
copies map records it can materialize, without copying unrelated sprite/audio
catalogs. Live-edit classification compares shared resources and exact source
values instead of serializing and hashing whole bundles.

Repeated execution diagnostics are reused only for the same bundle within one
request, with private returned results. Nothing is reused across revisions on that
basis. Immutable compiled-frame base64/hash metadata uses the existing bounded
session cache and invalidates when frames differ. Cache clearing on project load,
byte limits, history isolation and external asset validation remain in effect.

Studio should continue serializing authoring and preview requests with the current
revisions. There is no new endpoint, delta response or permission to skip diagnostics.
Full documents and compiled-frame metadata are still returned; response serialization
and transport therefore still scale with catalog size. The measured desktop
4,097-frame median improved from 452.5 to 154.6 ms (seven edits, actual packaged
worker); this is not an Android or worst-case latency guarantee.
