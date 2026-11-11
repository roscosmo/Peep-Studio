# Incremental authoring foundation — API117

Future execution contract: [[Authoring_Foundations_Contract]] adds an agreed runnable starter, machine-entry participation and Strict Run reachability model. API120 still uses the implemented readiness behaviour described here; incomplete_preview remains false. Draft saving remains supported, and future Draft Run is a separate deferred capability.

Status: host implementation and public-service acceptance tested, 2026-11-04.
The canonical dungeon and existing project files are unchanged. No firmware or
package format changes are part of this increment. New projects are not thereby
hardware-qualified; existing device admission and per-project testing still apply.

## Source and validation model

Create an opt-in project with `project.create` parameters
`authoring_mode: "incremental_v1"`, `create_initial_scene: false`, and `path`.
This creates an asset-only project with no Scene, State or machine. Omitting the
mode retains the existing project behavior; there is no automatic conversion.
Install the updated `tools/authoring/requirements.txt` for the schema validator.

`project.json.authoring_mode` selects the draft schemas. The project can have an
empty `scene_sources` list and a null `entry_scene`. New Scenes use schema version
2, empty States and a null entry State. A Scene owns this independent component:

```json
{
  "world": {
    "version": 1,
    "map": null,
    "entities": []
  }
}
```

Each entity has a stable `entity_id`, display name, initial cell position, primitive
properties, nullable `visual_ref` and nullable `position_writer`. The backend
allocates a stable `local_id` for transport identity; it is not a gameplay rule.
Placement needs neither artwork nor a writer. A visual binding references an
ordinary Scene object. World visuals currently use the existing sprite binding;
screen-space objects remain ordinary unbound Scene objects.

The map attachment holds `asset_ref`, two background-layer IDs, a collision-layer
ID, grid cell dimensions, occupancy and camera configuration, with optional
visibility. Base colour belongs to the map asset; attachment-level colour is a
preserved legacy override only. It does not require an object layer.
Occupancy entries name an authored `entity_id`; the backend resolves coordinate
references. Camera Follow also names an `entity_id`. Camera positions/offsets are
world pixels; entity initial positions are world-grid cells.

`issues` describes structural validity: well-formed records, bounded values,
identities and source-path safety. `valid: true` means source can be edited and
saved. It does **not** mean Run or device export is available.

`execution_issues` describes missing entry selections, machines required by the
existing map execution profile, tile artwork, missing visual/writer/map references
and existing strict semantic validation failures. `build_issues` also includes
target-specific export restrictions and admission. Missing references are kept
in source, not rewritten to another target. Run returns `PREVIEW_NOT_READY` with
paths; build returns `PACKAGE_NOT_READY`. Complete projects still undergo the
existing compiler, preview and device-readiness checks. Empty or incomplete maps
are editable but are not executable previews. A non-map static Scene can still
execute without a machine when configured through its existing States/objects.

## Public transactions

Submit these through `project.apply_commands` with the current project revision.
The full argument shapes are published in
`schemas/authoring/incremental-commands-v1.schema.json`.

| Command | Authored operation |
|---|---|
| `map.create` | Create a project map asset using asset ID, width/height and tile width/height. |
| `map.paint` | Paint explicit `{x,y,tile}` cells in an existing layer; zero clears a cell. |
| `map.tilesets.set` | Set embedded image tileset records; image paths stay within the project. |
| `map.update` | Replace a native map's dimensions and complete tile arrays in one session transaction; resizing is lossless. |
| `map.base_colour.set` | Set white/black asset fill without resubmitting tile data; explicitly adopt inheritance for legacy attachments when requested. |
| `scene.add` | Add an empty Scene with no machine; existing `project.set_entry_scene` selects entry explicitly. |
| `scene.map.attach` | Set a Scene map attachment and camera/grid/occupancy settings. |
| `scene.map.detach` | Remove only the attachment; preserve entities, art, machines, bindings and the shared asset. |
| `scene.entity.add` | Place a generic entity with an initial cell position and no art or behavior. |
| `scene.entity.set` | Edit initial position/properties or assign/clear visual and position-writer references. |
| `scene.entity.remove` | Remove only that entity; preserve art/logic/assets and report dangling dependencies. |
| `scene.machine.set` | Add/update one explicitly authored machine. Existing State and response commands supply its logic. |
| `scene.machine.remove` | Remove one machine and its owned responses/States; preserve the independent world and unrelated logic. |
| `map.delete` | Delete the shared asset record; keep Scene attachments visibly unresolved. |

