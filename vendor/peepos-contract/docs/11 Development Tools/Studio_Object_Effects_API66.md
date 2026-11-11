# Studio Object Effects API 66

API 66 enables transient sprite effects through normal `project.build_package`.
The machine profile `hw6_machines_resident_v1` is revision 5 and remains
`development_restricted`, not shipping admission. No firmware or wire-format
change is needed beyond the tested MPR1 v6 implementation.

## Discovery And Limits

`service.hello.scene_machines.object_effects` and each machine scene's
`object_effects` now advertise `runtime=true` and `export=true`.
Existing source commands, undo/redo and save/reopen remain unchanged.

- `maximum_instances=64` remains the host representation limit.
- `maximum_device_instances=8` and `maximum_device_targets=8` are device bounds.
- The export profile repeats those bounds as `maximum_object_effect_instances`
  and `maximum_object_effect_targets`; `object_effects=true` and
  `object_effect_kinds=[invert, shake]` identify support.
- At most eight distinct target sprites may have authored effect starts per scene,
  even if an author expects them to run sequentially. This conservatively fits
  the eight persistent runtime slots; replacement uses the same object's slot.
- Definitions share the existing 32-entry action-effect catalog with other actions.
- Duration and step are positive uint32 milliseconds; invert amplitude is zero,
  shake amplitude is 1..32767. These are representation limits, not promises of
  achievable panel cadence. Late frames sample current phase without replay.
- Effects keep the CPU awake while active. No low-current claim accompanies export.

Both source readiness and public decoded-package admission reject more than eight
targets with `MACHINE_OBJECT_EFFECT_CAPACITY`. Whole-project readiness and all
existing scene, audio, animation and package budgets still apply. Studio must not
use private encoder options or implement an alternate compiler.

## Authoring Semantics

Use `scene.machines.set`, exclusive `machine.effect_writes` ownership, and the
existing `object.play_effect` action with `object_ref`, `effect`, `duration_ms`,
`step_ms`, optional `amplitude` and optional addressed `completion`.

Effects are supported on owning-machine routes, including routes reached through
named events or scene activation. Flowchart effects, ownerless handlers and
scene-exit effect actions remain rejected. A timer may send an addressed event
to the owning machine. No new node or command is required by the backend.

Only one modifier runs per object. Replacement cancels the old completion; a
natural finish delivers its optional event once after clean restoration. Base
animation continues. Shell pause freezes effect time; Resume continues remaining
time. Scene replacement cancels; reset does not preserve an effect. Ordinary
playback cannot overwrite frames while the effect owns output.

## Evidence And GUI Handoff

Hardware bench confirms invert/shake cadence, replacement in both directions,
no carry-over on scene exit, and continuation after shell suspension. Concurrent
eight-effect stress and exact optical frame timing remain unverified; native tests
cover bounded ownership and failure handling. The subsequent real-SFX/effects
bench confirmed ordinary coexistence, shutdown at 3.2 V and normal recovery at
3.8 V. Playback starting before shutdown was tentative, so active-playback
interruption remains provisional. See [[HW6_Effect_SFX_Coexistence]].

Normal public build of `build/object_effect_bench_10s/effects.peepproj` is
byte-identical to the internally built, hardware-tested ten-second bench:

- Size: 16,772 bytes.
- SHA-256: `f3e1f0631c13a0113b25343c0f2f2b5fb3a8715bcc47825f8cf190eab95c2828`.

GUI can integrate discovery, effect controls and build issues now. A Studio-built
artifact has not yet received a separate hardware run. Keep the fixture readable:
ten-second effects, 120 ms steps, RUNNING/DONE labels and ordinary shell access.

## Pet Integration Handoff: 2026-09-29

Build on the readable pet project: add machine-owned invert/shake actions and
real SFX to care actions while preserving independent condition machines and
addressed events. Respect separate property/effect ownership. Use discovery,
whole-project readiness and normal `project.build_package`; development-restricted
status is unchanged. Supply source commit, egg hash/size and clear controls for
the next hardware run. Stay within resident audio/package budgets.

Preserve effect replacement, scene-exit cancellation, effect pause/resume and
audio discard with silent resume. The four UI recordings are source assets for
future shell work, not integrated shell navigation sounds.

Callable flowcharts already support explicit `run_flowchart` actions under API 61.
Fixed-cadence periodic timers remain a separate future increment. Keep existing
one-shot/restart semantics until advertised; do not add a frontend scheduler,
encoder workaround or implicit flowchart polling.
