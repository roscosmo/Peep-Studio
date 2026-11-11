# Final authoring workflow audit

Historical API110 audit record. Its test counts, source identity and readiness
observations below describe that checkpoint, not current device support.
API112 public export and operator hardware acceptance are recorded in
[[Studio_Authored_Map_Export]] and [[Authored_Dungeon_Hardware_Acceptance]].
Use [[Backend_Authoring_Completion_Status]] for current work remaining.

Reviewed 2026-10-31 against API110, commit
`cea2f704302a9872989b7e1041a552d384776ac7`, plus the diagnostics correction recorded
below. No schema or service-version change is required for that correction.

**Result: backend authoring audit complete for the declared API110 host scope.**
The initial 138-test run found one diagnostics defect. That defect is corrected;
the four public audit regressions and seven additional compatibility/export
checks now pass. The other 134 workflow checks passed in the initial run and
remain the recorded evidence for unchanged editing/preview paths. There are no
outstanding failures in this audit. Firmware and both canonical projects remain
unchanged; the only production edit is the host diagnostics correction.

## What was exercised

| Author task | Evidence and result |
| --- | --- |
| Construct the dungeon from assets and an empty project | Public recipe matches the saved canonical source. Both rooms, initial camera, collision, turn ordering, pickups, chest/door, loss, restart and Pause Menu passed. |
| Construct the pet from assets and an empty project | Reference source and exact export passed. Explicit response conversion preserves care/menu/time behavior and undo/save/reopen. Loading alone does not convert it. |
| Edit ordinary and shared responses | Add/edit/remove, explicit legacy conversion, invalid bindings, Scene-ending retargeting, State/time conditions and transaction rollback passed. |
| Inspect what actually ran | Authored node/branch/ending selection, shared-instance context, actor-output responses, rejected/rolled-back chains and stale-trace invalidation passed. These are selected response paths, not per-action completion telemetry. |
| Place, duplicate and remove complete actors | Independent Patrols and Chest/Door pairs, explicit bindings/connections, occupancy, approach restrictions, feedback and dependency repair passed. Removal preserves shared assets/definitions and other rooms. |
| Save and reuse templates | Placement without the original actor, cross-room placement, Apply, group overrides, Reset, Make independent, invalid-link recovery and multi-placement rollback passed. Incoming turn scheduling remains an explicit connection. |
| Build hierarchical and graphic menus | Individual object connections, focus/chosen distinction, conditional/empty pages, Confirm/Cancel, held-input fencing, shell interruption, timers/audio and failed-lifecycle recovery passed. |
| Collect and display items | Individual catalog edits, pickup binding, actual-count decisions, quantities, collection timing, room persistence, configured restart reset and referenced-item replacement passed. |
| Use actor visibility groups and local destinations | Overlapping visibility masks with unchanged gameplay, independent instance movement, facing/explicit-cell destinations, bounds, same-path checks and rollback passed. |
| Load fresh discovery and schemas | API110; all 63 schema references (39 unique references, including fragments) resolve. Existing capability-specific command/schema tests passed. |
| Export the unchanged canonical pet through the public service | 94,664 bytes, SHA-256 `b3cf8150219583a072ba1a01af05cad7f81c206d9da09418e11594c19fcce8c7`. |
| Request device diagnostics for the new response source | Passed after correction: both public operations preserve unsupported-feature codes/messages; Build returns `PACKAGE_NOT_READY` with the same compatibility report. No device admission is claimed. |

The primary construction/editing paths use public operations. Some existing
rollback tests deliberately inject exhausted capacity or failed owners to prove
atomicity; those test injections are not authoring operations. Automated checks
do not establish that Studio's visual workflow is understandable. That remains
a separate from-empty editor acceptance exercise.

## Readiness observed through the public service

- Canonical dungeon: valid, no source issues, host editing enabled. Plain
  `host_preview` is false because preview requires the negotiated
  `scope_host: {version: 1}` environment. Both rooms report that environment ready
  and actually start preview successfully with it. Device `export_ready` is false.
- Canonical pet: valid, ordinary host preview and device export ready. Its legacy
  representation and hardware reference remain intact.
