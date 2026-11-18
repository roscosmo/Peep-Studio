# Projectile launch result and retained flight identity v1

Status: API151 public editing, preview and development map export are connected.
Source-generated packages pass native installed loading (full inspection and saved
receipt), flight playback, delayed impact, exactly-once completion and shell pause.
The public-authored sword/bow fixture passed HW6 operator checks on 2026-11-18,
including menu/shell Resume and STOP2. This qualifies that fixture, not every game.
RSP1 v9 launch instructions and RSB1 v7/PJV1 descriptors use the existing bounded
transaction executor and count-scaled retained storage; no separate game executor.
Existing GQT1 v1/v2/v3 selection keeps its old semantics.
The accepted gameplay rules and later integration are in
[Spatial Query Plan](Spatial_Query_Plan.md#accepted-first-projectile-semantics-2026-11-17).

## Launch result

`ps_projectile_launch_t`, version 1, is a pointer-free Runtime value, not serialized
by memcpy into an egg. Coordinates are map cells; existing named direction lowering
is Left, Right, Up, Down, UpLeft, UpRight, DownLeft, DownRight (0..7).

| Fields | Meaning |
| --- | --- |
| version | Exactly 1; unknown versions reject. |
| origin_x / origin_y | Resolved launch cell, excluded from target search. |
| end_x / end_y | First eligible target cell, or last clear travel cell. |
| direction / steps | Resolved direction and count of grid steps, at most 256. |
| stop | Target=1, Range=2, Terrain=3, Bounds=4, Blocker=5, Corner=6. |
| instance / behavior / entity | Captured target tuple, all UINT32_MAX if absent. |
| query | Exact resolved admitted query index (including per-instance family resolution). |

These numeric mappings are private ABI definitions, not author-facing controls.
A zero-step obstruction is the foundation for Blocked-without-travel. Terrain and
bounds stop before the blocked cell; diagonal side obstruction uses the existing
corner rules. Targets win over configured actor blockers on the same clear cell,
as in existing selection. Terrain still wins over targets. All candidates retain
existing validation, eligibility and ambiguity checks; invalid queries poison the
transaction and leave the caller's result unchanged.

`PS_GroupTarget_Trace` adds the result to the existing admitted directional search;
`TraceForInstance` resolves reusable families and records the concrete query index.
Legacy adjacent queries are not silently extended. Existing Select functions still
return only the selected instance or UINT32_MAX. They use the same ray evaluation
and do not allocate launch-result scratch or retain a flight.

## Retention and impact validation

One caller-owned `ps_projectile_flight_t` slot is bound to a live package activation,
Scene activation, shooter and visual. Stage creates a separate candidate with the
launch result, query, checked duration and incremented flight token. Stage never
publishes. Discarding the candidate is rollback. Commit requires the original
revision, matching scope and an idle slot; stale candidates and busy overwrite
reject. Tokens/revisions do not wrap. Duration is steps times milliseconds-per-step,
bounded to INT32_MAX; zero-step blocked results have duration zero.

Current requires the exact activation/shooter/visual/token tuple. Finish invalidates
that active token exactly once; it does not send events or prove a Display receipt.
Caller-owned slots allow independent shooters; there is no singleton flight or
fixed array of flights. The private value sizes are launch=48, live=88 and
candidate=92 bytes. The live value includes its admitted launch descriptor identity.

`PS_GroupTarget_Impact` first checks scope/token and admitted world/instance query
association. It checks the captured member identity, its current cell and eligibility,
without rerunning the ray. A moved or ineligible target yields valid=false; another
actor at the endpoint is not substituted. Ordinary State changes do not change
entity identity. Current instances are static within an activation: removal/reuse
within the same activation is not introduced here. Restart/replacement uses a new
activation and invalidates the old flight, rather than delivering to a reused index.
Invalid associations refuse and poison the transaction, not a normal Miss result.

These primitives do not grant write/send authority. The host must derive
scope from live package/Scene ownership, prove the shooter/visual/query association,
include flight Commit in the successful whole-chain commit, and gate impact/Finish
on final output receipts (or the explicit no-travel path). The retained-flight primitives cannot be invoked
directly as public authoring operations. Candidate/live storage and query metadata must be
disjoint and held by Runtime. No IO, peripheral access, heap, power or clock policy
is added.

## Regression and remaining integration

Native tests use real compiler-produced GQT map/member bindings and real world and
instance journals. Cases cover eight directions, explicit origin, range/bounds,
walls/corners/blocker, zero-length blocked, ambiguity and probe failures, reusable
family resolution, old selection parity, retained identity across a fresh response,
State changes, moved/ineligible targets, stale activations/tokens, independent slots,
rollback by discarded candidates, repeat completion and duration/version limits.
Existing public directional selection and reusable/callable tests remain regressions.

Those installed loading, receipt, ownership, transaction, output, lifecycle and
public preview/export connections are now implemented. The sections below retain
the earlier implementation history; historical "disabled"/"not qualified" claims
are superseded by Public execution qualification and the current GUI handoff.
See [[Animated_Move_Projectile_API151_GUI_Handoff]] for browser qualification and
publication status. Preserve the canonical dungeon.

## Public editing (API151, not yet distributed in a browser artifact)

`scene.projectile.set` takes `scene_id` and `projectile`; it replaces the definition
with the same `projectile_id`, or adds it. `scene.projectile.remove` takes
`scene_id` and `projectile_id`. Removing a definition preserves its launch actions
and reports their unresolved execution path. Commands use the existing incremental
transaction revision, undo/redo and explicit Save model. Unfinished definitions can
start before a map, actor, sprite or machine exists and survive save/reopen.

Source is `machine_logic.projectiles = {version: 1, projectiles: [...]}`.
The strict source contract is [projectile v1](../../schemas/authoring/projectile-v1.schema.json);
the [incremental schema](../../schemas/authoring/incremental-projectile-v1.schema.json)
permits unfinished bindings. The [command schema](../../schemas/authoring/projectile-commands-v1.schema.json)
is published in discovery under `scene_machines.projectile` (inside the existing
machine capability object). No private qualification command is required to edit.

Each definition names an ordinary machine `owner_ref`, shooter `actor_ref`, separate
non-occupying sprite `object_ref`, target `group_ref`, and directional `search`.
Search uses existing eight-direction ray rules, explicit terrain stopping and optional
blocker group. `facing_ref` supplies the shooter's named Facing when direction is
`facing`. `ms_per_step` is 1..8,388,607; range is at most 256, making the complete
travel duration fit a signed 32-bit millisecond value. These are format limits,
not a firmware frame-rate or sleep policy.

Optional `animation_ref` selects projectile artwork. Optional `impact` contains
`input_ref` and literal typed `arguments` (int32/boolean), delivered only to the
captured target if it remains eligible at the endpoint. This is an authored input,
not built-in damage. Completion has `hit`, `miss`, and `blocked`, each naming a
`machine_ref` and `event_ref`. All three paths must be connected for execution.
Ordering is impact input followed by the selected completion root through the
bounded queue, with joint whole-chain admission. A zero-step obstruction yields
Blocked; a travelled shot without a valid captured target at arrival yields Miss.

An action is `{kind: "projectile.launch", projectile_ref: "arrow"}`. It executes in explicit ordinary-machine responses. Incomplete and invalid
references receive `PROJECTILE_INCOMPLETE` / `PROJECTILE_INVALID` diagnostics. This slice
does not introduce reusable-behaviour launch actions, callable projectile actions,
runtime spawning, a target-capture variable, or implicit turn consumption.

## PJV1 and retained storage

PJV1 is a little-endian internal descriptor section: 32-byte header, version 1,
64-byte records, 1..128 descriptors. Header is magic, uint16 version/header-size,
then uint32 total-size, count, stride, flags, reserved, reserved. Reserved fields
must be zero. A record contains 16 uint32 words in this order:

1. owner, actor, visual, resolved query, milliseconds per step;
2. optional clip and typed impact-send index (UINT32_MAX means absent);
3. Hit receiver/event, Miss receiver/event, Blocked receiver/event;
4. three zero reserved words.

The compiler binds names; native parsing independently rejects malformed/versioned
bytes, inconsistent shooter associations and visuals shared by different shooters.
Semantic admission accepts independently validated Scene facts: query owner/actor,
directional range, non-occupying visual ownership, clip/send association and plain
completion receivers. It reserves capacity for two completion roots per shooter;
this bound does not replace whole-chain event/typed-payload admission.

`PS_ProjectileWire_Plan` reserves 64 bytes per descriptor, then 88-byte live flight,
92-byte candidate, 52-byte playback timeline and two 20-byte completion roots per
unique shooter, aligned to
four bytes after the caller's prefix. A shooter with multiple launch definitions
shares a flight slot. No section means no projectile allocation. The plan refuses
insufficient capacity and arithmetic overflow before writing its output.

`PS_ProjectileStore_Bind` validates first, copies descriptors into the caller's
reserved arena, initializes activation-scoped slots and retains no wire pointer.
It rejects insufficient storage, source overlap with the writable suffix and
rebinding a live store. Immutable PJV1 bytes may occupy the same arena's prefix.
The Scene memory planner now includes this count-scaled storage when RSB1 v7 is
present; packages without PJV1 reserve no flight arrays. Launch-receipt compatibility
is 22 so an older sizing proof cannot authorize the new retained layout.
Installed terrain preparation reads all four RSB1 v7 spans and checks each PJV1
record against the actual Scene tables before materializing the store. It verifies
ordinary owner, actor-coordinate writers, directional query association, separate
non-entity sprite, visual writers, optional clip owner/object and exact selected
impact payload. Menu-owned visuals/owners and shared query families are outside
this first ordinary-shooter slice. Completion receivers cannot be bridge aliases
or omit a required typed payload.

Admission adds the worst impact-plus-outcome chain for each independent shooter
to the already admitted move/clip-group completion cost. Multiple descriptors on
one shooter contribute their maximum, not their sum. Target alternatives and
Hit/Miss/Blocked outcomes are exclusive within their respective sets; impact and
outcome are separate FIFO roots. Insufficient capacity refuses preparation.

Scene retirement refuses outstanding projectile transactions or Display submissions
before retiring instance controls. No array allocation is added for Scenes without
projectiles. The fixed Scene control gains the store pointers/counts; dynamic flight
and root storage comes only from the count-scaled arena plan.

## Playback primitives and qualification boundary

Runtime advances each flight using elapsed milliseconds; pause freezes that value.
Position is derived in signed 16.16 cells without modifying actor occupancy.
Completion requires a successful receipt for a frame sampled at the endpoint;
a late receipt for an earlier frame cannot complete the flight even when the clock
has reached the duration. Tokens reject duplicates and stale activations. A final
receipt observed while paused remains pending until resume. Zero-step Blocked
requires no output submission and uses the host's queued completion path.

The installed host now connects elapsed Scene time, sprite projection, the existing
prepared first-frame path and successful Display receipts. Newly accepted flights
exclude unapplied earlier clock time without resetting other shooters. Projection
uses the admitted query's grid dimensions and the current visual camera; it does
not change occupancy. Each optional artwork clip plays once and holds its final
frame until travel finishes. An inactive flight hides its dedicated visual.

Captured sample time is retained separately from later clock advancement. Thus a
late intermediate-frame receipt cannot finish a flight. Menu suspension freezes
only the affected owners; package pause freezes all flights. Hidden-world state
suppresses visuals without inventing a receipt or changing the target. Cancellation
clears submission bookkeeping only after the caller retires Display borrowers.
These hooks and isolated tests do not yet establish public-source installed
playback, physical sleep or complete menu/shell hardware qualification.

Tests cover public draft/edit/history/persistence, atomic refusal, Python/native
format parity, unaligned input, capacity refusal, ownership association, shared-slot
storage, independent clocks, delayed partial/final receipts, pause and stale identity.
ARM object compilation is checked; no new hardware image or egg is qualified here.

## Installed transaction and completion integration checkpoint

RSB1 v7 has a 40-byte header: magic, uint16 version/header size, then uint32
size, behavior count, base length, CPG1 length, AMV1 length, PJV1 length and two
zero reserved words. The base is v1..4; wrappers do not nest. Existing v1..6
encoding remains unchanged. SectionsFull is required to obtain all four spans.

`PS_ProjectileTransaction_Begin/Start` trace through the actual staged world and
instance journals. One candidate per shooter is reserved. Attaching this transaction
to `PS_MachineDispatch_Resolve` commits flight identity and its timeline only after
all gameplay/world/instance/output admission checks pass. Rejection releases the
reservation without starting a flight. No peripheral work occurs in this commit.

`PS_ProjectileCompletion_Roots` requires the successful endpoint receipt (or a
zero-step blocked flight), checks the original captured target against the fresh
journals and prepares an optional typed impact followed by Hit/Miss/Blocked.
A moved or ineligible target produces Miss; no replacement target is selected.
This prepares bounded FIFO roots, not immediate execution or flight retirement.
The existing completion dispatcher and whole-chain cost checker now validate typed
instance roots, including their exact recipient and literal payload identity. A
plain event cannot bypass a required typed input. Later response failure rolls back
all staged world, State and property changes.

`PS_ProjectileTransaction_Retire` stages retirement of a receipt-complete flight
alongside that same dispatch transaction. Resolve commits the inactive flight and
clears its playback receipt only on success. Rejection preserves the flight,
token and final receipt for recovery. The existing candidate storage is reused;
there is no additional per-shooter allocation. A shooter cannot retire and launch
again within the same transaction. Prepare completion roots before reserving the
flight transaction; reservation does not bypass live ownership checks.
The Scene session now supplies these roots to the existing FIFO when ordinary
queued work and other completion roots have settled. It stages flight retirement
with that dispatch. Rejection preserves the flight and its endpoint receipt;
committed impact and outcome actions retire it atomically.

Tests exercise the real target queries and dispatcher commit/rejection, native
count-scaled layouts, immutable-prefix materialization, delayed receipts, pause,
wrong-recipient rejection, impact/completion root order and typed FIFO rollback.
Older targeting and mixed receiver regressions remain included. This is not yet
installed end-to-end playback or hardware qualification.

RSP1 v9 adds node 15, an ordinary-machine projectile launch with an exact PJV1
descriptor index. Admission requires an empty owned operand, a forward continuation
and one action of path budget. Older RSP revisions reject the node. Shared behavior
programs cannot use ordinary projectile descriptors; no implicit owner conversion
is performed. Missing callbacks reject execution rather than acting as a no-op.

Private source lowering splits an authored action list at each `projectile.launch`,
retaining preceding/following actions and the terminal destination. It copies source
and never adds authored relay events. `installed_terminal.prepare(...,
_projectiles=True)` is an internal qualification opt-in, not a public export grant.
The descriptor's query, payload and clip tables still require final package lowering.

The installed Scene session binds launch callbacks only for its prepared turn.
The first launch reserves existing per-shooter candidate storage using the live
world and instance journals. The candidate attaches to dispatch only after its
normal world/instance attachments succeed. Failure discards staged flights; End
refuses to release a reserved flight transaction. No Display submission is added
by this callback. Tests cover source action order, State terminal order, missing
callback, owner/reference refusal, rollback, Scene layout and existing attack playback.

Remaining connections, in order:

1. Complete public-source descriptor/query/clip/payload package lowering.
2. Qualify the connected first-frame, FIFO completion and lifecycle paths using
   a compiled-source installed fixture, including output refusal, menu/shell and
   Scene retirement. Check simultaneous graphics requirements at inspection.
3. Connect public preview and enable execution/export discovery only with the
   playable fixture and installed-path qualification. No hardware claim yet.

Installed association tests use a real prepared Scene, materialized operands and
production completion-routing proof. PJV1 records and their directional query are
assembled in the native fixture while public export remains disabled. These tests
cover same-shooter alternatives, capacity refusal, ownership/clip/payload/reference
rejection, separate-visual enforcement, materialization and retirement refusal
without clearing instance controls. They do not prove public-source installed
launch, rendered flight or hardware behavior.

The configured Debug stack regression measures the projectile admission path at
3,836 bytes including its context/library allowance (Runtime allocation: 6,144).
Existing planning and dispatch ceilings remain unchanged. This is a named-path
measurement, not a complete hardware stack high-water qualification.

## Public execution qualification (2026-11-17)

`project.preview_reset` / normal preview input and advance run the authored launch
through the existing candidate transaction. A separate retained timeline projects
the non-occupying visual. A successful endpoint framebuffer is required before
impact and outcome roots. Suspension freezes travel; failed completion retains the
flight rather than committing only some of its effects. The installed executor
uses matching Display receipts, not an elapsed-time guess.

`project.build_package` uses the same public source and existing development map
profile. Readiness preserves unsupported-context and resource diagnostics.
`scene_machines.projectile` advertises preview/runtime/export, with
`hardware_validation: reference_fixture_tested` and
`hardware_test_date: 2026-11-18`. The playable fixture passed sword/bow, menu/shell Resume and
STOP2 operator checks; see the hardware exercise below. This does not qualify every authored package or
remove platform limits. Reusable-behaviour and callable launch actions remain out
of scope; ordinary completion events may invoke existing authored flows.

The playable builder is `tools/authoring/author_projectile.py`: it starts from the
public bottom-up combat construction operations, imports bolt art, adds a separate
visual, authors a Shooting State, and replaces immediate bow damage with launch and
completion actions. The canonical dungeon and previous examples are untouched.
See [hardware exercise](../11%20Development%20Tools/Projectile_Hardware_Test.md).

The actual API151 browser candidate has separate projectile playback/editing
qualification; see [[Animated_Move_Projectile_API151_GUI_Handoff]]. Publication
still requires a committed, pushed source revision and the passing release workflow.
