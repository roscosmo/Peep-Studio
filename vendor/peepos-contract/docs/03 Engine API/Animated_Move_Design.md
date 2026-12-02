# Animated Move: accepted semantics and qualification

Status: API150 public preview and development map export are connected; HW6 fixture retest passed, 2026-11-17.
Source editing, installed descriptor/receipt admission, occupancy acceptance,
visual/camera sliding, arrival delivery, menu/shell suspension and physical
Busy-input filtering have automated coverage. The player/reusable-enemy fixture
passed operator retesting: no snapping observed after the clock-debt fix; menu,
shell resume and return to STOP2 confirmed. See [[Animated_Move_Hardware_Test]]
for scope and remaining limitations.
Older authoring-only checkpoints below record implementation history, not current
capability. Existing instantaneous moves and the canonical dungeon remain unchanged.

Related: [[Input_Active_Gameplay_Plan]], [[Spatial_Query_Plan]],
[[Coordinated_Attack_Presentation_Plan]]. This record supersedes earlier undecided
commit/camera timing and the concurrent-player/patrol example in the grid plan.

## Authoring model

[[Checked_Destination_Values_Plan]] records API165's opt-in extension: the same
branch-scoped checked value feeds instant or Animated Move, including through
callable flows. Public preview/export are connected; new-path hardware testing
and publication remain pending. Existing descriptor syntax keeps its behavior. Actions retain line ordering and have no outcome exits; arrival remains
a separate event. Self-checking Move is deferred.

The controller remains ordinary event -> condition -> branch actions -> State
terminal logic. An author checks a destination, then uses an Animated Move action
for that same destination. The action owns the finite visual transition; it does
not require scratch coordinates, relay machines or a hand-built animation timer.

Expose the actor/destination, finite duration, optional directional movement clip
and bounded clip timing/repetition choices, Busy inspection and a named completion
recipient. Exact versioned syntax and numerical bounds must be specified during
implementation and published together across schema, discovery, preview and export.
The labels in this document are concepts, not existing API identifiers.

The dungeon controller visibly expresses:

1. Input -> set Facing -> check the intended cell and corners.
2. If clear, start Animated Move and enter the controller's busy State.
3. On successful visible arrival, resolve arrival/pickup rules, then advance enemies
   in the existing explicit order and perform the authored outcome checks.
4. Admit the next movement gesture when the authored turn is complete.

Blocked movement follows its authored rejection branch. Facing may change before
that check, as it does in the dungeon. Animated Move itself does not collect items,
consume turns, advance enemies or impose a policy on every coordinate write.
Completion is a queued event, not a suspended flowchart call. Existing terminal
ordering and whole-chain transaction semantics remain intact.

## Logical commit, collision and occupancy

Resolve/check the destination and accept Animated Move in the same transaction.
Use the same checked origin/destination and existing freshness/ownership rules;
never reuse a prior event's clear result. Bounds, terrain, actor occupancy and
strict diagonal side-cell blocking remain unchanged. Invalid queries reject;
they never mean clear.

On successful transaction commit:

- The actor's logical position becomes the destination exactly once.
- The destination becomes occupied and the origin becomes free, using existing
  actor collision/occupancy participation settings. There is no second reservation.
- A transition captures the origin, destination, actor and activation identity,
  Facing/clip selection, and admitted presentation resources.
- Other logic and spatial queries see the committed destination. Queries in the
  transaction retain normal tentative-state/diagram-order rules.

If any part of admission or the enclosing transaction fails, neither the move nor
the new presentation is published. No partial position, Busy state, completion,
arrival callback or extra turn survives rollback.

The first qualification slice is one adjacent cell in any of eight directions.
An empty endpoint alone never authorizes a multi-cell Run or a teleporting slide
through intervening walls. Multi-cell travel needs the separately planned bounded
path check, including diagonal corners, before it can use this action.

While travelling, only presentation interpolates. Intermediate pixels do not
occupy cells, trigger pickups or perform swept collision. A query/attack against
the moving actor sees its logical destination; authors can use Busy if they want
additional rules. This is not fractional gameplay movement or projectile collision.

## Presentation, camera and completion

Start the visual at the captured origin and interpolate to the destination on one
finite timeline, initially linearly with deterministic pixel rounding and an exact
endpoint. An actor's bound visuals preserve their configured offsets. Slide-only
retains the underlying animation; an optional movement clip temporarily overlays
it. The move duration controls the total lifetime: a short clip can repeat within
it, and neither a remaining repeat nor an overlong clip silently extends arrival.

Use the prior plan's named timing choices (preserve authored clip timing or fit a
finite sequence), with bounded repetition. Under preserved timing a clip that ends
early can hold its final frame; arrival terminates the override. Numerical duration,
repeat and sample limits remain implementation/admission work, not unlimited promises.

At completion restore normal authored presentation selection, including Facing.
Idle is not a hardcoded asset. Authors may select another underlying loop and later
change it with ordinary logic. Do not reset unrelated animations or restart the
movement clip while preparing playback. Underlying loop restoration must use the
existing finite-clip restoration contract, with preview/device equivalence tested.

Follow camera tracks the target's interpolated visual world position throughout
travel, applying its normal offset and map clamp. It must not jump to the logical
destination at acceptance. Actor and camera are sampled coherently for a presented
frame; all world visuals use that camera result and screen-space UI stays fixed.
Manual camera remains manual. Retargeting follows the new target's current visual
position. Authored timed camera Pan to is still outside this slice. Follow support
is required for the first complete slice, even if implementation starts with a
fixed-camera test.

After a Display-owner completion receipt for the final destination image, queue
one named arrival/completion event with the accepted transition identity. Elapsed
duration alone is insufficient: no arrival while the final display is outstanding
or failed. A receipt is software evidence of transfer completion, not proof of
optical visibility. No duplicate completion on later service, resume or receipt.

The dungeon binds that arrival event to pickup/arrival logic followed by enemy
turns. Those are separate authored transactions after the position commit; failure
of an arrival response uses ordinary rollback for that response and cannot undo
an already displayed move. Admission must account for bounded completion-event
costs and preserve the existing recovery/escape path.

## Busy and interruptions

One in-flight move per actor; a competing move cannot overwrite its captured
endpoint. The dungeon discards movement inputs received while Busy: no queue, no
Facing change and no extra turn. Holding through completion does not produce a
new move; neutral rearming and focus quarantine remain required. Menu, shell and
existing restart/Scene-exit controls remain serviceable.

