# Animated Move: playable hardware qualification

Status: automated preview, browser worker and native installed checks; HW6 operator
retest passed on 2026-11-17 for the tested player/reusable-enemy fixture. The canonical dungeon and previous attack fixture are unchanged.

## Build and install

Firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`.
Egg for the reusable-enemy retest: `build/animated-move-enemies/animated_move.egg`.
Editable project: `build/animated-move-enemies/animated_move.peepproj`.
Build record: `build/animated-move-enemies/build.json`.

Flash this firmware **and install this egg** through Package Install. Keep the
matching ELF for diagnostics. Generate another disposable fixture with:

```powershell
Set-Location C:\Peepshow\PeepOS
python -B tools/authoring/author_animated_move.py --output build/animated-move-new
```

The current build includes the pending reusable-movement integration and earlier
Animated Move timing work. Existing unrelated firmware edits were preserved.
Exact pending firmware hashes, ELF hash and base revision are recorded in
`build/animated-move-enemies/firmware-provenance.json`. The matching egg's ARM
preparation measurement is `build/reusable-move-arm-budget.json`.

## Play normally

This is the familiar sword/bow adventure, now with a half-second slide per cell.
Move in eight directions, collect items, open the chest/door and fight. L selects
sword; R selects bow; A interacts when eligible, otherwise attacks; B opens the
menu. The existing qualification artwork is reused, including four-direction
body artwork for eight-direction movement. The bow is still instantaneous.

Look for these behaviors during normal play:

- Each successful move slides from its current cell to the next, then returns to
  its normal looping presentation. Walls, occupied cells and blocked diagonal
  corners stop movement as before. The Follow camera should travel with the slide
  where it is not clamped against a map boundary.
- Enemies wait until arrival before taking their turn. Walking onto a pickup
  collects it on arrival. Extra movement gestures during a slide are discarded;
  there should be no delayed extra step when it finishes. Release before the next
  intentional gesture.
- Open the menu during a slide, spend time there, then return. The unfinished
  part resumes once. Shell entry/Resume should do the same, including entering
  shell over an open menu and returning to that menu first.
- Sword attacks still animate and finish, restart still works, and settled
  gameplay and the menu return to low-current STOP2. A move itself stays active
  until its final display receipt; this is not continuous-input movement.

No prescribed movement sequence or debugger counters are needed for acceptance.
Report visible timing, interruptions, gameplay results and PPK2 sleep observations.
If PKG ERROR occurs, leave the target paused and save the existing
`__fw0_pkg_failure_snapshot.gdb` output. Do not interpret a native-test receipt as
proof that hardware displayed a frame or physically entered STOP2.

## Timing retest

The initial hardware run showed working movement but travel taking over a second
and other objects appearing to animate slowly. The firmware timing correction
separates visual sampling from arrival deadlines. Reflash the rebuilt matching
ELF; the existing 500 ms Animated Move egg is unchanged and need not be reinstalled.
During normal play, check that movement and unrelated loops no longer stretch,
then check arrival-triggered turns/pickups, menu/shell interruptions and STOP2.
A delayed final transfer can still postpone arrival; the engine must never signal
arrival before its final Display receipt. Hardware timing acceptance is pending.

## Missing-slide diagnostic capture

The timing retest reported that the player jumps directly to the next cell while
ordinary looping animations continue. A native test reproduces this with a 700 ms
first-frame receipt delay: samples are 0 and 500 ms only. That is a reproduction
of the defect, not animation acceptance. Hardware preparation/transfer cost is
still unknown. Playback policy is unchanged in this diagnostic build.

Reflash the diagnostic ELF; retain the existing egg. With the matching debugger
symbols, arm while settled:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_animated_move_trace_enable.gdb
```

