# Input-active gameplay and shared movement foundations

Status: agreed design direction, 2026-11-14; API142 discrete diagonal destinations are implemented. Continuous and animated movement extensions remain planned.
Original baseline: API140, source 81112f9667da4683d0271e25fe984895aaf6095a.
Current input checkpoint: API141 neutral-gesture selection, preview and installed
consumption are connected; four/eight-way HW6 input fixtures passed on 2026-11-15. New browser artifact qualification remains pending.
The grid transition below is not implemented or advertised by API141.
The API142 implementation is specified in [[Diagonal_Checked_Destinations]]; the ordinary diagonal movement fixture passed hardware checks on 2026-11-15; shared-behavior diagonals have native installed-playback coverage. Future facilities described below are not advertised as implemented. Preserve existing projects and the
canonical dungeon/pet. Coordinate with [[Dungeon_Quest_Chapter_1_Plan]] and
[[Authorable_Dungeon_Design]].

## Objective

Support ordinary general Scenes with inspectable logic for turn-based movement,
proportional top-down movement and, later, sidescroller motion. A live game advances
while controls are active or authored gameplay needs to finish; at rest Platform
can enter STOP2 while eligible looping presentation continues. This is not a new
Scene type, arbitrary program executor or package-controlled sleep policy.
Separate program/animation Scene proposals should be reassessed after these general
facilities are demonstrated, not declared redundant ahead of qualification.

## Existing foundations and actual gaps

The joystick contract exposes normalized X/Y, magnitude, canonical direction bits,
dominant-axis direction and sample age. Firmware ps_input_joystick.h contains
normalized_x, normalized_y and magnitude. The Platform has awake sampling and
held-gesture STOP2 guards. These are foundations, not proof of an authored analog
input path or proportional movement. See [[Joystick_Hall_Input_Contract]].
Current dungeon movement checks discrete grid destinations. Sub-cell movement was
explicitly deferred. Existing camera, transactions, menu/shell interruption,
rendering ownership and phase-preserving LPBAM handoff should be extended rather
than replaced. Existing realtime admission is not performance qualification of a
live game. See [[Power_and_Sleep_Policy]] and [[Display_and_Rendering_Contract]].

Missing end-to-end facilities include public analog operands, bounded active ticks,
fractional positions, continuous collision resolution, camera/presentation support,
and installed export/admission for those semantics. Implement and qualify the device
path together with authoring and browser preview; do not accumulate preview-only
mechanics and describe them as hardware-ready.

## Shared input foundation; distinct consumption policies

One coherent calibrated sample supplies vector, magnitude, activity and direction.
Raw magnetic counts are never game operands. Define public units/ranges, radial
speed limiting, deadzone/response curve, hysteresis, validity, age and timestamp
semantics before encoding. Holding a steady vector must still drive movement ticks;
movement cannot depend on receiving repeated direction-change events.

- Chapter 1: named eight directions, one discrete gesture until neutral; no held
  repeat or extra turn on a direction switch. Retain agreed Act/Inspect/Face controls.
- Input-active games: use the full vector, including diagonals and proportional
  deflection; keep sampling and ticking until neutral and any continuation completes.
- Existing four-way projects retain their dominant-axis/gesture behavior unchanged.

Keep these explicit policies, not a global change to input handling. Directional
presentation and interaction approach rules need compatibility for eight directions.
Do not infer diagonal attack adjacency or corner-cutting from the analog vector.
The user's physical Chapter 1 units determine those reference rules.

## Time and activity

Separate the following clock domains and their ownership:

| Domain | At neutral/rest |
| --- | --- |
| Active gameplay simulation | Stops when no authored continuation needs ticks |
| Independent timers and scheduled events | Remain scheduled; bounded work may wake the device |
| Presentation | Loops may continue autonomously; one-shots finish before sleep |
| System/wall time | Continues under existing reconciliation policy |

No elapsed sleep interval is applied later as a giant movement delta or unbounded
catch-up backlog. Authors explicitly choose the clock for a timer. Existing timer
semantics remain unchanged unless a project explicitly adopts the new mode.
An independent event can perform bounded logic and request gameplay continuation;
it must not silently restart all movement clocks.

