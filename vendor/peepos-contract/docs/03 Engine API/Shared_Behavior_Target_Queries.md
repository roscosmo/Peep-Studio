# Shared behavior Target queries and outgoing events

Status: native adjacency, read-only Target bindings, source lowering, preview
and query metadata transport are implemented and tested. Outgoing-event source,
budget analysis and preview are connected. Private native outgoing delivery is
tested, with an explicit native topology verifier and private metadata transport.
Installed admission and canonical dungeon conversion are not connected yet. Discovery remains
unchanged: do not expose the complete feature to Studio or claim an end-to-end
hardware test.

Governing contracts: [[Authority_and_Invariants]],
[[Scene_Machines_Native_Core]], [[Shared_Instance_Metadata_Layout]].

## Author-facing model

- **Self** is the entity already bound to a behavior instance.
- **Target** is an explicitly bound, read-only entity reference. Each patrol
  binds Player as Target; it does not acquire the Player's write authority.
- **Adjacent to Target** is a Boolean condition: one cardinal world-grid cell
  apart. Diagonal contact and overlap are false. Camera visibility and solidity
  do not determine adjacency.
- **Caught** is an explicitly connected outgoing behavior event, routed to the
  ordinary Round machine. It is not a global string broadcast.

The patrol definition contains the check once. Adding an instance supplies its
Self/Target and outgoing-event bindings, not a copied comparison flowchart.
All admitted patrols participate, including offscreen patrols. Radius-based
activation is outside this slice.

## Ordering and transaction rules

1. Accept a successful player move and update the camera through existing logic.
2. Move every patrol in deterministic instance order.
3. Check every patrol against its Target using the resulting staged positions.
4. Deliver Caught reports through the same bounded transaction queue.

A blocked player move does not consume a turn. Round accepts the first Caught
while Playing; later reports must not replay the loss sound or effects.
No partial state, movement or feedback is published if binding, query, queue or
output admission fails. Missing/stale data is an error, never a false condition.
The compiler and native loader must account for outgoing events in chain/queue
bounds, including cycles and multiple patrols reporting in one turn.

## Implemented native primitive

`PS_TerrainQuery_Adjacent` uses existing world-journal reads and admitted grid
geometry. Self and Target descriptors must identify distinct entities with
integer X/Y pairs and matching positive cell dimensions. Both positions must
remain aligned and inside the map. All four reads see prior staged writes;
the function itself performs no writes, event delivery, allocation or IO.
Failure leaves its output untouched and marks the supplied chain failed.

This does not require a collision bit read: adjacency is about actor positions,
not whether terrain or an actor blocks movement. It adds no camera culling,
new subsystem owner, clock policy or sleep policy. Runtime retains transaction
ownership; existing source/Scene admission remains the caller's responsibility.

Native tests cover four cardinals, overlap, diagonal/distant positions,
non-square cells and negative map origins, preceding writes by distinct owners,
read-only Target coordinates, stale/aborted/failed transactions, invalid pairs,
grid mismatch, off-grid/outside positions, extreme coordinates and unchanged
live positions/camera. The Cortex-M33 O0 regression bounds the primitive plus
its coordinate helper at 256 bytes of reported local stack frames; it is not
a complete call-chain or thread-stack guarantee. Existing terrain-turn tests
also pass. These are host tests and target compilation, not hardware evidence.

## Implemented Target bindings

Source revision 3 extends the revision-2 record with an explicit `owner` on each
behavior property (`self` or `target`) and a `target` on every instance. The
Target is an integer entity-X reference on the same map, distinct from Self.
Behaviors using it declare exactly one read-only integer entity-X/entity-Y pair;
foreign properties, writable Target coordinates, duplicate axes, missing Target
and unused Target assignments are rejected. Instances without Target operands
use null. Older source revisions reject these extra fields.

The private metadata encoder opts into ISM1 revision 3 explicitly. Layout and
storage sizes are unchanged from revision 2: the existing local-to-world slots
carry the pair. The native materializer independently requires exactly two
foreign coordinate bindings, X and Y of one entity, both locally read-only.
Self properties/coordinates keep their existing writer rules. Revisions 1/2
continue refusing foreign coordinates. Ordinary revision-1 export explicitly
refuses spatial/Target source; the qualification encoder selects revision 3
when an admitted instance has a Target. No new public export grant is made.