Native maps have Background=1, Details=2 and Collision=3. Collision paint is 0/1;
visual paint uses declared tileset GIDs. No `.tmj` file or imported Actors layer is
required. The persisted catalog snapshot is authoritative. The native record's
`source_kind: "native"` distinguishes it from imports; its virtual `source_path`
anchors project-relative image paths and is not a file the client should write.
`map.reimport` is explicitly unavailable for native maps. Imported map reimport
retains its existing explicit replacement semantics.

`project.save` writes snapshots and Scene source. Before Save, tile and object
edits exist only in the working session and participate in undo/redo. Neither
native painting nor imported-map painting rewrites a Tiled source file. Discard
is an explicit `project.load` of the saved path. Failed/stale transactions leave
the previous revision and source unchanged.

### Native map resizing (API115)

Studio submits the resized arrays through `project.apply_commands`, using its
normal `project_revision`. This is desktop asset editing, not runtime resizing.
The command alternative is published in
`schemas/authoring/incremental-commands-v1.schema.json`:

```json
{
  "kind": "map.update",
  "asset_id": "world",
  "width": 2,
  "height": 2,
  "layers": [
    {"layer_id": 1, "data": [0, 0, 0, 0]},
    {"layer_id": 2, "data": [0, 0, 0, 0]},
    {"layer_id": 3, "data": [0, 0, 0, 0]}
  ]
}
```

This example is valid only if resizing the existing map to 2×2 preserves its
cells. Supply **every existing tile layer exactly once**, in any submission order.
`data` is row-major, indexed by `y * width + x`, with exactly `width * height`
integers. The backend preserves catalog identity, tilesets, layer identities,
stored layer order/names/properties, tile pixel dimensions, property overrides
and all other metadata. Non-tile layers and their objects remain untouched.
Unknown/duplicate/missing tile layers fail; this operation cannot add/remove layers.

If either dimension changes, overlapping cells must retain their values at the
same coordinates, newly exposed cells must be zero, and every cropped cell must
already be zero. This catches flattened-array copying that would scramble rows
and refuses both artwork and collision loss. To crop painted cells, the author
must explicitly clear them first. With unchanged dimensions, valid full-array
replacement is allowed; `map.paint` remains the smaller transaction for painting.

Background cells are zero or a GID in an existing declared tileset. Native
Collision layer 3 accepts only 0/1, independently of the tilesets. GID transform
flags are not supported. Dimensions are integers in 1..65535; all tile layers
together may contain at most 1,048,576 cells. The entire serialized request must
also fit the existing **1 MiB protocol limit**, including other commands and JSON
overhead. These host limits do not establish device map/cache admission.

Changing `tile_width`, `tile_height`, `tilewidth` or `tileheight` is **not supported
by this command** and fails its closed schema. Tile dimensions are chosen at map
creation; changing them later needs a separately designed migration for tilesets,
world-grid bindings and placements. Neither native reimport nor a virtual `.tmj`
rewrite is a supported workaround.

The update changes only the catalog snapshot. All attached Scenes reference that
same asset; their attachments, entities, graphics, machines and authored bindings
are unchanged. In `incremental_v1`, a structurally valid resize can make a Scene
unready: for example, `AUTHORING_POSITION_OUTSIDE_MAP` identifies
`scenes[main].world.entities[player].position` in `execution_issues` and
`build_issues`. Keep that source saveable and let the author repair the position;
do not clamp entities, change grid/camera settings, or synthesize gameplay.
Existing strict projects retain their normal transaction validation.

Invalid updates return `COMMAND_SHAPE_INVALID` for schema failures or
`MAP_EDIT_INVALID` for map validation failures. Messages identify the command or
authored map/layer/cell path. No source/revision/history change is accepted, even
when an earlier command in the same transaction was valid. Revision conflicts
retain `PROJECT_REVISION_STALE`. Successful edits participate in normal
`project.undo`/`project.redo`; only explicit `project.save` writes the catalog.
Save/reopen retains the dimensions, contents and references without any `.tmj`.

