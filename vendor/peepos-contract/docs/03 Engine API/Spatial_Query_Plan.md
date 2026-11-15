# Spatial queries and checked movement plan

Status: design and implementation plan, 2026-11-15. Audit baseline:
`5e85ad2ae579f0706184a834c6fc11b5620abcbb` (API143).
This document adds no commands, source fields or executable capabilities.
Preserve existing projects and the canonical dungeon. Coordinate with
[grid transitions and input-active gameplay](Input_Active_Gameplay_Plan.md).

## Authoring corrections before new implementation

First complete the [API143 authoring audit corrections](Studio_API143_Authoring_Audit.md):
preserve shared flowchart links during duplication, add safe live authored inversion,
and remove repeated unrelated work from live visibility edits. Qualify the packaged
browser worker and publish matching contracts before resuming new spatial/movement
facilities. These corrections do not change the canonical dungeon or firmware.

## Agreed scope

Authors need to inspect arbitrary cells, read a bound actor's position, measure
separation and find a target along a row or column. Initial ranged targeting selects
**the first eligible enemy before a wall**, including offscreen enemies. It does
not hit every enemy or choose by group declaration order. Distance uses named
choices rather than requiring authors to reconstruct formulas or integer codes.
These are general Scene primitives, not built-in damage, chase or weapon rules.

## Existing implementation audit

| Facility | Authoring/save and preview | Device execution/export | Limits |
| --- | --- | --- | --- |
| Named adjacent checked destinations | Supported, ordinary and reusable behaviour logic | Eight directions connected; ordinary diagonal fixture hardware passed | Diagonal destination and both side cells must be clear; existing four-way behaviour preserved |
| Explicit cell collision/destination | Supported with signed integer literal grid coordinates | Explicitly excluded by current device discovery | Endpoint check only; not a path or arbitrary expression |
| Facing-relative checked destination | Supported in preview | Explicitly excluded by current device discovery | Facing remains cardinal in this path |
| Bound actor position references | Existing world references and behaviour Target coordinates | Existing admitted bindings used by installed behaviours | Target coordinates are read-only; this does not grant permission to move the target |
| Group target in cell ahead | Existing ordinary response query and response-local captured recipient | Installed GQT1 query and typed FIFO recipient connections exist | One cardinal adjacent cell; not a wall-blocked ray; installed admission currently limits each query to eight members |
| Interact ahead | Existing eligibility, approach sides and explicit recipient configuration | Existing admitted interaction export path | Adjacent cell only; not arbitrary-range interaction |
| Named distance checks | No dedicated primitive found in audited authoring modules | No identified device contract | Arithmetic references are not a named, unit-defined distance facility |
| First enemy before wall | No public ranged query found | No identified installed ranged traversal | Must add bounded terrain/target traversal |
| Checked multi-cell travel | No general path-check primitive found | Not established by adjacent movement support | A clear destination cannot justify crossing intervening walls |

Evidence: `destination_source.py` declares literal explicit cells and facing-relative
preview destinations; `map_export_discovery.py` restricts both ordinary and behaviour
device destinations to named adjacent directions and sets `explicit_cell=False` and
`facing_relative=False` for collision queries. These files are under
`tools/authoring/peepshow_authoring/`. `targeted_inputs.py` describes response-local
capture; `interaction_source.py` describes adjacent approach selection;
`world_references.py` lowers typed world operands.
`firmware/peepshow_hw6_fw0/Core/Src/ps_group_target_query.c` validates fixed-size
GQT1 rows and its `PS_GroupTarget_Select` delegates to
`PS_MachineWorldChain_InteractAhead`, with four cardinal facings. It does not scan
terrain along a ray. `PS_GroupTarget_Admit` enforces the current eight-member bound.

See [diagonal qualification](Diagonal_Checked_Destinations.md),
[behaviour destinations](Actor_Groups_and_Behavior_Destinations.md) and
[typed target inputs](Targeted_Inputs_Contract.md). Historical host-only statements
and raw module capability defaults are not the effective export contract:
map-profile discovery and final project readiness determine the admitted subset.
This audit is source inspection, not a new browser or hardware qualification run.

## Proposed common query model

Public names and schemas remain to be designed. The following are author-facing
concepts, not command names to implement in Studio now.

- Cell at explicit grid X/Y; actor's cell; actor's cell plus a bounded offset;
  adjacent cell in a named direction or facing. Preserve literal-cell projects.
- Cell clear/blocked using bounds, terrain and an explicit actor-occupancy policy.
- Target position through an explicitly bound entity, without scratch variables.
- Target within distance, with named metric and explicit cell units.
- First eligible target along a cardinal direction, with a positive bounded range.
- Path clear for a straight multi-cell move, separate from endpoint-only queries.

Logical map cells are zero-based. Existing world coordinates must be converted using
the admitted map cell dimensions, not mistaken for cell indices or screen pixels.
An off-grid origin is invalid for these grid queries; fractional gameplay will need
its own documented conversion rule. Cameras and visual movement do not change the
logical positions queried. No hidden truncation or unchecked coordinate overflow.

Named metrics proposed for the first distance check:

| Author choice | Grid meaning |
| --- | --- |
| Cardinal steps | abs(dx) + abs(dy) |
| Eight-direction steps | max(abs(dx), abs(dy)) |
| Straight-line radius | dx squared + dy squared <= radius squared |

These measure separation, not reachable path length. Walls can make a nearby target
unreachable. Straight-line checks use checked integer arithmetic, not floating-point
rounding. Returning a fractional numerical distance is deferred; an initial Within
range branch is sufficient for chase activation. Unequal tile pixel dimensions do
not silently turn a cell-based metric into a pixel-distance metric.

## Ranged selection and interaction

The initial ranged query excludes the origin and visits cells outward along a row
or column, stopping at the authored range, map boundary or first blocking wall.
It returns the nearest eligible group member before that obstruction. No target
is a normal branch, not an invalid-query error. The query does not itself send
Damage, move an actor, play an animation or consume a turn.

Recommended initial rules, to finalize in the versioned contract:
- Reuse authored blocking terrain; do not infer walls from artwork or visibility.
- Check terrain before targets in a cell, so a target embedded in a blocking wall
  cannot be hit through it.
- Non-target actors do not block the ray unless an explicit occupancy-blocking
  option is selected. Do not infer projectile blocking from group membership.
- Multiple eligible recipients at the same nearest cell are an ambiguity error,
  not a choice based on internal iteration order.
- Capture the selected recipient identity for the response's Found branch. Later
  FIFO delivery does not retarget if an earlier recipient moves. A captured target
  is not a persistent reference for a future event.

Keep range, blocking, eligibility and interaction approach restrictions separate.
A bow can query an enemy several cells away without making the chest interactable
at that distance. Arbitrary-cell actor selection should share the same eligibility
and ambiguity rules; it must not silently bypass an interactable's approach policy.
Diagonal rays, penetration, multiple hits, arbitrary-angle visibility, projectile
simulation, navigation/pathfinding and new collision channels are later extensions.

## Transactions, permissions and bounded work

Queries read the current tentative transaction state in diagram order. A later
query may see an earlier accepted position/property write in that transaction.
Invalid references, units, overflow, unavailable admitted terrain or ambiguity reject
the transaction; they never report clear. Preserve whole-chain rollback, typed
recipient ownership and existing queued delivery after the sender's terminal.

Checked movement must use the checked origin/path/destination with no intervening
relevant occupancy or facing changes. Extend the existing path validator rather
than introducing an author-maintained cached-clear variable. No check result may
leak across events. Recipient identity capture and movement-clearance validity are
separate guarantees.

Device admission must bound scan length, group membership, query count, event
expansion and retained terrain/storage. Queries must use prepared data without
query-time flash IO, dynamic allocation or unbounded loops. Traversing beyond the
viewport requires terrain preparation and receipt budgets, not merely a preview
loop over an in-memory map. Insufficient capacity must fail readiness/admission
with an authored path. Exact limits need measurement; do not promise unlimited
maps or targets or silently inherit preview-only capacities.

## Relationship to animated moves

A one-cell checked move can gain presentation interpolation independently of ranged
targeting. A two-cell Run must check every traversed cell, and each diagonal step's
side cells, before committing once. It must not reuse an explicit endpoint check.
Initial policy is all-or-nothing travel, not partial progress to the last clear cell.
Visual interpolation does not continuously move occupancy or trigger mid-path
pickups/attacks; any crossing-event semantics need an explicit later contract.

Busy/completion and clip repetition belong to the movement-transition plan. Queries
remain available to authored logic while presentation is busy, but the movement
controller discards new movement inputs under the agreed policy. Menu and shell
remain serviceable. No spatial query introduces an active simulation tick.

## Delivery sequence and acceptance

1. Version the common cell operands and named distance checks; connect ordinary
   and behaviour bindings, public editing, preview and installed execution together.
   Complete the existing explicit-cell/facing device gaps without altering old
   endpoint semantics. Test target read permissions and bounds/overflow rollback.
2. Add bounded first-target-before-wall selection, captured typed recipients and
   device terrain admission/receipts. Author an arrow through public operations.
   Test nearest vs group order, range edge, offscreen targets, wall before/beyond
   target, same-cell ambiguity, no target and rollback after later failure.
3. Add multi-cell path clearance for Run; preserve existing diagonal corner rules.
   Test an empty endpoint behind a wall, occupancy and invalidated checks. Adjacent
   visual transitions may be delivered earlier without claiming multi-cell support.
4. Author a chase example: bound Target -> Within range -> choose authored step ->
   check -> move. No implicit pathfinding or enemy activation policy. Preserve the
   dungeon and use a separate qualification fixture.

For every slice: create from an empty project through public operations; save and
reopen unfinished steps; undo/redo; test ordinary and reusable instances, copied
bindings and debugger operand evidence. Validate the actual packaged browser worker,
then export the same source and qualify HW6, menu/shell interruptions and STOP2.
Publish capabilities only for implemented paths; report physical qualification
separately. Do not hand GUI speculative commands or another preview-only gameplay
facility presented as device-ready.
