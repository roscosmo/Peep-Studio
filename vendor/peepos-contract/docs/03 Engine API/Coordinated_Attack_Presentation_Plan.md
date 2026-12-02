# Coordinated attack presentation: sword first

Status: development-restricted public authoring, preview and export are connected
in the API148 working tree, 2026-11-16. The public-authored fixture passes native
installed playback and actual packaged desktop-browser execution. The author
confirmed HW6 attacks, corrected facing, smoother animation, menu/shell Resume
and STOP2 on 2026-11-16. The packaged browser candidate predates the final
facing/cadence fixes; no updated browser release is claimed. Earlier increment notes below describe historical
boundaries; increment 8 is the current status. The canonical dungeon and combat
projects are unchanged.

Related: [[Dungeon_Weapons_Authoring_Slice]], [[Input_Active_Gameplay_Plan]],
[[Spatial_Query_Plan]], [[Reusable_Behavior_Presentation]],
[[Placed_Actor_Assembly_Contract]].

## Existing facilities and their boundaries

- Positioning: `world_position_source.declarations/lower` binds each visual to
  an entity with constant signed pixel offsets. It prohibits competing x/y writers
  and State position overrides. `ps_world_position.c` projects those bindings into
  scratch/snapshots. Arbitrary logical destination queries do not provide a dynamic
  facing-relative visual attachment. Moving the Player entity to position a sword
  would be incorrect; bypassing world projection with sprite x/y writes is invalid.
- Clips: `object_clips.py` and `PS_ObjectClip_Start/Advance/Sample/Take` provide
  bounded single-object one-shots, restore/hold-last behavior, pause, cancellation,
  and activation/generation-checked completion. Completion is elapsed-time driven:
  Advance marks it pending. It is not by itself a final display-owner receipt or
  proof that the final image appeared on the panel.
- Ordinary clip completion can address a machine/event. Reusable presentation
  explicitly rejects a `completion` field in `behavior_presentation.project` and
  advertises `completion_inputs=False`. Existing reusable SFX, effects and clips
  work, but this does not supply a reusable attack-completed input or a join of
  two independent clips. Do not substitute matching timers for completion.
- Visibility: object visibility and clip playback are separate concepts. A clip
  restores its underlying frame selection, not a temporary visibility lifetime.
  Reusable presentation's direct action list is SFX/effect/clip/cancel; it does not
  expose a temporary-visible-until-complete action. Placed output responses have
  visibility facilities, but that is not a coordinated presentation lifecycle.
  `visibility_source.CAPABILITY` still marks map/group visibility runtime/export
  false; do not assume those broader masks are a qualified weapon-lifetime API.
- Assemblies: `actor_assembly.assembly/inspect_source` collects all world visuals
  for an entity. Reusable `visual_bindings` can name multiple owned visuals; implicit
  self requires exactly one. Assemblies share definitions/assets and duplicate
  independent state. This is a basis for Player + Sword, but the current assembly
  path requires one behavior per entity. It is not unrestricted multi-behavior
  composition. A dynamic attachment and its lifecycle must survive duplication,
  template overrides and save/reopen before claiming complete support.

These findings come from the current worktree based on commit
824a277bdfae12b15fee6912229f80bf09a23db1, including pending API148 work.
They are not claims about a published browser artifact. No code changed for this
plan; source-level audit is not end-to-end hardware qualification.

## Author's sword workflow

1. Place Player, choose its directional idle/walk presentation and behavior.
2. Add a second visual to the same assembly, named Sword. It has no independent
   collision/occupancy or interactable identity. Keep it hidden outside attacks.
   Bind it explicitly; adding it must not make existing implicit-self references
   silently select a different object.
3. Configure its attachment as one cell in Player's captured facing, with an
   optional pixel anchor correction. Provide eight directional player-attack and
   sword-swing clips. An editor should show both in the same map preview.
4. In the existing attack response, check that no attack is busy, capture origin
   and Facing, and start both clips as one bounded presentation operation. The
   proposed operation owns temporary Sword visibility and attachment. These are
   semantic requirements, not yet command or schema names.
5. On the swing's completion, resolve the existing directional target query using
   the captured origin/direction and apply authored damage if eligible. Keep
   targeting separate from presentation. On a miss, still consume the attack turn.