Pause Menu and system shell entry settle or cancel in-flight Display work at the
existing bounded safe boundary; they do not wait for the whole movement to finish.
Retain logical destination/occupancy, interpolation progress, clip phase, remaining
duration and completion status. Pause the slide and movement clip together. A
visible gameplay world freezes; a hidden world does not keep rendering the slide.
Menu-owned presentation/timers/audio continue under existing scope rules.

Shell entry over an open menu resumes into that menu. Gameplay Resume restores the
same visual progress and remaining duration coherently before fresh gameplay input
is admitted. No replay of start SFX, move action, State entry, arrival event or held
input. Menu/shell elapsed time does not finish the move or cause catch-up frames.
Gameplay audio still stops on menu entry and is not replayed on return.

Handle interruption at the final receipt boundary exactly once: either retain a
pending completion for later permitted delivery or retain the fact it was already
delivered. Never run gameplay arrival logic during gameplay suspension or deliver
it twice after resume.

Restart and Scene replacement retire the old transition and suppress its stale
completion. The new Scene follows normal initialization; do not present the old
endpoint into it. The first slice exposes no general same-Scene Cancel-and-return
operation: returning to origin later could conflict with accepted occupancy changes.
Internal failure cleanup is not an authored rollback or successful arrival.

Post-commit rendering/owner failure keeps the logical endpoint until existing
recovery or Scene replacement handles it. Never fake completion, rewind gameplay
silently, strand input ownership, or leave permanent presentation activity.

## Runtime boundaries and implementation order

Reuse coordinated presentation identity, finite timelines, Display receipts,
restoration and menu/shell suspension. Add interpolation and camera sampling to
those facilities rather than creating another Scene type or game executor.

Finite presentation can continue after joystick release. This does not enable an
input-active gameplay clock or advance enemies automatically. Service bounded due
samples; skip obsolete intermediate samples rather than replaying a backlog. Preserve
current frames and authored loop cadence. Do not repack a future autonomous loop
for every intermediate displacement. After arrival/restoration, prepare eligible
idle playback and release activity; Platform alone decides STOP2 and clocks.

Implementation sequence:

1. Define versioned action/Busy/completion contracts, compatibility fixtures and
   finite resource bounds. Preserve existing project behaviour and unfinished saves.
2. Connect atomic checked-move admission, captured transition storage and bounded
   completion costs through preview, export, installed preparation and receipts.
3. Implement interpolation, movement-clip sampling, Follow camera and final Display
   receipt delivery using existing ownership. Include cancellation/failure handling.
4. Connect menu/shell suspension, focus quarantine, restart and restoration.
5. Build a separate playable fixture through public authoring operations, qualify
   the same source in the actual browser worker and on HW6, then hand it to Studio.

Do not advertise executable support merely because the schema saves or preview
runs. No new firmware clocks, power policy, heap, polling loop or peripheral owner
is authorized by this design. Projectile travel and continuous analog movement
remain subsequent work; neither is implied by this grid-slide contract.

## Acceptance workflow

Construct from an empty project through public operations. Add a map, actor, Facing,
idle and optional walk clips, checked movement, Busy/completion response, camera
Follow, pickup and enemy-turn rules. Save/reopen unfinished steps; exercise undo/redo
without silently creating logic. Keep the existing dungeon as the instant-move
regression reference. Test authoring/save, preview, device export and hardware
separately, using the same authored source wherever execution is supported.

| Test | Required result |
| --- | --- |
| Accept a move, inspect before arrival | Logical position and destination occupancy have changed once; origin is free; visual starts at origin; pickup/enemy counters unchanged. |
| Invalid/blocked destination | No move or presentation; bounds/terrain/actor blockers and strict diagonal corners match instantaneous movement. |
| Failure later in the accepting transaction | Full rollback of the proposed move, Busy/presentation start and events. |
| Occupancy race | Another actor cannot claim the newly occupied destination; origin queries see it free, subject to normal occupancy rules. |
| Eight directions | Correct Facing/clip, exact final cell, deterministic rounding; diagonal side blocking retained. |
| Final image still pending | Duration expiry does not deliver arrival; no pickup or enemy turn until successful final receipt. |
| Arrival | One completion; pickup resolves then enemies take their authored turns once. No events for intermediate pixels. |
| Slide-only / optional clip / repeated clip | Finite duration controls arrival; short/long clips do not extend it; normal directional visual restored; unrelated loops retain cadence. |
| Busy input | Tap/hold/sweep during travel creates no buffered move, Facing change or turn; release/new gesture required. Menu/shell remain available. |
| Follow / manual / map edges | Follow uses visual position and offset/clamp without an initial camera jump; manual remains manual; UI is stationary. Retargeting uses the new target coherently. |
| Menu or shell early/mid/late | Occupancy remains at destination; visual and clip progress freeze; remaining duration resumes with no repeated audio/action/completion. |
| Shell over menu | Resume returns to menu, then gameplay resumes its retained slide. |
| Receipt coincides with suspension | Completion is delivered once at a permitted gameplay boundary, never during suspended gameplay and never lost/duplicated. |
| Restart/Scene exit mid-slide or near completion | Old transition retires; no stale endpoint frame or arrival in the new activation. |
| Output failure/timeout | No false arrival or silent position rewind; existing bounded recovery and system escape remain usable. |
| Debugging/time advance | Inspect logical cell versus visual position, Busy, remaining duration and pending receipt; explicit time advance works; debugger pause creates no catch-up. |
| Capacity and ownership | Fail admission at the authored action when storage/event/render bounds cannot be met; no partial publication or private writer bypass. |
| Existing source | Instant moves, canonical dungeon, ordinary clips and coordinated attacks retain their previous behaviour. |

On HW6, play a small room normally rather than requiring a memorized input sequence:
walk around walls, collect an item, let enemies take turns, attack, open/close the
menu during travel, enter/resume shell and restart. Check facing, camera and endpoint
visually, and confirm low-current STOP2 after settled gameplay and in the menu.
Measure input-to-first-display, actual transition duration, arrival-to-idle, memory
and active/idle power separately under representative map/animation loads. Report
missed intermediate samples honestly; no 30 fps, fixed optical latency or battery
claim follows from native/browser success. Publish exact supported limits and the
hardware-qualified combinations with the Studio handoff.


## API149 authoring checkpoint (not executable)

API148 introduced the version-1 contract and compatibility fixtures. API149 adds
public editing and semantic diagnostics for incremental projects. Discovery at
`scene_machines.animated_move` reports `authoring_only`, `host_editing: true`, and
`requires_authoring_mode: incremental_v1`. Preview, export and runtime remain false.
No firmware or dungeon behavior changes in this checkpoint. There is no automatic
migration of older projects and no newly qualified browser artifact implied by the
Python service version.

