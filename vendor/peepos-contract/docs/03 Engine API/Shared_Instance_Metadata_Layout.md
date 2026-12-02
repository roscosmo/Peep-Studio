# Shared instance metadata layout — private ISM1

## Interaction no-target transport (API148)

ISM1 revision 7 retains revision 6's 68-byte header and all other table layouts.
Each query row grows from 76 to 84 bytes: offsets 76 and 80 are the enclosing
Scene machine and named event for the empty-selection fallback. Both UINT32_MAX
means no-op; mixed sentinel pairs or out-of-range references are rejected.
Only packages with a fallback emit revision 7. Revisions 1–6 keep their original
layouts and empty-selection behavior.

After a successful interaction query with no eligible target, the installed
Runtime appends the fallback to the same bounded mixed FIFO. It is not invoked
inline. A selected target suppresses fallback; an invalid query rejects the
transaction rather than taking fallback. Parameterized receiver inputs cannot
be called by this payload-free fallback. Named endpoint and typed-signature
checks run during routing admission and dispatch.

Whole-chain admission includes the maximum of every eligible target's descendants
and the fallback's descendants, plus query delivery. Cycles, unresolved endpoints
and understated work/queue claims refuse admission. Any later failure discards
staged State, world, instance, presentation and queued-event work through the
existing transaction rollback. No second executor or event queue is introduced.

Query controls borrow the immutable endpoint pair from retained metadata. Scene
planning charges the larger query controls and wire prefix; receipt compatibility
12 forces older native budgets to be recomputed. No heap allocation, peripheral
ownership or Platform sleep-policy change is involved. Hardware qualification of
this increment remains pending.

## Instance presentation transport (API143)

ISM1 revision 6 extends the revision-5 header from 64 to 68 bytes. The uint32 at
64 is the presentation binding count. After the outgoing endpoint table, each
12-byte row contains instance index, local effect index and enclosing Scene effect
index. Rows are complete, ordered by instance then local effect, with no duplicates
or gaps. Revision-6 cells retain revision-5's 32-byte interaction policy layout.
Older revisions still reject behaviour effect catalogs. Local and enclosing effect
counts retain the existing bounded SMG1 limits; materialization checks actual
catalog membership and writer ownership before exposing receivers.

Receivers borrow binding rows from immutable retained metadata. Local evaluation
collects effects in the bounded instance workspace, then stages the mapped Scene
presentation requests in the private whole-chain transaction. Receipt compatibility
10 invalidates older native budgets. No heap, extra event forwarding or peripheral
ownership changes. See [the public contract](Reusable_Behavior_Presentation.md).

## Content-sized native definition storage (2026-11-03)

ISM1 source/wire revisions are unchanged. Native layout changes are covered by
launch receipt compatibility 8. Inspection and Runtime use the same planner;
previous native byte budgets must be revalidated and cannot be reused directly.

The Scene-owned DEFINITIONS region contains a contiguous descriptor array,
aligned to `PS_SceneMachines_DefinitionAlignment`, followed by each behavior's
count-sized decoded tables. On ARM the descriptor is 84 bytes. Entry States,
State owners, event recipients, effect owners, variables, timers, random-delay
bounds and route offsets are allocated from authored counts, once per behavior.
The region ends at OPERAND_STORAGE; the planner structure does not grow. Routing
and flow bytes remain borrowed from the immutable retained package prefix.

`PlanDefinition` validates envelopes/counts only. `DecodeStorage` performs the
same graph validation as ordinary decoding, and materialization retains the
existing instance, ownership, mixed-event bound and terrain validation. Exact
capacity, typed alignment, disjoint inputs/outputs and overflow checks precede
writes. Failed materialization leaves the private suffix unusable and does not
publish it or modify the retained prefix. No heap or global decoding scratch is
introduced. Ordinary Scene controls explicitly own fixed backing; their decoder
requires that backing. A copied definition borrows tables; it is not a deep copy.

Scene and Display budgets are independent profile fields: resident_prefix_bytes
and display_workspace_bytes. Both remain 65,536 in HW6 development profile 5.
Changing either needs full target RAM admission. See the current
[measured breakdown](../11%20Development%20Tools/Dungeon_Memory_Breakdown.md).

## Approach-restricted interaction transport (2026-11-02)

Private terrain ISM1 revision 5 retains revision 4's 64-byte header, outgoing
endpoint count and table ordering. Query cell records widen from 16 to 32 bytes:
the existing X/Y world bindings, instance and behavior are followed by four
little-endian uint32 values: receiving input event, permitted-direction mask,
eligibility Boolean binding (or `UINT32_MAX`), and expected Boolean value.
Bits 1/2/4/8 mean the interacting actor faces Left/Right/Up/Down. Thus a chest
approached from below uses Up (4); these are wire bits, not author-facing integers.
Absent eligibility requires expected=0; present eligibility requires 0 or 1 and
an admitted Boolean property belonging to the target entity.

Layout validation checks the receiving input against that target's behavior.
Routing admission budgets the per-target input, not a synthetic shared event.
Materialization retains policy records in the immutable Scene metadata prefix;
native query controls borrow them for exactly the same Scene lifetime. Selection
reads staged facing/position/eligibility, returns one eligible instance and its
input, and enqueues that delivery through the existing mixed-receiver FIFO.
An empty selection is a no-op; invalid data or ambiguous matches reject the
transaction. Legacy revisions retain their original bridge-input behavior.

Companion private TMB1 revision 3 uses 84-byte records: the existing 56-byte
terrain record followed by mode (0=no component, 1=Manual, 2=Follow), target
entity, signed X/Y offsets, clamp Boolean, map pixel width and height. The header
stride is 84. No-component extensions are all zero. Manual uses target
`UINT32_MAX` and zero offsets. Follow targets an admitted actor. Map extents must
match the loaded map. Borrowed camera records remain in the retained binding
table; world/pending identity includes that record pointer. Two additional world
journal slots reserve derived camera writes. Follow resolves before Attach and
commits atomically with movement; initial projection uses the resolved spawn.

Both formats are connected only to explicit qualification export. The current
dungeon exceeds the 64 KiB target Scene arena by 384 bytes; source/transport and
software preparation evidence do not grant hardware or public export support.

Status (2026-10-20): private compiler, firmware layout planning and unpublished
table materialization with graph/map checks and mixed-event budget verification,
not an admitted package chunk. No public export, chunk-role allocation, installed
instance-aware reader lifecycle, final executable admission, RAM reservation or hardware capability
is added by this checkpoint.

This carries the already-agreed shared-behavior model from source compilation
into immutable bytes. Existing SMW1 graph and WOP1 operand encodings are reused;
there is no second instruction set and no full Scene-machine bank per instance.
The governing rules remain [[Authority_and_Invariants]],
[[Asset_Pipeline_and_Package_Tooling_Contract]] and
[[Tiled_Map_Property_First_Slice_Design]].

## Contents and layout

All integers are little-endian. Offsets address this block, not package addresses
or pointers. Counts/offsets are uint32. No implicit host-structure padding exists.
Tables immediately follow the 60-byte header in the order below.

The header is magic `ISM1` followed by fourteen uint32 values:

1. Version (`1`).
2. Exact total byte length.
3. Shared behavior count.
4. Instance count.
5. Bridge count.
6. Query count.
7. Local-to-world slot count.
8. Eligible-cell record count.
9. Conservative maximum single-root event work.
10. Admitted initial-root capacity.
11. Required append-only mixed queue entries (9 × 10).
12. Enclosing world binding count.
13. Enclosing Scene machine count.
14. Enclosing Scene event count.

| Table | Record |
| --- | --- |
| Behavior, 16 bytes | graph offset/length, local operands offset/length |
| Instance, 20 bytes | behavior index, entity-X world binding, writer role, first slot, slot count |
| Bridge, 20 bytes | Scene machine/event, static instance or NONE, local target event, query index or NONE |
| Query, 76 bytes | actor X/Y/Facing bindings, grid width/height, first cell/count; four signed triples (Facing value, dx, dy) |
| Slots, 4 bytes | enclosing world binding index, in local property declaration order |
| Cells, 16 bytes | target X/Y bindings, instance index, behavior index |

`NONE` is `0xffffffff`. A bridge selects exactly one static instance or one query.
Queries are assigned in bridge order. Each query's cells are consecutive; each
instance's local slots are consecutive. No unused records, shared/aliased ranges,
duplicate endpoints or trailing bytes are allowed. Empty query eligibility is
valid and its unused target-event field is zero.

After the tables, each behavior contributes its SMW1 graph followed by its WOP1
operands, in behavior order. Each payload begins on a four-byte boundary; all
intervening padding must be zero. Offsets and lengths must match that exact
canonical order. Each definition is stored once regardless of instance count.
Different authored definitions are not silently merged even if bytes match.

### Explicit terrain revision 2 (2026-10-23)

ISM1 revision 2 keeps the same header and table layout. Every behavior embeds
WOP1 revision 2, including behaviors with zero collision queries. The header's
existing query count still counts interaction-selection queries, not collision
predicates; collision descriptors/counts belong to each behavior's operands.
Local slots remain canonical numeric operands. Besides same-entity properties,
revision 2 permits that instance's own integer X/Y bindings. Foreign coordinates,
type mismatches, conflicting writers and enclosing-Scene writes remain refused.

The explicit `OpenTerrain`, `PlanTerrain`, `MaterializeTerrain` and terrain
Scene planner admit this revision. Ordinary metadata paths remain revision-1
only. `encode_terrain_metadata` serializes numeric records; the private MGW1
compiler accepts them only when both terrain identity and actor bytes are supplied.
It does not provide public Studio source lowering or installed admission.

