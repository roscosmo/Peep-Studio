# Transient Object Effects Contract

Status: API 66 admits development-restricted public machine effect export,
2026-09-28. Hardware confirmed steady invert/shake, replacement, scene-exit
cancellation and continuation after shell pause. See [[Studio_Object_Effects_API66]]
for current discovery and bounds; API 65 below is historical bring-up context.
MPR1 version 6 carries native effect definitions.
The record layout is defined in [[Machine_Transient_Effect_Wire_Format]].
Existing effect-free eggs remain unchanged. Public export allows at most eight
distinct effect-target sprites per scene, within the shared 32-entry action-effect
catalog. Broader concurrent-effect and power-fault stress are not hardware-validated.

## One-Shot Sprite Clips: Internal Foundation (2026-10-02)

One-shot clip playback is an explicit finite presentation action, not a new
scene type, state-entry action or timer per animation frame. A start restarts
the requested clip from frame one even if it matches the current instance.
Several object clips started in one admitted transaction share its time origin.
Only the authored designated completion event needs to end a game activity;
other clips can end silently. Audio duration is independent.

The clip temporarily replaces the object's visual, not its position or
visibility. The underlying selected looping appearance continues advancing.
Natural end has an explicit policy: restore that underlying appearance, or
hold the final clip frame until cancellation/replacement. Holding a final frame
is static presentation, not ongoing timed work. A later integration must arbitrate
clip and base visual writes under the existing single-writer ownership rules;
this foundation does not authorize a second competing object writer.

Every frame's authored duration, including the last, contributes to the total.
Hidden objects still advance. Late service samples the current phase once rather
than replaying missed transfers. Shell pause freezes both elapsed time and pending
completion delivery. Resume continues; it does not restart. Scene exit, reset,
replacement and fault cancellation discard the instance without natural completion.
Ordinary same-scene state changes do not implicitly cancel a clip.

The internal pure Engine implementation is `ps_object_clip.h/.c`. It borrows an
immutable validated specification and stores a small Runtime-private timeline;
there is no heap, timer registration, peripheral access, or cross-owner pointer
payload. It reuses the existing 12-step sequence bound. Validation rejects zero
frame durations, invalid policies and totals exceeding uint32 milliseconds.
Frame references, addressed recipients, object ownership and resident definition
lifetime must be checked by the integrating presentation/package layer.

Starts are staged with the enclosing transaction. Invalid starts and exhausted
generation counters preserve the old instance. Each successful start advances
generation and cancels a pending predecessor completion. Cancellation removes
held frames too. Fresh scene activation distinguishes recycled timelines.
`Take` consumes an optional completion once, after the caller reserves queue
capacity; stale or paused takes leave it pending. The future delivery adapter
must keep object/activation/generation identity through dispatch, not merely
through queue insertion. Simultaneous completions need stable object-index order.

`Next` returns the next visual boundary only while running and unpaused.
`Awake` is an Engine work indication, not a Power lease or proof of CPU residency.
Pending logical completion is separate immediate Runtime work. The integrating
producer must retain transfer ownership and power requirements until final
restoration/hold publication and receipts settle, even when `Awake` becomes false.
Logical completion is not proof that the final panel frame was visible.

Native tests cover every millisecond of a variable-duration clip, exactly-once
delivery, pause at active/pending phases, replacement, cancellation, private
candidate copies, stale activation/generation, uint32 limits and late service.
The timeline is now connected to native machine presentation and existing
transient output/event delivery. Internal `PS_MP_CLIP` and `PS_MP_CLIP_CANCEL`
actions stage start/cancel work atomically; failed admission preserves prior
playback. The fixed eight-slot clip pool is separate from invert/shake slots,
so both can coexist on an object. Both use one scene-wide generation counter;
completion ordering is deadline, object index, then generation at same-object
ties. Queue backpressure leaves completion pending. Held final frames remain
after completion consumption and do not demand awake work.

Clip start/cancel must use the object's existing visual writer. State-level
frame overrides on clip targets are rejected; position/visibility overrides
remain valid. Base visual selections continue beneath the finite override.
Snapshots apply the sampled clip frame without mutating base animation clocks.
Waiting compilation uses caller-owned scratch to carry that frame into initial,
resumed and restored programs. An explicit cancel restores the underlying current
phase. The producer includes clip boundaries in its existing frame schedule and
holds output through final transfer and restoration acknowledgement.

