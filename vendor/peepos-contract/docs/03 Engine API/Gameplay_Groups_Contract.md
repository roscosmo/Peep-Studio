# Ordered gameplay groups: API135

Status: implemented host authoring/preview increment, 2026-11-06. This implements
steps 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“2 of [[Enemy_Groups_and_Combat_Plan]]. It does not implement targeting,
damage payloads, probability, aggregation, or the replacement combat dungeon.
API136 subsequently adds targeting and typed-input support; see [[Targeted_Inputs_Contract]]
for precise contexts and remaining limits.
Canonical pet/dungeon source and existing executable semantics remain unchanged.

## Version and compatibility

The Scene may contain `gameplay_groups: {"version": 1, "groups": [...]}`.
Execution and the public editing commands require an `incremental_v1` project
with `execution_semantics: "terminal_order_v1"`. No project is automatically
converted. Missing `gameplay_groups` retains existing behavior; unknown versions
are structural errors with no fallback. Visibility groups remain separate.

Discovery publishes `service.hello.gameplay_groups` and
`execution_semantics.contracts.terminal_order_v1.gameplay_groups`. Per-Scene
`scene_machines.gameplay_groups` exposes the same contract. Ordinary response
node discovery includes `group` for this contract; shared behavior/flow node
support is not implied. Debugger capability/snapshots advance to version 7.

- Source schema: `schemas/authoring/gameplay-groups-v1.schema.json`.
- Command schema: `schemas/authoring/gameplay-group-command-v1.schema.json`.
- Response node: `gameplay-groups-v1.schema.json#/$defs/node`.
- Legacy golden fixture: `tests/fixtures/api120_execution_compatibility.json`
  under `tools/authoring`; retained unchanged.
- New contract vector: `tests/fixtures/gameplay_groups_v1.json`.

## Bottom-up authoring

1. Create the map Scene, place an entity, bind its visual and a shared behavior.
   Declare a behavior input such as `turn`. Bind Self properties and its explicit
   game-level outputs through the existing authoring operations.
2. Create a gameplay group with `scene.gameplay_group.set`. Choose its members
   explicitly, in order. Each member pairs its Scene `entity_ref` with that
   entity's `instance_ref`; neither is a numeric runtime slot.
3. Add one group node to an ordinary machine's event response. Its `next` edge
   is the explicit Completed continuation. Connect that to a decision, action,
   typed helper call or State/Stay terminal using the existing response grammar.
4. Duplicate an Enemy with `scene.actor.duplicate`. Same-Scene group memberships
   append the new entity/instance to the end. This is independent of
   `copy_connections`; false avoids copying ordinary send connections. Group
   controller nodes remain unchanged. Reorder by submitting the group's members
   in the desired order.
5. Save/reopen unfinished construction checkpoints as well as working ones.
   Missing entities, inputs, eligibility properties or group references produce
   readiness diagnostics at authored paths; they do not trigger replacement,
   rewiring or deletion. Run/build remain blocked until the gaps are resolved.

Example command inside `project.apply_commands.commands`:

```json
{
  "kind": "scene.gameplay_group.set",
  "scene_id": "room_1",
  "group": {
    "group_id": "enemies",
    "display_name": "Enemies",
    "input_ref": "turn",
    "members": [
      {"entity_ref": "enemy_a", "instance_ref": "patrol_a"},
      {"entity_ref": "enemy_b", "instance_ref": "patrol_b"}
    ],
    "eligible_when": {"property_ref": "TakesTurns", "value": true}
  }
}
```

`eligible_when` is optional. Its property must be a declared boolean property in
each member's behavior, with the usual explicit world/property binding. Without
it all valid members receive the input. Eligibility does not depend on camera
visibility, occupancy or whether an animation is playing.

Example ordinary response node:

```json
{"node_id":"enemy_turns","kind":"group","group_ref":"enemies","next":"after_enemies"}
```

`scene.gameplay_group.set` replaces one entire group or creates it. Omitted
eligibility clears the old predicate. `scene.gameplay_group.remove` removes that
group only, preserving references to it for readiness diagnostics. Both commands
use normal revision checks, atomic batches, undo/redo, explicit Save and archive
persistence. Duplicate member entities or instances and oversized groups are
structural errors, so the whole edit fails without changing source.

`project.actor.inspect` includes `gameplay_groups` with group identity, index and
input when the Scene has the component. Template capture/placement does not infer
destination membership. Place the template and explicitly edit destination groups;
no same-name matching or cross-Scene group copying occurs. A duplicate uses authored
defaults, never a running preview's current State/property values. Existing visual
visibility-group copy rules are unchanged.

## Execution and completion