The Scene suffix retains descriptors once per behavior, plus one pointer/count
row per instance. Decoded graphs receive their exact query counts before graph
validation. Each instance uses its own local-to-world mapping, State and journal;
there is no duplicated behavior graph or new heap. Plans include all arrays and
the existing complete preparation scratch peak, with no overlapping ownership.

Terrain Scene preparation checks every instance descriptor against the derived
actor set before marking the Scene ready. Session initialization automatically
attaches those retained tables. Executable access still waits for the existing
prepared terrain turn; absent data never becomes a clear-cell answer.

Native tests cover shared query transport, same-entity remapping, malformed and
truncated metadata, ordinary-path refusal, real Scene preparation, mismatched
actor spacing rejection and automatic session attachment. These are host tests,
not installed collision gameplay or hardware qualification. Existing installed
map and pet formats remain unchanged.

The Debug stack regression now explicitly counts revision wrappers and their
implementation helpers, including the earlier WOP planner/shape split. Reviewed
named-path baselines are 3688 bytes for sizing and 4048 for metadata revalidation;
the latter reaches 4372 with the existing nested-input/library/context allowance,
leaving 1772 of the unchanged 6144-byte Runtime stack. The materializer wrapper
plus body uses 680 bytes. These are bounded named-path checks, not proof of every
possible call chain. The terrain preparation/session local-frame check remains
256 bytes. All 21 selected metadata/operand/Scene/stack tests pass. The firmware
build uses RAM 748216 B, ROM 967432 B and SRAM4 15480 B; no stack/pool, clock,
power or peripheral settings were changed.

Behavior entry State and State/event counts come from the existing graph
envelope. Per-instance mutable State and generation are initialized later from
that entry State, with generation 1 for a fresh bank. They are not package data.
Properties/defaults remain in the enclosing map; the block only stores bindings.
It includes no map cells, tile pixels, property-name strings, preview players,
journals, receiver scratch or C pointers.

The encoder accepts an explicit output byte budget and checks the complete
planned size before allocating the encoded block. This is not a new fixed map,
instance-count or 64 KiB limit. Existing event-chain constraints still apply.

## Selected-Scene association: private MGW1 revision 2

ISM1 is carried inside the existing selected Scene graph chunk, not a new
container role, separate map asset or independently leased allocation.
`world_scene_wire.compile_graph(..., instance_metadata=...)` emits private MGW1
revision 2. Omitting the argument (or passing None) emits the unchanged revision 1.
An explicitly supplied empty or malformed instance block is rejected.

Revision 2 retains the first 40 bytes of the MGW1 header layout, with version
2 and header length 44. The additional uint32 at offset 40 is the ISM1 byte
length. Payload order is package string IDs, SMW1 logic, MPR1 presentation, WOP1
operands, world-position records, then exactly that many ISM1 bytes. There is
no implicit padding or trailing data. The complete length includes ISM1.
Instance offsets remain relative to the ISM1 block, not the graph or egg.
The block can be unaligned; existing byte readers support this.

The host checks the ISM1 layout and enclosing machine/event/world-binding
counts. These are consistency checks, not proof of semantic ownership.
`PS_MachineScene_SplitInstanceMapGraph` checks this envelope, exact expected
map ID and package string IDs, then returns borrowed spans. It does not admit
the ISM1 payload, acquire a lease or publish runtime state.

The existing verified selected-image reader can retain the entire graph span
under the existing Scene workspace lifetime; the catalog association chooses
the Scene and its TMB1 binding supplies the expected map identity. Future
integration must use those verified associations, never a caller-selected
arbitrary matching map ID. All derived instance pointers must retire before
that graph image/Scene loan can be returned.

The ordinary `SplitMapGraph` and existing playback path continue to reject
revision 2. Do not relax that refusal until candidate workspace sizing,
materialization/routing admission and borrower cleanup are connected.
No public export or install capability is enabled at this checkpoint.

## Instance-aware Scene workspace sizing

`PS_InstanceSceneMemory_Plan` composes the existing complete authored-map
resource plan with the ISM1 native table plan. The resident prefix already
contains the entire graph/ISM1 block and all other wire metadata; there is no
second encoded copy. Existing map/world/text/graphics regions keep their own
offsets and explicit graphics budget.

The appended retained region includes shared definitions/evaluator scratch,
per-instance State and access records, bridges/queries/FIFO, one journal write
slot per instance, and the instance bank/journal/receiver coordinator controls.
That journal is sparse during execution but can cover every instance without a
new authoring count ceiling. Definitions and evaluator scratch are not duplicated
per object. This is deterministic sizing, not reservation or initialization.

The result separates `bytes` (retained end) from `peak_bytes` (including temporary
routing-validation scratch at `routing_offset`). Preparation must fit the peak,
even if retained bytes alone fit. Routing scratch is deliberately disjoint from
the map cache, text, graphics and all persistent tables. Future owner code must
prove validation has finished before reusing/releasing it. Source Scene storage
must remain accounted for while a destination is being prepared.

All offsets are relative to a base satisfying the returned alignment. Arithmetic
uses checked wide intermediates; insufficient capacity leaves the output plan
unchanged. The input views must belong to the same verified Scene/map; consistency
of counts is checked but is not authentication. Existing external Scene/runtime/
dispatch/loader records and nested thread-stack costs remain additional budgets.
There is still no installed caller, source-loan return, allocation or mode change.

## Trust and integration boundary

`instance_metadata.compile_metadata` takes authored source and performs existing
combined source admission before encoding. It does not accept arbitrary caller-
substituted compiled behavior records.

`inspect_metadata` is a host layout inspector. It checks canonical spans, lengths,
padding, index ranges, local operand envelopes, cardinal mappings and table
relationships before returning immutable records. It does **not** establish:

- complete SMW1 instruction/route validity or the claimed event-work bound;
- equality to the enclosing Scene graph, world operands and map;
- same-entity property ownership, target coordinate types or grid overlap;
- package integrity, source identity, reader lease or metadata lifetime;
- device RAM capacity or execution/output admission.

These are mandatory future firmware-admission checks, not optional trust in the
compiler. They must complete before publishing any receiver or mutable bank.
The final enclosing package must bind the metadata to its exact selected Scene
and verified source. ISM1 alone is not an installable artifact.

Firmware `PS_InstanceMetadata_Open` now checks the same layout and local operand
records without allocating or writing into the metadata. It accepts unaligned
input through byte reads and preserves its output descriptor on refusal.
Its view is **not executable admission**: the trust checks listed above still
apply, especially actual graph validation, map ownership and work bounds.
Duplicate checks use bounded pairwise scans of the declared tables; this is
startup validation, not an input-loop operation or measured loading-time guarantee.

`PS_InstanceMetadata_PlanStorage` rechecks the bytes and appends aligned native
arrays after a caller-supplied prefix. The plan uses the actual compilation ABI's
`sizeof` and alignment, not desktop pointer sizes as a device estimate. It covers:

- one decoded graph descriptor, operand storage/plan and schema per behavior;
- per-instance descriptor, State, access context and receiver;
- bridge records/query indices, query records, facings, cells and property remaps;
- the required mixed FIFO, explicit sparse State-write capacity and one shared
  evaluator scratch;
- each behavior's decoded WOP bindings/schema/guards/actions.

Packed graphs remain borrowed from the retained immutable block. The prefix can
already contain that block; the planner does not add a second copy. The result
does not include the enclosing Scene/world bank, presentation storage, loader
controls, instance bank/journal controls or receiver coordinator. It is therefore
an exact component plan, not total Scene RAM admission or an actual allocation.
Failure, including arithmetic overflow or insufficient capacity, leaves the plan
untouched. No new object-count cap or heap is introduced.

`PS_InstanceMetadata_Materialize` now constructs those arrays in a fresh,
unpublished caller region. It rechecks the exact plan, uses the existing WOP and
SMW decoders and instance graph validator, and checks enclosing binding types,
entity/property membership, exclusive property writers and stationary,
grid-aligned, non-overlapping interaction targets. Shared graph pointers remain
borrowed from ISM1. Each instance starts at its behavior entry with generation 1.
Access callbacks and transaction contexts remain inactive; this does not create
or publish a live bank.

Refusal preserves the output descriptor, input bytes and retained prefix. The
candidate suffix may have been modified and is invalid after refusal. Never
invoke materialization over active tables or as a shell Resume operation.
Output controls must be disjoint from inputs. Metadata may be in the retained
prefix but must not overlap the written suffix.

`PS_InstanceMetadata_VerifyRouting` now checks a successful, unchanged
materialization result against its enclosing Scene. It refuses bridge/Scene
handler conflicts and recomputes the mixed event-work bound. Static bridges
replace the endpoint; queries charge selection plus the most expensive eligible
behavior, not the sum of all eligible instances. Repeated SENDs/CALLs keep their
multiplicity; mutually exclusive route/flow alternatives use their maximum.
Guards and States never reduce the conservative bound. Scene-level timer roots
are included. Unresolved dependencies, excess receiver SEND batches and inaccurate
serialized root/queue claims are refused.

The analysis reuses the native graph reader through
`PS_SceneMachines_EventCost`; it does not execute actions. Forward flow edges use
reverse dynamic programming and event dependencies use bounded resolving passes,
without recursion or heap allocation. Counts saturate above the existing chain
limit. Temporary caller scratch is a 768-byte cost-analysis workspace plus one
byte per Scene machine/event pair and one byte per shared behavior event,
obtained through RoutingScratchBytes. Scene peak sizing includes all of it.
The workspace uses byte-aligned offsets/costs/batches and can start at any byte
address; it is reused sequentially, never shared by live analyses.
It is not retained per instance and is not included in the persistent table plan.
Scratch must be disjoint from immutable inputs and output. Failure preserves the
admission result but may change scratch.