6. Finish the attack only when both clips have completed; hide Sword, release busy,
   and advance the surviving enemies exactly once. If the player clip is longer,
   damage can precede overall completion but enemies wait for the full attack.
   Both visuals restore their authored base presentation; this need not be idle
   if the author intentionally selects a continuing loop.

For this turn-based slice, other actors do not take turns during the swing.
Query at impact rather than retain a raw target pointer across presentation.
Any future concurrent-world variant must explicitly define moving/dead targets;
never silently use a stale query result. Damage timing is a proposed change from
this slice's current immediate damage and needs explicit qualification.

Attack is ordinary inspectable response logic plus general presentation facilities.
The engine does not implement sword damage, enemy turns or weapon selection.
Flows remain bounded synchronous logic: no waits inside a callable flow. Completion
resumes logic through the existing queued-event model, not a suspended flow stack.

## Missing connections to implement together

1. A public visual attachment that resolves captured actor-relative/facing-relative
   offsets without violating world-position ownership. Define cell versus pixel
   units, diagonal offsets, clipping outside map bounds and camera behavior.
   Visual clipping does not bypass the target query's terrain/corner checks.
2. Named instance-local completion inputs and a bounded coordinated clip group:
   explicit members, busy state, individual completion where needed and exactly-once
   group completion. Do not require two counters and relay machines from authors.
3. Transactional start and temporary visual lifetime. Failed start changes no
   gameplay/presentation state; cancellation hides only the temporary weapon and
   restores the appropriate base selection. Preserve unrelated visibility overrides.
4. Correlate completion with presentation ownership. Preserve existing single-clip
   semantics for old projects; define when the new operation may deliver its
   completion relative to the final submitted frame and borrower retirement.
   Software receipt is not optical completion.
5. Binding, duplication and templates must retain both visuals, clips, anchors and
   completion connections, with independent per-instance busy/generation state.
6. Admission must budget simultaneous player attack, sword, other actors' loops
   and fallen/held frames, including independent instances in different phases.
   Reuse identical frame bytes without assuming every instance has the same phase.
   Include event budgets, retained Scene storage and receipt compatibility.

## Input, interruptions and power

Discard movement and repeated attacks while busy; do not replay them on completion.
Menu and shell stay available under existing focus/quarantine rules. Pause retains
captured position, clip phases and remaining duration; resume does not restart SFX.
Restart/Scene exit cancels the group and invalidates old completion deliveries.
Failure must release ownership coherently and retain a usable escape path.

The finite operation is presentation activity; package logic never commands clocks
or sleep. After completion, ordinary looping animation may continue through the
existing low-power path. Do not promise a 30 fps render rate or infer STOP2 from a
clip finishing. Share lifecycle facilities with planned grid movement transitions;
physical sliding and projectile travel remain separate extensions.

## Artwork to collect now

Use rough assets first. Supply a player attack clip and a separate sword-swing
clip for each of Up, Down, Left, Right and the four diagonals. Keep consistent
player feet/body anchors and a documented sword anchor relative to the adjacent
cell. Match the current map's tile pixel dimensions; record any intentional
oversized bounds rather than silently scaling them. Keep transparent background
and existing monochrome asset conventions. Do not bake map tiles into the frames.

Provide directional idle references, frame order and intended duration per frame.
Two to four rough frames per clip are sufficient to start testing, not an engine
limit. Player and sword clips may have different lengths. Do not require mirrored
art where weapon handedness or silhouette makes it wrong. Final allowed bounds,
frame counts and timing will be validated by the existing asset/profile contracts
and the new simultaneous-presentation admission. Avoid polished projectile travel
sheets until the trajectory/attachment prototype is working.

## Implementation and acceptance sequence

- First settle attachment and completion schemas and migration without changing
  existing clip behavior. Build one rough sword attack with public operations.
- Connect authoring/save/undo/redo, preview, export, installed preparation and
  runtime together. Do not hand Studio a preview-only completed-looking feature.
- Test unequal clip durations, missing assets, invalid bindings, cancelled starts,
  duplicate completion, stale activation, multiple independent assemblies, and
  pause/restart at each phase. Compare preview and installed logical ordering.
- Play the weapons variant naturally: attack in eight directions, hit/miss against
  walls and corners, interrupt with menu/shell, restart, and fight several enemies.
  Observe player/sword alignment, hit feedback, one enemy turn per attack and no
  lingering sword. Verify low-current STOP2 and measure actual input-to-display.