The agreed activity rule is controls active OR unfinished authored gameplay.
Pushing against a wall keeps gameplay active, including enemies using that clock.
A jump, knockback or deceleration may keep gameplay active after stick release.
Example author expression: joystick active OR Player Airborne OR Player Knocked Back.
This expression is illustrative, not a published field or command syntax.

Continuation should be expressible through ordinary state/condition logic rather
than an invisible permanent wake lock. Define scope membership and dependencies so
an Airborne condition can receive gravity ticks until it becomes Grounded. Menu and
shell suspension override normal gameplay activity and preserve/resume it through
existing lifecycle rules. Quarantine held inputs on focus transfers as today.

A one-shot presentation keeps its required presentation work alive until completion;
it does not implicitly keep enemy simulation ticking. Do not restart or truncate
it on neutral. Loops retain the current frame/phase through eligible STOP2 handoff.
If presentation cannot be admitted to LPBAM, use a documented bounded fallback;
never claim every arbitrary animation combination runs autonomously.

## Authorable movement primitives

A movement controller is ordinary inspectable machine/flow logic, optionally reused
as a prefab. It must not be an opaque fixed recipe. The engine supplies difficult,
reusable operations; authors control ordering and game rules:

1. Receive a gameplay tick and read its coherent joystick sample.
2. Resolve displacement from vector, authored speed and simulation duration.
3. Check/resolve the destination against configured terrain and actor collisions.
4. Apply the same checked result within that transaction.
5. Set facing and presentation as authored.

Provide fractional world positions with deterministic fixed-point arithmetic,
explicit units, range/overflow admission and defined rounding only at rendering.
Low deflection accumulates subpixel motion; diagonal speed is bounded. Preserve
existing grid coordinates and low-level writes. Do not silently change old maps,
collision shapes or camera positioning.

Continuous collision needs actor footprints, multi-cell crossing, no tunnelling,
bounds, corner behavior and deterministic actor order. Decide blocking versus wall
sliding explicitly. Reuse terrain data, occupancy and transaction machinery where
valid; an adjacent-cell query alone does not implement continuous collision.
Checked results cannot survive into another event or be applied after invalidation.
Invalid/stale queries reject with authored-path diagnostics, never mean clear.

Sidescrollers later compose velocity, acceleration/gravity, grounded checks and
collision results with ordinary states. Jump continuation must not stop before
landing solely because input returned neutral. Slopes, moving platforms and a
full physics engine are not implicitly included in the first slice.

## Grid movement transitions: one-shot walk between loops

The accepted commit, occupancy, arrival, Follow-camera and interruption semantics
are specified in [[Animated_Move_Design]] (2026-11-16). They supersede earlier
undecided timing and concurrent-turn examples. Animated Move remains unimplemented.

### Purpose and compatibility

Add an opt-in presentation transition to accepted grid movement, independently of
continuous analog movement. The author can keep a right-facing idle loop, play a
right-facing walk once during a cell move, then return to an idle loop. This uses
the general Scene, existing animation/effect facilities and owner lifecycle; it is
not a new Scene type or a second movement executor.

Existing projects keep instantaneous grid movement and their current animation,
input and turn ordering. No migration, runtime default, source field, command name
or discovery capability is introduced by this plan. Hardware tests of API141 input
do not qualify movement transitions.

The agreed presentation choices are:

- Slide only: interpolate position while retaining the selected sprite animation.
- One-shot only: play a selected animation once without positional interpolation;
  the grid position still changes immediately as it does today.
- Combined: play the selected one-shot and slide on one finite timeline.
- Instant: the existing behavior, including when no transition is authored.

### Logical move and visual movement

The readable authoring flow remains event -> destination clear? -> accepted move
and presentation -> terminal. The engine resolves and commits the same checked
destination. Only a successful transaction creates a transition. A rejected or
rolled-back move creates neither a slide nor a walk. Authors can separately choose
a blocked-movement response; walking into a wall is not implied.

Capture the old displayed world position before the successful move, and retain
the committed destination as the endpoint. Collision, occupancy, interaction and
other game rules observe the committed grid cell, never intermediate drawn pixels.
This first slice does not provide fractional gameplay coordinates, swept collision,
pixel-based attacks or another opportunity to query/move partway through a cell.