Tests cover shared Target slots with independent Self properties, strict source
fields, forbidden Target writes, preview guards using current Target position,
native materialization, malformed pairs, writable mappings and revision
downgrade refusal. Existing source/preview/metadata regressions pass. The native
tests compile the modified materializer for Cortex-M33; this is not a flashed
firmware or full application-stack qualification.

## Remaining end-to-end connections

- Complete source/schema/discovery for the adjacency condition and outgoing
  events. Target source lowering is implemented but not advertised as the
  completed feature.
- Outgoing event metadata and native mixed receiver dispatch, with independent
  native bounded-work checks and cycle refusal. Source/preview are connected.
- Canonical two-patrol dungeon conversion removing the duplicated check flow.
  Verify move-all/check-all order, offscreen catches, duplicate reports and
  rollback; then build and qualify restart, sound/effects, shell and STOP2 on
  hardware. Only advertise capabilities that are actually connected.

## Adjacency query connection

Revision-3 behavior source may declare `adjacency_queries`. Each record names
`query_id`, Self `x`/`y`, `target_x`/`target_y`, `cell_width` and `cell_height`.
The coordinate names resolve to declared local operands, not numeric world
indices. The compiler requires Self-owned X/Y and Target-owned X/Y. An
`adjacency.compare` guard names the query and compares its Boolean with `eq` or
`ne`. Collision guards cannot address adjacency declarations or vice versa.

WOP1 revision 4 explicitly carries adjacency: the existing 28-byte query record
has kind 2, and its two signed direction fields instead hold nonnegative Target
X/Y operand indices. Kinds 0/1 retain terrain/occupancy semantics. Versions 2/3
continue rejecting kind 2. No descriptor storage is added: the native tagged
descriptor uses the same fields, and its historical `occupancy` member stores
the kind. Four distinct integer operand slots and positive grid dimensions are
required. Native metadata inspection validates even unexecuted query records.

Existing Scene query admission resolves both pairs to distinct admitted actors
with matching grid dimensions. Existing query access borrows the current turn
and checks its source identity before reading. No collision block is fetched by
adjacency; query failure poisons the transaction rather than selecting the false
branch. Instance preview remaps both Self and Target slots when sorting bindings.
It uses the complete admitted actor set, not visible sprites or solidity flags.

Tests exercise source-to-preview cardinal/diagonal/overlap/distant results,
offscreen coordinates, irrelevant solid terrain, invalid-position rollback,
native staged moves by different writers, stale source refusal, WOP4 corruptions,
metadata remapping and revision downgrade refusal. Cortex-M33 O0 compilation
checks the operand decoder and predicate local frames against 256 bytes each;
this is not a whole-thread peak or hardware timing measurement.

## Outgoing-event budget analysis (private, not delivery)

The private routing analyzer accepts explicit `OutgoingEvent(instance, event,
machine, target_event)` bindings. An outgoing endpoint must name an existing
local event with no behavior handler; it cannot shadow local logic. Its target
must be an existing Scene machine and named event. Duplicate endpoints and
mixed Scene/instance feedback cycles are rejected.

Work-graph nodes now identify an instance, not merely its shared definition.
This permits different output bindings for two instances without conflating
their dependencies. Definition bytes remain shared. Ordered repeated sends
retain multiplicity; query-selected receivers use the maximum of alternatives,
not their sum. Output delivery replaces its local endpoint rather than adding
an extra queue entry. Initial-root multiplication, Scene SEND batch limits and
total chain/queue limits remain enforced.

## Outgoing source and preview connection

Revision-3 source optionally includes an `outgoing` array. Each record has
`instance_ref`, `event_ref`, `machine_ref` and `target_event_ref`: the first pair
names the instance-local output endpoint, the second its ordinary Scene receiver.
Existing named self SEND actions address that output event; no new action opcode
or broadcast semantics are introduced. Versions 1/2 reject this table.

