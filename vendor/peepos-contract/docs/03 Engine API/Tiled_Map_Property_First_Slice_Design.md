# Tiled Map Properties: First Slice

## Next playable slice: grid dungeon (2026-10-21)

Status: agreed direction and implementation plan, not implemented collision or
enemy support. This section supersedes older next-step statements below. The
user has qualified automatic installation and running of both the pet and map
eggs, including map boot/reset, interaction, shell Resume and STOP2, on the
firmware committed as `552467a`. Runtime stack is now 6144 bytes. Existing
fixtures remain evidence; do not replace them with an unqualified dungeon egg.
Public Studio executable-map export is a separate handoff, not granted here.

### Camera-decoupled fixture implementation

`build_map_interaction_fixture.py` now authors independent movement and camera
following using existing literal world guards and SET/ADD actions. No firmware
opcode, renderer policy, schema or Platform change is needed. Movement guards
use actor bounds, not camera bounds. The 384x320-pixel fixture has 32-pixel
logical cells: actor origins reach X=0..352 and Y=0..288. Camera origins remain
X=0..216 and Y=0..176 for the 168x144 viewport.

Each direction has near-clamp, far-clamp, leaving-clamp and interior-follow
routes, followed by a face-only fallback at the world boundary. This is a fixed
number of authored cases, not per-cell enumeration. Leaving the far clamp
restores the proper interior offset even when the camera maximum is not a
multiple of the movement step. The resulting fixture camera is
`clamp(actor_origin - 64, 0, map_extent - viewport_extent)` on each axis.
The authoring policy assumes this fixture's grid, home and movement-only actor
writes; it is not advertised as a general follow expression for arbitrary
teleports, grids or viewport sizes. Home sets actor and camera consistently.

The fixed YOU text label was removed because it would no longer follow the
actor. World-position binding currently admits sprites, not text; adding that
capability is outside this change. A still interacts with the adjacent target
ahead, and B restores home/right Facing without resetting target eyes. With
movement now possible left of home, RIGHT then LEFT returns home facing the
left target. There is still no collision: sprites may share/pass through cells.

Native playback coverage checks interaction, all four edges/corners, repeated
out-of-bounds presses, both camera clamp reversals, exact actor/camera positions,
Facing, independent instance state, and shell pause/resume at a far corner.
The normal candidate-owner installation harness also exercises the new egg.
The earlier native test used a host-only 16 KiB catalog share because desktop
pointer-bearing tables exceeded its equal Scene share. That workaround masked
the MCU split defect and has been removed: installation tests now use the same
demand-partitioned workspace policy as firmware, with unchanged total capacity.
Software receipts do not establish visible output or low-current STOP2.
Hardware qualification passed on 2026-10-21 (see receipt below). The first target attempt found the new egg
but refused before validation: the old map retained the candidate workspace in
SCENES mode, token 3, loans 4/5. No candidate session was mounted and no verifier
turn/read occurred. Installer entry now checks non-empty machine-host ownership
instead of the presentation-active flag before invoking stopped-owner retirement.
That ownership check alone was insufficient: the next target receipt showed
host RETIRING, playback PAUSED and successful owner stop acknowledgements, but
the workflow converted incremental cleanup BUSY into an immediate error.
Installer preparation now retains a sequence-bound Runtime continuation in
PREPARING. Each normal Runtime owner turn services media completion and advances
retirement, even after the Scene binding is detached. The original preparation
start tick supplies one overall owner-ack timeout; busy turns do not restart it.
Storage receives no scan/install request and Resume is not discarded until
retirement succeeds. Timeout retains unreleased ownership rather than forcing
workspace reuse. This does not change the embedded-install handshake.
Native workflow tests cover multi-turn BUSY, completion, timeout, hard refusal
and stale continuation; the map playback tests separately exercise real
incremental viewport/metadata retirement. The final hardware pass below also
confirms their combined installer path; ordinary shell Resume is unchanged.

The subsequent target attempt confirmed retirement: host EMPTY, workspace FREE,
and no Scene loans. The 12560-byte candidate then completed integrity checking
but failed Scene validation after 111 service turns / 38 reads. The Scene arena
was 25952 bytes; this is available capacity, not a measured requirement.
`g_ps_instance_prepare_probe` now retains the last instance-preparation step,
result and input sizing through cleanup. Successful candidate map configuration
invalidates its completion flag, preventing a prior launch receipt being read
as this validation. A subsequent preparation replaces the record. On memory
planning refusal only, a pure sizing pass with an unrestricted numeric ceiling
records required bytes/peak when calculable; it does not allocate, materialize,
or accept an oversized plan. A failed sizing pass leaves sizing_valid=0, not a
zero-byte requirement. Final graphics sizing is separate. The existing install
failure helper prints the record and stage legend; matching flashed ELF required.
The diagnostic build preserves the existing ARM stack-path ceilings. Native
tests cover success, one-byte-short refusal, retained evidence after retirement,
and replacement by a later invalid/successful attempt. The next target receipt
confirmed stage 6 sizing refusal: 25952 bytes available, 26084 retained and
26092 peak required, with graphics=0. This was a 140-byte shortage in the fixed
Scene half, not corruption or a whole-package size limit.

Installation now lends one combined verification arena. Core metadata uses it
first; after catalog validation, the verifier clears those spans and plans the
retained media spans. Their aligned end fixes the Scene suffix before any Scene
load begins. No live borrowers move, no allocation grows, and source/workspace
retirement remains mandatory on failure. The camera fixture passes native
installation including graphics checks without its former host-only split.
Native
coverage includes combined-region alignment/endpoints, explicit capacity
refusal, read cancellation and deadlines; ARM stack-path ceilings are unchanged.

Hardware receipt (2026-10-21): the user confirmed installation/launch and all
requested checks passed. The camera follows the player, clamps at map edges,
and lets the player reach the corners. Facing-aware interaction, shell and
return to STOP2 still work. This is behavioral qualification, not a measured
latency or stack-peak claim.

Updated `build/map_interaction/map_interaction.egg`: 12560 bytes, SHA-256
`acb58caf74cf31f7cd2b934496a34bc207aa3c87aa373f9f106bfdf751fb6d31`.
It must be reinstalled despite keeping the same filename. Stage only that egg
in the USB root, eject/leave USB mode, PACKAGE INSTALL, A at VALID / A INSTALL,
then A at INSTALLED / A PLAY. No debugger enable is required. Explore
all edges and reverse direction: the player must continue after scrolling
stops. Check A/B, shell Resume retaining an edge position, and release-to-STOP2.

### Terrain collision data foundation (2026-10-21)

Implemented privately in `terrain_wire.py` and `ps_terrain_wire.c`; not yet
registered as an egg chunk, linked into the target, exposed by Studio or used
by movement. The camera fixture and its qualified firmware remain unchanged.
This is a data-codec checkpoint, not completed collision gameplay.

The source adapter takes an explicit tile-layer ID from a validated imported
map snapshot. Zero cells mean clear and nonzero cells mean blocked. Artwork,
tile IDs, layer names and visibility do not determine gameplay semantics;
the explicit selection does. No new reserved property name is introduced.
The adapter uses the map's tile spacing and origin zero. Future import/export
integration must retain this selection and exclude the collision-only layer
from rendering; merely hiding a layer is not that integration. Mutable entity
occupancy and interaction targets remain separate from immutable terrain.

Private TCB1 v1 has a fixed 64-byte little-endian header:

| Byte offset | Field |
| --- | --- |
| 0 | Four-byte magic `TCB1` |
| 4, 8 | Version=1, complete payload size |
| 12, 16 | Grid width/height in cells |
| 20, 24 | Signed world-pixel origin X/Y |
| 28, 32 | Positive cell width/height in world pixels |
| 36, 40 | Block width/height in cells |
| 44, 48 | Derived block columns/rows |
| 52, 56, 60 | Bytes per block, payload offset=64, reserved=0 |

Grid dimensions use the existing TMW1 1..65535 range, not a RAM-size limit.
Block dimensions are 1..256 on each axis, matching the existing block geometry
range. Size/extent arithmetic is checked. Payload blocks are row-major; each
block contains row-major, least-significant-bit-first cell bits, rounded up to
whole bytes. Off-grid cells and trailing bits must be zero. Default 8x8 blocks
need eight bytes each. A 769x769-cell test exceeds 64 KiB total while native Open
receives only the 64-byte header and each block read remains eight bytes.

Native Open validates the header and total span, not unread payload. Block
lookup returns an exact relative offset/size. Cell access checks its supplied
block coordinates, length and padding; failure preserves the output. Missing,
malformed or outside-grid data never returns a successful clear-cell result.
The view is a copied header, not a retained pointer into a temporary read window.
There is no allocation, I/O, cache, live-state mutation or implicit retry here.

The next private increment adds `ps_terrain_load.c`: one caller-owned block job
using the existing verified-package reader, not a second Storage path or a
TMW1 tile-ID cache cast. Begin copies an already-opened header, validates the
selected chunk span and buffer capacity, and performs no I/O. Step submits at
most one read fragment or processes one completion; fragments fit the parent
reader window and share one original deadline. The caller must bind the header
to that exact verified source span and serialize use of the parent.

READY permits copied cell results, including while the continuously pinned
parent is PARKED. It does not expose a borrowed byte pointer or acquire a new
awake reservation. Queries verify source/lease/port/chunk identity; missing,
outside-block and stale data cannot yield a successful clear-cell result.
Release invalidates this job's result before buffer reuse. This is a single
block working set, not an eviction policy or a whole-map cache.

Timeout, cancellation and read failure invalidate the result, but an executing
Storage destination stays reserved until the existing verifier retires it.
The original parent may close/drain; a replaced namespace or read key instead
quarantines cleanup without sending cancellation to the wrong owner. Failed
cleanup remains pending, not permission to reuse bytes. No physical I/O retry,
polling loop, heap, new owner, clock or sleep policy is introduced.

Native tests use the real read broker/verifier and a payload larger than 64 KiB.
Seventeen lifecycle cases cover fragmented reads, before-submit and mid-load
deadlines, tick wrap, queued/executing cancellation, read/submit/cleanup errors,
bad padding, parent shutdown, parked queries, stale namespaces/keys/source/
lease/chunk spans, and buffer reuse only after retirement. Codec and existing
tile-loader/package-verifier regressions also pass. This reader is still not
linked into HW6 or admitted by the installed-package path.

The next private binding increment extends TMB1 with explicit revision 2:
the header version is 2 and record size is 56, retaining the first 48 bytes of
each revision-1 record and appending a uint64 terrain chunk ID. Zero explicitly
means no terrain for that Scene; at least one record must require terrain or
the compiler uses revision 1. Terrain IDs cannot alias any map/bank ID in the
table. Sharing terrain across Scenes is allowed; grid/source compatibility is
not inferred from sharing. Revision 1 remains byte-compatible.

`compile_terrain_bindings` and `PS_MapBinding_OpenTerrain` are explicit private
entry points. Existing `PS_MapBinding_Open` remains revision-1-only, so the
installed metadata path rejects revision 2 instead of ignoring its collision
requirements. `PS_MapBinding_ResolveTerrain` first resolves the Scene's map and
bank, then resolves exactly one terrain ID with reserved role 18, alignment,
minimum header size and source-span checks. Explicit absence is UNSUPPORTED;
missing, duplicate or wrong-role required content is a failure, never absence.
Resolution preserves outputs on refusal and performs no I/O or reservation.
The table must come from the same verified source; this pure helper cannot
authenticate caller-supplied metadata.

Role 18 is not enabled in the installed package path or container exporter.
The later private structural inspection entry point below does not change that:
metadata loading, full payload checks, source binding and memory admission must
all be connected before executable admission. No existing Scene-control struct grows in this
increment. Eighteen binding/metadata/map-verifier/terrain test methods pass
(including native lifecycle subcases); HW6 Debug builds with RAM 747192 bytes
and SRAM4 15480 bytes, unchanged. This is not hardware qualification.

Private header continuation (2026-10-22): `PS_TerrainLoad_BeginHeader` now
resolves the selected Scene's required terrain through the revision-2 binding
and reads exactly 64 bytes using the existing terrain job's deadline, read
fragmentation and retirement path. It performs no reads in Begin. Caller scratch
must provide 64 bytes; partial data cannot be retrieved or queried as cells.
`PS_TerrainLoad_Header` copies the validated grid and exact chunk slot only
while READY with matching pinned source identity, including a PARKED parent.
The view retains no pointer into the read buffer. After Release, the same job
and buffer can load a block using that copied view and unchanged source.

Header checks include magic/version, complete payload size, grid dimensions,
signed origin and representable world extent, block geometry, derived counts,
byte spans and reserved fields. These validate the grid description, not its
compatibility with an actor's future query binding or any unread collision bit.
The validated `block_bytes` supplies a minimum single-block buffer requirement;
job controls, live transaction overlap and the complete Scene reservation still
need explicit budgeting. No whole-map copy or automatic allocation follows.

The native reader harness now covers 28 cases: the previous block lifetimes plus
header cancellation, timeout, bad magic/size/grid/reserved fields, stale identity,
parent shutdown, parked retrieval and successful header-to-block handoff. The
terrain loader also compiles independently for Cortex-M33 with warnings treated
as errors. It remains outside target linkage and installed admission; no new egg
or hardware behavior is claimed.

Private working-memory component (2026-10-22): `PS_TerrainMemory_Plan` appends
reader-control and buffer arrays after an explicit previous Scene PEAK end.
It does not overlap still-reserved routing scratch or the previous Scene.
Each slot includes `sizeof(ps_terrain_load_t)` and a buffer sized to the larger
of 64 bytes or the validated block size. Header/block reuse requires retirement
between uses. Slot count is explicit query working-set demand, not map area or
the total number of payload blocks. The plan is unchanged when map dimensions
grow while block geometry and slot demand stay fixed. All arithmetic, alignment
and capacity checks precede output publication; failure preserves the output.

`PS_TerrainMemory_Reserve` materializes this layout inside an exclusively owned
Scene loan without heap allocation or touching the earlier prefix. The owner
control remains separately budgeted and uses a nonwrapping reservation token.
Slot access is owner-only, not a cross-thread buffer loan. Release requires
every reader to be IDLE/CLOSED with no pending write; READY must explicitly
release first. Wrong/stale tokens and active reads refuse without forced
cancellation or reclamation. Callers must retire external slot references before
release. Header/source binding metadata and other Scene controls are not hidden
inside this component's byte count.

Native layout/ownership checks cover exact capacity, one-byte-short refusal,
alignment/overflow, forged plans, unchanged prefix/suffix, independent slots,
active/pending release refusal and stale/exhausted tokens. Cortex-M33 compilation
also passes with warnings treated as errors. This component remains outside
target linkage: complete Scene admission has not yet derived query slot demand
or added this reservation to its existing budgets.

Private movement-query planning (2026-10-22): `ps_terrain_query.c` admits an
existing same-entity integer X/Y binding pair with authored spacing matching
the validated terrain header. `PS_TerrainQuery_Ahead` reads position through
the existing world journal, including earlier prospective writes; camera
coordinates and stationary interaction rows are not involved. The actor occupies
one logical cell regardless of sprite dimensions. Current position must be
in-grid and aligned relative to the terrain's signed origin.

A cardinal destination outside the grid is an ordinary blocked result with no
read demand. An in-grid destination identifies exactly one block span and cell;
it is not a clear/blocked terrain answer until the corresponding reader succeeds.
Invalid descriptors, off-grid actors and stale transactions latch failure and
leave output unchanged. Queries neither move the actor nor consume a turn.
The result is transaction-local and must be recomputed after position changes;
it is not an asynchronous completion token or persistent cache entry.

This establishes zero/one block demand for a single evaluated movement query,
NOT the maximum simultaneous demand of an entire graph/event chain. Scene
source identity, graph-wide admission and journal-preserving read continuation
still need integration. Native coverage uses the real world reader/writer and
checks four directions, block boundaries, negative origins, all map edges,
prospective positions, invalid bindings/spacing, stale transactions, extreme
coordinates, camera independence and abort without commit. Target compilation
checks this private source independently; it is not linked into gameplay yet.

### Collision preparation decision (2026-10-22)

Agreed with the user: retain the required terrain working set before evaluating
the turn. Collision conditions remain synchronous RAM checks in existing decision
trees. Do not add mid-predicate suspension or restart/replay an event to load data.
This supersedes the earlier suggestion of a journal-preserving read continuation
inside evaluation. The existing dispatcher PENDING state is post-logic output
preparation, not an execution cursor for interrupted guards or flow actions.

Prepare coverage for every querying actor, including off-screen enemies, from
admitted positions and the maximum query reach over the entire event chain.
One-step movement needs neighbours in every permitted direction. Multiple moves
or queries after earlier moves need a larger proven range; do not silently use
radius one. Teleports require explicit destination coverage or a separately
prepared transition. These are authoring/admission obligations, not arbitrary
map-size restrictions. Dynamic occupancy remains resident entity/property data.

`PS_TerrainWorkingSet_Plan` now privately combines caller-admitted cell-centred
square areas, clips them to map bounds and emits unique block coordinates/spans.
Squares conservatively cover cardinal reach; overlapping player/enemy areas
share blocks. The planner refuses insufficient capacity without publishing a
partial list, uses no heap, and scans only the specified areas. Inputs are grid
indices, not camera/pixel positions. This list requires its own Scene budget.
It does not yet derive reach from authored graphs or perform reads/cache eviction.

The owner must load all required blocks before consuming/evaluating the root,
retain source/activation identity, and pin the set against eviction through
transaction resolution. A missing block at evaluation is an invariant failure,
never clear terrain or permission for guard I/O. Preparation failures must not
execute the turn. Admission must bound both memory and planning work; arbitrary
large reach is not silently accepted just because map data is compact.

Private resident preparation (2026-10-22): `ps_terrain_resident.c` owns a bounded
set of existing terrain reader slots. Begin validates the unique requirement
list and capacity before changing its control. Step preserves matching READY
blocks, protects every block needed by the new set from eviction, and serially
loads only missing blocks through `PS_TerrainLoad`. Source/lease/port/chunk
identity is checked throughout. One deadline covers the entire preparation,
including later blocks; per-block setup does not restart that deadline.

Only whole-set READY exposes RAM-only Cell results. Checks require the current
Scene activation and nonwrapping preparation token and reject cells outside the
prepared blocks. Begin refuses while READY: End is called only after turn
resolution and retires query access while retaining data for the next turn.
Close immediately disables access and drains all slots. An executing or
identity-quarantined read keeps its destination reserved until the underlying
reader proves retirement; cancellation is not permission to reclaim RAM.

All-hit preparation can reuse a continuously pinned PARKED parent without IO.
Before any misses, the integrating owner must resume that parent through the
existing media path; this helper does not obtain a guard, change clocks, or retry
failed requests. Slot descriptors, owner control and the immutable requirement
list need explicit Scene memory budgets in addition to the existing job/buffers.
The owner runs on normal service events/deadlines, not a busy polling loop.

Native tests use the real reader/verifier/read broker with a synthetic verified
source. They cover fragmented cold reads, no-read warm reuse, one-block
replacement preserving overlap, locked-set refusal, absent-cell/stale-token/
activation refusal, duplicate/capacity refusal, source changes, late completion
after cancellation, IO failure, whole-set timeout and tick wrap. These establish
software ownership behavior, not installed-package integrity or hardware timing.
The private source compiles for Cortex-M33 but remains outside target linkage.

Complete terrain layout (2026-10-22): `PS_TerrainMemory_Plan` now budgets the
resident-set controller, initialized slot descriptors and a slot-count requirement
list as well as the existing reader controls/buffers. These supersede the earlier
component-only sizing above. Reserve validates every offset before touching the
arena and initializes only the appended terrain region. Resident exposes the
owner-only pointers; callers may fill the list only while the controller is IDLE.
Release refuses LOADING/READY/DRAINING even when no individual read is pending,
and still requires every reader to be IDLE/CLOSED. End deliberately retains
blocks, so Scene retirement normally requires Close/Step before arena release.

`PS_InstanceTerrainMemory_Plan` is an explicit opt-in composition of the real
instance-Scene planner and this terrain layout. It appends after the existing
Scene PEAK, preserving routing scratch rather than overlapping it. The combined
alignment/byte total and all offsets are Scene-base-relative. Ordinary Scene
planning is unchanged; no existing package route calls the new planner yet.
Its caller-owned, disjoint scratch is explicit, not a large automatic local.
The Cortex-M33 O0 wrapper frame is 40 bytes (regression ceiling 64); this is not
a whole-thread stack measurement. The existing planner and callees still add
their stack usage. External loader/Scene controls, reservation owner, query
descriptors and reach-admission scratch still require separate owner budgeting.

Native coverage exercises combined exact capacity/one-byte-short refusal and
unchanged base plans on three compiled instance-Scene variants. Arena tests
check alignment, forged offsets, initialized slot wiring, preserved prefix/suffix,
resident-state and pending-reader release refusal, and stale reservation tokens.
Both private sizing sources compile independently for Cortex-M33. No hardware
test or installed capability follows from this memory-planning checkpoint.

Private pre-turn coordinator (2026-10-22): `ps_terrain_turn.c` connects the arena,
coverage planner, resident reader and real world journal. Bind reserves the
admitted terrain suffix without touching the existing Scene prefix. Actor query
descriptors/reach, area scratch and coordinator control are caller-owned and
separately budgeted. The caller must supply the verified matching Scene/source;
this helper does not decode new package records or prove authored reach.

Begin requires an active existing world chain with no staged writes, derives
each actor's logical cell from its bound position and plans the complete set
before any root consumption. The caller exclusively retains that world chain
and waits for Step success before dispatch. Detectable world mutation/abort while
loading invalidates preparation. Ahead is a synchronous query of staged position
against the READY set, with no reader service/IO. It checks source identity even
for an outside-grid blocked answer. In-grid destinations beyond the actor's
admitted radius refuse even if a loaded block incidentally includes the cell;
all query failures poison the world chain and preserve the result output.

End refuses while the world bank is reserved, including after transfer to the
existing output transaction, and retains blocks only after resolution/Abort.
Close disables queries and drains readers; Release requires both world and
terrain ownership retired. It releases the terrain arena reservation, not the
Scene/source loan. Ordinary map retirement does not yet call this companion:
future opt-in integration must close it before returning the enclosing loan.

Native tests compose actual arena reservation, coverage, fragmented reads and
world staging. They cover cold/warm preparation, unchanged live positions,
prospective query positions, early-query refusal, mutation during preparation,
reach overflow inside a loaded block, stale-source boundary checks and delayed
read completion during teardown. Dispatcher functions are deliberately uncalled
stubs: these tests do not claim full installed turn dispatch/commit. Cortex-M33
compilation passes; measured local frames are not whole-thread stack receipts.

Remaining integration must admit terrain metadata and actor reach in the package
and Scene paths, budget the external controls, and invoke the coordinator before
actual turn dispatch. Retain valid blocks between turns and load only missing
coverage when actors move. No mid-decision-tree suspension is introduced.
Dynamic occupancy, movement enforcement, rollback at the gameplay transaction
level and full preview/installed-package parity remain unimplemented. No new
hardware test or replacement egg follows from this reader-only checkpoint.

Private terrain container inspection (2026-10-22):
`PS_EggIndex_BeginTerrainInspection` accepts reserved role 18 explicitly, without
changing ordinary or map-inspection entry points. Their record ceilings remain
33 and 50 respectively; terrain inspection has 58 slots, derived from the same
eight-Scene profile plus one terrain chunk per Scene. These are fixed index
metadata capacities, not map-area or collision-payload byte limits. Sharing
terrain requires fewer slots. The stationary index array grows by eight records.

Structural map classification refuses orphan terrain, missing map/bank/binding
roles and duplicate binding tables. Successful indexing remains UNVERIFIED:
it does not establish CRC/SHA integrity, TCB1 validity, selected-Scene binding,
grid compatibility or executable admission. Existing verification entry points
still use the ordinary/map modes and reject role 18. No installed caller uses
the new opt-in, and no collision payload is copied by this stage.

Native tests cover explicit opt-in, ordinary/map refusal, orphan/partial roles,
unknown role 19, old/new capacity boundaries and unchanged ordinary routing.
HW6 Debug builds with RAM 747784 bytes, ROM 961136 bytes and SRAM4 15480 bytes.
This is not a hardware receipt; no flash or replacement fixture is required.
Private terrain integrity continuation (2026-10-22):
`PS_PackageVerify_BeginTerrainInspection` now selects terrain structural indexing
after the existing verifier acquires its source and owner guard, before any
read submission. It then uses the unchanged incremental payload CRC, whole
package hash and retirement paths. Busy/live jobs are preserved, not restarted.
The ordinary/map entry points still reject role 18; no installed caller selects
the new path. VERIFIED establishes package integrity only, not TCB1 semantics,
Scene/grid compatibility, actor reach or collision coverage.

The native verifier harness runs its twelve ownership/lifecycle scenarios for
both ordinary and terrain containers, including timeout across tick wrap,
executing-read cancellation, source isolation, embedded/staged candidate service,
parked source retention and failed guard release. Additional cases reject
terrain through ordinary/map modes, a changed terrain byte with repaired SHA
but stale CRC, and repaired CRC with stale SHA. The hash adapter checks every
input byte/order and returns Python's SHA-256 digest; this is not testing the
STM32 hash peripheral. Synthetic chunk contents intentionally prove integrity
does not imply terrain semantic validity. Live Begin refusals preserve the
entire owner record. No extra runtime storage is added; HW6 Debug linked sizes
remain RAM 747784, ROM 961136 and SRAM4 15480 bytes (unused opt-in discarded).

Private retained terrain metadata (2026-10-22):
`PS_MapMetadata_BeginTerrain` and `PS_MapMetadata_BeginSceneTerrain` explicitly
select revision-2 binding tables. Existing Begin/BeginScene remain v1-only.
The loader reads the binding from the pinned source, resolves the selected
Scene's exact terrain ID/role/span, then reads only its 64-byte TCB1 header.
Explicit zero means absent; a missing/wrong-role required ID is a failure.
The decoded header and chunk span remain in the metadata owner through its
existing aggregate Borrow/Return lifetime. They are invalidated on CLOSED.

The header must be valid for the exact chunk size, have origin (0,0), and cover
the same pixel extent as the visual map. Extent multiplication uses uint64.
This does not require visual tiles and gameplay cells to have identical sizes;
actor query spacing and reach still need separate admission. No collision cells
are read here, and header validity does not validate unread block padding.
The existing stationary descriptor scratch is enlarged to 64 bytes and reused
sequentially for tile descriptors then terrain header, never by live concurrent
consumers. Scene payload prefixes do not grow by a separate header copy;
metadata owner/result controls do grow and must remain budgeted externally.

Thirteen native terrain cases cover fragmented header reads, explicit absence,
legacy-path refusal, wrong/missing terrain identity, corrupt header, mismatched
origin/extent, cancellation/timeout/source loss during an executing header read,
Scene-loan loss, preserved Scene prefix and borrowed lifetime while parked.
They use a synthetic VERIFIED parent with real broker reads; package-integrity
verification is covered separately above, not claimed as an end-to-end launch.
All 42 existing metadata lifecycle cases still pass. HW6 Debug builds with
RAM 748184 bytes (+400), ROM 963392 bytes and SRAM4 15480 bytes.

Private actor-derived residency budget (2026-10-22):
`PS_InstanceTerrainMemory_PlanActors` accepts borrowed READY terrain metadata,
existing world X/Y bindings and actor descriptors with already-admitted reach.
It checks same-entity integer coordinate bindings and matching cell spacing,
then calculates a position-independent slot bound instead of accepting a guessed
slot count. Each axis needs at most `1 + ceil(2 * radius / block_extent)` blocks,
capped at that axis's block count. Per-actor products are summed and capped at
the whole map's block count using uint64 arithmetic. No map scan or allocation.
This deliberately does not assume actors remain near each other or the camera.

For 8x8-cell blocks, two radius-one actors need at most eight reserved slots,
even on a 769x769-cell map. This is capacity, not eight compulsory reads:
the existing pre-turn planner still clips/deduplicates actual areas and the
resident loader reuses retained blocks. A large admitted radius can require
whole-map residency; if that does not fit the existing arena, planning refuses
without modifying its output. It never silently truncates coverage.

The combined plan still appends after the existing Scene peak and uses explicit
caller-owned scratch. External actor/control/area budgets remain separate.
Tests exhaustively compare bounds at different positions on a partial-edge,
non-square block grid, and cover zero/maximum radius, actor spacing/membership,
absent terrain, aggregate map cap, exact capacity and one-byte-short refusal
across the three existing native Scene layouts. ARM O0 local frames are 40 bytes
for Plan and 120 for PlanActors; these are not whole-thread stack measurements.
These private planner functions are not target-linked; no live allocation grows.

Private graph action-weight primitive (2026-10-22):
`PS_SceneMachines_EventWeight` reuses the existing native/packed Route, Outcome,
Action and flow-edge decoding. It sums sequential nonnegative action bounds and
maximizes every route/outcome/flow alternative without evaluating guards, State
predicates or random weights. Repeated CALLs count repeatedly; converging flow
paths use reverse dynamic programming, not path enumeration or recursion.

An admission-only callback supplies action weights, including a resolved entire
descendant bound for SEND. A resolved zero is distinct from unresolved/failure.
Any unsupported action or uint32 addition overflow refuses with outputs unchanged.
Unlike EventCost, distances are not saturated at the event-count limit of 65.
The callback must account conservatively for every relevant action and may not
execute gameplay. Summed absolute displacement can bound any execution prefix;
this primitive does not model execution order or make a net-displacement claim.

The explicit caller-owned scratch is 1024 bytes, separate from graph and output,
reused sequentially for CALLs. ARM O0 local frames are EventWeight 112, FlowWeight
88 and WeightActions 40 bytes, not whole-thread peak measurements. No resident
scratch allocation or runtime dispatch path is added. Native tests cover packed
and native routes, alternatives, repeated CALLs, unresolved alternatives, resolved
zero, ignored events, and overflow both inside flows and between calls.

This is only the graph-walking component: actor binding/remapping, absolute writes
and teleports, whole-chain dependency/bridge solving, and the extra queried-cell
reach still require admission policy and tests. Do not feed an arbitrary callback
weight directly into PlanActors as though it were a proven radius.

Routing scratch correction (2026-10-22): the existing event-cost analyser now
uses an explicit 768-byte, byte-aligned workspace instead of local flow arrays.
RoutingScratchBytes and the combined Scene peak both include it; terrain storage
still starts after that peak and cannot overlap the analysis workspace.
Per-event costs and admission decisions are unchanged. Exact-capacity and odd-
address canaries pass, and a short reservation refuses before touching scratch.
The existing optimized 256-byte per-function stack ceiling is preserved.
HW6 Debug builds: RAM 748184, ROM 963144, SRAM4 15480 bytes. No extra static RAM,
hardware timing claim or newly enabled collision gameplay.

Private complete-chain actor bound (2026-10-22): `PS_TerrainReach_Analyze` now
supplies a specific policy for the action-weight primitive. It requires the
exact immutable materialized tables and successful existing routing admission.
For each actor, it resolves named dependencies without execution, remaps local
instance operands to world bindings, maximizes static/query bridge alternatives,
and includes Scene-wide roots. Costs are per instance/event, not merely shared
behavior/event: identical local operands can map to different actors/properties.
No State, guard, facing, current position or camera position prunes a path.

Relevant coordinate ADD contributes absolute displacement divided by that axis's
cell spacing. Non-cell-aligned motion and coordinate SET refuse this relative
coverage proof. SET/ADD on unrelated fields contributes zero. Summing absolute
motion bounds every intermediate position even with opposite-direction movement
and queued descendants. The maximum complete-root bound is multiplied by the
admitted initial-root capacity, then increased by one for any adjacent-cell
query. Callers must not batch more roots than that capacity before resolution.
Overflow or unresolved dependencies refuse with the output radius unchanged.
This is conservative coverage, not a prediction of movement or elapsed time.

Scratch requires one uint32 per Scene machine/event and per instance/event,
plus the separate 1024-byte action-weight workspace. Entries checks element/byte
overflow; surrounding Scene sizing must budget both disjoint allocations before
use. The solver makes bounded resolving passes, with no recursion or live bank
reads. ARM O0 local frames range from 32 to 168 bytes; this is not an installed
whole-thread budget. No new source is target-linked or static device RAM added.

Native proof tests cover chains, actor-specific remaps, static/empty/multiple
query targets, flow calls and alternatives, Scene-wide roots, root batches,
short scratch, canaries, SET/fractional motion, invalid remaps, cycles and extreme
signed arithmetic. The coordinate-remap fixtures are synthetic proof-unit inputs;
they do NOT claim that the current instance materializer permits coordinate
property slots or relax single-writer admission. Existing materializer/routing
restrictions remain authoritative. No installed package admission is claimed.

Private proof-derived arena suffix (2026-10-22): `PS_TerrainAdmission_Plan`
accepts the complete prior Scene peak, materialized/routing-admitted tables,
matching terrain/world bindings and a caller-admitted actor query list. There is
no radius input. It derives every radius with TerrainReach, sums the corresponding
position-independent block bounds (capped at map blocks), and calls the existing
terrain memory planner. This is a private preparation seam, not installed launch.

The append-only order is derived actor records, per-turn areas, uint32 proof costs,
1024-byte flow scratch, then terrain resident controls/readers/buffers. All offsets
are Scene-base-relative, aligned and capacity checked. Nothing overlaps the prior
Scene peak, including its routing scratch. Areas and proof workspaces are not
reclaimed after admission. External Scene/loader/TerrainTurn owner controls and
the small plan/request controls remain separately budgeted by the caller.

Preparation exclusively owns an unpublished aligned arena. It writes only the
derived actor/proof suffix; the prior Scene prefix, area region and terrain cache
remain untouched. On any refusal the suffix is disposable and the output receipt
is unchanged; a caller must not reuse an old receipt or partial derived actors.
On success the derived actor array can later be supplied to TerrainTurn under
the same arena lifetime. Reserving the existing terrain cache does not overwrite
it. No source loan, terrain reservation, live bank or peripheral action occurs
inside this planner.

Tests check exact capacity, one byte short at cache/proof boundaries, alignment,
disjoint offsets, preserved prefix/areas/cache, unchanged output after a later
actor's failed proof, overflow-sized actor lists, and derived actors surviving
real TerrainMemory Reserve/Release. ARM O0 local frames are Plan 184, Append 136
and Separate 32 bytes, not whole-thread peak measurements. Existing synthetic
proof fixtures retain the restrictions above; this is not an installed Scene
loader test. The new helper is not target-linked and adds no device static RAM.

Private actor-list wire seam (2026-10-22): `terrain_actors.py` and
`PS_TerrainActors_Decode` encode/admit Scene-local TAC1 operands. This is not a
new package chunk, installed export revision, or graph opcode. The 24-byte LE
header is magic TAC1, revision 1, total bytes, nonzero record count, stride 16,
reserved zero. Each record contains four u32 values: existing world X binding,
Y binding, cell width and cell height. No authored radius is serialized.

Conditional occupancy extension (2026-10-23): TAC1 revision 2 retains the
24-byte header and uses 24-byte records. Two additional u32 fields are
`solid_binding_plus_one` and `solid_value`. Zero/zero means always solid;
otherwise the first field is an existing Boolean world-property binding plus
one, and equality is exactly 0 or 1. The property may belong to another entity;
this is read access, not a second writer. Revision 1 remains unconditional.
Invalid bindings, non-Boolean properties, equality outside 0/1, and a nonzero
equality without a binding are rejected before publishing decoded metadata.

The occupancy predicate reads this condition from the same prospective world
journal as positions, including earlier writes in the current transaction.
False conditions exclude only blocking, not rendering, interaction or the
actor's ability to move. Terrain checks and single-writer ownership are unchanged.
Conditions do not trigger storage IO. Actor/query storage grows by eight bytes
per descriptor and is accounted for by the existing sizeof-based Scene plans;
there is no new static pool or heap allocation. The dungeon recipe keeps the
chest solid and makes the door solid exactly while chest.Opened is false.

Records are strictly ordered by entity ordinal derived from the existing
admitted world bindings. The compiler's entity field only determines ordering;
firmware independently checks same-entity integer X/Y membership and matching
terrain spacing through TerrainQuery_Admit. Duplicate/unordered actors refuse.
The compiler also refuses coordinate aliases. These checks rely on the existing
unique world-binding admission; they do not introduce competing writers.