Remaining executable admission includes enclosing-source identity,
output/lifecycle checks and total Scene RAM/stack admission, then
verified-parent/Scene workspace reader integration. Event counts are not elapsed
time or the separate flow instruction-work budget; this check makes no 250 ms
timing claim and does not enable installed instances.
Keep shared bytes stationary through all borrowers. Close/cancel must
retire pending reads and derived consumers before returning their workspace.
Do not copy the whole egg or add FAT access.

## Evidence

Host tests cover deterministic bytes, shared payloads, exact caller capacity,
multiple definitions/bridges, empty/static queries, all truncation lengths,
malformed counts/spans/references, embedded headers and padding.

The generated native mixed-dispatch fixture now obtains behavior bytes,
descriptors, initial States, property remaps, writers, bridges and queries by
serializing and inspecting ISM1 first. Existing C graph decoders and dispatcher
then replay both targets, empty selection, cancellation, stale journal, exact
queue refusal and static delivery.

That replay uses host-inspected metadata feeding native execution; it is not
installed-reader evidence. Separately, `test_firmware_instance_metadata` compares
the real C layout reader with the host inspector over 923 records (123 layout-
accepted), including every truncation, bytewise corruption and multiple/static/
empty-query fixtures. Accepted means structurally inspected, not safe to execute.
Exact-capacity, overflow, sparse-journal sizing and unchanged-output checks pass.
Cortex-M33 compilation reports 256 bytes static stack for Open and 400 for Plan
(individual function frames, not the total call-chain peak). FW0 Debug builds.
The native host's 4528-byte sample plan is not a Cortex-M33 RAM measurement.

`test_firmware_instance_materialize` checks shared definitions, independent
initial States, inactive callbacks, exact capacity, wrong-owner properties,
layout-valid graph corruption, movable/overlapping targets, unchanged inputs and
failure outputs, retained-prefix reuse and suffix-alias refusal. Cortex-M33
compilation reports a 472-byte individual materializer stack frame; this is not
a complete call-chain or Runtime stack budget. There is still no installed caller
or target playback evidence for these tables.

`test_firmware_instance_routing` compares eight host-generated cases with native
admission: facing/static/empty delivery, multiple definitions, duplicate SENDs,
flow alternatives and repeated CALLs. It also checks altered budgets, exact
scratch capacity, bridge shadowing, unresolved lookup output preservation and
saturation. Historical Cortex-M33 individual stack reports: VerifyRouting 104 bytes,
Solve 88, EventCost 128, FlowCost 856. These frames nest; they are not total
Runtime stack evidence or permission to connect the loader without budgeting.

2026-10-22 correction: the historical FlowCost arrays exceeded the core's
256-byte optimized local-frame test. They now live in caller-owned routing
scratch, not on the thread stack. The existing test limit is unchanged.
Tests also cover null workspace, odd-address exact-capacity scratch with boundary
canaries, and one-byte-short refusal before any scratch write. Event-cost
saturation, guards, SEND dependencies, bridges and gameplay dispatch are unchanged.
The persistent Scene table size is unchanged; temporary peak increases by 768
bytes. This does not prove whole-thread stack safety or hardware timing.

`test_instance_graph_envelope` checks deterministic revision 2 output, exact
enclosing count agreement, unchanged revision 1 encoding, native borrowed spans,
all truncations, corrupt header lengths/counts, wrong map/string identities and
cross-revision refusal. The existing selected-image decode test also passes.
This is association/parser evidence, not installed instance playback or completed
asynchronous-reader/borrower retirement testing by that parser test alone.

`test_firmware_machine_image_load` additionally transports a real revision 2
graph/ISM1 through the existing verified package reader and selected-image loader.
The private transport fixture deliberately does not provide an executable matched
presentation/map Scene. It checks byte-exact selected metadata reads, capacity
refusal, IO failure, cancellation, deadline expiry and external parent close.
Cancellation/deadline/parent-close cases also run while a read into the ISM1 tail
is outstanding: the destination remains owned until completion is consumed.
The READY graph can be inspected after retaining the image/source pin and
erasing both loader controls. Failed guard drop leaves the original owner
responsible; failed source release retains the image and pin for cleanup.
The test retires its inspection views before release. The ordinary playback
decoder still refuses the extended graph.

This proves reuse of the existing metadata transport/lifetime mechanism, not an
automatic borrower tracker. Retain/Release cannot discover arbitrary derived
pointers. The future executable Scene owner must retire instance banks, journals,
receiver callbacks and dependent output consumers before releasing metadata or
returning the encompassing Scene loan.

The private map Scene now has an optional instance-control owner. Its retirement
helper runs at the host's existing decoded-borrower cleanup boundary, after
output/read consumers drain and before metadata Return/Close. It refuses busy
dispatch, world reservations, stale activation, instance reservations or busy
evaluation scratch. It never forcibly releases an attached transaction:
evaluation journals Abort, attached journals Resolve first. Successful cleanup
clears instance access/receiver callbacks, query transaction references, scratch
and owner controls before clearing the map Scene's decoded references.

`PS_InstanceScene_Bind` binds freshly materialized, routing-admitted tables to
stationary controls in the planned Scene region; it does not redo semantic/source
admission. Per-transaction world access and selection still require explicit
configuration. No installed loader calls Bind yet, so existing maps retain a null
instance owner. This is not installed instance execution or full Runtime stack
admission. Bind/retire are never Resume or STOP-return operations.

`PS_MachineMapScene_PrepareInstances` now joins the private revision-2 decoder,
existing world/presentation decoder, complete memory planner, ISM1 materializer,
mixed-routing verifier and stationary controls. All immutable image/map prefixes
must be in the retained Scene region. It initializes unpublished Scene/world/
instance state and, when no activation action is pending, the initial schedule.
It executes no entry actions, output preparation, publication or instance event.
The ordinary revision-1 path still refuses revision 2. No installed caller is
connected; passing this private preparation is not permission to dispatch through
the ordinary receiver path.

The aggregate instance plan is caller-owned stationary scratch outside the loan.
Capacity includes temporary routing scratch. Refusal clears private outputs and
the plan, preserving immutable prefixes; the suffix is disposable. Busy/loaded
destinations are refused before changing their controls. Full source verification,
all-Scene compatibility, output admission and caller stack remain obligations.

`test_instance_scene_memory` exercises the real map and instance planners with
facing/static routing and multiple shared definitions. Exact peak capacity passes;
one byte less, retained-only capacity, overflow, mismatched Scene counts and map
identity refuse without changing the output. Materialization and routing run in
the planned tail and agree on scratch size without touching the preceding map
resources or reserved instance controls. Increasing graphics by 8192 bytes shifts
the tail by exactly 8192. Host fixture sizes are not device memory measurements.
Cortex-M33 reports 392 bytes for the planner's individual stack frame; child
planner frames also contribute and must be included before Runtime integration.
The same native test binds the real materialized tables, rejects double bind and
wrong activation, exercises evaluation-owned and dispatcher-attached journals,
rejects cleanup until matching cancellation Resolve, and checks busy scratch/
world/dispatch refusal. Successful cleanup removes access/callback references
without changing instance State values. Consumed FIFO counters and historical
aborted-journal pointers do not count as active loans. These are native lifecycle
tests, not proof that peripheral consumers have physically stopped.
Cortex-M33 individual frames are 48 bytes for Bind and 24 for Retire; these do
not establish the complete future preparation/dispatch call-chain stack budget.

The native fixture also prepares a complete private image using real compiled
presentation/object/string/animation sections and map metadata. It covers three
routing/behavior variants, exact peak capacity, peak-minus-one, an image outside
the retained prefix, corrupt ISM1, an inaccurate routing claim, loaded-destination
refusal, cleanup and fresh re-preparation. No device/pixel-transfer claim follows.

With GCC Cortex-M33 `-Os`, PrepareInstances has a 416-byte individual frame.
Compiler call edges and stack reports identify a 2216-byte nested path:
PrepareInstances 416 -> InstanceSceneMemory_Plan 392 -> PlanAuthoredMap 128 ->
PlanViewportMetadata 104 -> PlanMapMetadata 112 -> SceneMemory_Plan 160 ->
MachinePresentation_PlanText 56 -> TextBindings 848.
This is a known-path lower bound, not a complete bound against Runtime's 4096-byte
stack: the eventual Runtime caller, remaining callees/library helpers and exception
margin still need accounting. Do not enable installation based only on 416 or
2216 bytes. No stack allocation or clock policy has been increased.

### Private event dispatch after preparation

`PS_InstanceScene_Dispatch` binds the prepared per-instance operand contexts and
facing queries to a caller-begun world chain. It consumes the existing Scene root
through the mixed FIFO; it does not introduce a separate input queue. Instance
State writes and world-property writes attach to the same pending transaction.
`PS_MachineDispatch_StageReceivers` defers scheduling so that
`PS_WorldPosition_DispatchReceivers` projects prospective world coordinates before
the single final schedule build. No temporary unprojected schedule is admitted.
The original non-instance dispatch and eager receiver entry points remain intact.

The caller retains controls, world-chain scratch and Scene memory through output
retirement and matching `Resolve`. A successful staging result is not a commit.
Projection failure resolves rejection; normal output cancellation also discards
both journals. Busy pre-existing dispatch/instance ownership refuses untouched;
the caller still owns its previously begun world chain in that case.