Native transaction/producer/event tests additionally cover rejected starts,
ownership/frame validation, pause, queue backpressure, duplicate/stale completion,
held-frame restoration, explicit cancellation, generation exhaustion and
same-object simultaneous shake/clip completion. Existing package/admission tests
remain applicable; three older harnesses share updated test-only boot/effect
stubs and narrowly extracted offline preflight helpers.

API 74 added persisted clip actions and shared preview. API 75 adds restricted
public export and MPR1 revision 10 decoding; see [[Studio_One_Shot_Clips_API75]].
Start references a clip definition; cancel references the object directly.
Cancel-only scenes need no clip definition. Eggs without clip actions retain
their previous metadata revision and bytes. The HW6 build uses 740688 bytes RAM
(+6912 for two definition banks), 700120 bytes ROM and unchanged 15480 bytes SRAM4.
Main RAM headroom is 45744 bytes, not stack high-water proof. This is native
host-tested integration, not device playback or power evidence.

Verification: 78 focused timeline, presentation, scene/package and public-export
regression tests pass, as does the Debug firmware build. The broader owner
candidate/admission/replacement run passes 23 of 25 tests after harness compile
repairs. Two failures remain recorded, not waived: the legacy selector generator
uses artwork whose frame dimensions no longer match its object bounds, and
`test_exact_embedded_machine_installer_payload` fails its injected missing-sprite
raster-rejection assertion. Neither test contains one-shot clips; their remaining
fixture/harness issues need separate investigation before claiming a clean full
regression run.

## Current Live Host Status

`ps_hw6_machine_host` owns one fixed producer workspace, bound only when the
active scene declares native transient or one-shot clip definitions. Ordinary scenes do not enter
the effect scheduling path. Destination binding occurs after its ordinary
publication succeeds, using the final resident admission catalog address rather
than a pointer into the temporary replacement context.

Pause and scene replacement request a bounded visual yield: drain any leased
frame, send the clean base frame, restore ordinary playback and require its exact
receipt. Yield does not erase logical effect state or emit completion. Shell can
therefore render and sleep without retaining the effect session's awake veto.
Resume rebinds the preserved bank. Replacement preparation starts only after yield;
a rejected destination continues the source effect, while a successful replacement
stops the old producer before reusing the host catalog or descriptor bank.

This deliberately adds a clean-frame/ordinary-playback handoff when leaving during
an active effect. It does not add that work to ordinary scene exits. Avoiding that
extra publication would require a separately proven destination-publication
handoff; it is not assumed here. Source effect time is reconciled normally after
rejection, not restarted from the end of admission.

Retire closes dispatch and cancels the producer. FinishRetire cannot clear host
storage or release package bytes while an effect frame, ordinary publication or
other owner still holds them. Normal cancellation does not publish completion.
Transfer/restoration failures retain storage for the existing fault cleanup path.

Native host tests also inject definitions before Start, then exercise real
host/event/admission code with controlled hardware receipts: pause/yield/resume,
rejected and accepted scene exits, unchanged source generation/phase, destination
effect cancellation, and retirement blocked by a late frame. Encoded-egg tests now
add route-started and scene-activation-started effects, actual frame receipts,
pause/resume, one-time completion, replacement, movement, scene exit and fresh return.
These are native tests with mocked peripheral receipts, not hardware validation.

The Debug link uses 719,944 bytes of main RAM, leaving 66,488 bytes; SRAM4 remains
15,480/16,384 bytes. The producer itself remains 5,832 bytes on Cortex-M33. No heap,
clock policy, linker layout or public capability change is introduced.

Next: Studio integration using normal public build, then broader concurrent-effect
and power-driven quiescence checks. See [[HW6_Object_Effects_Validation]]. Earlier checkpoint
sections below record historical intermediate status, not current readiness.

## Purpose

Allow a transition or event handler to start a bounded visual effect on a scene
object without leaving its scene, replacing its logical state or restarting its
base animation. Initial effects are rapid invert and shake. Later effects must
use the same ownership, timing and lifecycle contract.

HW4 reference: `render_demo_title_anim.c` implements procedural effects in
`RenderDemoTitleAnim_Update` and `RenderDemoTitleAnim_DrawFrame`. Rapid invert
steps every 60 ms and shake every 45 ms; these are historical demo settings,
not HW6 frame-rate guarantees or approved target limits. The demo's global
state, indefinite looping effects and redraw path are not the new runtime API.

