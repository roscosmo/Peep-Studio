# Shared instance authoring — API88

Status: authoring-only. No firmware, installed instance format, target capacity,
public map preview or package export capability is added.

Discover `service.hello.scene_machines.instance_behaviors` and the matching
per-Scene capability. `host_editing`, `persisted` and `undo_redo` are true;
`host_preview`, `runtime`, `export` and `public_resource_admission` are false.
The existing machine export profile is unchanged.

## Source and editing

`scene.machines.set` accepts optional `machine_logic.instance_behaviors`.
It replaces the complete graph as usual; omitting this field removes the
assignments and definitions. `scene.machines.clear` removes the graph.
Ordinary project undo/redo and save/load apply. No separate mutable instance
store or new command protocol exists.

The version-1 source contains `behaviors`, `instances` and `bridges` arrays.
Its structural envelope is `schemas/authoring/instance-behaviors-v1.schema.json`.
That schema is not sufficient admission: the shared compiler validates graphs,
references, ownership and routing against the final project transaction.

- A behavior has `behavior_id`, `properties`, `states` and `machine_logic`.
  The graph uses the existing restricted single-role named-event machine model.
  Local operands are `property.compare` with `property_ref`, `operator`, `value`,
  and `property.set` / `property.add` with `property_ref`, `value`.
  Named self-`send_event` uses the existing action format. Definitions may not
  nest instance definitions. Timers, direct input, flows, Scene exits, effects,
  visual overrides and variable operations are not yet supported in this subset.
- Each local property declares `name`, `value_type` (`bool` or `int32`) and
  `writable`. Its name resolves on each assigned imported entity. Defaults and
  instance-specific overrides remain in the existing map-property system.
- An instance has `instance_id`, `behavior_ref`, typed `entity` (`entity_x`)
  reference and `writer_ref`. The writer is an existing Scene-role ID, not an
  extra machine allocation. Different instances use disjoint property bindings
  and independent State. Sharing a definition does not share mutable State.
- A bridge has `machine_ref`, `event_ref`, `target_event_ref` and exactly one of
  `instance_ref` or `query`. The named Scene endpoint must not also have a Scene
  handler. Query delivery chooses a facing-adjacent eligible instance; an empty
  cell is a no-op.
- A query declares typed `actor` and `facing` references, four distinct integer
  `facings` (`left`, `right`, `up`, `down`), explicit eligible instance IDs and
  positive `cell_width` / `cell_height`. Targets are stationary, grid-aligned,
  nonoverlapping interactables. Read-only target coordinates and the actor's
  coordinate/Facing bindings must exist in `world_references`.

All instance property bindings must also exist in `world_references`, with
matching types and exclusive writers. Scene/flow actions may not write an
instance-owned property even when they name the same numeric writer role.
Studio should create these declarations alongside the assignment rather than
asking authors to manage numeric slots. Neither the GUI nor this API introduces
a runtime name lookup.

## Validation and readiness

Final project edits and load run combined Scene/behavior compilation, typed
binding admission and conservative mixed-event bounds. Invalid source produces
`INSTANCE_SOURCE_INVALID` at the enclosing Scene field. Invalid world references
can produce the existing `WORLD_REFERENCE_INVALID` earlier. A rejected edit
publishes nothing and does not change revision or undo history.

Map reimport/property edits are checked against the complete remaining source;
they cannot silently invalidate instance assignments or create overlapping
interaction targets. Coordinated removal and map edits can occur in one batch.

The admission check uses a private 64-entry verification queue to cover the
existing maximum event-chain work. This is not an allocated device queue, a
limit on the number of map objects, a RAM estimate, a timing guarantee or LPBAM
admission. Installed allocation and full resource checks remain future work.

Public build reports `INSTANCE_RUNTIME_UNAVAILABLE`; public preview refuses
the source explicitly. The private mixed preview and native dispatcher tests
remain development evidence, not service execution readiness.

## Verification

`test_instance_project` exercises source persistence, undo/redo, malformed source
and conflicting ownership rollback, map reimport ambiguity, load diagnostics,
capability discovery and refusal of public execution even if map catalogs are
removed. Existing private source/preview/native tests remain applicable.
No firmware flash or egg reinstall is required for this authoring-only change.
