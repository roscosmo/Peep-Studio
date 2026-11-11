# Place another complete actor

API108 adds saved templates, explicit inherited groups, Apply, Reset override and
Make independent on top of this duplication contract. Read
[[Actor_Template_Contract]]; independent duplication below retains its old meaning.

API105 provides a public authoring operation for duplicating a placed actor's
setup. The acceptance case is **select Patrol -> place another Patrol -> choose
its cell and external bindings**. Editing and preview are supported; current
API112 device export compiles expanded assemblies under [[Studio_Authored_Map_Export]].
The canonical independent Patrols and Chest/Door path have passed hardware checks.

API106 adds complete placement removal and source-dependency inspection. It
does not delete a shared behavior or asset, even when removing its last instance.

API107 adds **placed-actor output responses** and an explicit collision-condition
binding. The canonical Chest now owns its opening feedback; Player no longer
handles a synthetic Chest opened event to play that Chest's animation.

## Chest and Door reuse, API107

Author the reusable Chest behavior as Closed / Interact -> set Opened -> emit
Opened -> Opened State. Select the placed Chest's Opened output and author its
response: play this object's opening clip, play its sound, send Unlock to the
chosen Door, then Return. The same event -> optional decision -> branch actions
grammar applies. Do not create another visible machine or forwarding event.

Use `scene.actor.output_response.set` with `scene_id`, `instance_ref`, `event_ref`
and `response`; remove one with `scene.actor.output_response.remove`, omitting
`response`. The saved record is `instance_behaviors.instances[].output_responses`
with `event_ref` and `response`. `project.actor.inspect.output_responses` exposes
it. Discovery is `scene_machines.actor_assembly.output_responses`, with schema
`actor-output-response-v1.schema.json` and the common command schema.

Decisions support Scene-variable, world-property, facing and collision comparisons;
other condition kinds are not part of this slice. Responses allow the existing 32 nodes,
32 paths, eight decisions and eight actions per path. Decisions precede actions.
The supported actions are play/cancel clip, effect, object visibility, SFX and
direct event sends. Visual actions address this actor's own bound world objects.
Return leaves machine and Scene States unchanged; game-level transitions belong
to explicitly addressed receivers. Calls, waits, loops and menu lifecycle actions
are not added. The existing declared writer must own any presentation writes;
adding a response does not silently assign ownership.

An output cannot have both an output response and an `outgoing` direct binding.
Remove that binding explicitly in the same edit batch when converting it. A
response can send to the desired game receiver itself. Existing projects keep
their old representation and semantics; opening one does not migrate it.

Duplicate the complete Chest, then duplicate the complete Door. Local feedback
responses are always copied, even with `copy_connections: false`: their own
visual/reference targets are remapped to the copy. External sends retain the
explicitly selected recipient until edited. Copying incoming turn/loss/unlock
actions remains the separate `copy_connections` choice. The response's sound
asset is shared; playing it is an independent event, not shared runtime state.

Configure the new Chest's Opened response to send Unlock to the new Door. For
this dungeon's key rule, use `scene.actor.set_bindings` on the new Door with
`bindings.solid_when = {reference_ref: <new Chest's Opened reference>, equals:
false}`. Inspect the new Chest to obtain that reference; Studio should present
the named object/property, not ask authors to construct its ID. This condition
is shown in `project.actor.inspect.occupancy`. `solid_when: null` explicitly
removes the condition, making the registered occupant always solid; it does not
remove occupancy. Duplicating a Door does not guess which Chest should unlock it.
Clear/rebind its outgoing Opened connection when it should not enter the original
destination room. Approach sides, collision, visuals and independent behavior
State remain part of the copied setup.

Only copied compilation graphs receive private output event addresses. Delivery
uses the existing bounded FIFO and the existing instance writer, without another
machine or executor. Feedback runs when that output's queued delivery is handled;
its sends are appended in authored order. A later receiver failure rolls back
the entire transaction, including property changes, clip requests and SFX.
Existing queue/graph/resource bounds apply to the complete lowered graph.