Related: [[Scene_Object_Lifetime_and_Control_Contract]],
[[Scene_Runtime_and_Interaction_Model]], [[Display_and_Rendering_Contract]],
[[Power_and_Sleep_Policy]] and [[Authority_and_Invariants]].

## Authoring Model

An ordered action identifies an object, effect kind, finite duration, effect
parameters and optional addressed completion event. API 65 names the source action
`object.play_effect`; this is not a device opcode. Duration and effect parameters
are authored content; Platform scheduling/resource limits belong to target
capabilities and the knobs system, not arbitrary literals in firmware.

- The transition completes immediately; it does not wait for the animation.
- The current scene, independent machines and normal input remain active.
- Base sprite animation continues at its existing phase and rate.
- One transient effect may exist per object. An accepted new effect replaces
  that object's previous effect without delivering the replaced completion.
- Effects on different objects may coexist only within advertised budgets.
- Natural completion may produce one explicitly addressed event. There is no
  implicit state transition, input lock or extra logic frame loop.

Do not create a separate scene type, implicit overlay scene, thread per effect,
or new polling timer for this feature. An author may explicitly route input
differently while an effect runs using the existing machine logic.

## Composition And Ownership

Composition order is: resolve normal object properties/state overrides, sample
the base animation at scene-active time, apply the transient effect, then compose
objects in the existing z-order. The effect is presentation state, not a writer
of the underlying X/Y/frame/visibility properties.

Shake adds a temporary signed offset to the current effective position. Ending
it removes the offset; it must not restore a saved position that could now be
stale. Invert changes the addressed sprite's opaque pixels while retaining its
mask; it does not invert the whole framebuffer or reveal transparent pixels.
Initial admission is limited to supported sprite/animation objects. Effects on
text, groups and the entire scene require separate advertised support.

Changing the object's base clip follows existing clip-change rules. The effect
does not itself restart that clip. Ordinary position, visibility and appearance
changes do not restart the effect. Hidden effects continue their finite timeline;
visibility is not pause. No hidden-object power optimization is implied initially.

The effect channel requires explicit authoring ownership, just like other object
control channels. It must not become a way for unrelated machines to compete for
an object's appearance. Ordered starts from an authorized controller are resolved
in action order; the last accepted start on that object wins. API 65 declares
this channel through the owning machine's `effect_writes` sprite-reference list.

Runtime owns effect lifecycle and addressed-event ordering. Display alone owns
rasterization, display transfers and LPBAM handoff. Effects never write assets,
live DMA buffers or peripherals from machine logic.

## Timing And Power

An effect uses a finite scene-active timeline and its own admitted presentation
cadence. Its deadlines are anchored to its accepted start time, not advanced from
the end of rendering. A late frame samples the current phase; it does not replay
every missed visual frame or delay the logical completion deadline indefinitely.
API 65 preview orders equal-time completions before timers, then by object ID;
input follows explicitly advanced preview time. Native scheduler ordering still
requires integration tests before device admission.

The first implementation uses CPU-driven presentation while any unpaused effect
is active. It acquires a bounded awake requirement through Platform policy and
releases it on completion, cancellation or suspension. Threads block between
deadlines; keeping out of STOP2 does not authorize busy-waiting. Battery protection,
shutdown, installer exclusion and owner recovery retain priority.

STATE_SCENE remains REACTIVE: machines still execute bounded event transactions.
Presentation cadence does not cause guards, flowcharts or probability checks to
be reevaluated. Finite effects are pending presentation work, not a change to
SEQUENCE_SCENE or a permanent REALTIME game loop.

Before CPU presentation, Display must reclaim autonomous playback through the
normal bounded handoff. CPU rendering and LPBAM must not independently write the
panel. Other object animations retain their phase through this handoff. On final
effect completion, normal display/sleep admission resumes; STOP2 is not forced if
audio, input, another effect or another legitimate owner still requires service.

LPBAM compilation of effects is deferred. The source semantics must not require
it, and an autonomous optimization must not change authored timing or lifecycle.

## Completion And Lifecycle

Completion is identified by scene activation, object identity and effect instance
generation. Stale generations cannot deliver into a new scene or replacement
effect. Generations must not silently wrap into a reusable stale identity.