- Publish a qualified worker and contract with explicit limits. The original
  dungeon remains the regression reference. Extend to projectile launch/travel/
  impact only after this slice passes; no runtime spawning is required initially.

## Implementation increment 1: internal native/preview foundation

Implemented on 2026-11-16; not yet a public capability. Existing action semantics,
Scene storage, package encoding, discovery and example content are unchanged.

- `ps_visual_attachment.h` resolves a captured world-pixel origin plus an
  eight-direction local grid offset and pixel anchor. Rectangular cells retain
  their own width/height. Invalid directions or signed overflow reject without
  changing the output; off-map visual coordinates remain valid for clipping.
- `ps_clip_group.h/.c` uses caller-owned admitted member storage, bounded by the
  existing 64-object render limit. All definitions are validated before Start
  changes a member. Individual legacy completion callbacks are forbidden inside
  the group, preventing duplicate callback paths. No global/static arena is added.
- Each member retains its last frame until its correlated final-frame receipt.
  This is new group behavior only; legacy single-object clip behavior is untouched.
  The caller must correlate actual Display tokens to activation/group generation/
  member before reporting that receipt. The helper cannot verify a peripheral
  receipt or establish optical completion on its own.
- Member completions are consumed once. Group completion waits for all receipts
  and all member deliveries, so a queued impact can precede the finish-turn event.
  Queue capacity must be reserved before consuming either completion. Pause
  preserves phase and suppresses delivery; cancellation invalidates old receipts.
  Cancellation requires borrower retirement by the host before storage reuse.
- The captured position helper and group are independent primitives for now.
  `clip_groups.py` mirrors their semantics for preview integration. They are not
  called by the public preview player or installed host yet. Temporary visibility,
  authored input suppression and transaction rollback remain host integration work;
  do not infer those features from a successful primitive test.

Validation: native assertions cover eight directions, non-square cells, anchors,
overflow/no-mutation, unequal clip durations, final-frame receipt waits, duplicate
and stale receipts, pause, cancellation, exhaustion, atomic refusal and independent
instances. Native/Python samples, active status and next deadlines agree for 351
successive timeline observations. Existing native single-clip tests pass. HW6
Debug firmware builds with 780032 bytes RAM and 15480 bytes SRAM4, unchanged by
this increment. This is not installed playback or hardware qualification.

Next: source contracts and versioned package admission, captured attachment
bindings in projection, group lifecycle in existing host presentation staging,
instance-local completion destinations, temporary visibility and focus handling.
Then public authoring/preview/export acceptance and the playable sword slice.
Do not publish a worker advertising coordinated attacks before those connections.

## Implementation increment 2: descriptors and storage materialization

Implemented 2026-11-16, still internal and not advertised. Installed association
is added in increment 3 below; this section records the earlier descriptor slice.
The candidate schema is
`schemas/authoring/coordinated-presentation-v1.schema.json`; the source lowerer is
`clip_group_source.py`. It is deliberately not registered in public editing or
export yet. Do not use the presence of this schema as capability discovery.

A version-1 source has named groups with an owner, entity, named Facing reference,
members and a group completion endpoint. Each member names its visual and either
one clip or all eight directional clips; optional attachment offsets use local
forward/right grid units followed by pixel anchor corrections. Optional temporary
visibility and member completion are explicit. Endpoints use existing
`machine_ref` or `instance_ref`, plus `event_ref`, never generated bridge names.
Source errors retain group/member/field paths; lowering does not mutate source.
Ownership, scope, asset dimensions and untyped-input eligibility still require
semantic association against the actual selected Scene before execution.

### CPG1 revision 1

All numeric words are little-endian; records contain no native pointers.

- Header: magic CPG1, u16 revision 1, u16 header size 32; u32 total bytes,
  group count, member count, group stride 40, member stride 80, reserved zero.
- Group: ten u32 words: owner machine index, entity index, Facing binding index,
  first member, member count, completion kind/recipient/event, flags zero,
  reserved zero. Kind 1 addresses an ordinary machine; kind 2 an instance.
- Member: object index, temporary-visible Boolean; signed i32 forward/right/
  anchor-x/anchor-y; eight u32 clip-definition indices in Left, Right, Up, Down,
  Up-left, Up-right, Down-left, Down-right order; completion kind/recipient/event;
  three reserved zero words. Kind 0 requires zero recipient/event and means no
  authored member callback. The runtime still consumes that member internally.