The caller provides immutable same-Scene/source bindings and terrain, plus
disjoint aligned unpublished output storage. Decode checks every record before
writing any output, preserving the whole destination and count on refusal.
The decoded query array must be budgeted and retained with its Scene borrowers;
the codec neither allocates storage nor acquires a loan. There are no live-world
reads. A valid list does not yet prove graph-wide completeness: future collision
operand admission must require every query to reference this list. Do not treat
the compiler-only entity field or successful decoding as source authentication.

Python/native tests cover round trips, canonical ordering, truncated/extra data,
revision/stride/reserved/count errors, capacity, late-record refusal, duplicates,
mixed entities, wrong binding types/fields and spacing. The helper is not target-linked.

Private decoded-list storage (2026-10-22): TerrainActors_PlanStorage appends an
aligned retained query array after the supplied COMPLETE prior Scene peak.
It checks header/size arithmetic, not actor semantics. DecodeStorage rederives
the exact plan, rejects a misaligned base or serialized input overlapping the
destination, and performs full two-pass semantic decoding. Output descriptors
and arena remain unchanged on refusal. Caller-owned controls and other inputs
must remain disjoint from the destination; same-source association is still a
caller obligation, not inferred by the codec.

The resulting plan.bytes becomes TerrainAdmission_Plan's scene_peak. Therefore
decoded queries precede derived actors, per-turn areas, proof scratch and terrain
cache; no region is reclaimed or overlapped. Native integration verifies that
the metadata prefix and decoded queries survive real reach planning and terrain
cache Reserve/Release. Additional tests cover exact/short capacity, uint32 peak
overflow, modified plans, base alignment, wire overlap and late-record failure.
Current ARM O0 local frames are Header 40, Decode 80, PlanStorage 152 and
DecodeStorage 80 bytes (U32 16, Record 48); these are not whole-thread peaks.
No installed Scene loader or source-loan path has been changed.

Metadata lifetime prerequisite (2026-10-22): MapMetadata_CheckBorrow revalidates
an existing aggregate token without acquiring another loan or changing state.
It requires READY, no pending metadata destination, the job's storage reservation,
and its original parent, then reuses the loader's source/lease/callback-namespace
and Scene-loan identity checks. VERIFIED and PARKED parents remain acceptable.
Refusal preserves the output pointer and loan; cleanup still uses Return after
all dependents retire. Runtime must serialize the check and subsequent use.
This does not authenticate arbitrary actor bytes or admit a collision graph.

Tests exercise the check on loaded ordinary and terrain metadata, including a
Scene arena: stale/reused tokens, source epoch/generation/size, lease fields,
every port callback/context, lost pin, closed/draining parent, changed Scene
source/activation/loan/bank/capacity/address, pending destination and lost storage
reservation. Existing 42 ordinary and 13 terrain loader variants remain passing.
There is no installed caller of this new check yet and no new static device RAM.

Private graph association (2026-10-22): MGW1 revision 3 extends the existing
selected-Scene graph chunk, not the package chunk-role set. Its 56-byte header
keeps v2 fields through instance byte length at offset 40, adds actor byte length
at 44 and a nonzero terrain chunk ID (u64) at 48. Section order remains package
string IDs, logic, presentation, world operands, positions, instance metadata,
then TAC1 actors. Every section contributes to checked exact total length.
Revision 3 requires instance metadata and a nonempty actor payload; v1/v2 bytes
are unchanged when no terrain arguments are supplied to compile_graph.

SplitTerrainMapGraph requires exact map and terrain IDs supplied from the SAME
Scene's validated TMB1 binding. It returns borrowed bounded spans in that graph
image, clearing output on refusal. Ordinary/v1/v2 readers reject v3 explicitly.
The splitter does not validate TAC1 records, ISM1 semantics or graph coverage;
those remain mandatory downstream admission. The compiler checks the TAC1
envelope but likewise does not substitute for semantic admission. Callers must
still establish that the selected graph image belongs to the pinned verified
source: neither matching IDs nor arbitrary caller-supplied bytes authenticate it.

Tests cover Python/native round trip, exact span adjacency, cross-revision
refusal, all truncated lengths, extra bytes, changed header/section lengths,
map/terrain identity including high u32 halves, reserved fields and bad actor
envelopes. Synthetic actor binding indices in this envelope test establish wire
association only, not world membership. No installed preparation path accepts v3 yet.

Verified image transport coverage (2026-10-22): the existing MachineImageLoad
already carries the entire selected graph as opaque metadata. No new transport
or production loader change is needed for the v3 actor section. The native
image-load fixture now exercises twelve v3 cases alongside existing v2 and
ordinary cases: capacity/type refusal, read failure, cancellation/timeout/parent
close, successful loading and retained-source ownership transfer. Tail-specific
cases cancel a read whose destination actually intersects actor bytes, including
a read crossing the actor-section boundary; later metadata reads cannot satisfy
that assertion. Pending destination ownership remains held until retirement.

Successful views match the package graph bytes, and the extracted TAC1 tail is
checked byte-for-byte, including after retained transfer and retirement of the
loading controls. Existing tests invalidate the simulated source bytes before
reinspection, proving the retained view uses its metadata arena rather than the
old container. The synthetic package deliberately lacks a complete playable
terrain Scene; this is transport/lifetime evidence, not terrain binding semantic
admission, collision coverage, rendering or hardware validation. Existing
ordinary playback continues to reject the extended graph.

Private semantic preparation (2026-10-22): TerrainScene_Prepare now joins the
revision-3 image decoder to existing world-operand decoding, Scene logic and
presentation validation, instance Scene layout, world-position checks, instance
materialization and mixed routing proof. It then decodes TAC1 against those exact
world bindings and the admitted terrain spacing, rejects actor entities outside
the map, and runs TerrainAdmission to derive reach and cache capacity. All wire
image spans and map metadata must occupy the immutable caller-supplied prefix.
Queries follow the complete instance peak; terrain proof/cache follow queries.

The caller owns a stationary ps_terrain_scene_prepare_t and candidate outside
the arena/thread stack. This explicitly budgets plans, decoded descriptors,
tables and proof controls instead of overlapping planning workspaces. A ready
control refuses reuse. Failure clears the control and candidate; the prefix is
unchanged and any written suffix is disposable. Success retains pointers into
the metadata/arena and candidate, all of which must outlive their borrowers.
No runtime banks, initial-state evaluation, entry actions, output publication,
source acquisitions, terrain reservations or I/O occur. The new helper is not
target-linked. Its ARM O0 local frame is 200 bytes (Within 32), not a complete
Runtime call-path stack measurement.

Tests use three real compiled Scene/shared-instance variants, extended to v3
with an actor selected from their existing X/Y bindings. They cover successful
materialization/routing/reach preparation, exact capacity, one byte short,
ready-control reuse refusal, invalid actor membership/spacing, absent terrain,
wrong identity and malformed presentation/instance payloads. Metadata prefixes
survive success/refusal. Terrain header inputs are seeded at the already-admitted
metadata boundary; these tests are NOT end-to-end installed terrain validation.
The separate image-transport tests remain the source-loading evidence.

Private owner association (2026-10-22): TerrainScene_BindOwner now constructs the
preparation request from a READY image loader, the matching validated catalog,
an existing metadata aggregate borrow and an ACCEPTED Scene transfer. It checks
the exact parent, source identity, selected Scene, all six catalog/image slots,
chunk roles/sizes, image spans before the metadata prefix, saved Scene-loan
identity and terrain chunk reference. The terrain ID comes from the retained
verified index, not a separately supplied caller ID. CheckBorrow revalidates the
metadata source lease and callback namespace. No pending read is accepted.
VERIFIED and PARKED pinned parents are supported without callbacks or I/O.

This is a private association step, not installed admission or authentication of
fabricated owner structs. The host must retain genuine loader/catalog/transfer
results and serialize binding plus preparation against their mutation. Media
cue count still requires same-source media validation. The stationary output
contains its own image view; its request points into that output, so it cannot
be copied while live. Refusal preserves output and payload; a live output refuses
rebinding. All derived consumers must retire before clearing it or returning
either encompassing loan. The lower-level semantic preparer's association
precondition is unchanged; this helper supplies that boundary for future callers.

Native tests link the real metadata borrow checker against seeded completed
owners: 42 matching, parked, stale-token, source/namespace/lease, Scene, loan,
pending-read, span/role/size and optional-media cases. This does not replace the
separate real transport and semantic-preparation tests. ARM O0 local frames are
256 bytes for BindOwner, 32 for Loan and 24 for Source; this is not whole-thread
stack admission. The module is not target-linked and no installed caller changes.

Private Scene companion (2026-10-22): TerrainSceneSession joins owner binding,
semantic preparation and TerrainTurn cache reservation. Its explicit stationary
control contains the binding, preparation and turn controls outside the arena
and thread stack; no overlapping planning scratch or new heap is introduced.
The turn receives the proven actor/radius array, areas and cache plan directly
from semantic preparation. No caller-supplied radius or extra cache sizing is
substituted. Failed preparation retains neither companion reservation nor
borrowed preparation views; an already live companion refuses reuse.

Before a turn, the companion revalidates the existing aggregate metadata borrow
and accepted Scene loan, then requires the world's exact prepared binding table
and count. TerrainTurn_Begin retains its existing zero-write transaction check
and plans coverage without consuming an event. Runtime must drive TerrainTurn_Step
to success before dispatch, use RAM-only Ahead during logic, and End only after
Resolve/Abort. This connection does not initialize a world bank or execute entry
actions; those remain the fresh-Scene admission layer's work.

Close invalidates terrain reads; owner events drive draining. Release refuses
pending terrain buffers or a retained world transaction, then clears borrowed
preparation views while preserving memory-token history. It never returns the
metadata borrow or Scene loan itself. All external candidate/output consumers
must retire first. There is no installed caller or target linkage yet.

The three compiled Scene variants now exercise binding through cache reservation
and pre-turn Begin with a test-initialized world. They cover stale metadata,
returned Scene loans, wrong binding tables/counts, live reuse refusal, refusal
to release during a world transaction, cancellation/draining, semantic failure
cleanup, repeated reservation token history and prefix preservation. Completed
transport owners are seeded, and no terrain IO is performed in these connection
tests; existing terrain-turn/resident tests cover reads and synchronous queries.
These are not playable-package, initial-state or physical STOP2 tests.

Private fresh initialization (2026-10-22): TerrainSceneSession_Initialize reuses
MachineWorld_InitializeStorage, StartStatesWorld, WorldPosition_Build and
InstanceScene_Bind against the already prepared tables and arena plan. The
temporary world-chain/access controls are explicit companion members, not
nested stack locals. Every initialization result releases that temporary world
reservation. No entry action, terrain read, display work or publication runs.
The ARM O0 initializer local frame is 96 bytes, not a whole-call-path budget.

Without an activation root, initialization validates/builds the initial visual
projection and sets initial_projection. With a pending activation root, it leaves
the program empty and initial_projection false: the existing activation
transaction must run before its resulting output can be admitted. Neither flag
proves loaded assets, physical output or complete executable admission. World,
runtime and instance banks are initialized only on fresh entry, never Resume.
Once initialized, pre-turn Begin requires that same world's bank as well as the
exact prepared bindings. Release refuses a loaded map owner, retained runtime
Scene reference or busy dispatch workspace; normal MapScene retirement and
runtime clearing must precede it. The candidate remains externally owned.

Three compiled Scene variants cover ordinary projection, deferred activation,
stale metadata, repeat initialization refusal, unavailable instance scratch,
temporary-reservation cleanup and retirement ordering. The unavailable-scratch
case is a deliberate test injection after semantic preparation,
not claims that malformed packages reach this stage through normal admission.
The failed destination runtime/program is cleared; the prepared metadata and
terrain companion remain available for orderly cleanup. This remains private.

Private activation/output handoff (2026-10-22): StageActivation requires the
existing terrain turn to be READY, revalidates the metadata borrow and accepted
Scene loan, and delegates to InstanceScene_Activate using the already reserved
world chain. Readiness refusals consume no activation. PENDING is the existing
dispatcher transaction with attached world/instance journals and projected
program, not a second activation engine. Terrain stays retained through output
preparation and resolution. Rejected activation is consumed, never replayed.

MachineMapJob_BeginStagedEntry accepts that transaction in the configured job's
own pending/world-stage records. It checks the retained workspace (busy=2),
origin identity, Scene/program, attached journals and preflight configuration;
it never stages another root. Its parent must be PARKED and there must be no
current viewport or live frame admission. Refusals leave the transaction for
caller rejection/cleanup. Accepted work uses the existing begin/take/resolve/
retire callbacks and StepEntry, including sticky cancellation and delayed
retirement. Existing BeginEntry and installed callers are unchanged.

The compiled Scene variants cover readiness and stale-borrow refusal, one-time
activation, duplicate staging, wrong Scene/token, delayed output completion,
cancellation, commit/reject and retirement. These connection tests seed the
completed terrain-residency boundary (their graphs contain no terrain guards)
and stub the output port, while using real activation/dispatcher/entry-driver
code. They do not prove asset IO or physical output. Existing terrain-turn and
map-output tests separately exercise those backend paths. Full source-loaded
terrain-to-output integration and executable collision operands remain pending.

Collision operand integration review (2026-10-22): the existing evaluator is
the execution path, not a new collision decision engine. Both route guards
and decision-tree WORLD predicates obtain synchronous values through world
access. An access failure rejects evaluation; it must not be translated into
an ordinary false predicate (which could select an unsafe fallback branch).

The current binding contract is storage-only. MachineWorldChain_Access
requires graph binding count/types/writers to match the journal bindings.
InstanceAccess maps each behavior-local binding to an existing global storage
binding, and InstanceScene_Dispatch rebuilds those accesses before execution.
Consequently, appending synthetic collision booleans to the storage bindings,
or wrapping only the outer Scene access, is not a valid integration. WOP1
also admits only its existing stored fields. Preserve those contracts for
existing packages rather than assigning a fake writable property to a query.

The next private native slice must prove the predicate connection before a
wire/export change:

- Keep terrain queries read-only and explicitly distinguished from stored
  world operands. Reuse the existing comparison/branch evaluator and existing
  transaction resolution; no new game-rule scheduler or cached collision
  boolean that becomes stale after a staged move.
- Resolve each query's actor coordinates through the actual Scene or
  behavior-instance operand mapping. Match the resolved X/Y and grid spacing
  to a prepared terrain actor; reject missing or mismatched coverage before
  consuming a root. A behavior shared by two enemies must resolve to two
  independent actors, not a single player descriptor.
- Check all admitted query references, including decision-tree predicates,
  activation paths, called flows and every instantiated behavior. Do not infer
  completeness from the one branch selected during a test. Keep the existing
  complete-chain movement reach proof and pre-turn residency requirements.
- During evaluation use TerrainTurn_Ahead against that same reserved chain.
  Earlier staged position changes must be visible. Outside terrain is a normal
  blocked result; missing residency, stale identity or out-of-budget coverage
  is a transaction error, never permission to move and never an IO request.
- Exercise actual guards and decision trees, two remapped instances, staged
  movement, ordinary blocked/clear outcomes and rejection/rollback. Include a
  failed read where the alternative branch would otherwise move the actor.
  Retain terrain through output acceptance/rejection and existing Resolve.

Private predicate actor mapping (2026-10-22): ps_terrain_predicate now carries
local X/Y operands, grid spacing and one cardinal direction. Resolve requires
an explicit local-to-world map and exactly one matching already-admitted terrain
actor. Missing, ambiguous, crossed-coordinate and spacing mismatches refuse
without consuming a root or touching output. Scene-level identity mappings must
also be explicit. This is a private native descriptor, not a stored property or
an authoring/wire contract.

Read uses that mapping and TerrainTurn_Ahead on the active reserved chain;
mapping failure poisons the chain and preserves the output. The existing terrain
reader supplies readiness, source identity and reach checks. Native terrain-turn
tests exercise two instance mappings, blocked/clear results, a staged move
changing the result without live movement, stale source, insufficient reach,
not-ready refusal and bad mapping. Queries submit no additional storage reads;
the tests use the real reader/broker with synthetic source completion.

Private evaluator connection (2026-10-22): a native definition's query_count
opts into a separate computed-boolean range after the stored world bindings.
This extends guard operand indexing, not the stored binding array: actions
still cannot address queries and ordinary world access retains its exact
storage schema/count. Query comparisons accept only EQ/NE against zero or one.
Wire decoders clear query_count and WOP1 remains unchanged, so existing packages
cannot request these operands.

StageWorldQueries uses the existing route, comparison and decision-tree
evaluation with an explicit definition-bound query-access context. Missing or
mismatched access refuses before dequeue. A failed read during evaluation is
an error, not a false predicate/fallback; that consumed event is not replayed.
Stage/StageWorld remain wrappers with no query access. The terrain access
adapter validates all supplied descriptors against their explicit instance map
on ready residency, then retains the turn token and reads through TerrainTurn.
The caller still must associate that map with the ordinary world-access map.

The twelve native terrain-turn cases now include actual route and packed-flow
evaluation with two independently remapped actors, blocked/clear outcomes,
missing access preserving the queued event, and stale terrain refusing rather
than executing the fallback. Invalid query indices/comparisons and attempted
query writes are rejected. Stages are aborted without changing live state;
these tests do not prove full dispatcher/output rollback or installed routing.
Graph-wide reference completeness, retained per-instance context budgeting and
end-to-end terrain/output integration remain next work.

Fourteen targeted regression tests passed (terrain turn, flowcharts, world
operands, instance routing and Scene sizing). ARM definition size is 1736 bytes
(formerly 1728); banks/stages remain 1032/1056 bytes. Debug build uses 748200
bytes RAM, 963880 bytes ROM and 15480 bytes SRAM4: +16/+408/0 versus the previous
build. No hardware qualification or flash/install request for this private step.

Private instance query delivery (2026-10-22): each admitted receiver may now
borrow an explicit query-access descriptor outside the shared evaluator scratch.
ReceiverChain validates required definition/count/read access for every receiver
before processing its FIFO, including receivers not yet selected. DeliverQueries
passes that receiver's access to StageWorldQueries and retains the existing
instance journal, SEND delivery budget and atomic output Resolve. The ordinary
Deliver wrapper supplies no queries and refuses query-dependent definitions.
A query error poisons instance delivery; earlier successful world and instance
changes cannot commit. No new event loop or independent collision transaction.

The mixed-receiver fixture adds seven cases for each native/packed route
representation: success, output rejection, later query failure after earlier
journaled work, and missing/wrong-definition/wrong-count/missing-read access.
The packed fixture opts into queries only after decoding in the native harness;
it does not establish a wire capability. Query callbacks are deterministic test
ports over the real world journal, not terrain IO. The separate terrain-turn
fixture exercises the real prepared-terrain reader and evaluator. Complete
source-to-terrain-to-mixed-dispatch qualification is still pending.

Receiver records grow by one pointer, already included by the existing
sizeof-based Scene planner. Scene preparation does not yet allocate or construct
terrain query contexts or prove their map matches ordinary instance access.
Those contexts must remain immutable through Resolve and be rebound for each
prepared turn; retirement must release them before their Scene/source owners.
Installed materialization zeroes the optional pointer. No existing package
requests it. Debug build: RAM 748200, ROM 964128, SRAM4 15480 bytes.

Verification: presentation/atomic-dispatch harness, terrain-turn cases and native
Scene layout/ownership checks pass. The separate machine-package regression
harness could not compile: its routing stub and instance preparation link list
are stale. A temporary stub correction was reverted; that harness is not counted
as passing and no unrelated harness repair is bundled with this checkpoint.

Private instance query storage/admission (2026-10-22):
TerrainInstanceQueries_Plan appends per-receiver terrain access contexts and
generic query-access descriptors after a caller-proved complete Scene peak.
It uses checked wide arithmetic, actual type alignment/size and the available
capacity; no new receiver ceiling or overlap reclamation. The returned end must
be included in the enclosing Scene budget before the terrain cache or later
scratch is laid out. Input predicate descriptors and local-to-world maps remain
immutable borrowed metadata, not duplicated graphs or hidden scratch.

Admit validates each receiver's existing single-role graph, exact query count,
ordinary operand-map length and every predicate's mapping to a prepared actor.
Unused predicate descriptors and later receivers are checked too. This closes
descriptor coverage for the supplied instance table, not source association,
Scene-level predicates or the independent complete-chain movement-reach proof.
Prepare validates the entire table and layout before writing the appended
region. Failure preserves prefix, suffix and output. Successful preparation
does not publish receiver pointers, acquire reservations or execute queries:
the contexts have no terrain turn or read callback until Predicate_Access binds
ready residency. Retire all derived users before returning/reusing the loan.

Tests cover exact capacity, overflow, malformed layout, later-receiver missing
coverage, unused invalid predicates, nonempty output refusal and unchanged
prefix/suffix on failure. Prepared contexts bind two independent maps to real
ready terrain and return different blocked/clear results without extra IO.
Thirteen terrain-turn scenarios plus the existing native Scene layout test pass.
ARM O0 local frames: Plan 144, Admit 48, Prepare 88 bytes (not call-chain peaks).
This helper is not yet called by installed or source-loaded Scene preparation;
native descriptor transport, session allocation/binding/publication and retirement
integration remain required. No firmware flash or package installation yet.

Private Scene query lifecycle integration (2026-10-23): TerrainScene_Prepare
now includes per-receiver query storage after the actor records and before
reach-analysis/terrain-cache storage. No scratch or cache regions overlap.
TerrainSceneSession_ConfigureQueries attaches immutable native descriptors to
the actual materialized receiver operand maps before initialization; it does
not modify graphs or invent missing serialized query counts. All descriptors
are checked against the derived actor list. Initialize defaults to an empty
query table only when every receiver definition declares zero queries.

StageActivation and the ordinary Dispatch entry both require current source
ownership, ready terrain and an untouched reserved world chain, then bind all
receiver query contexts before consuming a root. A malformed later receiver
cannot partially publish earlier receivers. Existing instance/world journals
and output Resolve still govern commit/rollback. End refuses outstanding world
or workspace reservations, then invalidates executable query references while
retaining descriptors and cache for reuse. Output borrowers must retire before
End. Close invalidates terrain reads without rewriting borrowed contexts;
Release clears contexts only after runtime/output consumers have retired.

Focused tests cover real prepared-terrain reads through allocated receiver
contexts, all-or-nothing binding, non-ready refusal, unbind/rebind and stale
access refusal. Source-loaded Scene tests cover memory placement, initialization,
activation and ordinary queued-root readiness, output acceptance/rejection and
retirement. Their residency boundary is seeded and their serialized graphs have
no terrain guards; they do NOT yet prove a collision egg end to end. ARM O0
local frames remain below 256 bytes for the changed helpers, not a whole-thread
stack proof. Query descriptor wire/export transport and installed integration
remain the next work; installed eggs and power policy are unchanged.

Private collision operand transport (2026-10-23): WOP1 revision 2 extends the
header from 32 to 36 bytes with a uint32 query count at offset 32. Existing
binding (16), guard (12) and action (12) records follow, then 24-byte query
records: local X, local Y, cell width, cell height (uint32), cardinal dx/dy
(int32). Query guard indices are binding_count + query_index; only EQ/NE against
0/1 are accepted. Queries are never mutable bindings or action destinations.
Coordinates must reference distinct integer operands; actual actor identity,
grid spacing, source and complete-chain coverage remain Scene admission checks.

The explicit host compile_query_operands/decode_query_operands and firmware
TerrainOperands_Plan/Decode paths agree on that layout. Ordinary WOP functions
remain revision-1-only. All records, including unused queries, are validated
before decoded arrays are written into the explicitly planned Scene suffix.
DecodeWorldQueries receives the admitted count before existing graph validation;
ordinary DecodeWorld supplies zero and rejects query-dependent graphs. No
query count is inferred from a guard's numeric index.

Tests transport Python-produced operand bytes into the real C decoder and
packed SMW graph evaluator, verify true/false branches and missing-access
refusal, and reject truncation, malformed records, query writes, insufficient
capacity and altered plans without partial decoded output. Existing WOP and
Scene layout/lifetime tests pass. ARM O0 local frames are capped by the test at
256 bytes (largest 232), not a whole-call-chain guarantee. This is the operand
codec boundary, not a completed egg export route: instance metadata admission,
per-instance coordinate mappings, Scene attachment and installed routing must
explicitly adopt it before a collision egg can run. Public schema/export and
existing installed packages remain unchanged.

Shared collision metadata integration (2026-10-23): the explicit ISM1 revision-2
path now carries query-bearing shared behavior operands and per-instance own-X/Y
maps through terrain Scene planning and materialization. The private MGW1 terrain
compiler accepts this metadata only with explicit actor bytes and terrain ID;
ordinary instance/graph admission remains unchanged. Scene preparation checks all
descriptors against the derived actors before readiness. Session initialization
uses those retained descriptors automatically, then the existing per-turn binding
requires prepared terrain before dispatch. See [[Shared_Instance_Metadata_Layout]].

The native integrated fixture carries one shared query behavior into two
independent instances, prepares the actual terrain Scene and initializes its
session; mismatched actor spacing is rejected before readiness. This closes the
metadata-to-Scene attachment gap, not the installed lifecycle gap. Next is routing
installed verification/playback through this terrain-aware owner and producing
the collision hardware fixture. No new flashing/install instructions apply yet.

Terrain-aware inspection (2026-10-23): the existing map Scene checker now has an
explicit caller-owned terrain scratch option. It uses the same preparation and
fresh-bank initialization as the runtime session, but does not activate entry
actions, reserve a collision cache or start terrain reads. Required terrain and
the terrain graph revision must agree. The opt-in metadata loader also accepts
ordinary revision-1 map bindings; malformed revision-2 bindings never fall back.

Inspection sizes the future Scene including actor, query and terrain working-set
storage. A larger graphics allowance does not relocate the decoded tables still
being inspected. Failed capacity checks produce no budget receipt; retirement
drains borrowers before clearing scratch. Native coverage includes query-bearing
shared instances, larger graphics budgets and ordinary metadata compatibility.
Installed callers still leave this option disabled until the matching playback
session and retirement lifecycle are connected. This is not collision hardware
admission and does not change the current map egg or its controls.

Preparation arguments now live in the inspector's explicitly owned scratch and
are cleared on retirement. Existing exact-Debug stack ceilings are unchanged:
the measured sizing path is 3664 bytes and metadata revalidation is 4024 bytes,
before the separately accounted context/library overhead. These are selected
paths, not whole-thread or terrain-playback admission. FW0 Debug builds at
RAM 748256 B, ROM 980472 B and SRAM4 15480 B.

Retained terrain host bridge (2026-10-23): optional startup session controls now
connect checked Scene budgets to the installed host's retained loader. Runtime
obtains the real accepted transfer through `PS_HW6_MachineMemory_Transfer`, which
checks request, source, activation, bank, loan, capacity and address under the
existing owner lock. The witness does not acquire or prolong a loan. The map
reservation uses the Scene activation; the package activation remains separate.
No fabricated transfer record is used to satisfy terrain owner association.

The loader uses terrain-aware metadata only when explicit session controls are
supplied, prepares the query-bearing Scene and requires its bytes/peak/alignment
to match inspection before initialization. Cancellation retires output, world
and instance consumers, drains/releases the terrain session, and only then
returns metadata and closes the image. A mismatched budget retains ownership for
that cancellation path. No new static terrain session allocation is enabled.

At this checkpoint the bridge did not enable collision gameplay: terrain
output/preflight was explicitly refused pending the prepared-turn adapter below.
Existing Runtime launch selectors still supply no terrain session. Native tests
exercise the production retained-host adapter with completed-loader inputs,
budget disagreement, stale transfer refusal and cleanup; these are not a full
terrain container install or a hardware result. Next is the prepared-turn output
adapter, then enabling the complete route and building the collision fixture.

Pre-dispatch playback continuation (2026-10-23): playback now supports an
optional `prepare_stage` callback before synchronous event staging. A queued
root remains untouched while this callback waits for owner completion; the
existing PREPARING timeout covers both this wait and subsequent output work,
without restarting at their boundary. A separate `stage_preparing` flag and
`stage_runnable` callback distinguish data preparation from output preparation.
New roots, pause and time advancement remain blocked at this owned boundary.
Successful preparation passes directly to the existing synchronous `stage`
callback, which remains responsible for the complete transaction and cleanup
on non-PENDING results. No I/O is permitted inside that synchronous callback.

Cancellation is sticky through the pre-dispatch drain, including a successful
completion racing with cancellation. Terminal failure/cancellation leaves the
root queued for host retirement and never starts output. The callback contract
requires all private borrowers to be drained before terminal failure; pending
output tokens are not reused as pre-dispatch operation identities. Initial
projection and republish bypass this hook. Ordinary configurations have no hook
and retain their previous behavior.

Native coverage runs real playback and map staging/output with simulated
pre-dispatch completion: delayed/immediate success, delayed/immediate failure,
and cancellation while pending. It checks unchanged root/bank/workspace during
the wait, refusal of another input/pause, and normal output retirement after
success. The production event wait selector is also exercised for owner wait,
ready continuation and deadline expiry. These tests do not execute terrain I/O
through the new hook. At this checkpoint the terrain session adapter and initial
activation still needed that connection. FW0 Debug
build: RAM 748296 B, ROM 991504 B, SRAM4 15480 B. No new hardware test is requested
or claimed for this checkpoint.

Terrain map-job integration (2026-10-23): an explicitly supplied retained terrain
session now drives both initial activation and the playback pre-dispatch hook.
The coordinator reserves the existing world transaction, resumes the retained
reader, prepares collision coverage and parks the reader before synchronous
decision logic. Initial activation is consumed only after coverage is ready;
queued events remain queued during loading. Local-time input for asynchronous
activation is copied, not borrowed across continuations. Loading and output use
one budget rather than restarting the deadline at their boundary.

Collision coverage survives transaction resolution until output borrowers retire.
Cancellation, read failure and timeout abort the world reservation and drain
outstanding reads before reporting terminal failure; the host still owns final
session/metadata release. Uncertain reader parking quarantines ownership instead
of returning storage. Ordinary map configurations retain their no-terrain path.
The host passes the admitted world-write capacity and optional session into the
coordinator; it no longer unconditionally refuses terrain output/preflight.

Native coverage exercises the real terrain loader, activation, dispatch and
retirement with delayed simulated flash completions and synthetic downstream
output receipts. It checks cancellation during a read and output, read failure,
timeout, retained coverage through retirement and warm reuse without another
read, including a query-bearing graph. This is not a complete installed terrain
container or physical display/STOP2 test. Existing Runtime launch selectors still
supply no terrain session: enabling that complete route and the collision fixture
remains the next integration. FW0 Debug builds at RAM 748336 B, ROM 1000104 B,
SRAM4 15480 B. No flash/install is requested for this checkpoint.
The existing exact-Debug dispatch caller chain grows from 1072 to 1080 bytes;
its recorded ceiling accounts for those eight bytes while overall path ceilings
remain unchanged. This selected-path audit is not whole-thread terrain stack
admission; the complete installed route still requires that accounting.

Admission storage must be counted in the existing explicit Scene plan, not
added as hidden stack or shared scratch.
Dynamic occupancy and enemy contact remain separate predicates; terrain alone
does not implement either. Installed routing and WOP1 are unchanged by this
review.

Next enforce graph
reference completeness when collision operands are integrated. The
older PlanActors remains a lower-level explicit-radius helper; installed callers
have not switched. Absolute destinations need separately defined coverage before support.
Installed terrain routing, collision guards and the playable dungeon fixture
remain disabled. No hardware test yet.

### Agreed gameplay scope

- One map-backed STATE_SCENE, REACTIVE execution, static background tiles and
  objects for player, enemy, chest and exit door. No animated-tile requirement.
- Grid-cell collision only. No pixel masks, arbitrary collision shapes,
  physics, diagonal movement or pathfinding in this slice.
- Player world position and camera position are independent. Camera limits
  must not prevent the player reaching valid cells at any map edge.
- A facing-aware interaction opens a chest and grants a key. The door requires
  the key; entering the unlocked exit wins. These are authored game rules.
- Successful player movement or successful interaction gives the enemy one
  turn. Blocked movement does not. Facing may change on a blocked move.
- The enemy takes at most one cardinal step toward the player per turn;
  player/enemy contact loses. No free-running enemy timer or awake game loop.

Fixture defaults, not Engine policy: empty interactions and unsuccessful
locked-door attempts consume no turn; already-open chest interaction is a
no-op. Use horizontal-first pursuit when both axes differ, otherwise vertical;
if that chosen step is blocked, the enemy waits and its turn ends. No alternate
route search or retries. A winning exit is terminal and does not grant an
additional enemy turn. These choices are authored and can later be changed.

### Existing mechanisms and actual gaps

Inspection at `552467a` establishes:

| Mechanism | Current implementation / next work |
| --- | --- |
| Separate player/camera coordinates | `ps_machine_world.h` has independent camera and entity fields. No new storage concept is required. |
| Current centred movement | `build_map_interaction_fixture.py` adds the same delta to actor and camera and guards against camera limits. This is fixture logic, not a renderer restriction. |
| World operations | `world_logic_source.py::operand` accepts literal SET/ADD and comparisons against literals. It does not yet expose reference-to-reference comparisons or a generic camera-follow expression. |
| Transactional state | `PS_MachineWorldChain_Read` sees earlier staged writes; the existing dispatcher stages world and instance changes and resolves them with output acceptance. Preserve this machinery. |
| Interaction | Existing InteractAhead selects a stationary eligible instance and delivers its named event. `world_cell_query.py` rejects writable target positions to preserve its overlap proof. |
| Collision | TMW1 stores tile IDs in streamed cell blocks, not a gameplay passability query. Map/layer/entity primitive properties are not a compiled per-cell collision field. Add explicit terrain semantics and checked query access. |
| Enemy movement | Mutable entity positions exist. Dynamic occupancy and comparison of enemy/player coordinates need reusable admission, evaluation and authoring support. Do not expand the stationary interaction query silently. |
| Turn delivery | Reuse bounded named-event delivery and single-writer ownership; prove ordering and event-budget bounds for the new graph. No new scheduler/thread. |

Rendering data alone does not identify a wall.

### Camera-follow contract

Keep movement eligibility in world-cell coordinates. Each actor occupies one
logical cell; sprite dimensions and viewport clipping do not define collision.
The grid origin, spacing and sprite anchor must be explicit authored data, not
hardcoded from the pet image. The first fixture can align its collision grid
with map tiles; do not make that a permanent Engine restriction.

After an accepted player move, derive camera position from the prospective
player anchor and the authored viewport anchor, clamped independently on each
axis to `[0, max(0, map_extent - viewport_extent)]`. Near edges the camera stops
and the player continues moving on screen. Smaller-than-viewport maps pin the
camera to zero. HUD objects remain screen-space. Camera updates and player
updates share the existing output transaction; rejected preparation changes
neither. Do not add an unconditional camera policy to Platform or rendering.

First test this on the existing interaction fixture. A finite piecewise authored
follow policy may use existing guards/actions; inspect that lowering before
adding an opcode. A general follow operation, if necessary, must be typed,
writer-checked and mirrored in preview, not implemented as a fixture-ID branch.

### Collision data and ownership

Separate immutable terrain blocking from mutable entity occupancy. Prefer an
explicit authored collision layer/field compiled to compact block-addressable
data, independent of visible tile appearance. Exact source/wire revision and
packing are the next codec design step, not settled by this note. Do not
represent every wall as an instance, a variable, or a coordinate-specific route.

Dynamic blockers use admitted entity position bindings plus a bool property
such as BlocksMovement. The name has no firmware meaning. A door behavior can
change its own property; other machines request that behavior through events.
The movement query excludes the moving entity itself and observes prospective
writes in the same transaction. Multiple blockers in one cell still mean blocked;
this is not permission for overlapping eligible interaction targets.

Terrain blocking, ordinary occupancy and hostile contact must remain distinct
query information. Otherwise a generic occupied-cell refusal would prevent the
authored player/enemy contact loss from ever occurring. Check contact before
committing a move into the other actor; terminal loss need not publish overlap.

Queries are independent of camera visibility. Resident mutable actor state must
not be evicted with graphics. Missing collision blocks cause an explicit bounded
Storage preparation before turn evaluation, never an I/O call inside a synchronous
guard and never “missing means walkable.” Prepare all required prospective query
cells before the turn; do not suspend/replay decision-tree execution. Source/activation
identity, cancellation, deadlines and read-buffer lifetime follow existing rules.
Do not restore a whole-map RAM requirement or introduce an arbitrary map-size cap.

### One logical turn, existing transaction boundary