The [complete v1 schema](../../schemas/authoring/animated-move-v1.schema.json)
defines `machine_logic.animated_moves = {version: 1, moves: [...]}`. The
[incremental schema](../../schemas/authoring/incremental-animated-move-v1.schema.json)
allows a descriptor containing only `move_id`; references, duration, completion and
clip may be unfinished. Start actions and Busy conditions can also retain unbound
references while the author connects them. Omitted or null references remain authored gaps, not generated
bindings. Invalid types, unknown fields/versions, invalid numeric bounds and duplicate
identities reject the transaction atomically. Missing or incompatible references and
ownership produce authored-path execution diagnostics; they do not block Save.

### Build it from an empty Scene

1. Add a map, player entity and world artwork using the existing public operations.
   Add an ordinary machine and assign it as the entity's position writer; register
   the entity for map occupancy.
2. Submit `scene.animated_move.set` with `scene_id` and `move: {move_id: "step"}`.
   Save/reopen this unfinished step. No State, route, event or gameplay behavior is
   generated. The command only creates the source container if needed.
3. Declare a checked adjacent destination using the existing destination editing
   fields. Set the move's `owner_ref`, `entity_ref`, `destination_ref`, `duration_ms`
   and `completion: {machine_ref, event_ref}`. The receiver and named event are
   explicit; the editor must not create relay events.
4. Use `scene.response.set` to author one input response: Busy goes to a State
   terminal without movement; otherwise check the destination. Its Clear branch
   contains `movement.start {move_ref: "step"}`; Blocked returns without starting it.
   Arrange Facing changes before the destination check. Do not issue an instant
   move first: Animated Move owns the logical commit and captures the visual origin.
5. Optionally assign a walk clip to an actor-bound sprite and give the move owner
   `visual_ref` ownership of that sprite. Keep arrival/pickup/enemy-turn logic on
   the declared completion response, not immediately after the start action.
6. Undo/redo and Save/reopen retain this source exactly. Run/build currently refuse
   it with `ANIMATED_MOVE_EXECUTION_UNAVAILABLE`, even when all bindings are complete.

The [public command schema](../../schemas/authoring/animated-move-commands-v1.schema.json)
provides `scene.animated_move.set` (insert or replace one descriptor in place) and
`scene.animated_move.remove` (`scene_id`, `move_id`). Both use the normal
`project.apply_commands` revision, atomicity, undo/redo and explicit Save lifecycle.
Removal preserves other descriptors, machines, maps, objects and all referring
logic. A surviving start action reports its missing `move_ref`; it is never deleted
or silently converted to instant movement. Removing the last descriptor removes
only the `animated_moves` field. `scene.machines.set` remains available for whole-graph
editing, and `scene.response.set/remove` edits the ordinary response independently.
Do not use `scene.machines.clear` as a delete-move operation.

### Source semantics and diagnostics

Each complete move has `move_id`, ordinary-machine `owner_ref`, `entity_ref`,
`destination_ref`, positive `duration_ms`, and the explicit completion receiver.
`movement.busy {entity_ref, expected}` tests travel of the actor, rather than one
descriptor; a different directional descriptor cannot bypass the actor's Busy state.
There is no synchronous wait, cancellation/rewind action or implicit turn policy.

Semantic diagnostics verify the attached map, existing actor, registered occupancy,
position writer, bound artwork, same-actor adjacent destination with actor collision
enabled, and existing completion machine/event. Facing-relative destinations must
use that actor's named Facing. The v1 travel shape uses adjacent cells in all eight
directions; explicit arbitrary cells and multi-cell paths remain unavailable for
Animated Move even though those queries are supported elsewhere.

For ordinary route guards and decision/action/State-terminal response graphs, path
validation requires a clear check on every path to `movement.start`. A false
`destination.blocked` branch also proves clear. World writes, Facing changes, instant
moves, another Animated Move or a flow call invalidate the proof. This first authoring
validator conservatively invalidates all world writes, not only coordinate writes.
It does not carry a proof through calls, group/target/typed nodes or other execution
nodes whose integration is still pending. Such mixed responses report an explicit
location diagnostic. Path exploration is bounded to 2,048 visits and rejects cycles
or missing edges; this is a validator work limit, not a runtime event budget.

Callable-flow and reusable-behavior Animated Move actions are not supported by this
increment. If retained in structurally saveable source they receive explicit execution
diagnostics. Their discovery flags remain false. No action is silently omitted or
lowered to instant movement. Source diagnostics are not a complete device admission
proof: installed descriptor/budget admission is connected below; actual occupancy
changes and Display receipt handling remain future implementation work.

Optional `clip` contains `object_ref`, `animation_ref`, `timing` (`preserve` or `fit`)
and `repeat`. Repeat is `once`, `count` with 1..255 repetitions, or `until_arrival`.
`fit` requires a finite sequence and cannot combine with `until_arrival`. Duration
bounds travel; neither clip timing nor repetition extends it. Omit clip for sliding
the underlying visual. Separate direction-specific descriptors can select walk clips
using named Facing logic. Completion restores the underlying visual as designed.
Validation checks clip existence, bounded frame sequence, frame/sprite dimensions,
actor binding and explicit visual ownership.

The duration upper bound (2,147,483,647 ms) and repetition bound are source-format
limits, not device timing/capacity promises. No simultaneous-move capacity has been
qualified. The [v1 fixture](../../tools/authoring/tests/fixtures/animated_move_v1.json)
contains slide-only and twice-repeated walk examples; it is not an executable project.

Public-service regression tests construct the map/entity/machine from empty, edit
unfinished and complete moves, repair/remove bindings, exercise revisions, rollback,
undo/redo and Save/reopen, and verify Run/build refusal. They also restore the original
instant graph and compare compiled package bytes. Existing dungeon source remains
untouched. Actual browser-worker and hardware qualification are separate milestones.

The checkpoints below define numeric encoding and installed Scene/receipt admission.
Transaction execution and preview using these same semantics remain next. Connect camera Follow,
menu/shell freezing and final-receipt arrival before enabling their discovery flags.
Use the acceptance workflow above to qualify the full path before Studio publication.

## AMV1 v1 numeric format and admission foundation

This is an internal encoding/admission checkpoint, not installed Animated Move
support. API149 remains authoring-only; public preview/export/runtime flags stay
false. Existing eggs gain no new section and the dungeon is unchanged. No public
package wrapper version or executable opcode is enabled here.