| Situation | Behavior |
| --- | --- |
| Natural end | Remove effect; enqueue optional completion once |
| Accepted replacement on same object | Cancel old instance silently; start new instance |
| Rejected replacement request | Preserve existing effect and scene transaction |
| Shell suspension | Freeze remaining duration/phase; release awake requirement |
| Shell Resume | Continue remaining duration/phase; do not restart |
| Scene replacement | Cancel outgoing effects silently |
| Package restart/reset/retirement | Discard effects and outstanding completions |
| Platform revocation/fault | Follow bounded recovery; do not report natural completion |

Logical completion is not proof that the final panel transfer was visible.
Completion must pass through the normal bounded event path, not recursively call
a machine handler from Display or an ISR. Reserve completion capacity or retain a
bounded pending delivery record: a full queue must not silently drop or duplicate
the event. No hidden unbounded retry is permitted.

Shell deferral and scheduled-event ordering must preserve an already-due event
without generating a second completion on Resume. A cancelled/replaced instance
must not leave a queued completion capable of controlling its successor.

## Admission And Implementation Sequence

Start/replacement is part of the private machine transaction. Validate object,
controller, parameters, duration, target recipient and all fixed resource bounds
before committing. Display admission and awake-service acquisition must succeed
before publication. Failure cannot partly mutate game state, cancel the previous
effect or emit its completion. No runtime heap is introduced.

Implement in coherent increments:

1. Shared source/preview lifecycle and bounded native effect timeline, with
   parity tests for phase, replacement, suspension and completion identity.
2. Machine transaction, composition and Platform awake/display handoff integration.
3. Package encoding/validation and a readable hardware fixture using the same
   public semantics. Advertise device/export only after supported-path evidence.

Required checks include unchanged base-animation phase; position/clip changes
during effects; mask-preserving invert; shake clipping; late frames; competing
starts; resource rejection without partial commit; stale/duplicate completion;
queue saturation; shell Resume; scene replacement; shutdown; and return to the
normal autonomous/held display path. Explicit render-work counters distinguish
thread scheduling from actual raster/transfer work.

Use a labelled fixture with untimed controls to start invert/shake and replace an
active effect. Keep mathematical/timing edge cases automated rather than asking
the user to perform timed button sequences. Measure power and responsiveness on
hardware, including a larger sprite, before promising target cadence or energy.

## Internal Timeline Checkpoint

`ps_object_effect.h/.c` and `peepshow_authoring/object_effects.py` implement the
same single-object timeline without peripherals, heap storage or scene dispatch.
The caller owns object identity and scene activation; the slot owns its instance
generation, elapsed time, pause state and optional pending completion. This is
connected to native machine banks and the HW6 build. API 65 also connects the
host timeline to private machine-preview transactions and masked sprite drawing.

The first phase is neutral. Invert alternates every authored step; shake cycles
neutral, +X, -X, +Y, -Y using the authored amplitude. End removes the modifier.
Sampling a paused effect preserves the frozen visual phase. Start while paused
replaces the old instance but remains paused. Elapsed advance saturates at duration
without integer overflow; generation exhaustion rejects start without mutation.

`Take` checks activation and generation, consumes once, and is withheld during
suspension. Integrators must reserve queue capacity before consuming and retain
identity through actual delivery. A pending completion is immediate Runtime work,
not a reason to wait for another timer. The core's `Awake` result describes only
active presentation work; it is not by itself permission to enter STOP2.

Native code is compiled with warnings as errors by `test_object_effects.py`.
Tests compare host/native snapshots across explicit lifecycle/overflow cases and
1,000 deterministic mixed operations. They do not prove correct rendered pixels,
completion-queue admission, base-animation continuity or physical power behavior.
API 65 additionally checks host rendering, rollback, cancellation and continuity.
Native transaction tests additionally cover completion queue admission and
rollback. Device scheduling, display and power integration remain pending.

## Native Transaction Checkpoint

Machine banks hold a fixed pool of eight transient instances, not one full
timeline for each of 64 scene objects. This internal allocation is not an
advertised device limit. Immutable start records belong to the scene definition;
each record identifies its sprite, exclusive controlling machine and parameters.

Starts commit on private candidate storage in action order. Pool exhaustion,
generation exhaustion or rejected admission preserves the prior instance and
game state. A bank-wide generation counter prevents a recycled slot from matching
an old object/completion token. Scene initialization clears the pool.

The completion API posts through the bounded external event queue before consuming
the pending timeline completion. A busy queue leaves it pending. Once dispatched,
a rejected handler consumes that event without retry. Pause/Resume advances neither
effect phase nor completion while suspended. `NextEffect` selects completion-bearing
deadlines only. Runtime event arbitration now includes these completions; timed
visual submission still needs Display-owner integration.

