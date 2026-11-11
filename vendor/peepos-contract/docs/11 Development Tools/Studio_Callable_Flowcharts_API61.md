# Studio Callable Flowcharts: API 61

For the broader editor design, read [[Peep_Studio_Project_and_Authoring_Architecture]].
That reconciled overview distinguishes current support from future direction and
supersedes the original conceptual ODT for the GUI handoff.

API 61 enables the hardware-tested callable-flowchart subset in the normal public
build path. Read `service.hello.scene_machines.flowcharts`, per-scene `flowcharts`,
whole-project build issues and `export_ready`; do not special-case the fixture.
The machine export profile is `hw6_machines_resident_v1`, revision 3,
`development_restricted`.

No new authoring commands: use `scene.flowcharts.set/clear` and authored
`run_flowchart` transition actions. Charts run only when explicitly called,
observe the staged destination, and return to the calling action sequence.
They are not background machines or state-entry hooks. Exclusive writers remain
enforced. Final unchanged visual identity preserves phase; a changed clip restarts.

Reference source: `build/flowchart_pet_bench/pet.peepproj` in OS.
Public `project.build_package` produces 17,040 bytes, SHA-256:
`78b281d986ddb668754f02e4d670283c26b26c6e465c3bf34abde2e6f7b78754`.
This matches the internal artifact already confirmed on HW6.

The reference replaces automatic appearance rules with an explicit chart called
by condition-changing transitions. It does not change the independent behavior
machines, artwork, minute timer, probabilities or care controls. Studio's existing
projects are not silently migrated.

Limits: 8 charts, 128 total nodes, 8 actions/branches per node, 16 predicate tokens,
depth 8, 4096 work units per event chain and 8 deferred effects per receiver.
Exhaustion rejects the private transaction. Export budgets conservatively include
all selected visual alternatives and default appearances, up to 256 combinations.
Runtime admission still applies; readiness is not exhaustive gameplay proof.

Single-scene development packages, relative timers and continuous interaction only.
No calendar-machine transport, replacement scenes, nested chart calls, authored
shell exit or shipping support is added. GUI should build normally, without an
encoder workaround or a frontend execution model.
