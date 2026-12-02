# API165 integration — 30 November 2026

## Installed foundation

Runtime and contracts both pin `e455c1dd078cadf64286905d5ba9a4101b6a712c`, service API165 / protocol 1.
Release: `browser-api165-e455c1dd078c`, archive `peepos-browser-api165-e455c1dd078c.zip`.
ZIP SHA-256: `ce09771bc8b3de0b0ac249353cbd3dda195ed85b3c31c53857c09c7bde5c7904`.
Manifest SHA-256: `c8ef07bd1a82a127ef43d984684062b50bf9d5b9fab2e501d89857e80e9ed18d`.
The approved remote sync imported 496 files; the actual bundled distribution contains 22 verified files.
No local OS checkout or user project was opened or modified.

Studio accepts target registry versions 1–3 and gives individual action/context support precedence over deprecated aggregate categories. It does not substitute or reorder source to satisfy validation.

Existing Layers controls use `object.set_z_order` for same-layer reordering. These edits preserve live gameplay and use visual undo/redo. Cross-layer edits retain the existing bounded replacement path and restart behavior. The debugger still stops on source edits rather than retaining an invalid iterator.

New gameplay trigger exposure omits reserved START. Existing START bindings remain visible and Problems offers an explicit replacement input through `input_action.update`, retaining the binding identity and response wiring. Legacy shell actions are excluded from new action eligibility. Version-4 Prefab envelopes are accepted when attaching/duplicating existing definitions; new timer authoring is a separate increment.

Queued input releases no longer return the author from Map to Logic unless they actually introduce a pending operation. The mounted debugger regression reproduced this navigation problem and passes after the correction.

## Verified behavior

- Fresh worker identity matches the pinned contract declarations.
- The original daily `rtc_wait` transaction is accepted without a Menu. Calendar Pause Next stops at its deadline before response execution; inspection advances no time; Play executes the retained response exactly once.
- The original 84-case action-order audit now has **72 executions with preserved authored order**, versus 48 on API159. All 24 permutations of Move/Facing/SFX/Send after Clear pass in both ordinary responses and response-local flowcharts. The remaining 12 fail for a missing prior clear proof, repeated Move, or intervening position write. No self-checking Move was introduced.
- Full debugger worker and mounted UI regression passes: relative timers, playback/pause/step, SFX auditions, movement/Facing, clips/effects, group ordering, inspector and exact canvas markers.
- Native z-order preserves elapsed game time and machine State. Undo restores exact source. A 32-object stack preserves State overrides, logic and identities through undo/redo and fresh-worker reopen.
- A normal non-map terminal response builds, saves, reopens in a fresh worker and builds again. The old API159 blanket map-only restriction is superseded; target-specific operand restrictions still apply.
- Contract/runtime safety and target-policy tests: 15 pass. Browser TypeScript check passes.
- Full `npm run test:browser` passes, including 160 core model tests and packaged-worker Scene, flow, map, camera, session and reusable-Behavior workflows. Production browser build passes.
- The public input update used by START repair preserves response wiring and binding identity, with undo/redo. The separate legacy START archive import/repair GUI journey has not been qualified here.

Evidence: `dist-test/debugger/api165-integration.json`, `api165-hello.json`, `action-order-audit.json`, `calendar-rejection-evidence.json` (historical filename, now records `rejected: false`), `api165-regression.log`, `api165-layers.log`, and `api165-integrity.log`.

## Presentation work still to implement

This checkpoint upgrades and verifies the integration foundation; it does not claim the complete API165 authoring UI.

- Prefab timer declaration/receiver/expiry editing together, using project operations for linked definitions and Scene operations for local definitions; per-instance timer inspection and duplication qualification.
- Ordinary calendar trigger editing and State/local-time condition fields in existing contextual inspectors.
- Checked destination producer/value/consumer authoring, explicit flow input/output bindings and compatible joins, using `project.validate.checked_destination_analysis` for contextual availability. Reuse purple value paths and action diamonds; do not add action branches or silently convert existing checks/moves.
- Both checked movement consumers, pending debug presentation, ownership/staleness/one-use diagnostics, unfinished Save/reopen, history, strict preview and Build.
- Prefab/Behavior/Group terminology throughout ownership UI.

No new hardware, Android or long-duration qualification is implied. Calendar plus a pausing Menu remains a separately restricted combination.

Save/download current browser work, refresh Studio, then reopen to load the new worker. No companion backend server restart is required.