Use an authored Turn controller, movement owner, inventory/key owner and object
behaviors with explicit writer assignments. Names are explanatory, not reserved
machine IDs. A chest requests a key award; it does not bypass inventory ownership.
Only an accepted action emits the event advancing the turn. Event delivery or
query success alone is not a successful interaction or committed movement.

The first slice stages player action then enemy response in one bounded event
chain. Enemy queries see the prospective player position. Commit turn state,
actor positions, object changes and final presentation together through existing
Resolve; preparation failure/cancellation must not spend a turn or award a key.
This supplies ordered gameplay, not a promise of separate visible animation
beats. Intermediate movement animations would require a separately designed
bounded presentation sequence, not sleeps or polling in the game evaluator.

Do not create a cyclic player-turn/enemy-turn event graph. One external action
drives a finite chain that settles back to awaiting input; terminal states
suppress further gameplay. The enemy emits no new player action. Shell Resume
and STOP2 retain committed state and never replay a turn.

### Delivery order and checks

1. Decouple movement/camera in the fixture; native and hardware checks cover
   all map edges/corners, blocked Facing changes, camera reversal and Resume.
2. Add collision source/codec, bounded block loading, query semantics and
   preview parity. Cover map bounds, tile/block boundaries, offscreen queries,
   dynamic blockers, self exclusion, malformed data and cancellation rollback.
3. Integrate chest/key/door with successful-interaction signalling. Check no
   repeated key award, locked refusal, opening/unblocking, empty interaction
   and terminal exit. Keep non-map egg regression coverage.
4. Add only the reference comparisons/query bindings needed for authored
   enemy pursuit and contact. Test exactly one enemy response per accepted
   action, zero for blocked movement, blocked enemy wait, turn ordering and
   all transaction refusal paths. No coordinate enumeration workaround.
5. Publish a small playable dungeon fixture and current Studio contracts,
   clearly separating implemented capabilities from future authoring ideas.
   Install/reset without GDB routing. Verify shell retention, STOP2, stack/RAM
   budgets and measured event-to-display/return-to-sleep cost. The 250 ms work
   objective remains a measurement target, not a guarantee from native tests.

No clock, sleep, driver, allocator or filesystem ownership change is authorized
by this slice. Runtime owns bounded gameplay evaluation; Storage owns reads;
Display owns publication. Extend existing contracts rather than create a second
game runtime. Menus, additional content and sophisticated enemy policies follow
only after this end-to-end slice is usable.

## Earlier implementation history

Earlier status (2026-10-20): API88 exposes authoring-only world and shared-instance
source; public executable map capability/export remains disabled. See
[[World_Property_Authoring_API87]] and [[Shared_Instance_Authoring_API88]].
The private FW0 installed route now executes
checked TMW1/TTB1 packages through real Storage, Runtime and Display ownership.
The scrolling-map fixture has hardware acceptance for movement, edges, camera
home, shell Resume retaining camera position and return to STOP2. A scoped Debug
compositor optimization has a measured approximately 170 ms wake-to-software-
transfer result for one resident movement capture, not a worst-case guarantee.
See the dated checkpoints at the end for evidence and limitations.

The private property fixture now has hardware acceptance for two world-positioned
objects with independently controlled properties, camera scrolling, shell Resume
and return to STOP2. Facing-aware interaction now joins the private mixed
Scene/instance transaction in native tests, but is not an executable authored
action or an installed package capability.
The next functional milestone is shared authored behavior with independent
instance state, demonstrated by two interactable chests. Follow the agreed plan
immediately below. Historical checkpoints retain their original implementation
status; they must not override this summary or grant public Studio capabilities.

## Agreed direction: shared behavior, independent instances (2026-10-20)

### Authoring model

Design a behavior once and assign it to multiple objects. Each instance supplies
its own typed properties and retains its own behavior state. Shared definition
does NOT mean shared current state: opening chest 3 must not open chest 4.
Do not require authors to copy a graph for every placed object or silently
allocate one existing Scene-machine slot for every instance.

The beginner-facing action is **Interact ahead**. It resolves the eligible
instance in the adjacent grid cell in the actor's facing direction and delivers
a named **INTERACT** event to that instance's behavior. The receiving behavior
does not need to perform a spatial query:

`CLOSED -- INTERACT --> OPEN`

That transition can use existing admitted actions/presentation mechanisms to
change the instance visual and request effects. It must not hardcode chest
semantics, property names, controls or sound choices in Platform firmware.
An NPC is the same authoring pattern: one shared interaction flow, distinct
per-instance name/text/portrait or dialogue references. These are motivating
examples, not a grant of runtime strings, dialogue execution or new asset types.
Unsupported property types/actions remain explicit errors until implemented.

The movement behavior owns actor movement and Facing. JOY moves/sets facing;
the camera follows; A invokes Interact ahead in the first fixture. Turning and
moving are separate authored decisions, so a game can turn even when movement
is blocked. Direction names should be understandable in authoring; numeric
encoding and exact source syntax remain to be designed, not exposed by this note.

Facing is mandatory, not nearest-object selection. Empty cells are a no-op.
Overlapping eligible interactables are rejected in the build path; ordinary
non-interactable objects may share their cell. The first fixture has stationary
chests. Moving targets and conditional eligibility need a sound overlap policy
before admission; do not silently choose by list order or introduce priorities.

### What exists and what is missing

- Existing: active-Scene world positions/properties, typed bindings, declared
  writers, staged reads/writes, presentation selectors, transactional preparation,
  and shell/STOP retention. The two-property fixture is hardware-qualified.
- Existing privately: shared native behavior evaluation, independent instance
  State journals, instance-relative property access and mixed Scene/instance
  FIFO delivery. Cell-ahead selection now routes to a validated instance within
  that transaction; it does not create a persistent external handle.
- Existing on host: source/compiler/private mixed preview, project persistence
  and validation. Private ISM1 serialization now carries shared graphs and
  numeric instance/routing tables; see [[Shared_Instance_Metadata_Layout]].
- Existing privately: firmware ISM1 layout inspection and component storage
  planning, with native corruption/capacity tests; neither publishes execution.
- Missing: firmware metadata semantic admission, reader/workspace integration
  and installed execution of authored shared behaviors.
- Current named events address Scene machines; `ps_sm_event_t` has no instance
  target. `PS_SM_MACHINE_MAX` is 16. Neither this event format nor that capacity
  should be misrepresented as already providing arbitrary object behaviors.

One-writer ownership remains. Resolve ownership against the target instance and
its declared behavior; interaction sends a request, not permission for the
movement machine to modify another owner's properties. No shared global
"current target" variable may leak between events or instances.

### Implementation order

1. **Reconcile the execution contract before extending the wire format.** Inspect
   the existing Scene-machine/event-chain core and identify the smallest reusable
   execution seam for a shared definition plus instance state. Specify identity,
   target context lifetime, writer resolution, event ordering, state transitions,
   timers, cancellation, pause/Resume and fresh Scene activation. Reuse existing
   evaluation/transaction machinery; do not build a second game engine.
2. **Budget and test the runtime model.** Account for immutable shared definitions,
   per-instance mutable state, event context and candidate overlap. Use actual
   admitted memory/work limits, not a new arbitrary object cap. Prove independent
   state, instance-relative reads/writes, wrong-owner refusal, stale Scene target
   rejection, chained-event target isolation and complete rollback on failure.
3. **Connect Interact ahead.** Adapt the bounded query to a validated instance
   target and ordinary named-event delivery within the same bounded event chain.
   Empty selection does nothing. Do not post a new unrelated root transaction or
   bypass output admission. Decide explicitly how query results survive staging;
   a bare property slot must not become an unvalidated object identity.
4. **Pair authoring, compiler and preview.** Define reusable behavior assignment,
   per-instance overrides and instance-relative operands. Lower readable concepts
   to validated numeric records; preserve deterministic export and existing
   single-writer diagnostics. Add overlap validation to the actual build path,
   not merely the standalone helper. Preview/native parity must cover target
   selection, individual state and rejected transactions.
5. **Build and qualify the two-chest egg.** One actor, two chests sharing behavior,
   independent properties/state, direction-aware interaction and camera follow.
   Check each chest independently, empty/side/behind interactions, offscreen
   return, shell Resume, fresh Scene reset and low-current STOP2. Measure work
   against the existing 250 ms objective without claiming a universal guarantee.
6. **Publish the supported Studio contract.** Only after paired implementation and
   target evidence, expose admitted operations, diagnostics and real resource
   limits. The beginner sees Interact ahead and INTERACT, not binding indices,
   journals, LPBAM setup or a mandatory manual query graph.

### Scope and continuation rules

This is an agreed design direction, not an implemented/public capability. Exact
ABI, source syntax and instance executor layout remain open technical work.
Report any material architecture change before implementing it. Update this
section as milestones land, with evidence and the next concrete step.

Do not reopen the settled authoring model or drift into a map editor, generic
scripting system, durable saves, runtime text/asset features, shell overhaul,
clock changes or the deferred intermittent PPK peaks. Keep full assets intact,
load only needed map/graphics working sets, retain active instance state in RAM,
and preserve existing Storage/Runtime/Display ownership and no-heap/no-FAT rules.
No new firmware behavior or target capability is authorized by documentation
alone. Step 1's code reconciliation and the native receiver-context experiment
are recorded below. A private sparse instance journal now joins the existing
atomic resolve boundary. A private single-receiver adapter now connects the
existing evaluator to that journal. The private mixed dispatcher now settles
Scene and instance receivers in one FIFO and checks local-to-world bindings.
Facing-aware selection now connects to transaction-local instance delivery.
Private host binding admission now resolves shared local property names to each
assigned object's own world bindings and lowers explicit eligible instance IDs
to the native query layout. Shared local graph compilation now reuses the
existing machine compiler and executes packed routes in the private instance
dispatcher. Private enclosing-Scene compilation now combines graph ownership,
shared definitions and instance assignments into one checked result. Optional
interaction bridges and facing queries now join that result with conservative
mixed event/queue bounds. Generated routing now replays through the native
dispatcher, now also from private JSON-compatible source. Private mixed preview
execution now consumes that source with atomic world/instance updates.
API88 now persists and validates that source through ordinary project/service
transactions; see [[Shared_Instance_Authoring_API88]]. Public preview/export stay
disabled. Private ISM1 serialization now feeds native generated replay; firmware
layout inspection, component planning and unpublished materialization with
graph/map ownership checks are tested. Native mixed-routing checks now reject
handler conflicts and independently verify event/queue budgets. Private MGW1
revision 2 now associates ISM1 inside the existing selected-Scene graph image;
the current playback parser deliberately rejects it. Instance-aware Scene sizing
now appends tables/control records and reports retained versus preparation-peak
bytes, including routing scratch. Extended-graph transport now passes the existing
verified reader/retained-image lifetime tests, including cancellation during ISM1
reads and failed release. Optional instance controls now retire at the existing
map Scene owner cleanup boundary, refusing live journals/evaluator use before
metadata is returned. Private unpublished instance Scene preparation now joins
decoding, memory planning, materialization, routing verification and owner binding.
Next is the installed caller/dispatch integration with complete Runtime stack
admission; installed binding/execution remain off. This does
not yet change installed playback. See [[Shared_Instance_Metadata_Layout]].
No installed instance wire format or hardware example is ready yet.

### Private mixed instance preview checkpoint (2026-10-20)

`instance_preview.create_instance_preview` first runs combined source admission,
then uses the existing MachinePreview evaluator and outer candidate-copy commit
boundary. Scene and instance events share one FIFO. Query selection reads staged
world values when its entry is delivered; named self-SENDs append to the outer
FIFO rather than running an instance's entire chain ahead of queued receivers.
Static bridges substitute an instance without an extra query entry.

Instance State and property changes remain private until the full input
transaction succeeds. Invalid facing, queue exhaustion or a later receiver's
write-capacity failure discard earlier changes too. The host reuses a separate
preview player per instance for evaluator state; this is not the firmware memory
layout, an additional firmware Scene-machine slot or a target capacity claim.
Local operands are remapped to storage order without changing authored property
order, types or writer access. Instance and Scene writes share the admitted world
journal capacity. The mixed FIFO also accounts for consumed entries.

Private snapshots add instance IDs, shared behavior IDs, State IDs and typed
property values. Returned dictionaries are detached from live state. Traces
identify query selection and instance delivery using serializable identities.
The adapter is attached before Scene activation dispatch. Preview suspend/resume
retains instance State; creating a fresh private preview resets State while
loading the map's property defaults. This does not implement durable saves.

Verification: the 135-test regression run passed, including existing Scene,
flow, world selector/position and generated native presentation tests. The final
12-case preview suite also passed, adding coverage for property-order remapping.
Cases cover both targets, empty selection, static routing, FIFO follow-up,
staged facing writes, successive interactions, rollback after an earlier
instance write, queue refusal, activation dispatch and snapshot isolation.
These align with native transaction cases, but are not an exhaustive differential
proof, rendered two-chest fixture, hardware timing or STOP2 qualification.

No public project field, save command, service capability or installed wire
format is enabled. The local behavior player's inherited presentation shell is
host scaffolding: its enclosing Scene wait/input interests are removed, since
behavior instances accept addressed named events only. Ordinary Scene preview
keeps its existing default queue behavior. No firmware source or egg changed;
no flash/reinstall is required.

### Private readable instance source checkpoint (2026-10-20)

`instance_source.compile_instance_source` accepts an in-memory JSON-compatible
record and calls the existing combined compiler. This is a private source adapter,
not a new public project field, schema version, Studio command or save location.
Do not write this record into ordinary project JSON until project validation,
persistence and preview are paired. The private record has exactly:

- `version: 1`
- `behaviors`: shared definitions, each with `behavior_id`, `properties`,
  ordinary `states` and the existing one-role `machine_logic` graph.
- `instances`: `instance_id`, `behavior_ref`, a typed entity-X `entity`
  reference and stable Scene-role `writer_ref`.
- `bridges`: named `machine_ref`, `event_ref`, `target_event_ref` and exactly
  one `instance_ref` or `query`.

Behavior property declarations contain `name`, `value_type` (`bool`/`int32`) and
`writable`. Ordinary State records and graph structure retain their existing
validation; this is not a second graph language. Local routes may use:

```json
{"kind":"property.compare","property_ref":"Opened","operator":"eq","value":false}
{"kind":"property.set","property_ref":"Opened","value":true}
{"kind":"property.add","property_ref":"Count","value":1}
```

Guards lower to local property operands. Ordered actions retain their insertion
positions relative to ordinary named self-SENDs. Identical operand declarations
are reused without collapsing repeated action executions. Typed literals,
property ownership and unsupported behavior features are checked by the existing
compiler. No timers, effects, variable writes or object overrides are silently
discarded to fit this subset.

Queries contain typed `actor`/`facing` references, `facings` with the four keys
`left`, `right`, `up`, `down` mapped to authored integer values, eligible instance
IDs, and positive `cell_width`/`cell_height`. Existing query admission checks
membership, stationary targets, facing encodings and overlaps. Numeric indices
and writer tags are resolved internally; assignments do not allocate Scene
machines. Property defaults and per-object overrides stay in the existing
imported-map property records, not a competing instance value store.

Queue and initial-event capacity remain explicit compiler-call arguments supplied
by the runtime adapter, not editable content promises. Unknown adapter fields,
wrong versions and malformed records are refused. Compilation does not mutate the
source or publish a partial set.

Verification: 63 selected tests passed. Eight source tests cover JSON round-trip,
deterministic equivalence, named writers, static bridges, malformed assignments,
typed/read-only properties, query refusal, action order and unsupported features.
The generated native replay now consumes this source adapter's result and checks
equality with the preceding direct compiler path before replay. Object-view
chunks remain test scaffolding; no installable instance egg is produced.
No firmware or public capability changed; no flash/reinstall is required.

### Compiler-generated routing replay checkpoint (2026-10-20)

The native presentation regression now consumes the combined compiler's Scene
SMW1, shared behavior SMW1, world/local bindings, instance descriptors, initial
States, local property maps, writer tags, facing/query rows and event bridges.
Matching object/control chunks are generated for the test presentation harness;
this does not create an executable instance package or bypass public export.
World positions and initial property values are controlled test inputs, not
proof of imported-default decoding or installed map loading.

Seven native cases exercise both facing targets, empty selection, output
cancellation, stale instance revision, insufficient queue capacity and a static
bridge. State and property writes remain unpublished until Resolve; rejection
leaves both instances unchanged and releases reservations. Selecting either
object changes only that object's State and property. Both instances reference
one compiled behavior definition. The query chain uses the compiler's four-entry
bound; three entries reject. The static bridge uses its three-entry bound.

Verification: 55 selected tests passed, including the native presentation suite
and its generated replay. Existing Cortex-M33 compile/stack checks also ran.
This is host-executed transaction evidence, not hardware timing, rendering or
STOP2 qualification. No firmware source, public capability or fixture egg
changed; no flash/reinstall is needed.

### Private mixed routing admission checkpoint (2026-10-20)

The combined compiler accepts explicit static-instance or facing-query bridges
from named Scene endpoints. It validates queries against the same instance/world
set, rejects duplicate endpoints and endpoints with existing Scene handlers,
and checks the selected behavior event. Eligible definitions must currently
agree on that event's numeric index because the native bridge stores one index;
no implicit event remapping is provided. Empty eligibility is a no-op.

The private routing result includes numeric bridges, corresponding query
descriptors and required queue entries. Analysis counts repeated SENDs and flow
calls repeatedly, takes the maximum across route/flow alternatives, and counts
only one selected target per query, not all eligible objects. Query delivery
costs one event before the selected instance event; static routing substitutes
the receiver without an extra event. The example input/query/INTERACT/follow-up
chain requires four entries.

Bounds use the existing native 64-event chain and 32-entry Scene SEND batch
limits, not new object limits. Total chain appends matter because the mixed FIFO
does not reclaim consumed entries during a transaction. Required storage includes
the caller-declared initial event capacity; execution must enforce that declared
capacity. Cycles, insufficient supplied queue storage and excessive event work
are refused before a result is returned.

This is an event-count bound, not a CPU-time, complete flow-work, RAM, LPBAM or
installed-lifecycle guarantee. Existing graph/action validation remains in place.
The generated routing descriptors have not yet been replayed through the native
dispatcher; existing native tests still supply their routing tables separately.
Editable project serialization, preview and package admission remain outstanding.

Verification: 54 focused Python tests passed, including 13 mixed-routing cases;
the native machine-presentation regression also passed. No firmware source,
public capability or fixture egg changed. No flash/reinstall is required.

### Combined private Scene/instance admission checkpoint (2026-10-20)

`instance_scene.compile_instance_scene` compiles the enclosing Scene and every
shared behavior from source, then returns one coherent private set: Scene logic,
world metadata, shared compiled definitions, instance operand maps, descriptors
and initial State/generation pairs. It does not accept substituted precompiled
behavior objects with unrelated binding declarations. Failure in any definition
or assignment returns no partial set. It performs no filesystem publication.

Every writable local property must resolve to the assigned entity with matching
type and world writer. No such property may occur in the enclosing world action
table, including unused records and records intended for callable flows. Scene
guards may read instance-owned properties; Scene actions may write unrelated
properties. Conversely, a read-only behavior operand may observe a Scene-owned
property without acquiring ownership. Existing checks still reject aliases,
duplicate entity assignments, missing properties and mismatched machine/flow
identity order.

The private adapter uses the existing world writer tags, not a new Scene slot
per instance. Safety is checked per property and compiled action domain: a shared
numeric tag does not let Scene code write instance-owned properties or let an
instance escape its local property map. This replaces the earlier proposed need
to reserve an entire otherwise-unused role; no new writer namespace is implied.
Instance State counts and initial State indices come from each shared graph;
mutable State/generation records remain independent per assigned object.

Scene replacement is refused in the combined set because the mixed dispatcher
does not yet admit its instance departure lifecycle. Interaction endpoint
bridges, facing-query descriptors, combined queue/work budgeting, editable
project source, preview parity and installed metadata/lifetime admission remain
outstanding; this result must not be represented as an installable package.

Verification: 42 selected tests passed, including eleven combined admission cases
and existing graph, binding, world-route and native mixed-dispatch regressions.
The Scene-replacement guard is tested with a substituted compiled effect record,
not claimed as a new end-to-end Scene-exit test. No firmware source or public
capability changed in this checkpoint; no flash/reinstall is required.

### Shared graph compilation and packed execution checkpoint (2026-10-20)

`instance_behavior.compile_behavior` compiles one local role using the existing
machine source validator, world route attachments and SMW1 encoder. The behavior
property declaration supplies local names, types and read/write permissions;
local guards/actions lower in declaration order to an independent operand table.
No map entity or instance count is baked into the shared graph. Source and
compiled data are not mutated by the adapter.

The supported subset is deterministic State transitions, typed local property
guards/actions and explicitly addressed named self-SENDs. Variable banks,
physical input/timer bindings, flows, effects, lifecycle adapters, Scene exits,
weighted outcomes and direct visual overrides are refused rather than dropped.
Existing event-cycle and guard/action budget checks remain active. This is a
private compiler entry point accepting existing single-role machine source plus
local operand attachments, not new persisted project syntax.

`PS_SceneMachines_ValidateInstance` shares the existing native/packed route views
instead of expanding packed routes into maximum-sized native tables. The private
instance dispatcher now accepts either representation with the same restricted
action set. Packed bytes and operand metadata remain immutable and borrowed for
the entire descriptor lifetime. No installed loader invokes this behavior path.

Generated host compiler bytes run through the real mixed Scene/instance
dispatcher: the same ten cases run with native and compiled shared definitions.
They cover instance-local SEND, staged cross-receiver reads, independent State
and property commit, cancellation, capacity failure, stale identity, missing
journals and paused dispatch. Additional checks reject weighted packed behavior,
invalid route spans and truncated payloads. Binding tables in this native
harness remain explicit fixture data: this does not claim complete compiled
instance metadata admission or preview parity. The 38 selected compiler,
instance binding/delivery, mixed presentation, world-route and cell-query tests
pass.

FW0 Debug builds with RAM 743192 B, SRAM4 15480 B and ROM 935792 B, unchanged
from the preceding checkpoint. No flash or egg reinstall is required for this
private integration. Next is composing Scene ownership, shared definitions and
instance assignments into one admitted set before editable source/preview and
the installed two-chest fixture.

### Private instance binding compiler checkpoint (2026-10-20)

`instance_bindings.py` accepts immutable behavior operand declarations and
per-entity instance assignments. One shared declaration retains the evaluator's
local operand order; each instance gets a separate local-to-world binding tuple.
Names resolve only on that instance's map entity. Types, missing properties,
duplicate identities, duplicate entity assignments and declared writer agreement
are checked before returning any output. Existing compiled Scene/flow world
actions cannot also write the instance's writable operands. Read-only local
operands do not acquire write authority.

This does not compile a behavior graph, create a Scene machine for each object,
or establish a new writer namespace. The caller supplies an already admitted
internal writer tag. Multiple instances can share that tag because their
properties are disjoint. The eventual enclosing graph compiler must reserve
that role and prove all graph paths respect it; this helper alone is not that
proof. Existing imported map defaults and edits remain the source of per-object
initial values; no duplicate default store is introduced.

`compile_instance_query` accepts explicit eligible instance IDs, actor position,
an actor-owned integer Facing property, four cardinal mappings and grid spacing.
It resolves `(x binding, y binding, instance index, behavior index)` rows, checks
the binding tables against the supplied world, and rejects moving, off-grid or
overlapping eligible targets. Empty eligibility is supported. No arbitrary
property is used as an instance ID, and no property operand is required merely
to make an instance selectable. Unrelated noneligible objects do not participate
in overlap rejection.

Verification: 35 selected host/native-wrapper tests passed, including the new
binding suite, existing cell query, world routes and stable references. Coverage
includes 24 instances sharing one behavior and one existing internal writer tag,
distinct per-object operands, deterministic pure lowering, wrong types/owners,
competing writes, all four Facing mappings, empty eligibility and overlap rules.
This is not a measured runtime capacity guarantee or native execution of the
generated host tables.

No public source schema, service command, discovery capability, package record
or installed firmware changed. Next: compile the shared graph once against these
local operands, validate its supported actions and writer ownership, then pair
editable source and preview with installed admission before the two-chest egg.

### Private Interact ahead delivery checkpoint (2026-10-20)

The private mixed dispatcher can reserve a named Scene endpoint for a query
bridge. Selection happens when that FIFO entry is delivered, not when its SEND
is enqueued. It therefore observes earlier staged movement and Facing changes,
including changes made by preceding queued Scene receivers. A selected target's
ordinary named event is appended to the same FIFO; selection itself does not
change the target's State or properties. Empty selection sends nothing.

`PS_MachineWorldChain_InteractAhead` reads prospective actor coordinates and an
integer Facing binding. An immutable four-entry mapping supplies the cardinal
directions without fixing an authoring numeric encoding. Eligible rows carry
explicit instance and behavior identities plus coordinate bindings; a property
slot is not treated as an object identity. Invalid coordinate pairs, stale
activation/revision, unknown Facing, arithmetic overflow or duplicate matches
refuse the transaction. Even an empty eligible set validates the instance journal.

Query and receiver delivery each consume shared chain work. Queue exhaustion,
receiver refusal, output cancellation or stale journals roll back the combined
Scene/world/instance transaction. No independent root event, peripheral access,
heap allocation or new installed queue is introduced.

Native coverage includes all four directions, equidistant left/right targets,
empty cells, staged position/Facing, FIFO ordering, duplicate targets, invalid
identity/bindings/Facing, overflow, capacity refusal and cancellation. This is
private backend evidence, not hardware qualification of an authored interaction.
The FW0 Debug build retains 743192 bytes of RAM and 15480 bytes of SRAM4; ROM is
935792 bytes. Caller-provided private tables and workspace are not allocated by
the installed route.

Compiler admission must still prove object membership, declared ownership and
stationary eligibility, and reject overlapping eligible interactables before
export. Source syntax, reusable behavior assignment, per-instance operands,
preview parity and package metadata remain the next paired work. Public map
execution remains disabled; do not flash or install a new chest egg for this
checkpoint.

### Private mixed receiver checkpoint (2026-10-20)

`PS_MachineDispatch_BeginReceivers` extends the existing dispatcher, rather than
running separate transactions for Scene and object receivers. It drains the
existing external root into one bounded FIFO. Scene SENDs without a bridge stay
Scene-local; an immutable private bridge can reserve a named Scene endpoint for
one instance/event. Instance-local SENDs preserve their instance. Both receiver
kinds contribute to the existing shared chain-work limit and handled tracking.
An instance-only handled event therefore still reaches final presentation and
advances the candidate logic revision. Finalization/output scheduling runs once
after all receivers settle, not once per instance.

The instance journal is attached automatically on PENDING. Resolve now requires
it for mixed dispatch, as well as the world journal which the caller must attach
before preparation. Cancellation, stale identity or either absent/failed journal
rejects the combined transaction. Nonpending accepted execution releases the
instance journal; argument/busy rejection before execution leaves ownership
with the caller. The caller always handles world attachment/abort. Existing
ordinary Scene dispatch remains on its previous path.

`PS_MachineWorldChain_InstanceAccess` checks a private local operand map for
bounds, types, duplicate aliases and declared writer agreement, then supplies
journal-only reads/writes. Local role zero maps to the explicitly declared world
writer; a read-only local operand cannot be written even when the underlying
field has a writer. Scene and object readers see earlier staged writes. The
caller/compiler still must prove object membership and cross-receiver ownership
when admitting immutable maps: this helper cannot infer membership from a bare
property index and does not yet constitute package admission.

This checkpoint uses static native bridges, not dynamic Interact ahead or a new
export syntax. Mixed Scene replacement is explicitly refused pending its
departure/instance lifecycle contract. Instance timers/flows/effects and packed
instance definitions remain unsupported. No installed runtime calls this path.
Do not expose these private records to Studio or replace the existing Scene
event ABI with them.

Verification: ten native mixed-chain cases plus mandatory-instance-journal
refusal and eight binding cases pass inside the real presentation harness.
The FIFO test stages an object write, lets a later Scene receiver observe it,
then delivers to a second instance; both commit only at the shared Resolve.
Tests also cover instance-only roots, cancellation, stale activation/revision,
late wrong-behavior refusal, missing world attachment, queue exhaustion,
duplicate endpoints, pause and typed/read-only/wrong-writer refusals.
ARM compilation and FW0 Debug link pass. ARM sizes: mixed queue item 20 B,
receiver descriptor 24 B, mixed control 172 B (includes bounded SEND scratch),
pending transaction 80 B. The reusable instance workspace remains 2096 B.
FW0 uses RAM 743192 B, ROM 935280 B, SRAM4 15480 B: +24 B linked RAM and
+3392 B ROM versus the preceding checkpoint. Mixed queues/receiver arrays are
not installed allocations yet. No flash/reinstall or hardware claim is made.

### Private receiver-to-journal checkpoint (2026-10-20)

`PS_MachineInstances_Deliver` uses the existing Scene-machine evaluator with one
disposable shared scratch bank/stage. It reads prospective instance State from
the sparse journal, preserves the evaluator's action/transition order, and stages
the resulting State transition back into that journal. It does not impersonate
an instance using a live Scene-machine slot or copy the complete instance bank.

Each private event contains Scene activation, instance, behavior and named-event
identity. Local SEND to the behavior's single role retains that receiver's full
identity. This differs from the earlier test-only per-object `next` link: SEND
does not silently retarget another object. Explicit cross-instance selection
and mixed Scene/instance orchestration remain to be connected. The adapter
appends to caller-owned FIFO storage and shares a consumed/work budget; it never
posts another root or resets the caller's consumed count. Refused execution
poisons the instance journal, so earlier writes cannot be attached successfully.

Scope is deliberately native single-role WORLD/SEND behaviors with no timers,
ordinary variables, flows, effects, weighted outcomes or packed route delivery.
Unsupported definitions refuse. The caller must resolve the behavior definition
and target-local property bindings from immutable admitted metadata; supplying
the event alone grants no writer authority. That production binding resolver,
combined handled/change tracking, mandatory journal attachment and final visual
projection still need integration. This is not yet an installed instance engine
or a public authoring capability. Definition validation currently occurs per
delivery; move it to admitted-definition lifetime only when that lifetime is
implemented and checked, rather than claiming a final performance result.

The real native presentation harness now exercises 16 delivery cases using the
shared evaluator, world journal, instance journal and atomic Resolve. Coverage
includes instance 0 and 19 sharing a definition, independent defaults, retained
FIFO targets, staged State/property visibility, self-transition generation,
ignored routes, writer refusal, stale/wrong/out-of-range targets, unsupported
features, queue/work/journal exhaustion, generation exhaustion, cancellation and
stale commit identity. Both live State and properties remain unchanged until
successful resolution. These tests use an already-created pending presentation
transaction; they do not prove integrated mixed-event scheduling or physical
display behavior.

ARM layout: private event 16 B, one reusable delivery workspace 2096 B. These are
caller-owned types, not new linked allocations. FW0 Debug build passes with RAM
743168 B, ROM 931888 B and SRAM4 15480 B, unchanged because no installed path
calls the new adapter yet. Native presentation/transaction and ARM compilation
checks pass. No firmware flash or egg reinstall is requested for this checkpoint.

### Execution reconciliation: findings and proposed seam (2026-10-20)

These are source-backed findings, followed by a proposed implementation seam;
they are not claims that instance execution already works.

**Existing code to reuse**

- `ps_scene_machines.c:PS_SceneMachines_StageWorld` consumes an event, selects
  routes by machine/event/current State, evaluates guards and produces a private
  candidate. `RunAction` dispatches world writes through the supplied access
  context; it does not directly modify the live world.
- `RunAction` implements SEND by appending to the current candidate FIFO with
  chain/queue bounds. In contrast, `PS_SceneMachines_PostWithLocalTime` admits a
  new root only on an empty queue and resets work accounting. Instance delivery
  must use the former semantics, not recursively call the root-post API.
- `ps_machine_dispatch.c:Dispatch` settles receivers in `work->chain`, gathers
  effects and prepares one final presentation. Intermediate receiver commits
  are private. `PS_MachineDispatch_Resolve` validates identity and the world
  journal before applying world writes and the gameplay-bank assignment with
  no fallible operation between them. Preserve this final commit boundary.
- `PS_MachineWorldChain_Read/Write` provide staged reads, coalesced writes and
  writer checks. Extend the binding context rather than adding a live property
  setter. `PS_MachinePresentation_FinalizeWorld` and the map projection path
  remain the presentation integration boundary.

**Coupling that must be made explicit**

- `ps_sm_bank_t.states[]` and `state_activation[]`, route source/owner checks,
  ordinary variables, timers and writer tags currently address Scene-machine
  slots. Events have Scene activation and machine/event IDs but no instance.
  Adding an instance ID to SEND alone would leave these consumers addressing
  shared Scene state.
- `TimerChange`, `NextDeadline` and `Fresh` use timer slots, generation and
  machine State activation. Instance timers need equivalent identity checks;
  they must not alias a different instance's timer or bypass scheduling.
- State predicates in presentation also index Scene-machine states. An instance
  State must project onto its own visual, not overwrite a shared State slot.
- Existing action/transition ordering differs between the current flow-enabled
  and non-flow paths. Characterize and preserve each admitted path during
  extraction; do not silently normalize ordering as part of this work.

**Recommended native prototype (not an ABI)**

Separate immutable behavior definition from an explicit receiver view: target
kind, active Scene identity, instance index, behavior identity and access to its
prospective State/properties. Local definition indices are not global instance
indices. Resolve instance-relative operands through checked descriptors, never
string lookup or a global current-target variable. A CALL retains receiver
context but uses its declared flow writer; it does not inherit extra authority.

Reuse/factor the existing route/guard/action evaluator so both old Scene-machine
receivers and instance receivers follow tested semantics. Do not allocate a full
`ps_sm_bank_t` per object, temporarily mutate shared definitions, or repurpose a
live Scene-machine slot to impersonate an instance. Prototype the receiver view
first and measure required scratch before choosing its production layout.

All receiver kinds belong to one ordered external-event chain with shared work
and queue accounting. Each queued instance event carries its own validated
target identity; follow-up sends explicitly retain or replace that target.
Different instances sharing a definition do not share execution State or mutable
values. A target cannot grant writer rights merely by being selected. Ownership
resolution must include both declared behavior/flow authority and instance scope.

Keep a bounded candidate journal for touched instance State and other mutable
execution data alongside the existing property journal. Repeated delivery sees
earlier staged changes. Before the existing final commit, validate every journal
and identity together; refusal discards all candidate effects/state/properties.
Capacity exhaustion is explicit refusal, never partial commit or hidden retry.
Do not assume an ignored Scene-machine route implies the entire combined chain
made no changes: instance receivers must participate in handled/change tracking.

No dynamic spawning is part of this slice. Scene activation plus a checked
instance/behavior mapping can identify a target while the mapping is immutable;
future slot reuse would require a generation contract. Fresh Scene entry creates
instance defaults. Shell pause/Resume and STOP retain them. Scene exit invalidates
all queued targets and schedules, preserving only existing explicitly retained
package/Scene data, not introducing durable object saves.

The first native prototype should exercise event-driven State transitions and
properties without timers/effects. That is a test scope, not silent support for
other operations: reject unsupported behavior operations during validation.
Before admitting instance timers, extend deadline selection, pause/time handling
and timer/State generation checks and test them separately. Do not create a
polling loop or keep the MCU awake for an idle behavior.

**Memory evidence and budget method**

Offline type inspection of the current FW0 Debug ARM ELF reports:

| Existing type | Bytes | Interpretation |
| --- | ---: | --- |
| `ps_sm_bank_t` | 1032 | Full existing logic bank, not a sensible per-object record |
| `ps_sm_stage_t` | 1056 | Includes another candidate bank |
| `ps_sm_event_t` | 16 | Existing event without instance target |
| `ps_sm_timer_t` | 16 | Existing timer record |
| `ps_mw_write_t` | 16 | Existing property/position journal entry |
| `ps_mwc_binding_t` | 16 | Existing immutable binding descriptor |

This involved no debugger connection or target execution. Sizes describe the
current build, not the proposed ABI. Budget shared definitions once, instance
State/generation and genuinely used locals/timers per instance, then target
event overhead, touched-instance candidate entries, projection descriptors and
one reusable evaluation scratch area. Include alignment, old/candidate overlap
and Scene replacement lifetimes. Report exact sizeof/linker evidence after the
prototype; do not announce an instance limit or capacity from estimated bytes.

**Next acceptance checkpoint**