- Groups own contiguous nonempty member ranges with no gaps or leftovers. A
  visual appears at most once within a group. Different groups may name the same
  visual, but concurrent ownership must be rejected by the eventual host staging.
  At most 64 groups and 64 total member records are admitted by this revision.

`clip_group_wire.py` and `ps_clip_group_wire.c` perform matching structural/range
checks, including all directional clip references and receiver/event counts.
At this increment, descriptors were not an installed package section. Increment 3
below adds the RSB1 wrapper and changes receipt compatibility. Public export of
coordinated actions remains disabled.

The native planner appends two banks sized from the exact admitted groups and
members, with separately aligned timelines and captured positions. InitBanks
revalidates the plan and disjointness before writes. CopyBank rebinds member
pointers into the destination bank; blindly copying group structs would alias
committed timelines and is forbidden. Immutable clip definitions remain shared.
No fixed arena or global RAM allocation was added. Runtime costs when used are
reported by the planner; an unchanged firmware RAM figure does not mean the
feature will have zero per-Scene storage cost.

Validation: eight foundation/source/wire tests pass, including Python-produced
bytes through the native decoder, unaligned and truncated input, invalid endpoint
and clip indices, reserved fields, duplicate visuals, descriptor capacity,
non-mutating failures, exact storage limits and independent candidate copies.
The legacy native clip regression also passes. HW6 Debug builds. These are unit
and native integration checks, not public save/reopen, installed preparation,
browser-worker or hardware qualification of coordinated attacks.

Remaining connection order: enclosing Scene envelope and semantic ownership;
Scene arena planning/loading and receipt budgets; action staging and projection;
Display receipt correlation and queued instance-local completions; pause/visibility
and input ownership; public operation/readiness/discovery; playable sword test.

## Implementation increment 3: installed association and receipt budgets

Implemented 2026-11-16. The existing MGW1 revision 5 envelope can now carry an
RSB1 revision 5 wrapper. Its 24-byte header is magic RSB1, u16 revision 5, u16
header size 24, then u32 total bytes, behavior count, base bytes, CPG1 bytes.
Exactly one existing RSB1 revision 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“4 base follows, then one CPG1 section.
Nested wrappers are rejected. Existing response records and their execution
semantics are unchanged; packages without groups retain their previous layout.

`PS_ResponseBundle_Sections` exposes the two immutable spans. The ordinary
response loader still materializes the base. Terrain Scene preparation separately
admits the coordinated descriptors against the selected, validated Scene:

- Owner is an ordinary gameplay machine. Facing references an integer property
  belonging to the captured actor and declared to that owner. Numeric transport
  does not carry the source propertyÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢s semantic label; the future public lowerer
  must require a named Facing reference, and start must validate its live value.
- Every member is a world-position-bound visual of that same actor. Its frame
  writer and all eight clip-definition writers match the group owner. Temporary
  visibility additionally requires the ownerÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢s visibility write permission.
- Existing clip validation checks frame/visual compatibility. A group cannot use
  a clip with its own legacy completion callback, which would duplicate delivery.
- Completion addresses resolve to named, untyped ordinary-machine or instance
  inputs. Physical inputs, typed receivers requiring arguments, instance outputs,
  legacy forwarding addresses and menu-scope recipients are refused. Menu-owned
  groups/visuals are also refused in this world-actor slice.

The shared instance Scene planner reserves exact two-bank group/member/capture
storage before controls and routing scratch. Inspection and runtime use this same
planner; runtime budget receipts include the full retained suffix. Initialization
binds fresh inactive timelines to their own bankÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢s members. No group executes or
publishes merely because its descriptor is present.

Launch receipt compatibility is now **13**. Older budget proofs are not accepted
as current proofs; package source remains readable through normal inspection.
This is a validator/layout revision, not a new public service API.

Qualification uses a disposable combat variant with a real compiled player clip
and candidate CPG1 transport. It checks cold inspection, fresh installed loading,
encoded-receipt loading, initialized independent banks, increased recorded budget,
and rejection of mismatched receipts and invalid descriptor ownership/references.
Typed completion inputs are deliberately refused. The canonical dungeon and combat
sources remain unchanged. Firmware builds; this is not hardware qualification of
coordinated attacks.

