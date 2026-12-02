# Spatial queries and checked movement plan

Status: design and implementation plan, 2026-11-15. Audit baseline:
`5e85ad2ae579f0706184a834c6fc11b5620abcbb` (API143).
API144 implements the destination slice; API145 implements named actor distance checks; API146 connects directional target selection. Remaining sections are
planned capabilities unless explicitly marked implemented.
Preserve existing projects and the canonical dungeon. Coordinate with
[grid transitions and input-active gameplay](Input_Active_Gameplay_Plan.md).

## Authoring corrections before new implementation

2026-11-29 next design: [[Checked_Destination_Values_Plan]] specifies successful
query values passed through flow outputs and consumed by instant/Animated Move.
Facing-relative endpoints will be captured at check time under an explicit new
contract; existing query-ID semantics remain unchanged. Self-checking Move is
on hold. Read that plan for sequencing and public/device acceptance.

First complete the [API143 authoring audit corrections](Studio_API143_Authoring_Audit.md):
preserve shared flowchart links during duplication, add safe live authored inversion,
and remove repeated unrelated work from live visibility edits. Qualify the packaged
browser worker and publish matching contracts before resuming new spatial/movement
facilities. These corrections do not change the canonical dungeon or firmware.

## Common foundation implementation status

Implementation started against `1cfac44e90044631b82ccf11ea8320eefa5818a3`.
The API143 browser authoring corrections above have been published. The spatial
slice initially had no public capability or hardware-testable export; the
API144â€“146 sections below record its subsequent connections.

The original private host/native arithmetic foundation covers signed explicit cells,
actor-relative offsets, cardinal-facing forward/right offsets, and inclusive
Cardinal steps / Eight-direction steps / Straight-line radius checks. Native
`PS_TerrainQuery_Cell`, `PS_TerrainQuery_Probe` and `PS_TerrainQuery_Within` read
prospective world values and validate the active transaction identity. Probe
reports the required terrain block or outside; it does not claim that block is
resident or that a cell is clear. Invalid origins, bindings and overflow reject
the chain with the result unchanged. Distance is separation, not pathfinding.

### API144 destination connections

Ordinary and reusable-behaviour destinations accept:

- `{"kind":"cell","x":8,"y":8}`: an explicit grid endpoint.
- `{"kind":"actor_relative","x":2,"y":-1}`: an endpoint offset from the
  bound actor's prospective cell, in map axes.
- `{"kind":"adjacent","direction":"facing","facing_ref":"Facing"}`:
  one cell in the bound cardinal facing. Ordinary destinations use their
  existing facing reference field; reusable destinations bind `Facing` locally.

Use the existing public destination set/remove commands and clear-condition /
move actions. Scene collision queries additionally accept `offset: {x,y}` in
place of `cell` or `direction`. Schemas reject combinations of these forms.
Source permissions still require the moving actor's coordinate writer. Target
read bindings do not become movement authority. An explicit/offset endpoint
check is not swept clearance: intervening walls are not tested. Existing named
adjacent diagonals continue to require both side cells clear.

WOP1 revision 8 retains the 28-byte predicate record. Kinds 3/4 encode facing
terrain/occupancy, 5/6 explicit terrain/occupancy, and 7/8 actor-relative endpoint
terrain/occupancy. Paired-coordinate move operation 7 refers to its checked query.
The installed executor rechecks clearance, resolves against prospective values,
and stages both coordinates in the existing world transaction. Errors reject
that chain; no query performs Storage IO. Existing versions and four/eight-way
adjacent lowering remain unchanged. Earlier host-only WOP1 revisions 5/6 remain
refused by installed admission; newly compiled sources use revision 8.

Inspection and runtime preparation include bounded explicit-cell terrain anchors
alongside actor reach regions. Actor-relative offsets extend the reach proof;
explicit moves can continue with subsequent bounded movement from their anchors.
The area count, resident slots and scratch layout feed the existing retained Scene
and launch-receipt budgets. Out-of-map explicit cells are blocking and need no
resident block. Anchors currently remain separate even if duplicated; capacity
exhaustion refuses admission rather than falling back to query-time reads.

