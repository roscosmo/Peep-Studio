# STATE_SCENE World, Entity, and Turn Contract

## Purpose

This contract defines how one `STATE_SCENE` can own a complete low-rate game
world while preserving bounded `REACTIVE` execution and automatic return to
sleep.

A world-state change is not a scene transition. Moving an actor, damaging an
enemy, opening a chest, collecting an item, or advancing a turn updates objects
inside the active scene. A scene transition is reserved for logically distinct
content or a different execution primitive.

Example:

```text
STATE_SCENE: DUNGEON_FLOOR
  -> push PROGRAM_SCENE: TIMED_ATTACK
  -> receive bounded attack result
  -> resume DUNGEON_FLOOR
  -> finish the turn
  -> publish the settled view and wait contract
  -> yield
```

`REALTIME_SCENE` is obsolete terminology and is not a package scene type.
Interactive realtime content uses `PROGRAM_SCENE`. A fixed authored realtime
timeline uses `SEQUENCE_SCENE`.

## Core Model

A world-enabled `STATE_SCENE` may contain:

- one immutable world descriptor
- one or more compiled tilemap and collision assets
- a fixed-capacity mutable entity-instance pool
- typed world, scene, and entity properties
- a camera and viewport policy
- deterministic collections and tag masks
- bounded reusable behavior tables
- an optional bounded turn controller
- one settled render model and reactive wait contract

The scene remains active while these values change. PeepOS runs package logic
only for an admitted event, schedule, lifecycle event, or declared completion.
Cosmetic waiting animation never advances turns or mutates world state.

## Immutable Package Data

The following are compiled package data and do not require mutable instance RAM:

- entity definitions and defaults
- property schemas
- behavior, guard, and action tables
- tag definitions
- tile graphics and tilemaps
- collision and object layers
- spawn records and trigger records
- room, camera, and viewport metadata
- scene transition and result schemas

Runtime code must not parse Tiled JSON, authoring files, filesystem paths, or
dynamic dictionaries. Import tools convert source formats into bounded package
tables before installation.

## World Descriptor

Conceptual compiled shape:

```text
world_descriptor:
  world_id
  map_ref
  collision_ref
  width_tiles
  height_tiles
  tile_width
  tile_height
  camera_policy_ref
  entity_definition_refs[]
  initial_entity_records[]
  collection_records[]
  turn_controller_ref
  world_property_schema_ref
  budgets
```

All references are stable numeric IDs or validated package-relative table
indices. Installed runtime data contains no executable pointers.

## Entity Definitions And Instances

An entity definition describes shared immutable data:

```text
entity_definition:
  definition_id
  visual_ref
  property_schema_ref
  default_property_values[]
  tag_mask
  collision_shape_ref
  behavior_ref
  inventory_schema_ref
```

An entity instance occupies one slot in the active scene's fixed pool:

```text
entity_instance:
  instance_id
  definition_id
  active
  world_x
  world_y
  property_values[]
  animation_state
  visibility
  runtime_tag_mask
```

Rules:

- instance IDs are stable within the scene lifetime
- iteration order is deterministic by compiled instance order or stable ID
- mutable properties have fixed types, ranges, reset policy, and persistence
- custom properties are schema-declared slots, not runtime key/value maps
- inventories and status lists have fixed capacities
- entity records contain no raw pointers, hardware IDs, or host paths
- inactive pool slots do not imply heap allocation or compaction

## Collections And Tags

Author-facing tags such as `Enemy`, `Item`, `Blocking`, and `Collectable`
compile to fixed-width masks or bounded collection tables.

`FOR EACH entity tagged Enemy` is valid only when:

- the target profile admits the maximum candidate count
- iteration uses deterministic stable order
- the behavior invoked for each candidate has a validated operation bound
- the complete event transaction fits its action and world-operation budgets
- mutation during iteration follows a declared snapshot/deferred-commit rule

Runtime string matching and unbounded collection growth are forbidden.

## World Coordinates, Camera, And Rendering

World position is independent of display position:

```text
screen_x = world_x - camera_x
screen_y = world_y - camera_y
```

The exact transform may include tile dimensions, integer scale, clipping, and
camera policy, but it remains deterministic and bounded.

World entity count and render-element count are separate target limits. The
runtime culls entities outside the viewport and projects visible world content
into a bounded render model. A tilemap viewport is one bounded render command or
surface operation; it is not required to consume one retained element per tile.
One entity may produce zero, one, or several render elements according to its
validated visual definition.