The native prepared-image fixture covers facing selection, static selection and
multiple shared definitions. It verifies exactly the selected instance's State
and property remain uncommitted until acceptance, an unrelated instance remains
unchanged, projection failure and cancellation release both reservations, and a
wrong token cannot resolve the transaction. These are RAM transaction tests:
installed playback, instance-specific output lifetime integration and complete
dispatch stack admission remain pending.
No new public capability, package admission or hardware-readiness claim follows.

### Map-job routing and unpublished entry

The existing map-job configuration now accepts an optional stationary instance
owner. A null owner preserves ordinary map routing. A non-null owner must match
the configured world's activation and have no outstanding journal or evaluator
borrow. Event staging uses `PS_InstanceScene_Dispatch`; unpublished entry uses
`PS_InstanceScene_Activate` to post the existing activation root exactly once.
Both attach to the job's existing pending transaction and world journal. No entry
actions means IGNORED and the existing initial-projection path, not a committed
display. Cancellation does not re-arm activation; a failed destination is discarded.

The job refuses overlapping staging before taking another world reservation.
Close also refuses an active world chain, instance journal/reservation or busy
instance evaluator. It does not retire the instance owner itself: the enclosing
Scene retains responsibility after job/output retirement.

The prepared-image native fixture now configures the real map job and invokes
its actual event callback and StageEntry. It checks activation mismatch, no-entry
projection handoff, cancelled activation with no replay, event commit, failed
projection, pending retirement/reentry refusal and final Close across all three
metadata variants. The test substitutes only the background-binding boundary and
does not begin output or storage IO. The viewport/coordinator cases described
below add asynchronous output and instance-bearing BeginEntry/StepEntry coverage.
No hardware test is claimed.

### Asynchronous output transaction coverage

The existing native viewport/coordinator fixture now runs its twelve map-output
cases with an attached instance journal as well as the ordinary path. It stages
a transition for one of two instances and a boolean world-property write alongside
the camera update. A thirteenth case changes the instance revision before Resolve.
This deliberately starts from an already-staged transaction; the prepared-image
tests above separately exercise materialization, mixed routing and entry staging.

The real read broker, map/tile loaders, viewport preparation, coordinator and
Resolve/retire code execute. The downstream output borrower is a controllable
test double, with delayed completion and retirement. Covered outcomes include
success, output failure, cancellation during a pending read or output, preparation
and output timeout, stale world/viewport/instance identity, unsupported text or
transient output, missing world attachment and insufficient tile storage.

Before Resolve, instance State/generation and the property remain unchanged.
Success commits them with gameplay/camera/viewport; rejection preserves them and
the previous viewport. The other instance remains unchanged throughout. Close
refuses pending work and output retirement; the test retires instance controls
only after job Close. During delayed output retirement, runnable remains false
until the child borrower releases it. This is not proof of optical completion,
hardware timing or power behaviour.

### Initial-entry output driver coverage

Four additional native cases run `BeginEntry` and `StepEntry` with a configured
instance receiver: success, downstream output failure, map-read failure and
cancellation. A small native behavior receives the destination's named activation
root and stages the existing camera/entity/property actions plus its own State
transition. It uses the real mixed dispatcher, map loaders, viewport preparation,
projection and entry driver. No manual instance attachment or Resolve substitutes
for the entry driver. The output borrower is still a test double.

The cases delay completion and retirement. Before resolution, instance State and
world values remain unchanged and no destination viewport is published. Success
commits them together; failures retain the original values. Destination Close is
blocked while output retirement is pending, even after resolution. Repeated Step
after completion cannot recommit, and a second BeginEntry cannot replay activation.
The destination uses a separate spare viewport rather than borrowing the source's
live slot; source pixels remain unchanged through destination Close.

These tests complete the native entry-driver lifecycle check, not installed
admission. They construct the behavior tables directly; compiled private-image
preparation and routing are covered separately. A single end-to-end installed
image path, its aggregate RAM/stack admission and target evidence are still
required before claiming installed shared-instance support.

### Installed budget integration groundwork

Checked Scene receipts now distinguish retained `bytes` from preparation
`peak_bytes`. Ordinary Scenes currently emit equal values. Installed map startup
reserves the peak, rejecting a peak below retained storage or above the existing
arena. Ordered-pair sizing also uses both peak reservations: the source loan is
not shrunk merely because routing scratch has finished. Reclaiming that tail
would require an explicit allocator/lifetime change, not an optimistic budget.
The receipt is internal native data, not a new egg field or public capability.

Native inspection tests cover unchanged ordinary budgets, synthetic extra
scratch, aligned pair placement, exact fit, one byte short, invalid peak and
overflow, preserving result outputs on refusal. These synthetic receipts do not
prove compiled-instance inspection. The FW0 build uses 743272 bytes of main RAM
and 15480 bytes of SRAM4 after this groundwork (64 more main-RAM bytes for the
two receipt arrays); this is static link usage, not a runtime stack measurement.

Remaining installed integration must be done together (private inspection support
is described below):

- Select private revision-2 preparation in inspection and startup, and compare
  the complete instance plan against its checked receipt.
- Use the separate final inspection plan when allocating startup storage.
  Ordinary graphics storage is trailing, but instances and their controls follow
  it in the combined plan; growing graphics must not move live decoded borrowers.
- Pass the prepared instance owner into the existing map-job configuration,
  retaining it through output retirement and Scene teardown.
- Establish the complete Runtime call-chain stack bound, including caller and
  exception margin. The previously measured 2216-byte nested preparation path
  is only a lower bound, not admission against the 4096-byte Runtime stack.

No installed instance path or authoring capability is enabled by the receipt
change. Existing map launch, output and sleep behaviour remain unchanged.

### Private instance-aware inspection

`PS_MapSceneCheck` can explicitly opt into revision-2 preparation using a
caller-owned stationary `instance_plan`. Installed callers leave this pointer
NULL. Ordinary inspection still rejects revision 2 without that opt-in.

The checker prepares and validates the private Scene using the existing combined
planner, materializer and routing admission. After graphics measurement it calls
`PS_MapSceneCheck_InstanceBudget` to calculate the final retained/peak layout in
external scratch. It does not update the live prepared layout or move any of its
instance tables, controls, world data or source bytes. The receipt describes a
future fresh destination allocation. If activation is pending, the existing
fallback graphics allowance remains explicitly unmeasured; no entry actions run
as part of inspection.

Retirement now uses the enclosing Scene's instance-aware retirement routine.
An active instance evaluator/journal must retire before the metadata loan is
returned. Temporary final-plan scratch is cleared only after successful Scene
retirement.

Native tests feed three compiled instance-image variants into the checker from
an explicitly seeded loaded-map-metadata boundary. They prove default refusal,
private opt-in preparation, retained/peak receipts and busy-safe retirement.
Separate final-sizing checks add 8192 graphics bytes and compare the entire live
arena before/after, including exact-fit and one-byte-short cases. These are not
full-container instance verification or target timing evidence. The existing
ordinary-container inspection suite remains required.

Installed startup selection, complete call-chain stack admission and hardware
validation remain outstanding; no public capability is added.

This checkpoint's FW0 link uses 743280 bytes of main RAM, 963160 bytes of ROM
and 15480 bytes of SRAM4. The private opt-in pointer adds 8 static RAM bytes
across existing controls; linking the instance preparation/routing path adds
22416 ROM bytes relative to the preceding budget-only build. ARM `-Os`
per-function reports show 424 bytes for checker Step and 136 bytes for final
instance sizing. These are individual frames, not the total Runtime stack.

### Debug-stack admission blocker (HEAD 6d0e06f)

The previous isolated `-Os` reports must not be used to admit the installed
Debug path. Its actual compile commands use `-O0`. Recompiling the relevant
translation units with those exact definitions/includes/ABI/optimization flags,
adding only `-fstack-usage -fcallgraph-info=su` and redirecting object output to a
temporary directory, gives this simultaneously nested path:

| Path segment | Frame bytes |
| --- | ---: |
| OwnerEntry / MachineService / MachineMediaService / MapLaunchStep | 368 + 96 + 304 + 32 = 800 |
| MapInspection_Step / MachineCandidateVerify_Step / MachinePackageVerify_Step / checker Step | 104 + 152 + 200 + 640 = 1096 |
| PrepareInstances / InstanceSceneMemory_Plan | 464 + 520 = 984 |
| PlanAuthoredMap / PlanViewportMetadata / PlanMapMetadata / SceneMemory_Plan | 208 + 256 + 240 + 248 = 952 |
| MachinePresentation_PlanText / TextBindings | 56 + 368 = 424 |
| **Subtotal even without a text record** | **4256** |
| PresentationTextDecode, when a text record is present | **+360 = 4616** |

Direct edges were checked in the compiler call graph and source; the indirect
package checker callback is the explicitly configured MapSceneCheck interface.
The Runtime stack knob is 4096 bytes. These totals already exceed it and exclude
additional callees and exception/context overhead. Compiler reports also mark
some Runtime functions `ignoring_inline_asm`, so this is not a complete maximum.
No target connection or firmware/build-option change was made for measurement.

This is a projected admission failure, not an observed device crash: installed
callers still leave the private instance-plan opt-in NULL. Keep that restriction.
Before wiring it up, reduce the nested automatic planning workspaces with
explicitly owned scratch, then repeat the exact-build call-chain audit and
account for context margin. Do not solve admission by banning text, silently
changing optimization, or relying on host tests or isolated function sizes.

### Planning phase separation

The first correction simplifies lifetimes rather than adding an arena or moving
every local into static scratch:

- Plain-Scene and ordinary-map receipt plans live in branch-specific helpers,
  not on the common inspector stack during instance preparation.