- Explicit response edits to the pet: supported for editing/preview, with
  `EVENT_RESPONSE_DEVICE_UNAVAILABLE` in source readiness. They do not inherit
  the original pet's device qualification.

`egg_export` describes an available operation, not the loaded project's readiness.
Clients must use `export_ready` and the project's issues. A successfully loaded
project is not necessarily executable on the device. The corrected public Build
and Compatibility report paths agree with these source-readiness results.

## Resolved finding: compatibility analysis read the old route layout

The original failure was reproduced through `AuthoringService.handle`, without UI,
hardware, debugger timing or private compiler calls:

1. Load the canonical dungeon.
2. Request `project.build_package` or `project.compatibility_report`.
3. Both raised `KeyError: 'actions'`, rather than a structured `ProtocolError` or
   compatibility report containing unsupported-feature issues.

The same failure occurred after explicitly converting just the pet's
`light_request` to a response containing the same Send action. That edit was
performed in memory only for reproduction; the reference pet was not saved.

`compiler.build_readiness_issues` correctly returned the unsupported source
features early. However, `service._build_package` constructed a compatibility
report while preparing its `PACKAGE_NOT_READY` error. The report called
`machine_export.analyze_readiness` directly. Its `source_issues` collected those
feature issues but continued into legacy route analysis and accessed
`outcome['actions']` (pre-fix line 104). Response routes keep actions under
`response.nodes`, so this access failed. The failure occurred before the encoding
exception handler in `analyze_readiness`.

The approved correction makes `source_issues` return the existing unsupported
source issues before entering legacy device analysis, matching the compiler's
readiness boundary. It does not lower or ignore response actions, enable export,
or change gameplay. Eligible legacy packages still receive their existing device
analysis.

`test_authoring_workflow_audit.py` now checks both public operations for the
dungeon and an explicitly converted pet handler. Report codes/messages match
source readiness; the reported visual budget remains `not_analysed` with reason
`unsupported_source`, and device-only issues do not claim to block authoring
preview. Refusals preserve source. The canonical pet's public Build/report agree
and its exact export remains unchanged.

The backend handoff can now proceed when the user chooses. Studio must still
perform the from-empty editor acceptance tasks in [[Authorable_Dungeon_GUI_Review]];
passing these backend operations is not evidence of editor usability or device
qualification.

## Reproduce the audit

Run from the PeepOS root with Python and the existing authoring dependencies:

```powershell
$env:PYTHONPATH = 'tools/authoring;tools/authoring/tests'
python -m unittest test_dungeon_from_empty test_pet_authoring -q
python -m unittest test_actor_assembly test_actor_removal test_actor_templates test_actor_output_responses test_actor_groups_destinations -q
python -m unittest test_menu_object_commands test_menu_choice_presentation test_menu_component_preview test_inventory_authoring test_inventory_conditions test_inventory_pickups -q
python -m unittest test_authoring_workflow_audit test_response_authoring_commands test_response_preview test_response_conditions test_menu_actions -q
python -m unittest test_machine_export.FlashMachineExportTests test_compatibility_residency -q
```

Initial recorded groups: 16 passed; 38 passed; 43 passed; final group 40 passed
and one error. After the scoped diagnostics fix, the complete four-test public
audit module passed, as did all seven additional compatibility/export checks.
The unrelated workflow suites were not repeated for a diagnostics-only change.
This covers 145 distinct tests across the audit and targeted follow-up.

Four older menu/inventory tests had exact API106 assertions; these now require
at least that version while retaining their capability checks. The audit test
independently checks fresh API110 discovery. Two residency-report assertions
still expected an older pet artifact; they now check the actual supplied package
size and verify reporting does not change its digest. The audit independently
pins the current canonical pet's size and SHA-256 above.

Device execution of the new source, physical input/display latency and STOP2
remain separate work. This audit adds no firmware qualification. Existing limits
remain: bounded item catalogs rather than general runtime collections, no nested
templates/spawning, and template support limited to the declared Chest/Door/Patrol
assemblies. See [[Backend_Authoring_Completion_Status]] and
[[Authorable_Dungeon_GUI_Review]] for the remaining rollout decision and scope.