Remaining: public source/action registration and lowering, transaction staging,
conflicting active-member ownership, captured projection, final Display-receipt
correlation, bounded queued member/group completion delivery, and pause/cancel/
resume integration. Existing routing proofs do not yet authorize a batch of
coordinated completions: prove that batch before enabling group execution.
Public readiness/discovery and a playable sword fixture follow those connections.

Validation record for increment 3: the 72-test existing map/clip run passed;
10 focused foundation/wrapper/clip tests and both package/storage receipt tests
passed. Installed descriptor qualification passes for ordinary and instance
completion addresses, member callbacks, cold and receipt-backed initialization,
semantic corruptions and receipt-budget mismatch. Native layout/peak checks pass.
The exact Debug coordinated-admission path is 3,004 bytes including the existing
context/library allowance, within the 6,144-byte Runtime stack and its required
1,024-byte margin. Firmware uses 780,280 bytes main RAM and 15,480 bytes SRAM4;
the new stationary planning/view fields add 248 bytes main RAM relative to the
preceding build. Per-Scene groups additionally consume their planned arena suffix.

The follow-up stack cleanup isolates no-target fallback temporaries in
`EmptyTarget`, which appends the same FIFO event and returns before recipient
execution. Instance validation is back to 1,592 bytes and Scene object editing
to 1,048, meeting their original ceilings. The new helper paths are explicitly
measured too: address lookup 936, signature check 960, enqueue 944 and ordering
936 bytes before installed callers/context. The largest measured installed
fallback path is 2,464 bytes including the existing context allowance. No stack,
arena, asset or game-content limits were enlarged or reduced. Main RAM is
unchanged. Exact Debug stack and authored interaction regression tests pass.

Effect-restoration test setup now explicitly requests a cold cache for delayed-read
cancellation and timeout cases. A separate two-pass regression primes the cache
and verifies warm restoration issues no new reads, waits for display preparation
and publication receipts, and retains scratch until retirement. It covers resident
and installed playback with default, custom scratch and projection ports. This
changes test setup only; production cache behavior and firmware are unchanged.
Qualification: the focused native object/machine test and all 11 tests in
`test_firmware_machine_presentation` pass, including the new warm-cache cases.

## Implementation increment 4: candidate start and captured projection

Implemented 2026-11-16 as a private adapter over the admitted CPG1 descriptors
and existing two-bank storage. This is not yet a live dispatch/public-action
connection. Start receives the enclosing transaction's resolved actor position
and facing; that future adapter must check their descriptor identity.

Start preflights every directional clip, owner, visibility writer, attachment
calculation and member conflict before changing group state. It refuses an
already active/paused group, another active group's visual, and an ordinary clip
that still owns that visual. Caller-owned count-sized scratch holds spec pointers
and captures; no maximum-size member array is added to Runtime's stack or globals.
Candidate copying uses the existing pointer-rebinding operation. Abort discards
the candidate; publication must still be admitted before the caller commits it.

Projection overlays captured world positions minus the current camera offset on
a private snapshot. It applies sampled clip frames and temporary visibility;
parent hidden filters win. It preserves source positions, collision occupancy,
base clips, inversion and authored visibility. Invalid coordinates or overlapping
active visuals reject the entire projection without partial snapshot writes.
Final clip frames remain available until the existing group receipt primitive
accepts completion. That primitive is not proof of an actual Display receipt.

Ten foundation/wire/playback tests pass, including all eight directions,
independent banks, discard/commit, overlapping-group refusal, invalid second-member
rollback, legacy clip conflicts, coordinate overflow, parent visibility, and
unequal member completion durations. HW6 Debug builds; main RAM and SRAM4 are
unchanged. Exact Debug local frames are 168 bytes for Start and 208 for Project;
the capture chain additionally includes 192 bytes in Capture and 384 in Facing.
These are local measurements, not a qualified installed end-to-end stack bound.

Next: connect the adapter to live transaction dispatch, settle its ordering with
ordinary clip actions in the same chain, and bind captured snapshots to actual
Display tokens before queued completion delivery. Clock advancement, pause/cancel,
menu/shell transitions, public source lowering/readiness and hardware sword
qualification remain pending. Public coordinated attack support stays disabled.


## Implementation increment 5: dispatch journals and Display receipt hooks

Implemented 2026-11-16 as private runtime connections; installed/public group
playback remains disabled. The existing dungeon source and assets are unchanged.