If projected content exceeds the target render budget, compilation must reject
it or apply an explicitly declared deterministic visual fallback. Runtime
allocation order must not decide which gameplay objects disappear.

## Turn Controller

A world-enabled `STATE_SCENE` may declare a turn controller with bounded phases:

```text
1. resolve admitted player action
2. resolve entity behavior phase
3. resolve world effects
4. evaluate end-of-turn conditions
5. commit the settled view and wait contract
6. yield
```

One admitted input may therefore trigger a complete logical turn. The controller
does not create a free-running tick and does not remain awake waiting for the
next player action.

Required rules:

- phase count and phase order are declared
- every phase has a maximum candidate count and operation count
- entity iteration order is deterministic
- the runtime stages mutations in a bounded command/write journal
- validation failure or budget exhaustion preserves the previous committed
  world state and follows a declared failure route
- service requests use symbolic Engine actions and bounded completion events
- rendering occurs after a coherent world commit, not midway through an
  uncommitted turn
- the final pre-yield state publishes admitted events, schedules, waiting visual,
  and fallback

## World Operations

The Engine may expose bounded operations such as:

```text
CanMove(entity, direction)
Move(entity, direction)
MoveToward(entity, target)
IsAdjacent(entity_a, entity_b)
Distance(entity_a, entity_b)
GetEntityAt(world_x, world_y)
GetTileAt(world_x, world_y)
Damage(target, amount)
Heal(target, amount)
Spawn(definition, world_x, world_y)
Destroy(entity)
GiveItem(entity, item)
RemoveItem(entity, item)
```

These are symbolic authoring operations. Their compiled forms use stable IDs,
fixed records, and validated bounds.

Rules:

- movement and collision queries use compiled map/collision data
- occupancy conflicts have deterministic resolution
- spawn uses the fixed entity pool and has a declared `pool_full` result
- destroy marks or recycles a slot only at a transaction-safe point
- inventory overflow and missing-item behavior are declared
- damage, healing, and arithmetic obey declared range/overflow policy
- `MoveToward` uses an admitted bounded strategy; unrestricted path search is
  forbidden
- advanced pathfinding must declare search-node, memory, and operation budgets
  or use compiler-generated navigation data

## Reusable Behaviors

Entity definitions may reference reusable behavior graphs or macros such as
`CHASE_PLAYER`, `WANDER`, `GUARD_POSITION`, or `FLEE`.

Authoring reuse does not create dynamic runtime code. Tools inline or reference
validated bounded behavior tables. For a fixed event trace and world snapshot,
behavior selection and action order must be deterministic.

## PROGRAM_SCENE Integration

A `STATE_SCENE` may push a declared `PROGRAM_SCENE` for a timed interaction.
The package host remains mounted and the suspended state scene retains its
validated state according to target-profile limits.

The realtime scene returns a fixed-schema result record, for example:

```text
attack_result:
  outcome
  damage
  flags
```

Rules:

- result schemas are declared at compile time
- result payload size is bounded by the target profile
- only declared return routes may consume the result
- cancellation, inactivity, failure, and invalid-result routes are explicit
- resuming the state scene does not reset compatible presentation timelines
- remaining turn phases resume from declared transaction state; they are not
  inferred from display state

## Memory And Storage

Immutable definitions, maps, behavior tables, and visual assets remain package
data in admitted storage. Mutable active-world state uses deterministic runtime
RAM: entity slots, property values, camera state, turn state, bounded journals,
and renderer scratch.

The runtime must not load an entire package into RAM by default, stream from FAT,
allocate entities from a heap, or retain arbitrary authoring structures. Target
profiles publish abstract capacities and budgets rather than SRAM bank names.

## Power And Clock Policy

`STATE_SCENE` remains `REACTIVE` regardless of world complexity. Authors do not
select CPU clocks, STOP modes, DMA engines, or autonomous-display hardware.

The compiler derives a bounded workload class from entity counts, behavior and
query costs, render cost, service use, and latency requirements. PeepOS may
select the lowest validated clock profile that completes the transaction within
its admitted deadline. A temporary faster profile does not turn the scene into
`REALTIME`; after the transaction settles, the runtime yields and normal sleep
policy resumes.

## Target-Profile Limits

Each target profile must publish abstract limits for at least:

- world dimensions and tile size
- active and visible entity counts
- entity definitions, tags, collections, and custom property slots
- inventory/status capacities
- world operations and entity visits per event
- spawn/destroy operations per event
- turn phases and deferred mutation records
- pathfinding search nodes and scratch memory where supported
- projected render elements and tilemap viewport work
- suspended scene state and realtime result payload size

These limits are compatibility rules. They may be tuned as measured RAM,
latency, clock, and power evidence improves; they are not package-selected
hardware controls.

## Authoring And Validation

Tools should expose tilemaps, entity prefabs, instance placement, collections,
turn controllers, behaviors, collision, inventories, and conditions as authoring
features. They compile to the same bounded `STATE_SCENE` primitive.

Validation must reject:

- unbounded loops, recursion, or dynamic collections
- unknown entity/property/tag IDs
- property writes outside declared type or range
- behavior/query cost above the selected target profile
- missing collision, spawn, result, or overflow policy
- viewport output above render budgets without a deterministic fallback
- a realtime interaction without declared return/failure/inactivity routes
- map data that requires runtime parsing of its source format

The node graph represents meaningful scene structure. Ordinary world-state
changes remain data mutations inside the active scene.

## Scene Restart And Map Departure (Integration In Progress)

Restart Scene creates a fresh activation of the current Scene, not a package
reset or a shell Resume. Scene-local variables, instances, positions, camera,
timers and triggers start fresh; package values and explicitly retained machine
selections follow the existing Scene retention contract. A map-to-map exit uses
the same departure lifetime with a different destination. Loss may offer restart
without requiring a detour through another Scene.

The host's private `RetireMapScene` seam drains preparation without using the
full-package `DrainPreparation` path. It copies package slot declarations/values
and retained selections into pointer-free, host-owned departure storage before
returning Scene loans. The verified package source remains pinned. Pending output
and owner work must drain before those loans are released. Full package retirement
still closes the reader and clears host storage.

After retirement, `BeginMapDestination` accepts an inspected map Scene ID (the
same ID means restart), assigns a fresh Scene activation, and resumes the normal
metadata/terrain/output preparation path. The package session and source lease
do not change. Initial launch still requires the original checked inspection;
destination loading requires its retained result and exact previously committed
source lease. It reuses admitted package audio descriptors, not retired media
scratch, and retains the original checked Scene budgets.

`StartDepartureWorld` restores package values and retained selections before
visual selection. It rejects mismatched package sessions, duplicate/missing
slots, incompatible variable declarations, out-of-range values and stale
activation IDs. World, camera, instances and Scene-local values initialize fresh.
Publication commits the retained selections only after output admission succeeds.

Runtime now connects settled map exit dispatch to this path. The private
two-room fixture also connects authored restart, loss and room exits. Native restart coverage passes
retirement, reload, output preparation, publication and playback startup. The
workspace loan remains package-scoped; terrain setup receives a separate explicit
Scene activation. Terrain turns check the package loan and Scene-local residency
independently. Runtime publication keeps its existing package/loan identity check.
The pointer-free restoration/visual-selection tests pass; this is not hardware
or optical evidence.

Previous retirement checkpoint: all 28 native map-inspection/lifecycle tests passed, including the
Scene-only departure followed by full package retirement. The synthetic package
slot keeps its value and declaration after the source bank is cleared. Debug
firmware builds at 752088 bytes main RAM (+872 bytes for departure storage),
1002352 bytes ROM, and 15480 bytes SRAM4. No new hardware behavior is enabled.

Destination preparation checkpoint: 33 targeted tests passed across the combined
run and the corrected native-memory harness rerun. Coverage includes map
inspection/restart, package-value restoration before visual selection, terrain
owner identity and instance Scene memory. The owner descriptor builder uses
192 bytes of compiler-measured stack against its unchanged 256-byte limit;
this is a function measurement, not a whole-thread peak. Debug firmware builds
at 752136 bytes main RAM, 1004264 bytes ROM and 15480 bytes SRAM4. Authored
restart/exit dispatch and hardware validation remain outstanding.

Exit-state capture now distinguishes explicit lifecycle retirement from a
settled `PS_MD_REPLACE` root. For the latter, package values and retained
selections come from the private dispatch chain, not the older displayed bank.
Its destination is saved with the departure and cannot be changed by destination
preparation. Stale activation/definition, unsettled queues, conflicting dispatch,
invalid destination and out-of-range package values refuse capture before Scene
storage is released. Outgoing world changes, pixels and cues are not published.
Thirty map lifecycle tests pass, including an injected settled-candidate case
whose package value differs from the live bank and survives asynchronous teardown.
That capture checkpoint did not yet exercise Runtime owner-stop and relaunch.