API144 discovery and map export profile 5 expose these destination forms and mark
the new spatial hardware qualification **pending**. Native query/move tests,
public-source installed package inspection, and ARM/native memory admission tests
cover the software connections. Firmware builds successfully. The canonical
dungeon source is unchanged. The actual API144 packaged worker passes public actor-relative destination edits,
undo/redo, ZIP save/reopen, scoped preview startup and egg export, plus the existing
pet/dungeon/combat acceptance suite. Its report is
`build/browser-spatial-api144.acceptance.json`. This is a local working-tree
qualification candidate, not a published release or physical HW6 qualification.

General facing-relative forward/right offsets still have private primitives only.
Path clearance and animated movement remain later slices. API146 directional target selection is described below.
Named actor distance checks are connected by API145 below.

### API145 named distance checks

An author declares two actors and a named metric, then uses **Within distance?**
as a decision in an ordinary or reusable response. The Yes/No branches remain
ordinary authored actions and State destinations. This facility does not create
chase, damage, turns or targeting policy automatically.

- `cardinal_steps`: `abs(dx) + abs(dy) <= radius`.
- `eight_direction_steps`: `max(abs(dx), abs(dy)) <= radius`.
- `straight_line_radius`: `dx*dx + dy*dy <= radius*radius`, without floating point.

All values are in map cells, including non-square pixel cells. Radius is an
integer from 0 through 4294967295, inclusive. Radius zero matches two distinct
actors occupying the same cell. Visibility, solidity and walls do not affect the
result. Both actors must belong to the same admitted map grid. Missing bindings,
off-grid positions, outside-map positions or invalid numeric data reject the
transaction; they never mean Outside. Reads use current prospective transaction
positions, with no saved query result, query-time storage reads or allocation.

Ordinary declaration in `machine_logic.distance_queries`:

```json
{"query_id":"near_enemy","entity_ref":"player","target_ref":"enemy",
 "metric":"straight_line_radius","radius":5}
```

Both entities need registered occupancy coordinates and declared world references.
The entity identities above are examples, not reserved names.

Reusable declaration in `instance_behaviors.behaviors[].distance_queries`
(source version 3):

```json
{"query_id":"near_target","x":"X","y":"Y","target_x":"TargetX",
 "target_y":"TargetY","cell_width":32,"cell_height":32,
 "metric":"eight_direction_steps","radius":4}
```

X/Y are declared Self coordinate properties; TargetX/TargetY are read-only
coordinate properties owned by the instance's explicitly bound Target. Instances
share the definition, but resolve their own Self/Target bindings. A query confers
no write permission. Existing Target binding restrictions remain unchanged.

Either declaration is consumed by a Boolean condition:

```json
{"kind":"distance.compare","query_ref":"near_target","operator":"eq","value":true}
```

`eq`/`ne` and Boolean values express within/outside; Studio should present a named
Within distance decision rather than numeric query-kind codes. Ordinary flows can
use the same condition in `world_guards`. Query identities share the collision /
destination query namespace and must not collide. A condition cannot reference a
query of the wrong kind.

Public editing uses `project.apply_commands` with `scene.machines.set`; ordinary
flow bodies can also be edited through `scene.flowcharts.set`. Existing response
editing commands accept `distance.compare`. Normal revisions, atomic edits,
undo/redo and explicit Save apply. The schema is
[distance-queries-v1](../../schemas/authoring/distance-queries-v1.schema.json).
Discovery exposes `scene_machines.distance_queries` and
`scene_machines.instance_behaviors.distance_queries`, their fields, metrics,
radius limits, failure policy and device subset. Map export profile revision 6
adds `named_actor_distance_checks`; project readiness and exact installed memory
admission still apply. This does not enable non-map distance queries.

