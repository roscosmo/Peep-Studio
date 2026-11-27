# Scene canvas view and game backgrounds — 27 November 2026

The Scene canvas **View background** chooses White, Black or the attached Map as
the editing surface. This is Studio viewing metadata, saved in the browser
sidecar per Scene. It does not change gameplay source, map attachment, readiness
or the emulator framebuffer. It is undoable/redoable and survives explicit
Save/reopen. Switching this view while preview runs does not stop preview or
request compilation, thumbnails or backend edits.

The API159 runtime property is separately labelled **Game background** in Scene
properties. White/Black are actual game clears for non-map Scenes; an attached
map requires Map under the published contract. These runtime choices are not
canvas viewing preferences. The older combined canvas/runtime control was
incorrect and is superseded here. Existing source is preserved on load.

If an older project saved White/Black as the game background while a map was
attached, Scene properties explain the repair: select **Game background → Map**.
The author can still use White or Black in the Scene canvas. Run reports that
known authored-path readiness issue before preparing sounds, so it does not
surface as AUDIO_AUDITION_FAILED. Repair is explicit and undoable.

## Map rendering and performance

Map shows the authored camera region using the existing Map editor's native
resolution tile compositor and cameraViewport helper. Atlas sampling is shared.
This is authored presentation; the emulator remains the execution view.
Screen-space artwork stays independently editable above the map.

After the map is first viewed, its renderer remains mounted while a plain view
is selected, so switching back reuses the same image. The cache excludes screen
artwork position, selection and navigation. Source images remain bounded to 32
entries and 32 MiB decoded bytes; stale asynchronous work is discarded. View
choices do not invalidate Scene entry previews. Actual relevant map/camera/world
or runtime-background edits retain dependency-scoped invalidation.

## Evidence

`node tests/run-browser-background-ui.cjs` passes 11 fresh-project GUI checks:
panel-local collapse/corner reopening at desktop/tablet widths; view-only source
comparison and zero backend work; history/Save/reopen; actual editor and emulator
pixels; map cache reuse; live map preview with audio while viewing White/Black;
painting/deletion/history; package Build from a plain editor view; and explicit
recovery of old incompatible source without audio-preparation errors. Reports
and captures: `dist-test/browser/background/`.

The separate worker map-placement comparisons continue to qualify runtime map
pixels and source boundaries, rather than editor viewing preferences. No new
API, physical-hardware or long-session qualification is claimed.
