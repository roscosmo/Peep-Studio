# Diagonal checked destinations — API142

Status: public authoring, host preview, device export and native installed playback
are connected. The HW6 ordinary-movement fixture passed on 2026-11-15: diagonals, corner blocking, menu/shell resume and return to STOP2. Shared-behavior diagonals have native installed-playback coverage, not a separate hardware run. The previously
qualified four/eight-way joystick fixtures establish input selection, not map
collision. No new browser artifact has been published for API142.

## Authoring

Declare a destination for a placed entity (ordinary logic) or Self (shared
behavior), then use the existing `destination.clear` / `destination.blocked`
decision and `destination.move` action. The diagram remains:

Input → destination clear? → move → authored continuation / State terminal.
The blocked branch does whatever the author chooses. No implicit turn or facing
change is added. Named literals are `left`, `right`, `up`, `down`, `up_left`,
`up_right`, `down_left`, `down_right`. Y increases down the map.

```json
{
  "destination_id": "step_ne",
  "entity_ref": "player",
  "cell": {"kind": "adjacent", "direction": "up_right"},
  "include_actors": true
}
```

This example uses an independent Scene entity ID. Legacy source continues to use
its existing entity references. Behavior declarations omit `entity_ref` because
movement refers to Self. `scene.machines.set` edits ordinary declarations and
responses; `scene.flowcharts.set` edits callable flow logic. Shared declarations
also have `scene.behavior.destination.set` / `.remove`, with `scene.response.set`
for responses. Existing revision checks, atomic editing, undo/redo, explicit Save
and save/reopen apply; no generated coordinate writes are saved into authored logic.

Use the separately qualified neutral-gesture profile with eight-way policy when
joystick diagonals are desired. Destination direction and input policy are separate:
any valid authored event can request a diagonal destination.

## Collision and transaction contract

For a diagonal from (x,y) by (dx,dy), test three cells in this fixed order:

1. Destination (x+dx,y+dy).
2. Horizontal side (x+dx,y).
3. Vertical side (x,y+dy).

All must be clear. Terrain and bounds apply to every cell. With `include_actors`,
other admitted solid actors also block every cell, including offscreen actors.
The moving actor does not block itself. With actor inclusion disabled, only terrain
and bounds apply. Visibility does not change solidity. There is no configurable
corner-cutting alternative in this increment.

A destination outside the map is blocked. Invalid bindings, misaligned/outside
actor origins, unavailable admitted terrain or invalid query operands reject the
transaction; they never mean clear. An invalid later check is not hidden by an
earlier blocked cell. Source validation rejects a Move without a same-path clear
proof, or after an intervening position/occupancy/used-facing write or flow call.

Both coordinates require the same declared writer (or writable Self coordinates).
The compiler emits two existing transaction-local writes. They commit together
with the root event chain; failure publishes neither. Queue ordering, ownership,
rollback, Scene-terminal ordering and bounded admission remain unchanged. The
existing conservative terrain reach covers both side cells without query-time IO.

## Preview, export and compatibility

Discovery reports eight directions and
`diagonal_corner_policy: destination_and_both_sides_clear` under ordinary and shared
destinations; the device subsets also expose `corner_policy`. Diagonal hardware
qualification is `ordinary_fixture_tested` for ordinary destinations/collision queries; shared-behavior hardware qualification remains `pending`. The installed map export profile revision
is 4; source schema versions and cardinal project semantics are preserved.

Private WOP1 revision 7 permits the diagonal literal offsets. Cardinal-only payloads
keep their previous encoding. Old wire revisions still reject diagonal offsets;
new firmware is required for an egg that uses them. Both Scene and behavior
metadata admission, storage planning, receipts and execution accept revision 7.
Host-only facing-relative and explicit-cell queries are still refused by device
admission even when mixed with revision-7 diagonal queries.

Logic stepping shows one authored Move action, with both coordinate operations
between checkpoints. `spatial_writes` contains both recorded before/after writes;
`spatial_write` remains the existing single-operation detail (the last operation
for a paired move). Decision query evidence includes `checked_cells` and
`corner_policy: both_sides_clear`; inspecting it never reruns the query.

Cardinal facing, interaction approach sides and actor adjacency/attack range remain
cardinal. This does not add eight-way facing, diagonal interaction or Chapter 1
combat rules. Smooth slides, one-shot walk transitions, fractional positions,
continuous collision and input-active simulation ticks remain in
[[Input_Active_Gameplay_Plan]]. Existing canonical dungeon/combat sources are unchanged.

## Qualification

Tests exercise all four diagonals, destination/side terrain and occupants, bounds,
invalid origins, ownership, rollback, undo/redo and save/reopen. Native tests check
resident queries with no additional Storage submissions. An unsaved public combat
variant compares ordinary and shared movement with installed C playback, including
inspection and receipt launch, menu/shell interruption and queued turns. The
canonical fixture remains the regression reference.

`tools/authoring/author_diagonal_qualification.py` creates a separate map from the
public empty-project recipe, saves/reopens it, exports an egg, and runs fourteen
neutral-rearmed movement cases through the public preview input stream. See
[[Joystick_Profile_Hardware_Qualification]] for hardware paths and checks. Native
and host results do not establish optical latency or physical STOP2 residency.