Preview selections carry `context: actor_output`, the instance/behavior and
authored output event, plus the selected nodes and branches. `from_state` is the
actor's State when the output is handled; `machine_ref` identifies its writer.
The containing trace
uses the actual instance/event, and names `writer_machine_ref` separately. GUI
tracing must navigate to that placed object's output response, not display a
generated Player handler. As elsewhere, a selected path is not physical audio or
display completion; `result` identifies rollback. Source diagnostics identify
the actor/output for response-graph errors.

Removal includes the actor's owned responses. An incoming send from another
actor's response is listed for explicit removal; its other feedback and edges
remain. A Door collision condition referring to a removed Chest is a dependency
that must first be retargeted or cleared. Save/reopen, undo/redo, independent
Chest/Door pairs, approach restrictions, one-shot feedback, named preview paths,
invalid-edit rollback and later-receiver rollback are covered by
`test_actor_output_responses.py`. Those tests establish host authoring/preview;
later public export/hardware evidence is recorded in
[[Authored_Dungeon_Hardware_Acceptance]]. Duplication is not linked prefab inheritance.

## Author workflow

1. Select a placed Patrol. Inspect its shared behavior, visual assets, collision,
   target and output connections through `project.actor.inspect`.
2. Choose Duplicate complete actor, a new identity and a world-grid cell. Choose
   explicitly whether to copy its incoming game connections. The dungeon's
   connections are Take turn, Check target and its contribution to loss feedback.
3. Keep or change the target actor and the Caught receiver. They start with the
   source Patrol's bindings. Ordinary authors select named objects/events; raw
   map identities belong to the service representation.
4. Preview. The new Patrol has its own position, facing properties and machine
   state. Selecting it must lead back to its behavior and actual game connections.
5. Move it or change those bindings independently, then save/reopen or undo/redo.
6. Remove the placement as a unit. Review its incoming actions; explicitly choose
   to remove them too. If a camera, actor or other rule still refers to it, follow
   the reported connection and retarget/remove that reference first.

Studio should expose one placement operation, not require a second sprite import,
manual property declarations, occupancy rows or relay events. After placement,
these remain ordinary inspectable source components. Turn participation must not
be hidden behind an automatic engine turn rule. No particular panel/layout is
required here, and backend support does not establish Studio usability.

## Public operations

Discover `service.hello.scene_machines.actor_assembly` and its command schema at
`schemas/authoring/actor-assembly-command-v1.schema.json`. Submit commands through
`project.apply_commands` with the current project revision. For example:

```json
{
  "kind": "scene.actor.duplicate",
  "scene_id": "room_1",
  "source_instance_ref": "patrol",
  "instance_id": "patrol_c",
  "position": {"column": 2, "row": 4},
  "copy_connections": true,
  "bindings": {
    "target_entity_ref": "object:2",
    "outputs": [{"event_ref": "caught", "machine_ref": "player", "target_event_ref": "caught"}]
  }
}
```

The optional `bindings` object changes only the named fields; omitted fields
inherit their source values. `outputs`, when supplied, replaces this instance's
complete output-binding list. An empty list deliberately disconnects its outputs.
`target_entity_ref: null` is allowed only when the behavior does not require a
target. Unknown targets, ports or receivers reject the entire edit.

`scene.actor.set_position` takes `scene_id`, `instance_ref` and `position`.
It moves a Scene-local placement. Imported object markers remain map-owned;
this operation does not rewrite a map shared by multiple Scenes.

`scene.actor.set_bindings` takes `scene_id`, `instance_ref` and `bindings` with
the same field semantics as duplication. Neither operation changes the original
Patrol. Behavior code, property writers and the gameplay turn policy are not
implicitly changed by a target selection.

