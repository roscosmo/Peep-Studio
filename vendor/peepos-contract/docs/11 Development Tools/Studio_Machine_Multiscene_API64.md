# Studio Machine Multi-Scene API 64

Status: public shared-backend admission enabled, 2026-09-28. Development-restricted;
not shipping admission. No firmware or wire-format change in this increment.

## Discovery And Supported Subset

Use `service.hello.scene_machines`, per-scene discovery and whole-project build
issues. Service API is 64; `hw6_machines_resident_v1` profile revision is 4.

- One to eight scenes, all using machine logic and continuous interaction mode.
- `retain_state` and `scene_activated` advertise runtime/export support.
- `scene_replacement` advertises direct-input exits and `play_sfx` only.
- Per-scene replacement discovery is `machine_scene_replacement`.
- At most seven outgoing SFX actions; combined exit/startup audio must fit the
  native eight-cue batch. Exact destination output admission still applies.
- Named/addressed/timer exit chains, outgoing variable/state/timer mutations,
  mixed execution models, calendar bindings and shipping export remain excluded.
- Every scene receives display-budget admission, not just the entry scene.

Use existing authoring operations and normal `project.build_package`. No frontend
encoder, schema fork, budget implementation or remembered-menu mode is needed.
Unsupported or mixed exit actions must remain build issues, not be discarded.

## Lifetime And Presentation

Retain State defaults off and remembers only a machine's last committed selection
within the package session. First visits and non-retained machines initialize
fresh. Leaving a scene stops its machines; they do not run in the background.

Scene variables, animations, timers and PRNG initialize fresh on scene return;
package variables continue. Scene Activated runs after all restored/default
selections exist. Appearance flowcharts run only if explicitly called there.
Old transition actions are not replayed. Shell Resume preserves the existing
scene and local values without another Scene Activated event. Reset/restart
discards retained selections. This is not saved-game persistence.

Replacement prepares and admits the destination privately. Failure leaves the
source and committed retention intact and consumes the failed request without
automatic retry. Successful replacement invalidates old queued inputs/timers.
Exit cues precede startup cues; existing audio may continue across replacement.
Shell suspension still discards package audio with silent Resume.

## Evidence And GUI Next Step

Readable source: `build/retained_pet_hardware/pet.peepproj`.
Reference artifact: `build/retained_pet_hardware/retained_pet.egg`.

- Size: 17,888 bytes.
- SHA-256: `178e1fa63f0be0f0aa81a339d05dace4964849e212ef709b0c396107c75883ca`.
- Public build from the persisted source is byte-identical to the tested egg.
- User confirmed retained pet conditions on scene return, fresh LOCAL TEST values,
  shell Resume preserving value 1, reset restoring healthy conditions, and the
  corrected static-scene sleep/return behavior.

See [[HW6_Machine_Scene_Replacement_Validation]] for observations and limitations.
No new current measurement or public Studio UI hardware run is claimed.

Studio can integrate the advertised controls now and use this readable source
for its normal preview/save/reopen/build workflow. Preserve explicit startup
actions and the difference between scene return and shell Resume. Report the
source commit and normal public artifact hash for the next Studio handoff.