The logical event chain stays bounded and completes in its existing order. A visual
transition does not insert waits into flows, delay queued recipients, advance enemy
turns or change terminal-order State visibility. For the new dungeon slice, the
authored arrival response resolves pickups and then advances enemies after the
player's final Display receipt. The move commits its destination at acceptance;
origin occupancy is released then. Other authored turn policies remain explicit;
the renderer does not invent or silently reorder enemy turns.

Presentation needs an explicit bounded busy/completion result associated with the
accepted movement, including actor and activation identity. It must be inspectable
and usable by ordinary logic/controller composition, without scratch coordinates
or hand-built timer chains. Completion is delivered at most once; cancellation,
Scene replacement and rollback cannot produce an old completion in a new Scene.
Proposed representation is an engine-owned transition handle with actor/activation
identity, Busy inspection and a queued completion delivered once after the final
display-owner receipt. That receipt is not proof of optical completion. Cancellation
is distinct from successful completion. No author-maintained busy Boolean is required.
Exact source syntax, owner integration and completion-group representation remain
to be settled before implementation.

### One timeline, separate sprite and position updates

A combined transition has one finite movement duration. The author has requested
support for clips shorter than a move and repeated walking/running clips. Proposed
settings are Play once, Repeat a bounded count, or Repeat until arrival. Timing
choices should be named: Fit to movement duration or Preserve authored clip timing.
Under Preserve timing, a finite clip holds its last frame if it ends early; arrival
ends the movement override even if a repeat remains. Fit distributes the selected
finite sequence over the duration. Exact supported combinations and bounds must
be settled in the source contract; these are not existing API fields.

Slide-only uses an explicit positive bounded duration. A combined action may default
to the selected finite clip sequence's duration, but must not require a one-cycle
clip. No infinite movement, unbounded repeat count or automatic gameplay speed
change. Two-cell running additionally requires a checked path, described in the
[spatial query plan](Spatial_Query_Plan.md).

Sprite-frame selection and position interpolation sample that same timeline but
need not have the same update count. A two-frame walk may accompany several
intermediate positions. Start with linear interpolation, deterministic rounding
and an exact final endpoint. An overload may skip obsolete intermediate visual
samples under a documented policy; it must not replay a backlog, create additional
moves or leave the final sprite short of the destination.

There is no 30 fps requirement and no guaranteed number of intermediate frames.
Measure a small bounded sequence on HW6 first. The existing 250 ms looping cadence
is not spare CPU time and does not promise a particular slide refresh rate.
Keep unrelated actors' animation phases intact. Slide-only does not restart their
or the moving actor's animation merely because a new position is drawn.

At completion the temporary movement override ends and normal authored presentation
selection resumes. "Idle" does not mean a hardcoded asset: logic may select a walk
loop and later switch it to idle with an independent timer, subject to normal STOP2
admission. Finishing Walk right can therefore select Idle right looping or retain
an authored continuation loop. Define whether the selected loop starts at its first
frame or resumes a retained phase before implementation; do not use an incidental
current machine State or reset every Scene animation. A suspended transition resumes
its own retained phase and remaining duration, not a new walk from frame one.

A fixed camera may be used during prototyping, but the first complete Animated Move
slice must include Follow-camera support. Follow must use the same
visual position during the slide, including clamping, so it does not jump to the
committed endpoint first. Collision queries still use logical positions. Camera
retargeting, offsets and interruption require deterministic composition; this is
not the separately deferred authored timed Pan to feature. Do not advertise Follow
plus sliding until this path is implemented and qualified.

### New input during the transition

Agreed policy: discard movement while busy, with menu and shell still available.
The following controller details implement that policy and require qualification:

- One in-flight movement transition per actor; no accumulating movement queue.
- The movement controller admits the next turn only after its declared turn's
  transitions finish. For the dungeon, include player and patrol transitions in
  that bounded completion condition, rather than unlocking when only the player
  arrives. Independent gameplay timers retain their own clock rules.
- Movement attempts received while busy are consumed/discarded, not saved for
  later, and do not change facing, occupancy or turn count under this policy.
- A direction held across completion does not become a new move. The neutral-
  gesture profile still requires release followed by a fresh gesture. Busy input
  must not bypass that latch or be retried as an implicit extra turn.