At the group node, capture member identities and order. Before each delivery,
read that member's eligibility from the current tentative world. Run its input
and drain its causally queued consequences in FIFO order before considering the
next member. Those consequences can update another member's own property through
its declared input; the next eligibility check sees the result.

This is an explicit nested logical operation inside the existing root candidate,
not synchronous delivery for ordinary `send_event`. Ordinary sends elsewhere keep
FIFO semantics. Sends already queued by the caller remain pending until its
response completes; they are not part of a member's causal queue. A group's
Completed edge runs after all member work, including outputs, has settled. Empty
and all-ineligible groups complete once with zero deliveries. An input declared
by a member but unhandled in its current State is recorded as unhandled, as for
ordinary event delivery.

Only the complete root transaction publishes changes. A later member or caller
continuation failing rolls back earlier member State/property changes and pending
effects. Group settlement is not a partial commit. Caller State changes remain
at the authored terminal. Destination-clear proofs must be re-established after
a group operation because a member may have moved an occupant.

No animation/sound wait is added. Member work, outputs and continuations use the
existing bounded executor and ownership validation. A group cannot recursively
start another group, including through an output. Member consequences cannot
restart/change Scene, open/close a menu or enter the system shell in this first
version. Causal admission reports these at the group node; runtime guards also
reject them atomically. Dynamic interaction/query bridges inside member
consequences are currently refused. A later ordinary root event may use normal
lifecycle facilities after settlement.

## Limits and debugger

- At most 8 groups per Scene, 8 members per group, unique entity and instance
  identities within each group. Members must declare the group's named input.
- Group nodes are supported in ordinary responses, including shared trigger
  coverage. Typed helpers may occur before/after the node. Groups inside shared
  behaviors, actor-output responses or callable flow bodies are not supported.
- Existing 32-node response and eight-action path admission still apply. The
  proof counts one send per possible member against that path allowance; other
  actions on the same path share it. The public graph is not rewritten.
- Existing event/queue/flow/audio budgets remain in force. A root-wide delivery
  counter includes each member and its consequences; a group does not reset its
  allowance per member. No silent truncation or capacity retry occurs.
- Debugger `group` locations expose begin, member eligibility, tentative member
  completion and group completion. Member handler/action/decision locations retain
  their instance identity. Existing Logic Step, State Step, Continue, breakpoints,
  Inspect and Abort operate on the same candidate. Continue reaches the next
  breakpoint or steady state, not the next arbitrary animation frame.
- `machine_execution.trace[].terminal_response.groups[]` records captured order,
  delivery/skip results and per-member causal traces. `settled_tentative` must not
  be presented as committed; use the root result/debugger transaction outcome.
  Inspect does not rerun eligibility checks or deliver events.

## Qualification and remaining work

Public-service tests construct the group fixture from an empty project, using
public commands for map/entities, visual binding, behavior, inputs and responses.
They cover ordered output settlement, eligibility changes, empty/offscreen groups,
whole-root rollback, reorder, copy, unchanged controller source, strict invalid
edits, unfinished save/reopen, undo/redo, archive transport, typed continuations,
shared triggers, debugger stepping/breakpoints/abort and Scene restart defaults.
Legacy pet/dungeon source, preview and egg hashes remain the compatibility check.

## API152 installed continuations

Public export supports an ordered group followed by actions, decisions, another
sequential group, or an explicit State destination, including a self-transition.
Studio must preserve the authored graph; do not replace a destination with Stay
or generate relay events. The `next` edge remains the Completed continuation.
Discovery reports `gameplay_groups.device_subset.continuation: response_graph`,
`actions_after_group: true`, `explicit_state_destination: true` and
`response_program_revision: 10`.

Members execute in authored order, with each member's descendant events settled
before the next member. The caller resumes its successor after the group. Its
State destination executes only when reached, and a self-transition retains its
normal State activation/lifecycle semantics. All changes remain tentative until
the entire root succeeds. Failure in a later member or continuation rolls back
member changes, caller changes and pending effects together.

The exporter selects RSP1 v10 when this continuation is required. Existing tail
Stay groups retain their previous encoding. New v10 packages require matching
firmware; older firmware must reject them rather than reinterpret the graph.
Launch-receipt compatibility is 23 because retained response views grew; reinstall
the egg after flashing this firmware so its stored budgets are revalidated.
Existing nesting, causal lifecycle and aggregate-subset restrictions remain.
This extension does not introduce recursive groups or asynchronous waits inside
responses. Animation completion is still a separate authored event.

The packaged API152 worker qualification uses public transactions, undo/redo,
save/reopen, preview and package build, and compares its egg with desktop export.
Native qualification exercises installed loading and saved launch receipts.
These tests do not establish physical-device or fresh Android qualification for
the new continuation path. Existing dungeon content remains unchanged.