Dispatch marks transient work and disables unchanged-display reuse for that work.
HW6 currently rejects this marker before reserving display/audio resources because
effect composition is not yet owner-scheduled and the awake service is not implemented. No public package
encoding or runtime capability is enabled by this checkpoint.

Debug firmware build: RAM 712,592 bytes of 786,432 (73,840 spare), an increase of
1,176 bytes; ROM 666,984 bytes, an increase of 1,552 bytes. SRAM4 remains 15,480
of 16,384 bytes. These are linked allocations, not stack high-water or hardware
playback measurements.

## Native Composition Checkpoint

`PS_MachinePresentation_EffectFrame` samples current timelines into a pointer-free
eight-entry list addressed by render element ID. It returns the next visual/end
deadline and awake intent without advancing the bank. Paused effects retain their
sample but request neither a wake deadline nor awake residency. Completed effects
leave this visual list; pending completion delivery remains separately tracked.

`DisplayRenderer_CopyCandidateEffectFrame` composes one private frame from the
unchanged base model and these samples. It preserves sprite masks, opaque white,
visibility and normal layer/z ordering. Signed shake offsets clip at canvas edges;
inversion affects only owned pixels. Full-frame composition removes the previous
offset without trails. Activation mismatch, duplicate/unknown targets and invalid
samples reject before drawing. No fields or version change in the shared renderer
model and no effect metadata is added to eggs.

Native pixel tests cover 168 combinations of mask/opaque mode, inversion,
visibility, position and offsets, plus stale/invalid samples, layering and return
to the unmodified frame. Existing LPBAM and cached-raster regressions still pass.
This proves private pixel composition, not panel transfers or awake/sleep handoff.
The device admission rejection remains until owner scheduling, final-frame receipts
and Power integration are implemented. Runtime/export capabilities remain false.

## Runtime Completion Scheduling Checkpoint

Runtime's existing machine inbox now considers effect completions alongside timers
and accepted input. When a completion-bearing effect is present, elapsed advance
stops at the earliest completion/timer deadline or older input timestamp. Late
service therefore does not reorder roots. Completion wins an exact tie with a
timer or input; simultaneous completions use object index order. Generated child
events settle before another root. One Service call performs bounded work, with
no internal catch-up loop. Ordinary packages retain their existing late-timer
coalescing behavior when no completion-bearing effect exists.

Playback wrappers enforce drained output, matching activation and an empty event
chain before posting completion. Pause freezes pending effect deadlines. Native
tests cover late service, ties, earlier input/timers, simultaneous effects, busy
root admission and pause. Startup/Resume carries the transient-work marker, so the
current device adapter rejects active effects instead of silently showing only
their base sprite.

This is logical event scheduling only. Visual cadence, awake residency, final-frame
receipt and autonomous display restoration are still pending. Public export remains
blocked. Build: RAM 712,600 bytes (73,832 spare), ROM 668,480 bytes, SRAM4 15,480
bytes. No device playback or power measurement is claimed.

## Display Transfer And Delivery-State Checkpoint

`DisplayRenderer_PrepareCandidateEffectFrame` validates/composes into caller-owned
scratch before updating the live frame and computing dirty rows. It never marks
the frame presented. `PS_HW6_DisplayOwner_RenderEffectFrame` requires Display
ownership, the transfer clock, a current scene and stopped LPBAM. It uses the
existing bounded row-transfer path and reports failure for transfer, DMA or SPI
errors. Empty effects render the clean final base frame through the same path.
The caller retains frame/catalog/scratch ownership until this synchronous call
and its surrounding clock-release work have completed.

`ps_effect_delivery` wraps the existing bounded handoff token primitive. Runtime
begins a session only after obtaining awake residency and stopping autonomous
playback. One frame is outstanding at a time; Display claims it before accessing
its leased buffers. Timeout reports failure but retains the lease until the exact
late completion. Expired/cancelled unclaimed work completes without rendering.
Stale and duplicate receipts cannot complete another frame. Cancellation after
transfer but before Runtime consumes the receipt still reports failure.

The session's `held` state remains set between frames and after a successful final
frame. Only a matching restoration acknowledgement clears it on the normal path;
fault/shell retirement requires both a drained frame and externally quiesced
owners. The pure controller does not itself acquire Power resources or perform
RTOS synchronization. Its adapter must serialize access and retain pending work
independently of queue wake notifications.