Discovery publishes `service.hello.authoring_foundation.commands` containing
`map.update` and `authoring_foundation.native_map_update` with `command`,
`command_schema`, `fields`, `layer_fields`, `complete_tile_layers_required`,
`data_order`, `empty_cell`, dimension/cell/request limits, collision constraints,
`tile_dimensions_editable: false`, `resize_policy`,
`same_size_data_replacement: true`, `scene_content_unchanged: true`,
`affected_references`, `persistence` and `undo_redo`. Studio should enable native
row/column editing from this capability and leave tile-pixel editing unavailable.

Acceptance: `test_native_map_update.py` constructs and paints a standalone map
through public operations, expands and shrinks empty margins, verifies coordinate
preservation, atomic failures and stale revisions, undo/redo and save/reopen,
then checks shared Scene attachments and authored diagnostics without generated
gameplay. Metadata preservation has an additional focused transaction-helper test.

### Asset-owned base colour (API116)

Map catalog records own optional `base_colour: "white" | "black"`; omission in
older records means white. `map.create` accepts optional `base_colour`, defaults
to white, and stores it explicitly. The colour fills behind visual tile layers,
including their empty/transparent cells; existing world visibility and opaque
tile composition keep their semantics. It does not affect collision or gameplay.

For standalone native or imported catalog assets, use:

```json
{"kind":"map.base_colour.set","asset_id":"world","base_colour":"black"}
```

This is a normal `project.apply_commands` transaction with revision checks,
undo/redo and explicit Save. It changes only the asset field: no tile arrays,
dimensions, tilesets, layer metadata, Scene content or virtual `.tmj` files are
changed. Reimport of an imported asset retains its catalog colour. Native
reimport remains unavailable. New Scene attachments omit `base_colour` and
inherit automatically, including when the same asset is shared by several Scenes.

**Compatibility is explicit.** Existing `world.map.base_colour` and legacy
`machine_logic.map_scene.base_colour` remain overrides and retain their exact
appearance. No migration occurs on load/save. `map_colour_issues` in document
responses (create/load/edit/undo/redo) and `project.validate` reports navigable
authored-path warnings: `MAP_BASE_COLOUR_LEGACY_OVERRIDE`, or
`MAP_BASE_COLOUR_CONFLICT` when attached Scenes have different effective colours.
Warnings do not prevent preview/export of existing projects. They are separate
from execution/build readiness errors.

A colour edit refuses if any attachment still has a legacy override, identifying
the affected paths. Studio should offer a deliberate migration: show those
Scenes, ask the author to choose the shared asset colour, then submit:

```json
{"kind":"map.base_colour.set","asset_id":"world","base_colour":"black","inherit_attachments":true}
```

This explicitly sets the asset colour and removes **all** colour overrides for
that asset from both attachment representations, in one undoable transaction.
It leaves every other attachment field, object, entity, machine, camera and
binding unchanged. Cancellation means retaining the legacy overrides and their
appearance. No assets are duplicated and no conflict winner is guessed.

Discovery: `service.hello.authoring_foundation.map_base_colour` publishes `field`,
`values`, `default`, `create_command`, `edit_command`, `command_schema`,
`asset_schema`, `legacy_policy`, `diagnostics_field`, `resolution_parameter`,
`resolution_default`, `resolution_effect`, preview/export and persistence flags.
The same capability is available at `scene_machines.map_scene.asset_base_colour`;
its older attachment `base_colour` capability is marked `legacy_override` and
points to the preferred asset field. The asset extension schema is
`schemas/authoring/map-asset-colour-v1.schema.json`; command shapes remain in the
incremental command schema.

Both public host preview and public export resolve asset inheritance through the
existing white/black renderer and binding format. This feature is not preview-only
and requires no firmware change. A standalone map still lacks an executable Scene;
Studio can paint its asset canvas directly from the catalog field. Existing
project readiness and device admission restrictions still apply. The new authoring
path has host/export tests, not a new hardware qualification claim; previous
white/black firmware qualification is unchanged. This is not a runtime colour action.

For behavior, `<entity_id>.x` and `<entity_id>.y` are derived position reference
names (runtime values in pixels). Explicitly assigning `position_writer` grants
that existing machine ownership. It does not create logic. Ordinary `world.add`
actions and existing responses can use those named references. The compiler
creates only a temporary map/object-layer representation and coordinate bindings;
it does not save that representation or create a replacement authored machine.

When removing a machine, its exclusive States and owned graph routes are removed.
Layout for that machine is removed. Input bindings, sends, other ownership and
entity writer references remain unresolved for explicit repair. States also
listed by another draft machine are preserved. In incremental mode,
`scene.machines.clear` applies this removal to all machines while retaining other
graph components and the Scene world. Legacy clear semantics are unchanged.