- Instance materialization/routing/binding runs in its own phase after sizing
  and unpublished world/initial-projection preparation. No entry action or
  external publication happens before routing succeeds. Failure still clears
  the private runtime, owner, plan and schedule and preserves the wire prefix.
- Authored-map planning derives viewport counts and map inputs sequentially,
  then calls final Scene planning directly. It no longer retains the viewport
  and metadata adapter stack frames through text sizing. Public planners still
  preserve outputs on failure; final writes occur only after the last fallible
  child succeeds.

With exact Debug flags, checker Step falls from 640 to 408 bytes and
PrepareInstances from 464 to 312. Authored-map planning uses 256 bytes instead of
208, but eliminates the nested 256-byte viewport and 240-byte metadata frames
on this path. The net reduction is 832 bytes: the preceding 4616-byte subtotal
becomes 3784. Following text decoding through Analyze / VariableWidth /
DecimalWidth / Magnitude adds 72 + 24 + 24 + 16, giving **3920 bytes**.

The exact-Debug regression test recompiles the selected units using the current
compile database, redirects only object outputs, and sums this named path.
Its 3920-byte ceiling is a regression check, not complete thread admission.
Library calls, context/exception overhead and alternative preparation/routing
paths still need accounting; 176 bytes of nominal remaining stack is not a
justification to enable installed instances.

The native instance, map inspection and viewport suites pass after this change.
FW0 links at 743280 main-RAM bytes, 961928 ROM bytes and 15480 SRAM4 bytes:
no additional static RAM, heap, stack allocation knob or optimization change.

### Materialization scratch ownership

Behavior operand plans, storage descriptors and schemas are now decoded directly
into their already-reserved unpublished Scene suffix. They are not copied through
three automatic temporary objects. The checked layout places these descriptors
before the operand payload; decoding cannot overwrite its own plan. A failure
can populate private suffix scratch, as before, but does not publish `out` or
modify the retained wire prefix.

Interaction-query validation is a separate phase, in the same validation order.
Its coordinate temporaries therefore no longer remain live through the nested
storage planning and behavior decoding calls. Exact Debug measurements change
Materialize from 968 to 712 bytes. The query helper adds 264 bytes while called:
that branch's parent/helper subtotal is **976**, not 712. This is phase
separation, not a claim that every branch becomes smaller.

The exact-Debug regression checks both the parent and that nested subtotal.
The earlier text-planning path remains 3920 bytes. Routing also requires further
whole-path accounting: its EventCost and FlowCost frames measure 128 and 880
bytes respectively with the actual Debug flags. Neither individual frame sizes
nor the reduced materialization frame constitute Runtime stack admission.
Installed instance preparation remains disabled; no stack knob, optimization,
heap or additional static scratch allocation is introduced.

Validation: 33 tests pass across instance Scene memory, metadata,
materialization, routing, map inspection and viewport suites. The Debug build
links at 743280 main-RAM bytes, 961624 ROM bytes and 15480 SRAM4 bytes.

### Text decoding with caller-owned scratch

The synchronous text-binding walker already owns one stationary decoded-record
workspace, reused between objects. It now uses `PS_PresentationTextDecodeScratch`
to decode into that workspace directly, instead of retaining a second token
array in the decoder. Failed scratch contents must not be consumed. The walker
returns immediately on failure and never publishes that workspace.

The original `PS_PresentationTextDecode` remains a failure-preserving wrapper
for callers needing unchanged output. Both paths share all parsing and analysis
rules. Valid bindings point to their own token array and borrow the same immutable
record/variable declarations. No new format, text capability or persistent
allocation is introduced. Native parity tests exercise both paths on the same
valid and malformed records and resolve both successful bindings.

Exact Debug frames are 120 bytes for DecodeScratch and 368 for its TextBindings
caller. This replaces the prior 360-byte decoder on the installed planning path,
reducing that explicitly measured chain from **3920 to 3680 bytes**. The wrapper
uses 280 bytes plus the scratch decoder when called; its full path is not the
optimized path, and production TextBindings does not call it.

The regression also measures the separate routing chain through PrepareInstances,
BindInstances, VerifyRouting, Solve, EventCost, FlowCost, Action, S32 and U32.
That path measures **3552 bytes**. These are named source paths, not an exhaustive call-graph or interrupt-stack
proof. Installed instances remain disabled pending the remaining admission audit.

Validation: 58 of 59 tests pass across text-wire, text formatting, instance Scene
memory, routing, map inspection, candidate async, machine presentation and
machine Scene suites. `test_canonical_hunger_native_timer_classification` fails
at the Scene-load assertion (`native_machine_scene.c:178`), before its timer
sequence. Recompiling both changed production C files from committed HEAD
04f3abf into temporary objects reproduces the same failure; no checkout/index
change was made. This establishes a pre-existing failure relative to this
refactor, not its cause. Do not report the entire suite as passing.
FW0 Debug builds at 743280 main-RAM bytes, 961320 ROM bytes and 15480 SRAM4 bytes.

### Expanded preparation and context audit

The earlier named planning/routing checks did not cover metadata revalidation
inside Materialize. Exact Debug call-graph reports show this additional chain:
PrepareInstances -> BindInstances -> Materialize -> PlanStorage -> Open ->
Local -> WorldOperands_PlanStorage -> U32. With the enclosing installed
inspection callers it originally used **4672 bytes from OwnerEntry**, before
context overhead. This is another projected overflow, not a target crash:
installed instance opt-in remains disabled.

Instance and operand planners now calculate region sizes one at a time.
This removes automatic size arrays and repeated wide-expression temporaries,
without changing region ordering, alignment, retained size, overflow rejection
or failure-preserving outputs. The host metadata corpus checks every region
offset against the original independent size-vector formula. Exact Debug
PlanStorage frames fall from 752 to 368 (instance) and 384 to 312 (operands).
The revalidation path falls by 456 bytes to **4216 from OwnerEntry**, still too
large. The new RegionBytes helper is 56 bytes and is not nested with Open.

The audit also adds the actual ThreadX `_tx_thread_shell_entry` caller:
48 bytes (`static,ignoring_inline_asm`). It calls the configured entry function
and remains on its stack. Updated named regression totals including that shell:

| Path | C stack bytes, before exception/context allowance |
| --- | ---: |
| Text planning | 3728 |
| Routing through flow/action decoding | 3600 |
| Metadata revalidation | 4264 |

The selected Cortex-M33 GNU port runs single-mode non-secure and the build uses
the hard-float ABI. `tx_thread_schedule.S` saves r4-r11 and LR on PSP (36 bytes),
in addition to the hardware exception frame. Basic context therefore needs
68 bytes, or 72 with alignment padding. If an extended FP frame is active,
hardware adds 72 bytes and the port saves s16-s31 (64 bytes): conservatively
208 bytes including alignment. Do not assume integer-looking source proves FP
context inactive. Handler-local pushes use MSP, not the thread PSP; MSP safety
still requires its own analysis. No port code or stack configuration is changed.

These allowances are not an exhaustive proof: library callees, unresolved
indirect calls, feasible branch conditions and inline assembly still require
review. The revalidation path exceeds 4096 even without context, so no amount
of optimistic context accounting admits it. Keep the installed route disabled.

Validation: 33 targeted instance/metadata/materialization/routing/inspection/
viewport tests pass; the updated shell-inclusive exact-Debug regression also
passes. FW0 links at 743280 main-RAM bytes, 960128 ROM bytes and 15480 SRAM4 bytes.
The independent canonical-hunger baseline test failure recorded above remains
unresolved; these results do not supersede that limitation.

### Validator phase separation

Open now validates the table spans and embedded behaviors first, then calls a
separate References phase for instance assignments, query cells/directions and
bridge targets. References borrows the already checked view; it neither copies
nor publishes it. Open assigns its caller's output only after both phases pass.
Validation order and rejection rules are unchanged.

WireTable computes one span at a time with wide arithmetic, replacing the three
automatic count/width/offset arrays. Each computed offset is held in Open's
unpublished view. The range check precedes narrowing and any payload access.
No static scratch, allocator, changed wire layout or shared workspace is added.

Exact Debug Open falls from 496 to 176 bytes. References uses 224 bytes, and
WireTable 80; neither is nested with Local's operand planning. The measured
shell-inclusive revalidation path drops **4264 -> 3944 bytes**. Regression
checks also cover the alternative References -> S32 -> U32 branch (3768)
and WireTable branch (3584), rather than omitting the extracted helpers.

This is still not admission: 3944 + the conservative 208-byte FP context
allowance is 4152, above Runtime's 4096 bytes. Installed instances remain
disabled. The next work must reduce the remaining outer preparation /
materialization workspace and complete the other-call/library audit.

The native malformed-metadata corpus now runs under both host O0 and O2,
checking acceptance against the independent authoring inspector, exact region
offsets and unchanged outputs on refusal. Host optimization parity is a
functional check, not a substitute for the exact target Debug stack reports.

Validation: 25 targeted tests pass, including 923 metadata corpus records at
each host optimization level (123 accepted in each run), failure-preservation,
materialization, routing and inspection. FW0 Debug builds with unchanged RAM:
743280 main-RAM bytes, 958832 ROM bytes and 15480 SRAM4 bytes.

### Preparation and materialization phase separation

PrepareInstances now borrows its temporary world access context only inside
InitializeStates. That helper aborts the context on every result before
projection starts; the caller still clears unpublished outputs on failure.
Materialize moves slot copying and instance binding checks into Instances,
borrowing its unpublished tables. Validation order, ownership checks, wire
layout and final publication are unchanged. Neither helper adds static RAM.

Under the actual FW0 Debug flags, PrepareInstances falls from 312 to 224
bytes and Materialize from 712 to 592. InitializeStates uses 160 bytes;
Instances uses 152. These are phase separations, not claims that helper
frames are free: regression checks include the nested frames.