Native tests join this controller to the real Display-owner transfer function with
stubbed hardware outcomes, including failed composition, active/prearmed LPBAM,
DMA/SPI failures, zero dirty rows, timeout, cancellation and restoration. The actual
Runtime/Display queue adapter, visual cadence and Power integration remain pending;
these endpoints are not yet invoked by device gameplay. They do not enable export
or constitute hardware/power validation. Linked RAM/ROM is unchanged because the
unconnected endpoints are garbage-collected; their eventual live cost is not zero.

## HW6 Owner Connection Checkpoint

`ps_hw6_effect_output.h` now exposes an internal Runtime adapter serviced by the
actual Display owner loop. Begin requires an active machine scene, an idle
candidate slot and completed autonomous handoff. Its retained session vetoes
machine STOP2 admission between frames and after the final frame. This is an
awake eligibility constraint, not a new clock profile or Power mode.

Submit copies the small effect sample and borrows exclusively leased model,
catalog and scratch storage. It uses the existing owner timeout knob and queues
only a wake hint. A full queue cannot discard the retained request. Display claims
before reading buffers, rejects expired/cancelled/stale work, requests its normal
transfer clock, renders, releases that clock, and only then acknowledges. Late
transfer completion is failure even if Runtime has not consumed its receipt yet.
Result cannot release storage while Display is still using it.

Normal release requires the exact successful final-frame token AND a newer,
successful ordinary publication for the same scene activation. An old publication
cannot release the awake veto. Fault recovery cancels, consumes the receipt, waits
for frame drain and the existing owner stop barrier, then retires the session.
Candidate preparation refuses an outstanding frame lease. Stopped retirement
also refuses active or prearmed LPBAM.

The native harness executes these actual adapter functions with controlled owner
outcomes: full queue, duplicate service, stale activation, clock grant/release and
transfer failure, timeout before/during transfer, cancellation, restoration token
checks, and sleep veto. This proves software behavior, not panel timing/current.

There is still no gameplay caller of Begin/Submit: timed frame production,
exclusive producer workspace, ordinary-playback restoration and package encoding
remain to be connected. Admission still rejects transient work and public
runtime/export remain false. No new debug helper or hardware test is enabled.
Linked build: RAM 712,800 bytes (73,632 spare), ROM 670,528 bytes, SRAM4 15,480
bytes. The 200-byte RAM increase is adapter state, not the future producer's
frame/model storage; unused producer-facing entry points can still be discarded
by the linker.

Verification: 53 targeted tests passed across effect output/delivery, machine
package/scheduling, candidate queue, display admission, dirty rows and LPBAM
preparation; one selector-pet installer test could not reach firmware admission
because its source fixture reported `OBJECT_FRAME_SIZE_INVALID` for the pet's
default frame and animation frames. That fixture was not modified here. Debug
firmware build and whitespace checks passed. No device test was performed.

## Transactional Admission And Event Scheduling

The optional `PS_HW6_MachineAdmission_BindEffects` connection now admits native
transient transactions against a resident producer. Unbound device contexts still
reject them. Preparation reserves audio and validates/reserves the ordinary base
program without changing the running effect. After the private machine bank
commits, admission releases that base reservation instead of publishing it over
the effect, invalidates the producer and commits the reserved audio batch.
Rejected preparation or a stale transaction leaves effect generation, elapsed
phase and completion intact. Hardware failures after commit follow fault cleanup;
they do not roll back already committed gameplay or retry its actions.

The event owner services this producer outside dispatch scratch usage. A committed
transaction waits for its effect-frame receipt and audio-owner receipt. Input can
queue while a frame is leased, and runs between frames rather than waiting for
the entire effect. Final-frame/restoration work blocks new transactions and final
completion delivery until its exact receipts settle. Dirty invalidation with only
a pending logical completion still produces and restores a clean frame; it must
not leave an admission receipt pending forever.

`PS_ME_AWAKE` merges the next visual step/base-animation boundary with gameplay
deadlines but cannot authorize STOP2. The Runtime wait conversion recognizes it;
the sleep scheduler does not. Unapplied elapsed time, including time spent waiting
for Display, is subtracted when choosing the next deadline. Frame acknowledgements
do not become the origin of a new effect cadence. Effects without completion
events still receive visual/end deadlines. Pause freezes at the requested time;
resume retires the old output session only after owner quiescence, then rebinds
the preserved bank before republishing. It does not restart the effect.

