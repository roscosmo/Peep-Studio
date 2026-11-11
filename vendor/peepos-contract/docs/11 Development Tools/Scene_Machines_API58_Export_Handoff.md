# Scene Machines Public Export: API 58

API 58 integration record. API 59 increases capacities without changing these
execution semantics: see [[Scene_Machines_API59_Capacity_Handoff]] for current
bounds, RAM costs and validation status.

## Current Boundary

`project.build_package` now builds eligible scene-machine projects through the
shared model-3 encoder. It performs source restriction checks, full container
integrity and machine record parsing, then conservative visual admission.
There is no Studio encoder or source rewriting. Firmware is unchanged.

This is development-restricted support, not shipping qualification. The internal
Studio pet artifact was reported working on hardware by the user. Studio's normal
public build now emits identical bytes. The cross-repo build workflow is closed
by artifact identity; a redundant installation of those same bytes is not required.
This does not claim a separately observed Studio-artifact installation or MSC test.

## Discovery

- Service API version: 58.
- `service.hello.scene_machines`: runtime/export true for the restricted subset,
  with the exact descriptor under `export_profile`.
- The same descriptor is `service.hello.package_export.machine_profile`.
- Profile ID: `hw6_machines_resident_v1`, revision 1.
- Per-scene `execution_model=scene_machines_v1`, `egg_export=true`, and the
  machine profile ID. `export_ready` remains a whole-project decision.
- Presentation selectors advertise runtime/export support in this subset.
- Source editing/preview may support more than export. Use `build_issues`,
  `export_ready` and the machine profile, not the broad host action/timer list.

## Supported Subset

Exactly one machine scene; no mixed execution models, scene replacement or
authored scene exits. Continuous interaction only. System HOLD START and Resume
remain supported; authored `exit_to_shell` is not admitted.

Four machines, eight total states, 64 objects, 32 combined variables, 32 lowered
events, eight timers, 16 routes, eight guards/outcomes/actions per applicable
list, and 32 presentation effects. Existing source validation can impose lower
limits on particular named event lists. One writer per variable/object property
and exclusive selector ownership remain mandatory.

Relative scene/state timers, explicit timer controls, addressed events, ordered
actions and seeded weighted outcomes are encoded. Calendar bindings are rejected;
they are not silently converted to relative timers. Object operations, render
requests and resident SFX are supported by the native format. The native chain
limit and eight-cue transaction limit remain unchanged.

Read-only selectors retain ordered predicates and a final fallback. Changed
visual selection restarts its clip; unchanged selection preserves phase.
Public export uses the existing shared resident-package and display limits.
Shipping builds are rejected.

Firmware route RAM compaction does not alter this profile or its package bytes:
[[Scene_Machines_RAM_Compaction]]. Machine-state admission is now independent of
the legacy descriptor limit, but remains eight pending a separate capacity increment.

## Visual Admission

The backend checks every Cartesian combination of selector output choices,
including conservative unreachable choices, up to 256 combinations. Above that,
export is blocked with a budget issue rather than performing unbounded work.
Machine states/overrides and object move operations contribute all possible
horizontal positions. Hidden animations count.

For each choice, the existing schedule/timing limits apply. Payload admission
uses the tighter of the step-band bound and a distinct-frame bound: six initial
full-frame bands plus changed bands times the product of distinct clip frames.
This relies only on identical repeated framebuffer inputs within an unchanged
playback program, not on incidental pixel equality or occlusion. Selector
alternatives do not play simultaneously. Firmware still performs exact
owner-side raster/packing admission at install and each changed transaction.

The compatibility report labels this method and retains per-choice analyses;
it does not claim measured current, latency or unrestricted content support.

## Artifact And Verification

Unchanged Studio source commit: `11e1bac4a3c00ad1c630f4817aedee2485b22976`.
OS source snapshot: `build/studio_pet_machine_bench/pet.peepproj`.

Normal public build: 16,816 bytes, SHA-256
`5bd84e4dfc2fd4b0fe419253e26d50404845c0306ad57b85cb90c58ca15b7e86`.
This is identical to the internal egg already installed and observed working.

`test_machine_export` covers public command identity, capability/readiness,
unsupported modes, selector budgets and corrupt machine records with valid
container checksums. The native firmware candidate test now consumes public
builder bytes and checks all twelve pet condition combinations and installer
preflight. Existing legacy/object export tests remain required regressions.

### Studio Closure: 2026-09-25

- OS API 58 commit: `7336e71bf16a607ca75d8ddea65fefae07a2f9d9`.
- Studio integration commit: `b7ac2b8a55bb95e2b335cf3347efdbbe19df747f`.
- Unchanged project: `examples/authoring/native_v2_pet_machines.peepproj`.
- Public artifact:
  `G:/PEEPSHOW-PeepStudio/tools/peep-studio/dist/api58-machine-export/pet_machines.egg`.
- OS independently read the artifact on disk: 16,816 bytes and the SHA-256 above.
- Studio reports normal `project.build_package`, capability discovery and
  whole-project readiness checks, with no encoder workaround. Studio reports
  typecheck, Studio tests, three selector tests and six backend export tests passed.
- Hardware evidence remains the user's successful test of the byte-identical
  internal artifact, not a new hardware run. No new power measurements are claimed.

GUI may complete editing, layout, preview, persistence and normal export integration
for the advertised subset now. Keep limits visible, use shared build issues, and
keep unsupported controls gated. "Complete integration" does not mean unrestricted
parallel-machine features: scene replacement, conditional machine entry, calendar
bindings and authored shell exits still require separate capability increments.

The existing `public_artifact_hardware_validation=pending` discovery field describes
the absence of a separate public-artifact hardware run. This documentation update
does not change the API descriptor or promote shipping support.
