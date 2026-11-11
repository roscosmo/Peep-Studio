# HW6 Retained Playback Checks

Status: first pet-fixture hardware pass on 2026-09-23; enabled by
`power_machine_retained_display_enable`. Current savings and broader visual
coverage remain pending.

## Objective

For a scheduled scene-machine wake, evaluate bounded game transactions while
the existing LPBAM display program continues running. If presentation remains
unchanged, return to STOP2 without stopping, rendering, packing or rearming the
display. This is stage 2 of the unchanged-display optimization.

Stage 1 remains the fallback: reuse immutable packed data where valid, but stop
and resume autonomous playback through the existing Display owner.

## Ownership and Scope

Power controls sleep eligibility and the retained-check lifetime. Runtime owns
game transactions. Display alone stops playback or changes the DMA program.
No ISR performs game work. No active DMA payload or descriptor is modified.
No new heap, polling cadence, or clock profile is introduced.

Initial eligibility is a confirmed scheduled machine wake, running machine
scene, successful wake recovery, valid active autonomous display, and no input,
shell, package, battery-critical, peripheral-fault or competing output work.
Mixed or unknown wake causes use the existing path. A retained check is an
optimization, never a prerequisite for input, shutdown or game progression.

## Transaction Boundary

`PS_MachineDispatch_Step()` currently stages logic and presentation, calls
admission preparation, then commits. Preparation failure is a rejection, which
the hardware playback host treats as a fault. It must not be used to represent
an ordinary asynchronous display handoff.

The handoff must occur before changed-output preparation, not merely before
publication: preparation can rasterize or pack display data. Two acceptable
implementation forms are an explicit bounded owner barrier before preparation,
or a distinct deferred-admission result propagated through dispatch, playback
and event scheduling. Do not silently convert all admission failures to retries.

For a deferred implementation, preserve the queued event and committed bank;
do not consume random draws, timer generations, variable writes or effects twice.
Pending handoff must wait on a real completion notification with a bounded
deadline. It must not reintroduce the fallback queue waits fixed in stage 1.
Cancellation or scene replacement invalidates the handoff identity.

Only the existing effective-presentation comparison can establish reuse.
State identifiers alone, unchanged publication counters, or matching pixels at
one instant do not prove animation phase/program equivalence.

## Retained Window

1. Power selects the retained path after wake classification and recovery.
2. Reconcile elapsed sleep time once and release Runtime to service due work.
3. Keep CPU display rendering suppressed while autonomous DMA is active.
4. An unchanged, silent transaction may commit without owner output work.
5. A changed presentation or explicit render requests the Display handoff before
   output preparation. Resume the normal path only after successful completion.
6. After all due and addressed events settle, Power rechecks input generations,
   output identity, lifecycle, battery policy and normal sleep requirements.
7. Re-enter STOP2 using the running program without restarting its counter,
   descriptor position or animation phase.

Runtime-busy alone must not invalidate retained playback while evaluating due
work. It must still prevent premature sleep. Do not bypass ordinary blockers
globally to achieve this distinction.

Input arriving during evaluation must invalidate the fast return-to-sleep
decision. Preserve normal event ordering and handoff before input-driven output;
do not drop or delay input until the next scheduled check. Shell, replacement,
shutdown and faults also leave the retained window through owner-controlled
cleanup, without clearing leases manually.

## Audio and Clocks

Unchanged display content never requires repacking solely because audio plays.
Current SPI3/LPTIM1 kernel clocks use MSIK; SAI uses PLL2. However, the audio
policy may also change CPU/bus clocks and voltage scaling in
`PS_HW6_ClockPolicy_ApplyPll1Profile()`. Independent kernel clocks alone are not
hardware proof that these transitions can overlap an active display transfer.

The first retained-check implementation may conservatively leave the window
before starting audio. That is a clock-coordination fallback, not display
invalidation: preserve the packed program if its generation remains valid.
Audio/LPBAM concurrency is a separate validation case, not a reason to duplicate
display compilation or change audio policy silently.