Runtime transition integration now accepts a settled map destination and blocks
new gameplay input and sleep admission until the destination is ready. It cancels
the outgoing calendar, drains Scene preparation, requests Display stop through
the retained owner ticket, and checks stopped owners before returning Scene
storage. It then reloads, prepares, publishes and starts the destination using
the retained package inspection and lease. The package clock is not reset.
Runtime continues servicing the transition while no Scene is active.

The complete transition shares the existing owner acknowledgement deadline.
Pending owner/reader work waits for notifications rather than spinning on stale
completion hints. Timeout, cancellation or stage failure enters existing package
fault recovery; no new retry or peripheral access outside its owner is added.

Verification: 33 tests passed across map lifecycle/inspection, the extracted
production Runtime coordinator, package recovery drain and handoff ticket lifetime.
Coordinator coverage includes delayed owners, preparation draining before Display
stop, asynchronous continuations, 11 injected step failures and cancellation and
deadline expiry in every phase. Owner APIs are mocked in the coordinator harness;
this is not hardware proof. One additional existing shipping-continuation test
cannot extract `PS_HW6_OwnerStateMachines_HandleStartShippingIntent`, which is
already absent from the committed owner source; that unrelated test is unchanged.
Debug firmware builds at 752168 bytes main RAM, 1007608 bytes ROM and 15480 bytes
SRAM4. The next hardware step requires the authored two-map win/restart fixture.

### Authored two-room hardware slice

`tools/authoring/build_map_journey_fixture.py` builds
`build/map_journey/map_journey.egg`. Its two Scenes share immutable terrain and
tiles but have separate activations, room banners and fresh Scene-local state.
This is deliberately the same layout in both rooms, not a second terrain design.
Normal Package Install selects the map route; no debugger enable command is needed.

JOY moves/faces the player; A interacts with the adjacent facing chest or door.
The chest remains solid and gives the key. The door blocks until the key is held;
interacting with it then enters the other room. B restarts the current Scene,
including after `CAUGHT! B RESTART`, without restarting the package. Loss occurs
when the player is orthogonally adjacent to the settled patrol after a successful
move. Blocked movement does not consume a turn. These are authored fixture rules,
not firmware combat, door or chest special cases.

Mixed Scene/instance dispatch now settles the entire bounded receiver FIFO before
returning replacement. Equal destination requests coalesce; different destinations
reject the root with Scene conflict. Neither outgoing instance/world writes nor
outgoing pixels/cues are published. The private settled Scene bank remains the
source for pointer-free package-value/retained-selection departure capture.
Instance journals release their reservation on replacement or rejection.

The interaction query appends the selected instance receiver to the FIFO. The
fixture uses an authored `after_interact` continuation to enqueue `check_exit`
after that receiver, so the door property is checked after its update in the same
root. This does not alter FIFO ordering or introduce a firmware callback.

Same-Scene exits are accepted by the private machine projection used for this
fixture. Public export still reports `MACHINE_RESTART_UNAVAILABLE`; this checkpoint
does not advertise new Studio export support. The private generator preserves
the Scene retention trailer and uses the checked instance/terrain metadata.

The native journey exercises normal host input, same-Scene restart, both room
directions, loss and restart after loss with real inspection/loading/publication
and fake owner IO. The package lease survives each transition. The separately
tested production Runtime coordinator supplies the stopped-owner boundary.
Hardware confirmation of transitions, shell Resume and STOP2 remains required.

Verification for this checkpoint: 33 targeted tests pass across machine
presentation/mixed dispatch, map inspection/lifecycle and the Runtime transition
coordinator. Mixed-dispatch coverage includes equal and conflicting destinations
and rejection after an earlier receiver requested departure, for both native and
compiled instance definitions. Debug firmware uses 752168 bytes main RAM,
1007688 bytes ROM and 15480 bytes SRAM4 (no RAM increase, 80 bytes additional ROM).
The generated journey egg is 24256 bytes. Build success is not hardware validation.