The ordinary presentation dispatcher now stages a group-start mask. A start may
commit only through deferred preparation with an attached matching two-bank
journal. Missing preparation, mismatched starts, stale revision/activation,
duplicate starts and conflicting Scene/menu operations reject the transaction.
Successful Resolve swaps the group bank alongside the existing gameplay/world/
instance commit. Refusal releases the reservation without exposing group starts.
The start adapter still checks every member before modifying its private bank;
a concurrent ordinary clip on the same visual is refused, not silently replaced.

The existing effect player now supports an optional Runtime receipt observer on
both resident Submit and installed SubmitViews paths. Capture occurs after
snapshot projection. Submission binds the actual output token. Acknowledgement
runs only after a successful matching output receipt and media retirement.
Failure, timeout and Stop do not acknowledge completion; Stop discards the capture
only after borrower retirement. Same-Scene rebind retains the observer. No port
is installed for existing playback, so its behavior remains unchanged.

The group receipt adapter records finished members with activation and generation,
without setting their received flags. A matching token acknowledges those exact
members. Its bounded event batch contains direct instance or ordinary-machine
recipients: eligible member completions precede their group completion. Capacity
failure leaves the output unchanged; pause defers delivery. Accepted batches are
marked once, including members without callbacks. Cancelled generations cannot
produce completion. These software receipts do not establish optical completion.

`PS_MachineDispatch_StageCompletions` evaluates that batch through the existing
mixed receiver FIFO and world/instance journals, with optional map query access.
It does not fabricate sender-side relay events or execute handlers inside Display
callbacks. Descendant sends retain FIFO order and final preparation is still
mandatory before commit. Completion storage and journals are caller-owned;
there is no heap allocation or new peripheral access.

At increment 5, remaining integration was: bind the retained group banks and receipt
capture to the installed host, advance group clocks and project their frames,
admit aggregate completion-chain costs, and consume completion batches in the
Runtime event owner. Clock advancement, start/cancel, receipt acknowledgement
and candidate commits must be serialized so a stale candidate cannot overwrite
a newly received flag. Menu/shell suspension and cancellation require this same
owner integration. Public action lowering/readiness and hardware qualification
must stay disabled until those paths are connected and tested together.

HW6 Debug builds with 780,400 bytes main RAM (+120 bytes from increment 4) and
15,480 bytes SRAM4. Five installed Runtime stack checks pass. A separate local
planning-frame assertion is already stale on committed HEAD: TextBindings is
400 bytes versus its 384-byte test ceiling with identical compiler flags; the
current code also measures 400. That assertion and production text code were
not changed to conceal the result. No stack, arena or game-content limits changed.

Validation: seven descriptor/playback tests pass, including candidate abort/commit,
exact output-token matching, pause, capacity refusal, member/group ordering and
cancelled-generation refusal. All eleven existing presentation cases pass across
the full run and targeted rerun: the new receipt test was corrected to claim
hardware output before its deadline, and the start-dispatch test now supplies
the required real world journal. No production behavior was changed to satisfy
those test corrections. The real effect player covers delayed success, failure,
late completion after timeout, cancellation and same-Scene rebind. Mixed FIFO
coverage includes stale roots and rejection without world/instance publication.
These tests validate the private connections, not installed end-to-end playback.

## Increment 6: retained host, timeline and lifecycle connection (2026-11-16)

The installed terrain initializer now retains the two coordinated banks in the
Scene owner instead of discarding their handles. Per-member receipt rows, start
scratch and completion-root storage are included in the exact Scene plan. These
arrays scale with authored groups/members; they are not maximum-sized thread-stack
locals. Launch-receipt compatibility is 14 because this retained layout changed.
Older receipts must be checked again rather than reused against the new plan.

Installed map dispatch stages group starts against the transaction's accepted
world positions and facing. The group journal commits or aborts with the existing
world/instance/gameplay transaction. The effect producer projects the captured
world-space members, supplies their next timeline deadline, and correlates the
sample with the actual Display token. An elapsed clip without a successful final
frame receipt cannot produce a completion input. Accepted completion batches enter
the existing ordinary/instance FIFO without synthetic relay events. A failed
handler is not replayed; existing transaction rollback and host recovery apply.

Timeline advancement uses the existing presentation/gameplay clock. A gameplay
scope suspension preserves remaining member durations while menu time advances.
Whole-package shell pause also preserves progress; shell resume into an open menu
does not activate gameplay groups. Frozen menu output includes coordinated member
positions and frames, respecting the parent world/object hiding masks. Stop drains
output and discards the captured receipt without cancelling retained timelines;
true Scene retirement clears them only after reservations and output captures are
retired. Rebinding a different Scene cannot inherit these ports.