## Discovery and Studio responsibilities

Read `service.hello.authoring_foundation` and each Scene's
`source_authoring_mode`, `supported_commands`, `authoring_foundation`, preview and
export readiness. The capability publishes the project, Scene, machine, world
and command schemas, coordinate units, persistence rules and unsupported paths.
Global legacy capabilities are not a grant to use their storage assumptions in
an incremental Scene.

Studio should allow Save while `execution_issues` are present, display navigable
blockers for Run/build, and retain unfinished entities in OS source. It should
not create placeholder machines, write map files to simulate edits, or keep a
second gameplay-object store in layout data. Do not treat the temporary execution
projection as authorable source.

## Independent actor assemblies and templates (API114)

The existing `scene.actor.*`, `scene.actor_template.*` and
`project.actor_template.*` commands now support `incremental_v1`. Their command
shapes stay the same; **entity bindings use Scene `entity_id` values**, not
`object:N`. Actor instance IDs and entity IDs are distinct identities. Duplicate
and template Place use the requested new instance ID as the new entity ID and
reject a conflicting entity name rather than overwriting it.

Start with `scene.entity.add`, then bind artwork using `scene.entity.set`. Add a
shared behavior deliberately with `scene.machines.set`: its instance `entity`
and `target` descriptors use authored entity names in `owner_id`. Declare its
writer explicitly. No player machine or event forwarding is generated by actor
placement. Coordinate values at runtime remain pixels; placement commands use
cells (`column`/`row` for actor commands, `x`/`y` for generic entity edits).

For multiple visuals, `visual_ref` retains its zero-offset convenience binding;
optional `visual_bindings` contains `{object_ref, offset_x, offset_y}` records.
Offsets are pixels. Templates/duplicates preserve all bound visuals, properties,
occupancy, interaction configuration, selectors, state overrides and outputs.
Shared behavior and asset data are retained. Additional coordinate references
created by assemblies remain explicit named references; projection uses those
instead of creating duplicate targets. A conflicting `position_writer` is a
readiness error, not an implicit ownership change.

The complete-object workflow is:

1. Finish one actor's setup, then `project.actor_template.capture` it. Capture is
   a standalone transaction and returns `suggested_bindings` for named external
   slots. Inspect the definition with `project.actor_template.inspect`.
2. `scene.actor_template.place` takes the template, new instance name, cell and
   explicit named bindings. It creates an independent entity and the expanded
   behavior/art configuration. Incoming turn/event scheduling is authored
   separately. Placing into a Scene without an owner machine is saveable when
   no presentation-writer component needs that missing machine; the owner and
   target readiness errors remain visible. No placeholder machine is created.
3. Change position with `scene.actor.set_position`; change named external slots
   with `scene.actor_template.set_bindings`. The actor Target picker
   (`scene.actor.set_bindings`) also updates its explicit template target slot.
4. Use `scene.actor_template.override`, `reset_override`,
   `project.actor_template.update_from_actor`, and `make_independent` explicitly.
   Apply preserves overrides. Unresolved references stay in source. A direct
   edit that disagrees with an inherited component is reported by readiness;
   it does not silently detach the template link.
5. `scene.actor.remove` removes the complete owned assembly and its template
   placement link. Dependencies such as a camera target or visibility-group
   membership must be explicitly repaired first. Incoming actions require an
   explicit `remove_connections` choice. Shared templates, definitions, assets,
   painted tiles and unrelated entities remain.

A bare unfinished entity is edited through `scene.entity.*`, not treated as a
complete reusable actor. Assembly operations still require their selected map
and actor components to be available and respect existing supported-assembly
limits (including no multi-behavior, pickup or menu-owned assemblies). Missing
assembly prerequisites produce `ACTOR_ASSEMBLY_INCOMPLETE` or
`ACTOR_ASSEMBLY_INVALID`. Generic entity editing remains available. Low-level
entity removal preserves its now-unresolved behavior, artwork and other
references, unlike explicit complete-assembly removal.

Templates contain reusable source components, not live runtime state. Normal
Save/reopen and undo/redo apply; capture does not save the project implicitly.
The backend's temporary editing/execution map layer is never persisted to the
project or its map catalog. No migration of existing projects is performed.

## Visibility groups