AMV1 is little-endian. Its 32-byte header contains magic `AMV1`, uint16 version 1,
uint16 header size 32, then six uint32 values: total byte length, descriptor count,
record stride 64, flags 0, reserved 0, reserved 0. Count must be 1..128; absence of
Animated Move is represented by no section, not a zero-count blob. The maximum is
a binary work bound, not a claim that every such Scene fits device RAM.

Each 64-byte record is sixteen uint32 words:

| Word | Meaning |
| --- | --- |
| 0..3 | Ordinary owner machine, entity, checked destination index, duration in ms. |
| 4..5 | Bound visual object and selected clip indices; both `0xffffffff` when absent. |
| 6 | Clip timing: 0 absent, 1 preserve, 2 fit. |
| 7 | Repeat mode: 0 absent, 1 once, 2 finite count, 3 until arrival. |
| 8 | Repetitions: 0 absent/until-arrival; 1 once; 1..255 finite count. |
| 9..10 | Direct ordinary completion machine and named event. |
| 11..15 | Reserved, must be zero. |

Duration is 1..2,147,483,647 ms. Fit cannot use until-arrival. Absent clips require
both absent indices and all three policy words zero. Unknown versions, extra or
truncated bytes, noncanonical absence, reserved bits and out-of-range values refuse
admission. Decoding supports unaligned input and preserves output on refusal.
The source encoder resolves names without modifying source or generating recipients;
clip lookup uses `(object, owner, animation)` so a shared animation does not imply
permission to control another sprite.

The native admission helper consumes facts derived from a trusted, validated Scene:
entity position writers and occupancy registration; destination actor, adjacency,
actor-collision and strict-corner properties; object/entity/visual-writer bindings;
selected clip ownership, bounded validity and dimensions; machine scopes; and named,
untyped, non-bridge completion inputs. These facts are NOT assertions read from AMV1.
The installed association now derives these facts from retained Scene tables, as
described below. The stand-alone helper remains useful for wire-only tests.

Planning reserves decoded records plus a direct-arrival root workspace. Descriptor
storage is `count * sizeof(ps_amw_record_t)`. Root storage is
`distinct_actor_count * sizeof(ps_amw_root_t)`, with alignment and overflow/capacity
checks. Directional alternatives for one actor share a root slot because that actor
can have only one move in flight. On the current uint32 layout, two move descriptors
for one actor use 128 + 8 bytes before prefix alignment; two distinct actors use
128 + 16. This is NOT the final total: transaction banks, interpolation/clip progress,
receipt retention and suspension state must be added to the actual Scene plan when
execution is implemented. No fixed global movement arena is introduced.

Root capacity is not whole-chain event admission. Different descriptors for the same
actor may name different arrival handlers, whose queued descendants also consume
budget. Installed integration must use the existing bounded routing verifier to
admit all permitted completion combinations before execution. Duration differences
are not evidence that actors cannot arrive together. Matching a numeric destination
also does not prove a preceding clear check: response-path verification and runtime
same-transaction capture remain mandatory.

Qualification at this checkpoint feeds actual Python-produced bytes to the native
C decoder, tests malformed headers/records and source references, validates ownership,
scopes and completion signatures, and checks exact/insufficient/overflowed storage
plans. Existing coordinated descriptor and authoring regressions remain applicable.
No hardware or browser-runtime qualification is claimed for movement execution.

### Installed loading and completion admission (API149 internal increment)

RSB1 revision 6 wraps exactly one revision 1..4 base bundle, optional CPG1 and
required AMV1. Its 32-byte header is magic, u16 revision=6, u16 header=32, followed
by six u32 words: total bytes, behavior count, base bytes, CPG1 bytes, AMV1 bytes,
zero reserved. Payload order is base, CPG1, AMV1. Wrappers cannot nest. Existing
revision 1..5 bytes remain unchanged when no movement section is supplied.

AMV1 destination indexes the ordinary Scene's retained terrain predicate table.
Only occupied adjacent queries (kind 1, explicit direction; kind 4, facing) are
admitted. Both coordinate operands must name the moving entity and its declared
writer. The actor must occur in the retained occupancy table. These query kinds
retain strict diagonal side-cell blocking. Far/absolute, terrain-only, adjacency
and distance predicates cannot serve as this movement destination.

Selected-Scene loading checks owner/scope, actual world bindings, visual/entity
binding, selected clip owner and absence of competing clip completion, plus an
ordinary named untyped non-bridge arrival recipient. It retains decoded AMV1
records in the same count-scaled Scene arena used by inspection and runtime.

The Scene planner additionally reserves combined completion-admission scratch:
`moves + coordinated groups + coordinated members` receiver rows and u32
alternative IDs. This scratch is conservatively retained in the current plan;
it is not a new global pool. Existing descriptor/root storage remains separate.
Inspection and runtime use this identical layout. Launch receipt compatibility
is revision 16, so older receipts cannot claim the new layout/admission proof.

Completion admission sums the maximum full arrival chain per actor, plus every
independent coordinated group/member completion chain. All alternatives are
validated, including their typed signatures and downstream routing; alternative
move descriptors do not multiply one actor's simultaneous arrival budget.
Different actors and coordinated completions may coincide regardless of nominal
duration. Refusal leaves the caller's routing proof unchanged.

This increment admits immutable descriptors, storage and completion bounds. It
does not execute Animated Move, reserve a destination, interpolate presentation,
prove clear-check dominance in installed response programs, or deliver arrivals.
Public preview/export readiness stays disabled. Transaction banks, same-event
checked destination capture, Display receipts and pause/Scene lifecycle handling
remain the next execution work. No hardware qualification is claimed here.

Qualification exercises actual package inspection, runtime loading and receipt
reuse, with and without coordinated groups, eight same-actor alternatives,
wrong owners/actors/clips/arrival signatures, malformed records and insufficient
completion budgets. Arena exact-fit/refusal checks use the native planner.
The existing dungeon remains unchanged.

The Debug stack audit includes the new installed admission and layout paths.
No thread allocation was increased. Stale dispatch ceilings were reproduced
against committed `7c2248fad760adc950b178a6211666ec6169f8c2` sources/headers
before updating the expectations (instance validation 1616, object edit 1072,
combined service/input wrapper 2992 bytes). Startup output is bounded by its
previous ceiling instead of requiring an exact size when its frame shrinks.
The audit retains a minimum 1024-byte margin on admitted preparation paths;
these static call-chain sums are not a hardware peak-stack measurement.