- Busy is a gameplay admission condition, not a blanket input-owner lock. Menu
  opening, shell/system precedence and authored exit/restart remain serviceable.
- No automatic snap-to-end, interrupt-and-restart, repeat, or one-slot buffering
  is included. Those may be explicit later policies with separate acceptance.

The controller and its busy check must be constructible through public primitives.
Do not silently attach this policy to all coordinate writes or all machines. Any
new input policy must remain distinct from the continuous input-active controller,
which will consume a held vector on active ticks instead of discrete turns.

### Menu, shell, restart and failure

Menu or shell entry must not wait for the walk to finish. At the existing safe
transaction/owner boundary, settle or cancel in-flight display work and retain the
logical endpoint, visual progress, one-shot phase, remaining duration and selected
loop continuation. This is lifecycle suspension of accepted presentation, not
rollback of the already committed gameplay turn.

A Pause Menu freezes the gameplay transition clock. A visible world stays frozen;
a hidden world does not continue drawing movement behind the menu. Menu animation,
input and audio remain independent. Shell entry while the menu is open suspends the
package and resumes back into that menu. Closing the menu or resuming gameplay
restores the retained transition coherently before admitting fresh gameplay input.
Elapsed menu/shell time must not finish the slide or create catch-up frames.

Existing menu audio policy remains: gameplay audio stops on entry and is not replayed
on return. Restoring the remaining visual one-shot must not retrigger its start SFX,
State entry, movement action or turn. Apply held-input quarantine on all focus changes.

Restart or Scene exit retires the transition through existing owners and invalidates
its completion. No general same-Scene cancel-and-return action is included in the
first slice; accepted occupancy cannot silently be rewound. It does not
force an obsolete endpoint frame onto the next Scene. Opening/closing failure must
retain a coherent usable state and system escape path; no stranded input ownership
or permanent presentation activity. Visual admission/transfer failure uses the
existing explicit error/recovery contract; never silently roll back a published
logical move or claim that its visual endpoint was displayed.

### Power and implementation boundary

A finite transition retains required presentation activity after stick release,
like other one-shots. This does not itself keep active gameplay/enemy ticks running.
After arrival and one-shot completion, publish the selected loop, prepare eligible
LPBAM playback, and release presentation activity. Platform decides whether STOP2
is safe. Do not rebuild a future LPBAM loop for each intermediate slide sample.

Reuse interpolation/timeline/focus work for the later continuous movement slice,
but do not require analog gameplay operands or fractional collision to ship this
opt-in grid feature. No clock, sleep policy or fixed refresh-rate change is approved
by this documentation.

## Scheduling, presentation and power

Use bounded deterministic updates through existing owners, not a busy loop or
per-input queue flood. Specify simulation interval, maximum work, overrun policy,
sample coalescing, tick ordering and visual publication before implementation.
Do not replay an unlimited backlog or silently vary simulation with renderer load.
Simulation rate, display refresh and sprite animation cadence are separate values.
250 ms idle animation does not impose a 250 ms movement update period.

While active, publish live visual updates without recompiling an autonomous future
sequence for every displacement. At rest, settle/cancel accepted work using existing
ownership, preserve the current presentation phase, prepare idle LPBAM and release
activity intent. Platform alone decides sleep, clocks and peripheral transitions.
An input during preparation must cancel/reconcile the handoff without a lost move,
stale frame or duplicate update. Existing owner boundaries and static budgets stay.

Expose reasons for ongoing activity and sleep blockers. Stale samples, input faults,
stuck controls and failed continuation must have explicit bounded recovery policy;
never interpret failed sampling as neutral. A legitimate long hold is different
from a stuck sensor. Define that distinction before shipping, not by an arbitrary
hidden timeout. No battery-life or frame-rate guarantee exists until measured.

## Authoring corrections before new implementation

First complete the [API143 authoring audit corrections](Studio_API143_Authoring_Audit.md):
preserve shared flowchart links during duplication, add safe live authored inversion,
and remove repeated unrelated work from live visibility edits. Qualify the packaged
browser worker and publish matching contracts before resuming new spatial/movement
facilities. These corrections do not change the canonical dungeon or firmware.