Native tests must demonstrate two instances sharing one definition, separate
defaults/State, target-local property reads, correct writer refusal, FIFO chained
delivery to different instances, stale-target rejection, bounded work and total
rollback when a later receiver or presentation admission fails. Existing
Scene-machine tests must remain unchanged in meaning. Only after that seam is
proven should Interact ahead, authored graph syntax, paired wire/preview support
and the two-chest hardware fixture be connected. No firmware edits were made for
this reconciliation; the earlier private cell query remains unintegrated.

### Native receiver experiment (2026-10-20)

`native_instance_behavior.c` calls the actual `PS_SceneMachines_StageWorld` and
`PS_MachineWorldChain_Read/Write` implementations. It uses one immutable behavior,
20 compact instance records, and one scratch bank/stage reused sequentially.
Only this disposable scratch view uses the behavior's local machine slot zero;
no live Scene-machine slot is repurposed. Instance 19 is exercised despite the
existing Scene-machine count being limited to 16. Twenty is a test size, not a
new admission limit or an advertised object capacity.

Coverage: independent defaults/State, FIFO delivery to instance 0 then 19,
repeated delivery observing staged State and properties, writer refusal,
invalid/stale targets, generation exhaustion, queue/work exhaustion and a later
receiver's property failure. Live State/properties remain untouched throughout
evaluation. The test discards the candidates to simulate rejected presentation;
it does NOT exercise real display admission or the final atomic commit of an
instance journal. Test-only SEND routing uses an explicit per-instance link.
It is not production instance-addressed event semantics. Existing root-post
semantics are not changed or recursively invoked.

This deliberately narrow harness refuses timers, ordinary variables, flows,
effects and weighted routes. It copies the small test State array into candidate
storage; a sparse touched-instance journal and its capacity rules remain to be
implemented. Descriptor identity/behavior ownership admission, mixed Scene and
instance FIFO handling, production pause/exit lifecycle and effect projection
also remain unproven. Do not promote this harness directly into firmware.

Offline Cortex-M33 compilation/type inspection gives: State+generation 8 B per
instance, test property/link descriptor 8 B per instance, targeted event 12 B,
and one shared scratch bank+stage 2088 B. The host scratch layout is 2096 B.
These exclude properties, schemas/bindings, definitions, candidate storage,
queue storage, transaction controls and future timer/behavior identity fields.
They are an experiment's ledger, not a final runtime budget. No target was
connected and no linked firmware RAM allocation was added.

The initial prototype plus Scene-machine/world-route/query suites passed 33
tests. The expanded two-test prototype then passed additional staged-property,
repeated-recipient and ARM-layout checks. Existing production source was not
modified by this experiment. Next: specify and implement a private instance
state journal with all-or-nothing resolve, then connect an explicit receiver
envelope to the shared event chain. Keep the tested evaluator semantics and
single transaction boundary; defer package/Studio exposure until integration.

### Private instance journal and atomic resolve (2026-10-20)

`ps_machine_instances.h` now defines caller-owned instance State/generation,
immutable behavior/State-count descriptors, a bank and a sparse journal. The
implementation resides with the dispatcher commit code. Begin reserves the bank;
Read sees earlier staged transitions; Transition checks behavior identity and
State bounds, advances generation without wrap and coalesces repeated writes.
Only touched instances consume journal entries. Capacity comes from the caller's
admitted storage, not a new fixed object cap. The future evaluator must supply
the actual declared receiver authority; this internal API does not infer it
from an untrusted selected instance.

`PS_MachineDispatch_AttachInstances` transfers the reservation to the existing
pending transaction. Failed attachment poisons the transaction; an attached
journal cannot be changed or released by the evaluation API. The read-only
`PS_MachineDispatch_InstanceState` exposes prospective State during preparation.
Resolve validates both instance and world journals before any live assignment,
then commits both and the gameplay bank without callbacks or fallible work
between them. Cancellation releases both reservations without publishing either
journal. Changed instance State conservatively disables display reuse.

Real dispatcher regressions cover repeated transitions, sorted/coalesced writes,
joint property/State commit, rejected admission, wrong completion token, stale
bank/Scene/world identity, changed live State, invalid journal entries, duplicate
attachment, wrong behavior, capacity exhaustion, generation exhaustion and
candidate reads after attachment. The existing presentation test passed with
these cases added. This is actual Resolve coverage, unlike the preceding
test-only receiver harness. Receiver execution and this journal are still not
connected; production instance event delivery/lifecycle and automatic required-
attachment enforcement remain part of that integration. No installed route
currently attaches an instance journal.

ARM ELF sizes: instance State 8 B, touched-instance journal entry 20 B, journal
control 52 B, extended pending transaction 72 B. FW0 Debug built successfully:
RAM 743168 B (+24), ROM 931888 B, SRAM4 15480 B. No instance arrays are allocated
in the live host yet. Existing unused-function warnings remain in the unmodified
owner-state-machine source. No clocks, sleep policy, peripheral ownership,
package/schema revision or public capability changed.

The broader package/map-inspection/prototype/query run executed 63 tests:
59 passed, 3 skipped, one errored before execution because the generated audio
benchmark prerequisite `build/studio_pet_machine_bench/pet.peepproj` is absent.
`test_real_audio_effect_bench_native_playback` is therefore not verified by this
run; do not call the entire suite green. Existing private map/property fixture
bytes remained unchanged. No hardware qualification is claimed for this journal.

### Original milestone: minimal installed hardware slice

The next delivery is one installed map with joystick-driven camera movement and
one property-driven ordinary object, through the real host, Storage and Display
paths. No map editor, richer map features or general-purpose resource allocator
is part of that milestone. The existing native components are integration
inputs, not evidence that FW0 already executes map packages.

Playback now has an optional synchronous event-staging callback in its existing
preparation adapter. The map coordinator uses it to begin the admitted world
context, run the authored chain and project positions before scheduling. The
existing take/resolve/retire path still owns commit and output lifetime. Ordinary
eggs use the unchanged dispatcher when the callback is NULL. Initial projection
and shell republish do not invoke event staging or replay entry actions.

Five native cases drive the real playback controller through the map coordinator
and bounded loaders: successful update, output refusal, read failure, output
cancellation and insufficient journal capacity. They check no early world/viewport
commit, no additional input while preparing, retirement before release and
unchanged source pixels. Live transient output refuses before world reservation.
Hardware admission is mocked and the test controller starts at a prepared READY
boundary: this is not proof of installed startup, initial entry, shell resume,
Scene replacement, STOP2 or physical output. Those host paths remain to connect.

The map metadata loader now has a `BeginScene` adapter for an already accepted
Scene workspace loan. It appends the complete binding table, selected TMW1
metadata and selected TTB1 metadata after the supplied immutable core-image
prefix. Only prefixes are loaded, even when the map payload exceeds 64 KiB.
Header-sized reads discover exact prefix sizes before extending each read; the
tile-bank region is placed after the validated map prefix with no relocation.
`scene_used` reports the total end offset while READY. Any remaining suffix stays
untouched and may subsequently hold the planned world/viewport working set.

Source epoch/generation/size must match the verified parent. The loan descriptor
stays stationary and is checked for changes before further loading or borrowing.
The host remains responsible for supplying an actually accepted loan and keeping
it alive: descriptor checks are not a substitute for the owner handshake.
Aggregate metadata borrowers prevent Close, and cancellation retains the region
until pending writes retire. Close never returns the enclosing Scene loan.
Native tests use the real workspace offer/accept/return/reclaim functions, while
the verified package index is synthetic. They cover exact fit, one-byte shortage,
insufficient map-prefix space, source mismatch, changed loan identity, cancellation
in each prefix phase, preservation of the core prefix/other Scene bank and unused
suffix, and explicit owner reclamation only after loader retirement. Cortex-M33
compilation passes. This is not installed startup or hardware validation.

Remaining integration is selecting this adapter for verified map/world metadata and admission into
the host's actual Scene loans, initial activation/cleanup, then the minimal egg
and hardware validation. Public map export/admission remains disabled until that
whole path is ready. Current firmware includes the optional playback hook but
does not configure a live map coordinator. Cortex-M33 map control storage grows
by 160 bytes per coordinator (480 bytes total), outside its planned payload arena;
this must be included when adding the live host instance.

### Private world-property visual selectors (2026-10-18)

Private Scene-start integration now provides `StartStatesWorld` and
`PrepareDepartureWorld` adapters. They initialize an unpublished presentation
without selecting visuals, restore retained machine State and package variables,
then evaluate selectors through explicit synchronous destination-world access.
The caller initializes that world first; these adapters neither allocate it nor
retain the access callback. Existing ordinary callers keep their previous path.

Six native cases cover fresh defaults, retained State/package values visible on
the first selector read, failed reads, mismatched access graph, invalid retained
State and mismatched package session. Rejection clears the unpublished candidate
and candidate retention records without changing the source or committed records.
These helpers must not be called for shell resume or STOP return.

The private `PS_WorldPosition_Activate` adapter now consumes the authored entry
event once, stages its complete world-aware chain, attaches its journal, and
projects settled positions before the first waiting schedule. It returns PENDING
to the existing output/Resolve path; it does not publish or commit itself.
Missing required local time rejects before consuming entry. An attempted entry
cannot be replayed after preparation failure: discard that destination. With no
entry event (or an ignored chain), IGNORED releases the context and requires the
ordinary initial projection path; it is not a prepared-frame receipt.

Six additional native cases exercise the
compiled named receiver's camera/entity/property writes and selected visual,
projected first-frame geometry, successful resolution, simulated output rejection,
absent entry, missing time, invalid position binding and journal exhaustion.
They also verify no repeated entry, preserved object phase on rejection and
released reservations. These entry cases simulate final admission; they do not
exercise live host replacement or physical display completion.

Five integrated entry cases bring the viewport harness to 70 scenarios. The
actual world-aware Scene initializer and entry adapter feed the existing map
coordinator with a fresh destination viewport owner. Its first load uses the
staged camera, then real bounded map/tile reads and background composition run
before simulated display admission. Entry uses the journal-backed resolve path,
not the no-entry/republish `initial_projection` path. The first projected program
is retained unchanged; a pixel oracle checks the successful translated map.

Success commits the destination world, State, visual and viewport together.
Output refusal, read failure, cancellation with an executing read and output
cancellation leave the destination uncommitted. Executing reads retain storage
until drained; output retirement is awaited before borrowed resources are
released. The previous viewport and its pixel buffer remain unchanged throughout.
Failed destinations cannot replay entry. Tests retire all destination loans and
leave the previous viewport available. No production firmware changes were
needed for this composition of the private adapters. The native output boundary
is simulated, not optical completion or live host Scene replacement.

This is not installed map activation: resource-backed host lifetime, replacement
output integration and retained text remain separate work. No export or target
capability is enabled, and no physical power/timing claim is made.

### Private world storage layout (2026-10-18)

`PS_MachineWorld_PlanStorage` appends entity coordinates, primitive values,
property schemas and a bounded write journal after an already budgeted prefix
within a caller-owned region. All sizes derive from admitted counts; alignment,
addition and multiplication are checked against the supplied capacity. There is
no new fixed entity/property ceiling, heap or global pool. Stationary world,
chain and stage control records remain separately budgeted.

`PS_MachineWorld_InitializeStorage` verifies the exact plan and metadata counts
before initializing fresh defaults. Metadata may occupy the immutable prefix;
the initializer preserves that prefix and journal scratch. Reinitialization of
a live bank refuses. It does not acquire or release a loan: the existing owner
handoff must keep the entire region alive until all consumers and the world
reservation retire. Releasing a map subregion alone is not permission to return
the encompassing Scene loan.

The initial-map native cases now place world data after map storage in one
caller-owned arena, with boundary sentinels and exact-capacity checks. Coverage
includes arithmetic overflow, zero counts, a plan exceeding 32 KiB, undersized
and misaligned regions, tampered offsets/counts, refusal without writes, retained
values across republish, and explicit world retirement before arena reuse.
Native/ARM checks do not establish installed host integration or STOP2 behavior.

`ps_scene_memory_plan` now combines these private calculations in order:
immutable metadata prefix, optional two-viewport map reservation, world arrays
and journal, two resolved-text banks, then an explicit graphics-byte budget.
Text bounds come from the existing presentation analyzer, not current values.
All offsets are Scene-relative and aligned. The text plan exposes only that
Scene's requested graphics capacity, never the remaining shared region.

The pair planner accounts for two complete Scenes coexisting and alignment
between them. It permits asymmetric regions above 32 KiB and rejects a pair
whose combined footprint exceeds capacity even when each fits independently.
It plans one ordered pair, not all package transitions. The caller must validate
every required transition and separately budget stationary controls/shared
buffers outside these arenas. A plan is neither a reservation nor proof that
the live host supports that split.

Native coverage uses real decoded text metadata and checks disjoint layout,
worst-case text bytes, exact capacity, one-byte-short refusal, malformed map/text
inputs, overflow, empty requirements, asymmetrical pairing and preserved outputs
on failure. The helper also compiles for Cortex-M33. Map text rendering remains
unsupported by the live coordinator; budgeting it does not enable it.

`PS_SceneMemory_PlanMapMetadata` now derives a combined plan from immutable,
validated TMW1/TTB1 views and the decoded presentation. It counts the resident
map and tile-bank wire prefixes, entity coordinates and mutable primitive
properties (not strings), and derives block payload size and the largest actual
tile pixel/mask payload. Opaque tiles do not automatically pay for a mask.
It feeds those requirements into the existing combined planner without I/O or
allocation. Matching dimensions/counts are checked but are not source identity:
the caller must establish the verified package and Scene association.

Other immutable metadata, including the core image and decoded bindings with
their padding, remains an explicit byte count. Cache slots, journal capacity and
ordinary graphics bytes remain explicit budgets. This adapter does not yet
derive worst-case viewport demand, reachable graph writes or sprite residency,
and does not constitute complete package resource admission. It trusts successful
wire Open results, not arbitrary input structs. Outputs contain no borrowed
pointers and remain unchanged on refusal. Native tests compare the derived plan
with an independently assembled request, including exact/short capacity,
overflow, mismatched map/bank dimensions/counts, static string properties and
unchanged read-submit counts. Existing Cortex-M33 compilation covers the adapter.

`PS_TilemapWindow_Requirements` now supplies camera-independent safe cache
bounds from the validated map, viewport pixel dimensions and gutter in cells.
It includes arbitrary pixel alignment within tiles/blocks, clips coverage to
map extent, and counts only visible tile layers using the same visibility rule
as the runtime window planner. Object layers do not consume cell-cache slots.
Each axis bounds an interval of viewport pixels plus two gutters against tile
and block pixel dimensions; even a viewport exactly one tile wide can intersect
two tiles when unaligned. Distinct tile slots are bounded by the smaller of
covered cells across visible layers and the tile-bank count. No cell/pixel
payload is read, and repeated/empty tiles or restricted camera motion may need
less than this conservative bound. These are one-bank requirements; existing
map-storage planning accounts for both candidate and published banks.

`PS_SceneMemory_PlanViewportMetadata` replaces the explicit block/tile-slot
counts with these bounds before using the metadata and combined Scene planners.
The requested viewport/gutter must match execution; changes require replanning.
Journal capacity, other metadata and ordinary sprite working-set bytes still
need separate analysis. This introduces no arbitrary cache limit, allocation,
host reservation change or installed map admission.

Native tests exhaust camera positions around small decoded maps with varying
tile/block sizes, viewport shapes and gutters, comparing the bound against the
existing per-camera planner. Hidden tile/object layers, wholly off-map views,
maximum dimensions/gutter and signed camera endpoints are covered. Integration
checks derived/manual layout equivalence, tileset capping, exact capacity and
unchanged output on refusal. Both planners compile for Cortex-M33; these tests
do not establish live timing, power or physical display behavior.

The live host still reserves metadata through `ReserveMetadata`; source-aware
requirement extraction and these combined plans must feed its owner-held loans
before map admission is enabled. Current host reservation sizes, package/export
capabilities and power policy remain unchanged.

Existing visual selectors can now read typed world predicates through explicit
world access, using the same resolved property bindings and comparison table as
world logic. No property names or entity classes are special-cased. Evaluation
runs after the full event chain settles and before the first schedule build;
the active journal supplies final prospective values. Initial selection has an
explicit world-aware entry point. Ordinary definitions without a world graph
reject the private predicate token. See [[Scene_Presentation_Selectors]].

Native coverage includes property slots 0 and 65 remaining independent, selection
after a named receiver writes, a later receiver restoring the original value
without restarting animation, signed int32 endpoint comparisons, missing/failed/
mismatched/stale access, invalid references/types, competing visual ownership,
and output rejection retaining committed world values and visual phase. This
adds no persistent storage and does not modify the renderer or power policy.

Authoring-only source now accepts the existing `world.compare` shape inside
selector `all`/`any`/`not` predicates. Private lowering reuses the same deduplicated
WOP1 guards as logic, emitting operation 8 in the existing eight-byte selector
format. Actual emitted bytes are exercised by a native selector harness. Private
preview reads final transaction values and preserves unchanged animation phase;
all predicate operands/rules are evaluated so failed reads cannot be hidden by
short-circuit evaluation. Typed validation, save/load, readonly references,
rollback, signed comparisons and unchanged public export rejection are tested.

API87 discovery explicitly marks world selectors authoring-only. Public map
preview/export, initial live-host world lifetime and installed map admission
remain pending. This is not proof of optical output, STOP2 or timing.

### Authored camera transaction proof (2026-10-18)

The combined authored-position/selector proof now extends this harness with
three additional native scenarios (59 total): success, output-admission refusal
and map-read failure. One addressed input sends a named request to the writer,
which adds 16 to camera X, adds 5 to entity X and sets that entity's `Opened`
property. The test uses emitted SMW1/WOP1 and selector bytes plus the numeric
position bindings lowered from the same source—not handwritten replacements.
Independent expectations check final projected position (27,53), the selected
static frame, unchanged HUD position and the translated map-background pixels.

Until output admission completes, committed camera/entity/property values,
machine State, sprite selection and viewport remain unchanged. Success commits
them together. Both injected failures retain the old values, object phase and
viewport, and retire reservations/borrowed resources. The same source runs in
private preview with successful commit and journal-capacity rejection, checking
world values, effective position and visual identity. Native object assertions
cover the prepared waiting program; final output admission is simulated, not
physical sprite rasterization or optical completion. No new installed admission,
resource, timing or power capability is enabled by these tests.

The native viewport harness now compiles an authored input -> named receiver ->
camera-add action through the private SMW1/WOP1 path. It executes the real event
chain, bounded map/tile readers, viewport coordinator and background rasterizer.
An independent pixel oracle checks the complete old and translated backgrounds.
The camera, receiving machine State and viewport commit together only after
output admission; injected read failure or output rejection retains all three.
Reservations and borrowed resources are retired on both paths.

Final display-output admission is simulated. This does not prove live host
integration, optical output, STOP2, timing or resource admission, and does not
enable installed export or public map preview. Imported entity coordinates and
properties still have no authored sprite/style binding; this camera proof must
not be presented as entity/property-driven visual support.

### Private entity position projection (2026-10-18)

Authoring/private-preview integration now accepts explicit
`machine_logic.world_positions` rows for existing sprites. Stable map/entity
references lower to the numeric bindings below; no new object system or package
chunk is introduced. Source validates exclusive X/Y ownership and protects
references on reimport. Preview uses final world/camera values with the same
offscreen scratch saturation, leaving HUD positions and animation clocks alone.
See [[World_Property_Authoring_API87]] for the source and discovery contract.
This does not enable public map preview/export or installed execution.

`ps_world_position` supplies numeric object/entity bindings with immutable signed
offsets. It projects `entity - camera + offset` into existing object scratch,
then uses the ordinary waiting-program compiler. The private map coordinator
accepts these bindings for initial/republish or staged update preparation.
The authoritative object bank, world positions, visibility and playback clocks
are not rewritten by projection. Unbound objects stay screen-relative.

Bindings own both position axes: competing machine writers or State position
overrides reject, as do duplicate object bindings, invalid entities and stale
activation/journal reads. Several distinct objects may reference one entity.
Int64 intermediate arithmetic covers int32 coordinate/offset extrema. Derived
positions beyond int16 saturate only in scratch to wholly offscreen endpoints;
validated object dimensions never exceed the canvas. Full world coordinates
remain unchanged, so returning onscreen restores exact geometry. Clipping does
not hide/pause the object. Offscreen animation contributes no display cadence;
returning onscreen uses the retained phase and remaining time. Projection never
aligns animation phases to fit a schedule; capacity failure rejects preparation.

Native tests cover independent entities, shared-entity visuals, HUD independence,
partial clipping, extreme coordinates, offscreen return, writer/reference errors,
and unchanged source/phase. The authored transaction now stages camera +16 and
entity X +5; the coordinator supplies their combined projected position, and
read/output failures retain the old world, State and viewport. Pixel checks prove
the tile background; object checks prove waiting-program geometry and phase, not
hardware sprite output. The 21-test focused run passes, including 53 viewport
scenarios, and Cortex-M33 compilation passes. Configuration adds eight bytes to
the private coordinator (312 bytes; containing reservation 1128 bytes), not a
new live allocation or framebuffer.

This remains a private runtime preparation integration, with authoring-only
position source and visual selectors now documented above. It is not installed
admission. The first event-schedule ordering gap is addressed below. Live host
lifecycle, bound text/transient support, resource analysis and public map
preview/export remain unfinished. No power policy or target capability claim.

### Project before event schedule admission (2026-10-18)

`PS_WorldPosition_Dispatch` now uses the existing dispatcher to settle the event
chain without first constructing an unprojected waiting schedule. It attaches
the world journal, projects final entity/camera positions, and builds the first
schedule exactly once. It returns PENDING only after that succeeds. Failure
consumes/rejects the root under existing rules and releases the world reservation;
world values, machine States and animation phases remain uncommitted.

The private `StageWorld` intermediate carries `schedule_pending`: even Resolve
with a zero admission status cannot commit it. Successful projection clears that
flag and records the immutable binding identity/count. Map preparation checks
that receipt and uses the program unchanged rather than rebuilding it. Fresh
entry/republish still uses the coordinator's committed-world projection branch;
the future live host must invoke that before any ordinary initial schedule test.
Ordinary non-map dispatch retains its existing schedule/admission path. The world
projection path neither aligns clips nor admits live transient work.

Regression coverage deliberately creates 400 ms and 500 ms four-frame loops:
their unprojected combined schedule exceeds the current sequence capacity.
With one entity offscreen, projected dispatch succeeds with four steps and no
phase reset or prior schedule failure. With both onscreen, it rejects and rolls
back. A separate test proves that attaching the journal alone cannot commit an
unfinished schedule. Existing authored camera/entity transactions, read/output
rollback and byte-identical program transfer through map preparation also pass.

The viewport harness now runs 56 scenarios. Ordinary machine-presentation,
world-authoring/reference, retained-input and wake-timing regression tests pass.
FW0 Debug builds: RAM 717,488 bytes, ROM 855,248 bytes, SRAM4 15,480 bytes.
The build reports unused-function warnings in the untouched owner-state-machine
file. Private Cortex-M33 coordinator/reservation sizes are 320/1136 bytes. This
is host/build evidence, not hardware map execution, latency or STOP2 acceptance.

## Implemented authoring import (API86)

`service.hello.tiled_import` explicitly reports `authoring_only`,
`runtime_encoded=false` and `preview=false`. Commands use the normal
`project.apply_commands` transaction/revision/undo/redo path:

| Command | Required fields besides `kind` |
| --- | --- |
| `map.import` | `asset_id`, project-relative `source_path` |
| `map.reimport` | `asset_id` |
| `map.property.set` | `asset_id`, `owner_id`, `property_id`, `value` |
| `map.property.clear` | `asset_id`, `owner_id`, `property_id` |
| `map.delete` | `asset_id` |

Each supports optional `command_id`. Import requires a unique asset ID. The
catalog's optional `map_assets` array stores records with `asset_id`,
`import_version=1`, `source_path`, `snapshot` and `edits`. Normalization exposes
that same array. Save/reopen uses the accepted snapshot, not the source file;
only explicit reimport reads that file again. Referenced image pixels are not
copied or compiled yet; image paths must stay within the project. Import success
does not establish that image pixels can be encoded or admitted on HW6.

Owners are `map`, `layer:<Tiled layer id>` or `object:<Tiled object id>`, scoped
by asset ID. Explicit primitive property names identify properties within an
owner. Renaming/reordering an object preserves identity; renaming a property is
removal/addition, not guessed migration. Do not recycle source object IDs.
Edits contain `owner_id`, `property_id`, `value` and remain separate from source
defaults. Clear removes an edit, revealing the accepted source default.

Reimport reports conflicts and rejects the whole transaction if source changes
conflict with an edit or remove its property. No partial snapshot is published.
To accept a source change, clear the conflicting edit then reimport (these can
share one atomic batch). Reapply a desired local value afterward. Runtime graph
references to these properties are not supported yet; reference-aware deletion
must be integrated before adding them.

Initial input subset: finite orthogonal, right-down JSON maps; embedded image
tilesets; uncompressed cell arrays with untransformed GIDs; flat tile/object
layers; integral rectangle/point object geometry; explicit bool, int32 and
static string properties on maps/layers/objects. External tilesets, templates,
class defaults, tile properties/animations, group/image layers and transformed
tiles are rejected. These are first-increment parser restrictions, not permanent
hardware limits.

Host guards: 16 MiB source JSON, 1,048,576 cells across layers, 4,096 objects,
128 layers/tilesets/maps per catalog, 1..256 pixel tile dimensions, 128-character
property names and 4,096-character static property text. These are not RAM or
LPBAM admission budgets. Device limits remain unimplemented.

Any imported map blocks package export and preview with
`TILEMAP_RUNTIME_UNAVAILABLE` readiness evidence, even if not placed. Existing
projects without maps retain their build paths. This prevents silent omission
while the executable slice is being developed.

## Authority and scope

Extends, rather than replaces:

- [[State_Scene_World_Entity_and_Turn_Contract]]
- [[Scene_Object_Lifetime_and_Control_Contract]]
- [[Variable_Scope_and_Scene_Entry_Design]]
- [[Package_Asset_Loading_API_Contract]]
- [[Asset_Pipeline_and_Package_Tooling_Contract]]
- [[Memory_and_Budgeting_Contract]]
- [[Peep_Studio_PeepOS_Link_Contract]]

PeepOS owns source validation, compilation, runtime semantics and capability
reporting. Studio consumes those services. A common property-selection UI does
not authorize new firmware operations. Existing scene/package variable lifetimes,
object overrides, staged action ordering and scene replacement remain unchanged.

## Authored content and reimport

Tiled is the layout editor. Studio imports the map as an asset and may edit
supported map and contained-object properties without re-exporting from Tiled.
Building a map-layout editor in Studio is not part of this work.

Keep three distinct representations:

1. Last accepted imported property definitions and default values.
2. Explicit Studio property edits over that imported baseline.
3. Runtime instance values initialized from the resolved authored defaults.

Neither opening a chest during play nor resetting the Scene changes authored
defaults. A Studio property edit does not rewrite the Tiled source. Reimport
uses a three-way comparison against the previous accepted imported baseline.

Identity is namespaced by imported asset, contained owner and property. Object
names and array ordering are labels/order, not identity. The eventual importer
must preserve an identity manifest and must not match replaced objects by name
or position. Tiled object IDs are source identity within a map, not globally
unique runtime handles. A new asset namespace distinguishes independent imports.

Reimport rules for this increment:

- Unedited values follow the new imported defaults.
- Explicit Studio edits survive when the corresponding source default is
  unchanged. An explicit edit equal to the old default is still an edit.
- If source and Studio both change a default to different values, report a
  conflict and preserve the edit for resolution. Agreeing values do not conflict.
- Removing an edited or referenced property blocks publication of the reimport.
- Changing a referenced/edited property's type blocks publication; no coercion.
- Changed bounds/access on a referenced definition require revalidation;
  edits outside new bounds or to newly read-only properties are conflicts.
- Unreferenced, unedited removals may disappear normally.
- Property rename is removal/addition unless explicitly mapped. Never guess.
- No partial publication when conflicts remain. The caller retains the complete
  previously accepted asset until normal project transaction validation succeeds.

The internal `imported_properties.py` primitive implements property-value
reconciliation only. It does not yet discover graph references, assign import
IDs, persist an identity manifest, validate layout/image data, or transact a
project command. Those are required at integration, not implied by its tests.

Initial primitive types are bool, explicitly bounded int32 and authored static
text. They are not a new runtime string capability. Typed object/asset references,
class/template inheritance and source-property rename mappings need explicit
import and compiler support before exposure. Unsupported types must be diagnosed,
not silently discarded or converted to arbitrary integers/strings.

Tiled source reference:
https://doc.mapeditor.org/en/stable/reference/json-map-format/

## First installed example

A small orthogonal monochrome map larger than its visible viewport, a movable
actor, and two chest instances sharing a definition. Interaction logic is
authored, not hardcoded by a firmware chest type or a special `Opened` name.

- Directional input moves the actor and camera through ordinary event work.
- Interact addresses a nearby chest, tests its boolean property, and stages a
  change plus the matching visual result in one transaction.
- Each chest has independent values, even when using the same art/definition.
- Walking offscreen and returning preserves values within the active Scene.
- Fresh Scene entry resets values to resolved authored defaults.
- Shell pause/resume and STOP2 retain the current instance values.
- No durable saves, loot/inventory system, pathfinding, combat, dynamic spawning,
  arbitrary scripts, or universal property-model rewrite is required.

Final proximity rule and controls must be explicit in the fixture and tests.
The implementation must use a bounded spatial query and typed property target,
not an assumed global chest or editor selection.

## Runtime integration boundary

Map entities need not be separate render elements. One map viewport is a bounded
render operation; visible entity visuals may project into the existing object
compositor. Invisible entities can own data without allocating sprite pixels.
World coordinates are distinct from screen coordinates and camera position.

Compile property references to validated numeric operands. Preserve names only
for authoring/diagnostics. Do not parse property paths on the device or introduce
one dictionary per tile/entity. Shared definitions remain immutable package data;
active mutable values and needed graphics/map windows have bounded RAM storage.

Writes join the existing private transaction and admission path. Ordinary object
property mutation targets stored values, not temporary effective State overrides.
No live setter bypasses conflict detection, rollback, animation continuity or
dirty-region composition. Cross-object access is within the active Scene;
cross-Scene communication continues through existing package-scoped variables.

A property read in a guard must not implicitly block on a raw-flash fetch. Prepare
the required property views before evaluating the transaction; distinguish asset
loading from RAM-only expression evaluation.

Installed assets stay in external raw-package storage. Internal flash is not a
map-churn cache. Storage-owned bounded reads fill the RAM working set; no gameplay
FileX, dynamic allocation, clock-policy change or awake animation fallback.
TraceX remains available. The reclaimed 69,464 bytes of link-time RAM headroom
is not all assigned to tile pixels: account for map cells, descriptors, candidate
state, in-flight loads and margin before defining target admission limits.

## Delivery order and acceptance

1. Internal property reconciliation primitive and automated conflict tests.
2. Tiled import/identity manifest, persisted edits and normal service transactions;
   validate rename/reorder/reimport, save/reopen and undo/redo without a GUI fork.
3. Compiled map/tileset/property records, validator and bounded working-set loader.
4. Viewport/camera projection and typed interaction access integrated into the
   existing transactional runtime; automated two-instance lifecycle tests.
5. Public service/preview/export capability and the installable two-chest example,
   followed by target display/input/STOP2 acceptance.

Measure resident movement and a map-window boundary miss separately at the
existing clock policy. The desired 250 ms update budget is a measurement target,
not a capability proven by host tests. Report reads/bytes, loading, composition,
LPBAM packing, first software transfer boundary and awake tail. Do not claim an
optical completion signal or change the established trace capture workflow.

No runtime tilemap capability is advertised until the coordinated executable
slice is implemented and its actual limitations are published by PeepOS.

## Compiled representation and working-set plan (2026-10-17)

Design only: the following does not allocate a chunk type, change a wire version,
enable export or assign a target RAM limit. Implement and test the host/native
readers together before publishing the corresponding capability.

### Existing integration points

- `machine_package.py` emits the current PKG1 development container with separate
  machine, object, control and media chunks. `egg_format.py` rejects unknown chunk
  types. Add explicitly versioned map records to this container; do not hide map
  JSON inside an existing object record or bypass unknown-type rejection.
- `PS_PackageVerify_BeginRead` / `FinishRead` already provide one bounded pending
  read through Storage, with pinned source identity and destination retirement.
  A map-load continuation should use this ownership model. Park retains identity
  without an awake guard; Resume is required before further reads.
- `PS_SceneViewsLoad` already separates cached pixels from an active Display
  borrow. Map/tile views need the same lifetime guarantees. Existing frame-cache
  RAM is live and is not part of the newly reclaimed staging space.
- `machine_wire.py` currently bounds ordinary Scene/package declarations to 32;
  `ps_scene_machines.h` uses indexed fixed variable arrays. Entity properties
  must not be expanded into that table. Extend typed operands and the existing
  transaction semantics for a separately budgeted entity-value array.

### Package data split

| Data | Representation and residency |
| --- | --- |
| Map descriptor | Dimensions, tile dimensions, layer/table references and validated resource requirements; small prepared view |
| Tile definitions | Dense package-local tile IDs, pixel/mask references and bounds; shared immutable records |
| Map cells | Fixed-size, independently addressable rectangular blocks; load only the required window |
| Entity definitions | Shared property schema and defaults, visual/behavior references; immutable package data |
| Entity instances | Stable compiled identity, initial position and resolved initial values; initialize active Scene RAM |
| Property schema | Typed bool/int32 slots with bounds; static text remains immutable text references, not mutable strings |
| Authored logic references | Validated numeric owner/property operands; no runtime name/path lookup |

Normalize Tiled GIDs to dense tile IDs, with an explicit empty-cell value. Use
32-bit cell IDs and checked 32-bit byte offsets/counts in the proposed map data,
so neither a 16-bit byte span nor the former 64 KiB whole-egg limit becomes a
map-size limit. Actual package, metadata and working-set admission still applies.
Exact binary layouts, type IDs and versions are deferred to the paired codec.

Keep block payloads separate from resident descriptors. A regular block grid
allows direct bounded block addressing without loading a directory entry for
every cell. Boundary blocks have explicit valid extents; padding is never treated
as authored content. Start with uncompressed cells for predictable addressing;
compression is not required to prove the first slice.

Use the existing monochrome pixel/mask convention for tiles. A full tile remains
intact in storage/cache; viewport clipping affects composition only. Repeated
tile references share graphics. Tile size and block size are content/profile
parameters, not assumptions baked into movement or the renderer.

### Mutable state is not a cache

All mutable entity values for the admitted active Scene remain in RAM, including
offscreen entities. Graphics eviction must never reset a chest. Fresh Scene
entry initializes from resolved defaults; shell pause/resume and STOP2 retain
the active values. No durable persistence is added by this slice.

Static text and unused immutable metadata need not occupy mutable slots. Bool
and int32 values can initially use fixed-width int32 slots with schema checks;
publish actual byte costs rather than a misleading count of visual combinations.
Count active entity state separately from visible render elements.

Dynamic interaction uses a bounded facing-aware query; compiled order must not
choose between equidistant objects. A property operand identifies its schema/slot and
expected type. Stale activation handles, wrong schemas, invalid slots and
out-of-range values fail before commit. `Opened` has no special firmware meaning.

### Prepare, publish, retire

1. Evaluate the event against resident gameplay data; stage actor/camera/property
   changes using the normal private transaction rules. If a required map query
   is nonresident, yield into an explicit load continuation before evaluating
   that query. Never hide I/O inside a guard or read it as empty terrain.
2. Derive the candidate viewport and required cell blocks/tiles. Pin reused cache
   entries; fetch missing data into unborrowed destinations through Storage.
3. Validate the complete candidate views and prepare their raster/waiting output.
   Retain the old committed state and presentation until admission succeeds.
4. Publish through the existing transaction/display boundary, then retire old
   loans. Only retired cache entries become eviction candidates.

Cancel, timeout, malformed data or capacity refusal must preserve the old
committed gameplay state and use the existing explicit failure path. Cancellation
does not release a destination still owned by a pending read. No retry loop,
partial movement commit, invisible entity deletion or awake-animation fallback.
Existing autonomous playback may continue only while its borrowed configuration
and buffers remain untouched; this plan does not broaden that permission.

### RAM ledger and admission

Treat 69,464 bytes as documented link-time headroom, not a 64 KiB tile-pixel
promise. Before allocation, account for:

`entity records + live values + candidate writes/state + map cell windows +`
`tile cache + descriptors/pins + pending read storage + alignment + margin`.

Budget old/candidate overlap. Cell windows may use two fixed reservations; tile
pixels may be shared with pins, but a disjoint candidate must also fit or be
rejected before commit. Do not count one buffer twice merely because two stages
usually run sequentially. Scene replacement must include old Scene lifetime
until the candidate and all old readers/Display borrowers retire.

Illustration only, not an admitted limit: a full 144x168 viewport with 16x16
tiles needs at most 10x12 visible cells at arbitrary alignment. A one-cell guard
border makes 12x14 cells, or 672 bytes at four bytes/cell per layer; two such
windows use 1,344 bytes per layer. A masked 16x16 tile occupies 64 pixel/mask
bytes before descriptors/alignment. This makes visible-window cost predictable
without multiplying it by total map area or property-state combinations.

Choose actual cache/block capacities from the first compiled fixture and measured
C structure sizes. Small maps/tilesets may remain wholly resident when they fit;
larger ones use bounded windows. Do not raise the clock, reduce TraceX, change
SRAM4, or silently reuse the existing graphics/metadata arenas to make it fit.

### Next implementation checkpoint

Implement a private compiled-map codec and independent bounded native reader,
with deterministic encoding, checked offsets/counts, source-ID mapping and
resource accounting. Keep public export blocked. Tests must cover truncated and
overlapping spans, arithmetic overflow, invalid IDs/types, window boundaries,
two independent entity values, and a map whose encoded payload exceeds 64 KiB
while its requested window fits. Then integrate the asynchronous loader with
late completion/cancellation tests before adding live viewport rendering.

Hardware acceptance remains later: resident movement, a cell/tile cache miss,
Scene replacement and unchanged-input wake must be measured separately. Host
codec tests cannot prove the 250 ms target or STOP2 behavior.

## Private TMW1 codec checkpoint (2026-10-17)

Implemented `tilemap_wire.py` and independent `ps_tilemap_wire.c/.h` with native
host tests. This is an isolated component, **not registered in PKG1, the FW0
build list, live loader, service capability, preview or export**. API86 remains
authoring-only. The native reader has no I/O, allocator or global mutable state.

The private little-endian payload currently contains:

- 80-byte header: magic/version, total bytes, map/tile/block dimensions, tile
  count, layer/entity/property counts, table/text/cell offsets and block bytes;
- 32-byte layer records, ordered by source layer ID, preserving authored layer
  order as a separate rank; tile layers reference fixed-size cell blocks;
- 32-byte instance records, ordered by source object ID, including layer index,
  signed world position, dimensions, point and visibility flags;
- 32-byte primitive-property records, ordered by numeric owner kind/index and
  UTF-8 property-name bytes, with bool/int32 initial bits or static text spans;
- immutable name/text bytes, four-byte alignment padding, then block-row-major
  cell payloads. Each block contains row-major uint32 dense tile IDs. Zero is
  empty, and cells beyond the map boundary must be zero.

Offsets/counts/IDs are uint32. Header/table span arithmetic uses widened checked
arithmetic in C. Canonical adjacent tables and cell spans reject overlap and
trailing payload. The host result separately reports metadata bytes, cell bytes
and primitive mutable-value bytes. Its tile manifest maps dense ranges to source
firstgid/local IDs; its property manifest retains namespaced authoring identity.
These manifests are not runtime pointers or a substitute for package binding.

The writer enforces a configurable host output budget (default 16 MiB), including
block padding before allocating cell output. This is a host resource guard, not
an installed-package allowance or a new HW6 map limit. Current package admission
still applies when this format is eventually integrated.

`PS_TilemapWire_Open` borrows only the complete metadata prefix plus the declared
full payload length. It validates table spans, owner indices, ordered identities,
primitive types, value/text spans and cell-block layout. Open does **not** validate
unread cells, image pixels, UTF-8 semantics, logic bindings or package integrity.
The caller must retain an immutable, disjoint metadata allocation for the view.
The current synchronous metadata walk is bounded by supplied prefix bytes; the
future loader must budget its execution cost before connecting it to Runtime.

`PS_TilemapWire_Block` returns one block's offset/size and valid edge extent;
`CheckBlock` validates precisely that block's IDs and padding after a completed
read. Source identity/read-offset matching remains the future loader's job.
`InitialValue` reads one bool/int32 default; static text is not a mutable slot.
No function changes live gameplay state. Failed Open/span/value operations leave
their outputs unchanged. Open success alone is not whole-map admission.

Verification: 116 focused authoring/native tests passed; the new reader also
passed Cortex-M33 ARM GCC syntax/warning checks. The 193x129 test map exceeds
64 KiB while its metadata prefix stays below 1 KiB. Native span/block checks
cover all 425 blocks, each 256 bytes, against an independent coordinate-based
expected pattern. Tests also cover two distinct chest defaults, signed values,
non-square blocks, sparse source GIDs, deterministic property/object ordering,
truncation, overflow, overlapping spans, invalid owners/types/IDs and padding.

Still required: image/tile bank compilation, shared entity definitions and
schema deduplication, compiled logic/property operands, live state transactions,
package registration/integrity/semantic admission, asynchronous Storage loading,
cache reservations/retirement, viewport rendering and hardware evidence. The
initial-value test is not evidence of runtime mutation, Scene reset or STOP2.

## Private asynchronous block loading checkpoint (2026-10-17)

`ps_tilemap_load.c/.h` now supplies a caller-owned single-block continuation and
cache slot. It remains outside the FW0 build list and live package/render paths.
No cache arena or target capacity is allocated. This is not yet a viewport-wide
cache manager, metadata loader, tile-graphics loader or complete map admission.

Begin requires an exclusively serialized VERIFIED package parent, metadata opened
from the exact selected verified chunk span, an unborrowed destination slot and
one bounded deadline. It checks the span and capacity before mutating the slot.
The private API does not assign a TMW1 chunk type; the future typed admission
adapter must establish metadata/source association before calling it.

Step performs at most one read submission or completion/retirement operation per
call. Reads are split at the parent's existing window capacity; no physical I/O
occurs in the loader. It is driven by owner notifications/deadlines, not polling.
Once the whole block arrives it validates cell IDs and edge padding before READY.
Cell validation is a separate bounded step, whose cost must be included in later
target admission. No failed read is automatically resubmitted.

Cache hits require the same parent, continuously pinned source and lease,
complete port namespace, immutable map view, chunk offset and block coordinates.
They issue no read. Release retires the loader's writer reservation but retains
validated cache contents. Borrow then grants one immutable consumer loan with a
non-wrapping token. An outstanding writer/loan refuses overwrite or invalidation;
wrong or double returns cannot release another loan. Borrow also works while the
parent is PARKED, without acquiring a power hold. It refuses a closed/stale source.
The caller must retain metadata and buffers until every consumer retires.

The existing verifier gained `PS_PackageVerify_CancelRead`: cancellation of only
the matching continuation, without closing the package or releasing its guard.
OK means destination retirement; BUSY or any error does not. During draining the
loader alternates bounded cancellation and completion checks on subsequent owner
events. A timeout marks failure but keeps the writer reservation while Storage
can still write. Permanent retirement errors remain quarantined with a cleanup
status; they do not authorize reuse. The owner must not schedule a busy loop.
The original package Close/drain path remains available under its existing
consumer-retirement rules. Namespace mutation during an outstanding read is a
contract breach, not permission to cancel a different broker's request.

This separation allows a candidate slot to fail/cancel while an old slot remains
borrowed for presentation. It does not itself implement atomic gameplay or
viewport publication; those remain the transaction coordinator's responsibility.

Verification: 46 focused authoring/native tests passed, including the new test's
14 native scenarios against the actual package read broker and verifier. Covered
cases include a >64 KiB map read in 64-byte submissions, warm reuse, cache pin
refusal, queued and executing cancellation, late completion, wrapped tick timeout,
I/O/submission/finish/cancel errors, malformed cells, stale read and loan tokens,
new source lease, Park/Resume and external parent close. A two-slot case preserves
the old loan and package pin when cancelling a queued candidate read.

The new loader passes the Cortex-M33 compiler warning check. FW0 Debug builds
successfully with the added unused verifier API; RAM remains 716,968 bytes and
SRAM4 15,480 bytes. Two unused-function warnings remain in the untouched owner
state-machine file. These are component/build results, not measured Storage
latency, power, optical output or STOP2 evidence.

## Private tile graphics and viewport planning checkpoint (2026-10-17)

`tileset_wire.py` compiles embedded atlas tiles into a private TTB1 bank. Every
tile retains its full monochrome pixels and, when transparent, its full mask.
It shares the existing sprite conversion rules; ordinary sprite size limits
remain unchanged. Atlas margins, spacing, dimensions and crop bounds are checked.
Unsupported colour keys and nonzero tile offsets are refused rather than ignored.
Dense tile IDs follow the same sorted tileset order as TMW1. Repeated cells refer
to one tile ID; different IDs are not yet deduplicated by pixel content.

`ps_tileset_wire.c/.h` validates the metadata prefix and returns bounded pixel
and mask spans. This does not validate unread payload or establish package
integrity. TTB1 is not a registered package chunk or a public export capability.

`ps_tilemap_window.c/.h` plans intersecting cells and blocks for a signed camera
position, viewport dimensions and caller-selected gutter. It excludes hidden and
object layers, clips at map edges and reports both fetched block bytes and useful
cell bytes. Wholly off-map views produce an empty plan. A caller-supplied block
capacity is checked before publishing the plan; no new target allocation or
fixed map-size limit is introduced. Enumeration order is for loading, not drawing;
the authored layer order remains the future compositing authority.

After each validated block arrives, Collect gathers unique nonempty tile IDs
only from the requested cells, including the gutter. Its scratch array is
caller-owned and bounded. On refusal, the committed prefix and count are retained;
unused tail scratch may have changed. A complete list requires successful
collection of every planned block. Linear uniqueness checks have bounded but
potentially quadratic cost, which must be included in later target measurements.

Verification: 123 focused authoring/native tests pass. Coverage includes complete
pixels/masks, 256-pixel tiles without widening ordinary sprite bounds, malformed
atlas/bank metadata, negative and off-map cameras, edge blocks, gutters, hidden
layers, repeated IDs and insufficient scratch capacity. Both new C components
pass Cortex-M33 warning checks. They remain outside the FW0 build list and live
render path; there is no hardware timing, power or STOP2 claim for this milestone.

Still required: asynchronous tile-pixel loading, viewport-wide cache reservations
and atomic publication, rendering, typed package admission, property/logic binding
and target benchmarking. This checkpoint is a planner and graphics codec, not a
complete viewport loader or proof that work fits the 250 ms goal.

## Private asynchronous tile graphics checkpoint (2026-10-17)

`ps_tileset_load.c/.h` adds a caller-owned single-tile continuation and cache
slot using the existing verified package reader and broker. It does not connect
maps to the live renderer, allocate the proposed arena or register a TTB1 chunk.
The caller must establish bank/chunk/map association before loading; matching
dimensions or numeric tile IDs alone do not establish that association.

A tile's complete pixel plane and optional mask occupy one adjacent destination.
Reads are split by the verified parent's window capacity. Each Step performs at
most one read submission or retirement operation, or validates the completed
payload. Validation rejects nonzero row padding and pixels outside mask coverage.
It is structural validation, not a substitute for package integrity checking.
Tile ID zero is empty and does not allocate or load graphics.

The typed slot follows the map-block loader's ownership rules: a continuously
pinned package identity and complete reader namespace are required for warm
reuse; the parent is exclusively serialized during a load. Borrowed content
cannot be overwritten. A pending write retains its reservation during cancel,
timeout or cleanup failure until actual destination retirement. There are no
read retries, polling loops, heap allocations or peripheral accesses. A PARKED
parent permits borrowing valid cached graphics without acquiring a power hold.
Consumers must return their loan before slot reuse; tokens do not wrap.

Verification: 124 focused tests pass, including 16 tile-loader native scenarios
against the real broker/verifier. These cover exact opaque and masked pixels,
split reads, warm reuse, invalid/empty IDs, capacity refusal, queued/executing
cancellation, late completion, wrapped timeout, I/O and retirement errors,
malformed padding/coverage, source lease changes, loan tokens, Park/Resume,
parent close and cancellation of a separate candidate while old data is borrowed.
The loader and payload validator pass Cortex-M33 compiler warning checks.

These remain private components outside the FW0 build list. No hardware test or
flash is needed for this checkpoint. Viewport-wide reservations and atomic
publication are still required before rendering integration, followed by target
timing and power measurements. No 250 ms or STOP2 claim follows from these tests.

## Private viewport transaction checkpoint (2026-10-17)

`ps_tilemap_viewport.c/.h` now coordinates the existing block and tile loaders.
Begin reserves a caller-owned storage descriptor and its entries without I/O.
It checks the immutable map/bank geometry and selected verified spans; the
caller must still establish their actual package association. Camera pixels and
viewport dimensions are retained separately from the intersecting cell plan.

Preparation loads each planned block, borrows it, gathers unique visible/gutter
tile IDs, then loads and borrows their complete graphics. One overall deadline
covers preparation rather than restarting a full deadline per read or asset.
Step performs bounded progress through existing loaders; owners drive it from
events/deadlines, never a polling loop. Capacity refusal, read failure or cancel
drains the candidate's outstanding write before releasing its reservations.
Loan returns are also incremental. Cleanup errors retain ownership, not reuse.

The initial coordinator uses disjoint current and candidate storage banks, each
explicitly reserved until CLOSED. It does not yet share overlapping entries
between them or allocate a fixed split of the reclaimed RAM. Within each bank,
repeated tile IDs share one graphics entry and retired slots retain warm data.
Unused candidate capacity is still exclusively reserved. Future arena admission
must budget both banks, metadata, descriptors and preparation scratch; the
single-viewport byte estimate is not the complete peak RAM requirement.

Publish accepts READY candidates only and checks a non-wrapping owner generation.
It changes the owner-visible viewport in one serialized owner operation, returning
the previous viewport as RETIRED with all loans intact. This is logical publication,
not a cross-thread atomic primitive or Display acknowledgement. Detach similarly
removes publication without freeing content. The caller may Retire old data only
after all readers and any Display receipts finish. Neither operation updates
gameplay state, framebuffers or LPBAM. Live integration must place publication
inside the established gameplay/render transaction, not treat readiness as display
completion. The package pin and immutable metadata outlive every retained view.

Verification: 125 focused tests pass, including 16 native viewport scenarios
using the actual block/tile loaders and package broker/verifier. Tests cover two
blocks and two unique tiles, replacement and delayed retirement, storage conflicts,
warm bank reuse with zero reads, empty/off-map views, camera movement, tile-count
and byte-capacity refusal, read/payload errors, queued and executing cancellation
during both block and tile loading, timeout, tick wrap, stale publication, changed
source identity, generation exhaustion, and publication while the parent is
PARKED. The coordinator passes Cortex-M33 compiler warning checks.

The coordinator remains outside the FW0 build list and live execution paths.
Next is viewport composition and its tests, followed by package/runtime integration
and target budgeting. No flash or hardware validation is required for this private
checkpoint; it does not establish the 250 ms deadline or low-power behaviour.

## Private viewport composition checkpoint (2026-10-17)

`ps_tilemap_compose.c/.h` rasterizes a complete retained viewport into a
caller-owned candidate framebuffer. It uses the existing logical 168 x 144 to
native 144 x 168 mapping, LSB-first panel rows and zero-is-black polarity.
Tile sources remain MSB-first, one-is-black, with optional coverage masks.
This is not an LPBAM wire buffer or a new public map-object rendering API.

The compositor draws visible tile layers in authored order, not sorted layer-ID
or block-loading order. Object layers are not rendered by this helper. It retains
full tile graphics and uses widened camera-relative coordinates before clipping
to the viewport, canvas and caller-supplied half-open damage rectangle.
Empty cells, transparent pixels and out-of-map pixels preserve the destination.
Opaque white pixels overwrite underlying content just as opaque black pixels do.

There is no mandatory full-frame clear or redraw. The caller restores the correct
background within the damage region before composition; otherwise moved-away
content would remain there. Background restoration, damage calculation and
integration with other scene objects remain the renderer transaction's work.
The destination must be private candidate storage, disjoint from all inputs and
not owned by DMA. Composition alone does not publish or acknowledge a frame.

READY, PUBLISHED and RETIRED viewports may be composed while their loans and
immutable metadata/source pin remain retained. The owner serializes composition
against retirement. Before writing, the helper validates retained view/loan
consistency, complete authored layer ordering and referenced tile availability.
Refusal leaves the destination untouched. It performs no I/O, heap allocation,
cache mutation, peripheral work or clock/power changes.

Verification: 129 focused tests pass. Four new composition tests exercise 29
native cases using the actual preparation/loaders and an independent screen-pixel
reference derived directly from the authored map and PNG. Coverage includes
unaligned and extreme signed cameras, map/display edges, opaque white/black,
transparency, empty cells, hidden/object layers, deliberately unsorted layer IDs,
small/oversized viewports, partial/empty damage, lifecycle states, malformed
retained views and guard bytes. Composition while the parent is PARKED submits
no reads and acquires no power hold. Cortex-M33 compiler warning checks pass.

The helper remains outside the FW0 build list and live execution paths. Linear
tile lookup and layer-order scans are bounded by retained data, but their target
cost has not been measured. Package admission, map-object/runtime binding,
background/damage integration and target RAM/timing measurements remain necessary
before claiming live tiled-map support or the 250 ms preparation goal.

## Package/runtime integration review (2026-10-17)

The next step crosses the installed-package boundary; the private component
tests do not authorize relaxing it:

- Host `egg_format.py` accepts only the current registered chunk types.
  `object_egg.parse_object_package` also requires the exact core/scene/media
  chunk count and validates scene membership.
- Native `PS_EggIndex` rejects chunk types beyond the current 1..14 set.
  Raising that bound alone would establish neither map identity nor admission.
- `PS_MachineImageLoad` plans six metadata spans and copies each selected span
  in full. TMW1 cell payloads and TTB1 pixel payloads must NOT be added to that
  list. A bounded prefix-loading step is needed for their resident metadata,
  with the existing verified source lease and destination-retirement rules.
- `PS_MachinePackageVerify` checks every Scene before activation. Map bindings
  must join that pass, not be checked only when a camera first encounters them.
- `ps_scene_objects_t` currently contains ordinary screen-space objects.
  Its signed-16 screen positions are not a world camera or entity-position
  store. World position/camera bindings must remain distinct, as required by
  the World/Entity contract.

Required integration sequence:

1. Specify a versioned scene-to-map/bank binding and its exact host/native
   validation rules. Keep assets package-scoped and references numeric.
   No chunk numbers or executable capability are allocated by this review.
2. Implement the corresponding bounded metadata-prefix loader and verified
   binding checks. Validate package source, chunk role, map/bank association
   and all byte/count arithmetic. Include metadata, both viewport banks and
   in-flight scratch in capacity planning; do not impose the old whole-egg or
   metadata-bank capacities as a map-size limit.
3. Extend structural and semantic package checks together. Unknown/unsupported
   executable map bindings must fail explicitly; an old Scene path must never
   accept a map-bearing package while silently ignoring its content. Keep
   public map export unavailable until the complete executable path exists.
4. Add scene-owned camera/world data to the existing staged transaction.
   Prepare the prospective viewport before committing the corresponding world/
   camera mutation. Failure preserves committed state and presentation. The
   private viewport publication helper alone is not the gameplay commit.
5. Connect prepared map composition to the existing candidate framebuffer and
   Display receipt path, including background restoration and old/new damage.
   Do not add a second peripheral owner or an independent map animation loop.
6. Validate the two-instance interaction/lifetime slice, then enable service/
   preview/export reporting and run target RAM, latency and STOP2 acceptance.

This review makes no change to the current package format, advertised capability,
installer acceptance, active firmware or power policy.

## Private scene-to-map binding checkpoint (2026-10-17)

`tilemap_binding.py` and `ps_tilemap_binding.c/.h` implement TMB1, a private
versioned table binding an existing one-based Scene catalog ordinal to exact
64-bit map and tile-bank chunk identities. One initial viewport per bound Scene
is supported in this version; unbound Scenes have no record. Multiple Scenes
can reference the same immutable asset pair. They do not thereby share mutable
camera or entity state. No filename, dimension or chunk-position inference is
allowed. The future package compiler supplies IDs from its normal chunk namespace.

All integers are little-endian. The 32-byte header contains magic TMB1, version
1, exact total bytes, record count, record size 48, then three zero words.
Each 48-byte record contains: Scene ordinal u32, zero flags u32, map ID u64,
bank ID u64, initial camera x/y i32, viewport width/height u32, gutter cells u32,
and a zero reserved word. Records are strictly ordered by Scene ordinal.
Width/height must be nonzero; coordinates support the full signed-32 range.
Viewport/gutter values remain subject to later resource admission, not a
new hardcoded map-size ceiling. Empty tables, duplicate/out-of-range Scenes,
unknown flags, zero asset IDs, role overlap and conflicting banks for a shared
map are rejected. The wire version does not define camera-follow policy,
entity bindings, mutation actions, screen placement or map-object styling.

Reserve container roles 15 for TMW1 map data, 16 for TTB1 graphics and 17 for
TMB1 bindings. They are deliberately NOT added to the accepted container or
native index allowlists yet. This reserves the future format without allowing
current code to accept and ignore executable content. The public service remains
authoring-only with runtime map export disabled.

The native resolver requires a VERIFIED held/leased parent with no pending read.
It finds the exact map/bank IDs, verifies their reserved roles and bounded spans,
and returns slots and byte counts. It performs no I/O or allocation and preserves
outputs on refusal. The caller must establish that the binding table belongs to
that exact pinned source; the resolver cannot authenticate arbitrary caller bytes.
Results remain valid only while the parent/index/source remain unchanged.
This is reference planning, not map payload validation or installed admission.

Verification: 134 focused tests pass, including native round trips, shared assets,
signed camera extremes, malformed/truncated records, unchanged refused outputs,
and 16 resolver cases covering roles, missing/duplicate IDs, source boundaries,
parent state and reordered slots. The resolver fixture supplies a synthetic
VERIFIED index; it is not evidence that production package verification accepts
these roles. Host tests confirm that the existing container still rejects all
three. Cortex-M33 compiler warning checks pass.

Next: bounded source-associated metadata loading and complete binding/payload
semantic checks before coordinated package acceptance. No live FW0 build, runtime,
installer or power-mode behaviour changes accompany this checkpoint.

## Private source-associated metadata loading checkpoint (2026-10-17)

`ps_map_metadata.c/.h` loads TMB1 and the selected TMW1/TTB1 metadata directly
through the retained verified parent. Begin finds exactly one binding-role chunk,
checks its span against caller storage and reserves the storage descriptor without
I/O. Scene ordinal/count must come from the core catalog for that exact package.
After reading and validating the binding table, it resolves the selected Scene's
exact map/bank identities. Missing bindings or an unbound selected Scene return
UNSUPPORTED; that is not permission to silently omit required content.

Map and tile-bank fixed headers are read first. Their declared total size must
match the selected chunk and their metadata-prefix sizes must fit both chunk
and caller capacity before the remaining prefix is read. Header bytes are not
reread. The native metadata readers then validate each prefix, and tile dimensions
and dense tile counts must agree across map/bank. This does not validate unread
cell IDs, pixel data, property/logic bindings, all other Scenes or final resource
admission. The complete binding table is resident; cells and tile pixels are not.

One deadline covers the full operation. Each Step submits or retires at most one
bounded read, or advances a validation stage. Cancellation, timeout and read errors
keep storage reserved until a pending destination is retired. Source-namespace
changes quarantine an outstanding read rather than cancelling through another
namespace. Close preserves the verified parent lease/guard; package retirement
remains with its owner. No polling, failed-read resubmission, heap or peripheral
access is introduced.

READY permits one aggregate, non-wrapping metadata loan, including while the parent
is PARKED. It covers all derived viewport/cache/Display borrowers, which must retire
before Return. Close refuses an outstanding loan. Job, buffers, metadata and source
pin remain stationary and alive throughout that lifetime. Reopening a closed job
does not reset its loan-token sequence, so stale returns cannot release a new loan.

Verification: 135 focused tests pass, including 26 native scenarios against the
real package reader/verifier and a synthetic verified reserved-role index. The
fixture map exceeds 64 KiB. Every simulated Storage transfer asserts it stays
inside the binding or metadata prefixes; successful total read bytes equal their
sum, proving no repeated headers or cell/pixel reads in this fixture. Cases include
malformed headers/lengths, capacity refusal, wrong roles, missing/duplicate bindings,
map/bank geometry mismatch, queued/executing cancellation in all three buffers,
wrapped timeout, source changes, I/O/retirement errors, parent closure, Park/Resume,
loan exhaustion and stale tokens across job reuse. Cortex-M33 warning checks pass.

The production index/catalog still reject reserved map roles, and this component
remains outside the FW0 build list. Next is coordinated all-binding/payload
semantic admission and package integration, not yet target flashing or capability
advertisement. These tests do not establish RAM allocation, 250 ms timing or STOP2.

## Private package-wide map-content validation checkpoint (2026-10-17)

`ps_map_package_verify.c/.h` coordinates the existing metadata, block and tile
loaders under one overall deadline. It requires a VERIFIED, held, leased parent
and the validated core catalog's Scene count. It reads the binding table, resolves
every exact map/bank reference and rejects orphan reserved map/bank chunks. Sparse
bindings are supported: unbound Scenes are skipped, not treated as load failures.
This component expects a map-bearing package; an absent binding table is still
UNSUPPORTED rather than an admitted empty map.

Every bound Scene's metadata is opened and its complete payload checked, including
hidden tile layers, cells outside the initial viewport, edge-block padding and
tiles unused by any cell. Layer-order ranks must form a permutation, including
object layers. Tile IDs, dimensions, coverage and row padding use the existing
wire validators. Shared maps/banks are deliberately rescanned for each binding;
the counters count validation visits, not unique assets. No camera movement or
runtime drawing invokes this pass yet.

Storage consists of caller-provided metadata prefixes, one map block and one
complete tile's pixels/mask. No whole-map RAM copy, heap or fixed map-size ceiling
is introduced. Actual scratch capacities remain explicit resource requirements.
The aggregate storage descriptor remains reserved across all bindings. Each
metadata loan survives its dependent loaders; caches are invalidated before the
loan is returned and metadata storage reused. Cancellation, timeout and read
failure retain storage until pending destinations retire. Source-namespace changes
quarantine pending writes rather than cancelling through another namespace.
The parent lease/guard stays with its owner. Steps are driven by events/deadlines,
not a runtime polling loop; failed reads are not resubmitted.

Only CLOSED with `complete=1` and status OK establishes successful map-content
validation for the pinned source. Partial counters are diagnostic, not acceptance.
This does NOT validate graph-to-property operands, mutable entity storage capacity,
viewport working-set capacity, renderer scheduling or physical presentation. It
does not replace the existing integrity/core executable checks. Those checks and
map-content checks must be integrated together before installed map acceptance.

Verification: 136 focused tests pass. The new native harness runs 24 cases against
the real package reader/verifier with a synthetic reserved-role index. These cover
sparse/bound entry Scenes, shared assets, complete payload byte counts and repeat
validation without stale cache hits; hidden/offscreen corruption, nonzero edge
padding, unused tile corruption, duplicate layer rank, invalid later-Scene
references, orphan map/bank chunks and scratch-capacity refusal; queued/executing
cancellation, wrapped and cross-Scene deadlines, I/O/retirement failures, source
changes and external parent closure. Corruption in the second bound Scene is
rejected after the first has passed. Cortex-M33 warning checks pass.

The component remains outside the live FW0 build. Production container/index
allowlists still reject reserved map roles, and public API86 remains authoring-only.
No firmware flash, hardware timing, STOP2 or 250 ms claim follows from these tests.

## Validation-only complete-container inspection checkpoint (2026-10-17)

`ps_map_inspection.c/.h` joins the real bounded container reader and integrity
verifier, existing core catalog/media/all-Scene checks, and the complete map-content
pass. Tests now supply complete PKG1 files rather than manufacturing VERIFIED map
indexes. One overall deadline spans every phase. The source remains pinned and
guarded until Close drains children and releases the parent. Caller-owned core
scratch and map scratch remain disjoint and exclusively lent through CLOSED;
pending Storage writes cannot outlive their destinations.

The opt-in is explicitly validation-only:

- `PS_EggIndex_BeginMapInspection` permits reserved roles 15..17. Normal index
  Begin still rejects them. Both paths retain header/table bounds, overlap,
  duplicate-ID, alignment and footer checks; integrity still checks payload CRCs,
  padding and the whole-container hash through its existing hash-port contract.
- `PS_EggCatalog_ValidateMapInspection` checks core Scene membership and the map
  role structure. There must be a binding table and at least one map/bank pair;
  asset counts cannot exceed their possible Scene references. Exact references,
  orphans, all bound metadata and full payloads are checked by the following pass.
  Normal catalog Validate remains strict.
- `PS_MachineCandidateVerify_BeginMapInspection` finishes its core pass in the
  distinct INSPECTED phase, never READY or CATALOG. Normal Result, ReleaseScratch
  and ReleaseCatalog cannot turn that inspection into a startup/install witness.
  InspectionResult reports only the existing core checks, not map-content success.
- Only the aggregate `PS_MapInspection_Result` reports the separate PASSED result
  after both passes. It returns source/counts, no decoded pointers or executable
  witness. Parent closure/source change invalidates it. It still does not prove
  imported property operands, viewport resource admission, rendering or timing.

Normal full candidate admission and split installed-startup catalog admission
remain unchanged in capability: both reject map-bearing files. Public container
export and API86 capability reporting remain unchanged and authoring-only. There
is no installer, startup or gameplay caller of the inspection coordinator and no
map fixture to install from this checkpoint. A private test-only container writer
assembles map fixtures without relaxing or monkey-patching the public writer.

Index storage now holds `10 + 5 * SceneMax` records: three core chunks, optional
sprite/audio triples, three chunks per Scene, at most one map/bank pair per Scene,
and one binding table. With the existing eight-Scene limit this is 50 records.
Shared maps/banks consume fewer. This is a metadata bound derived from supported
references, not a map-byte ceiling. Normal index parsing retains its previous
`9 + 3 * SceneMax` executable limit (33); the inspection path uses the expanded
capacity. The index test bounds record storage plus bookkeeping rather than
retaining the previous incidental 1 KiB assumption. Fixed candidate-workspace
size is unchanged; its larger control block leaves correspondingly less arena
space. Final RAM allocation for live map jobs and viewports remains outstanding.

Verification: 177 focused tests pass, including five new test methods running
29 complete-container cases. Both ordinary admission entry points reject every
map fixture. Inspection accepts shared assets and an eight-Scene distinct-asset
package exceeding 33 chunks, and rejects later-Scene graph/object/control or
hidden/offscreen map corruption, malformed tile coverage, bad bindings, orphan
roles, unknown roles, CRC and digest disagreement. CRCs and hashes are resealed
for semantic corruption tests. The native HASH callback checks the exact byte
stream against Python hashlib's independent oracle; this is not a hardware HASH
measurement. Cancellation, timeout, source changes, I/O failure and parent closure
are exercised during core and map passes, with executing destinations retained.
Completed-result invalidation and job reuse are checked. The catalog regression
harness's missing Scene-loader link dependencies were restored so it runs again.

FW0 Debug builds successfully; the standalone Cortex-M33 inspection compiler
checks also pass. Compared with the pre-change local ELF, text increases by 640
bytes and BSS by 424 bytes (data unchanged). Final linker usage is RAM 717,392 bytes,
SRAM4 15,480 bytes and ROM 851,472 bytes. The inspection coordinator itself remains
outside the live build list; these sizes measure shared infrastructure changes,
not a final map-runtime RAM budget. The build reports two unused-function warnings
in the untouched owner-state-machine source. No device flash or hardware behaviour
claim accompanies this checkpoint. The rebuilt ELF is not matching-symbol evidence
for firmware already running on a device.

Next at that checkpoint: connect Scene-owned camera/world data to the existing
staged transaction, then the prepared viewport to candidate composition/display
receipts. Executable map admission and export remain closed until that path and
its resource checks are complete.

## Private world transaction journal checkpoint (2026-10-18)

`ps_machine_world.h` defines caller-owned Scene world storage: signed-32 camera
and entity positions, plus separately budgeted bool/int32 property values and
immutable range schemas. Entity/property indices are numeric slots, not strings
or ordinary machine-variable indices. No fixed entity/property pool is allocated
by this slice. The future admission planner must account for each actual pool,
schema and journal allocation; this is not an unlimited-capacity declaration.

`PS_MachineDispatch_AttachWorld` attaches a settled sparse write journal to the
existing `PS_MD_PENDING` transaction before output preparation begins. Entries
are strictly ordered by field/index, contain old/new values, and cannot repeat a
target. A future evaluator must resolve sequential authored writes and ownership
conflicts before producing this final list; this interface does not implement
world guards/actions, collision, movement policy or the authored operand codec.
An ordinary ignored root does not create a pending transaction and therefore
cannot carry world work through this interface yet.

The attachment reserves the world bank until ordinary dispatch resolution.
Prospective reads overlay the journal without changing committed storage.
Any changed value conservatively disables display reuse; an empty journal does
not turn an already-false reuse decision into true. No viewport load or display
publication occurs here. The preparation adapter must admit the prospective
viewport and all other output before supplying successful admission to Resolve.

Resolve validates the gameplay origin as before, and additionally checks world
activation, revision, storage identities, camera origin, journal ordering,
written old values and property ranges. Every check precedes both commits.
There are no callbacks or fallible operations between applying the world journal
and assigning the settled gameplay bank. Runtime must serialize this boundary;
this is not hardware atomicity or a cross-thread API. A failed attachment poisons
that pending transaction, so ignoring the attachment error cannot accidentally
commit its gameplay state. Cancellation/preparation failure drops the journal.
Wrong/duplicate completion tokens cannot release or commit another transaction.
Existing root-consumption rules remain: rejected work consumes its root while
preserving values, visuals and PRNG; a stale gameplay origin is not overwritten.

Storage and journal arrays are exclusive, disjoint caller loans, not copied
whole-world banks. They and the immutable schemas must outlive preparation and
all asynchronous consumers. Return/cancel only after those consumers retire.
Fresh Scene setup will initialize authored defaults; pause/STOP will retain the
same world storage. This slice does not yet wire either lifecycle adapter.

The real machine/object dispatcher harness exercises 23 additional cases:
joint commit, preparation rejection, stale gameplay/world origins, invalid and
duplicate targets, property types/ranges, journal capacity, duplicate attachment,
empty journal, corrupted journal, signed-coordinate extremes and completion
token handling and full-range signed integer properties. It exercises 66 independent property slots, including two
changed slots and an untouched one, without using the 32 ordinary variables.
These are native transaction tests, not map load/render or target timing proof.

The broader 55-test regression selection produced 50 passes, three skips and
two unrelated failures: the generated `build/studio_pet_machine_bench/pet.peepproj`
audio fixture is absent, and the Scene-exit discovery test still expects API85
instead of the existing API86. Neither test nor its fixture was changed here;
this checkpoint does not claim that whole selection is green.

FW0 Debug builds successfully. Linker usage is RAM 717,408 bytes, ROM 852,464
bytes and SRAM4 15,480 bytes; the added pending bookkeeping costs 16 bytes of
linked RAM in this build. No active world pools are allocated yet. The same two
pre-existing unused-function warnings remain in owner-state-machine code.
No flashing or debugger actions were performed; the rebuilt ELF must not be
used as matching-symbol evidence for the previously flashed firmware.

Remaining: produce journals from admitted authored world operations, bind
Scene lifetime/storage, connect prospective viewport loading and candidate
composition/display receipts, then enable executable map admission/export only
after capacity and target checks. API86 remains authoring-only.

## Private prepared viewport / world commit checkpoint (2026-10-18)

`ps_machine_viewport.c/.h` connects a READY viewport to the existing pending
world/gameplay transaction. It remains outside the live FW0 build list, with no
runtime caller and no public map export capability. This is a preparation and
logical publication adapter, not a Display driver or optical-completion receipt.

The caller reads prospective camera coordinates from the attached world journal
and starts the existing bounded viewport loader into disjoint candidate storage.
Load failure/cancellation must drain to CLOSED before rejecting the pending
dispatch: executing destinations cannot be reclaimed early. The previous
published viewport, committed world values and live framebuffer remain intact.

