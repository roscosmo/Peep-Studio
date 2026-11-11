# HW6 Pet Check Power Baseline

## Before Unchanged-Presentation Reuse (2026-09-23)

- Firmware repository HEAD: `a624c7ca0db36e5ceb9ec853503be0ee7e6bef39`.
- Current internal four-machine pet fixture; Sad/Hungry/Dirty throughout.
- User reports no controls and no debugger connected during capture.
- Capture: `firmware/peepshow_hw6_fw0/PPKLogs/ppk-20260922T214713.csv`
  (local ignored measurement file).
- CSV columns: `Timestamp(ms),Current(uA)`; 16,817 samples at 10 ms spacing,
  spanning 168.16 seconds. Supply voltage and export averaging configuration
  were not recorded; no energy or instantaneous-peak claim is made.

| Measurement | Baseline |
|---|---:|
| Whole-record time-weighted average | 113.745 uA |
| Background mean, excluding wake windows below | 52.887 uA |
| High-current intervals (>500 uA, merge gaps <=200 ms) | 44.87-45.82, 104.87-105.81, 164.87-165.81 s |
| Wake spacing | 60.00 s |
| High-current duration | 0.95, 0.94, 0.94 s |
| Largest exported sample | 4242.972 uA |
| Excess charge per wake | 3435.661, 3398.561, 3399.510 uC |
| Mean excess charge | 3411.244 uC |
| Minute-wake contribution | 56.854 uA |

Charge uses trapezoidal integration over 44.5-46.2, 104.5-106.2 and
164.5-166.2 seconds, minus the background mean times each window length.
Background mean excludes those windows. High-current interval endpoints include
one sample outside the threshold crossings. They are not CPU execution timings.
The cycle-normalized estimate is 109.741 uA; the raw record contains three wakes
in less than three minutes, explaining its higher average. The earlier user
reported six-hour mean of 120 uA is separate evidence, not this calculation.

This capture cannot divide wake charge between logic, display, peripherals and
sleep handoff. Background includes autonomous display activity. Debug register
state is not recorded; the physically disconnected setup remains a valid
baseline, not a claim about the isolated effect of DBG_STOP.

## Step 1 Comparison

Keep the same egg, terminal conditions, voltage and capture setup. Compare excess
charge per wake and background mean, not only a short recording's total average.
Step 1 retains the wake stop/resume handoff and skips unchanged display
preparation; continuous LPBAM operation during checks remains a later step.
Verify ordinary care input still changes the relevant indicator and animation
continues. The first Step 1 capture below shows a regression, not an energy win.

Implementation keeps logical waiting-schedule construction and the existing
wake-frame restoration/STOP2 handoff. It removes unchanged candidate raster and
packing, publication, and repeated payload composition at rearm. DMA descriptors
are still rebuilt around retained payloads for the selected start phase.

Native checks: 17 machine tests, six LPBAM preparation tests (including pixel
replay at every retained phase), and five pet-fixture tests pass. Debug firmware
build passes: normal RAM 572088 bytes, SRAM4 unchanged at 15480 bytes.

Hardware comparison: flash the new Debug firmware, retain the same installed
egg, press R once to select Sad/Hungry/Dirty, then capture about three untouched
minutes with debugger physically disconnected. Afterwards check care input,
shell resume and visible animation still behave normally. No timed button
sequence or replacement egg is needed.

Optional separate debugger inspection, not during the power measurement:
`source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_machine_display_reuse_prints.gdb`.
Compare counters over an unchanged scheduled check. The retained-program counter
is per host binding; the payload-reuse counter is cumulative since boot.

## First Step 1 Capture: Regression

User supplied `ppk-20260922T222306.csv` under the same reported conditions.
It contains 18,252 samples at 10 ms spacing, spanning 182.51 seconds.
Three complete high-current intervals occur at 13.89-15.33, 73.89-75.31,
and 133.89-135.31 seconds: spacing remains 60.00 seconds.

For consistent comparison, both CSVs were also integrated with windows extending
38 samples before the first >500 uA sample and 40 samples after the last,
grouping threshold crossings separated by at most 20 sample intervals.
Background excludes those windows; charge is trapezoidal minus background.
The baseline recalculation differs negligibly from its rounded windows above.

