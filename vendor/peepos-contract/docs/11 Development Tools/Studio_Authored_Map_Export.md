# Studio authored map device export

Current API112, reviewed 2026-11-04; public export introduced in API111. This is the export contract for the authored dungeon
and other projects using the same supported source facilities. It supersedes the
blanket map/menu/instance export refusals in earlier handoff notes. It does not
broaden the non-map machine profile or qualify every preview feature.

## Public build workflow

1. Restart the backend and call `service.hello`. Discover
   `package_export.map_profile.profile_id = hw6_authored_maps_v1`.
2. Create a project, import assets/map, and construct ordinary responses, placed
   actors and menus using the existing public editing commands. The recipe in
   `tools/authoring/author_dungeon.py` starts at `project.create`, imports artwork
   only, and constructs the game through those commands. No canonical project
   identity, file name, graph checksum or private command is required for export.
3. Read `build_issues` from project validation/edit results and each Scene's
   `export_ready` / `export_profile_id`. Export readiness is whole-project.
   Structural source errors still appear in `issues` and block compilation.
4. Call `project.build_package` with the current `project_revision`. Save its
   `package.blob_base64` as an `.egg`; retain the returned SHA256 and compatibility
   report. No `--scoped` switch or alternate backend builder is needed.
5. Install through Package Install on the current HW6 firmware, then test the
   edited game. The installer and runtime perform exact resource admission.

CLI clients use the same path:

```powershell
Set-Location C:\Peepshow\PeepOS
$env:PYTHONPATH = "tools/authoring"
python tools/authoring/egg_tool.py build examples/authoring/dungeon.peepproj --output build/authored_dungeon/public_dungeon.egg
```

`build_authored_dungeon.py` is now a convenience wrapper over that public build.
Its old `--scoped` argument is accepted for command compatibility and no longer
selects a different admission path. Low-level qualification functions remain
internal test tools, not Studio entry points.

## Supported device subset

All one to eight Scenes must be map-bound machine Scenes. A package can have no
menus, or a V2 Scene-object Menu component in every Scene. Mixed map/non-map
Scenes, mixed menu/non-menu Scenes, legacy list menus and explicit legacy scope
source remain refused with specific readiness diagnostics. Shipping is disabled.

The supported path includes:

- Ordinary/shared event responses, decisions, branch actions/State endings,
  direct recipients, behavior outputs, offscreen independent patrols and actor
  assemblies/templates compiled from their expanded public source.
- Named facing, terrain/bounds/occupancy queries, and checked adjacent-cell
  movement in an explicit cardinal direction, including behavior-local Self
  destinations. Facing-relative and explicit-cell destinations remain preview-only.
- Approach-restricted adjacent interaction and optional eligibility. No eligible
  target is a no-op; authored No target event delivery remains preview-only.
- Initial Manual or Follow camera, clamping and follow-target configuration.
  Runtime Follow/Look at actions remain preview-only.
- Per-map White/Black base colour, defaulting to white without consuming a layer.
  Black bindings require the API112 firmware connection; see [[Map_Base_Colour_API112]].
- Sprite animations, one-shot clips, invert/shake, audio, room changes/restart.
- V2 graphic/hierarchical object menus, navigation, pause/input ownership,
  confirmed drafts, walk-on pickups, bounded inventory catalog/counts,
  conditional entries and quantity text. System shell and STOP2 stay Platform-owned.

World/layer/group visibility actions/configuration remain preview-only. Ordinary
object visibility and the Pause Menu's own world-hide/restore lifecycle are
supported. Smooth movement, timed panning, animated terrain, runtime spawning,
unbounded inventory collections and Live Overlay remain outside this profile.

Discovery distinguishes the full editing grammar from `device_subset`. A feature's
`export: true` means it has a supported device subset under the named profile,
not that every form listed in its editing schema exports. Studio must use
`export_requires_project_readiness` and the project's actual issues. Do not hide
saveable/previewable commands merely because they cannot export yet.

## Reporting and limits

`PACKAGE_NOT_READY` carries `details.issues` and `details.compatibility_report`.
Each unsupported source operation has a code and authored path, including actions
inside responses/flows/shared definitions. Encoding failures without a precise
node retain their original error text and use the Scene collection as the path;
the backend does not invent a misleading node location.

Export summaries come from the integrity-checked compiled container and selected
source assets. They do not substitute a host-preview execution graph. The legacy
standalone `inspect` command / full `parse_egg` execution decoder does not yet
decode installed map graphs; discovery says `standalone_binary_inspection: false`.
That limitation does not block source-based service/CLI builds. Corrupt container
checksums still fail compiled-artifact reporting.

Compatibility reports mark Scene RAM and rendering `pending_validation`, and
waiting visual sequences `not_analysed` with reason
`device_map_admission_required`. They do not fabricate a desktop RAM estimate or
claim arbitrary edited games fit because the reference dungeon fits. Public
readiness establishes supported source and bounded encoding; installed native
Scene/display admission remains mandatory. Passing export is not proof of
optical latency, physical STOP2 or the 250 ms objective.

## Integration evidence

The public canonical build selects referenced assets and emits 85,280 bytes,
SHA256 `bb594b74c7000db9984af0c0d4508989ac9a068833acf180ce0b910014e2e660`.
It equals the qualified encoder applied to the same selected source. The earlier
hardware-tested qualification build was 86,052 bytes because it retained unused
library assets. No firmware or binary schema changes are part of this connection.

Native installation inspection passes for the public output. Cortex-M33 Scene
preparation uses 60,952 of 65,536 bytes per room, with 7,712 graphics bytes,
8,728 menu bytes, four instances and initial viewport (0,64). Those are software
execution results. The operator subsequently installed the public egg and
confirmed all requested hardware checks passed. The tested authored path covers
movement, pickups, menus/apply/cancel, chest/door, patrol loss/restart, shell and
STOP2. API112's separate mixed-colour fixture also passed after reflashing.
See [[Authored_Dungeon_Hardware_Acceptance]] for artifact identities and the
distinction between reference qualification and edited-project admission.

The current discovery profile is `hw6_authored_maps_v1`, revision 2,
`development_restricted`. This is public development export, not shipping
approval or qualification of every preview form. The map base-colour change
requires newer firmware for black bindings; the API111 public-export connection
itself did not require a firmware/schema change.

Tests also construct the game from an empty project through public operations,
save/reopen it, export it through the service, verify CLI equivalence, and retain
unsupported diagnostics and the legacy pet export. Studio's usability acceptance
still requires building that workflow in its UI; backend tests cannot establish
that controls, diagrams and selection-based tracing are understandable.