`scene.visibility.group.set` and `.remove` edit `world.map.visibility.groups`
with no machine required. A group has `group_id`, optional `display_name` and
`visible`, and `members: [{entity_ref: "patrol"}]`. Empty groups and missing
members can be saved while unfinished. Run requires a nonempty group whose
entities have bound visuals; diagnostics point to the authored member path.
Duplicate members/IDs or malformed records are rejected atomically.

Group visibility applies to **all visuals** bound to each member, without
changing occupancy, interaction or behavior. Overlapping groups retain the
existing all-visible rule. Duplication and template placement do not silently
add group memberships: select the members explicitly. Removing a group leaves
any actions referring to it visibly unresolved. A complete actor removal refuses
while a group still refers to it; generic entity removal preserves that reference
for repair.

Groups are editable/saveable and supported in host preview. **World/layer/group
visibility configuration remains outside the public device-export subset**;
Pause Menu world hiding retains its separate supported path. This authoring
increment does not change firmware or broaden that subset. Ordinary supported
actor/template expansions still use public package readiness and export, with
new incremental projects requiring their own hardware qualification.

Studio must use per-Scene `scene_machines` capabilities in incremental projects:
actor storage is `world.entities`, visibility is `world.map.visibility`, and the
named-reference/instance schemas differ from legacy source. These are published
even for incomplete Scenes. Global legacy discovery remains unchanged for older
projects. `host_editing` never implies the current draft is ready to run or build.

## Acceptance results

`tools/authoring/tests/test_incremental_authoring.py` constructs projects through
`AuthoringService`, without loading or copying a finished dungeon graph.

1. Create and paint a standalone native map; Save/reopen with no Scenes/machines.
2. Add a Scene and attach that map with zero machines; Save/reopen.
3. Place an unbound generic object, move it, undo/redo and Save/reopen.
4. Add image assets and a Scene sprite; explicitly add a State, ordinary machine,
   input and response, and assign movement ownership. Save/reopen. Preview proves
   the object moves from x=32 to x=48; public package export succeeds.
5. Delete its last machine: painted map, attachment, entity, artwork and initial
   position remain. No replacement machine appears.
6. Save/reopen this incomplete result; Run/build are blocked with readiness
   diagnostics. Restore explicit bindings and execution becomes available again.
7. Change tiles and object position without Save, discard/reload, and prove all
   previously saved bytes/source remain unchanged.

Additional tests cover malformed/duplicate identities, invalid paint and stale
revision rollback, missing visual references, isolated entity/map deletion,
shared-map Scene isolation, imported-map painting, mode-specific capability discovery,
and a static non-map Scene that runs without a machine.

All seven requested backend acceptance steps pass. Studio visual usability and a
new incremental project's hardware test remain separate acceptance work.

`test_incremental_actors.py` extends that same empty-project public workflow. It
proves duplicate movement and public export; named target rebinding; undo/redo;
template capture, save/reopen, placement without an exemplar, explicit overrides,
Apply/reset/detach, multi-visual offsets, unfinished cross-Scene placement,
precise missing-target diagnostics, group preparation without logic/artwork,
preview visibility, device refusal, protected removal and atomic invalid edits.
Existing canonical actor/template regression tests cover legacy compatibility.

## Reversible State editing (API117)

In `incremental_v1`, `state.set_entry` accepts `state_id: null` to disconnect
Scene entry without deleting the State or changing machine entry. `state.delete`
can delete the last State or the Scene entry State. It removes that State from
ordinary machine membership and clears matching Scene/machine entries to null.
It never chooses a replacement, deletes a machine, or changes project entry_scene.
Maps, objects, assets and other logic remain unchanged. Routes/conditions that
refer to the deleted State are retained, with `AUTHORING_STATE_UNRESOLVED`
authored-path diagnostics in execution/build readiness. Drafts can still be saved;
Run/build remain unavailable until entry and referenced States are repaired.

Both commands retain atomic revision-checked transactions, undo/redo and explicit
Save. Discovery publishes `authoring_foundation.state_editing`: nullable Scene
entry, last/entry State deletion, membership cleanup, cleared entries, no automatic
replacement and preserved references. Legacy projects retain their strict rules.
Acceptance tests construct a temporary Scene with map and unfinished visual,
create/connect/disconnect/reconnect/delete a State, restore the original empty
Scene, undo/redo and save/reopen. Separate tests cover machine references,
retained routes, no replacement, invalid targets and failed/stale transactions.