The adapter uses Runtime serialization: no clock/start mutation during a reserved
group transaction, and receipt processing only after output and media retirement.
No allocation, extra game clock, input replay, peripheral owner, or sleep-policy
change is introduced. Ordinary projects without descriptors retain their existing
path. The canonical dungeon has not been regenerated or edited.

Qualification includes real group clocks through the effect producer, matching
final receipts, delayed completion delivery, shell Stop/Bind preservation,
suspension during menu time, and installed map start commit/rollback. Installed
launch, dungeon progression and fresh restart/retirement are regression checks;
they do not prove an authored coordinated attack on hardware.

Still required before public readiness or a hardware test invitation:

- Static admission of the aggregate completion chain, including descendant events,
  against the existing FIFO and transaction limits. Runtime capacity refusal is
  bounded but is not a substitute for this installation proof.
- Public action lowering and a complete installed authored attack fixture that
  exercises start, multiple member receipts, member/group handlers, visible-world
  menu interruption and nested shell resume together.
- Hardware confirmation of visuals, input, cancellation/restart and STOP2.

Do not advertise coordinated attacks as device-qualified or silently reinterpret
ordinary one-shot completion semantics. The new private paths remain under
qualification while these acceptance steps are outstanding.

Increment 6 validation: all eleven native presentation cases pass across the full
run and targeted reruns. The new installed-start fixture uses a validated sprite
clip; its shell test follows the actual producer-rebind-before-unpause order.
Three installed launch/progression/restart cases pass. Twenty-one foundation,
storage/media and stack cases pass; the final five Runtime stack checks also
pass after the scope-boundary hooks. Contract reference validation passes for
427 files. HW6 Debug builds with 780,792 bytes main RAM (+392 from increment 5),
15,480 bytes SRAM4 and 1,199,264 bytes ROM. No stack or scene capacity limits were
raised. This is native/build evidence, not a hardware qualification claim.


## Increment 7: aggregate completion admission (2026-11-16)

Installed Scene association now reuses the actual mixed-routing cost solver to
prove a simultaneous batch of all declared member and group completions. Each
endpoint contributes its full downstream event cost, including ordinary receivers,
instance outputs, typed sends and ordered group descendants. Roots are direct
named inputs; typed inputs needing arguments, physical inputs, timers, outgoing
aliases and synthetic bridges are not completion endpoints.

The conservative proof assumes every group may finish together. Differing clip
lengths are not evidence that completions cannot share a receipt. A package is
refused if the combined cost exceeds its declared retained FIFO. The compiler
must reserve that capacity explicitly; runtime admission does not silently enlarge
an arena or reduce the authored batch. The bounded transaction chain and local
SEND-batch limits remain those of the existing solver.

Endpoint scratch uses the exact retained completion array already in the Scene
plan. No maximum-sized firmware stack array, new heap or persistent global is
introduced. The selected Scene's immutable descriptors and ownership checks still
apply before this proof. Launch receipt compatibility is 15: an older receipt does
not prove simultaneous completion capacity and must be revalidated.

This does not expose the proposed public action yet. Public source editing,
preview integration, action/descriptor export lowering and the playable authored
fixture remain outstanding. Do not publish discovery support based on this
installation proof alone. The existing dungeon remains unchanged.

Increment 7 qualification: nine targeted tests pass, covering installed ordinary
and instance completions, repeated-root capacity boundaries and unchanged output
on refusal, invalid endpoints, excessive descriptors, dungeon progression/restart,
receipt storage and Runtime stack budgets. HW6 Debug builds at 780,792 bytes main
RAM (unchanged), 15,480 bytes SRAM4 and 1,200,464 bytes ROM. These are native/build
results, not coordinated-attack hardware qualification.


## Increment 8: public source, actual export and installed playback (2026-11-16)

Authors declare `machine_logic.presentation_groups` through `scene.machines.set`
and start a group with `{"kind":"presentation.start","group_ref":"sword_attack"}`.
Discovery exposes `scene_machines.coordinated_presentation` and the existing
coordinated-presentation schema. This slice requires a map Scene, an ordinary
machine owner, an actor with a named Facing property, and explicit visual writes.
The member visuals must already be bound to that actor. There is no implicit
object creation, gameplay position write, damage rule, or generated relay event.