| Measurement | Baseline | Step 1 |
|---|---:|---:|
| Background mean | 52.883 uA | 53.232 uA |
| High-current duration | 0.94-0.95 s | 1.42-1.44 s |
| Mean excess charge per wake | 3411.327 uC | 5263.314 uC |
| Cycle-normalized average | 109.738 uA | 140.954 uA |
| Whole-record average | 113.745 uA | 139.750 uA |

Step 1 wake charges are 5314.640, 5233.392 and 5241.911 uC, a mean
increase of 54.3%. The extra wake duration is approximately 0.48 seconds.
Recorded peak is 4347.154 uA. Background remains substantially unchanged.

This is evidence of longer high-current wake intervals, not proof of extra CPU
computation or failed reuse. Existing sleep-entry logic waits for the selected
animation edge; retained phase may expose more of that wait. That is an unproven
hypothesis, not a root-cause finding. Next inspect reuse counters separately from
the power capture and locate preparation completion versus DMA rearm/sleep entry.
Do not accept the optimization or proceed to continuous-DMA changes on this result.

## Retained Wake Timing Investigation

The user subsequently observed 13 logic commits retaining display and 12 packed
payload reuses, output status zero, 11 timer deliveries and 13 STOP2 entries.
These cumulative counters confirm the reuse paths executed, not which operations
belong to a particular PPK interval. Retained payload generation zero means the
current cache was invalidated; it does not erase earlier successful reuses.