### Per-actor transaction acceptance (API149 internal increment)

The Scene planner now retains two acceptance rows per distinct movable actor,
36 bytes each (72 bytes per actor), in addition to decoded descriptors and roots.
Alternative moves for one actor share the same rows. Fresh Scene loading initializes
both banks; it does not bind or start playback. Receipt compatibility is 17 because
the retained layout changed. No thread allocation or fixed global actor pool grows.

The native acceptance adapter uses the existing reserved terrain turn and world
journal. It resolves an occupied adjacent destination against prospective positions,
checks terrain, occupancy and strict diagonal corners, and stages exactly that
resolved world position. It captures the visual origin, destination, direction and
selected descriptor in the candidate bank. It does not change the underlying loop.
Busy applies to that actor only; another actor can stage its move in the same chain.
An attempted second start for a Busy actor rejects the chain; the future input adapter
must discard movement input before calling Start, without modifying facing.

The real dispatcher can attach this journal after the world journal. Final validation
checks activation, revision, reservation and agreement between captured destinations
and final prospective positions. Both banks commit together after admission. Later
conflicting coordinate writes, insufficient journal space, stale identities or rejected
output admission publish neither the move nor its position. No arrival event is sent
at acceptance or rollback. Logical reservation and release of the origin are visible
to later checks through the same prospective world journal.

Qualification covers concurrent actors, shared-destination refusal, same-actor Busy,
wrong writers, stale terrain turns, write-capacity failure, facing-relative diagonal
capture, real-dispatcher joint commit/rejection, installed bank initialization and
exact-fit/one-byte-short storage. The terrain tests use the real resident reader,
collision/occupancy queries and world journal, with no additional reads at acceptance.

Remaining: installed response opcode/clear-branch proof and host binding, Busy input
filtering, elapsed-time slide and clip overlay, interpolated camera/projection, final
Display receipt and queued arrival, menu/shell freeze/resume/cancellation, and matching
preview execution. This checkpoint does not enable public export or claim hardware
qualification. Existing source and wire versions keep their previous behaviour.

### Authored response and installed host acceptance (API149 internal increment)

Private source-driven installed qualification now lowers ordinary response
`movement.start` actions and `movement.busy` decisions to RSP1 v8 operations 13
and 14. Start actions are split at their authored position in an action sequence;
preceding/following actions keep their order and State changes remain terminals.
Busy false comparisons swap the two continuations. Both operations reference an
exact admitted AMV1 descriptor; Busy reads its actor, not a global movement lock.
An actor without any admitted move has no installed Busy operand in this slice.
Plain legacy routes containing movement are refused with a source diagnostic;
this installed path currently requires explicit response graphs.

The source validator still requires the matching clear check on every path after
the last position/facing write. Runtime Start rechecks that descriptor's destination
against the current reserved terrain/world transaction. Empty operand routes are
only transport bindings: they cannot perform an instantaneous move if the v8
operation or its host callback is absent. Native association rejects an invalid
move index or Start owner and refuses movement operations in shared behaviors.
Optional walk clips are collected in the existing finite-clip catalog and bound
to their exact object/owner/animation, including repetition policy. Collecting and
admitting a clip does not yet play it as a movement overlay.

Fresh installed Scene initialization binds the retained two-bank actor state.
The terrain session starts its movement journal before response dispatch and
supplies transient Start/Busy callbacks to the ordinary response view. A pending
world transaction attaches that journal for joint commit; rejection releases it.
The session cannot end with a borrowed movement transaction, and Scene retirement
refuses an outstanding reservation. Receipt compatibility is now **18** because
response-view storage gained movement association and callback fields.

A reserved destination is immediately visible to later world queries. Existing
automatic pickup collection skips an active moving collector, and Start sends no
arrival or enemy-turn event. Authored Busy branching can discard an input before
facing/actions. Automatic movement-input suppression across all input routes is
not implemented yet; the qualification source supplies that branch explicitly.

Qualification uses a disposable copy of the combat source, not edits to the
canonical dungeon or combat project. It compiles named source descriptors and
responses, performs real native package inspection/loading (including receipt
reuse), dispatches an actual input through the event/host adapter, checks the
reserved destination and Busy state, and verifies no early pickup or enemy turn.
The harness supplies fake peripheral IO and has no menu-focus owners: these are
native host tests, not hardware/menu lifecycle qualification. Separate regression
coverage exercises transaction rollback, concurrent actors, collision/corners,
source action order, Busy polarity, malformed references and legacy responses.

Public preview and device export remain unavailable. The private qualification
compiler is not a supported Studio operation and does not change discovery.
Remaining before playable Animated Move: elapsed-time sliding/clip overlay,
interpolated camera/projection, final Display receipt and once-only arrival,
arrival-time pickup handling, automatic busy-input filtering, menu/shell
freeze/resume/cancellation, matching preview and hardware qualification.

### Installed visual timeline and arrival (API149 internal increment)

Animated Move now uses the installed live presentation producer. Runtime samples
captured origin/destination with linear integer interpolation (displacement rounded
toward origin); the endpoint is exact. Different actors retain independent progress.
Logical coordinates and occupancy remain at the accepted destinations throughout.
The existing base loops retain their phases. An optional admitted walk clip overlays
its visual using preserve/fit timing and once/count/until-arrival repetition; arrival
restores the normal selector without restarting unrelated loops.

The Platform `runtime_animated_move_sample_ms` knob defaults to 40 ms. This is a
scheduled sampling interval, not a promised frame rate. Late work samples current
elapsed time rather than rendering a backlog or extending the authored duration.
The existing presentation clock drives movement; entering/leaving suspension does
not consume suspended time. The clock/receipt primitives have pause tests, but this
is not yet a qualification of the complete menu/system-shell lifecycle.

The same movement sample drives actor positions and the Follow camera, including
map clamping and offsets. All world-bound visuals share that camera; screen-space
UI stays fixed. Manual camera remains manual. Candidate admission presents the
origin, not a destination flash. Map backgrounds are recomposed from retained
viewport loans at the sampled camera without moving those loans or reading flash.
A sampled viewport outside cached coverage is refused before tile composition.
Installed Follow admission requires the existing gutter to cover an adjacent grid
step on both axes; it does not silently increase the cache allocation.