Once the candidate is READY, `PS_MachineViewport_Prepare` checks prospective
camera identity and publication eligibility, then calls the real map compositor
into caller-owned candidate pixels. The caller restores the appropriate
background first and supplies damage covering every changed map pixel (the full
viewport for camera movement). Refusal leaves pixels and the preparation receipt
unchanged. Ordinary objects may be composed afterward; the whole candidate must
be admitted through the existing output path before successful resolution.

`PS_MachineViewport_Resolve` checks token, prospective camera, expected previous
viewport, generation and source validity again. It resolves the existing
gameplay/world transaction, then publishes the candidate only if committed.
`PS_Viewport_CanPublish` is the same read-only preflight used by Publish. Runtime
must serialize these checks and both commits, with disjoint storage and no
intervening callbacks, source changes or owner writes. Under that contract the
second publication check cannot fail after gameplay resolution. This is not a
cross-thread atomic operation. Neither function accesses hardware or allocates.

Publication returns the old viewport as RETIRED but still loaned. The caller
must wait for all downstream consumers before retiring it. A rejected candidate
is retired separately; rejection does not detach or release the old publication.
Output admission failure, stale source/world/gameplay/owner state, wrong camera,
exhausted generation and invalidated candidate cannot commit the new view.

Verification uses actual map/tile loaders, bounded read broker, compositor,
world journal and dispatch resolver. The 30-case viewport harness includes 14
new integration cases covering joint commit, output rejection, source/owner/
world/gameplay staleness, camera mismatch, I/O failure, insufficient tile storage,
timeout, wrong/duplicate token, candidate retirement, generation exhaustion and
insufficient pixel storage. Candidate pixels differ from the prior raster while
the simulated live buffer stays untouched. The old viewport retains its loans
after successful replacement. These tests seed the pending event-chain boundary;
the separate 23-case world-dispatch harness covers real event staging. There is
no hardware Display receipt, 250 ms timing or STOP2 claim.

Remaining live integration includes Scene/map binding and allocation, authored
world-operation evaluation, candidate framebuffer/background/damage ownership,
Display reservation and retirement receipts, and target resource measurements.
This adapter does not independently enable any of those paths.

## Private background borrow through Display checkpoint (2026-10-18)

The existing candidate path now accepts an optional immutable map-background
frame without adding a queue, peripheral owner, framebuffer pool or publication
protocol. `PS_HW6_MachineAdmission_BeginBackground` uses the existing installed
source checks, audio reservation, candidate token, TakeViews, admission.complete
and RetireViews lifecycle. It forces drawing rather than reusing old display
output. Scene replacement and awake transient producers reject explicitly on
this private entry point; ordinary animated waiting programs are supported.
There is still no live map caller or executable map export capability.

`PS_HW6_ObjectCandidate_BeginInstalledBackground` borrows exactly one canonical
native-layout frame in addition to ordinary frame views. Runtime supplies
stationary, disjoint caller-owned storage and must retain it until terminal
retirement. The pointer is installed before queueing and cleared only with the
existing candidate release. Cancellation cannot revoke queued Display work;
late preparation completion and queued publication keep the loan alive. A
publication receipt is a software transfer boundary, not optical panel feedback.

Display uses `PS_ObjectDisplay_CheckWaitingBackground` with the existing exact
LPBAM packer. Every projected waiting frame starts from the canonical map image,
draws ordinary objects above it, and applies scene inversion once afterward.
The first-slice map is a background below the ordinary object stack; this does
not introduce interleaving of map layers and ordinary objects. Resolved text uses
its existing immutable view. There are no tile/source reads during raster work.
Live/committed pixels and autonomous payloads remain untouched by preparation.

This background path deliberately disables raster-cache and published-reference
reuse; it fully composes each projected frame into existing packing scratch.
The packer's exact transition/row budgeting is unchanged. Non-map callers keep
their existing damage-aware/reference reuse paths. Background identity-aware
damage reuse and target timing remain work before production map enablement;
this checkpoint makes no 250 ms or energy-efficiency claim.

The intended caller sequence is: load candidate viewport; compose its map-only
background with MachineViewport_Prepare; submit BeginBackground with the same
immutable pixels plus object views; await matching TakeViews; resolve the
world/gameplay/viewport transaction; invoke the existing admission.complete
with committed effects or NULL; then await terminal RetireViews before reusing
background/frame storage. Retire the old viewport only after all its consumers
finish. Do not draw objects into the map-only background before submission,
because Display draws them for each waiting frame. The Scene-host coordinator
and arena allocation enforcing this sequence are not connected yet.

Verification: 33 focused tests pass across object Display admission, LPBAM
preparation, asynchronous candidate borrowing and prepared publication. Added
checks exercise patterned background preservation, foreground drawing, scene
inversion, invalid/aliased inputs, exact white-background packing equivalence,
and background loans through cancellation and publication completion. The
existing machine-presentation/world-dispatch harness also passes. These tests
exercise the components, not an installed live map Scene end to end.

FW0 Debug builds successfully: RAM 717,416 bytes, ROM 852,984 bytes, SRAM4 15,480
bytes. Relative to the preceding linked build, RAM grows by eight bytes (two
borrow pointers), with no framebuffer allocation. The same two existing unused
owner-function warnings remain. No flash/debugger actions were performed; the
rebuilt ELF is not matching-symbol evidence for an older flashed image.

## Scene-host integration in progress: logical resolution seam (2026-10-18)

Playback preparation now has an optional Runtime-only `resolve` callback for
staged event transactions. After terminal preparation (including cancellation
or failure), playback invokes this resolver instead of directly calling
Dispatch_Resolve, then passes only committed effects to admission.complete.
This supplies the integration point for MachineViewport_Resolve without moving
gameplay commits into a Display callback or preparation take operation.

The callback must synchronously resolve the matching pending transaction exactly
once, preserve rejection on failed/cancelled admission, and perform no output
publication, I/O, waits or retries. Buffer retirement remains a separate receipt.
Existing callers leave the callback NULL and retain ordinary resolution.
Initial presentation and republish deliberately bypass it: they project settled
state, not a staged event. Map startup needs a separate coordinated activation
path; this hook alone does not make startup or live maps safe to enable.

Native playback tests cover successful resolution before output publication,
resolver rejection, preparation failure, cancellation, retained output loans and
initial/republish bypass. The existing world-transaction and asynchronous
candidate harnesses pass. FW0 builds with RAM 717,432 bytes, ROM 853,040 bytes and
SRAM4 15,480 bytes. No device flash or hardware claim. This is an integration
prerequisite, not completion of the Scene-host coordinator or RAM allocation.

The native viewport regression also passes. An additional machine-frame-wait
test does not compile: its unchanged stub lacks the current media verification
member, POWER owner enum and boot/STOP admission-wait helpers extracted from
the unchanged RTOS source. That test remains unresolved; the broader selection
is not claimed green.

## Private staged map-update coordinator checkpoint (2026-10-18)

`ps_machine_map_job.c/.h` now coordinates the existing viewport loader,
MachineViewport preparation/resolution and ordinary asynchronous frame binding.
It is private and outside the live FW0 source list. The Scene host does not yet
configure it or admit executable map packages. It handles an already-staged
event with an attached world journal, not initial Scene activation or replacement.
An evaluator must still attach that journal before begin; no authored world
operation evaluator is supplied by this checkpoint.

The fixed sequence is: select the unused viewport bank; resume the parked
verified reader; load the prospective camera window; clear and compose one
map-only background; park the reader; start ordinary sprite/frame preparation;
await Display admission; jointly resolve gameplay/world/viewport; let playback's
existing admission.complete publish or cancel output; await frame retirement;
then release the previous viewport's cache loans. The two loaders never use the
parent reader concurrently. The shared background cannot be overwritten during
preparation or publication. Existing frame binding forces the background route
even when incoming effects otherwise request display reuse.

Failure/cancellation drains outstanding reads and output consumers before
releasing storage. Stale world/viewport state rejects logical commit. A matching
pending token is required throughout, and an active job cannot be restarted.
Reader park or cache-release uncertainty quarantines ownership, without retry.
The caller must preserve the verified source pin and ensure no independent
viewport readers outlive this coordinator's Display receipt. The map background
is cleared white and composed in full; ordinary objects remain above the map.

Initial projection without a world journal, resolved-text bindings, and awake
transient output reject explicitly. Text needs a retained resolved view rather
than retaining the begin-only presentation bank across asynchronous map loading.
These restrictions are private implementation boundaries, not published target
limits. No map capability, startup path, shell restoration, Scene replacement,
or package export is enabled by this change.

Retiring viewport loans is bounded CPU work, one continuation per service call.
Playback exposes a separate retire_runnable query while waiting for output.
This avoids both waiting for a nonexistent hardware notification after a local
release and reusing the preparation-runnable flag to spin on pending output.
Ordinary callers leave this optional query NULL and retain their existing waits.

### Measured storage ledger

Cortex-M33 compilation measures 240 bytes for the coordinator, 720 bytes for two
viewport jobs, 48 bytes for two storage descriptors, 128 bytes per block
descriptor and 124 bytes per tile descriptor. One native background is 3,024
bytes. Thus this component's caller storage is:

`4,032 + sum_each_bank(block_count * (128 + block_bytes) +`
`tile_count * (124 + 4 + tile_bytes))`, plus any required alignment.

The native fixture's two banks of two 256-byte blocks and two 64-byte tiles use
6,336 bytes by this target layout. This is not the complete map-runtime budget:
immutable metadata, world/property storage and schemas, write journals, ordinary
sprite loading/frame binding, text and other admission work must also be counted.
No target arena has been reserved and no production cache capacity selected.
Do not treat remaining linker headroom as an admitted tile-only pool.

### Verification and remaining integration

The viewport harness now runs 42 cases, including 12 coordinator cases with the
real read broker, map/tile loaders, raster compositor and dispatch resolver.
Output callbacks are controlled test doubles in that harness. Cases cover joint
commit, rejected output, cancellation during an executing read and during output,
load/output deadlines, stale world/owner state, mismatched tokens, active-job
reuse refusal, retained old buffers, and unsupported/missing preparation input.
The separate production frame-binding/candidate harness checks the actual map
background route through admission, publication and scratch retirement. These
are complementary component integrations, not a whole installed-map test.

The 12-test coordinator/candidate/owner-continuation/prepared-publication selection
passes, as does the machine-presentation harness including retirement scheduling.
Both private adapters compile for Cortex-M33 with warnings treated as errors.
FW0 Debug builds: RAM 717,440 bytes, ROM 853,544 bytes, SRAM4 15,480 bytes. Those
linked sizes include shared hooks, not an active map coordinator/cache allocation.
No flash, debugger, 250 ms performance or STOP2 claim accompanies this checkpoint.

Next: supply initial map activation and retained text, integrate evaluated world
journals and actual bounded Scene-host arena reservations, then connect executable
admission/export and run the target fixture. These remain outstanding rather than
being hidden behind the successful staged-update tests.

## Private initial map presentation and fixed reservation (2026-10-18)

Initial presentation and republish now have a separate synchronous resolution
hook in playback. It runs after ordinary origin validation and before phase
alignment and admission.complete. It must preserve failed/cancelled admission,
cannot mutate gameplay or perform I/O, and publishes only logical prepared view
ownership. Existing callers leave it NULL. A begin-only initial_projection flag
distinguishes this path from an event transaction; no journal is invented for an
initial projection and no entry actions are replayed.

The map coordinator uses a caller-initialized Scene world bank for this path.
It reserves that bank through preparation, snapshots its identity/revision/camera,
loads and composes the initial viewport through the same bounded reader sequence,
then revalidates world/owner/source before logical viewport publication. Failure
preserves the previous view. Matching resolution releases the world reservation;
candidate/previous viewport and background lifetimes still wait for output
retirement. Republish retains world values and does not reset gameplay. This
supersedes the prior checkpoint's initial-projection refusal, but does not supply
authored world defaults, replacement semantics or a live host activation caller.
Resolved-text bindings and awake transient output remain explicitly unsupported.

`ps_map_storage.c/.h` supplies one checked flat reservation, not a heap or a
global target pool. Its plan budgets both banks of block/tile descriptors,
ID arrays, aligned payloads, and one 3,024-byte native background before touching
backing storage. Overflow, misalignment, insufficient capacity, active reservation
and exhausted token history refuse without modifying the region or output token.
The stationary control record is separately budgeted. Release requires detached
publication, closed viewports, completed coordinator/output retirement, and no
remaining cache loans/writers. The caller must unbind consumers before release.
Wrong/stale tokens refuse; backing bytes are not erased on release.

The Scene host must supply an exclusive admitted region and keep metadata,
world/property/schema/journal storage and ordinary frame/text preparation disjoint.
No production tile/block capacity or static 64 KiB pool is introduced here.
This reservation is exercised by the initial-load tests with real viewport jobs
and payloads, not merely checked with a size formula. The existing live metadata
reservations are untouched; no spare memory is silently borrowed from them.

Cortex-M33 sizes are now 296 bytes for the coordinator and 1,112 bytes for the
complete reservation/control record (including the two viewport jobs/storage
descriptors and owner). The two-block/two-tile-per-bank fixture requires 5,328
backing bytes plus that record, or 6,440 bytes before external metadata/world and
ordinary sprite/text resources. Use the checked plan for other capacities and
alignment, not this fixture size as a shipping limit.

Verification: the real viewport/read-broker harness now runs 50 cases, including
eight initial/republish scenarios using the reservation. It covers initial success,
output rejection, cancellation, stale world/owner, failed playback admission,
missing world and a second republish. Output callbacks remain controlled doubles.
Reservation checks cover overflow, insufficient/misaligned backing, simultaneous
reservation, stale tokens, outstanding tile loans/block writers, generation
exhaustion and preserving backing bytes on release. Separate real playback tests
verify the hook runs before phase alignment/publication and preserves rejection.
The 12-test viewport/candidate/owner-continuation/publication selection passes;
the machine-presentation harness also passes. Private sources pass Cortex-M33
warning checks. The older unrelated frame-wait stub failure remains unresolved.

FW0 Debug builds: RAM 717,456 bytes, ROM 853,608 bytes, SRAM4 15,480 bytes.
The private map modules remain outside the live FW0 source list; these linked
sizes reflect shared playback hooks, not allocation of the private reservation.
No device flash, installed-map startup, STOP2 or 250 ms timing claim is made.
Remaining before live enablement: initialize/evaluate authored world data,
retained text, resource-admitted host allocation and lifecycle binding, executable
map admission/export, and target tests. The private initial path is implemented;
the installed Scene-host map path is still not enabled.

## Private world defaults and operation journal (2026-10-18)

`ps_machine_world_data` initializes a fresh, unpublished Scene world bank from
validated immutable TMW1 metadata. Entity positions retain their full signed-32
world coordinates. Bool/int32 properties occupy dense mutable slots in compiled
record order; static strings have no mutable slot. A binding-time helper maps
metadata property indices to those slots without runtime name lookup. Resolved
Studio edits are already present in the compiled defaults. Bool schemas are
0..1; the current codec's integer schema is the full signed-32 range. No new
range encoding, property type or package opcode is introduced.

Initialization requires a zero-initialized bank and pre-admitted, disjoint caller
arrays. Insufficient capacity or an already active bank is rejected before any
output is written. Fresh Scene setup initializes defaults; republish, shell
resume and STOP return must not call it. The initial-map coordinator tests now
use this initializer and retain a changed property across republish.

Typed committed reads and synchronous private SET/ADD evaluation operate on
numeric camera/entity/property targets. ADD accepts integers only and uses
checked wide arithmetic. Operations settle in authored order, merging repeated
targets into one sorted before/after journal accepted by the existing
`PS_MachineDispatch_AttachWorld`/Resolve path. Live values remain unchanged until
successful logical admission. The evaluator refuses reserved banks, wrong
activation/type/target, invalid values and insufficient unique-target capacity.
Failure leaves the count unchanged but invalidates scratch contents: callers
must reject the transaction, never attach a partial journal. Evaluation does not
reserve the bank itself; Runtime must serialize evaluation and attachment.
Neither guards, graph operation decoding nor event-chain collection are wired
by this primitive. There is no chest-specific behavior or hidden I/O.

Costs remain explicit: 8 bytes per entity position, 4 per mutable value and 12
per property schema, plus the existing world-bank record. One operation is 20
bytes and one distinct journal target 16 bytes. Scratch requires capacity for
all distinct touched targets, including writes that eventually restore their
original value. Sorted insertion is bounded by operation count times journal
capacity; both require admission budgets before live enablement. This is not a
constant-time evaluator or a 250 ms performance claim.

Native tests cover real compiled defaults/Studio edits, strings excluded from
mutable slots, signed endpoints, refusal without mutation, independent chest
values and fresh versus retained lifetime. Fourteen typed-operation cases run
through the real dispatcher, covering coalescing, atomic commit/rejection,
overflow, type/range/target/capacity errors, stale activation and borrowed scratch.
Cortex-M33 warning checks pass. The private source remains outside the live FW0
source list; no new production RAM pool, firmware behavior, target capability,
installed-map admission or hardware test is claimed. Next integration work is
authored graph operands/guards and event-chain evaluation, retained text and the
resource-admitted Scene-host lifecycle before executable map export.

## World writer decision and private chain context (2026-10-18)

Confirmed authoring direction: each mutable camera coordinate, entity coordinate
or primitive property has one declared writer, following existing machine/object
ownership. Other machines read it or send named events to its writer. Ownership
is per target, not per entire map; no machine per entity is required. Existing
flowchart owner tags remain distinct: calling a chart does not lend it the
caller's ownership. Read-only targets may have no writer. Named events retain
their existing capabilities; this decision adds no event payload mechanism.

`ps_machine_world_chain` now supplies the private evaluation context needed by
future graph integration. Numeric bindings are sorted and unique by field/index;
duplicate aliases cannot introduce competing owners. Begin checks targets/types,
owner tags and activation before reserving the world bank. Referenced fields
need not consume ordinary variable slots; omitted fields cannot be accessed
through this context. Bindings, journal and context use caller-admitted storage.

Reads see the latest staged value. Writes check the executing owner and settle
into the existing sorted before/after journal. Invalid access, arithmetic,
capacity or stale origin latches failure for the complete chain. A later valid
operation cannot clear that failure. No live value changes during evaluation.
Abort releases only this context's reservation; Attach synchronously transfers
it to the existing pending dispatcher, which retains the journal until Resolve.
Wrong/absent attachment destinations retain the context reservation for explicit
abort. Scratch must not be reused while dispatcher-owned, including reuse of
the same scratch with a different world bank. All access remains serialized by
Runtime; this is not a cross-thread lock or an independent commit mechanism.

Sixteen native cases cover duplicate ownership, invalid owners/types, read-only
access, machine versus flowchart writes, read-after-write, coalescing, overflow,
capacity, stale origins, latched failure, abort and dispatcher commit/rejection.
They run alongside the existing 23 dispatcher and 14 operation cases. Native
and Cortex-M33 compilation pass with warnings as errors. No production pool or
new live FW0 source is added, and no target timing/STOP2 result is claimed.

This checkpoint does NOT connect graph guards/actions or named-event execution
to the context. Still required: compiled operand references, validation of each
authored writer, interpreter access at the existing action/guard points, and
dispatch ownership from before the first receiver through final admission.
Those paths must reject the whole chain on access failure (not treat a failed
guard read as false), preserve earlier staged writes for later receiver guards,
and release reservations on every ignored/error/replacement exit. Public
authoring schemas/capabilities and installed-map admission remain unchanged.

## Native graph world access and named-event integration (2026-10-18)

The existing graph executor now supports an explicit private native world
descriptor. Ordinary variable slots and byte-sized action targets are not reused
as entity/property storage. Native WORLD actions reference an immutable operation
table using their nonnegative value field; native world guards reference a typed
predicate table with variable=NONE and compare=0. Table entries address numeric
world bindings. Admission validates every binding, predicate and operation,
including unused records, then validates each action's actual machine writer.
Boolean comparisons are EQ/NE only and bool ADD is rejected. This is a native
test/integration representation, NOT a new SMG1 revision or package opcode.
Packed route and flowchart world operands remain rejected. Existing non-world
flowcharts retain their existing execution and ownership rules.

World access is passed explicitly through StageWorld in the machine and
presentation cores and BeginWorld in dispatch. Callbacks are synchronous RAM-only
operations on the reserved private context, never hardware, I/O, reentrant
dispatch or live setters. Later receivers read earlier staged writes through
the same context. A failed read rejects execution; it is not a false predicate.
Existing APIs pass NULL and retain ordinary behavior. Definitions requiring
world access reject execution without a matching access descriptor.

The private WorldChain_Dispatch adapter checks the context's binding types and
writers against the graph, executes the real existing FIFO chain, then attaches
the settled journal before returning PENDING. Every nonpending exit releases its
own reservation, including ignored input, errors and Scene replacement. Scene
replacement discards outgoing world edits; no world values are transferred to
the destination by this increment. Resolve requires an attached world journal
after world-aware evaluation, so accidentally omitting attachment cannot publish
gameplay alone. The original shared gameplay/world commit remains authoritative.

Twelve native graph cases run the real machine, presentation and dispatch stack:
input -> named owner request -> property write -> named reader notification ->
guarded transition. They prove private read-after-write and admission rollback,
wrong-owner/bad-operand/type rejection, false versus failed guards, capacity
failure, stale origin, missing journal, ignored input and replacement cleanup.
This extends the existing 23 dispatcher, 14 operation and 16 ownership cases.
The additional machine/flowchart/candidate/viewport selection passes 21 tests,
including all 50 viewport scenarios. Cortex-M33 warning checks pass.

FW0 Debug build: RAM 717,472 bytes, ROM 854,808 bytes, SRAM4 15,480 bytes.
Relative to the prior recorded build, shared plumbing adds 16 linked RAM bytes
and 1,200 ROM bytes. The private world/map implementation is still outside the
live source list. Private map coordinator/reservation records now measure
304/1,120 bytes because of the pending-transaction attachment requirement.
No device flash, target cadence/STOP2 or worst-case timing result is claimed.
Still required: serialized operand encoding/decoding, authored references and
preview parity, flowchart world predicates/actions, retained map text, resource-
admitted host lifecycle and executable map export. Studio discovery remains
authoring-only; native execution is not evidence of installed-map support.

## Private serialized world operands (2026-10-18)

`world_operands_wire.py` and `ps_world_operands_wire` encode/decode WOP1, a private
numeric operand payload feeding the existing world context and native graph
descriptor. It is not a registered egg chunk, new SMG1 revision, source-project
schema or public authoring capability. Route topology and references to these
tables remain native test descriptors at this checkpoint. No installed loader
calls this decoder and it remains outside the live FW0 source list.

All fields are little-endian, with no native struct casts or alignment assumptions:

- Header (32 bytes): `WOP1`, u32 version=1, total bytes, binding count, guard
  count, action count, expected machine count, expected flowchart count.
- Binding (16 bytes): u32 world field, world index, type, writer. Fields retain
  the private world enum (camera X/Y, entity X/Y, property = 1..5); type is
  integer=0 or boolean=1. Camera index is zero. Writer uses the existing machine,
  flowchart and NONE tags. Bindings are strictly sorted and unique by field/index.
- Guard (12 bytes): u32 binding index, comparison (existing EQ..GE = 1..6), i32
  comparison value. Boolean guards allow EQ/NE and 0/1 only.
- Action (12 bytes): u32 binding index, operation (SET=1, ADD=2), i32 value.
  Read-only targets reject actions; booleans allow SET 0/1 only.

Python never silently sorts/reindexes supplied bindings. References already use
resolved numeric slots; project names and imported identities must be resolved
by subsequent lowering. Exact machine/flow counts must match the caller's Scene.
Unsigned span arithmetic is checked in 64 bits before accessing records. C
validates all records and caller capacities before writing any output, including
unreferenced records. Malformed input and insufficient storage leave both graph
descriptor and every destination array unchanged. Input bytes need only survive
the synchronous decode; decoded arrays must outlive graph execution and loans.

Decoded storage costs 24 bytes per binding (16 for world target plus 8 for graph
type/writer), 12 per guard and 12 per action, plus the graph/storage descriptors.
This is separate from mutable world values and the write journal; the future
host must admit it explicitly. There is no global operand pool or fixed entity
ceiling. Python's maximum output bytes is a host safety budget, not target RAM
admission. Actual map slot/schema identity still requires WorldChain_Begin;
per-action executing-writer validation still requires graph validation.

The Python-generated byte fixture now supplies decoded operands to all twelve
real named-event graph cases, including read-after-write and rollback. Native
checks cover every truncated prefix (also with repaired total length), bad
headers/counts/references/types, insufficient capacity, duplicate targets,
unaligned bytes, full signed endpoints and indices above 65,535. Python codec
tests cover the corresponding valid/invalid rules and output budget. The five-
test selection passes, including the complete presentation/transaction harness;
the decoder compiles for Cortex-M33 with warnings as errors (72-byte individual
stack frame, not a full call-chain high-water measurement).

No public schema/export/preview behavior changes and no hardware claim. Remaining
work includes project-level reference/writer lowering, serialized route/flow
operand references, preview parity and resource-admitted installed lifecycle.

## Private stable-reference lowering (2026-10-18)

`world_references.py` now compiles an imported map and its private WOP1 operands
together. References carry the imported asset identity, field, owner identity and
property identity; object display names are never used for lookup. Entity slots
come from the compiled TMW1 entity records. Mutable property slots follow its
property manifest, skipping immutable strings, matching world initialization.
Existing imported default edits feed the same map compilation.

Bindings declare the expected bool/int32 type and a single writer, identified by
machine or flowchart identity (or NONE for read-only). The caller supplies the
graph compiler's ordered machine/flow identities. Lowering preserves that order
when resolving writer tags; a called flow keeps its own tag, not its caller's.
Actions must identify the actual executing owner and match the declaration.
Native graph validation remains necessary: the private authoring helper cannot
prove that a later route attaches the action to the declared executing machine.

Bindings are sorted by numeric target before operand references are assigned.
Returned binding/guard/action source tuples describe the resulting indices.
Duplicate targets, missing references, foreign assets, changed types, static
strings, wrong writers, invalid boolean operations and signed overflow constants
are rejected. This is pure compilation: failure publishes neither map nor operands.
Reimport requires recompilation; numeric operands must not be reused with a newly
compiled map. Existing public reimport is not yet aware of these private references.

Thirty selected tests pass across reference lowering, operand codec, TMW1, Tiled
import and native presentation. The real named-event/guard/rollback harness now
gets its WOP1 bytes from an imported object property reference instead of a
handwritten numeric fixture (the expected numeric bytes are still asserted).
Cortex-M33 warning checks also pass. No firmware source or linked RAM change,
device flash, timing or STOP2 claim is involved.

This is an internal compiler input API, not new project JSON or Studio discovery.
Public source-graph integration, serialized route/flow references, preview parity
and resource-admitted installed-map lifecycle remain outstanding.

## Private serialized world routes (2026-10-18)

`world_routes.compile_world_machine_logic` attaches the compiled world operand
identities to existing validated machine routes, without changing public project
JSON. Attachments address stable route IDs. Added guards are ANDed with ordinary
route guards. Each outcome explicitly lists ordered insertions at original action
boundaries, allowing a world write before a named SEND; any compiler-generated
Scene-exit request stays last. Existing eight-guard/eight-action capacities include
these additions. Invalid route/operand references, wrong route writers, changed
machine/flow identity ordering, invalid positions and overflow are rejected.
The compiled-reference result now retains ordered machine/flow source identities
so equal counts alone cannot silently bind operands to different owners.

The private output signature is `SMW1`, with the existing SMG1 version 1..5
layouts otherwise unchanged. A world guard occupies the existing six-byte guard
record: variable=255, compare=0, signed value=nonnegative WOP1 guard index. A
world action occupies the existing eight-byte action record: opcode=10,
target/event/reserved=0, signed value=nonnegative WOP1 action index. World values
and target indices remain in the separately decoded WOP1 tables; they do not
consume ordinary variable slots or widen route records.

`PS_SceneMachines_DecodeWorld` with non-NULL world tables accepts SMW1 only.
Normal `PS_SceneMachines_Decode` supplies NULL and continues accepting SMG1 only;
forging the normal signature does not admit world operations without the tables.
The common validator checks all operands and the actual route's writer. Packed
routes execute through the same bounded transaction core and world journal as
native routes. World operations in flowcharts remain explicitly rejected.

Decode uses unpublished caller storage and clears the descriptor on failure.
Successful descriptors borrow both immutable route bytes and world operand tables
until retirement. No allocation or route expansion is added. Decoding does not
publish, access a peripheral, or prove world-bank slot compatibility: the existing
WorldChain context still validates that mapping. The private compiler returns a
logic payload, not an installable map package or a self-contained Scene.

Verification: 32 selected tests pass across private references/operands/routes,
machine transactions, flowcharts and asynchronous candidates. Twelve existing
native world-chain cases now also run through packed routes, including rollback,
wrong writers, invalid references, failed reads, stale worlds, missing attachment,
ignored input and Scene exit. Separately, Python-generated routes execute the
three-receiver named-event/write/guard chain in C. Corruption, every truncated
prefix (also with repaired length), ordinary-decoder isolation and unchanged
ordinary compilation are checked. Cortex-M33 warning checks pass.

FW0 Debug builds with RAM 717,472 bytes, ROM 854,856 bytes and SRAM4 15,480 bytes:
unchanged linked RAM, 48 additional ROM bytes versus the prior recorded build.
Existing unrelated unused-function warnings remain. No target flash or timing,
current, cadence or STOP2 validation is claimed. No installed caller selects the
private decoder; public Studio capabilities/export/preview remain unchanged.
Remaining integration includes world flowchart predicates/actions, public source
validation and preview parity, retained map text and resource-admitted lifecycle.

## Private world-route logic preview (2026-10-18)

`world_preview.create_world_preview` creates the existing `MachinePreview` with
a private world context. It validates the same route attachments used for SMW1
compilation and initializes camera, entity coordinates and dense mutable primitive
properties from trusted compiled TMW1 output. Immutable strings consume no mutable
slot. This is not an independent untrusted-map decoder or a map rasterizer.

The context participates in the preview's existing per-receiver and whole-chain
candidate copies. Later named-event receivers read earlier staged world writes.
Only the normal successful chain publication replaces live preview state; a late
failure discards world writes alongside machine state. Failed world reads reject
the chain rather than masquerading as false guards. SET/ADD use checked signed
32-bit arithmetic, boolean rules and declared writer identity. An explicit caller
write capacity bounds unique modified targets; repeated writes share one slot.
The journal count resets at each external chain, not each named-event receiver.

World actions execute at the same original-action boundaries as serialized
routes. Ordinary actions continue through the existing ordered action engine;
there is no second event dispatcher, new public action kind or flowchart-world
support. Normal previews have no world context. A successful Scene exit discards
the outgoing context using existing destination activation. Automatic map context
attachment on a subsequent return/destination activation is not implemented: this
private factory currently starts one map Scene activation. Retained world state
across map Scene visits is not claimed.

The 58-test selection passes across private references/operands/routes, ordinary
machine preview, native machines, presentation and flowcharts. The same authored
named-event/write/guard case runs through Python preview and serialized C logic;
the resulting world value and machine states are compared directly. Additional
preview checks cover an unaffected second chest, late receiver rollback, read
failure after a write, journal exhaustion, signed overflow after an earlier write,
repeated writes, no-op input, false guards, fresh initialization and Scene-exit
cleanup and independent camera/entity coordinates. Twelve additional ordinary
flowchart-preview tests pass. Native transaction tests continue covering corresponding rollback and
admission boundaries. This is tested logic parity, not exhaustive equivalence or
target timing evidence.

No firmware source or linked memory change; no flash is needed for this increment.
Public Studio discovery/export/source JSON remain unchanged. Map visualization,
public source integration, world flowchart operations, retained map text and the
resource-admitted installed lifecycle remain separate unfinished work.

## Private world operands in callable flowcharts (2026-10-18)

Private SMW1 compilation now accepts world attachments on existing callable
flowchart action and decision nodes. Action insertions preserve original action
boundaries; added world guards AND with the existing branch predicate. Private
postfix token 8 references a validated world guard. Ordinary SMG1 decoding still
rejects world operands without the explicit private world definition.

Each flowchart executes with its own writer identity (128 plus flowchart index),
not its calling machine's identity. Multiple machines may call the same owner
flowchart without gaining permission to write its properties directly. Existing
limits remain: eight actions per action node, sixteen predicate tokens and the
existing bounded flow work budget. Each appended world guard consumes a read
token and an AND token. Nested flowchart calls remain forbidden.

The private preview uses the existing flow executor and candidate transaction.
World writes are visible to subsequent predicates and named-event receivers;
late chain failure discards candidate writes. Repeated writes share one journal
slot. Added world reads are evaluated even when the ordinary predicate is false,
matching native postfix execution: a failed read rejects execution rather than
silently selecting the default branch.

The 75-test selection passes across world references, operands and attachments,
ordinary machines/flowcharts, native machines and presentation. True and false
world-guard fixtures compare native and preview world values, machine states and
flow work counts. Additional checks cover multiple callers, owner rejection,
late preview rollback, failed reads, attachment limits, malformed private tokens
and truncated wire payloads. This is targeted logic parity, not exhaustive
equivalence or hardware timing evidence.

FW0 Debug builds with RAM 717,472 bytes, ROM 855,040 bytes and SRAM4 15,480 bytes:
unchanged linked RAM and 184 additional ROM bytes. No target flash is required
for this private-path milestone; no installed loader selects SMW1. Public source
JSON, Studio discovery/export and map visualization are unchanged. Public source
integration, retained map text and resource-admitted installed lifecycle remain
unfinished.

## Typed world-reference source groundwork (2026-10-18)

`schemas/authoring/world-reference-v1.schema.json` defines a shared reference
value, not a service capability or a new field accepted by Scene project JSON.
`world_reference_source.parse_reference` validates its shape;
`resolve_reference` additionally checks the accepted imported snapshot without
reading Tiled files or compiling tile pixels. Private operand compilation uses
the same target validation. No numeric runtime slot is stored in authored JSON.

A property reference is explicit and typed:

```json
{"asset_id":"world","field":"property","owner_id":"object:2","property_id":"Opened","value_type":"bool"}
```

All references require `asset_id`, `field`, `owner_id` and `value_type`.
Only `property` references require/allow `property_id`; their owner is `map`,
`layer:<positive Tiled ID>` or `object:<positive Tiled ID>`. Primitive types are
`bool` and `int32`; static strings are not mutable runtime operands.
`camera_x`/`camera_y` require owner `map` and type `int32`.
`entity_x`/`entity_y` require an existing `object:<positive Tiled ID>` and type
`int32`. Coordinates remain world coordinates, not display-object positions.
IDs use canonical decimal spelling, without leading zeros. Labels and source
array order never identify targets. Foreign assets, missing owners/properties
and type mismatches are rejected, without coercion or name-based migration.

Writer declarations are separate from reference identity; parsing a reference
grants no write permission. Existing machine/flow owner checks still apply when
lowering actions. Reference resolution does not mutate authored defaults or edits.

Verification: 34 tests pass across source references, private references/routes
and Tiled imports. One optional JSON Schema meta-validation test is skipped
because `jsonschema` is unavailable; schema/parser equivalence is not claimed by
this run. Parser rejection, coordinate/property resolution, compiler bridging,
rename/reorder stability and missing-source-file independence are tested.

Public graph editing is deliberately still blocked. Before enabling it, integrate
these references into project validation and atomic deletion/reimport handling,
then add graph source lowering, service discovery and preview admission. API86,
ordinary project schemas, installed export and firmware behavior are unchanged.

## Reference-safe project transactions (2026-10-18)

The existing `scene.machines.set` path now accepts optional
`machine_logic.world_references` declarations for staged authoring integration.
Each entry has a Scene-local stable `reference_id` and a typed `target` using
`world-reference-v1.schema.json`. The array shape is documented by
`world-reference-declarations-v1.schema.json`. IDs must be unique within the
Scene. An absent or empty array declares no references.

```json
{"reference_id":"chest_open","target":{"asset_id":"world","field":"property","owner_id":"object:2","property_id":"Opened","value_type":"bool"}}
```

These are declarations, not executable guards/actions or writer permissions.
Graph consumers and source lowering remain unfinished. Studio must not expose
runtime world editing based on this source acceptance: service API86 discovery
and its authoring-only map import capability remain unchanged.