Hardware subsequently passed the journey behavior, shell and STOP2 checks but
restart/room changes took nearly ten seconds. A halted capture showed transition
LOAD, startup METADATA, completed/delivered Display stop, and a pending read with
its completion hint set. The outer Runtime wake helper omitted active transitions
while no Scene was published, suppressing notifications and allowing the 25-tick
heartbeat to pace successive reads. It now accepts active transitions. The native
test executes that production helper across every transition phase and verifies
idle suppression plus launch, playback and recovery notifications. Debug rebuild
uses unchanged RAM and 1007696 bytes ROM. Hardware confirmation reduced the
reported transition delay to approximately 1.5 seconds, with STOP2 and shell
Resume still correct. The paused capture establishes state, not elapsed timing.

The subsequent `20261023_133625` wake-tail trace wrapped once and lost the initial
wake. Its retained tail shows two output preparation passes, each reading four
frames/1104 pixel-mask bytes; it cannot establish the whole transition duration.
Preflight resolves the viewport and retires its child preparation before normal
playback starts another pass. Reuse must preserve those ownership/admission
contracts, not simply bypass startup preparation.

`__fw0_map_transition_timing.gdb` reads the latest accepted transition's retained
phase timings without TraceX. The record survives ordinary input and resets on
the next accepted restart/room exit. Outcome 1 means playback ready; 2 marks
failure/cancellation, preserving the last phase. Entered-mask bits distinguish
zero-duration phases from phases never reached. Completed elapsed ticks include
scheduling and owner waits (100 Hz currently), not CPU-only or optical timings;
debugger halts during the operation invalidate latency interpretation.
Native tests cover successful phase coverage, failures, record replacement,
terminal-record preservation and tick wrap. Diagnostic Debug build: 752232 bytes
main RAM, 1008000 bytes ROM, 15480 bytes SRAM4. No preparation policy changed.

The first retained hardware timing measured 148 ticks: retirement 5, metadata 55,
preflight 61, playback preparation/publication 27; the other phases rounded to
zero at 100 Hz. This is elapsed time, not CPU utilization. Investigation found
resolved preflight cleanup reported not runnable until its child was already
retired, although the next cleanup call performs that retirement. The map job
now admits one immediate cleanup attempt. If the child remains pending, further
readiness uses its retirement callback when available, otherwise notifications
and the existing bounded wait. Viewport cleanup also waits for pending parent IO.
The attempt flag resets at each Begin; quarantine and completed jobs are not
runnable. Native coverage exercises real map retirement and the production
transition wait selector. This changes continuation readiness only; both output
preparation passes and their ownership/admission checks remain intact.

The following hardware timing measured 125 ticks: retirement 5, metadata 55,
preflight 37, playback preparation/publication 28. Metadata is still an aggregate,
not a measurement of flash speed. The same GDB helper now also prints
`g_ps_map_load_timing`: setup, old inspection storage release, Scene reservation,
image loading, map metadata loading/validation, and synchronous Scene preparation.
It records initial launch as well as replacements; match its Scene to the
transition destination. Its activation is the new Scene, while the transition
record identifies the departing activation. Ordinary playback preserves it.
The next idle load attempt replaces even an unfinished record; outcome 2 denotes
a returned error, not cancellation that occurs outside the loader.

Stage elapsed includes time between calls. Call counts and `step_ticks` measure
elapsed inside calls, charged to the entry stage even if the call crosses stages;
these include preemption and are not CPU utilization. Read counts/requested bytes
are split into image, bindings, map header, remaining map prefix, tileset header,
tileset descriptors and terrain header. They count accepted loader requests, not
completed physical flash transactions. The record ends before the coordinator's
final window release, so it need not sum to transition phase 4. Tick resolution
is 10 ms; zero ticks does not imply no work. Do not halt during the transition.
Native tests cover accounting, tick wrap, finished-record preservation, new and
unfinished-record replacement, and counters on the real installed-map load path.
Debug build: 752400 bytes main RAM, 1008688 bytes ROM, 15480 bytes SRAM4.
No loading, validation, clock, scheduling or sleep policy changed.

The subsequent hardware capture completed in 125 ticks: retirement 5, aggregate
load 56, preflight 37, playback preparation 27. Load subdivisions were
`{0,1,0,9,7,39}` ticks: synchronous Scene preparation dominates, not metadata IO.
Accepted loader requests totalled 14 and 7124 bytes. The final metadata call
crosses into Scene preparation, explaining its 39-tick call duration despite
only 7 ticks attributed to metadata itself. These remain elapsed, not CPU-only,
measurements. Further optimization is deferred by user direction; the ten-second
regression is resolved. Continue via [[Dungeon_Slice_Studio_Handoff]] without
making public authoring integration conditional on further performance work.