`project.actor.inspect` takes the revision, Scene identity and instance identity.
It returns authored position, member visuals, effective property defaults,
world bindings, selectors, State overrides, occupancy, interactions and external
bindings. Its `connections` contain actual authored actions and Scene-relative
source paths. The duplicate command returns the new identities and copied
connections in the resulting source. Paths are revision-relative: refresh them
after edits; they are neither permanent IDs nor runtime execution traces.

## Remove a complete placement, API106

`scene.actor.remove` takes `scene_id`, `instance_ref` and a required Boolean
`remove_connections`. All fields are in the existing actor command schema.

```json
{
  "kind": "scene.actor.remove",
  "scene_id": "room_1",
  "instance_ref": "patrol_c",
  "remove_connections": true
}
```

Removal deletes that actor's visual objects, world position/reference bindings,
occupancy, selectors, State object overrides, object/effect write permissions,
behavior instance, outgoing bindings, interaction declaration and local placement.
With the explicit connection choice, it also removes incoming direct sends and
supported object actions. Remaining actions retain their order. Empty action
nodes retain their identities, connections and endings; removing an actor does
not rewrite a decision or remove a whole handler/flow.

An imported placement marker remains in the imported map. Removing a Scene actor
does not edit that asset or another Scene. Shared behavior definitions, artwork,
animations and sound assets remain available, including after the last instance
is removed. Deleting the original Patrol therefore leaves its copies operational.
Explicit-scope, Pickup, multi-behavior and menu-owned assemblies retain the
limitations below; this operation does not infer those ownership changes.

`project.actor.inspect.removal` provides `supported`, `unsupported`, `blocked`,
`blockers`, `requires_connection_removal`, `connection_count` and
`imported_marker_retained`. Blockers include another actor's target, camera
follow target and other logic/presentation references to the actor's world
bindings. Each has a `source_path`, `reference_kind` and `reference`. Paths address
the current Scene source; refresh after edits. Shared definition-local identities
and display labels are not mistaken for Scene references.

`blocked: false` does not authorize deleting connections implicitly. When
`requires_connection_removal` is true, Studio must offer an explicit choice and
show the affected sends/effects using the existing `connections` records. With
`remove_connections: false`, a connected actor is refused with
`ACTOR_ASSEMBLY_REFERENCED`. References outside the removable components/actions
also produce that error and identify the first remaining dependency. They are
never silently retargeted or erased. `blockers` supplies the list for navigation.

An author can retarget dependencies and remove the actor in one atomic edit:
submit the repairs **before** the removal command. The command inspects the source
at its position in that ordered batch. Final project validation still applies;
any refusal leaves source and undo history unchanged. Successful removal is one
undoable edit, invalidates the old live preview, and survives save/reopen.

The returned command result lists removed objects/connections and whether the
imported marker remains. Connection paths identify the source before that command
removed them. This is an author edit, not runtime despawning or device support.

## What is shared and what is copied

The new instance references the same behavior definition, sprite/animation and
sound assets. Editing that shared definition or asset affects all references.
The new entity, property defaults, visual objects, world references/positions,
occupancy, presentation selectors, State object overrides, interaction settings
and output bindings are independent copies. Relevant presentation-write ownership
is extended to the new visual members without introducing another writer.

Copy uses authored defaults, including imported-property edits, never the current
preview State or position. Runtime state initializes independently. Later changes
to the original actor's placement or bindings do not propagate to the copy.
This independent duplication operation does not create an inheritance link.
API108's separate template operations provide saved defaults, inherited groups,
Reset override and Make independent; nested prefabs remain deferred.

With `copy_connections: true`, each incoming direct instance send or supported
object action gets a counterpart immediately after the source action. Existing
actions retain their relative order. The dungeon's sequence becomes:

`turn A -> turn C -> turn B -> check A -> check C -> check B`.

All patrol moves still precede all adjacency checks. Loss feedback includes the
new Patrol's shake. These are visible edits to the existing response/flow,
not generated forwarding events. Outgoing bindings remain explicit connections
to game-level receivers; those receivers' logic is shared, not cloned.