Shared validation checks all Scene declarations against the final candidate's
accepted map snapshots before project publication, and also on saved-project
load. `WORLD_REFERENCE_INVALID` identifies the Scene/reference path when a map,
entity or property is missing, ambiguous or mistyped. Property and coordinate
references both protect their owners, including objects with no properties.
No Tiled-file reread or pixel compilation is required for reference validation.

Deleting a referenced map, removing its referenced entity/property or changing
the primitive type on reimport rejects the whole transaction. Existing edit
conflicts still apply. Explicit repair/removal of declarations and map edits may
share one batch; final reference validation does not impose command ordering.
Removing a declaration and deleting its map works in either order. Existing
property-edit conflicts can still require clearing the edit before reimport,
as documented above. Reference validation adds no new partial publication path.

Unreferenced removals, label/order changes and same-type default changes remain
valid. Save/reopen preserves declarations using accepted snapshots even if the
Tiled source file is absent. Failed transactions preserve revision and undo/redo
history. Imported maps still block preview/export; declarations grant no device
capability, resource admission or runtime retention guarantee.

Verification: 74 tests pass across project reference transactions, typed source,
private compiler/preview references, Tiled import, ordinary machines and
flowcharts. One optional JSON Schema test remains skipped (`jsonschema` absent).
No firmware changes or target flash are required.

## Authored world guards/actions to private execution (2026-10-18)

Scene `world_references` declarations may now carry an optional `writer`:
`{"kind":"machine","id":"chests"}` or
`{"kind":"flow","id":"open_chest"}`. Omitted/null means read-only.
The ID must exist in that Scene's machine graph. Multiple declarations for the
same target are rejected; reuse the reference ID instead of creating aliases
that could obscure exclusive ownership. Reads do not require writer permission.
Calling a flowchart never transfers its caller's write authority.

The staged source forms are:

```json
{"kind":"world.compare","reference_ref":"chest_open","operator":"eq","value":true}
{"kind":"world.set","reference_ref":"chest_open","value":true}
{"kind":"world.add","reference_ref":"camera_x","value":8}
```

`world-operand-source-v1.schema.json` describes the shapes. Shared semantic
validation checks declared reference/type/owner, exact literal types and signed
32-bit bounds. Guards support `eq/ne/lt/le/gt/ge`; bool permits only `eq/ne`.
Actions support SET for bool/int32 and ADD for int32 only. Runtime overflow
rejects the private transaction; there is no coercion or saturation.

Route guards may contain world comparisons alongside ordinary guards (AND).
World actions occupy normal ordered action slots in routes, weighted outcomes
and flowchart action nodes. Scene-level schedule handlers cannot write directly;
they can send a named event to an owning machine. Existing limits count world
and ordinary operations together, including the Scene-exit action reservation.

Flowchart decision branches may add `world_guards: [<world.compare>, ...]`.
These AND with the existing `when` predicate. Each adds two postfix tokens, within
the existing sixteen-token bound. This does not expose arbitrary world leaves
inside `any/not/all`; the current private adapter supports appended conjunctions.
Identical world comparisons share an operand-table entry without removing their
individual evaluation/work charges. Nested flowchart calls remain forbidden.

`world_logic_source` validates source and projects it onto the existing private
attachments, WOP1 operands and SMW1 compiler. Action insertion preserves order.
No second event executor or firmware operation is introduced. Ordinary machine
compilation explicitly refuses unlowered world operations rather than dropping
them. Save/load and project transactions retain the original authored operations.
Removing a referenced declaration or writer is rejected when operations need it.

`compile_source` is an explicit private compiler for one referenced map asset.
`preview_source` is a private, logic-only single-activation test entry point. It
uses the existing candidate transaction and preview executor; it does not render
the map. Its copied visual package omits map catalogs only inside this explicit
adapter, leaving the source bundle and public export/preview blocks intact.
Scene replacement is refused by this preview until destination world contexts
are integrated. Multi-map execution and installed admission are not granted.

Verification: 97 tests pass across source/project/reference integration, native
machines, private preview, Tiled import and ordinary machine/flowchart behavior.
One optional JSON Schema test remains skipped (`jsonschema` absent). Authored
route and flowchart fixtures execute in native C and preview; comparisons include
world values, machine states and flow work. Tests also cover false guards,
writer/read-only/alias rejection, combined budgets, ordered SET/ADD, overflow and
late-chain rollback, save/load and unchanged public preview/export blocking.
No firmware source changed; no target flash or hardware timing claim is needed.

Service API86 discovery remains unchanged. Public Studio discovery, admitted map
visual preview, installed lifecycle and export are still separate integration work.

## Installed startup integration in progress (2026-10-18)

The next delivery is an integrated installed-map startup path, not permission to
turn an inspection result into ordinary candidate READY. It must join complete
map/graph validation, combined Scene memory admission, host initialization,
initial publication and borrower-first cancellation/retirement. Public export
remains disabled until that path is exercised. Existing ordinary eggs retain
their current startup path.

The first connection is now implemented: `PS_MachineScene_LoadImageWorld` uses
the existing MGS1 envelope, presentation/object decoder and private SMW1 decoder
with an explicit immutable operand graph. It clears Scene and graph outputs on
failure, including a wrong manifest entry. Ordinary `LoadImage`/`Load` wrappers
continue to supply NULL and reject world logic. This is private image decoding,
not a new admitted envelope, chunk role or installed capability. Map identity,
operand-to-world identity and lifetime remain separate obligations.

`PS_WorldOperands_PlanStorage` accounts for decoded bindings, schemas, guards and
actions after an existing Scene prefix. It checks wire header/count/length and
layout arithmetic, not complete record semantics. `DecodeStorage` rechecks that
exact layout, alignment and input/suffix separation, then performs full operand
validation before writing. Both preserve outputs on refusal. Metadata may occupy
the prefix; unused suffix bytes remain untouched. No allocation, new target pool
or arbitrary operand-count ceiling is introduced. The Scene owner must retain
the region until every graph/context borrower has retired.

Five additional native viewport cases consume a complete Python-generated Scene
image through this decoder, decode its operands into a shared region, initialize
world arrays in that region's suffix, and call `StartStatesWorld`. The resulting
bank drives the existing playback/map path. They cover publication success,
output failure, read failure, cancellation and insufficient journal capacity.
They also exercise malformed-image refusal and exact-fit/undersized/misaligned/
changed operand layouts. These are not installed-host tests: the read source and
final hardware admission remain harness-provided, and initial map publication
is not yet driven by the live host.

Verification: the 24-test viewport/operand/position/selector selection passes,
including 80 native viewport cases. The broader 41-test run has 37 passes, three
skips and one missing-fixture error in the real-audio bench
(`build/studio_pet_machine_bench/pet.peepproj`); it is not a full green suite.
FW0 Debug builds: RAM 717,504 bytes, ROM 856,152 bytes, SRAM4 15,480 bytes.
Two unused-function warnings remain in the unchanged owner-state-machine file.

Still unfinished: executable package association for world operands/positions,
combined resource admission from those records, live host loading/publication
and complete cancellation/retirement integration. Inspection remains inspection;
do not flash for map testing or advertise installed map support from this work.

### Private Scene-to-map graph association

MGW1 now carries the selected Scene's world logic, presentation, operands and
position bindings together. It occupies the existing graph image slot (chunk
role 4); no new chunk number or public export capability is assigned. The
ordinary MGS1 splitter and ordinary installed verifier continue to reject it.
Only explicit `SplitMapGraph`/`LoadMapImage` entry points accept this envelope.

The little-endian 40-byte header contains: magic MGW1; u16 version 1; u16 header
size 40; u32 total bytes, logic bytes and presentation bytes; u16 package-variable
count and reserved zero; u64 referenced map chunk ID; u32 operand bytes and
position-record count. Payload order is u16 package-name string IDs, SMW1 logic,
MPR1 presentation, WOP1 operands, then 16-byte position records. Package IDs use
the existing core variable capacity and must be unique valid string IDs.

Position records contain u32 display-object index, u32 map-entity index and i32
X/Y offsets. Objects are strictly increasing and unique; several objects may
bind the same entity. `PS_WorldPosition_Decode` validates all records against
decoded Scene/map counts before writing unpublished output, including signed
offset endpoints and unaligned wire input. Existing projection still owns
writer-conflict and complete visual-schedule checks; decoding does not bypass it.

The caller obtains the expected 64-bit map ID from the selected Scene's validated
TMB1 binding. A mismatch rejects before Scene decoding. Split results borrow
immutable image bytes. The operand graph passed to LoadMapImage must be decoded
from that same result; the host must still validate actual world slots/types,
resource capacity and every other source association before admission. Neither
structural splitting nor successful Scene decoding is an executable witness.

The private Python `world_scene_wire.compile_graph` encoder accepts already
lowered records. It is not called by public export. Its header/record checks do
not replace parent container, graph, map or presentation validation.

The five complete-image viewport cases now also split MGW1, decode the associated
operands/positions, initialize the Scene and exercise playback. They test wrong
64-bit map identity, every truncated prefix, corrupted header fields, wrong
manifest entry, position bounds, duplicate objects and unchanged output on
refusal. Ordinary decoders explicitly reject the new envelope. The 33-test
codec/viewport/operand/position/selector/map-inspection selection passes, including
80 native viewport cases. FW0 Debug builds with RAM 717,504 bytes, ROM 856,160
bytes and SRAM4 15,480 bytes; no hardware result is implied.

This completes the private association format, not the integrated delivery.
Combined map/graph/resource verification and the live host startup/retirement
connection remain unfinished. Do not commit this working set as installed map
support or flash for map testing yet.

### Combined authored Scene sizing

`PS_SceneMemory_PlanAuthoredMap` now appends decoded WOP1 arrays and position
bindings after the complete resident wire prefix, then uses the existing
viewport/Scene planner for both cache banks, background, world arrays, journal,
text banks and the explicit graphics budget. The map and bank wire prefixes
are counted once. Journal capacity is derived from the operand binding count;
viewport capacity comes from the bound dimensions/gutter, not the current
camera or caller-supplied cache counts. The expected map ID must match MGW1.

This is sizing, not executable validation: the caller still establishes exact
source/Scene association and validates payload records, world references,
projection and resource compatibility. Fixed control records and simultaneous
source/destination Scene loans remain separate accounting obligations.

The five image-backed native playback cases use this combined plan for operand,
position and world/journal offsets. Their 64-KiB test array is test backing only,
not a firmware pool or new admission ceiling. Cache/output fixtures remain
separate, so these cases do not prove full live-host storage integration.
Exact-fit, one-byte-short, overflowing prefix, missing resident metadata and
mismatched-map refusals are checked, with unchanged plan output on failure.

The same 33-test selection passes, including Cortex-M33 compilation of the
planner. The FW0 build reports no work: this private planner is not yet part of
the installed host path. No hardware test or installed-package capability is
claimed. Combined executable validation and live startup/retirement remain
unfinished; no flash or commit checkpoint yet.

### Joined unpublished map-Scene preparation

`PS_MachineMapScene_Prepare` now consumes one loaded MGW1 image and bound map
metadata within the same retained Scene-region prefix. It decodes that image's
operands, loads the Scene, computes the complete resource layout, decodes its
position bindings and initializes mutable world storage in the planned suffix.
The existing world-chain checks validate referenced fields, indices, types and
writer identities against that actual initialized map, before selecting visuals.
No world reservation survives the synchronous call.

`PS_WorldPosition_CheckBindings` shares the existing projection's Scene-wide
position ownership and override checks. Without activation actions, preparation
also builds the initial projected schedule. With activation pending, it leaves
the schedule invalid: only the subsequent activation transaction can judge the
resulting visual State. Preparation does not post or execute activation events,
publish anything, reserve map caches, read pixels, or return a Scene loan.

The caller still proves exact source/catalog/binding association, all payload
integrity, sprite working-set feasibility and cross-Scene resource compatibility.
This function is not an installed/executable-package witness. All controls are
stationary caller-owned records, disjoint from the region; no new static pool.
Successful records and their prefix/suffix storage remain borrowed until every
consumer retires. Failure clears unpublished descriptors and invalidates the
schedule; it preserves the immutable prefix, but may alter unused suffix bytes.
An already-loaded destination is refused without overwriting it.

The image-backed native playback cases now use this joined preparation step
instead of assembling startup by hand. Checks cover missing entities, invalid
position references, competing position writers, metadata outside the retained
prefix, wrong map identity, insufficient capacity, repeated initialization and
activation deferral. The complete prefix is compared before/after failures and
success. Cells/cache/output still use the existing test harness; physical
Storage/Display and the installed host lifecycle are not exercised here.

### Full-container inspection integration

The explicit `PS_MapInspection_BeginChecked` path now runs joined map-Scene
preparation inside the existing all-Scene verifier. Its `PS_MapSceneCheck`
adapter reads each MGW1 Scene's bound metadata using the verified pinned parent,
copies only those metadata prefixes into the candidate arena after the core
image, and performs the world/reference/resource checks above. Ordinary MGS1
Scenes still use their existing decoder. Shared package-variable declarations
and Scene-exit compatibility are checked by the same cross-Scene validator.
The subsequent map-content pass still checks every bound cell block and tile,
including hidden/offscreen/unused content; graph validation does not replace it.

Inspection has an explicit retirement turn between Scenes. All metadata reads
and aggregate borrows retire before decoded records or the candidate arena are
cleared/reused, including cancellation, deadline expiry, source identity loss,
parent closure and backend failure. A single outer deadline covers all passes.
The adapter's Runtime/dispatch/control records are stationary caller scratch,
not firmware pools; its synthetic activation identities are validation-only.
Its maximum-byte counter covers one Scene, not simultaneous Scene replacement,
and graphics bytes are an explicit caller budget rather than a sprite proof.

Complete-container tests cover two and eight MGW1 Scenes, including rejection of
an unselected Scene's nonexistent entity, mismatched property type and wrong
map identity. They exercise cancellation before/after read execution, timeout,
parent closure, backend error, source changes and reuse after retirement.
Ordinary full/catalog-only startup still rejects these private map packages;
normal candidate Result, ReleaseScratch and ReleaseCatalog remain unavailable
to the inspection path. PASSED is NOT executable admission or permission to
publish a Scene, even with these additional semantic checks.

Verification: the 54-test wire/viewport/world/inspection/package/candidate/metadata
selection passes, including Cortex-M33 compilation of the new adapter and
verifier paths. FW0 Debug builds with RAM 717,528 bytes (+24), ROM 856,712 bytes,
and SRAM4 15,480 bytes. The two pre-existing unused owner-driver helper warnings
remain. No hardware, optical timing or power result is implied.

Live host startup, initial frame/output admission and runtime borrower retirement
are still not connected. Do not flash this working set for map testing yet.

### Drained map retirement boundary

`PS_MachineMapJob_Close` now provides final Scene retirement after playback has
cancelled/resolved/retired its transaction and downstream output consumers have
detached. It refuses active transactions, pending package reads, held frame
scratch and quarantined ownership. It then detaches the current viewport and
drains both banks in bounded continuations before clearing the frame binding's
background reference. CLOSED disables further preparation/staging and permits
the existing map storage reservation to be released. The shared package pin,
aggregate metadata borrow and encompassing Scene loan remain host-owned; this
operation does not release them. It is not a shell pause or STOP transition.

The native viewport suite covers closing during a transaction, executing read,
output preparation and held scratch; it also checks quarantine, changed
background identity, generation exhaustion, successful cleanup, idempotence and
refused reuse. All 80 native modes and Cortex-M33 compilation pass with unchanged
map control sizes. This is not live-host, hardware or power validation.

Host inspection confirms that ordinary startup builds its initial program before
frame preflight, then commits the loader candidate separately from first live
publication. The map path must preserve that distinction while running world
activation and map preparation. Its executable resource admission must precede
that wiring: checked inspection is still insufficient, particularly for graphics
working-set requirements and simultaneous source/destination Scene storage.
No ordinary startup, shell, power or package-admission behavior changed here.

### Selected-state graphics sizing

The shared sprite loader now exposes `PS_EggSpriteLoad_Plan`, using the same
validated AST1 geometry, mask and source-range checks as actual frame loading.
It reports exact pixel/mask bytes and offsets without reading pixels, reserving
an arena or producing a drawable view. Failure leaves its output unchanged.

The existing `PS_SceneViewsLoad` path uses this planner after collecting and
deduplicating the selected waiting program's frames (or one transient model).
Each bounded PLAN continuation checks one frame. The complete set must fit
before any pixel read begins. Warm residency still uses the same one-time
capacity eviction, but an oversized union is discarded before reading frames
that would immediately be discarded. A cold oversized set fails without any
pixel writes. Cached pixels remain subject to the existing source identity,
exclusive scratch and Display retirement rules. There is no new sprite pool,
asset-count ceiling or enumeration of unrelated visual combinations.

This changes ordinary frame preparation as well as the eventual map consumer:
there is an additional bounded metadata pass within the original deadline.
It is selected-state working-set sizing, NOT proof for all possible States,
full map executable admission, LPBAM feasibility or a 250-ms timing result.
The existing host preflight receives the check through its normal frame loader;
map activation/host wiring and source/destination overlap admission remain open.

FW0 Debug builds with RAM 717,536 bytes (+8), ROM 857,096 bytes and SRAM4 15,480
bytes. Native coverage includes exact-fit and undersized sets, duplicate frame
IDs, masks, warm reuse/eviction, invalid later-frame metadata, cancellation,
timeout and source identity changes during planning. No hardware claim.

### Referenced-tile export and remaining working-set work

Private TMW1/TTB1 compilation now shares a deterministic selection of nonzero
source GIDs referenced by tile-layer cells, including hidden layers. Sorted
source GIDs become dense one-based wire IDs in both cell blocks and graphics.
Zero remains an empty cell. Source snapshots, object identities and property
identities are not rewritten. The host provenance manifest records contiguous
`(wire ID, source GID, count)` runs over the selected tiles only.

Unused atlas tiles are neither converted nor included in the tile catalog.
Entirely unused atlases need not be opened by the graphics compiler. Referenced
atlases retain geometry and conversion validation. A map with no referenced
tiles has an empty catalog; the private native wire readers accept this without
a fabricated tile, and all nonzero tile lookups remain invalid in that catalog.

This reduces package size and metadata but does not solve runtime residency by
itself. The shared tile-pixel step below replaces duplicated tile banks while
keeping current and pending references valid until Display retirement.
Tile descriptors and cell blocks should be fetched
on demand rather than retaining the entire atlas catalog. Mutable world state
must remain independent of graphics eviction. The 64-KiB workspace is a current
resource, not a new maximum map or atlas size. Real FW4 maps are read-only
workload references; this change does not enable map playback or demonstrate
the 250-ms target on HW6.

### Shared current/pending tile pool

`PS_MapStorage` now reserves one Scene-owned tile pool plus two independent
viewport reference lists. Each immutable tile slot supports two independently
numbered, non-wrapping loans for the current/pending overlap. A third borrower
refuses. Returning one loan does not invalidate the other; writes and explicit
invalidation refuse while either loan exists. The pool outlives both views.

Viewport preparation first searches for an exact source/lease/bank/chunk/tile
identity match and borrows it without pixel reads. On a miss, it selects the
first unborrowed, writer-free slot with sufficient payload capacity and usable
token history. It never evicts a published or pending loan. Pool exhaustion
fails the candidate through the existing drain path, leaving published pixels
and world state unchanged. Pending read cancellation retains the writer until
the destination has retired. This is fixed-slot caller-owned storage, not a
heap, background prefetch or retry mechanism.

The explicit `tile_slots` budget now means the current/pending union. Automatic
camera-independent planning reserves the smaller of the referenced catalog
count and twice the single-viewport bound, covering disjoint camera jumps.
That is conservative storage admission, not a request to load every slot.
Cell blocks still have separate per-viewport banks; the full tile wire catalog
is still resident. On-demand descriptors, further working-set sizing, real-map
benchmarks and installed-host integration remain outstanding. No map-size cap
or target capability is introduced by this step.

Validation: 38 Python test methods pass, including 88 native viewport modes and
Cortex-M33 compilation. Added cases cover zero additional tile reads on shared
overlap, either retirement order, a third borrower, exhausted token history,
insufficient pool capacity, partial-borrow cancellation, cancellation during a
new tile read, read failure, and composing after the old view retires. ARM sizes:
each per-view tile reference is 32 bytes (formerly a 124-byte embedded record),
each shared cache slot is 100 bytes, and the map reservation control is 1,312
bytes. These figures exclude pixel payloads and other Scene resources. FW0's
ordinary build has no work to rebuild because this private map path is not yet
linked into the live host; native ARM compilation is the code check here.
There is no hardware, cadence, power or 250-ms claim.

### Bounded tile descriptor decoding

The private TTB1 reader now separates header-only validation, descriptor offset
calculation, and validation of one fetched 16-byte descriptor. Header validation
needs only 32 bytes and retains no pointer (`metadata=NULL`). Resident-table
lookup refuses that view instead of treating the bytes after the header as a
resident catalog. A decoded descriptor contains copied values only.

Header checks cover table arithmetic, geometry and possible total pixel/mask
sizes. Individual descriptor checks cover ID, record size, planes, flags,
payload range/alignment, mask adjacency and the first/last payload boundaries.
They cannot establish adjacency between unread neighbouring descriptors. Full
`PS_TilesetWire_Open` continues to validate the entire canonical sequence and
exact payload coverage using these shared checks. Package integrity and source
identity remain separate obligations; header-only success is not admission.

Tests compare independently fetched descriptors with the resident decoder and
cover truncation, overflow, empty catalogs, malformed masks/ranges, unchanged
outputs on refusal, and whole-table rejection of overlapping records that are
individually in bounds. A synthetic million-entry catalog is addressed using
only its header; this is an arithmetic/memory-access test, not a target capacity
claim. The asynchronous descriptor read phase follows below; removal of the
catalog from metadata loading/inspection is still pending.

### Asynchronous per-tile descriptor loading

`PS_TilesetLoad` now accepts either a resident validated bank or a header-only
bank. A cold header-only load reads the selected 16-byte descriptor through the
existing package read broker, validates it and destination capacity, then reads
the full pixel/mask payload. Descriptor reads can be split by the broker's
existing request capacity. Both phases use the original deadline, source lease
and cancellation/drain path; no retry or deadline restart is introduced.

Each shared cache slot retains its own 16 descriptor bytes. Borrow and drawing
validate that record instead of looking into the full atlas table. Exact warm
cache hits read neither descriptor nor pixels. The descriptor is a pending
read destination too: cancellation cannot release its writer before that read
retires. Bad descriptors and insufficient payload capacity fail before pixel
writes. Header-only viewport preparation conservatively selects slots large
enough for both planes until the fetched descriptor establishes opacity.

The viewport compositor supports header-only banks. Native coverage overwrites
the original header/table buffer after decoding, then loads, publishes, shares,
retires and composes using the header-only view and per-slot descriptors.
Thirty test methods pass, including 89 viewport cases and Cortex-M33 compilation;
the expanded tile-loader suite separately passes all 28 modes. Cases include
split descriptor reads, warm reuse, queued/executing cancellation, source loss,
malformed descriptors, capacity refusal, read/submit/finish errors and one
deadline spanning descriptor and payload phases. ARM shared slots are now 116
bytes; the viewport pair is 736 bytes and reservation control is 1,328 bytes.

The following step removes the catalog retained by `PS_MapMetadata`, its
inspection consumers and Scene sizing. Live-host map integration and hardware
timing remain outstanding.

### Streamed canonical catalog inspection

`PS_MapMetadata` now retains only the 32-byte raw bank header and a decoded
header-only bank view. It walks the descriptor table through a reusable 16-byte
job buffer before READY, checking each descriptor, exact adjacency to the
previous payload and final coverage of the bank. No cells or tile pixels are
read by this scan. The bank buffer capacity no longer scales with tile count.
The scan still reads every descriptor: it removes residency, not validation.

Each continuation performs one bounded read/validation step under the original
deadline and source lease. Cancellation during a descriptor read retains the
job destination and Scene loan until that read retires. The job adds two scan
counters and 16 scratch bytes. The returned bank has no pointer into scratch.

Package inspection validates tile payloads through the header-only loader.
Scene semantic inspection copies the map prefix but no tile catalog, and Scene
sizing excludes nonresident catalog bytes. Header-only slot sizing conservatively
reserves pixel and mask planes; mutable world data and publication retirement
are unchanged. An accepted Scene loan still accounts for its retained 32-byte
raw header; decoded control records remain separately budgeted.

Validation: 30 test methods pass across metadata, package inspection, viewport,
tile-loader, graphics and composition suites, including ARM compilation. The
expanded metadata suite passes 42 native modes, including later-descriptor
overlap/range faults, seven-byte reads, an empty catalog, pending-read retirement
and a 4,096-tile catalog with a 65,568-byte table using only a 32-byte bank buffer.
Both package inspection fixtures also use actual 32-byte bank buffers. This is
not a claim that the whole map working set fits 64 KiB, nor hardware timing or
installed map support. Real-map working-set/read-volume benchmarks and live-host
integration remain the next work.

### Compact viewport tile references

Real FW4 map sizing (168x144 viewport, one-tile gutter, 8x8 cell blocks)
identified duplicated control storage as the next RAM cost. Town references
161 distinct tiles in total, with a peak of 104 in an in-bounds viewport.
Its conservative shared-pool reservation was 64,332 bytes, excluding Scene
metadata, logic and reservation control. This is sizing, not measured HW6 time.

Each current/pending tile reference now stores only the shared cache pointer
and its independent loan token: 8 bytes on Cortex-M33 rather than 32. The
compositor derives a temporary pixel view from the retained slot descriptor.
This performs no broker read and creates no new loan. Validation checks the
existing token, source identity, writer/valid state, descriptor and capacity
before composition. Original loans still bound all consumer lifetimes;
cancellation, retirement and package identity snapshots are unchanged.

Town's reservation consequently becomes 56,604 bytes (7,728 bytes saved).
Outdoor becomes 31,212; Pet House 27,552; Market 14,472; Inside Building 26,520.
These are conservative cache/background reservations, not whole-Scene totals
or a guarantee of fitting the accepted Scene loan. Shared identity and cell-block
bookkeeping remain separate opportunities. Native tests cover independent
loans, stale-token refusal, source changes, capacity refusal, unchanged output
on refusal and zero reads while deriving views from a parked package.

### Shared tile-pool source identity

The package parent, broker port, source identity and lease snapshot now live in
one stationary pool record. Both current and pending viewports refer to slots
in that pool; neither viewport owns the identity lifetime. Per-slot bank, tile,
descriptor, writer and independent loan tokens remain local. Source/lease/port
comparisons retain all previous fields, and pending-read source loss still
quarantines the writer until safe retirement.

When a new source identity is encountered, Begin first checks every member slot
for outstanding writers or either loan. Any live member prevents refresh with
no mutation. Once all are retired, successful Begin invalidates every old slot
and captures the new identity. Token sequences are preserved. Ordinary warm
loads require no pool-wide scan or new reads. The package inspection single-slot
cache uses the same mechanism with a one-member pool.

Cortex-M33 slots are 60 bytes rather than 116, plus one 68-byte identity record
inside reservation control (with padding, control grows from 1,328 to 1,392 bytes). Town's
cache/background reservation falls from 56,604 to 47,588 bytes; including that
control record the comparison is 57,932 to 48,980, a net saving of 8,952 bytes.
Scene metadata and logic are still additional. Tests exercise refresh refusal
with a neighbouring loan or queued writer, pool-wide invalidation after both
viewports retire, token-history retention and unchanged warm pixel-read counts.
This is private map preparation, not live-host integration or hardware timing.

### Shared cell-block working set

Current and pending viewports now keep separate block references and borrow
cell payloads from one shared pool. An exact source/map/layer/block-coordinate
hit borrows the existing block without another read. Each slot has two distinct
non-wrapping loan tokens; returning either cannot invalidate the other. A third
borrow refuses. A miss selects only an unborrowed, non-writing slot. Read errors
and cancellation retain their destination until broker retirement; they do not
invalidate neighbouring retained blocks.

The Scene planner reserves the smaller of twice the per-window block bound and
the total visible map blocks. This covers non-overlapping current/pending
windows, not just scrolling overlap. The raw MapStorage blocks argument now
denotes that union capacity. It is not a map-size limit or a whole-map load:
only requested blocks are populated. No free slot means a refused candidate,
never eviction of data still used by the current presentation.

Cortex-M33 block references are 28 bytes and shared block slots 108 bytes.
Town's 27-slot union brings its cache/background reservation to 38,192 bytes,
from 47,588. Reservation control is 1,408 bytes (previously 1,392), so the net
saving including control is 9,380 bytes; the combined total is 39,600 bytes.
Scene metadata, world logic and other graphics remain additional. These are
RAM calculations, not target timing or installed-map admission evidence.

Native coverage includes zero-read identical-window preparation, independent
retirement, third/stale loan refusal, insufficient-pool refusal, partial-borrow
cancellation, exhausted tokens, and cancellation/read failure with a pending
new block beside an unchanged published block. The existing framebuffer,
metadata, package inspection and ARM compilation checks remain applicable.

### Complete authored-Scene sizing before host integration

A reproducible native fixture combines the existing authored camera/entity
logic with a Town-sized workload: 20x20 cells, three visible tile layers,
161 referenced 16x16 tiles, two entities and a one-cell viewport gutter.
This is synthetic test content, not a conversion of the archived Town map.
It uses a header-only tile bank and the actual MachineMapScene preparation
and SceneMemory planning functions. No cells/pixels are read during preparation.

On the 64-bit host build, the breakdown with an explicit 256-byte graphics
allowance is: 1,988 resident wire bytes; 2,096 metadata/decoded bytes including
alignment; 46,048 map-cache/background bytes; 80 world/journal bytes; zero
additional text bytes; and 256 graphics bytes, totalling 48,480 arena bytes.
Exact-capacity preparation succeeds and one byte short refuses. A separate
8,192-byte graphics allowance is exercised too; neither allowance is an
authoring limit or measured sprite requirement. Scene-pair arithmetic accepts
the map plus a small second reservation and refuses two full map reservations
in 64 KiB; it must not assume the source Scene has already been reclaimed.

These host arena numbers are not Cortex-M33 sizes. ARM compilation separately
measures reservation control at 1,408 bytes and prepared map-Scene control at
312 bytes, additional to the arena and existing host Scene/runtime controls.
Live-host integration must budget simultaneous controls and accepted loans.

Integration review: CandidateWorkspace_Scenes and the existing MachineMemory
owner handshake already support a first region plus the remaining region.
The live host currently chooses a 32-KiB first region and follows ordinary
Scene verification/loading. Map inspection remains inspection, not READY
playback admission. Integration must select verified complete-Scene budgets,
use the existing unequal split, retain the checked map preparation and wire
its transaction/retirement into the host. No alternate allocator or whole-map
resident load is required. Installed map support is still not enabled.

The private Scene checker can now retain caller-owned sizing records for each
checked Scene, rather than only its largest map reservation. Records contain
arena bytes, alignment, the explicit graphics allowance and the map/ordinary
classification. Access is tied to the same pinned package source and lease;
closing, unpinning or changing that identity invalidates access. A record is
not whole-package success or a sprite-admission witness.

Ordered-pair sizing retains the complete source reservation while aligning
the destination after it. The caller must align the shared arena base for
both Scenes. Exact fits succeed; insufficient capacity refuses without
changing outputs. This calculation neither resizes live loans nor reclaims
the source. Tests cover record capacity, source/lease changes, close and
inspection reuse. Connecting these records to live-host admission remains
outstanding.

Selected-program graphics sizing now reuses SceneViewsLoad's existing
deduplication and EggSpriteLoad metadata planner through BeginSizing/Sizing.
It accepts either a waiting program or a single render model, uses private
descriptor/projection scratch, and submits no pixel reads. The SIZED result
reports distinct frame count and pixel/mask bytes; descriptor/control storage
must still be budgeted separately. SIZED cannot produce renderable views.
Release preserves the pinned parent; cancellation/failure follows the existing
Close/drain lifecycle. Source and lease changes invalidate the sizing result.

This is the actual requirement for the selected program/model, not a union of
every State or proof that every future transition fits. Map Scene inspection
can now supply private sizing scratch and measure its prepared initial program.
It first prepares with a zero-byte graphics suffix, then replans that trailing
region from measured pixel/mask bytes without moving decoded borrowers. Records
include measured/unmeasured status and distinct sprite frame count. Scenes with
pending activation actions retain the explicit fallback allowance, marked
unmeasured: inspection must not size the temporary pre-action visual State.
Ordinary Scene records also remain allowance-based. Descriptor/control scratch
is external and additional, not silently included in the pixel count.

The joined native test covers nonzero sprite requirements, repeated inspection,
zero pixel submissions during sizing, and cancellation, timeout and source
changes while sizing retains its metadata/program borrowers. Installed map
playback remains disabled; these records are not launch admission.

MapJob now exposes StageEntry for the host's unpublished destination. It uses
the coordinator's existing world context, journal and position bindings to
invoke WorldPosition_Activate. PENDING retains the resulting program/effects
and prospective world changes for sizing followed by the existing output
begin/take/resolve/retire lifecycle. It does not start I/O or publish output.
An already-current viewport, busy workspace, pending entry or completed
coordinator cannot be used for a new entry attempt. Missing required local
time refuses before consuming activation. IGNORED still needs ordinary initial
projection; it is not proof that output was prepared.

Native authored-entry cases now use this coordinator entry point for successful
publication, output failure, read failure and cancellation. They check that
source pixels/world state remain unchanged until successful resolution, that
duplicate staging is refused, and that Scene cleanup cannot overtake pending
entry. The live host still needs to bind this path and retain destination
controls/loans through retirement; installed map launch is not enabled here.

Completed map inspection now has an explicit ReleaseScratch handoff. It saves
the pointer-free inspection summary and exact source lease, clears core/map
scratch references, and retains the stationary parent/catalog/read window.
Released Scene and metadata bytes may then be reused; later Close drains only
the retained parent and does not erase those bytes. Result remains available
while that same source lease is VERIFIED or PARKED. Source/lease changes refuse.
The ordinary READY result and ordinary scratch-release entry points still
reject this map path. RETAINED is a lifetime state, not executable admission.

Native coverage checks premature/repeated release refusal, source/lease changes,
parked result access and scratch poisoning followed by close. The host still
needs a map-specific catalog/output admission receipt before installed launch;
it must not pass this inspection result to ordinary verified-startup admission.

The private loader now has distinct PrepareMapMachineCandidate and
CommitMapMachineCandidate entry points, sharing the existing catalog transaction.
Preparation requires completed checked inspection and copies validated audio
descriptors before scratch retirement. Neither preparation nor inspection
publishes the catalog. The host commit callback must confirm destination,
resource and output admission while the previous catalog remains active.
The exact source pin is checked again after that callback. Ordinary and map
commit entry points reject each other's tokens without consuming them; shared
cancellation still applies. No synthetic resident egg identity is created.

Native coverage uses a real inspected map container with audio: incomplete or
unchecked inspection, inconsistent map source, rejected admission, pre/post-
callback lease changes, wrong token/kind, re-entry and duplicate commit all
refuse. A successful commit after scratch poisoning retains copied audio
descriptors. This is the catalog boundary only: live host destination/output
wiring and installed map enablement remain unfinished.

### Live-host startup preparation integration

The installed host now uses MachineFrameBinding's explicit preflight variant
for its initial frame preparation, rather than separate host-owned Display
callbacks. It shares the playback loader, scratch acquisition, resolved-text
binding and terminal retirement path. Preflight has no live admission context:
it cannot publish a frame, deliver audio or fabricate an active Scene identity.
After successful retirement the host clears that binding before configuring
live playback. Failed or uncertain retirement never permits scratch reuse.

Display preflight also accepts a borrowed native map background through
BeginPreflightBackground. It follows the existing mode-8 queue and completion
receipt, including sticky cancellation and late completion. The background
remains immutable through retirement. This lets the map coordinator target the
same preparation interface before initial Scene publication; it does not yet
connect checked map loading to installed launch.

Native tests exercise ordinary/background preflight success, cancellation,
Display refusal, queue refusal, immediate completion, wrong view ownership and
invalid background sizes. They check no publication/audio side effects and
exact scratch retirement. Live-host regression coverage exercises entry actions
once, deferred startup, pending-read cancellation and replacement. Hardware
verification of canonical-pet startup/resume on this shared path passed: the
user observed normal animation, return to STOP2, and shell entry/exit after
flashing. This is ordinary-package regression evidence, not map playback
qualification; installed map playback remains disabled.

### Checked map catalog pause for owner reservation