## Existing Integration Points

- `PS_HW6_RTOS_RunStop2ControlledEntry`: selects retained playback or the normal
  wake abort before releasing the Runtime wake barrier.
- Automatic STOP2 handling: aborts ready LPBAM on blockers and again after
  controlled entry returns; both must respect an explicit retained lifetime.
- `PS_HW6_RTOS_ObjectSleepClockFinish`: elapsed-time reconciliation and Runtime
  wake notification; retaining DMA must not duplicate or omit these updates.
- `PS_HW6_RTOS_Stop2LpbamPrepareFresh`: current prepared-program freshness check;
  retained active playback needs identity validation, not another edge request.
- `PS_HW6_MachineAdmission_Prepare` (file-local `Prepare`): output preparation
  boundary requiring the handoff before changed-display/audio work.
- `PS_HW6_DisplayOwner_CompileLpbamStop2WithAnimationPhase`: existing stop-before-
  packing behavior remains mandatory for the non-retained path.

## Implementation Checkpoint

The implementation uses the bounded synchronous owner barrier, not deferred
admission. Runtime sends one Power command and waits for a matching completion;
Power asks Display to stop using the existing clock-aware display barrier.
Admission cannot reserve audio or prepare changed display output before that
completion. Send failure, timeout, stale completion or failed abort rejects the
transaction and latches the retained-path failure; there is no automatic retry
or probability reroll. Event dequeue bookkeeping can advance on rejection,
but staged state and presentation are not committed.

Power retains only an exclusively RTC-classified machine deadline wake after
successful recovery. Input, publication/activation/lifecycle changes, package
work, faults, clock requests and non-sleep shutdown quiesce end the window.
The window uses the existing owner-ACK time budget as an upper bound. Ordinary
sleep blockers still apply. Display's sleep-preparation branch acknowledges
the already-running program without committing/restarting DMA a second time.

`__fw0_machine_retained_prints.gdb` is read-only. Entries count selected retained
wakes; sleeps count subsequent entry attempts, not physical sleep residency.
Handoffs include normal fallback, so a nonzero count is not itself a failure.
The helper does not alter debugger low-power settings or any hardware policy.

## Validation

Host tests must cover unchanged silent commits, real display changes, explicit
render, audio-only effects, addressed-event chains, input during the window,
scene replacement, shell pause, shutdown, failed handoff, stale completion and
timeout. Committed state and random/timer state must advance exactly once.

Hardware proof uses the same pet fixture: an unchanged minute check must show
timer work but no display abort, compile, render or rearm; animation must remain
continuous. Changed checks and normal inputs must still update correctly.
Observe shell pause/resume and shutdown separately. Counters distinguish these
software paths but do not prove physical animation or current savings.

Use retained timing/TraceX to verify control flow first. PPK2 comparisons remain
deferred until stage 2 works, as requested. The 128 KiB diagnostic trace ring is
not a permanent gameplay RAM-budget requirement.

### First Hardware Pass: 2026-09-23

The user captured two scheduled checks: retained entries/sleeps=2/2,
timer deliveries=2, failed=0. The latest qualifying wake had unchanged input
2/2 and publication 5/5, with timer delivery 1/2. Recovery completed at 20 ms,
logic at 50 ms and pre-WFI at 300 ms. Edge request, compile begin/end and prearm
were all NOT_RUN. This is about 500 ms shorter than the previous 800 ms sample,
not a current or charge measurement. The final 250 ms remains unattributed.

The user watched the second wake and reported continuous animation with no
visible issue, and confirmed controls still work as before. A larger GUI sprite
will provide a clearer future phase-continuity check. This report does not
independently establish shutdown, audio-only fallback, or shell pause/resume
coverage for this build. Cumulative abort counts include other wakes and do not
attribute aborts to either retained check. Post-inspection active/ready=0 is
consistent with normal wake cleanup.