The combined compiler includes those bindings in the instance-specific budget
analysis. Preview resolves static bridges and outgoing endpoints without adding
queue entries or recursively executing receivers. The ordinary FIFO evaluator
runs the final receiver inside the same rollback-capable candidate. Later sends
cannot jump ahead of queued work. Two reports can reach Round in order, but only
the first matches its Playing state. Tests verify actual receiving-state change,
duplicate reports, independent instance selection, JSON roundtrip, invalid
bindings, feedback refusal and rollback of both instances when a later write
exceeds the journal capacity.

Native metadata and delivery are still pending. The hardware qualification
encoder explicitly refuses nonempty outgoing bindings rather than dropping
them. Ordinary metadata compilation remains restricted to source version 1.
Public schema/discovery and the canonical dungeon are unchanged at this stage.

## Private native outgoing delivery

`ps_md_receivers_t` can borrow immutable `ps_md_instance_output_t` rows for the
transaction. Dispatch checks all rows before receiver execution: instance and
Scene addresses, named events, duplicate endpoints and absence of local output
handlers. `PS_SceneMachines_InstanceOutput` checks native and packed routes.

Endpoint substitution happens at FIFO delivery, without appending another event
or executing a receiver recursively. Static bridges and outputs share a finite
resolution bound; an endpoint loop rejects the transaction. Existing event-chain
and queue limits still apply. Query-selected delivery remains a separate queued
receiver. World/instance/Scene state and effects keep the existing atomic resolve.

The mixed-receiver harness tests ten outgoing cases in each of native and packed
representation: successful delivery, cancellation, invalid instance, duplicate,
handler shadowing, endpoint cycle, stale activation, queue overflow, non-named
destination and missing table. Target compilation passes. This is not installed
support: native topology/cost admission and metadata transport remain required,
and the qualification export refusal remains in place.

Verification note: the isolated mixed-receiver and Scene-query suites pass. The
broad presentation suite stops in `native_effect_player_media_cases.inc:277`
waiting for `ef_read_pending`; the effect-media-only selector reproduces it
without running mixed receivers. Its root cause is not established here, and
the effect-media implementation was not changed. Do not report the broad suite
as passing.

## Native outgoing topology admission

`PS_InstanceMetadata_VerifyOutputRouting` independently solves the combined
Scene/instance dependency graph, rather than trusting compiler event counts.
Each instance has its own event-cost slots; shared immutable definitions remain
shared. The caller supplies `OutputRoutingScratchBytes` bytes in exclusive
temporary storage. That size is the Scene event slots, per-instance event slots
and one existing flow-analysis workspace. Old metadata planning and installed
callers continue using the previous verifier until transport is connected.

Before solving, the verifier checks all outgoing endpoints, duplicate/shadowed
bindings and bridge targets. Instance-local sends use that instance's costs;
outputs use the bound Scene receiver's cost. Queries take the maximum candidate
cost plus selection, never sum all candidates. Repeated sends retain their
multiplicity. Missing dependencies and cycles refuse; guards and states do not
prune dependencies. Final maximum-root, initial-root and queue claims must match
exactly and fit existing native limits. Refusal preserves the output record.

Native tests cover sixteen outgoing scenarios (including query selection,
empty eligibility, distinct instance bindings, feedback, undersized scratch,
bad claims and endpoints), plus eight existing host/native routing variants.
Cortex-M33 compilation bounds the new verifier's reported local frame at 256
bytes; that is not a total call-chain or Runtime stack guarantee.

## Private outgoing metadata transport

ISM1 revision 4 extends the 60-byte header with an outgoing count at offset 60.
The existing tables begin at offset 64; outgoing rows follow cells and precede
embedded graphs. Each 16-byte row contains instance, local event, Scene machine
and Scene event indices. Revision 4 retains revision-3 read-only Target authority.
Earlier revisions retain their existing wire layouts.

Native materialization owns the decoded output table in the unpublished Scene
region. Routing scratch sizing and verification select the instance-specific
outgoing verifier automatically. Invalid indices, duplicate endpoints, handler
shadowing, truncation and revision downgrade are tested; refusal preserves outputs.

Native Scene admission now accepts outgoing tables after the integrated coverage
described below. Reach analysis and lifecycle wiring follow those edges. Public
package export still refuses rather than silently losing bindings; this is not
yet an installed dungeon or hardware-readiness claim.

