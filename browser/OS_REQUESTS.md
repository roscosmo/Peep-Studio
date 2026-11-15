# Pending OS requests

Recorded 2026-11-15. Continue independent Studio GUI work while OS is unavailable. These notes are not authorization to modify the OS repository or user projects.

## Complete enemy duplication

User-reported blocker: duplicating the configured Enemy and placing the copy fails with `ACTOR_ASSEMBLY_INVALID: 'object_writes'`, including on empty map cells.

Required authoring result: duplicate the complete object setup, including its reusable behaviour instance and bindings, then place it independently without reconstructing its logic. Preserve shared behaviour definitions and independent per-instance state/properties. Verify normal public transactions, undo/redo and save/reopen.

Status: previously handed to OS; no updated runtime or confirmed fix has been received in this conversation. Recheck with OS when available rather than assuming the failure still exists in its latest checkout.

## Play SFX inside reusable behaviours

Required authoring result: an Enemy behaviour can use the same Play SFX action and sound selection as ordinary machine logic, without a relay machine or forwarding events solely for audio.

Verified against Studio's bundled API140 runtime, revision `81112f9667da4683d0271e25fe984895aaf6095a`: a public transaction accepts the action as editable source, but execution validation reports `INSTANCE_SOURCE_INVALID` at `scenes[main].machine_logic.instance_behaviors`, with `SMG1: behavior actions must be property operations or named self SEND`.

OS needs to assess and expose behaviour sound execution through public authoring and preview, and identify device-export support separately. Preserve event order and the existing audio consumer protocol. Studio can then enable the ordinary Play SFX control for reusable behaviours.

Status: confirmed runtime limitation; awaiting OS availability. The probe used a disposable project only. No application logic or user projects were changed by that investigation.

## Live inversion of placement objects

Required authoring result: toggling Inverted on a screen-placement sprite updates the running appearance without resetting gameplay. Undo/redo should behave the same way.

Verified on the same bundled API140 revision: applying `object.set_defaults` with `inverted: true` during preview returns `preview_update: restart_required` and no `preview_snapshot`. The published live-visual subset currently covers only `x`, `y` and `visible` on active-Scene screen objects. Firmware/runtime inversion capability does not by itself provide live authoring-update support.

Request: extend the public live visual-update path to inversion where safe, preserving running State, time and other gameplay values. Specify any exclusions for runtime overrides, menu or world objects. Keep revision checks, undo/redo and explicit Save.

Status: confirmed in a disposable project; pending OS availability. Studio's visibility update path is already integrated; inversion is not being silently treated as supported.

## Visibility-edit latency grows with unrelated asset content

Required authoring result: toggling a placement sprite's visibility updates appearance without a noticeable pause in gameplay.

Measured `project.apply_commands` round-trip times against the packaged API140 browser worker, excluding Studio React rendering:

| Disposable project | Visibility transaction |
| --- | --- |
| One sprite | 19–29 ms |
| 257 frames, 25 objects | 82–91 ms |
| 4,097 frames, 25 objects | 423–455 ms |

Studio serializes preview advances with authoring operations for revision safety, so a slow transaction delays preview. The backend returns the full document and computes validation/readiness information on this path. Asset-count scaling is measured; individual backend phases have not been profiled. These tests do not establish the entire cause of the user's roughly one-second pause in their own project.

Request: profile the live-visual transaction and assess how to avoid work proportional to unrelated project assets for small appearance edits. A supported efficient update path should retain atomic edits, revision handling, returned preview state, diagnostics and undo/redo. Studio must not bypass public transactions or conceal a gameplay stall with an optimistic checkbox update.

Status: performance issue reproduced in generated disposable projects; pending OS assessment. No user project was inspected or modified. Any backend correction must reach Studio through a compatible browser runtime artifact and contract snapshot.
