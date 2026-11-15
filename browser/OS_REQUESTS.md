# Pending OS requests

Recorded 2026-11-15. Continue independent Studio GUI work while OS is unavailable. These notes are not authorization to modify the OS repository or user projects.

## Complete enemy duplication

User-reported blocker: duplicating the configured Enemy and placing the copy fails with `ACTOR_ASSEMBLY_INVALID: 'object_writes'`, including on empty map cells.

Required authoring result: duplicate the complete object setup, including its reusable behaviour instance and bindings, then place it independently without reconstructing its logic. Preserve shared behaviour definitions and independent per-instance state/properties. Verify normal public transactions, undo/redo and save/reopen.

Status: addressed by published API143, revision 5e85ad2ae579f0706184a834c6fc11b5620abcbb, now installed in Studio. Studio worker regression passes duplication, independent entity bindings/shared definition, undo/redo and save/reopen. Full Studio Map workflow verified in isolated browser storage: select original, Duplicate object, real pointer placement at cell (6,5), Undo, Redo, Save, browser reload and archive reopen. Assertions confirm collision, artwork, properties, writer/Target bindings, independent entity IDs and shared behaviour definition; original entities and routing bridges remain unchanged.

## Play SFX inside reusable behaviours

Required authoring result: an Enemy behaviour can use the same Play SFX action and sound selection as ordinary machine logic, without a relay machine or forwarding events solely for audio.

Verified against Studio's bundled API140 runtime, revision `81112f9667da4683d0271e25fe984895aaf6095a`: a public transaction accepts the action as editable source, but execution validation reports `INSTANCE_SOURCE_INVALID` at `scenes[main].machine_logic.instance_behaviors`, with `SMG1: behavior actions must be property operations or named self SEND`.

OS needs to assess and expose behaviour sound execution through public authoring and preview, and identify device-export support separately. Preserve event order and the existing audio consumer protocol. Studio can then enable the ordinary Play SFX control for reusable behaviours.

Status: OS limitation addressed in API143. Studio now exposes Play SFX directly in behaviour responses, plus Play effect, Play clip and Cancel clip with Self/existing visual bindings. No completion callbacks or relays are generated. Existing Studio audio acceptance passes actual Web Audio start and save/reopen on API143; mounted Studio action-inspector tests now pass SFX selection and actual Web Audio playback, Shake/Invert switching and rendered effects, active clips, cancellation, instance isolation and subsequent archive save/reopen. Shake → Invert incorrectly retained amplitude; Studio now removes that field. Full Map-canvas duplicate-button/place interaction, undo/redo and save/reopen now pass tests/browser-map-duplicate-ui.cjs. The earlier API140 rejection above is historical.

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

## API143 integration verification

Runtime and 417-file contract snapshot are pinned to 5e85ad2ae579f0706184a834c6fc11b5620abcbb. Runtime ZIP SHA-256 verified against the delivery. Studio initialization enforces API143/protocol 1 and the matching revision. Both offline integrity checks pass. Existing patrol workflow passes. New regression tests complete duplication/history/persistence and admission of behaviour Self inversion. Visibility latency and live authored inversion remain open: runtime effect inversion is not the same operation as live editing an object default. Physical HW6 and Android are not qualified by these Studio tests.

Map UI acceptance uses an isolated Electron browser profile and real pointer events against Studio at localhost:5174. No user project was loaded or modified. The fixture is generated by tests/browser-api143-check.cjs, then imported through the normal Open control. The screenshot is retained in dist-test/browser/duplicate-ui.png.

## API143 duplication replaces shared callable references (open)

Reproduced against the published API143 worker, revision `5e85ad2ae579f0706184a834c6fc11b5620abcbb`, in a disposable Studio-authored project with two States and two linked Cell clear flowcharts.

Before `scene.actor.duplicate`, both Scene and behaviour graphs contain `flowchart_links` mapping placement aliases to project `flowchart_definitions`. After duplication, those links disappear and the behaviour contains embedded `flowcharts` under the same aliases. Calls, conditions, actions and continuations survive; `execution_issues` is empty. The conversion persists through public Save/archive reopen. Undo restores the links.

Please preserve the authored shared-definition references when duplicating an instance. Duplication must not silently turn a shared project definition into an independent embedded copy. Keep unrelated Scene links, source definitions and graph metadata unchanged. Verify typed callable conditions, pass/blocked continuations and actions, not only legacy inline decisions.

Studio previously displayed only linked placements and dropped their layout during cleanup. Studio now reads both linked and embedded flows for canvas, hierarchy and layout, without inventing a shared link or altering source on load. This recovers visible existing embedded logic but cannot reconstruct the lost definition identity safely.

The earlier Map duplication acceptance above used legacy inline decisions; it did not establish callable-flow or arranged-layout preservation. New regression: `tests/browser-callable-duplicate-check.cjs`, exercising actual callable branches, custom positions, duplicate, undo/redo, archive save/reopen and embedded editing. Runtime correction must arrive through a new published browser artifact; Studio has not modified OS or vendored contracts.

Studio verification for this regression passes: both typed callable nodes and blocked wires render before/after duplication, Undo/Redo and archive reopen; saved flow positions survive pruning; machine dragging translates both flows; embedded naming remains editable. The real Map Duplicate/click-to-place test now uses the callable-flow fixture and checks both flow positions after duplication and fresh reopen. No user source was edited.