Stack validation and layout planning have separate temporary lifetimes; the
materializer releases its checked-plan copy before decoding. Playback startup
snapshots are isolated from ordinary dispatch. Exact Debug tests account for the
new helper frames and retain all existing ceilings. These static call-path
measurements are not whole-thread or hardware stack proof.

The targeted checkpoint passes 14 tests, including Debug stack accounting,
metadata corpus/materialization/routing and focused playback startup/dispatch.
Measured paths: metadata revalidation 3832 bytes (ceiling 4048), layout 3808
(4048), dispatch callers 992 (1080), startup callers 1048 (1080), materializer
wrapper/body 624 (680). No ceiling or configured stack allocation was raised.
The previously recorded broad effect-media failure remains outside this result.

## Outgoing reach and retained bindings

Terrain reach now solves Scene and per-instance event dependencies together,
within a pass bound equal to the existing cost-table entry count. An outgoing
endpoint uses its Scene destination's displacement; a query bridge takes the
largest eligible candidate, including offscreen candidates. Repeated sends add,
and unresolved feedback refuses without publishing a radius. Scratch ownership,
coordinate-write restrictions and the admitted root-count multiplier are unchanged.

Scene binding retains the output pointer/count in its receiver context, refuses
a missing output table, and clears borrowed references on successful retirement.
Busy or wrong-activation retirement preserves them. Focused native tests cover
these lifetimes separately from graph semantics and actual delivery.

The planning refusal was removed after the compiled revision-4 fixture passed
full Scene preparation and dispatch, as described below. No public discovery
change, dungeon conversion or hardware-readiness claim is made by this checkpoint.

Six targeted tests pass: reach/admission, outgoing lifetime, existing Scene
preparation and exact Debug stack regression, metadata materialization and
routing. Cortex-M33 O0 reach/admission local frames remain below 256 bytes;
this is not a whole reach call-chain or hardware measurement.

## Integrated outgoing Scene preparation

A source-compiled revision-4 fixture now passes through terrain Scene preparation,
binding and the actual session dispatcher. Two instances report to one ordinary
Scene receiver. Rejected publication leaves Scene state, instance state and world
properties unchanged; accepted publication commits them together. Stale resolution,
retirement while borrowed and final cleanup are covered. Exact peak capacity passes;
one byte less refuses without publishing readiness.

Scene planning sizes outgoing routing scratch per instance, matching the native
verifier rather than counting each shared definition only once. Existing metadata
without outgoing bindings retains its previous sizing.

The fixture explicitly seeds completed terrain residency for its zero-query
behaviors; it does not simulate or prove physical flash reads. Numeric metadata
projection now uses the source-driven qualification encoder directly, preserving
all outgoing bindings without a test-only replacement. General public map export
remains separately refused. Canonical patrol conversion and qualification-package
hardware testing remain outstanding.

Six targeted tests pass, covering integrated preparation, exact Debug stack
regression, terrain reach, retained output lifetime, materialization and routing.
This result does not include the previously noted broad effect-media failure.

The qualification encoder preserves the compiled outgoing table in revision-4
metadata. Twenty focused tests pass across mixed preview, metadata preservation,
integrated native Scene preparation, and existing qualification/public-export
separation. Discovery is unchanged: qualification encoding is not general public
map export support.

## Canonical dungeon reports

Both rooms now use the shared patrol definition's `check_target` event and
`beside_target` adjacency condition. Self supplies X/Y; each patrol's read-only
Target binds the player. A true check sends the local `caught` endpoint, explicitly
bound to Round/Caught per instance. Chest and Door have no Target.

Patrol control queues both movement events before either check event. The ordinary
Round machine still accepts Caught only while Playing, so repeated reports do not
repeat loss effects. The duplicated `check_caught` flowchart and its separation
references are removed; collision, camera, feedback and restart logic are unchanged.

Construction coverage adds outgoing connections after instances exist. Preview
coverage checks both instances in both rooms, including offscreen adjacency,
diagonal/overlap rejection and movement-before-check order. Qualification-package
native launch/receipt checks pass; this is not hardware verification or general
public export discovery.