Resume and make a normal successful move. Let it finish; wake for debugger access
if necessary, pause and retrieve:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_animated_move_trace_capture.gdb
```

The fixed 64-row capture freezes at the final Display receipt. It uses the existing
frame trace storage, with no per-frame logging or power/debug-low-power changes.
It records movement elapsed time alongside wall ticks for sample, submission,
Display claim, clock grant, raster, transfer, release and receipt. The origin is
prospective movement projection preparation, not the physical press; earlier
input/logic work is excluded. First committed-timeline observation is recorded
separately. A final receipt does not prove arrival-handler execution or optical
completion. Halting during the move distorts timing. Missing markers are unknown,
not zero cost. Other effects cannot consume a movement arm; later play does not
replace the completed record.

### Receipt-gap instrumentation

The first hardware capture contained only movement samples 0 and 500 ms. Relative
to movement projection preparation, the first receipt was at 260 ms and the next
sample at 510 ms: a 250 ms interval not explained by the frame-stage trace. This
does not establish whether Runtime slept, was preempted or performed other work.

Trace API3 adds at most 32 Runtime-only gap records, associated with the preceding
frame receipt. It records wait-calculation entry, the host wait decision, actual
queue wait ticks, queue return, Runtime service entry/exit and Scene advancement
begin/end. Records are collected only after receipt and before the next sample;
the final receipt freezes them with the frame capture. Overflow is explicit and
never overwrites retained evidence. Capture helpers and usage are unchanged.

Queue wait ticks and host remaining milliseconds are different units. Queue
messages can return early; service entry alone proves no rendering. Advancement
markers include validation/copy work and possible preemption, not CPU-exclusive
time. No gameplay or wait-selection behavior changes in this increment.

### Completed-output continuation correction

The API3 hardware gap capture identified an actual queue sleep after the first
receipt: at 300 ms, host wait kind OWNER with 9620 ms remaining was clamped to a
25-tick queue wait; at 550 ms the queue timed out, one service call settled the
playback state, and the next wait became RUN. Clock advancement began and ended
at 550 ms. This distinguishes the 250 ms wait from rendering or clock CPU cost.

The correction makes WAITING playback immediately runnable when its existing
admission readiness predicate says output is ready and drained. Outstanding
retirement is still handled first; pending Display/Audio work retains its wait.
The regression asks Host_Next before and after a held receipt and follows the
returned visual deadline rather than masking the problem with repeated service
calls. The existing gap capture remains available for the hardware retest.

The authored duration and egg are unchanged. This removes the identified idle
wait, not the separately measured preparation and per-frame rendering costs.
Hardware confirmed the slide returned. The subsequent API3 capture has zero
queue-wait ticks between receipts and samples. It still shows substantial
preparation cost; this is not a completed responsiveness qualification.

### Initial and per-frame preparation breakdown

The next hardware capture recorded samples 0/390/500 ms, with receipts at
310/440/570 ms relative to prospective preparation. First sample was at 190 ms;
sample-to-submit took 80/80/90 ms. Receipt gaps show RUN and zero queue waits.
Thus the previous 250 ms scheduler wait is gone, but only one intermediate
position was delivered. Input work before the trace origin remains excluded.

Trace API4 adds 64 bounded Runtime preparation records (1,304 additional bytes
including counters). It retains the existing frame/gap records and capture
commands. Detail overflow is explicit and does not terminate playback or the
main capture. The final frame receipt freezes all records.

Initial records bracket viewport preparation, the first background composition,
movement-camera recomposition and child frame preparation. Per-frame records
bracket movement projection/background composition, render-model construction,
text planning, scratch acquisition, text construction and asset preparation.
Camera coordinates accompany the background records. A background pair means
those functions were called; it does not mean tiles were read from flash.

Asset records report this request's loaded frame/byte counts, the resident union
including warm entries, loader continuation counts, observations of an outstanding
read, and summed ticks inside loader calls. Cache decisions reset at each load;
zero loaded frames can coexist with repeated metadata planning and continuations.
Package asset residency can satisfy a frame load without physical flash access.
Pending-read observations are not distinct read counts. Missing cache statistics
are UINT32_MAX, not zero. Initial child timing is an aggregate, not a separate
sprite-read measurement.

All times include possible scheduling/preemption, and sub-tick work can round to
zero. The markers neither change animation clocks nor bypass asset validation,
ownership, completion receipts or menu/shell handling. Optimization remains
pending the new hardware evidence. Reflash the rebuilt firmware and load its
matching ELF; the authored egg has not changed and need not be reinstalled.

### Complete warm-cache reuse and finer preparation tracing

The API4 hardware capture confirmed three warm requests, each with 24 resident
frames / 5,032 bytes, zero loaded frames/bytes and 51 loader continuations.
Their asset-preparation intervals were 40/30/30 ms. Initial child preparation
was 130 ms; world projection before the background markers was 30 ms per frame.
No receipt-gap queue sleep recurred. The completed capture had no dropped rows.

The loader now finishes a fully resident request after collecting all requested
steps. Begin still authenticates source, lease, metadata, Scene and arena identity
and checks retained capacity. Collection still checks requested sprite IDs and
all animation steps. With no new IDs, the existing admitted resident byte count
is reused. A missing frame keeps the existing complete planning/load/eviction
path. Expiry, cancellation, changed identities and source failure still reject
or drain normally. No unbounded continuation loop or new memory arena is added.
A single-model warm request now needs one collection continuation and the caller's
normal ready observation, rather than 51 continuations for 24 resident entries.
This is a reduction in software work, not a claimed hardware time saving yet.

Trace API5 keeps the same storage bounds and adds world snapshot begin/end,
initial child phase changes, loaded counts, and the entry timestamp of a call
that changes child phase. This separates initial loading from output preparation
without adding a dependency from the general loader to hardware diagnostics.
The world interval still includes binding validation and presentation snapshot
construction; it is not yet a CPU-only attribution to either subroutine.

Authored duration, Scene clock, camera interpolation, arrival delivery, busy
input filtering and menu/shell policy are unchanged. Reflash firmware with its
matching ELF; retain the current egg. Use the same enable/capture commands and
send the full API5 output after normal movement. Check attacks, menu/shell resume
and return to STOP2 during normal play. This revision awaits hardware timing and
responsiveness confirmation before the work is ready to commit.

### Compact trace and output-handoff investigation

Hardware API5 confirmed warm frame preparation fell from 51 to two loader calls,
with zero loaded bytes and 0-10 ms observed asset preparation. Four movement
samples (0/330/440/500 ms) were delivered, versus three previously. First/final
receipts were 250/530 ms from prospective preparation. These captures used
separate movements/viewports; the total-time difference is indicative, while the
reduction in loader continuations is directly observed.

The remaining recurring world snapshot interval is 20-30 ms for eight bindings
and 50 objects. Code inspection shows PS_WorldPosition_CheckBindings calls
PS_MachinePresentation_Validate, including Scene machine validation, clip/visual
ownership checks and State override scans, on every snapshot. It then checks
world bindings and builds the live presentation snapshot. The current timing
covers that whole interval, not the individual validation subcalls. Removing
validation is not part of this diagnostic revision; safe reuse needs explicit
immutable-definition/activation lifetime evidence and preserved live checks.

Initial child preparation entered its final loading call at 60 ms and returned
in OUTPUT phase at 160 ms with zero new frames loaded. That call includes output
begin. MachineAdmission_PrepareOutput may invoke MachineDisplayHandoff, which
can synchronously join an owner receipt through a bounded event-flags wait.
Candidate initialization/submission follows. Code presence alone does not prove
which branch waited during the capture.

API6 records handoff entry, actual wait request/return and installed background
candidate begin/end. It also packs distinct adjacent zero-payload markers with
identical frame/timestamp into a stage mask. The GDB helper expands the mask back
into individual rows. Repeated stages and payload-bearing observations remain
separate. Sub-tick ordering is not measured. Trace storage is unchanged, and
remaining overflow is still explicit. A regression replays the 64 retained API5
observations plus a synthetic eight-marker final-frame tail and verifies every
stage/timestamp/payload survives with headroom. The synthetic tail is only a
capacity test, not a reconstruction of the dropped hardware evidence.

Reflash the matching API6 diagnostic firmware, retain the same egg and capture
one normal move with the existing helpers. The next result should separate an
actual Display-owner wait from candidate submission. Animation clocks, arrival,
menu/shell handling and the previous warm-cache improvement are unchanged.

### Expired joystick gesture during movement qualification

The input stall capture showed host READY, no package failure and no active
Animated Move. Joystick fault=TIMEOUT and enabled=0 were the actual disabled
path. The selected direction was sampled at tick 1632 and release at 1662;
that 30-tick interval exceeds the admitted 25-tick freshness bound. Eight-way
selection completed on release, then Read correctly rejected the old direction
but previously left the stream permanently disabled. The capture does not
separate sensor acquisition delay from scheduling between those observations.

The bridge now drops expired input and keeps sampling in neutral quarantine.
A new real neutral sample is required before another gesture. Native tests use
the exact captured ticks through the real stream and Input consumer, plus stale
snapshots, stale wake batches, held input and successful subsequent delivery.
Non-expiry errors, four-way selection, animation cadence and arrival ordering
are unchanged. Hardware confirmation of this recovery is pending.

Reflash the rebuilt firmware and matching ELF; keep the existing Animated Move
egg. Play normally, including short movements during slides, then release and
move again. Check menu/shell resume and return to STOP2. No trace needs arming.
If controls stop, retain the same existing snapshots and print:

```gdb
p 'ps_hw6_rtos_probe.c'::ps_joystick_stream
```

An expiry_count increase is a discarded stale input, not proof of a sensor
failure. enabled=1 with quarantined=1 means waiting for fresh neutral. After a
valid neutral observation quarantine should clear; no old gesture should replay.

### API7 output breakdown and validation reuse audit

The next complete API6 capture delivered movement samples 0/320/430/500 ms with
receipts at 240/350/450/560 ms after prospective preparation. All 30 gap records
and 46 compact work records survived. World snapshot cost was consistently
30 ms for eight bindings/50 objects. Warm assets loaded zero frames/bytes;
two loader calls remained. Initial child output occupied 50-150 ms. No explicit
handoff wait was recorded. These are instrumented elapsed software intervals.

Code audit identifies two separate boundaries:

- Installed terrain preparation calls PS_WorldPosition_CheckBindings on
  the decoded presentation and positions. PS_WorldPosition_Snapshot calls the
  same function each live frame, which repeats PS_MachinePresentation_Validate,
  Scene machine validation and position writer/State override scans.
- MapEffectSnapshot already checks the active startup job, publication, metadata
  loan, Runtime presentation identity and completed map output job. Presentation
  Snapshot checks live definition, activation, clock and suspension agreement.
  World projection checks activation, reservation and current coordinate reads.
  Those live checks must remain on every frame.

A safe future fast path must be private to an admitted immutable prepared Scene,
with a validation receipt bound to definition, binding span/count, entity count,
activation and storage lifetime. A raw address cache is insufficient: the host
reuses Scene storage across entry/restart. Retire, failed preparation and replacement
must invalidate the receipt before storage reuse. Menu/shell suspension may retain
it only while the same prepared Scene remains owned. Generic snapshot callers
must retain full validation. This revision does not yet skip any validation.
Required regression cases include malformed definition/position writers, changed
binding spans, same-address Scene replacement, failed preparation, reserved world,
activation mismatch and menu/shell resume with current coordinates.

API7 stage 31 carries output substages in field a: 1/2 handoff Begin entry/return,
3/4 candidate reap entry/return, 5 candidate admission checks complete,
6 Display queue entry, 7 queue return. Field b is status for 2/7. Thus 4->5 is
admission checks, 5->6 initialization/copy and 6->7 command submission including
any higher-priority Display work before the sender resumes. Handoff Begin can
similarly submit to Power, so absence of an explicit event-flags wait does not
prove no owner work occurred. Substages are timing evidence, not CPU attribution.
The 64-record work buffer is unchanged; marker regression covers the unsigned
high stage bit, separate payload records and frozen capture preservation.

Reflash API7 firmware with matching symbols, retain the egg, and capture one
normal move using the same enable/capture scripts. No input, animation, arrival,
validation or menu/shell semantics change in this diagnostic revision.

### Live candidate admission without discarded LPBAM packing

The recovered API7 capture attributes 60-110 ms to handoff Begin and 110-160 ms
to Display queue submission/return. Reap, checks and candidate initialization
were below 10 ms resolution. The first live sample was at 180 ms, its receipt
at 260 ms, and the first displaced sample (340/500 ms) reached receipt at 360 ms.
World snapshots cost 20-30 ms each; asset loads remained warm. No dropped records.

Inspection of Complete shows that effect-pending candidates are released after
commit, never published. Their preliminary CheckWaitingBackground nevertheless
compiled a full LPBAM payload. The explicit BeginLiveBackground route now admits
only a one-step, zero-quantum installed map candidate. Display uses the existing
PrepareImmediateBackground renderer to validate its prospective frame, without
packing an unused autonomous payload. CommitProgram rejects this candidate type.
Normal candidates, static output and autonomous restoration still use their
existing packing/publication paths. Candidate initialization/release clears the
private mode, preventing it leaking to a later ordinary publication.

Loaded assets, text, background, source identity, scratch exclusion, ownership
handoff, raster admission and receipt/drain all remain checked. Failed admission
still rejects the transaction; successful commit releases the validation candidate
and invalidates the live producer. That producer samples committed gameplay and
continues to control actual transfer and arrival receipts. The ownership handoff
and preliminary raster are intentionally retained; this is removal of discarded
packing, not a claim that all initial rendering can safely be skipped.

No timing policy, arrival ordering, input quarantine, menu/shell behaviour, or
Scene definition-validation cache changes are included. Hardware timing benefit
is pending: reflash with matching ELF, retain the same egg, play normally and
capture one move with the API7 helpers. Verify attacks, menu/shell resume and
STOP2. Source/contract API is unchanged.

### Prepared first-frame handoff (hardware timing pending)

The preceding live-admission path still discarded its privately rendered frame
and repeated world projection, background/assets and raster work after commit.
The installed map transaction now prepares the prospective effect frame together
with its one-frame candidate. Successful commit copies the admitted pixels and
model into the existing awake player's storage before releasing the candidate.
The player submits those pixels through the existing Display ownership, bounded
transfer and receipt path; it does not repeat that frame's media or raster work.
No additional framebuffer is allocated.

The copy requires the exact candidate token, activation, source identity, sample
time and successful private Display receipt. Rollback/cancellation never publishes
the candidate. Dirty/replaced content and yielding discard the retained sample;
menu/shell stopping drains borrowers before releasing it. Receipt capture remains
attached to the sampled frame, even if the Scene clock advances before transfer.
Later samples use the current timeline: duration, loop cadence and arrival ordering
are unchanged. Effects (including inversion and displaced objects) are applied
before retaining the pixels, not reapplied during their transfer.

Native coverage exercises actual production admission completion and cancellation,
real renderer pixel comparisons, delayed/failed Display receipts, retained sample
identity, invalidation/yield, installed Animated Move playback and menu lifecycle.
Hardware responsiveness is not yet qualified for this change. Reflash the rebuilt
firmware with matching symbols; the existing Animated Move egg is unchanged.
Play movement, attacks and menu/shell interruption normally and verify STOP2.
Use the existing API7 Animated Move enable/capture helpers to compare the initial
preparation and first transfer. Their origin still excludes earlier input/logic;
a software receipt is not optical completion or physical sleep residency.

### Warm-cache append and API8 initial loader tracing

The API7 prepared-frame capture confirmed immediate sample-to-submit handoff,
with starting-position receipt at 200 ms and first displaced receipt at 280 ms.
Initial child preparation still occupied 50-140 ms. Later requests appended one
256-byte frame each but took 74/75 loader calls with 34/35 resident frames.

A warm append now starts with the resident byte total admitted for the same
source, lease, metadata and scratch layout. PLAN validates only missing frames;
LOAD skips resident descriptors in a scan bounded by the admitted entry capacity.
The entire requested union must still fit before new asset reads. Overflow keeps
the existing one-time trim/compaction and full replan path. Cold requests, sizing,
source/layout changes and failed reads retain their existing behavior. A warm
request checks its lease while progressing; cancellation still drains borrowers.
Animation clocks, arrival receipts, and menu/shell policy are unchanged.

API8 adds initial loader calls, inside-call ticks and pending observations by
loader phase. These fixed counters use 120 bytes. The final child call can include
Display submission; these timings are not CPU-exclusive. Stage 31 with a=8 reports
the newly loaded frame ID in b, both before the first sample and during movement.
A loaded frame can come from package residency rather than physical flash.
The existing bounded work-record overflow count still reports lost detail.

Reflash the rebuilt firmware and reload matching symbols. Keep the same egg.
Use the unchanged enable/capture helper names and play normally; compare first
motion and a repeated move, then verify attacks, menu/shell resume and STOP2.
Hardware responsiveness remains pending qualification for this change.

### Early ownership handoff and elapsed first displacement

The recovered API8 capture showed warm assets and no loader IO wait. The initial
handoff ran at 50–90 ms, after viewport/background preparation, and private
raster/submission occupied 90–130 ms. The first prepared picture still used the
starting position; its receipt preceded the first displaced picture.

For a newly staged live Animated Move, the installed path now begins the existing
asynchronous Display handoff before world projection and viewport/asset work.
Output admission joins the same claim and deadline; it does not issue a second
stop or extend the timeout. Preparation failure retains the claim for the normal
Runtime failure/drain path. Startup and frozen menu snapshots do not use this
new entry point. On one CPU this overlaps owner waits, not concurrent CPU work;
higher-priority Power/Display execution can still preempt Begin.

Initial displacement, camera and optional locomotion clip use the awake elapsed
age of the logical sample at projection. This is a read-only sample of each move,
with duration clamping and scope pause checks. It does not mutate either movement
bank, the Scene clock, gameplay timers, collision occupancy or effect timelines.
The prepared pixels retain the existing private admission/commit handoff. Normal
clock advancement continues from the original origin, without resetting or
stretching the movement. A speculative sample at the destination cannot itself
complete the logical move: arrival still requires the committed timeline and its
successful final Display receipt. Other animation/effect sampling is unchanged.

Stage 31 a=10/11 brackets early Begin (11 b=status); a=9 reports the sampled
prospective displacement age in milliseconds. The frame table still reports the
committed timeline observation, so its first movement-ms can remain zero while
the prepared pixels already show displacement. Trace API/layout remains 8.

Native coverage checks unchanged owner banks, camera/clip sampling, duration
clamping, menu/shell scope freezing, no speculative arrival, and the actual early
handoff callback joining its original deadline. Installed playable coverage checks
that the early callback runs and that delayed receipts, busy input, arrival and
menu/shell handling retain their existing behavior. Hardware timing remains to be
measured. Flash the rebuilt ELF with matching symbols, keep the same egg, play
normally and use the existing enable/capture helpers for the next comparison.

## Reusable Enemy slides (2026-11-17; hardware pending)

Reflash the rebuilt firmware **and reinstall the new enemy-slide egg** listed
above. Play normally: after the player's arrival, both eligible enemies should
slide for 250 ms and finish independently. A blocked enemy may stay/turn while
another moves. Player movement remains 500 ms. Attack, pickups and menu controls
are unchanged. Try menu/shell interruptions during visible movement and confirm
settled gameplay still returns to STOP2.

Do not treat this as a fix for intermittent snapping or skipped turns; both
reports remain open. Report any snap, missing enemy turn, doubled arrival or
movement after a defeated State. No prescribed sequence is required.

Software checks cover per-instance preview duration and clip binding, menu freeze,
installed simultaneous slides/final receipts, v1/v2 compatibility, direct instance
arrival, and actual Cortex-M33 preparation within the unchanged Scene limit.
Only about 1 KiB of Scene arena remains for this fixture. Desktop host tests use
larger test-only storage for their 64-bit layouts; no firmware capacity was raised.
The build record and firmware-provenance JSON identify the pending source files.

### Enemy timing correction after delayed player arrival

Reflash `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf` and reinstall
`build/animated-move-enemies/animated_move.egg`. The egg is unchanged; installation
must regenerate receipt compatibility 21 for the enlarged private movement rows.

Play normally. Both enemies should visibly slide after the player's arrival,
rather than spend their 250 ms duration catching up time from before they began.
Check attacks, menu and shell interruptions, independent enemy completion, and
return to STOP2. Report any snap or skipped turn; the intermittent player reports
remain open and this build is not yet hardware-qualified for those symptoms.

The delayed-arrival regression now checks actual intermediate render positions
at 125 ms into both enemy slides. Native tests pass with and without retained
inspection receipts. ARM preparation requires 64,548 bytes, leaving 988 bytes;
see the allocation audit in Animated_Move_Design.md. No capacity increase was made.

### Automatic snapping search (trace API9)

Flash the updated firmware with matching symbols. The egg and installation layout
are unchanged from the preceding timing build; no reinstall is needed for this
instrumentation. At settled gameplay, pause and source:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_animated_move_snap_enable.gdb
```