Forty targeted tests and the Debug firmware build pass. Native cases include
first start/replacement rejection, stale admission, input during transfer,
independent visual deadlines, delayed receipts, completion exactly once,
pause/resume and transfer failure. These use substituted hardware endpoints, not
device pixel/current measurements. Linked RAM is 712,824 bytes, leaving 73,608
bytes in main RAM; the live host still has no 5,832-byte producer instance.

Remaining before live binding: transactional scene replacement and stopped
retirement must drain/cancel the old producer without breaking destination
admission rollback or reusing leased storage. Then wire the single host workspace,
native package encoding/validation and a readable device fixture. Runtime/export
advertisements remain false. No hardware validation is claimed.

## Transactional Admission And Event Scheduling

The optional `PS_HW6_MachineAdmission_BindEffects` connection now admits native
transient transactions against a resident producer. Unbound device contexts still
reject them. Preparation reserves audio and validates/reserves the ordinary base
program without changing the running effect. After the private machine bank
commits, admission releases that base reservation instead of publishing it over
the effect, invalidates the producer and commits the reserved audio batch.
Rejected preparation or a stale transaction leaves effect generation, elapsed
phase and completion intact. Hardware failures after commit follow fault cleanup;
they do not roll back already committed gameplay or retry its actions.

The event owner services this producer outside dispatch scratch usage. A committed
transaction waits for its effect-frame receipt and audio-owner receipt. Input can
queue while a frame is leased, and runs between frames rather than waiting for
the entire effect. Final-frame/restoration work blocks new transactions and final
completion delivery until its exact receipts settle. Dirty invalidation with only
a pending logical completion still produces and restores a clean frame; it must
not leave an admission receipt pending forever.

`PS_ME_AWAKE` merges the next visual step/base-animation boundary with gameplay
deadlines but cannot authorize STOP2. The Runtime wait conversion recognizes it;
the sleep scheduler does not. Unapplied elapsed time, including time spent waiting
for Display, is subtracted when choosing the next deadline. Frame acknowledgements
do not become the origin of a new effect cadence. Effects without completion
events still receive visual/end deadlines. Pause freezes at the requested time;
resume retires the old output session only after owner quiescence, then rebinds
the preserved bank before republishing. It does not restart the effect.

Forty targeted tests and the Debug firmware build pass. Native cases include
first start/replacement rejection, stale admission, input during transfer,
independent visual deadlines, delayed receipts, completion exactly once,
pause/resume and transfer failure. These use substituted hardware endpoints, not
device pixel/current measurements. Linked RAM is 712,824 bytes, leaving 73,608
bytes in main RAM; the live host still has no 5,832-byte producer instance.

Remaining before live binding: transactional scene replacement and stopped
retirement must drain/cancel the old producer without breaking destination
admission rollback or reusing leased storage. Then wire the single host workspace,
native package encoding/validation and a readable device fixture. Runtime/export
advertisements remain false. No hardware validation is claimed.

## Timed Frame Producer Checkpoint

`ps_hw6_effect_player` is a bounded Runtime-owned producer using the HW6 output
adapter and ordinary candidate-publication APIs. It samples a committed machine
bank; it does not independently advance time, execute game actions or consume
completion events. The integrating event owner must advance object/effect clocks
together and service the producer at settled boundaries.

The next visual deadline is the earlier of an effect step/end and a visible base
animation frame. Deadlines follow the sampled bank clock, not the completion time
of the last transfer. Late service samples the current phase once; it does not
replay missed visual frames. Its AWAKE wait is explicitly not a STOP2 permission.
Next accounts for monotonic time since the last service without modifying the
bank; call Service after bank changes before querying Next.

One model, sparse effect sample and pixel scratch remain immutable while Display
owns them. Committed state changes can accumulate during an ordinary frame
transfer; after its receipt the next sample reflects the latest bank. The producer
detects changed states, object content revision and transient generation, and has
an explicit invalidation hook for render requests. Projection/schedule scratch is
borrowed synchronously from the existing dispatch workspace, never leased to
Display. Do not invoke producer service from a busy dispatch callback.