Checked map inspection can now begin with only its read window and core
metadata scratch. It pauses at CATALOG before borrowing Scene scratch or
starting map metadata/payload reads. ContinueScenes supplies the subsequently
accepted Scene arena and map storage without moving the verifier or reopening
its source. The original deadline includes the owner-reservation wait; neither
continuation nor repeated Step grants a fresh budget. Cancellation and timeout
before the loan drain the existing parent without touching absent Scene bytes.

This path requires the explicit Scene checker. Its terminal witness remains
INSPECTED/PASSED, not ordinary READY, and ordinary ReleaseCatalog refuses it.
The separate checked map catalog transaction and output admission are still
required. Native cases cover delayed continuation across tick rollover, busy
storage refusal, repeated continuation refusal, cancellation before a loan,
and expiry both while waiting and at continuation. Existing ordinary verifier
and candidate regressions pass. FW0 builds with unchanged RAM allocation.

This is a prerequisite for the host's owner-controlled reservation, not the
live launch connection itself. Runtime still selects ordinary BeginCatalog.
Do not enable map routing until the host provides appropriately sized accepted
Scene loans, loads map metadata and retains its working set through gameplay
and retirement. The ordinary 32/32 KiB split is not a map-size contract; total
package/map bytes remain independent of the loaded working-set capacity.

### Host-owned full-arena inspection loan

The private host inspection bridge now requests the existing complete 64 KiB
Scene workspace through the Runtime/Storage owner exchange. Full-capacity
reservation publishes one accepted bank, not a zero-length second loan. The
workspace, transfer and owner adapters still reject reclamation while Runtime
holds the loan. Normal smaller reservations retain their two-region behavior.
No live resize or payload move is introduced.

PlanMapInspection binds the host's unpublished Scene/runtime/dispatch controls
to the required checker and continues the same pinned catalog inspection. It
checks source identity, refuses duplicate reservations, and samples the kernel
clock after the bounded owner exchange so reservation time counts against the
original deadline. Failure retains the request for normal retirement.
CancelMetadata drains the registered inspection before host memory is returned.

After PASSED, ReleaseMapInspection retires inspection scratch and returns the
full-arena loan while retaining the stationary verifier and source pin. Refused
owner return remains retryable without releasing the pin or repeating checks.
Required summaries/budgets and any map catalog preparation must be obtained
before discarding their inspection witnesses; this function does not itself
prepare or publish a catalog, reserve playback regions, or load a destination.

Native coverage executes the production host bridge from a seeded unpublished
startup boundary with a real checked map container and real workspace transfers.
It reserves an inspection working set above 32 KiB using an explicit graphics
allowance (not measured graphics demand), checks identity/duplicate refusal,
owner-wait expiry, refused return, and cancellation with a delayed read. It
then demonstrates return followed by a 45000/20536-byte reservation. Separate
tests execute the production RTOS/Storage exchange, including single-bank
installer reclamation. Ordinary full-host startup/replacement tests also pass.
These are native lifetime/capacity checks, not hardware map playback evidence.

FW0 includes the private inspection implementation and builds at RAM 717592 B,
ROM 875856 B, SRAM4 15480 B. Hardware regression of this owner-memory change
passed with the existing canonical pet: normal animation/selection, return to
STOP2 after release, and shell entry/resume. This does not qualify map playback.
Runtime still selects ordinary BeginCatalog: the retained map load,
initial output admission, gameplay/replacement lifetime and private map fixture
remain to be connected before map launch is enabled.

### Inspection budgets match retained loading

The inspection checker now reserves the same wire prefix as the retained
BeginScene loader: core Scene image, complete binding table, map metadata prefix,
and the 32-byte tileset header. Decoded controls and working-set regions follow
that prefix. Previously inspection omitted the binding table and tileset header
from its Scene arena, so its budget could understate a later retained load.
Both the explicit graphics-allowance and measured-graphics paths use the corrected
layout. Separate inspection I/O scratch is not charged as retained Scene data.

Native regression coverage loads every inspected fixture Scene through the real
image and retained metadata loaders into an owner-accepted loan. Exact budgets
(rounded to the owner's four-byte granularity) prepare successfully and match the
inspection byte/alignment result. The next smaller aligned loan refuses
preparation; the other bank remains untouched. Tests cover both graphics-sizing
paths and retire metadata borrowers before returning memory.

This corrects private loading capacity accounting, not a new map/package size
limit or public launch capability. FW0 RAM remains 717592 B and SRAM4 15480 B.
Hardware map playback remains unqualified; no power policy or installed package
routing changes are part of this correction.

### Private retained entry-Scene host handoff

LoadMapVerified now connects a host-owned PASSED inspection to an unpublished
retained entry Scene. Before discarding inspection scratch it prepares the
existing map catalog/audio transaction and copies the checked catalog and
per-Scene budgets. It returns the full inspection loan, obtains an entry-sized
loan through the existing Storage exchange, loads the core image and retained
map prefixes, and calls the world-aware MachineMapScene preparation path.
Map cells and tile pixels are not loaded wholesale. The unused second region
is not a promise that every destination fits; replacement admission is separate.

The caller supplies stationary startup controls outside the Scene arena, kept
through cancellation. One load deadline spans owner waits and both loaders;
continuations cannot refresh it. Refused owner return is explicitly retryable,
but acquisition/load failures latch for retirement. A metadata borrower holds
the complete retained working set. Cancellation clears unpublished consumers,
returns that borrower, drains actual metadata writes, then closes the image and
shared inspection parent. RAM return remains the host's normal retirement step.

READY means a decoded, unpublished destination, not executable admission.
CompleteVerification explicitly refuses this private path. No entry actions,
viewport reads, output publication, gameplay or map launch routing are enabled.
The next connection must stage entry through the map coordinator and admit
initial rendering before publishing; ordinary sprite-only startup is not a
fallback for a map Scene.

Native coverage runs the production host handoff from a seeded unpublished
BeginReader boundary, with real inspection, catalog transaction, owner loans,
image/metadata loaders and world preparation. Cases cover explicit and measured
graphics budgets, refused inspection return, owner-wait expiry, stale budget
identity, image/metadata cancellation with delayed actual writes, and expiry
while a metadata write is in flight. The live catalog remains unchanged and
ordinary completion refuses even with the parent parked. This is not hardware
map evidence or a complete executable map launch.

The private control is not yet instantiated by Runtime. Its eventual static
storage must be included in the integration RAM budget; current FW0 build RAM
is 717592 B, ROM 876224 B and SRAM4 15480 B. Installed routing is unchanged.

### Admitted viewport dimensions reach the coordinator

The map coordinator now requires explicit width/height alongside gutter, using
the same values as retained Scene cache planning. It no longer substitutes the
display canvas dimensions when beginning viewport reads. Zero dimensions refuse
configuration without changing the job or frame binding; there is no implicit
full-screen default. Existing full-screen callers pass the canvas dimensions
explicitly. This is a private configuration change, not a new package field,
map-size limit or public authoring capability.

The background remains one native display frame, cleared white before map
composition. The existing compositor clips to both that frame and the admitted
viewport. Gutter data can be cached without being drawn beyond the visible
viewport. Total map dimensions remain independent of this visible window.

Native regression coverage connects checked inspection to exact-sized retained
Scene loading, cache reservation, the real map coordinator and viewport loaders,
and composition for 7x5, 19x11 and 144x168 windows with zero/one-cell gutters.
Both explicit and measured graphics budgets are exercised. It checks actual
viewport dimensions, white pixels outside the window and full retirement before
returning the Scene loan. Only downstream Display receipts are simulated; this
does not qualify hardware output. Existing full-screen coordinator cases remain
covered. FW0 build memory totals above are unchanged.

### Private host entry and initial map output

PrepareMapOutput now connects the retained host destination to the map
coordinator using a caller-supplied preflight frame binding for the same pinned
parent. It reserves the map cache/background region from the retained Scene
plan and uses its binding's exact viewport dimensions/gutter. The caller still
must provide the real bounded frame-loader scratch and preflight configuration;
Runtime launch routing does not call this interface yet.

BeginEntry/StepEntry drive the existing staged world transaction when activation
actions exist, or an initial projection otherwise. Required local time is supplied
through the existing time service before beginning. Entry runs once. Viewport
reads and output checks finish before the private destination's world/logic
changes resolve together; output receipts retire before success is returned.
Cancellation is sticky and drains actual writes and output borrowers. Entry
Scene exits refuse rather than silently losing the requested destination; the
existing map coordinator's transient-work/text restrictions still apply.

CancelMetadata first cancels/resolves/retires this entry preparation, detaches
and closes its viewport banks, then releases the map reservation. Only afterward
may it return the aggregate metadata borrow, close the image/parent and allow
the host's Scene loan to be returned. The caller-owned preflight binding and
startup record stay stationary through this boundary, even after success.

This prepares an unpublished destination only: no catalog commit, Display
publication, entry Audio or installed map launch. CompleteVerification still
refuses this private path. Public capability and package schemas are unchanged.
Next work is the real Runtime preflight binding/scratch connection, catalog and
Scene publication, live playback/lifecycle integration and a private hardware
fixture—not another renderer or activation system.

Native tests cover the production host bridge with real retained loaders,
map reservation, coordinator and viewport composition, using simulated
downstream Display receipts. Cases include initial output, rejection, expiry
and cancellation during an actual delayed Storage write. Separate authored
entry tests cover atomic camera/entity/property/visual changes and rejection,
read failure and cancellation. The live catalog and source display stay unchanged.
Ordinary package regressions pass. These are not hardware rendering evidence.
FW0 builds at RAM 717592 B, ROM 882440 B, SRAM4 15480 B. Runtime has not yet
instantiated the caller-owned startup/output controls; their future static RAM
cost must still be included when enabling the integration.

### Host-owned map frame preflight

PreflightMapOutput now supplies the production frame binding and frame loader
for the private retained entry destination. It validates the loaded asset/string
tables against the pinned catalog and Scene loan, parks the parent and releases
its obsolete verification window before configuring preflight. The caller still
supplies local time when required and a fixed bounded budget. Existing Runtime
launch routing does not call this private interface yet.

Sprite pixels/masks use exactly the Scene plan's graphics region. Shared frame
descriptors and projection scratch still require the existing exclusive candidate
scratch loan. Acquisition invalidates prior descriptor residency before redirecting
pixels into Scene RAM; this initial preflight does not establish a persistent sprite
cache. A zero-byte graphics allowance permits sprite-free output, but any sprite
payload then fails planning before a read. No dummy allocation or whole-map load
is introduced. Cancellation preserves the Scene region while Storage or Display
still borrows it and clears the host binding only after retirement.

Native integration now runs the real host, map coordinator, frame binding and
sprite loader together. Hardware-facing scratch ownership and Display receipts
are simulated. Cases cover success, rejected output, expiry, cancellation during
viewport reads and cancellation during sprite reads; sprite destinations must
match the admitted graphics region. Live admission callbacks assert if reached.
Separate zero-capacity tests prove sprite-free success and sprite refusal without
pixel writes. This is not hardware rendering or STOP2 evidence.

Validation: 55 tests passed, 3 asset-dependent tests skipped; the known missing
audio-bench project case was excluded. FW0 builds at RAM 717592 B, ROM 882728 B,
SRAM4 15480 B. The startup record remains caller-owned and not yet instantiated by
live Runtime. Catalog/Scene publication, live map playback, lifecycle integration
and private hardware qualification remain outstanding; public map launch stays
disabled. No package fields, Studio capability or power policy changed.

### Checked private catalog and Scene publication

PublishMap now connects a successful host-owned preflight to the existing map
catalog transaction and loaded Scene binding. Its admission callback checks the
completed, uncancelled entry result, retired frame scratch, current viewport,
stationary host binding and exact loaded Scene/source identity. The same loaded
Scene validation is available without publication and is reused by normal binding.
The catalog commit rechecks its original source witness before and after admission;
Runtime then binds the checked Scene without an intervening owner turn. No entry
actions run again. Refused catalog commits leave the active catalog unchanged.

Successful publication marks this private host PREPARED, not RUNNING. StartWithTime
explicitly refuses map hosts until the live output/playback adapter is connected.
No pixel transfer, timer start or entry Audio follows from this publication API.
Normal installed launch and public map capability remain disabled.

The startup control records whether its Scene is published. CancelMetadata cannot
erase a published destination during ordinary preparation. Retirement requires
stopped owners and the matching active Scene/source pin, detaches the Scene first,
then closes viewport/frame/metadata consumers before returning their memory.
An identity mismatch preserves the binding and loan rather than clearing another
Scene or freeing memory behind an active binding. This protects the current private
publication boundary; live playback retirement still needs integration/testing.

Native coverage includes publication after real host preflight, incomplete output,
busy owners, stale activation, a changed source witness at catalog commit, duplicate
publication, refused premature retirement and a stale source pin during retirement.
Owner-stop state and Display receipts remain simulated. Ordinary package tests pass.
Validation: 49 passed, 3 asset-dependent skips; the known missing audio-bench project
case remains excluded. FW0 build: RAM 717592 B, ROM 882864 B, SRAM4 15480 B.
No hardware test or public map launch is claimed. Next is live map preparation and
playback, shell lifecycle/retirement integration, then the private hardware fixture.

### Private live map start and retained-source failure cleanup

StartMap now connects the published private map destination to the existing
installed playback and event controller. ActivateBackground promotes only the
successfully retired host preflight binding to live admission, preserving its
stationary background, scratch ownership and viewport/world. It checks the exact
installed parent and refuses pending, cancelled or quarantined bindings. Normal
StartWithTime and installed launch routing still refuse maps. Transient effects,
clips, text bindings and Scene replacement are not enabled by this private path.

Native host integration exercises initial live preparation, output republish,
rejected output and cancellation during loading. Storage/Display receipts remain
simulated; this is not hardware rendering, cadence or STOP2 qualification.

Failure testing exposed frame-loader cleanup closing the shared verified source
before the active Scene could detach. Private map frame loading now explicitly
retains its parent: sprite/view cancellation drains the outstanding read through
the existing cancel/finish protocol without releasing the source pin. Frame cleanup
parks that reader only after read and output retirement. Host metadata retirement
checks pending work/scratch before detaching the Scene, then performs final release.
Ordinary loaders keep their existing close-on-failure behavior. No heap, retry loop,
package format, Studio capability or power-policy change is introduced.

Tests verify queued and executing read cancellation, timeout and I/O failure retain
the source until explicit owner close. The host tests additionally require the
source to remain PARKED and leased, and the Scene bound, after failed output drains.
Live input-driven host dispatch, shell lifecycle integration and the private hardware
fixture remain the next integration work; public map launch stays disabled.

Validation: 55 tests passed, 3 asset-dependent skips; the known missing audio-bench
project case remains excluded. FW0 build: RAM 717624 B, ROM 883352 B, SRAM4 15480 B.
Existing unrelated unused owner-helper warnings remain. No hardware test is claimed.

### Host input, pause/resume and retirement coverage

The retained-map integration fixture now calls production Host Input, Service,
Pause and Resume and their existing event/playback controllers. A valid authored
input reaches committed logic and background output; stale activation and unmatched
input do not enqueue or publish. Pause blocks new input and freezes game time across
a simulated ten-second shell interval. Resume republishes from the retained map,
preserving States, variables and activation. Pause/resume deliberately increment
the logic revision; revision equality is not the retention contract. A second input
queued just before pause settles once, and is not replayed by resume.

Published-map cleanup now exercises production Host Retire and DrainPreparation
for success, rejected output and read cancellation, rather than setting the host
retiring flag directly. The fixture still seeds its initial reader boundary and
releases its simulated memory loan separately: FinishRetire/source-release routing
and actual shell owner handoff are not qualified by this test. Replacement and
transient-producer paths assert if reached. Storage/Display and unbound effect-stop
receipts remain simulated. These tests required no firmware changes; public map
launch and the private hardware fixture are still not enabled.

### Runtime/UI handoff and final source release coverage

The map fixture now executes production MachineUiTurn with the production retained
handoff token protocol and real map host/event/playback controllers. It checks the
UI-ready gate, pause completion after output drains, stopped-audio ordering, and
resume completion only after map output reaches READY. UI intent, clock sampling,
interrupt masking and physical owner receipts are simulated; this is the Runtime
side of shell handoff, not a hardware/UI-rendering test.

Live map cases now acquire a real source lease from the native read broker and
execute Host FinishRetire and ReleaseSource. Unmount stays refused after metadata
cleanup while the host pin remains. Memory and Scene consumers retire before final
pin release. A simulated BUSY release preserves that pin and the next explicit
FinishRetire completes cleanup; unmount then succeeds. The initial reader boundary
remains seeded, but final source and memory release no longer bypass host code.

No firmware behavior changed for this coverage. Public launch remains disabled;
the next implementation is the private Runtime launch/fixture wiring for hardware
qualification, not another rendering or package-lifetime redesign.

### Private staged map installation route

The staged installer now has an explicitly selected development inspection path.
`debug_map_development_enable` defaults false; its debugger-visible initial selector
is `g_ps_map_development_enable`. Storage samples that selector once for the staged
transaction. Normal structural classification and candidate admission still reject
map roles. The separate private classifier accepts their index roles but grants no
validation witness. Runtime then runs the existing complete checked map inspection:
container integrity, core/media/all-Scene checks, world/property bindings, resident
resource planning and every map block and tile payload. Failures never retry through
ordinary or resident admission. Public export/capability reporting is unchanged.

The inspector borrows the existing candidate verification arena plus the exclusive
Display-candidate scratch. Private controls are stationary Runtime storage; there is
no new byte pool or whole-package copy. Inspection scratch partitions bound resident
metadata and a single block/tile, not map dimensions or package size. Graphics sizing
uses the existing descriptor/model scratch and preserves the checker's distinction
between a measured initial program and an entry-action-dependent program.

Installation consumes a separate successful inspection receipt, not a fabricated
Display completion. `display_phase` remains zero. No pixels, Audio or Scene are
published by this path. Live startup must still prepare and preflight the initial
output before publication. This is private development installation, not a promise
that every inspected package is executable or meets timing on hardware.

The candidate workspace retains a pointer to the active inspector as a borrower.
Storage refuses release while its real phase/read/source/guard is live, even though
the ordinary verifier in that workspace is idle. Cancellation drains the inspector
before returning either workspace. The selected path remains fixed if the debugger
selector changes during validation. New configuration refuses live controls.

Native coverage executes production Runtime candidate turns and Storage classification
with simulated FileX/HASH/owner boundaries: valid checked maps, queued and executing
read cancellation, timeout, corrupt input, disabled private admission, and ordinary
input on the private path. It checks source/scratch retirement and requires no Display
send or normal-path fallback. This does not qualify a physical flash write or map
playback. Runtime launch and the hardware fixture remain disabled/pending; do not
install a map on the device at this checkpoint.

Validation: 24 native tests passed across candidate owner continuations, staged
FileX ownership/classification, candidate workspace, checked map inspection and
viewport composition. FW0 build: RAM 740544 B, ROM 906832 B, SRAM4 15480 B.
The private stationary controls add 22920 B of main RAM versus the preceding
717624 B build; existing byte workspaces are reused. Existing unused owner-helper
warnings remain. No hardware installation, display or STOP2 qualification claimed.

### Private Runtime launch and first scrolling-map fixture

Runtime now samples the development selector once at installed-reader launch.
It uses the existing checked map inspector, borrows the full Scene workspace only
for inspection, then reserves the measured entry working set. Descriptor, reader,
catalog and map-inspection scratch are disjoint within the existing candidate
arena. Inspection and metadata borrowers retire before that arena is returned for
frame preflight. The retained parent/source is never copied or switched mid-session.
Initial map output is preflighted before catalog publication; the map's prepared
frame binding is used directly at StartMap, without ordinary AttachFrames or
CompleteVerification. Public map capability/export remains disabled.

Map teardown detaches the playback preparation callback once Close has validated
borrower retirement and entered CLOSING/CLOSED. Subsequent host drain turns must
continue viewport teardown, not invoke the frame-retirement adapter again. The
adapter is also detached before its containing output storage is cleared. Native
coverage explicitly observes this multi-turn close and final source release.

`tools/authoring/build_map_development_fixture.py` generates a separate private
egg and reopenable source project under `build/map_development`. The 384 by 320
pixel map uses 8 by 8 monochrome tiles and a 168 by 144 viewport with one-tile
gutter. Joystick directions change camera coordinates by eight pixels, bounded by
authored guards; A returns home. One machine owns both camera coordinates. The
pet is deliberately screen-fixed and static: this fixture tests scrolling,
viewport reads, retained pause/resume and cleanup, not animation or world-position
binding. No whole-map resident copy or new map/package size ceiling is introduced.

Hardware qualification uses matching firmware symbols, then the private enable
script while halted before installation. Resume, install the generated egg with
the normal package workflow, and launch it. Check scrolling, A home, shell Resume
preserving the camera, and low-current STOP2 after joystick release. The private
selector resets to its default false on reset; enable it again before a map
installation/launch. Disable it before ordinary egg installation/launch. Changing
the selector does not change an already-running session. The snapshot script is
read-only and does not establish optical completion or low-power residency.

Local validation: 59 tests passed across checked map startup/playback/teardown,
ordinary machine packages, candidate owner continuations, FileX classification,
candidate workspace and viewport composition; three missing-asset tests skipped.
The separately known missing audio-effect bench was excluded. The exact 9824-byte
hardware egg passes both private installer validation and native camera movement,
pause/resume and cleanup; ordinary installer admission refuses it. Owner receipts
and storage/HASH are simulated in these native tests. No hardware or 250 ms timing
qualification is claimed yet. FW0 builds with RAM 742960 B, ROM 929840 B and
SRAM4 15480 B. Whitespace checks pass and no machine-specific .vscode files are tracked.

### First map-launch hardware fault and stack correction

The first hardware launch reached the Runtime HardFault handler during inspection,
before output publication. The saved current-boot CFSR was 0x00100000 (STKOF),
HFSR 0x40000000 (FORCED), and the current thread was thRuntime with its existing
4096-byte stack. GDB unwound the map Scene memory planners into TextBindings;
the reported instruction was the function's 868-byte local-stack reservation.
Its argument displays were not trusted because that prologue had not completed.
The retained exception frame was unavailable, not evidence of a zero PC.

Text resolution/comparison buffers now live in a separate helper called only
when values are resolved. Storage-only planning does not reserve those buffers.
Map planners also stop keeping duplicate complete child result structs: each
failure-atomic child writes its final destination only on success, after which
the caller has only infallible assignments left. Failure still preserves the
entire caller output. No static scratch, heap, stack enlargement, package limit,
clock change or sleep-policy change is introduced.

In the FW0 Debug ARM build, TextBindings falls from 888 to 368 bytes including
saved registers, PlanMapMetadata from 336 to 240, and PlanAuthoredMap from 320 to
208: 728 bytes removed from the observed nested planning chain. A target-compiler
regression test checks these frame budgets at O0. This is not a complete-thread
worst-case stack proof. The existing hardware snapshot now reports untouched
Runtime stack fill for the retry; fill is historical evidence, not an exact peak.
Map inspection/launch, text presentation and viewport failure-atomicity suites
pass locally. The corrected build uses RAM 742960 B, ROM 929992 B, SRAM4 15480 B.
Hardware launch, scrolling, shell Resume and STOP2 qualification remain pending.

### Per-launch map failure evidence

The stack-corrected hardware attempt reached PKG ERROR and completed recovery;
the map snapshot showed CLOSED controls and 408 bytes of untouched Runtime stack
fill. This does not establish a successful launch or a worst-case stack bound.
The existing first-failure-per-boot record was from tick 151, while the later
recovery was at ticks 4367..4721; it cannot identify that later launch's cause.

The diagnostic-only `g_ps_map_launch_failure_probe` now starts a fresh record at
each accepted private launch and captures the first failure before Runtime
retirement. It retains the attempted stage, returned status, tick, host snapshot,
inspection/core state, startup/output state, metadata progress and parent read
state. Later cleanup cannot overwrite it. `status_known=0` explicitly marks a
generic fault fallback rather than an observed failing return. Stage 1 uses
PS_SM status codes; later instrumented stages use PS_STATUS codes. Nested controls
at stage 1 can still describe the prior attempt because startup has not begun.
No launch, retry, timeout, storage, clock or sleep policy is changed.

After flashing this diagnostic build, enable the private map route and launch
the unchanged installed fixture. At PKG ERROR, pause without resetting or
relaunching and source `__fw0_map_launch_failure_snapshot.gdb`. Its frozen record
is per attempt, not per boot; another accepted launch replaces it. Native tests
exercise first-failure retention through cleanup, next-attempt reset, ordinary
route exclusion and capture-before-retirement placement. FW0 builds with RAM
743136 B, ROM 930680 B and SRAM4 15480 B. Root cause of the package error remains
unresolved pending this capture; no hardware success is claimed.

### Checked map-start audio gate ordering

The subsequent per-launch capture reached PREPARED with published=1, successful
inspection/metadata/output status, and a parked leased parent. Stage 12 with
status_known=0 was the last instrumented stage, not a failed BorrowFrames result.
Source inspection identified a contradictory handoff: Runtime opened the package
audio gate before calling StartMap, while StartMap's OwnersStopped check requires
that same gate to remain blocked. The standalone map test mocked OwnersStopped
and did not exercise this Runtime ordering.

The private map path now calls StartMap with the gate held, then opens audio
after successful binding and before servicing package work. The owner-safety
check remains intact; ordinary packages retain their prior ordering. Failed map
start leaves the gate held. Diagnostics distinguish stage 13 (StartMap, PS_SM
status) and stage 14 (audio gate opening, ThreadX status). An executable regression
extracts the production Runtime start branch and asserts gate ordering for map
success, rejected map start, failed audio opening and ordinary-package success.
FW0 builds with RAM 743136 B, ROM 930736 B and SRAM4 15480 B. Hardware retry is
still required; no visible map or STOP2 qualification follows from this build.

### First scrolling-map hardware acceptance

After the checked-start ordering correction, the user confirmed on HW6 FW0:
the private fixture launches, the static sprite and distinct tiles are visible,
joystick movement scrolls to the authored map edges and stops there, A returns
the camera home, shell entry/exit works, shell Resume retains the camera position,
and the device returns to STOP2 between inputs. These are user-observed hardware
results, not deductions from the native tests or debugger counters.

This closes the first private scrolling-map functional slice. Public map
capability/export remains disabled. No measured 250 ms update bound, heavy-map
throughput, animation concurrency or worst-case stack qualification is implied.
Those require separate performance and stress evidence.

Installer follow-up for the shell overhaul: the current root scanner requires a
single staged egg. Keeping the pet egg alongside the map prevented selection;
removing the other staged egg allowed map validation and installation. Multi-egg
browsing/selection remains future shell/installer work, not part of this milestone.

### First resident-movement timing baseline (2026-10-20)

Checkpoint `88dd225` adds bounded machine-wake stages 73..78 around private map
preparation and enables Debug-only `-O3` for `ps_tilemap_compose.c`, retaining
debug symbols. Other Debug files remain at their existing optimization level;
Release policy, raster code, clocks, ownership and sleep policy are unchanged.
No fast-math flag is used. Native verification passed 27 tests, including the
independent compositor pixel reference at O3. FW0 uses RAM 743136 B, ROM 929928 B
and SRAM4 15480 B.

The instrumented O0 capture `__fw0_tracex_snapshot_20261020_074833.trx` records
143.1 ms between map composition stages 75 and 76. The O3 capture
`__fw0_tracex_snapshot_20261020_080401.trx` records 42.0 ms for the same stage
pair, about 170 ms from STOP2 return to completed software display transfer,
and 310 ms to the next pre-WFI boundary. Both captures have no ring wraps or
marker errors and report 24 MHz. Composition includes background clear,
validation, scheduling/preemption and diagnostic overhead. These are not
exclusive CPU times or optical measurements. Changed-row counts differ between
captures; the end-to-end figures are individual observations, not a controlled
worst-case bound. No cold window miss, larger tile diversity, concurrent animation
or arbitrary map workload is qualified by these results.

The user observed intermittent multiple current peaks. Entry-return capture
`__fw0_tracex_snapshot_20261020_081033.trx` records UP with no map preparation,
input-pending admission blockers, one sleep-preparation sequence, and a subsequent
joystick-classified return after approximately 1.21 seconds of RTC accounting.
It does not demonstrate an immediate STOP2 wake loop. Further input-settling
investigation is explicitly deferred; the waveform observation is not declared
fixed. It must not distract from the map functionality work.

The next functional checkpoint should exercise existing world-position bindings
and property-driven selectors on hardware before adding proximity selection.
The scrolling fixture currently emits an empty position-binding table and no
property selector; its screen-fixed pet cannot prove those paths. Preserve this
timing fixture for comparisons. A separate private fixture can prove independent
instance values and projected visuals without advertising public map execution.
The final two-chest interaction still requires the bounded spatial query and
typed target described above; fixed per-instance test controls are not a
substitute for that final interaction.

### Two-instance property fixture: native admission failure (2026-10-20)

`tools/authoring/build_map_properties_fixture.py` builds a separate private
fixture with two world-positioned pets sharing existing open/closed-eye art.
L and R toggle their independent `EyesClosed` boolean properties; JOY scrolls
and A restores the camera. These are fixed test controls, not proximity logic.
At diagnosis, no firmware or public capability change had been made. The scrolling benchmark
still generates the identical 9824-byte egg (SHA-256
`0b937f3d24943c4e29bdb09f15063c6292a143df1cb925ee5dc657f84dbf8ceb`).

The 41-test targeted run passed 40 tests. Authoring preview confirms independent
repeated toggles, offscreen/home retention and fresh-instance defaults. Native
launch succeeds, but the first L event fails output admission: stage/schedule
statuses are both zero, admission is 1, and commit is not attempted. The native
test preserves the capacity refusal before cleanup: two required frame IDs,
256 bytes already planned, and only 256 bytes reserved. Initial presentation
shares one frame; the mixed-eye presentation needs both frames concurrently.

`ps_map_scene_check.c` sizes graphics from the initial waiting program and saves
that amount as the Scene graphics allowance. `ps_scene_views_load.c` correctly
refuses the later set when its next frame exceeds that allowance. This exposes
an initial-view-only sizing gap, not a reason to preload the entire egg or to
enumerate all combinations of independent properties. The follow-up must admit
a bounded working set that accommodates later selector visuals while retaining
on-demand frame loading and transactional failure handling.

### Approved selector reserve fix (2026-10-20)

Map inspection now retains the measured initial graphics allowance and adds the
largest individual visual footprint for each selector. An animation alternative
counts its distinct frame IDs once. Selectors add independently; their choices
are not multiplied or enumerated. The corresponding descriptor upper bound
must fit the existing frame scratch, and the bytes must fit the existing Scene
arena plan before publication. There is no new heap, static RAM pool, package
field, clock policy, sleep policy or public capability.

This is a conservative reserve, not an exact minimum: initial/alternative and
cross-object sharing can be counted more than once. The two-static-pet fixture
reserves 768 bytes, while its mixed-eye presentation needs 512. Reservation does
not read pixel data; the existing loader still loads only the selected working
set. This does not extend initial sizing into proof of every non-selector State,
entry action, finite effect or arbitrary future visual operation. Existing
activation-pending handling remains unchanged.

The native regression covers launch, independent repeated property toggles,
pause/resume retention, retirement, a later animated selector with repeated frame
IDs, and refusal before publication when descriptor capacity is insufficient.
The static hardware fixture remains separate from the timing fixture. The
selector-reserve-only Debug build used RAM 743136 B, ROM 931000 B and SRAM4
15480 B (static RAM unchanged). Hardware qualification after the subsequent
Storage clock-handoff fix is recorded below.

Hardware handoff: flash the rebuilt FW0 Debug image, stage only
`build/map_properties/map_properties.egg` in the device root, enter the shell
and pause with matching symbols. Source `__fw0_map_properties_enable.gdb`, then
resume and use PACKAGES -> PACKAGE INSTALL: A at VALID installs, A at INSTALLED
launches. This fixture uses static pets: L toggles left eyes, R toggles right
eyes, JOY scrolls and A returns the camera home. Check independent eyes,
offscreen/home retention, shell Resume retention and release-to-STOP2. The
private selector resets on reboot; an existing map may show PKG ERROR at boot
before this explicit enable/install sequence. Do not infer an installer fix or
public map launch capability from this test.

### Property fixture hardware qualification and clock handoff (2026-10-20)

The first hardware run stalled on input and reached PKG ERROR. A fresh failure
record identified preparation timeout, intact package identity and a pending
sprite read. The pre-timeout snapshot matched presentation read key epoch 4,
token 376, client 2, length 128 bytes to the loader. Storage had claimed the read
but was waiting for its flash-clock acknowledgement; Power had received the
request and returned to an empty queue without granting clocks or leaving the
acknowledgement. This was not evidence of slow pixel transfer or a capacity
refusal. Earlier boot-failure records were archived and explicitly cleared before
the reproduction; field history was not erased.

The barrier's discard-next flag could outlive a request already handled by Power
while Storage had not yet resumed. The fix tracks sent/handled Storage request
sequences and discards only requests covered by the barrier's reply watermark.
Tests cover both scheduling orders, overlapping requests and enqueue failures.
No timeout, renderer, clock profile or package format was changed by this fix.

The final targeted run passed 24 tests and FW0 Debug built with RAM 743144 B,
ROM 931136 B and SRAM4 15480 B. The operator confirmed independent L/R eye
toggles, camera scrolling with pets fixed at their map locations (not screen
locations), shell entry/exit and return to STOP2 after input. The reported
stall/PKG ERROR did not recur in those checks. No numerical latency, overnight
stability or exhaustive race coverage is claimed. Public map execution remains
disabled; proximity selection and typed interaction targets remain future work.

### Cell-ahead interaction primitive (2026-10-20)

The agreed first interaction is grid-based: JOY moves the actor and sets facing,
the camera follows, and A addresses the adjacent cell ahead. No eligible target
means no interaction. Objects beside or behind the actor are excluded. The
compiler must reject overlapping eligible interactables, rather than inventing
runtime priority. Non-interactable objects may share a cell. Grid spacing is
authored content, not a Platform knob or a hardcoded tile size.

The private `PS_MachineWorldChain_CellAhead` primitive now reads actor/target
coordinates through the existing transaction reader, including staged movement.
It returns an existing typed property binding or UINT32_MAX for no match. The
binding is transaction-local, not a retained entity handle. Subsequent writes
still enforce the existing single writer and remain private until normal
admission/commit. Invalid directions, mismatched coordinate bindings, wrong
property types, overflow and duplicate matches refuse without publishing a
result. Duplicate refusal is malformed-input protection, not overlap resolution.
All work is bounded by admitted target and journal counts; there is no I/O,
allocation, string lookup or new peripheral access.

`world_cell_query.compile_cell_query` lowers validated references into private
numeric descriptors and rejects overlapping eligible targets and off-grid
placements. This initial helper admits stationary interactables only (read-only
X/Y bindings), so authored writes cannot invalidate its static overlap proof.
Moving interactables and state-dependent eligibility are not yet admitted by
this helper. This restriction does not limit ordinary map entities or actor
movement. Property-to-entity membership is checked during lowering.

This is not yet an egg feature: graph query/action operands, descriptor wire
records, preview execution and the two-chest fixture remain to be integrated.
The helper is not yet called by normal project/export paths. No public capability
or schema version changed. Neither existing private map fixture changed bytes.
The focused query suite plus reference/route/property regressions passed 28
tests. FW0 Debug built at RAM 743144 B, ROM 931136 B, SRAM4 15480 B; the unused
query is link-discarded until integrated. No new hardware result is claimed.

## 2026-10-24: projected animation scheduling parity

Map event transactions now use the ordinary candidate animation scheduler after
world-to-screen projection. If the original autonomous schedule exceeds the
software sequence capacity, the scheduler permits its existing single bounded
phase-alignment attempt. This is not a larger sequence limit, dropped frames,
or proof of LPBAM chunk admission. A genuinely unrepresentable schedule still
rejects before output begins.

Only projected scratch and the private transaction candidate receive aligned
phases. They reach the live bank only after successful output admission and
transaction commit. Initial/Resume projection uses the same candidate helper;
its existing initial-publication path commits phases after admission. Strict
read-only preparation callers retain the original no-alignment Build API.
World coordinates, camera projection, gameplay clocks and one-shot effect
timelines are unchanged. Live effects retain single-frame validation.

The target evidence motivating this change was stage status 0, schedule status
2 (capacity), admission status 6, no commit attempt, and one schedule failure.
Hardware confirmation of the correction and response latency remains pending.