A final destination sample captures a receipt record. Only the matching activation
and successful output token can acknowledge it. Elapsed time, cancellation, a stale
receipt and an intermediate sample cannot emit arrival. Once acknowledged, existing
bounded completion dispatch accepts the actor's named event exactly once and clears
Busy. The arrival transaction can collect at the already reserved destination and
execute the authored turn handler. Rejected arrival handlers do not replay the event
or undo the earlier movement. Suspended actors retain pending completions. Existing
coordinated-clip completions keep their priority; movement arrivals are dispatched
in retained actor order on the next completion pass.

Retained rows are now 52 bytes per actor in each of two banks, plus one addressed
arrival-root slot per actor and stationary owner clock/receipt fields. Alternative
move descriptors for one actor still share those rows. Receipt compatibility is
**19**. Exact-fit and one-byte-short storage tests use this layout. Scene retirement
also refuses outstanding movement receipt ownership. No thread stack allocation,
heap, clock policy, peripheral owner or canonical example was changed.

Qualification: disposable authored source through installed inspection and receipt
reuse, slide-only and fitted repeating walk clips, intermediate progress, following
camera, deferred pickup/turn, final output receipt and no repeated completion;
standalone concurrent timelines, paused completion, stale/discarded receipts and
manual/clamped cameras; independently compared tile pixels for camera sampling and
uncovered-cache refusal; existing coordinated attacks, combat playback, terrain
transactions and Scene stack/layout regressions. Output owners are simulated in
native tests. ARM compilation is not hardware or optical qualification.

Remaining: full menu/shell interruption and restoration qualification, automatic
Busy movement-input filtering, matching public preview and readiness/export enablement,
and a playable public authoring fixture followed by hardware qualification. Studio
must not advertise this internal checkpoint as a supported executable action yet.

### Menu/shell interruptions and Busy input (API149 internal increment)

The installed map preparation now identifies physical gameplay responses that
contain an admitted Animated Move Start. If any such Start targets an active
actor, physical input is discarded before queueing, facing writes or other
response actions. This applies to buttons as well as joystick directions; it
uses the actual response root and descriptor identity, not a button number,
event label or global gameplay lock. Conditional alternatives for the same input
are conservatively treated as one movement response. Authors should keep menu,
restart and other non-movement controls in separate responses. Shared-behavior
and callable-flow Starts remain unavailable in this installed slice.

Queued physical roots are checked again before delivery: a second gesture accepted
before the first Start committed cannot replay after its final receipt. At most
one queued root is discarded per service call. Discards return `PS_SM_IGNORED`
and increment rejected, not delivered. Stale activation checks still run first.
Named/debug roots, schedules, timers and receipt-backed arrival deliveries retain
their existing semantics. Focused menu navigation bypasses movement filtering.
Existing neutral rearming, focus generation and held-input quarantine remain the
input owner's responsibility; this work introduces no repeat or replay policy.

Menu snapshots retain the sampled slide/clip/camera position but are submitted
as static output. Retaining an unfinished move does not classify a modal picture
as live gameplay animation or require waiting until arrival. Suspended gameplay
also does not keep its movement producer running. The existing bounded modal and
shell paths settle Display ownership, freeze the presentation clock and restore
the current sample before ordinary gameplay resumes. Shell over an open menu
returns to that menu. Logical destination and occupancy remain committed.

Native installed qualification now covers slide-only and fitted walk clips, fresh
inspection and receipt reuse, two pre-commit physical inputs, Busy rejection with
and without an authored Busy branch, stale activation, menu open/navigation/close,
five-second menu time, shell over menu, a separate shell interruption while sliding,
unchanged progress/occupancy and no premature pickup, followed by exactly one
arrival/pickup. Core receipt tests also suspend between final submission and
acknowledgement and retain completion for once-only delivery after resume.
Existing scope-input tests cover held-control snapshots and queue races; existing
shell bridge tests cover a pending modal handoff and owner timeout.

Platform input, Audio and Display acknowledgements are simulated in these native
tests. They do not establish physical STOP2, optical continuity, audio quality or
hardware timing. The existing dungeon/combat assets and sources remain unchanged.
Receipt compatibility is **20**, reflecting the installed preparation admission
callback; old memory proofs must be rechecked. No new queue, heap, thread or
package-controlled power policy is introduced.

Remaining before hardware: matching public preview execution, executable discovery
and export/readiness enablement, and a playable public-authoring fixture. Hardware
qualification must exercise ordinary movement/menu/shell use, interruption near
arrival, restart/Scene replacement, and return to STOP2.

Validation for this increment: six targeted lifecycle/input tests passed; the
broader package/Scene-memory/combat run passed 37 of 39 tests. The two failures
(`test_readable_effect_bench_native_playback` and
`test_real_audio_effect_bench_native_playback`) are pre-native egg-byte assertions,
reproduced using their committed test methods and unchanged compiler/generators.
They remain outstanding; this increment does not update their expected artifacts.
Changed ARM integration objects compile; no full-image or hardware qualification
is claimed by these results.

## API150 public execution and playable qualification

`service.hello.scene_machines.animated_move` now advertises preview and development
export/runtime support, with `hardware_validation: pending_operator_test`.
The source stays version 1 and the installed encoding stays AMV1/RSP1 v8. Existing
projects keep their chosen execution semantics; no migration is performed.

Use an incremental `terminal_order_v1` map Scene. Author an explicit ordinary
machine response: Facing -> destination clear decision -> `movement.start` ->
State terminal. Declare descriptors through `scene.animated_move.set`; inspect
`movement.busy` where needed. A matching clear proof after the last position/Facing
write is still required. Configure the arrival's named receiver explicitly.
Do not send enemy turns in the Start response: put that policy in the arrival
response. The fixture uses a Moving State for its player rules; this is authored
logic, not an engine-wide lock. Independent actors retain independent timelines.

Public preview uses the existing checked world writer inside the existing cloned
transaction. Failed later actions roll back both occupancy and the new move.
Visual coordinates and the Follow camera interpolate separately from logical
coordinates. Pickup collection waits for the final composed-frame receipt and
arrival, even though the destination was occupied at Start. Busy physical inputs
are discarded before response actions; menu navigation remains available. Menu
and shell freeze the remaining duration, and Scene replacement cancels old moves.
The preview offers a 40 ms active-slide scheduling hint, not a device frame-rate
or power guarantee. Browser time still comes from the host's elapsed-time input.

Optional walking clips support preserve/fit timing and once/count/until-arrival
according to the schema. The preview restores normal presentation selection at
arrival and does not reset unrelated looping animation clocks.