With `copy_connections: false`, incoming sends and object actions are not added.
The actor retains its own complete components and outgoing bindings but receives
no new turn inputs until the author connects them. Generic queries may still
select an eligible actor. Camera/HUD references and arbitrary conditions elsewhere
are not replicated; they continue to refer to their originally selected actors.

## Scene-local map source

New placements are saved in optional `machine_logic.map_scene.local_entities`,
described by `scene-map-entity-v1.schema.json`. Validation, property resolution,
collision admission and preview materialize these entities over the imported
snapshot for that Scene only. The imported map and other Scenes remain unchanged.

Each local entity has a positive map object ID, name, integral grid-aligned
position, geometry and typed property defaults. IDs are unique against imported
and local entities. There are at most 64 local placements, in addition to existing
project/behavior/visual/action admission limits. This host bound is not a device
capacity promise. Overlapping registered actors, blocked terrain and out-of-map
placement reject the command. Reimport does not move local entities. An incoming
map object that collides with a local identity causes a diagnostic, not rebinding.

## Limits and validation

The first slice covers a V3 shared behavior instance on one map entity with at
least one world visual. Multiple behaviors on one entity, legacy event bridges,
explicit execution-scope partitions, menu-owned visual members and Pickup
components require further assembly handling and are refused explicitly.
Supported incoming actions are direct instance sends and the existing play
effect, play/cancel clip and object visibility operations. Unsupported targeted
actions refuse duplication rather than disappearing silently.

Existing final-transaction capacity and ownership checks still apply. In the
canonical single-node Finish player turn flow, adding a third Patrol fits;
adding a fourth by copying every connection exceeds that node's eight-action
bound. The edit is rejected atomically. Authors can explicitly restructure their
turn flow within the discovered graph limits; duplication does not silently
change ordering or raise limits. `ACTOR_ASSEMBLY_INVALID` describes command or
assembly errors; final source validation retains its existing path diagnostics.

Local placements are supported within the public map device profile. Readiness
checks the expanded source and package combination, not merely placement presence.
Preview success does not qualify firmware, timing, audio hardware or STOP2.
Existing projects without local placements retain their source and behavior.

## Acceptance evidence

The canonical recipe now builds Patrol A, then creates Patrol B in each room
with `scene.actor.duplicate`, at column 13 / row 3 with `copy_connections: true`.
It does not separately add B's sprite, occupancy, properties or event wiring.
The resulting turn flow is `turn A -> turn B -> check A -> check B`; both Patrols
remain bound to Player and contribute their own loss effect. This uses API106
without adding commands. Public device export was connected subsequently.

Patrol B is now a Scene-local placement, independent between rooms. The imported
Tiled marker formerly used for B remains unbound; the recipe does not rewrite
the shared map. Inspect the instance's current `entity_ref` rather than assuming
it is that old marker. An imported marker alone has no collision or behavior.
The checked-in example is explicitly regenerated; existing saved projects are
not migrated when opened.

`test_actor_assembly.py` constructs the dungeon from an empty project through
public operations, then places a third Patrol using the new public command.
It checks blocking movement, ordered turns, independent States, target binding,
loss feedback, restart, independent defaults, unchanged imported map/Room 2,
reimport conflict rejection, save/reopen and undo/redo. Invalid bindings and
capacity failures must leave the document and undo history unchanged. Tests
also cover duplicating an already placed actor and choosing not to copy inputs.

`test_actor_removal.py` follows placement with removal, checks that the occupied
cell becomes traversable and the remaining Patrols still take turns, and verifies
undo/reopen. It deletes the original and all Patrol instances without deleting
the shared definition/assets, reports camera/target/selector dependencies, repairs
them explicitly, and preserves empty flow action nodes and their endings.

This preserves the checked-in two-Patrol dungeon as the reference game while
making the additional placement a normal, tested authoring operation. See
[[Authorable_Dungeon_GUI_Review]] and [[Dungeon_Bottom_Up_Authoring]].
