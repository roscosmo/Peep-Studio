# World-property authoring: API87

Status: authoring-only. This exposes tested source editing and validation, not
installed map execution, public map preview, resource admission or hardware proof.
PeepOS remains authoritative; Studio consumes the shared service and schemas.

## Discovery

Read `service.hello.scene_machines.world_properties` and the corresponding
`scene_capabilities[scene_id].world_properties` in project responses. The latter
is null for Scenes without machine logic. Rediscover after restarting the service.
Do not infer support from a version number or the ordinary exportable action list.

- `host_editing=true`, `status=authoring_only`.
- `host_preview=false`, `runtime=false`, `export=false`.
- `hardware_validation=not_qualified`.
- Machine export profile and target capabilities are unchanged.

The capability provides schema paths, editable commands, reference fields and
types, writer kinds, comparison/action kinds, boolean restrictions, flow-guard
composition and validation/readiness error codes. Its world action list is
separate from the existing exportable machine action list.

## Editing

Use existing `project.apply_commands` transactions with `scene.machines.set` to
replace the machine graph, including `world_references`. Use
`scene.flowcharts.set` to replace flowcharts; declarations still belong to the
Scene machine graph. A batch may update both. Save/load and undo/redo use existing
project behavior; there is no second graph executor or Studio-owned validator.

Reference shape, writer declarations, guards/actions and examples are specified
in [[Tiled_Map_Property_First_Slice_Design]], under the typed-reference and
authored-world-source sections. Static strings are not runtime mutable values.
Writer omission/null means read-only; a flowchart keeps its own writer identity.
Other machines request owner work through existing addressed named events.

World actions occupy ordered action slots. Route world guards are conjunctive.
Flowchart branches support additional `world_guards` ANDed with `when`; arbitrary
world leaves inside `any/not/all` are not exposed. Existing combined limits apply;
each added flow world guard costs two predicate tokens. These are logic limits,
not LPBAM or RAM budgets. Do not infer a new target capacity from source counts.

## Validation and diagnostics

### Entity-position bindings (2026-10-18)

`world_properties.position_bindings` advertises authoring-only source through
`scene.machines.set`, in `machine_logic.world_positions`:

```json
[
  {"object_ref": "chest_sprite", "asset_id": "world", "entity_ref": "object:2", "offset_x": -8, "offset_y": -16}
]
```

An existing sprite is explicitly bound to a stable Tiled object ID, not its name
or array index. Position is `entity - camera + offset`; offsets are immutable
signed int32 source values. They replace, rather than add to, the object's
ordinary default X/Y while bound. Removing the binding restores normal default
position semantics. Unbound objects remain screen-relative. Multiple sprites
may share one entity with independent offsets, but each sprite has at most one
binding. No sprite is automatically created for an imported entity.

The binding owns both axes. Machine/flow position writers and State X/Y overrides
conflict, even when values happen to agree. Other object properties retain their
existing ownership. Binding an entity does not grant a writer for its world
coordinates; logic still needs explicit typed references and writer declarations.
Position-only Scenes need no otherwise-unused `world_references` declarations.

Shared validation protects object/map/entity references across edits, load and
map reimport. A rename or reorder does not change identity; deleting the target
requires repairing/removing its binding in the same transaction. Discovery links
`world-position-bindings-v1.schema.json`; `world_authoring` inventory includes
copied `position_bindings`, including Scenes with no logic world references.

Private lowering returns sorted numeric bindings for the existing firmware
projection, not a new egg chunk. Private preview projects settled entity/camera
values into existing object rendering without modifying defaults, live object
positions or animation clocks. It matches native signed-int16 saturation in
offscreen render scratch only; authoritative int32 world values remain intact.
Public map preview/export and installed lifecycle remain unavailable. This does
not qualify map rasterization, resource limits, timing or power consumption.

### World-property visual selectors (2026-10-18)

`world_properties.visual_selectors` now advertises authoring-only support for
`world.compare` leaves in existing presentation-selector `all` / `any` / `not`
predicates. Use `scene.presentation_selectors.set` / `.clear`, or include the
selectors in `scene.machines.set`. Example rule:

```json
{
  "when": {"kind": "world.compare", "reference_ref": "chest_open", "operator": "eq", "value": true},
  "visual_ref": "chest.open"
}
```

The reference must be declared in this Scene's `world_references`; a writer is
not required for a read. Existing exclusive visual ownership, final fallback,
eight-rule and sixteen-token bounds apply. Each world leaf costs one token.
Boolean literals/operators must match the declared type; int32 comparisons are
signed. Properties of different entities remain independently addressed.

Private backend compiler/preview tests evaluate final values after the complete
event chain, not intermediate receiver values. Same selected clip keeps phase;
read/admission failure rejects the transaction. All predicates are evaluated,
including later rules, so a failed world read cannot hide behind short-circuit
Boolean logic or an earlier match. Guard inventory includes deduplicated selector
predicates. Flowchart world-predicate composition remains unchanged.

Public `host_preview`, `runtime` and `export` remain false for world selectors.
General selector capabilities do not override these specific restrictions.
The private preview tests sprite selection, not map rasterization, position
projection, live lifecycle, resource admission, hardware timing or power.

Project document responses add `world_authoring`, tied to their enclosing
`project_revision`. It is null for an invalid bundle, otherwise:

- `status=authoring_only`, `resource_analysis=not_performed`;
- `scenes`: entries only for Scenes declaring world references;
- each entry has `scene_id`, `path`, copied `references`, `unique_guard_count`
  and `action_occurrence_count`;
- `preview_ready=false`, `export_ready=false`, `blocking_code` and a readable
  `message` explain unfinished integration.

Guard counts are deduplicated operand inventory; action counts are authored
occurrences, not execution frequency. Neither measures CPU work, framebuffer
updates, flash reads, LPBAM chunks or RAM residency. Empty `scenes` is not an
export grant: even unused imported maps currently block the whole package.

Keep showing existing `issues` and `build_issues`. `WORLD_REFERENCE_INVALID`
rejects malformed, dangling, mistyped or incorrectly owned source. Whole-project
validation protects referenced map deletion/reimport and allows explicit repair
within the same atomic batch. `TILEMAP_RUNTIME_UNAVAILABLE` remains the preview/
export blocker. General machine preview capabilities do not override the more
specific world capability or project readiness errors.

## Deliberately unavailable

Do not enable map rendering, installed package export, cross-Scene world-context
activation, arbitrary world expressions or target timing/power guarantees.
Private source compiler and logic-preview tests are backend verification tools,
not service operations for Studio to invoke. No firmware update or egg reinstall
is needed for this authoring-service increment.

Verification: 113 selected service/source/project/import tests pass, including
discovery, detached response data, per-Scene inventory, revision/undo/redo behavior
and unchanged map preview/export rejection. No hardware claim is made.