Current limits remain explicit: starts belong to ordinary **explicit responses**,
not plain legacy action routes, shared behaviors or callable flows. Travel is one
checked adjacent cell, including eight-way strict corner blocking. There is no
multi-cell pathfinding, arbitrary-speed movement or input-active game clock here.
Public map export still applies its existing package/profile restrictions.

The separate `tools/authoring/author_animated_move.py` builder starts from public
project creation via the existing adventure builders and adds all move descriptors
through public commands. It does not read or rewrite a completed canonical project.
It produces the sword/bow adventure with eight-direction 500 ms sliding, two fitted
walk cycles, arrival-triggered enemy turns, pickups and the existing pause menu.

Qualification covers public save/reopen and undo/redo; occupancy and deferred
pickups; signed interpolation and camera following; clip repetition; rollback;
busy input; menu and nested shell; installed fresh/receipt loading; and actual
browser-worker preview plus byte-identical egg export. Native owner receipts are
simulated and browser receipts prove composition only. Android and physical HW6
qualification of this new slice remain pending.

See [[Animated_Move_Hardware_Test]] for the playable acceptance procedure.

### Late-display timing correction (2026-11-16)

Visual sampling intervals are opportunities to show current movement, not required
simulation steps. After a delayed Display receipt, Runtime advances to elapsed
Scene time, bounded by queued input, timers and movement arrival. It may skip
obsolete intermediate slide pictures; it does not replay them to slow Scene time.
Other objects retain their existing animation phase on the same Scene clock.
The final movement frame still needs a Display receipt before arrival is queued.
Menu/shell suspension still excludes paused time. Coordinated clip boundaries
retain their existing policy. No frame-rate guarantee or power-policy change is
introduced.

The first HW6 run confirmed functional sliding but reported stretched movement
and unrelated animations slowing during travel. The timing correction requires
another hardware run; that report is not recorded as timing acceptance.

### Reusable behaviour extension in progress (2026-11-17)

The requested authoring operation is a behaviour-local Animated Move, bound to
Self at placement. Each instance has independent movement and Busy state. Its
arrival is delivered directly to that same instance after its final Display
receipt. A shared ordinary writer supplies ownership and pause scope; it must
not merge instance timelines or require author-written relay events.

The native transport/execution foundation now supports AMV1 version 2. Its record
size and storage plan are unchanged. Record words 11 and 12 contain the instance
index plus one and behaviour-local move index plus one. Both zero retain ordinary
addressing; version 1 remains byte-compatible and requires all reserved words
zero. Version 2 requires at least one instance binding. Duplicate instance/local
pairs, inconsistent actor/writer bindings and nonzero trailing reserved words are
rejected. Shape validation alone never grants execution.

Installed admission checks the instance's own X/Y bindings and writer, its direct
untyped input, scope, checked destination, visual binding and the combined arrival
event-chain budget. Response association resolves local move operands separately
for every placement. Runtime uses the current recipient instance to select the
admitted descriptor; Busy and receipt-backed completion remain per actor.

The source, preview and installed export paths below are now connected and
software-qualified. Hardware qualification of the reusable extension is pending.
The canonical dungeon remains unchanged. Intermittent snapping and skipped enemy
turns remain open; this extension does not claim to resolve either report.

### Behaviour-local editing and source compilation (in progress)

`scene.animated_move.set` and `scene.animated_move.remove` accept optional
`behavior_ref` to address an existing local v3 behaviour. Omitting it retains the
ordinary-machine command. The behaviour owns `animated_moves: {version: 1, moves:
[...]}`. A local move has `move_id`, `destination_ref`, `duration_ms`, optional
`clip`, and `completion: {event_ref: ...}`. It has no authored Scene owner or actor
selector: both come from the instance. Busy uses `entity_ref: "self"`. Linked
project definitions remain shared and must be edited at their source; this
command never detaches them.

Incomplete declarations save and reopen, support undo/redo, and preserve Scene
content. Execution diagnostics check local destination identity, writable Self
X/Y, adjacency with actor occupancy, arrival input identity, and a clear check on
every path after writes. Removal preserves referring actions for diagnostics.
Private source compilation retains local movement operands and the shared
behaviour definition; it does not manufacture relay events or extra machines.

Public preview and export now support these local descriptors. Preview holds a
separate timeline per instance, including different durations, independent arrival,
menu suspension and walk-clip binding to each placement's visual. Export binds
local destination operands, owner, actor, visual and local arrival input into AMV1
v2 descriptors. The installed outer bundle decoder accepts v1 and v2 and retains
full detailed semantic admission. Existing ordinary movement is unchanged.

Discovery reports reusable editing/preview/export/runtime support as development
restricted with hardware validation pending. Callable-flow movement is still
unsupported. No browser runtime artifact was published by this change.

The public `author_animated_move.py` fixture now gives the shared Enemy two local
250 ms slide descriptors and moving/arrival States. Both placements use the same
definition with separate movement and completion. Player slides remain 500 ms.
Installed tests exercise simultaneous enemy slides, intermediate samples and
separate arrival delivery with and without inspection receipts. Preview additionally
tests different instance durations and shared clips. Native unit tests cover one
arrival while another actor remains active.

Actual Cortex-M33 preparation uses approximately 63.0 KiB of the unchanged 64 KiB
arena (64,516–64,524 bytes across generated fixtures), leaving about 1 KiB. This is
a measured fit, not broad content headroom. The x64 native harness needs 128 KiB
test-only storage because pointer sizes enlarge its layout; ARM qualification
separately executes against the production 65,536-byte limit. Firmware memory
limits were not increased.

## Late arrival timing and Scene allocation audit (2026-11-17)

A delayed final Display receipt can deliver a player's arrival while the applied
Scene clock is still behind awake time. Enemy moves started by that arrival must
not inherit time from before their start. The installed completion-root path now
records that preceding clock debt in each newly staged movement row. Both
prospective first-frame sampling and committed timeline advancement exclude it.
Existing moves, Scene time, looping animations and effects retain their clocks.
The offset belongs to the candidate bank, so refused transactions discard it;
final Display receipt remains required before arrival delivery. Scope suspension
still freezes the move. This is not a global clock reset or duration extension.

The regression holds the player's 500 ms final receipt until 750 ms. Both enemies
then start at elapsed zero, are rendered halfway at 875 ms, and finish separately
at 1000 ms. Tests also cover an already-running actor advancing normally,
prospective sampling without mutation, scope suspension, rollback, and old receipt
refusal. Hardware validation remains pending. Intermittent player snapping and
skipped turns remain open; this fixes the reproduced enemy start-time error.

### Scene memory: measured reservations, not general game headroom

