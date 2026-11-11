# Backend authoring completion and current device support

Current: API112, 2026-11-04. The host authoring audit, public export connection and
operator hardware checks for the supported authored dungeon are complete. The
user has delivered the consolidated handoff to GUI. Studio usability acceptance
and qualification of edited games remain separate.

## Implemented through public operations

- From-empty dungeon construction: map/grid, camera configuration, named facing,
  checked movement, collision/occupancy, interaction approaches, independent
  patrols, chest/door progression, loss, restart and ordered Scene/event delivery.
- Common event -> decision -> branch actions -> ending in ordinary/shared
  machines; direct recipients, named outputs and selected response preview traces.
- Host actor-group visibility and behavior-local destinations, including the
  additional facing-relative/explicit-cell forms; see device distinctions below.
- Ordinary response machine-State and local-time decisions. The canonical pet
  retains its legacy export; response conversion is explicit and reversible.
- Graphic hierarchical menus, explicit opening, pause/input scopes, confirmed
  drafts, conditional entries, pickups, inventory counts and quantity presentation.
- Complete Chest/Door/Patrol duplication/removal and saved templates with external
  bindings, component-group overrides, Apply, Reset and Make independent.
- Public `project.build_package` / CLI export and whole-project readiness for
  `hw6_authored_maps_v1`, revision 2, development-restricted.
- Per-map White/Black base colour through editing, preview, export and firmware.

See [[Authorable_Dungeon_GUI_Review]], [[Dungeon_Bottom_Up_Authoring]] and the
linked feature contracts for individual public edits. The host audit is preserved
in [[Authoring_Workflow_Audit]] with its original version-specific observations.

## Hardware accepted for the supported reference

The operator confirmed public authored dungeon installation/gameplay, pickups,
menu navigation/application/close, chest/door, patrol loss/restart, shell and
STOP2. The later API112 mixed-colour fixture passed with black room 1 and white
room 2, including menu, shell and STOP2. These are completed reference checks,
not pending work. [[Authored_Dungeon_Hardware_Acceptance]] records artifact identities
and the limits of that evidence.

[[Studio_Authored_Map_Export]] is the current device support matrix. Export still
requires whole-project readiness and exact installed Scene/Display admission.
Passing reference hardware checks does not turn generic compatibility reports'
`pending_validation` into a capacity guarantee for arbitrary edited games.

## Remaining boundaries and work

Runtime camera actions, facing-relative/explicit-cell destinations, general
world/layer/group visibility, interaction No target event delivery, legacy list
menus and explicit legacy scope source remain outside the device profile.
Mixed map/non-map or mixed menu/non-menu packages are unsupported. Non-map pet
response conversion remains preview-only; the unchanged canonical pet exports.
Shipping, Live Overlay and standalone map binary execution inspection are not
part of this profile. Consult fresh discovery for operation-specific limits.

Later features remain smooth movement, timed camera panning, animated terrain,
multiple views, distance-based activation, runtime spawning and nested prefabs.
General runtime inventory collections/repeated rows are distinct from supported
bounded catalogs. Saved templates cover single-behavior Chest/Door/Patrol
assemblies, not Pickup/menu/multi-behavior/scope-partition assemblies.

Studio must now prove the workflow from a new project using its own editing
controls. Backend tests and working hardware cannot establish that its diagrams,
placement tools and selection-based tracing are clear. Edited games still need
hardware tests. The 250 ms objective and elimination of intermittent faults are
not claimed by the reference's functional acceptance.
