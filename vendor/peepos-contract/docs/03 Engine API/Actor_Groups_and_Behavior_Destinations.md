# Actor groups and behavior checked destinations — API110

This completes the remaining host-authoring facility review in
[[Authorable_Dungeon_Design]]. Both facilities support public editing,
validation, save/reopen, undo/redo and host preview. Current API112 device export
supports behavior-local checked adjacent destinations in explicit cardinal
directions. Actor-group visibility, facing-relative destinations and explicit-cell
destinations remain preview-only. The supported dungeon path has passed hardware
checks; edited projects still require resource admission and testing. See
[[Studio_Authored_Map_Export]] and [[Authored_Dungeon_Hardware_Acceptance]].

## Actor-group visibility

Create a named group from placed world actors, then use Show/Hide group in an
ordinary event response or callable flow. Membership selects an entity, not an
individual sprite or behavior definition. All of that entity's world-position
visual bindings participate, including additional visuals bound later. Screen
UI is excluded. An actor does not need to be solid to join a group.

```json
{
  "kind": "scene.visibility.group.set",
  "scene_id": "room_1",
  "group": {
    "group_id": "enemies",
    "display_name": "Enemies",
    "members": [{"entity_ref": "object:5"}, {"entity_ref": "object:8"}],
    "visible": true
  }
}
```

The entity IDs above are illustrative: use the actual placement references from
the Scene/actor inspection. `scene.visibility.group.set` creates or replaces one
group under `machine_logic.map_scene.visibility.groups`. It creates the optional
visibility configuration if absent, preserving imported layer defaults.
`scene.visibility.group.remove` takes `group_id`; removing a referenced group
fails unless its actions are edited in the same atomic command batch.

An action is `{ "kind":"visibility.group", "group_ref":"enemies",
"visible":false }`. Groups default to visible. Each group contains 1..64 unique
world-position entities; a Scene admits at most 32 groups. These are host source
limits, not device RAM promises. Unknown members, duplicate IDs and UI-only
members are rejected. Missing/invalid action references cannot silently no-op.

Effective visibility is the existing child visibility AND world visibility AND
every group containing that actor. Showing a parent/group never overwrites child
flags or another group's choice. A hidden actor's sprite bytes are not resolved
for composition. Animation/gameplay continues, collision/interaction remains
unchanged, and offscreen actors retain their behavior. This is not Pause.

Snapshots expose each group's own flag and its flag under the world parent;
individual actors additionally obey all their other group/child flags. A group
snapshot is not a claim that every member is actually visible on screen.

Groups belong to the Scene, not to reusable object internals. Duplicate/place
does not silently join groups. Edit the membership explicitly. Removing an actor
reports its external membership dependency; remove that member/group in the same
edit before removing the actor. Saved templates retain their existing bindings
and inheritance semantics.

## Checked destinations in shared behaviors

A reusable behavior declares a destination for **Self** using the enclosing
Scene's map grid. Authors choose a cardinal adjacent cell, Self's named facing,
or an explicit zero-based grid cell. They do not enter pixel step sizes or expose
scratch query properties. The behavior must declare one Self X/Y property pair;
each placed instance must have registered occupancy. Target coordinates remain
read-only and are not a movement destination owner.

```json
{
  "kind":"scene.behavior.destination.set",
  "scene_id":"room_1",
  "behavior_ref":"patrol",
  "destination":{
    "destination_id":"right",
    "cell":{"kind":"adjacent","direction":"right"},
    "include_actors":true
  }
}
```

The declaration is stored in `behaviors[].destinations` on source version 3.
There are at most 128 declarations per definition. Facing-relative cells use
`{"kind":"adjacent","direction":"facing","facing_ref":"Facing"}`;
Facing must be a named facing property belonging to Self. Explicit cells use
`{"kind":"cell","x":4,"y":3}` and check the destination only, not a swept
path. Bounds are blocked. Invalid/off-grid/overflowing queries reject the whole
event transaction; invalid is never clear.

Use `scene.response.set` with `behavior_ref` to author the ordinary response shape:

```text
Turn -> Is destination Right clear?
          Clear   -> Move to Right; Face right -> Stay
          Blocked -> Face left -> Enter Left
```

The decision is `{"kind":"destination.clear","destination_ref":"right"}`
(or `destination.blocked`). The move is
`{"kind":"destination.move","destination_ref":"right"}`. State destinations,
branch labels and selected-response tracing are unchanged. The canonical recipe
uses these public operations for both Patrol direction responses and preserves
move-both-then-check-both turn ordering.

Move requires a clear check on every selected path. The check cannot cross an
event or legacy helper call, survive movement, or survive a write to coordinates,
occupancy properties or a facing used by that destination. Boolean property
writes conservatively invalidate actor-aware checks because they can affect
solidity. Facing changes do not invalidate a fixed-cardinal/explicit-cell check.
Typed calls expand in diagram order and preserve checks across unrelated actions;
no-op helpers preserve proof. Ordinary and Behavior Animated Move use the same
dependency rules as checked Move. See [[Studio_API164_Action_Placement_Audit]].
Authors still decide facing, rejection behavior and turn consumption. Low-level
coordinate writes remain available and do not acquire implicit collision checks.

The compiler lowers this source into existing query operands and transaction
writes. Facing-relative/explicit-cell moves use the existing atomic X/Y checked
move operation and journal. Queries remain local to each instance. There is no
retained query result, extra forwarding event or parallel game executor.

`scene.behavior.destination.remove` takes `behavior_ref` and `destination_id`.
Removing a referenced declaration rejects the edit. Supply the declaration and
response edits in one command batch when changing their interface. Existing
collision/property source stays readable and is not silently converted. Apply a
modified shared definition to its saved reusable setup explicitly when desired;
ordinary template conflict checks still apply.

## Discovery and verification

Discover `scene_machines.visibility` and
`scene_machines.instance_behaviors.destinations`. Each advertises its source and
command schema, limits and supported operations. Visibility remains preview-only;
destination discovery advertises the bounded `device_subset` and requires
whole-project readiness. Do not treat all editable destination forms as exportable.
`scene_machines.destinations` points to the separate behavior contract; the Scene
and behavior reference namespaces remain distinct.

Targeted tests build the dungeon from an empty project, edit these facilities
through public commands, and exercise independent patrols, facing/explicit
destinations, blocked branches, invalid checks, visibility rollback, member
removal and source persistence. This proves backend authoring semantics, not
Studio usability, hardware timing or firmware qualification.

Verification for API110 (2026-10-31): 67 targeted tests pass across the new public
workflows, checked-path proof, existing destinations/visibility, response
conditions, operand codecs, reusable templates and discovery. The from-empty
recipe completes 88 public editing steps. Both checked-in room definitions match
that recipe; the saved Patrol template was explicitly updated through the public
template operation. Firmware and the exportable canonical pet were not changed.