## Coordinated implementation sequence

Each executable milestone includes versioned source contracts, discovery, public
editing, unfinished save/reopen, undo/redo, preview/debugging, package encoding,
installed storage/receipts/admission and runtime execution. Preserve ownership,
transaction rollback and existing export restrictions. Hand GUI a qualified slice
at each stage, not speculative capabilities.

| Stage | Deliverable | Acceptance and relation to Chapter 1 |
| --- | --- | --- |
| 1. Input foundation | Coherent normalized vector and named eight-direction semantics with explicit consumption policies | Hardware diagonal/deflection/neutral tests; preserve cardinal regressions; author Chapter 1 discrete gestures and analog inspection through public operations |
| 2. Discrete diagonals | Eight-direction checked grid movement/facing and targeting compatibility | Confirm Chapter 1 corners/adjacency/turn cost on reference units; export and hardware-test C1-01/C1-02 without enabling continuous movement |
| 2a. Optional grid transition | Slide and optional movement clip on a shared bounded timeline, including Follow camera and lifecycle integration | Publicly author Instant, Slide, one-shot and combined modes; qualify input-busy policy, menu/shell, terminal endpoint and STOP2 on HW6 before GUI exposure |
| 2b. Spatial queries | Common cell operands, named distance and bounded first enemy before wall; then multi-cell paths | Follow [the spatial audit and plan](Spatial_Query_Plan.md); connect authoring, preview, device admission and hardware for each slice |
| 3. Active time | Gameplay tick, authored continuation and independent timers | Build from empty Scene; test held-stick wall pushing, neutral, scheduled wake, menu/shell and no sleep-time catch-up on device |
| 4. Continuous top-down slice | Fractional displacement/collision, camera and live-to-idle presentation | One player, one enemy and a wall; analog speed and diagonals; repeat wake/move/rest/STOP2 with real renderer and packer |
| 5. Rest completion | Minimal airborne/gravity/landing and knockback construction | Release mid-jump; land then sleep; enemy clock continues only according to authored policy; not a full platformer engine |
| 6. Reuse and consolidation | Inspectable controller examples/prefabs and consolidated GUI contracts | Rebuild both discrete and continuous controllers without hidden wiring; document measured limits and remaining extensions |

Stages 1-2 share input/direction infrastructure with the Chapter 1 plan; they do not
replace its remaining combat, inventory, floor/run, trading or progression work.
Stage 2a may start with four-way movement and does not wait for diagonal collision.
Qualify diagonal transitions only after Stage 2 defines the logical move.
Stages 3-5 form a separately qualified general-Scene slice so Chapter 1 completion
is not blocked on a full sidescroller. Avoid coupling every new capability to one
large dungeon rewrite. Preserve the canonical examples as regression references.

## Acceptance and decisions to resolve

Construct examples using public commands from an empty project. Save/reopen each
unfinished step, undo/redo, inspect event -> condition -> actions -> terminal logic,
and export the same source tested in preview. Studio must expose inputs, clocks,
activity conditions, movement results and bindings without synthetic relay plumbing.
Debug stepping must freeze automatic ticks, permit explicit tick/time advancement,
and reveal sample, clock, fractional displacement, collision and committed position.
A debugger pause must not create simulation catch-up on resume.

Test minimum/half/full deflection, all angles, diagonal speed, noisy neutral, held
input, no displacement against walls, corner contacts, high-speed cell crossings,
multiple actors, initial/follow camera, stale input, rollback, pending input at sleep,
loops and one-shots, timer wake, menu/shell interruption, restart/Scene exit and error
recovery. Include both non-map and map Scenes; non-map Scenes gain no map requirement.

Measure input-to-display separately from input-to-idle, sustained update cost,
memory/queue bounds, active current and idle STOP2 current. Repeat with representative
maps and animations, not only an empty test. Browser success is not hardware proof.

Before the corresponding implementation, settle: public vector units/curve;
simulation/refresh targets; overrun policy; continuation expression restrictions;
fractional precision/range; collision footprint/sliding rules; directional facing
while analog; and stale/stuck-input recovery. Chapter 1 diagonal rules remain user
verification questions. These are concrete design decisions, not requests to invent
new Scene types or silently alter the tested dungeon.