Cortex-M33 production preparation for the delivered enemy-slide fixture requires
64,548 bytes of the unchanged 65,536-byte Scene arena, leaving 988 bytes. The new
private timing field costs 24 bytes across two banks for three movable actors.
Launch receipt compatibility is 21; reinstall the same egg to recompute admission.
These figures come from executing the ARM preparation code in software, not from
an x64 layout or an on-device high-water measurement.

| Scene allocation | Bytes |
| --- | ---: |
| Retained package sections and map headers | 20,231 |
| Decoded metadata and alignment | 1,485 |
| Map cache and composed background | 5,044 |
| World transaction journal | 600 |
| Sprite-frame reservation | 17,104 |
| Pause lifecycle candidate/workspace | 8,736 |
| Menu controller | 1,144 |
| Shared behavior definitions, instances and execution scratch | 5,120 |
| Response views, coordinated/Animated Move storage and completion scratch | 2,320 |
| Instance controls | 668 |
| Routing scratch | 807 |
| Actor/query/terrain suffix | 1,289 |
| **Total** | **64,548** |

The earlier compact shared-definition work remains effective: the three decoded
behavior definitions occupy 472 bytes. Instance execution scratch is 2,120 bytes;
the 50-entry queue uses 1,000 bytes. These are included in the 5,120-byte region,
not extra allocations. Display output storage remains separate from this arena.

The largest avoidable costs to investigate next are:

1. **Sprite reservation overlap.** `ps_map_scene_check.c` measures 4,008 bytes for
   20 initial frames. `ClipReserve` expands the deduplicated initial/action-clip
   union to 13,736 bytes for 58 frames. `SelectorReserve` then adds 3,368 bytes
   (five independent maxima: 1,024, 1,024, 1,024, 256 and 40). Its documented
   conservative formula can count frames already in that union or another
   selector. This is reservation overcount, not evidence of per-enemy copies of
   pixel data. The whole 3,368 bytes is not yet proven recoverable. A replacement
   bound must cover simultaneous independent instances and held final frames.
2. **Fixed pause transaction storage.** `PS_HW6_MachineHostMenu` reserves a
   3,016-byte candidate and a 5,528-byte staging workspace: 8,544 of its 8,736
   bytes, even for this three-page, eight-entry menu. Content-scaled transaction
   storage is a useful target. Reusing other workspaces requires a lifetime and
   ownership proof; they cannot simply be overlaid while playback borrows them.
3. **Retained wire/runtime duplication.** The 20,231-byte prefix includes a
   12,380-byte graph, 2,903 bytes of strings and 2,324 bytes of asset metadata.
   Determine which tables execution still addresses before eliminating or
   relocating anything. Small visible logic does not imply a small compiled
   representation. Keep diagnostics and static admission intact.

The audit helper now reports the optional response/movement region explicitly.
Local audit evidence is in `build/enemy-memory-breakdown.json` and
`build/enemy-graphics-audit.log`; the latter is an instrumented temporary native
copy, not modified firmware. Firmware linking uses 783,304/786,432 main RAM bytes
and 15,480/16,384 SRAM4 bytes. Raising the Scene ceiling is therefore not a
headroom solution. No memory ceilings, clock policy or production caching were
changed by this audit. Reducing the redundant reservations and fixed costs is
separate implementation work, not a completed optimization.

### Ordinary-input start debt correction (2026-11-17)

The API9 frozen player capture showed 800 ms of prospective age before a new
500 ms move: both transferred pictures projected its endpoint. The existing
per-move start offset only covered completion roots. Ordinary input bypassed it.
`AnchorNewMoves` now applies that offset to every newly started candidate move;
already-running moves and global Scene time are unchanged. The offset remains
transaction-owned until resolution, so rejected work cannot alter live clocks.

A fresh installed-Scene regression accepts LEFT at 0 and services it at 800 ms.
Before the correction its first projected picture was 500/500 ms with zero offset.
Afterward the first picture is 0 ms, Scene time catches up to 800 ms, and the move
reaches 250 ms at time 1050. Holding the final Display receipt keeps arrival
pending; releasing it delivers arrival. Both fresh inspection and retained
receipt loading are exercised. Existing independent enemy, menu/shell, playback
and rollback regressions pass. This corrects pre-start debt, not arbitrarily slow
Display receipts after a move starts. The subsequent operator retest reported no
further snapping, with menu/shell and STOP2 passing; recurrence monitoring remains
appropriate for this intermittent issue.


## Deferred efficiency work: RAM and offscreen movement (2026-11-17)

These are planned optimizations, not new shipped capabilities. Address them as a
separate increment from projectile semantics. The allocation audit above remains
the starting point: deduplicate proven overlapping graphics reservations, scale
optional pause/menu storage by authored use, and audit retained wire/runtime table
lifetimes before removing copies. Do not raise ceilings to fit the fixture or
weaken admission. Prove headroom with larger authored content and unused-feature
cases, not only the demo. Preserve per-instance state and shared immutable data.

The agreed offscreen policy removes invisible movement waits: a wholly offscreen
Animated Move performs the same checked logical move, skips intermediate pictures
and movement-only clip playback, and queues completion without waiting its authored
duration. Subsequent State, pickup and turn logic still runs. Completion stays in
the bounded FIFO; it is never an inline recursive callback. Preserve accepted event
order, exactly-once completion, rollback and per-instance independence. This is an
explicit change to completion timing, not merely raster clipping: document timer
and ordering consequences rather than asserting universal timing equivalence.

Admission must establish that presentation is unnecessary, considering the whole
slide bounds, clip/effect extent, camera movement/follow target and visibility.
Entering or crossing the viewport requires the visible path; an offscreen endpoint
alone is insufficient. Unknown visibility conservatively keeps presentation.
Camera movement or showing the world later presents the committed final state.
No nonexistent Display receipt may be fabricated: the optimized path needs a
separate admitted no-presentation completion path. Menus/shell suspension must not
allow gameplay completions to escape into suspended scopes. Gameplay SFX remains
an authored action; do not silently suppress it because the actor is offscreen.

Acceptance: all enemies offscreen complete their turn without animation-duration
waits; mixed visible/offscreen actors retain deterministic turn logic; camera-follow,
viewport-crossing and large sprites animate correctly; collision rejection, rollback,
menu/shell/restart and no-duplicate arrival pass. Measure avoided preparation,
rendering and awake time independently of thread wake counters. Mirror semantics
in preview, export and device execution; preserve old projects through an explicit
compatibility policy before enabling the optimization.