WOP1 revision 9 extends each query record from 28 to 32 bytes: the existing six
coordinate/grid integers and kind are followed by an unsigned radius. Kinds
9/10/11 select the metrics above; dx/dy encode Target coordinate binding indices.
For other kinds the radius is reserved zero. Revisions 1â€“8 retain their existing
interpretation. Runtime query storage includes the radius and is counted through
the existing Scene planning, inspection, preparation and receipt budgets.
Distance queries do not increase terrain coverage to their radius.

Software qualification covers public ordinary/shared edits, preview boundaries,
independent instances, history/reopen, public egg export, installed inspection and
receipts, real native query execution and rollback. Physical HW6 qualification is
still pending. Browser artifacts remain local qualification candidates until an
explicit committed release is published; updating source does not update Studio's
bundled worker. Canonical dungeon content remains unchanged.
The packaged API145 worker passed the public shared-distance workflow and existing
pet/dungeon/combat suite; report: `build/browser-distance-api145.acceptance.json`.
The firmware compiled with the existing unrelated diagnostic/main.c working-tree
edits still present; this is not clean-release provenance or a hardware test.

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
| Explicit cell collision/destination | Supported with signed integer literal grid coordinates | API144 WOP1 v8, installed admission/execution; hardware pending | Endpoint check only; not a path or arbitrary expression |
| Facing-relative checked destination | Supported | API144 WOP1 v8, installed admission/execution; hardware pending | One adjacent cardinal step in this path |
| Actor-relative endpoint | API144 ordinary and reusable destinations | WOP1 v8, bounded preparation and installed execution; hardware pending | Map-axis signed offset, not swept clearance |
| Bound actor position references | Existing world references and behaviour Target coordinates | Existing admitted bindings used by installed behaviours | Target coordinates are read-only; this does not grant permission to move the target |
| Group target in cell ahead | Existing ordinary response query and response-local captured recipient | Installed GQT1 query and typed FIFO recipient connections exist | One cardinal adjacent cell; not a wall-blocked ray; installed admission currently limits each query to eight members |
| Interact ahead | Existing eligibility, approach sides and explicit recipient configuration | Existing admitted interaction export path | Adjacent cell only; not arbitrary-range interaction |
| Named distance checks | API145 ordinary and reusable conditions, three named metrics | WOP1 v9, retained query storage and installed evaluation; hardware pending | Inclusive integer radius in map cells; not path distance or visibility |
| First enemy before wall | No public ranged query found | No identified installed ranged traversal | Must add bounded terrain/target traversal |
| Checked multi-cell travel | No general path-check primitive found | Not established by adjacent movement support | A clear destination cannot justify crossing intervening walls |

Evidence: `destination_source.py`, `behavior_destinations.py` and
`scene_collision_source.py` define the current forms; `map_export_discovery.py`
publishes their installed subset. These files are under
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

Named metrics implemented in API145:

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

[[Animated_Move_Design]] settles the first slice: commit destination occupancy and
release origin at acceptance, interpolate presentation only, then deliver arrival
after the final Display receipt. The dungeon runs pickups and enemy turns from
that arrival response. Follow camera samples the visual slide; spatial queries
continue to use logical cells. This remains planned, not executable support.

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

## Directional target query implementation contract

The new `target.search` is an opt-in bounded query, independent of any interaction,
attack or other action. Legacy target nodes retain their one-cell facing semantics.
The search declares a direction (all eight named map directions or cardinal
`facing`), range 1..256 cells, explicit `stop_on_terrain`, and optional
`blocker_group_ref`. Its origin is the actor's prospective cell unless an explicit
`origin_cell: {x,y}` is supplied. Explicit origins with a named direction need no
actor field. Facing searches still identify the actor owning the facing property.