## Shared input contract checkpoint (2026-11-14)

[[Shared_Joystick_Input_Contract]] now specifies units, radial limiting, direction mapping, consumption policies, focus/freshness and compatibility. This is contract work only; active ticks and new device input transport are still pending. Legacy magnitude/activity differ from the proposed analog values and must remain unchanged.

## Adapter checkpoint (2026-11-14)

The shared input contract now has an isolated C adapter, native regression tests
and Cortex-M33 compilation. See [[Shared_Joystick_Input_Contract]] for exact scope.
It has no live input consumer and does not change project behavior or enable public
analog capabilities. Stage 1 remains incomplete until owner/wake/focus integration,
public transport and hardware qualification are connected.

## Owner connection checkpoint (2026-11-14)

The opt-in owner bridge now retains coherent normal and wake samples, processes
neutral edges before coalescing, and protects scope/Scene/shell handoffs with an
acquisition epoch and bounded freshness. It remains disabled for existing projects.
The legacy wake read budget and cardinal result are unchanged. See the owner
checkpoint in [[Shared_Joystick_Input_Contract]] for exact failure and buffering
semantics and qualification limits.

Stage 1 is not complete: public profile/source selection, browser/preview and
installed recipient consumption must be connected and hardware-qualified before
Studio advertises the extension. No active simulation tick or diagonal map movement
is introduced by this checkpoint.

## Grid transition acceptance and implementation decisions

Build a separate public-authoring fixture; preserve the current dungeon as the
instant-movement regression reference. Start from a map, an actor, its idle loop,
a one-shot walk and an ordinary checked movement response. Save/reopen and undo/redo
at each unfinished stage. The same authored source must preview and export.

1. Compare Instant, Slide-only, one-shot-only and combined behavior. Check correct
   direction, exact endpoint, return to the selected idle loop and blocked cells.
2. Prove occupancy is committed once, rollback creates no visual work, and patrol
   turn ordering/loss suppression does not change. Multiple actors share bounded
   rendering resources without extra turns or duplicate completions.
3. Hold/sweep/tap during busy and at completion; verify the chosen admission policy,
   fresh-neutral requirement, no buffered moves and no accumulating latency.
4. Interrupt early/mid/late with Pause Menu and shell, including shell over menu;
   restore visual phase and remaining duration with no replayed SFX or input leak.
   Test restart/exit during a slide and owner failure/timeout recovery.
5. Test fixed camera first, then Follow at map edges and retargeting. Unrelated loops
   retain their phase. No camera jump ahead of the actor or stale endpoint frame.
6. Debugger logic stepping shows the committed move separately from visual progress;
   explicit presentation-time advancement shows the transition. A debugger pause
   must not count toward its duration or hardware timing.
7. On HW6 measure first visible response, full transition duration, input-to-idle,
   memory/chunk capacity and power on representative maps/animations. Verify final
   loop handoff and physical STOP2. Report dropped intermediate samples honestly.

Before encoding, settle with the prototype: busy-input policy above, bounded
multi-actor completion membership, duration limits, loop-entry phase, presentation
sample spacing/overrun behavior and the public busy/completion primitive. Publish
schema, discovery, preview, device admission and hardware limits together. These
are planned facilities, not API141 capability claims.

## Coordinated attack presentation

See [[Coordinated_Attack_Presentation_Plan]] for the positioning, clip completion,
visibility and assembly audit, the proposed Player + Sword workflow, artwork
requirements and shared interruption lifecycle. Coordinated attacks are implemented
and HW6-qualified as recorded there; position interpolation remains planned under
[[Animated_Move_Design]]. Attack qualification does not qualify Animated Move.


## Pathfinding boundary (2026-11-17)

The agreed first pathfinding facility is turn-based and explicitly invoked by
authored logic; see [Spatial Query Plan](Spatial_Query_Plan.md#agreed-turn-based-pathfinding-and-traversal-contract-2026-11-17).
It supplies bounded next-step search using shared actor traversal rules, including
ghosts that ignore walls. It introduces no background pursuit. Continuous
replanning frequency, moving-target updates and activity/settling policy belong
with this later input-active mode and must reuse the same traversal semantics.
