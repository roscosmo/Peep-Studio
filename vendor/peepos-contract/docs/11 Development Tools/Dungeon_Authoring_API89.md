# Dungeon authoring: API89

Historical editable-source milestone. API90 connects public host preview; see
[[Dungeon_Preview_API90]]. Device export remains unavailable. The preview
limitations below describe API89 only.

Status: complete editable reference; public map preview/export still unavailable.
Updated: 2026-10-24.

## Open this project

`examples/authoring/dungeon.peepproj` is the PeepOS-owned canonical source for
Studio. Open the directory through `project.load`, not the older generated project
under `build/`. It includes the map, all referenced images/audio, two Scenes and
the complete authored logic. No `.egg`, private instance sidecar, fixture encoder
or binary patching is required to load/edit/save it.

The source was migrated from the accepted combined-text/loss dungeon fixture.
Player and patrol logic formerly constructed only by the fixture compiler is now
explicit source. The migration tool `tools/authoring/create_canonical_dungeon.py`
reads JSON/art only and publishes the missing pieces through public project
commands. It refuses to overwrite an existing project. It is not an exporter;
normal Studio work edits the canonical project and does not rerun the migration.

The hardware-tested artifact is still the private fixture egg. The newly public
source is validated and round-trip tested, but has not been exported/flashed
through a public compiler. Do not present those as the same acceptance claim.

## Represented versus executable

| Area | Editable and saved | Public preview/export |
|---|---|---|
| Map tiles, entities and typed imported properties | Map snapshot, reimport, property overrides | Unavailable |
| Layer roles, painted collision and actor occupancy | `machine_logic.map_scene` | Unavailable |
| World properties and presentation positions | Existing world references/positions | Unavailable |
| Shared chest, door, player and patrol behaviors | `machine_logic.instance_behaviors`, source version 2 | Unavailable |
| Camera, turn ordering, loss/win and restart/room transitions | Existing Scene guards/actions/events/exits | Whole dungeon blocked by map/instance dependencies |
| Animations, clips, text, effects and audio | Existing objects, selectors, variables and actions | Existing standalone capabilities unchanged; whole dungeon blocked |

Do not build a reduced preview that drops collision or a patrol. `project.load`
and edits remain valid and report build issues separately. The expected blocking
codes are `TILEMAP_RUNTIME_UNAVAILABLE`, `INSTANCE_RUNTIME_UNAVAILABLE` and
`MAP_SCENE_RUNTIME_UNAVAILABLE`. Public preview/export refuse the project.
`MAP_SCENE_INVALID` and `INSTANCE_SOURCE_INVALID` instead mean invalid authored
source: the edit is rejected atomically, not saved as a playable approximation.

## Discovery and commands

Restart the backend service and call `service.hello`; expect API89.
`scene_machines.map_scene` and `scene_machines.instance_behaviors` advertise
editing/persistence/undo support but no preview, runtime or export support.
Schema paths are returned in discovery. Version 1 instance sources remain valid;
version 2 adds spatial slots and collision predicates, not new firmware opcodes.

Use existing commands:

- `map.import`, `map.reimport`, `map.property.set`, `map.property.clear`.
- `scene.machines.set` to replace the complete machine graph, preserving all
  fields including world, instance, selector and map bindings.
- Existing object, animation, audio, variable and Scene-exit commands.
- `project.apply_commands` for atomic multi-part changes; final-project validation
  checks bindings after all commands. Use the returned project revision.
- `project.save`, `project.undo`, `project.redo`, then load again to verify edits.

The JSON schemas describe structure. Shared project validation additionally checks
typed references, graph constraints, writer ownership and bounded event routing;
JSON-schema validation alone is insufficient for accepting a project.

## Map Scene source

`machine_logic.map_scene` version 1 explicitly selects a map asset, two background
tile layers, one object layer and one collision tile layer by stable ID. Every
layer has a role; names and visibility do not determine semantics. The collision
layer is not rendered. Nonzero collision cells block movement. Its grid must
match the map's tile grid. This source profile uses the existing 168x144 viewport.

`initial_camera` is the starting pixel position. The existing authored `follow_x`
and `follow_y` routes subsequently write the camera. There is no hidden follow
controller. World-position bindings project actors relative to that camera.

Each `occupancy` row identifies an entity and its declared X/Y world references.
Absent `solid_when`, it is always solid. A condition names a Boolean world
reference and an equality value. The dungeon door is solid while the chest's
Opened property is false; the chest is always solid. Decorative potion/shield
objects are not registered as obstacles. Querying actors are excluded from their
own occupancy by the existing collision semantics.

The canonical map embeds its tileset metadata, so it works with public Tiled
import without an external-TSX extension. Images remain project-relative. Map
property edits preserve the complete logic; reimport rejects broken references.

## Spatial behavior source

Version 2 retains shared definitions, independent instance state, typed properties
and explicit writer assignment. Each local property declaration now has `field`:

- `property`: local name resolves to that entity's imported property.
- `entity_x` or `entity_y`: local name aliases that entity's position; int32 only.

Actions retain `property.set`/`property.add` and local names. The player calls its
coordinate slots X/Y, but these are bindings, not extra duplicate position data.
Scene code cannot write a slot owned by an instance, even using the same writer
role ID. Other machines request changes using existing named-event bridges.

Each behavior declares `collision_queries`: local X/Y slots, grid size, cardinal
dx/dy and `include_actors`. A `collision.compare` guard names `query_ref` and
compares a Boolean blocked result. `eq false` means clear. Queries do not create
mutable variables or asynchronous machine steps. Bounds/terrain always apply;
actor occupancy applies when requested. Query grids must match the Scene.

The player has ordered move/facing-fallback routes: clear movement changes position,
increments Turns and sets Moved; blocked movement only updates facing and clears
Moved. The Scene sends the patrol one turn only after Moved is true. Patrol
right/left states try a step and otherwise reverse. Interactions use the existing
facing query bridge to chest/door, not collision queries.

The instance subset remains named-event/local-property logic, not a second full
Scene API. Presentation, SFX, bound text and effects remain ordinary Scene actions.
The Scene's authored loss-feedback event combines inversion, shake and sound.

## Remaining execution connection

Public lowering must consume these exact source fields to emit map, terrain,
occupancy, spatial behavior and presentation metadata with target admission.
The existing private encoders/runtime are reusable implementation components,
not a reason to copy the fixture's chunk-replacement assembly. Host preview must
implement the same semantics or keep refusing execution. Enable discovery only
after integrated tests and then confirm the publicly exported artifact on HW6.

No GUI layout/design work or firmware changes are included in API89.