When effects end, the producer sends the clean base frame, waits for its receipt,
builds/reserves/publishes the current ordinary waiting program, and requires that
exact successful publication before releasing the output session's awake veto.
The final-frame/restoration interval must settle before another game transaction;
input may queue meanwhile. Normal time reconciliation can continue. Changed game
content in that interval fails explicitly rather than releasing against stale
restoration. A pending logical completion alone does not create a redraw loop.

Pause/exit use Stop after closing dispatch and freezing the bank as appropriate.
Stop cancels the frame, retains buffers through late completion, waits for any
ordinary publication lease and the existing owner stop barrier, then retires.
Resume binds to the preserved unpaused bank; the producer does not reinitialize
its effect or animation phase. Faults keep storage and awake ownership until this
cleanup. Owner waits use the host-supplied existing timeout, with no hidden retry.

Native tests exercise real timelines, decoded object snapshots, projection,
ordinary schedule building and the delivery controller with substituted hardware
endpoints. Checks include competing animation/effect deadlines, delayed receipts,
late-frame coalescing, pending edits, pause/rebind, replacement, final restoration,
stale identity, clock regression and reservation/publication failures. Twenty-five
targeted tests and the Debug build pass. The Cortex-M33 workspace is 5,832 bytes;
Service's compiler-reported own stack frame is 72 bytes, not a total call-chain
high-water measurement.

This producer is not yet instantiated by the machine host. Linked RAM remains
712,800 bytes (73,632 spare); allocating one workspace will consume 5,832 of those
bytes, before any other integration changes. Remaining work is transactional
effect admission and event-loop/lifecycle wiring, native package encoding and a
readable hardware fixture. Public runtime/export remain false; no hardware or
power result is claimed.

## Timed Frame Producer Checkpoint

`ps_hw6_effect_player` is a bounded Runtime-owned producer using the HW6 output
adapter and ordinary candidate-publication APIs. It samples a committed machine
bank; it does not independently advance time, execute game actions or consume
completion events. The integrating event owner must advance object/effect clocks
together and service the producer at settled boundaries.

The next visual deadline is the earlier of an effect step/end and a visible base
animation frame. Deadlines follow the sampled bank clock, not the completion time
of the last transfer. Late service samples the current phase once; it does not
replay missed visual frames. Its AWAKE wait is explicitly not a STOP2 permission.
Next accounts for monotonic time since the last service without modifying the
bank; call Service after bank changes before querying Next.

One model, sparse effect sample and pixel scratch remain immutable while Display
owns them. Committed state changes can accumulate during an ordinary frame
transfer; after its receipt the next sample reflects the latest bank. The producer
detects changed states, object content revision and transient generation, and has
an explicit invalidation hook for render requests. Projection/schedule scratch is
borrowed synchronously from the existing dispatch workspace, never leased to
Display. Do not invoke producer service from a busy dispatch callback.

When effects end, the producer sends the clean base frame, waits for its receipt,
builds/reserves/publishes the current ordinary waiting program, and requires that
exact successful publication before releasing the output session's awake veto.
The final-frame/restoration interval must settle before another game transaction;
input may queue meanwhile. Normal time reconciliation can continue. Changed game
content in that interval fails explicitly rather than releasing against stale
restoration. A pending logical completion alone does not create a redraw loop.

Pause/exit use Stop after closing dispatch and freezing the bank as appropriate.
Stop cancels the frame, retains buffers through late completion, waits for any
ordinary publication lease and the existing owner stop barrier, then retires.
Resume binds to the preserved unpaused bank; the producer does not reinitialize
its effect or animation phase. Faults keep storage and awake ownership until this
cleanup. Owner waits use the host-supplied existing timeout, with no hidden retry.

Native tests exercise real timelines, decoded object snapshots, projection,
ordinary schedule building and the delivery controller with substituted hardware
endpoints. Checks include competing animation/effect deadlines, delayed receipts,
late-frame coalescing, pending edits, pause/rebind, replacement, final restoration,
stale identity, clock regression and reservation/publication failures. Twenty-five
targeted tests and the Debug build pass. The Cortex-M33 workspace is 5,832 bytes;
Service's compiler-reported own stack frame is 72 bytes, not a total call-chain
high-water measurement.

This producer is not yet instantiated by the machine host. Linked RAM remains
712,800 bytes (73,632 spare); allocating one workspace will consume 5,832 of those
bytes, before any other integration changes. Remaining work is transactional
effect admission and event-loop/lifecycle wiring, native package encoding and a
readable hardware fixture. Public runtime/export remain false; no hardware or
power result is claimed.