Observation-only instrumentation now retains the last completed unchanged timer
wake in `g_ps_machine_wake_probe.last`, with a separate in-progress record. No
arming command or timed button sequence is required. On the same egg, leave
Sad/Hungry/Dirty untouched for at least one minute, then wake normally, attach,
halt and run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_machine_wake_timing_prints.gdb
```

Recorded stages are WFI return, recovery completed (including display abort),
logic settled, edge requested, payload compilation begin/end, prearm return and
the next final pre-WFI boundary. Each has first/last tick, count and last status;
the last requested animation-edge tick is retained too. The completed record
requires timer delivery, unchanged publication token, unchanged accepted runtime
input count and button-edge count, matching activation, successful recovery and
running lifecycle. Nonmatching wakes leave the previous completed record intact.
This is a timer-bearing unchanged wake, not definitive hardware wake-source proof.

The 100 Hz ThreadX clock gives 10 ms resolution. Clock restoration and entry
include periods with suspended ticks, so these portions are understated. Values
include preemption and observer overhead and do not measure isolated CPU time.
The final marker precedes the actual WFI call; it is not physical low-current
residency evidence. Use the detached PPK capture for charge/current. No clock,
power, queue, timer deadline, input or DMA policy is changed by instrumentation.

### Hardware Timing and Next Capture

The retained sequence 4 reported stages at 0, 90, 360, 730, 730, 730,
1240 and 1260 ms. The requested animation edge was 1160 ms after return.
Timer deliveries increased 3 to 4; inputs stayed 1 and publication stayed 5.
Compilation was below the 10 ms tick resolution. The 370 ms between settled
logic and edge request remains unexplained; the requested edge accounts for
430 ms after that request. These elapsed intervals are not CPU costs.

The user deferred further PPK comparisons until stage 2. First investigate the
wake-time regression using `__fw0_machine_wake_trace_enable.gdb`, then inspect
`__fw0_machine_wake_trace_prints.gdb` and dump with `__fw0_tracex_dump.gdb`.
Request 2 selects machine-wake mode in the existing trace service; request 1
retains the button-capture behavior. The first machine STOP2 return begins the
capture and the next pre-WFI stage freezes it. No polling, new wake deadline,
or low-power debug setting is introduced. If sleep is never reached the ring
continues overwriting and complete remains zero; this is not a completed test.

Event 0x5178 contains stage, status (or edge target tick), kernel tick and HCLK.
Verify both boundary markers survive the ring and confirm an unchanged timer
wake from the timing record. An input or battery wake may be captured instead;
do not label it a timer sample. The retained timing record can be older, so
match its stage ticks to the trace rather than assuming they describe one wake.
Trace adds overhead and cycle timestamps must be interpreted with clock events.

The 20260923_112501 capture completed but wrapped twice after RECEIVE. The
retained tail lacks wake stages 0-2 and the first rearm attempt. The separate
timing record shows rearm requests at 340 and 1070 ms, logic settled at 730 ms,
and pre-WFI at 1580 ms. The second compile spans 200400 cycles (8.35 ms at
24 MHz). This does not explain why the first request was superseded.

For the next diagnostic capture the existing TraceX buffer knob is increased
from 32768 to 131072 bytes. This reserves an additional 96 KiB of static RAM;
it is diagnostic headroom, not a runtime optimization. Keep all event categories
so scheduling and queue evidence remain available. Verify both boundary markers
in the next dump; buffer capacity alone does not guarantee complete retention.

### Stage 2 First Hardware Pass: 2026-09-23

Following the stage-1 wake-wait fix, the comparison sample reached pre-WFI at
800 ms. Continuous retained playback now reaches that boundary at 300 ms in
the latest captured unchanged check: recovery 20 ms, logic settled 50 ms,
no edge request, no compile and no prearm. Retained entries/sleeps=2/2 with
failed=0; two timer deliveries were reported. The user observed uninterrupted
animation during the second wake and normal controls afterward.

The roughly 500 ms reduction is an elapsed-timing result, not measured energy
savings. Tick-suspended periods remain understated. The remaining 250 ms from
logic settlement to pre-WFI is not attributed to CPU work. Do not optimize it
without new evidence. Next compare detached PPK2 captures under the original
Sad/Hungry/Dirty conditions; retain larger GUI sprites as a later visual check.
See [[HW6_Retained_Playback_Check_Design]] for scope and remaining validation.

### Double-Peak Follow-Up: Checkpoint Held

`ppk-20260923T034506.csv` contains 6001 samples at 10 ms spacing, spanning
303.220-363.220 s. Two >500 uA intervals occur at 356.690-356.990 s and
357.390-357.690 s; the intervening 357.000-357.380 s averages 188.52 uA.
The earlier 500 ms improvement cannot be treated as a complete per-minute
saving: it described only the retained timer-bearing wake.

Frozen TraceX `__fw0_tracex_snapshot_20260923_135144.trx` has no wraps and
records return/recovery/pre-WFI at ticks 3215/3217/3244, with no stage-2 timer
completion marker. All six owner results are zero. The separate printed
timer-bearing snapshot is a different wake. Coarse RTC early expiry remains
a hypothesis, not a demonstrated cause; the original trace lacks its deadline
and source values.

Diagnostic stages 23-30 now freeze selected RTC source, requested ticks,
clock, counter, elapsed ticks, IRQ-expired, read and disarm status. Stage 31
records classified wake mask; 32/33 record each runtime wait kind/remaining ms;
34-36 record the next programmed interval ms/clock/counter; 37 records the
RTC arm sample fraction in 1/256-second units. They use the existing one-shot
trace window and do not change scheduling. Capture and inspect before fixing
the wake policy or claiming energy savings.

The user subsequently observed single peaks repeatedly while the machine-wake
TraceX helper was enabled, and double peaks after captures ended. This makes
trace perturbation a material concern; it does not prove the precise cause.
Use fresh boot without arming TraceX for the next measurement.

An always-on eight-record RAM history now retains every completed machine wake,
including zero-delivery wakes, without extra peripheral reads or notifications.
It records RTC selection/elapsed data, classified source, runtime first/last
wait samples, timer/input counters and pre-WFI tick. Dump afterward using
`__fw0_machine_wake_history_prints.gdb`. Completed records are oldest-first;
later input wakes can overwrite the oldest records. rtc_valid indicates field
capture, not successful RTC access. This recorder still has finite execution
overhead, but does not enable TraceX. Observe the double peak again before
attributing the resulting history to the failing case.

### RTC Phase Diagnosis and Correction

The untraced run stayed at single peaks for about ten minutes. After debugger
halt/resume, history sequences 14/15 through 20/21 show paired RTC wakes:
the long wake requested 5973 ticks but elapsed only 5941, 5939, 5937 and
5935 ticks. Its timer count did not advance. The following fine-clock sleep
requested 4, 5, 8 and 9 ticks respectively and delivered the timer once.
All paired records have RTC mask 32, IRQ expiry, successful read/disarm and
unchanged input counts. Earlier single-wake records had arm fraction about
73/256; paired wakes had 152-167/256. This establishes early whole-second
expiry, rather than duplicate game transactions. Reported triple peaks are
not represented by those records.

The coarse calculation previously rounded duration alone. It now rounds
duration plus the sampled RTC second fraction up to the next whole-second
boundary. Fine DIV16 programming, logical deadlines and the hardware counter
cap are unchanged. Within the representable interval this avoids phase-driven
early expiry, with less than one second of coarse quantization lateness at
the sampled phase; it does not guarantee subsecond delivery precision. No
busy-wait, extra wake or retry is added. The shared RTC selection path covers
machine, state, interaction, battery and calendar deadlines.

Native tests exercise the actual prepare function over all 256 phases at
32000, 32010, 59730 and 60000 ms. The recorded 59730 ms / phase 152 case
selects 61 counts instead of 60. Battery/RTC and retained-history tests pass;
Debug firmware builds. Hardware verification remains pending: repeat the
untouched run and a debugger halt/resume, without TraceX arming, then inspect
the RAM history for removal of the early-empty/short-follow-up pairs.

### Phase Correction Hardware Pass

The user reports no double wakes after multiple debugger interrupts. Captured
history sequences 3-10 contain six RTC-expiry wakes, each advancing the timer
count exactly once and reaching pre-WFI after 29 ticks (290 ms). Sequences 5
and 8 are button wakes (mask 2, IRQ expiry 0, increased input count), not failed
timer checks. All RTC read/disarm statuses are zero. No early-empty/short-retry
pair remains in this sample.

The coarse interval at phase 73 now uses counter 60 (61 boundaries): requested
5973 ticks, elapsed 6072 ticks. At phase 54 it uses counter 59: elapsed 5979
ticks for the same request. This is the intended phase-aware ceiling, including
up to nearly one second of coarse lateness, not a change to the logical timer.
This closes the reproduced double-wake regression for the tested fixture.
Detached PPK2 charge comparison and larger-sprite visual coverage remain pending.

### Detached Stage 2 PPK2 Comparison: 2026-09-23

Firmware checkpoint: `3c43862e3945cd3dca4d33f489ad7f47eb9a725a`.
Capture: `firmware/peepshow_hw6_fw0/PPKLogs/ppk-20260923T065059.csv`.
Reported setup: same pet, Sad/Hungry/Dirty, no controls or debugger, TraceX off.
Supply voltage was not supplied. Compare charge/current, not joules or a
voltage-controlled energy claim. Separate user-reported one-hour mean: 72 uA
(earlier six-hour observation: 120 uA).

The CSV has 20,681 samples at uniform 10 ms spacing, covering timestamps
5349.160-5555.960 s (206.800 s). Four complete high-current intervals occur at
5356.760-5357.080, 5417.770-5418.090, 5478.770-5479.080 and
5539.770-5540.090 s. Spacing is 61.01/61.00/61.00 s; no double burst appears.
This observed cadence includes coarse RTC rounding; it is not exactly 60 s.

Both original and final CSVs were integrated with the same method: >500 uA
threshold, merge gaps <=200 ms, include one adjacent sample at each interval
edge, then pad each integration window by 400 ms on both sides. Trapezoidal
integration with interpolated window boundaries gives charge; background is
the time-weighted mean outside those windows. Excess charge subtracts that
background over each complete window. The small difference from the original
baseline table is due to its manually selected integration windows.

| Measurement | Original | Final |
|---|---:|---:|
| Whole-record mean | 113.745 uA | 75.991 uA |
| Background mean | 52.880 uA | 54.598 uA |
| High-current duration | 0.94-0.95 s | 0.31-0.32 s |
| Mean excess charge per wake | 3411.678 uC | 1106.025 uC |
| Wake contribution at observed spacing | 56.861 uA | 18.131 uA |
| Background plus cycle-normalized wake contribution | 109.741 uA | 72.729 uA |
| Largest exported sample | 4242.972 uA | 4311.148 uA |

Final per-wake excess charges: 1100.286, 1134.899, 1090.235 and 1098.682 uC.
Charge per wake fell 67.58%; cycle-normalized mean fell 33.73%. The final raw
record contains four wakes in 206.8 seconds, so its mean is higher than the
cycle-normalized estimate. The estimate agrees closely with the one-hour
72 uA observation. Peak amplitude did not decrease; the saving comes primarily
from shorter high-current activity. These exported samples do not resolve
instantaneous peaks or establish isolated subsystem CPU time.

This closes the measured optimization comparison for this fixture. Larger GUI
sprites remain a separate visual-continuity check. Further timing optimization
is deferred in favor of feature integration.