| Named path, including ThreadX entry wrapper | C stack bytes |
| --- | ---: |
| Text planning | 3640 |
| Routing | 3512 |
| Metadata revalidation | 3736 |
| Metadata reference checks | 3560 |
| Metadata table spans | 3376 |
| Instance graph loading / presentation validation | 3496 |
| World-backed initial-state validation | 3104 |
| Position projection / binding validation | 3008 |

The initialization path supplies world access and does not traverse the
non-world initialization wrappers. Presentation validation has no prior
presentation to resolve: the text-resolution branch is not part of these
validation paths. These are explicitly named-path regression checks, not an
exhaustive callgraph proof.

The largest listed path plus the conservative 208-byte context allowance
is **3944 bytes**, leaving only 152 of Runtime's 4096 bytes. Library callees,
indirect callbacks, other branches and inline assembly still need accounting.
Installed instances remain disabled; this checkpoint does not authorize a
hardware launch or increase any authoring limit.

Validation: 24 functional tests passed; after correcting the new stack test's
projection symbol name, the exact-Debug stack regression also passed. FW0
Debug builds at 743280 main-RAM bytes, 958688 ROM bytes and 15480 SRAM4 bytes.
The previously recorded independent canonical-hunger test failure remains
unresolved and was not part of this targeted run.

### Initial world-read callback and linked library audit

At baseline 92235f9, InitializeStates obtains world access through
PS_MachineWorldChain_Access. This installs AccessRead, not InstanceRead.
StartStatesFrom calls SelectWorld after unselected initialization; the
Selectors world-guard branch invokes that callback. The explicit path is:
InitializeStates -> StartStatesWorld -> StartStatesFrom -> SelectWorld ->
Selectors -> AccessRead -> MachineWorldChain_Read -> MachineWorld_Read ->
Read. Including the same outer launch/inspection callers and ThreadX wrapper,
the actual Debug frames total **2552 bytes**. The stack regression now measures
this indirect edge explicitly. It is a read of retained world data, not
behavior dispatch, peripheral access or a package read. Write callbacks and
instance dispatch are not covered by this initialization-path result.

Manual inspection of the current linked ELF, using the configured toolchain's
objdump, establishes these implementation-specific stack costs:

| Linked library path | Stack bytes | Evidence |
| --- | ---: | --- |
| memcpy | 8 | Push/pop r4 and LR; no nested calls |
| memcmp | 8 | Push/pop r4 and LR; no nested calls |
| memset | 0 | Register-only leaf |
| __aeabi_uldivmod -> __udivmoddi4, nonzero divisor | 52 | Wrapper reserves 16; callee saves nine registers (36), no nested calls |

The operand planner's actual object relocation confirms a call to
__aeabi_uldivmod for its wide alignment arithmetic. On this branch the final
U32 leaf (16 bytes) in the earlier revalidation sum is replaced by the 52-byte
division path. The corrected measured branch is therefore **3772 bytes**,
or **3980 with the conservative 208-byte context allowance**, leaving 116
bytes of the 4096-byte Runtime stack. The alignment divisor is the nonzero
storage alignment, so the divide-by-zero handler is not this branch.

These library figures are a manual audit of this linked implementation, not
automatically enforced library bounds in the C-frame regression. Recheck them
if toolchain/link selection changes. They do not cover all compiler helpers,
all library call sites, instance dispatch/activation, or MSP safety. Installed
instances remain disabled. No firmware, ABI, stack size or behavior changed.
The expanded exact-Debug named-path regression passes.

### Activation and receiver callback subtrees

The exact-Debug regression now separately measures four local paths beginning
at PS_InstanceScene_Activate. These are **not full Runtime stack totals**:
installed callers, ThreadX entry, library callees and exception context are
excluded. Ordinary dispatch enters PS_InstanceScene_Dispatch directly and
does not retain Activate's additional 72-byte frame.

| Local activation branch | C stack bytes |
| --- | ---: |
| Receiver selection through facing-aware cell lookup and world read | 1112 |
| Instance guard through InstanceRead and world read | 1208 |
| Instance action through InstanceWrite, world evaluation and read | 1536 |
| Instance delivery validation through event-cycle checks | 1552 |

All four include Activate -> InstanceScene_Dispatch ->
WorldPosition_DispatchReceivers -> MachineDispatch_StageReceivers ->
BeginReceivers -> Dispatch -> ReceiverChain. The query branch resolves
ReceiverChain's select pointer to lifetime Select, which calls InteractAhead.
InstanceAccess installs InstanceRead/InstanceWrite for each receiver.
The action branch reaches Actions -> RunAction -> InstanceWrite ->
MachineWorldChain_Write -> MachineWorld_Evaluate -> Read. Validation is a
separate branch; its frame cost is not added to the action's cost.

The query chooses a receiver and queues its event; it does not recursively
dispatch that receiver from inside the selection callback. ReceiverChain
delivers it on a later iteration of the same bounded loop. This distinction
prevents incorrectly adding the query and delivery stacks together.

PS_MachineMapJob_StageEntry is the activation caller; the map job's private
Stage callback enters ordinary instance dispatch. Full installed caller
integration, the Scene-recipient branch, subsequent projection, and remaining
library/helper call sites still need complete-path accounting. These four
checks close specific indirect edges, not the complete admission audit.
Installed instances remain disabled. The expanded exact-Debug regression
passes; no firmware source or build configuration changed in this audit.

### Installed caller integration estimates

At baseline 4e09bfc, the installed map configuration still leaves `instances`
unset. The following totals project the measured instance branches onto the
existing installed callers; they do not claim that installed instance execution
is enabled or tested on hardware.

The startup prefix, including ThreadX's shell, is 1432 bytes:
OwnerEntry -> MachineService -> MachineMediaService -> MapLaunchStep ->
MachineHost_PreflightMapOutput -> MachineHost_PrepareMapOutput ->
MachineMapJob_BeginEntry -> MachineMapJob_StageEntry.
The service prefix is 1072 bytes: shell -> OwnerEntry -> MachineService ->
MachineHost_Service -> MachineEvents_Service -> Turn ->
MachinePlayback_Service -> ServiceOne -> map-job Stage callback.
That callback is assigned by Configure. It calls instance Dispatch directly,
so the service totals omit Activate's 72-byte frame.

| Named instance branch | Startup with 208-byte context | Service with context |
| --- | ---: | ---: |
| Interaction query | 2752 | 2320 |
| Instance guard | 2848 | 2416 |
| Instance write | 3176 | 2744 |
| Delivery validation | 3192 | 2760 |

MachineService can additionally be nested under HandleRuntimeInput and
MachineInput (40 bytes each). Host service can be called through MachineUiTurn
or MachinePowerTurn (88 bytes each, alternatives rather than simultaneous
frames). Conservative checks retain these structural alternatives, producing
at most 3272 startup / 2928 service bytes for the listed branches.
These are not exhaustive maxima for dispatch: Scene recipients, subsequent
projection, libraries and other branches still require their own accounting.

The same 80-byte input wrapper must not be silently ignored for preparation:
the previous library-inclusive 3980-byte estimate becomes **4060 bytes**, only
36 below Runtime's 4096. MachineInput calls MachineService only on an activation
mismatch and refuses input while launch is pending; the callgraph alone does
not prove that its nested startup/preparation route is feasible. The regression
keeps the conservative structural bound until lifecycle predicates are proved.
This is not an observed overflow or sufficient margin to enable the route.

The expanded actual-Debug regression passes. Firmware source, installed
configuration, stack allocation and hardware behavior remain unchanged.

### Scene recipient, projection and startup reachability

At baseline dd5d345, the Scene-recipient world-write path is also measured:
ReceiverChain -> MachinePresentation_StageWorld -> SceneMachines_StageWorld ->
Actions -> RunFlow -> RunAction -> AccessWrite -> MachineWorldChain_Write ->
MachineWorld_Evaluate -> Read. Including Activate and its local dispatch
callers, this is 1584 bytes. Projected installed totals including context are
3224 at startup and 2792 in ordinary service (2960 with conservative input
and UI/power wrappers).

Settled position projection runs after dispatch returns, not nested inside
ReceiverChain. Its validation branch uses 1296 local bytes, projecting to
2936 startup / 2504 service bytes including context. Regression checks cover
both named branches under the actual Debug flags. They do not establish a
maximum over every possible Scene action or object-waiting branch.

The startup input-nesting question is resolved by the current lifecycle
guards, not by reducing a measured frame:

- MachineInput refuses service while `ps_machine_launch_pending` is set.
- MachineMediaService refuses a new session unless that flag is set.
- An active non-frame media session with the flag clear is retired and returns
  before MapLaunchStep; inactive sessions return without stepping.
- Existing frame sessions return before the launch-preparation branch.
- The accepted launch sets the flag; Runtime clears it at launch completion or
  fault. The inspected path does not introduce another thread's flag writer.

Consequently MachineInput's activation-mismatch service call cannot reach
startup preparation through these guards. The 4060-byte structural estimate
is retained in the test as a conservative check, but it is not a feasible
startup path under the inspected lifecycle. The library-inclusive named
preparation estimate remains 3980 bytes with context (116-byte margin).

This audit leaves installed instances disabled. Remaining closure is the
other Scene action/object-waiting branches and their library helpers; named
paths alone are not whole-thread admission. No firmware behavior or allocation
changed. The expanded exact-Debug regression passes.

### Waiting and remaining action branch measurements

Baseline ab6a25e adds the following actual-Debug regression paths:

| Branch | Local activation subtree | Projected startup with context | Projected service with context |
| --- | ---: | ---: | ---: |
| Waiting snapshot / clip decoding | 960 | 2600 | 2168 |
| Scene flow timer start/restart | 1328 | 2968 | 2536 |
| Scene object edit / definition decoding | 992 | 2632 | 2200 |
| Final selector world read | 904 | 2544 | 2112 |

The waiting builder itself has a 632-byte deepest measured direct-call branch:
BuildStates -> SnapshotStates -> ClipStep -> ClipCount -> Header -> U16.
Its reachable unresolved library calls are memcpy, memset, memcmp and
__aeabi_uldivmod, whose current linked implementations were inspected above.
They occur on alternative branches, not after that deepest U16 leaf. The
nonzero division helper's 52 bytes and memory leaves do not exceed the named
snapshot branch. This remains tied to the inspected toolchain/library build.

RunAction's non-world branches update variables, append an event, record an
effect, or change a timer. The flow timer chain includes RunFlow, RunAction,
TimerChange and TimerDelay; it is below the already measured world-write
chain. Scene object edits are measured separately from logic staging.
FinalizeWorld calls Selectors directly after ReceiverChain has returned; no
SelectWorld wrapper or receiver frame is charged to that branch.

The added paths do not displace the 3980-byte library-inclusive named
preparation estimate. Both the exact-Debug stack regression and native
Scene-memory test pass (three layout/ownership fixture variants). Firmware
source and build configuration are unchanged; no new hardware claim is made.

The next integration task is binding the prepared instance controls into the
installed map job, with end-to-end native startup/dispatch/retirement checks
and a fresh stack check of the resulting callers before hardware enablement.
The installed configuration currently leaves instances unset. These measured
paths are not an exhaustive whole-program stack proof, and the 116-byte
preparation margin must not be spent silently by that integration.

### Host output control forwarding

PrepareMapOutput now passes `job->prepared.instances` to the existing map-job
configuration. Ordinary prepared maps still pass NULL. Configure's existing
activation/reservation/scratch checks apply to non-NULL controls; the host must
not silently choose ordinary dispatch when prepared instance controls exist.
No allocation, package permission, source decoding or power policy changes.

The native host output cases inject invalid prepared controls and require
INVALID_ARGUMENT before a map-job borrower is configured. They check that the
unpublished output reservation can be released, then continue the original
ordinary-map output/publication/playback/retirement cases. This proves
forwarding and refusal, not successful installed instance playback.

Retirement already calls MachineMapScene_Retire, which retires instance
controls before returning the Scene loan. The retained installed loader still
calls ordinary Prepare and compares the ordinary Scene size. Revision-2
retained preparation, its complete retained/peak receipt comparison, and
successful instance startup/dispatch/retirement testing remain the next
integration step. Hardware enablement remains off.

Validation: `test_firmware_map_inspection` and `test_instance_scene_memory`
pass all 22 tests, including the exact-Debug stack regression. FW0 Debug builds
with 743280 bytes RAM, 958696 bytes ROM and 15480 bytes SRAM4; RAM is unchanged.
These checks do not establish successful installed instance playback on target.

### Retained host instance preparation

The retained loader now recognizes the revision-2 graph and invokes
PrepareInstances only with an explicitly supplied stationary `instance_plan`.
This plan is caller-owned scratch outside the Scene loan, disjoint from the
inspection plan and other controls, retained unchanged through cancellation.
The host refuses a missing plan or the inspection plan itself; existing live
callers leave this pointer NULL, so hardware instance launch remains disabled.
There is no new static planning arena or stack-local plan.

After preparation, retained bytes, peak bytes and alignment must all match the
inspection receipt. Ordinary-map preparation also checks peak equals retained
size. A mismatch leaves the unpublished destination owned for normal cleanup,
not a partially accepted runtime. Cancellation retires prepared consumers before
clearing planning scratch and returning the metadata/Scene loans.

The native package fixture uses the existing two-instance shared-behavior
source, transported as a private revision-2 package. Coverage checks retained
loading, missing/aliased planning scratch, changed retained/peak receipts and
cleanup. A successful variant also runs host-owned initial map output with real
viewport/frame loaders and the prepared instance controls; only the downstream
Display receipt is simulated. This is not public export permission or device
qualification, nor proof of live instance interaction dispatch/publication.

Validation: all 23 tests in `test_firmware_map_inspection` and
`test_instance_scene_memory` pass. The exact-Debug retained preparation paths
peak at 3120 C-stack bytes for the named materialization chain; adding the
existing 36-byte library replacement allowance and 208-byte context allowance
gives 3364 bytes. This does not replace the larger inspection estimate or prove
the whole thread stack. FW0 Debug builds with 743280 bytes RAM, 958904 bytes ROM
and 15480 bytes SRAM4. No hardware behaviour is claimed.

Next: successful mixed instance interaction dispatch, publication and retirement
through the installed host, then explicit Runtime planning ownership and device
enablement. Existing live inspection/startup callers remain unchanged.

### Installed-host instance interaction lifecycle coverage

The private revision-2 package fixture now continues from retained loading and
initial output through host publication, StartMap, input dispatch, shell
pause/resume and retirement. The production host/event/playback/map-job path
delivers the authored input through a Scene named event and facing query to one
of two instances sharing one behavior definition. It does not directly invoke
the instance evaluator or mutate instance State/property values to simulate
the interaction.

Assertions distinguish transaction bookkeeping from actual changes: the selected
instance transitions and updates its own property; the neighbour retains its
State, generation and distinct imported property default. Bank revision alone
is not evidence of a changed instance: Resolve advances it for a committed
attached journal even when no instance write is present. Per-instance State and
generation checks verify no replay across pause/resume, a queued
second input, and the UI pause/resume path. Output completion is checked through
the simulated downstream Display receipt, not an optical measurement.

The same test requires busy-safe host retirement and release of the retained
Scene, planning scratch and package borrowers. This adds native lifecycle
coverage only: no firmware, public export, target capability, Runtime planning
allocation or hardware launch permission is changed.

Validation: all 23 tests in `test_firmware_map_inspection` and
`test_instance_scene_memory` pass, including the added installed interaction
variant and exact-Debug stack regression. Firmware is unchanged; no new flash
or installation is needed for this checkpoint. Next is explicit Runtime-owned
planning storage and its lifecycle wiring before private hardware enablement.

### Runtime-owned instance planning controls

Runtime now owns two separate stationary plans in `ps_map_instance_planning`:
one for inspection and one for retained preparation. They overlap neither each
other nor the Scene loan, dispatch, decoded runtime or candidate byte arena.
MapLaunchBegin resets them only after the previous startup is IDLE/CLOSED and
MapDevelopment_Configure accepts retirement of the preceding inspection. The
internal `instances` argument attaches the two pointers; the live media caller
still passes zero. This is not a new debugger setting, authoring capability or
hardware opt-in.

Native mode 93 executes the production Runtime MapLaunchBegin/Step functions
with the private instance package and opt-in argument. It verifies distinct
plan ownership, successful inspection/retained loading/output/publication and
StartMap, refusal of a second begin while published without clearing the live
plan, and cleared plans/borrowers after host retirement. Ordinary Runtime launch
tests require both optional plan pointers to remain NULL.

All 23 map-inspection/instance-memory tests pass, including exact-Debug stack
checks with unchanged named path totals. FW0 Debug builds: RAM 743824 bytes
(+544 bytes for the two planning records), ROM 958952 bytes, SRAM4 15480 bytes
(unchanged). The records are explicitly budgeted owner controls, not a new byte
pool or a per-instance allocation. No optical, timing or STOP2 qualification is
claimed by these native tests.

Next: prepare the private shared-instance hardware fixture and controlled
installation/launch opt-in, preserving ordinary MAP and non-MAP routes. Device
enablement remains separate from this ownership checkpoint.

### Private shared-pet hardware fixture

`tools/authoring/build_map_instances_fixture.py` generates a 10700-byte private
revision-2 egg at `build/map_instances/map_instances.egg`. It reuses the existing
scrolling/property map assets and controls: JOY scrolls, A returns the camera
home, L toggles the left pet's eyes and R toggles the right pet's eyes. Both pets
use one shared two-State behavior with separate State/generation and EyesClosed
property storage. Named events select the corresponding instance; this fixture
does not add player movement or exercise the facing query on hardware.

The separate `private_instances.json` beside the generated project records the
private behavior source. It is not a new public project field or Studio export
permission. The existing private container helper accepts optional instance
metadata; omission preserves the revision-1 encoding used by earlier fixtures.
The builder confines all intermediates to `build/map_instances`; earlier fixture
directories and canonical pet assets are not modified.

Native Runtime mode 93 tests this exact egg through inspection, retained load,
publication, five independent L/R inputs, pause/resume and retirement. It checks
the per-instance States against the expected property changes and one shared
definition. Display admission is simulated; visible output and STOP2 remain
device checks, not results of this test.

The live private route now has a separate default-off `debug_map_instances_enable`
knob and debugger selector. It requires the MAP selector too. Installation and
launch each freeze their instance opt-in when selecting that operation's route;
later selector edits do not redirect an in-flight operation. Installation attaches
the Runtime-owned inspection plan only after host/consumer exclusion and successful
development workspace configuration. Launch uses the existing disjoint inspection
and retained plans. Ordinary MAP enable and disable helpers clear the instance
selector. No public capability or package schema changes.

Use `__fw0_map_instances_enable.gdb` with matching firmware while paused in shell,
before installing this fixture. Both selectors reset on reboot. The existing map
snapshot now reports selected instance routes and, when prepared, definition and
instance counts. Hardware check on 2026-10-21 passed: the user observed independent
eyes, scrolling/camera-home, shell Resume preserving both states and camera,
and release-to-STOP2.