Resume and play normally. The first newly started movement selects the actor and
Scene. Normal completed moves automatically re-arm for that actor; enemy moves
cannot replace player evidence. Only the current/last move is retained, not a
multi-move circular history. A completed move with no intermediate integer world
position in a successfully transferred/acknowledged picture freezes as reason 7.
This is a **snap candidate**, not proof of optical behavior. The detector accounts
for elapsed-time first-picture sampling, so a displaced prepared first picture
counts even when the committed movement clock still says zero. Tiny displacement
that rounds to an endpoint does not count as an intermediate picture.

After noticing a snap, let the move settle, wake for debugger access if necessary,
pause, then source the existing `__fw0_animated_move_trace_capture.gdb`. Retrieval
is read-only. A frozen capture survives later input. If request=3 and complete=0,
it is still searching; resume without rearming. Trace overhead remains present.
There are no timeout wakes, clock-policy or low-power-debug changes.

For a visibly poor slide that still has an intermediate picture, pause and source:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_animated_move_trace_freeze.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_animated_move_trace_capture.gdb
```

Manual freeze performs only halted RAM writes to diagnostic control fields; it
makes no target calls and does not resume/reset. It preserves an already frozen
capture. Otherwise reason 8 means current/last evidence was manually retained,
possibly partial. If another player move has already started, the preceding move
has been replaced. No optical or completed-move claim follows from manual freeze.

Reason 9 means missing projection/transfer/receipt evidence, not a proven snap.
Failure, active-move interruption, Scene replacement and main-buffer exhaustion
stop separately and retain their evidence. Save it before rearming. Menu/shell
interruptions may therefore require rearming after resume. Gap/work overflow is
reported separately and does not discard the frame table. The search uses the
existing arrays and adds 32 linked RAM bytes, with no additional Scene storage.

Regression coverage includes repeated normal cycles, prospective first-frame
sampling, actor filtering, endpoint rounding, missing transfers, immutable frozen
results, manual freeze, interruption and capacity. Installed playback additionally
checks the actual projection hooks and verifies enemy turns cannot consume the
player search. This instrumentation does not fix intermittent player snapping.

## Operator result: 2026-11-17

The operator reflashed the clock-debt correction with the existing enemy Animated
Move egg (receipt compatibility 21). They reported no further player snapping,
and confirmed menu, shell resume and return to STOP2. Enemy sliding had been
confirmed in the preceding retest. These are observed hardware results, not a
claim that an intermittent issue can never recur. The API9 automatic snap search
remains available for recurrence; no new timing capture was supplied in this retest.

The final five targeted native tests and Debug firmware build pass. The regression
reproduces 800 ms of pre-start debt, verifies a zero-time first picture rather than
an endpoint, and checks independent clocks and receipt-backed arrival. Earlier
qualification sections below/above are historical checkpoints superseded by this
result where they describe hardware testing as pending.

Scene memory optimization and offscreen presentation-work elimination remain open.
Offscreen Animated Moves still run their timelines; this qualification does not
claim they avoid intermediate scheduling work. No browser release publication is
implied by the hardware result.