Each member selects one clip or eight named directional clips. Start captures the
actor origin and facing, and applies forward/right grid offsets plus pixel anchors
only to presentation. Temporary visibility does not change collision or the
underlying authored visibility. The compiler retains all directional assets and
encodes exact clip indices and CPG1 descriptors in the selected response bundle.

Member completions are direct named inputs after final-frame receipts. When all
members have receipts, their pending completions precede the group completion.
The author decides what those inputs do. The fixture applies its adjacent-cell
query/damage at sword completion and sends one enemy turn only at group completion.
Typed completion arguments are not supported. Shared behavior-owned group starts,
projectile travel, runtime spawning and movement sliding are not qualified by this
slice. Overlapping active member visuals are refused rather than silently replaced.

The group count must be associated during Scene loading, before presentation
validation sees GROUP_START. The response envelope establishes the reference bound;
full descriptor shape, owner/actor/facing/clip association, scope and aggregate FIFO
cost admission still follow before publication. Both scoped and unscoped loading
paths use this order. A structurally valid count never grants ownership. Existing
packages without groups keep a zero count and their existing behavior.

The fixture is generated by `tools/authoring/author_coordinated_attack.py`, starting
with the public from-empty weapons construction. It saves/reopens, then exports via
`project.build_package`. Output is in a separate build directory; it does not replace
either canonical example. Artwork is qualification artwork: the body uses existing
directional movement clips, and a temporary sword visual occupies the adjacent cell.
It is not a finished combat animation set.

Qualification:

- Four public-service tests cover from-empty construction, save/reopen, repeated
  export, exact impact timing, busy-input discard, one-turn completion and menu plus
  nested shell suspension preserving the remaining duration.
- Four installed/regression cases cover the actual publicly exported egg, receipt
  wire round-trip launch, structurally/semantically invalid descriptors with repaired
  container integrity, completion budgets, legacy weapons and dungeon restart.
- Twelve legacy package/Runtime stack tests pass. The separate planning-frame test
  still reports TextBindings=400 against its 384-byte assertion. Compiling the HEAD
  source gives the same 400 bytes; this change does not increase it. That existing
  assertion discrepancy remains unresolved; no limit was raised.
- The actual packaged API148 worker passes archive reopen, attack impact/completion,
  one-turn delivery, menu/shell suspension and byte-identical native/browser egg
  export in desktop Edge 157.0.4341.60, without external requests. The local candidate
  is not a published release; it contains uncommitted backend work. Android testing
  is not implied.
- Firmware builds. The author subsequently confirmed hardware attacks, corrected
  facing, smoother animation, menu/shell Resume and STOP2. Native Display receipts
  remain simulated; the device report is separate functional evidence.

See [[Coordinated_Attack_Hardware_Test]] for the playable fixture and device checks.

## Next reuse: Animated Move

[[Animated_Move_Design]] records the accepted logical-commit, occupancy, arrival,
Follow-camera and interruption policies and acceptance tests. Reuse coordinated
clip/receipt/lifecycle foundations, but add and qualify position interpolation
explicitly. Attack support does not advertise Animated Move or projectile travel.

## API166 preview correction (2026-12-01)

The supplied Dungeon project exposed two preview defects. Ordinary world and
Animated Move base projection overwrote coordinated attachment coordinates.
Projection now applies those base positions first, followed by the captured
presentation attachment using the current visual camera; parent visibility
masks and effects still apply afterward.

A receipted member with no individual completion event could finish before its
peers, produce an empty event list and be incorrectly reported as a missing
framebuffer receipt. Internal completion progress is now distinguished from
an emitted gameplay event. Whole-group completion still waits for all member
receipts, and a genuinely unavailable receipt remains an error.

The exact incoming Dungeon archive passed direct packaged-worker playback in
50 ms increments through its 750 ms sword and 1000 ms body completion. Forward
placement and temporary visibility restoration passed without changing its
source. Candidate evidence: `build/browser-api166-sword-fix-v2.sword-regression.json`.
This is local candidate qualification, not a published artifact. API remains
166; firmware and package encoding are unchanged. No new hardware pass is
claimed. Public fixture regression tests cover all eight offsets, unequal
members without individual handlers, existing impact/group ordering and
menu/shell resume; the release workflow now runs this suite.