Local verification: private route wiring, map inspection/Runtime lifecycle and
instance Scene memory suites pass. FW0 Debug builds with RAM 743832, ROM 959072
and SRAM4 15480 bytes. The route adds 8 RAM bytes; it does not add planning pools.
Native checks simulate display owners and do not qualify target power or timing.

Hardware sequence: flash this Debug build; enter shell; use USB FLASH to copy
`build/map_instances/map_instances.egg` to the device's root, keeping other eggs
out of that root for the current single-candidate scanner. Safely eject and leave
USB mode. Pause in shell, source the instance enable helper, resume, select
PACKAGE INSTALL, wait for VALID / A INSTALL, press A, wait for INSTALLED / A PLAY,
then press A. Do not reset between enabling and launch. Check L/R independence,
map scrolling, shell Resume retention and release-to-STOP2. Afterward wake, pause
and source `__fw0_map_development_snapshot.gdb` for software state evidence.

The matching reported snapshot showed instance selector/install/launch `1/1/1`,
one behavior definition and two independent states; host/status/playback `3/0/2`,
startup phase/status/published/output `5/0/1/0`, inspection `6/0`, camera `0/8`,
and parent phase/leased/pending/held `6/1/0/0`. Media active/window/guard were all
zero, with frame session 1 and status 0. These establish software state; the
visible and STOP2 results above are the user's separate observations.
Runtime stack untouched low-end fill was 320 of 4096 bytes after these exercises.
This is historical fill evidence, not guaranteed remaining stack capacity or a
worst-case proof; retain the existing stack budget checks as functionality grows.

### Private facing-aware interaction fixture

`tools/authoring/build_map_interaction_fixture.py` reuses the admitted shared-pet
encoder and existing query metadata. No firmware, public schema or capability
changes are required. Its separate output is `build/map_interaction/map_interaction.egg`.
Two stationary pets share the Eyes behavior. A third sprite labeled YOU is the
actor; its integer Facing and world coordinates belong to the input machine.
JOY moves actor and camera together on a 32-pixel grid. Camera-boundary moves
only turn; this is not collision detection. B restores home and right Facing
without resetting the two target instances. A sends a named Scene event through
the facing-aware bridge; only the adjacent eligible instance receives interact.
Empty cells produce no target event. L/R direct-target shortcuts are absent.

The fixture uses a guarded movement-and-Facing route first, then a turn-only
fallback. Native movement assertions caught the original reversed ordering;
the dispatcher correctly takes only the first matching route.
Native coverage exercises right/left targeting from the same position, empty
space, repeated toggling, actor/camera movement, home, pause/resume and retirement
through the encoded egg and real Runtime launch functions. Display receipts are
simulated; those tests do not establish visible output or low-current operation.
The selected map inspection, instance routing and instance source suites passed
44 tests. The corrected egg is 11356 bytes, SHA-256
`77f8ad29ec1abaf57e619af1bf38292682cbcb31bb04033df1c913f3b5648fc4`.

Hardware check on 2026-10-21 passed on the existing instance-enabled firmware.
The user confirmed coupled movement/Facing, A closing the eyes of the sprite
ahead after movement, B returning home, shell operation and return to STOP2.
The fixture was reported to work as described. These are user observations,
not a measured timing/energy qualification or a new stack high-water capture.
Movement/Facing coupling is authored in this fixture, not imposed by the query
or a hardcoded OS movement policy. Public authoring/export remains separate.

With the already-qualified instance firmware, copy only this egg into the device
root using USB FLASH, eject and leave USB mode, pause in shell and source
`__fw0_map_interaction_enable.gdb`. Resume, select PACKAGE INSTALL, press A at
VALID / A INSTALL, then A at INSTALLED / A PLAY. Do not reset between enabling
and launch. At home A targets the right pet; LEFT then A targets the left pet;
UP then A targets empty space. Normal exploration should preserve independent
eyes and map positions across shell Resume and return to STOP2 after release.

### Runtime stack headroom before normal package enablement

Runtime now reserves 6144 stack bytes; its application pool is 34816 bytes.
Both increases are 2048 bytes, preserving the prior pool allowance for queues
and allocator overhead. No planning arena or per-instance allocation changed.
The actual-Debug instance-path ceilings still pass unchanged. The named deepest
inspection estimate remains 3980 bytes including library/context allowances,
leaving 2164 bytes; the new regression requires at least 1024 bytes of margin.
The V2 checker and owner-pool allowance tests also pass. These are bounded-path
checks, not a whole-program stack proof. Hardware on the larger stack is pending.
FW0 Debug uses RAM 745880, ROM 959072 and SRAM4 15480 bytes; main-RAM linker
headroom is 40552 bytes. Linker headroom is not unused ThreadX pool capacity.

### Automatic installation and boot routing

The subsequent firmware change removes the private map and instance selectors.
Staged classification and installed boot use the same bounded structural route
classifier. Installed publication binds that hint to mount epoch, generation
and size; Runtime checks the complete identity. MAP graphs receive the existing
instance-capable planning path. Integrity and semantic/display admission remain
mandatory; classification does not prove payload validity and is never a retry
after ordinary validation fails. Storage has its own static index scratch, not
a loan of active Runtime planning storage. No whole egg is copied into RAM.

This supersedes the debugger-enable instructions above for the new firmware.
Flash it, then let the already-installed interaction egg boot normally. No egg
rebuild or reinstallation is necessary for that boot check. Exercise JOY/A/B,
shell Resume and release-to-STOP2, then reset and confirm it launches again.
Separately test normal PACKAGE INSTALL: stage only the desired egg in the USB
root, eject and leave USB mode, select PACKAGE INSTALL, press A at VALID / A
INSTALL, then A at INSTALLED / A PLAY. Test both an ordinary pet and the map,
without sourcing enable/disable helpers. The compatibility helpers now only
print notices. Public Studio export and animated tiles remain separate work.

The Debug build and selected native routing/lifetime, map playback and ARM stack
checks pass. This build uses RAM 747144, ROM 959720 and SRAM4 15480 bytes;
main-RAM linker headroom is 39288 bytes. The Storage stack checker now explicitly
includes installed route classification under its owner command path.
Hardware qualification of automatic routing and the larger Runtime
stack is still pending; previous private-route hardware results do not prove it.

### Terrain container Runtime integration (2026-10-23)

Installed/staged structural classification now recognizes terrain-bearing map
containers. Classification is only a route hint: catalog, Scene semantics and
full payload inspection still precede publication. The map payload pass checks
all terrain blocks, including padding, and rejects unreferenced terrain chunks.
It reuses the existing block scratch after visual reads retire, rather than
loading the entire collision map. Its checked-block counter still counts visual
map blocks, not terrain blocks.

Runtime owns separate stationary terrain inspection and playback-session
controls. An unbound optional session does not change ordinary-map dispatch.
The prepared Scene retains its preparation-owned world descriptor; initial
property selection uses that exact descriptor, just as later dispatch does.
The copied map view is not a replacement identity. Selector identity checks
remain strict, and preparation must remain alive until the Scene retires.

The native complete-container regression covers terrain-bearing launch,
property-selected sprites, interaction, pause/resume and retirement through
the Runtime startup path. Storage and display receipts are simulated. Its
terrain query definitions are decoded but are not yet attached to movement
guards: this is not the playable blocked-movement fixture or hardware proof.
That authored collision fixture remains the next end-to-end test.

Verification: 24 map integration tests passed, including malformed geometry,
orphan terrain and nonzero padding rejection. Four source-lease tests and the
exact-Debug planning stack regression also passed. FW0 Debug builds with RAM
751216 bytes, ROM 1000880 bytes and SRAM4 15480 bytes. No hardware result is
claimed for this integration.


## ISM1 revision 8: prefab visual visibility (API167)

Revision 8 retains the revision-7 header and table layout. It is selected only
when a shared behavior maps `object.set_visibility` to an owned Scene effect.
Absent interaction fallback endpoints encode NONE/NONE. This is an admission
version: firmware supporting only revisions 1..7 rejects these packages before
playback. Existing packages without this feature retain their existing encoding.

The ordinary OBJ2 visibility opcode (3) is reused. Instance staging validates
its decoded operation, owning Scene effect writer and `visible` property writer
before applying it to the private presentation transaction. Other PS_MP_OBJECT
operations remain refused in this shared presentation path. Abort leaves the live
object bank untouched; commit follows the existing whole-chain transaction.
No new retained record or receipt workspace field is added, so the receipt
compatibility revision does not change for this extension.

## ISM1 revision 9: persistent prefab appearance (API168)

Revision 9 retains the revision-8 layout and is selected when a shared behaviour
uses `object.set_inversion`, `object.set_frame`, `object.clear_frame` or
`object.select_visual`. It reuses
OBJ2 opcodes 6, 4 and 5 respectively. Instance staging decodes the operation and
checks the owning Scene effect writer and the specific `inverted` (mask 16) or
`visual_ref` (mask 4) writer. `select_visual` reuses PS_MP_VISUAL descriptors
and their existing admitted asset/ownership checks. Position opcodes remain refused. The ordinary object
journal supplies authored ordering and rollback; no new retained storage is added.

Static frame references must resolve to admitted sprites with matching dimensions.
Set/clear frame cannot compete with an existing presentation selector. Existing
clip/effect overlays preserve the persistent underlying appearance. The source
contract is in [Reusable Behavior Presentation](Reusable_Behavior_Presentation.md).
Firmware accepting only through revision 8 refuses new revision-9 packages at
admission; visibility-only and older packages retain their previous versions.