The origin is excluded. Each successive cell is examined nearest first. Bounds
stop the search. Terrain, when enabled, wins over a target on the same cell.
Eligible target-group members are selected before optional blocking-group members
on that cell. Ineligible members do not match or block. Two eligible targets at
the nearest matching cell reject the complete transaction; authored group order
is never an overlap priority. Visibility does not affect selection. For diagonal
steps both orthogonal side cells must pass the same obstruction rules; they are
not candidate target cells. Invalid/off-grid actor or member coordinates reject
execution rather than appearing empty. No query changes position or facing.

Found captures one response-local receiver identity. Subsequent `send_input`
uses that captured identity through the existing FIFO. Missing follows the
explicit Missing continuation. Selection itself never sends an input, changes
State, applies damage or starts an animation. Prior accepted writes in the same
transaction are visible; failure retains whole-chain rollback.

Installed implementation must retain versioned GQT1 operands, include the full
ray coverage in terrain preparation and receipt budgets, and perform no query-time
storage reads. Budget refusal is an authored-path export/admission error. Range
256 is a format bound, not a guarantee that every map and group fits on HW6.
API146 authoring, preview, export and installed execution are connected and
software-qualified. The actual browser worker and installed receipt/runtime tests
pass; physical HW6 qualification and a published release remain pending. See the
[public target contract](Targeted_Inputs_Contract.md#api146-directional-target-selection)
for fields, limitations and qualification evidence.


### API147 reusable query composition

Directional target queries now compose through ordinary and shared callable flows,
with typed actor, direction, range and gameplay-group arguments. Shared Self/Target
bindings resolve per placed instance. Found captures stay local to each invocation;
a selected target may be passed explicitly to a nested flow. The query still has no
interaction side effect: authored actions decide what to send to its result.

Authoring, preview, export and installed execution are connected. Public worker
qualification covers edits, undo/redo, archive save/reopen, preview and export.
Native execution covers shared and ordinary calls through full inspection and
receipt launches, plus invalid family admission. Existing dungeon source is unchanged.
Physical HW6 testing and publication of the API147 browser artifact remain pending.
See [API147 contract](Targeted_Inputs_Contract.md#api147-reusable-directional-queries).

## API148 named Facing connection

Named `facing.set` and `facing.compare` now accept up_left, up_right, down_left
and down_right in addition to the four cardinal names. Existing storage values
Left=0, Right=1, Up=2, Down=3 remain unchanged; diagonals occupy 4..7 in that order.
Authors use names. Facing-relative cells use grid vectors, not normalized pixel
vectors; forward/right offsets rotate with the named direction. Checked adjacent
movement tests both side cells for a diagonal, including actor occupancy when enabled.
The preview stages both coordinates in the same transaction, matching installed execution.

Directional `search.direction: facing` consumes all eight values, including
queries inside reusable behavior and callable flows. Legacy target queries
without a search specification retain their cardinal-only contract. Cardinal
chest/door approach policies have no eligible side for diagonal Facing and return
no target. Invalid values outside 0..7 still reject. The four-value legacy custom
interaction mapping remains unchanged.

Existing square terrain coverage already includes the diagonal destinations and
sides: no larger Scene/receipt allocation or new wire layout is needed. Use rebuilt
firmware for diagonal named Facing; older firmware does not implement these values.
Hardware and packaged-browser qualification for this increment remain pending.

The separate Sword/Bow dungeon construction is documented in
[Dungeon Weapons slice](Dungeon_Weapons_Authoring_Slice.md). Its A-button fallback
uses API148's installed `interact_ahead.no_target` connection: a successful empty
query queues the declared Scene receiver, while a hit delivers only to the
interactable. ISM1 revision 7 and receipt compatibility 12 carry and admit this
path. Hardware/browser qualification of the new slice remains separate.


## Next slice: projectile presentation and chase audit (2026-11-17)

Planning only; no new commands or executable capability flags are introduced by
this section. The hardware-tested Animated Move foundation is described in
[Animated Move](Animated_Move_Design.md), including deferred RAM/offscreen work.
Keep the canonical dungeon unchanged and extend a separate playable fixture.

### Existing chase primitives and remaining authoring work

The turn-based pathfinding decision below supersedes manual direction selection
as the recommended obstacle-aware chase workflow. Relative-position conditions
remain independently useful; they are not a prerequisite for using pathfinding.

Public world references expose entity_x/entity_y; declared Target coordinate
properties in reusable behaviors are read-only per-instance bindings. Ordinary
`machine_logic.distance_queries` and reusable `distance_queries` support
`distance.compare`, with cardinal_steps, eight_direction_steps and
straight_line_radius. All measure inclusive map-cell range, not path length or
line of sight. Distance does not authorize writes or automatically activate AI.
`distance_source.py`, `instance_source.py` and `distance-queries-v1.schema.json`
define these connections. `test_distance_behavior.py` exercises independent
bindings, public editing/checkpoint, preview and egg compilation; the existing
spatial qualification also covers installed query execution. This audit has not
qualified a complete chasing enemy on hardware.

Basic intended authored flow:
Take turn -> Target within range? -> choose direction toward Target -> check chosen
destination -> move/Animated Move -> arrival -> authored turn completion.
Outside range or blocked follows an explicit author branch. An author chooses
axis preference, diagonal permission, corner rules, stopping/attack distance and
whether to try another direction. There is no implicit pathfinding around walls.

The missing convenience to prove is relative-position direction selection.
Current ordinary `world.compare` and reusable response `property.compare` compare
against literals. Ordinary world.copy/world.subtract can calculate signed deltas
in owned scratch properties, but that is not evidence of a clean reusable chase
workflow. Do not require authors to recreate scratch-coordinate plumbing. Audit
and, if needed, add general typed reference comparisons or named relative-position
conditions, usable in ordinary/reusable responses and callable flows. These are
spatial primitives, not a hard-coded Chase action. Public object bindings plus
range checking already exist; the complete step-selection workflow still needs
bottom-up construction and end-to-end qualification.

### Projectile scope and existing foundation

Directional target.search already selects a first eligible target before configured
obstructions in eight directions, independently of any attack action. Animated
Move supplies interpolation, finite duration, optional clips, independent actors,
completion and suspension. Coordinated attack presentation supplies launch visuals.
However, Animated Move currently commits a checked map actor destination at start;
it does not implement swept collision or a non-occupying projectile path.
A response-local selected receiver also cannot simply be retained across a later
arrival event without explicit lifetime/identity support.

Proposed first slice: one preplaced reusable projectile visual per shooter (bounded
instances, no dynamic spawning), eight-direction straight travel, launch/travel/
impact phases, and an authored impact input/action. Selection and damage remain
separate. The launch snapshots a validated endpoint and optional target identity;
travel is presentation rather than actor occupancy. Missing-target travel needs a
public stopping-cell result (wall/bounds/range) rather than invented coordinates.
Existing target.search does not by itself prove that endpoint result is exposed.
Revalidate target identity at impact; never retarget to a replacement implicitly.
Define a no-longer-valid target branch. No automatic damage, enemy turn or attack
cost: the author connects completion to their own game rules.

### Accepted first projectile semantics (2026-11-17)

The following six defaults are agreed. They remain design requirements until the
public source, preview, export and installed paths are implemented and qualified.

1. Aim at launch: capture direction, stopping cell and optional target identity.
   Follow that fixed path; do not home or retarget implicitly.
2. Impact on arrival: after the final successful presentation receipt, revalidate
   the captured target. If it disappeared or left the impact cell, follow Miss.
   The authored hit action decides damage/effects; travel itself applies none.
3. Endpoint: first eligible target before configured obstruction, otherwise the
   last clear cell before wall, bounds or range limit. A wall immediately beside
   the shooter produces Blocked without travel. Retain existing eight-direction
   corner/obstruction rules. A replacement actor does not inherit a captured hit.
4. Timing: expose milliseconds per grid step; longer paths take longer. Diagonal
   grid steps initially have the same duration as cardinal steps. Validate the
   duration product and bounded format before accepting a launch.
5. Turn policy for the fixture: every accepted shot consumes one turn, including
   Miss and Blocked. Enemies take their turn after shot completion. Menu/shell
   remain available and suspend the sequence. Invalid transactions are errors,
   not successful blocked shots, and must not consume a turn.
6. Initial scope: one reusable preplaced projectile visual per shooter, one active
   flight for that shooter, no runtime spawning. Distinct shooters have independent
   flights. Starting another flight on a busy visual cannot overwrite the first.

Blocked has no travel frame to acknowledge: deliver its outcome through the normal
bounded queued completion path, not a fabricated Display receipt or inline callback.
Hit/Miss/Blocked are distinct authored branches that can join the same finish-turn
response. Search failure/invalid bindings are not Miss. Restart/Scene replacement
cancels the old activation without delivering a stale hit. Flight and launch clips
freeze/resume under the existing menu/shell lifecycle without replaying the shot.

The query is a launch-time snapshot, not continuous swept collision: moving actors
are not newly intercepted during flight in this first slice. Arrival validation
checks the captured identity/cell; it does not rerun targeting and select somebody
else. The fixture keeps enemies awaiting shot completion, while other projects
must explicitly author their own overlapping-flight policies. Homing, penetration,
dynamic interception and arbitrary-angle swept collision remain later work.

### First implementation slice: launch result and retained identity

The current `ps_group_target_query.h` API `PS_GroupTarget_Select` returns an
instance index or UINT32_MAX, not a travel endpoint or stopping reason. Its header
explicitly makes the identity response-local. `ps_response_program.h` stores the
transient capture for response/FIFO delivery; it is not a retained flight owner.
Therefore existing target.search and send_input cannot alone implement delayed
impact safely. Keep their old contracts unchanged.

Implement a versioned general directional trace result containing the resolved
origin, endpoint, direction, step count, stop reason and optional target identity.
Reuse existing terrain/group/corner selection rules. Do not expose scratch pointers
or require authors to calculate the last clear cell. Cover Hit, clear range end,
wall/bounds/blocker termination and zero-length Blocked, with ambiguous/invalid
queries rejecting the transaction. Name exact public fields in the versioned schema.

A projectile launch copies the result into admitted per-flight storage associated
with package/Scene activation, shooter/visual ownership and a unique flight token.
Retain a stable receiver identity and validate it again at impact; raw response-local
indices alone cannot authorize later delivery. Retained flight storage is allocated
by authored use and included in Scene/inspection/receipt budgets. No hidden heap.
Candidate state commits with the action chain and is discarded on rollback.

First regression fixtures must exercise the trace result independently of rendering,
then prove retaining a selected target beyond the originating response cannot hit a
replacement activation or different actor. Do not enable executable projectile
capabilities until timeline, lifecycle, completion and export connections pass too.

### Implementation sequence and acceptance

1. Implement the versioned launch-result and retained-identity slice above, using
   the agreed trajectory/impact policies; preserve existing target.search behavior.
2. Implement versioned endpoint/target identity and non-occupying presentation
   descriptors, semantic ownership, bounded completion admission and Scene/receipt
   budgets. Reuse existing timelines and owner protocols; no parallel executor.
3. Connect public edits, preview, export and installed launch/travel/impact execution
   together, including final receipt, target invalidation, rollback and menu/shell
   freeze/resume. Restart cancels old activation; no stale hit or duplicate impact.
4. Build from an empty project: bind Shooter and projectile visual, select direction
   and range, author launch and hit/miss responses, duplicate shooter with independent
   state. Save unfinished stages, undo/redo and reopen. Test actual browser worker
   and exported HW6 package, then hand GUI the qualified contract/artifact.
5. Add an authored range-limited chase enemy using the audited spatial primitives;
   qualify ordinary and reusable step selection, all direction signs, equal positions,
   outside range, obstacles/corners, Target rebinding and independent copies.

Projectile gameplay acceptance includes first target versus wall, missing target,
all eight directions, independent shooters, hidden/offscreen flight, invalidated
Target, menu/shell interruption, restart, impact ordering and STOP2 after completion.
Do not advertise projectile support merely because a sprite can visually slide.


## Agreed turn-based pathfinding and traversal contract (2026-11-17)

Status: accepted design, not implemented or advertised. Pathfinding is an engine
facility, alongside collision checking. Authors do not construct A* open/closed
sets, loops, parent tables or search arithmetic from States and actions. Reuse the
existing Scene executor and ownership model; no new Scene type or game executor.
The first slice is turn-based. Continuous pursuit/replanning is deferred to
[Input-active gameplay](Input_Active_Gameplay_Plan.md).

### Authoring model

Patrol and Chase are ordinary behavior States. A Chase State template may present
convenient Target, detection range, stopping distance and movement settings, but
its event/condition/action/completion logic stays inspectable and editable. It is
not a mandatory opaque A* State. The underlying Find next step facility remains
available independently for returning home, reaching a doorway or directing allies.
Studio may provide the template; PeepOS owns the validated search semantics.

An authored example:

- Take turn while Patrolling -> Player within detection range? -> enter Chase.
- Take turn while Chasing -> Target still eligible/in range? -> Find next step.
- Step found -> check/move to that cell using ordinary or Animated Move.
- Already at the stopping goal -> authored attack, interaction or finish-turn action.
- No route -> authored wait, patrol fallback or alternate action.
- Search limit reached -> explicit authored response, never reported as No route.
- Animated Move arrival -> authored turn completion; no automatic enemy turns.

The author decides whether entering Chase also takes a step during that same turn.
Proximity is evaluated when the authored response runs, normally after a player
turn; no continuous polling is implied. Detection radius and desired stopping
distance are separate. Being close enough does not prove line of sight or attack
eligibility. An occupied target cell is not automatically a legal destination:
a melee enemy normally requests a reachable stopping cell beside its Target.

### Public search semantics

Expose named From actor, Target actor or explicit cell, four/eight-way movement,
stopping distance/metric and bounded search limits. Return a response-local next
cell plus distinct Step found, Already at goal, No route and Search limit reached
outcomes. Missing/invalid bindings are diagnostics/transaction errors, not No route.
Exact public field and command names will be versioned during implementation;
these prose labels are not new callable API commands.

Return one next step initially, not an author-managed route array. Read current
prospective world positions and collision state; searching does not write position,
reserve cells, change Facing or apply damage. The move validates its step against
the same traversal rules and current transaction. Other actors can block a later
turn; request a new step then. Multiple actors cannot claim the same blocking
cell merely because each previously found a route.

Search has deterministic neighbor/tie order, integer costs and an explicitly
bounded admitted workspace and expansion count. Bound exhaustion is distinct from
exhausting all reachable candidates. Do not hide retries, allocate a runtime heap,
block indefinitely or perform query-time storage IO. Admit terrain coverage and
workspace through Scene inspection/preparation and receipts. Projects without
pathfinding must not pay a fixed maximum search-storage allocation. Decide exact
costs, tie order and limits in the versioned contract and match preview/device;
those numerical policies are not fixed by this design note.

### Shared actor traversal settings, including ghosts

Separate two author-facing concepts:

1. Blocks others: whether this actor participates as blocking occupancy for movers
   that respect actor obstacles.
2. Movement obstacles: whether this mover respects terrain walls, actor occupancy,
   both or neither.

A non-blocking collectible is not thereby allowed to walk through walls. A ghost
may explicitly ignore terrain and other actors, independently of whether it blocks
others. Map bounds always apply. Invalid coordinates or references never mean clear.
For diagonals, both side cells are checked against the same obstacle categories the
mover respects. Ignoring terrain removes wall/corner rejection from terrain only;
if actor obstacles are respected, blocking side actors still prevent corner cutting.

Use the same resolved traversal policy for public destination collision checks,
pathfinding, checked ordinary movement and Animated Move. A route must not be
accepted under ghost rules and then refused by a hard-coded wall check in the move.
Keep low-level unchecked position writes explicit; this work does not silently
convert every coordinate write into collision-aware movement. Visibility, rendered
presence and offscreen completion optimization do not change traversal rules.

Preserve existing project behavior: audit current occupancy/solidity settings and
lower them to equivalent legacy rules. New explicit settings must not reinterpret
old non-blocking objects as ghosts. Publish defaults, migration and diagnostics
before enabling new source versions. Do not use duplicated private collision flags
in separate search/render/movement paths.

### Distance, line of sight and reachability

Existing Within distance checks ignore walls. Keep geometric range, clear line of
sight and route reachability separate named concepts. Existing eight-direction
search tests obstructions on its ray; it is not arbitrary actor-to-actor line of
sight. A target three cells across and two up requires a separately specified LOS
facility if sight is desired. A blocked sightline does not prove there is no route
around the obstacle, and a valid route does not grant an attack through a wall.
General LOS remains a separate planned query, with grid crossing/corner policy to
specify before implementation. Do not bundle an ambiguous is_blocked result into
distance or require LOS for every chase.

### Delivery sequence and acceptance

1. Audit and version shared traversal settings, preserving legacy behavior; connect
   authoring, validation, preview, export and installed checks/moves together.
2. Specify and implement bounded next-step search, typed outcomes and response-local
   destination consumption, shared Target bindings and ordinary/callable use. Connect
   inspection/receipts and whole-chain admission, rollback and debugger evidence.
3. Author Patrol -> Chase -> Patrol through public operations from an empty project.
   Bind Player, choose range/stopping rules, choose grid or Animated Move, then copy
   an enemy with independent State and a shared definition. Save unfinished work,
   undo/redo, reopen and inspect every branch without private wiring.
4. Qualify the actual browser worker and export the same source for playable HW6
   testing before GUI receives an executable-support claim. Preserve canonical dungeon.

Cover routes around walls, unreachable/occupied goals, start already at goal,
bounds, four/eight directions and corner blocking, range entry/exit, moving Targets,
multiple enemies, deterministic ties and deliberately exhausted search budgets.
Test ghost and normal enemies on the same map, including non-blocking but
wall-respecting actors, and prove search/movement policy agreement. Test invalid
bindings and rollback; menu/shell interruption, restart/Scene replacement, completion
ordering, offscreen gameplay and return to STOP2. Measure search RAM/work against
larger admitted maps, not only the demo. No automatic background replanning or
continuous simulation is part of this slice.


### Launch foundation implementation checkpoint (2026-11-17)

The private version-1 result and staged flight identity are implemented; see
[Projectile Launch Contract](Projectile_Launch_Contract.md). Existing directional
selection is preserved. The checkpoint does not connect public projectile editing,
preview flight, installed Scene storage or actual impact dispatch. Those remain the
next slices; the schema/API and browser artifact do not yet advertise projectiles.


### API151 projectile editing and retained playback increment

Public incremental definitions and launch references now save/undo/redo/reopen.
PJV1 descriptors, semantic association, count-scaled retained storage and isolated
receipt-gated timelines have regression coverage. See the updated
[Projectile Launch Contract](Projectile_Launch_Contract.md).

Execution remains disabled: installed Scene loading/receipt budgets and host
whole-chain launch/output/impact dispatch are the next connections. Do not present
this as an executable projectile, publish an export claim, or alter the canonical
dungeon. The new native storage planner does not yet increase the installed arena.
