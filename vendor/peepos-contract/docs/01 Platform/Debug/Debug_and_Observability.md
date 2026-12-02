# Debug and Observability Contract

This document defines what must be observable in bring-up and runtime without destabilizing low-power behavior.

Package-facing diagnostics are defined in [[Diagnostics_API_Contract]]. Packages do not own debug transports or persistent fault storage.

Tracealyzer snapshot evidence policy is defined in [[Tracealyzer_Snapshot_Evidence_Contract]].

Dashboard-facing telemetry is defined in [[Telemetry_And_Debug_Dashboard_Contract]].

Persistent field capture and complete non-destructive GDB export are described
in [[Field_Log_Test_Day_Runbook]]. Shared action failures are captured even when
the transition into an error state succeeds. Health checkpoints reuse existing
battery observations without new polling or wake timers. Storage remains the
sole flash writer; field records do not measure current or prove sleep residency.

---

## Performance Review Policy

Optimisation is periodic and evidence-led, not an open-ended prerequisite for
feature delivery. Revisit performance after meaningful integration milestones,
when users report noticeable lag, or when traces/current measurements indicate
a timing, energy, throughput or resource-budget regression. Safety and correctness
failures remain immediate work regardless of the likely performance saving.

Before each optimisation, state the observed end-to-end cost, the measured hot
path, the expected saving (or explicitly unknown), and the implementation/test
cost. Separate elapsed time from CPU time, energy and physical input latency.
Record firmware/artifact identity, clocks, completed work and observer limitations.
Do not add overlapping trace intervals or treat scheduling counters as completed work.

After measuring a change, report absolute end-to-end milliseconds and percentage,
not only the percentage improvement within a small substage. A few milliseconds
saved from a tens-of-milliseconds stage should trigger a value reassessment,
not automatically another micro-optimisation. Small gains can still matter in a
frequent hot path or against a hard deadline, but that justification must be explicit.

If gains are marginal, below measurement confidence, or not worth another
instrument/build/flash cycle, present alternatives: leave the path unchanged;
reduce duplicated work or change data representation; consider bounded caching
with its RAM/lifetime costs; or separately evaluate clock policy and its measured
energy tradeoff. No alternative is pre-approved by listing it. Do not remove
validation/ownership protection or change hardware policy merely to improve a trace.

Pause when no correctness/safety issue or agreed performance target justifies
further work. Retain the baseline, remaining hypotheses, potential upper bounds,
tradeoffs and the next discriminating measurement; resume feature rollout.
The paused V2 transition investigation is recorded in [[V2_Installed_SFX_Test]].

## Allowed Debug Channels

### Intermittent slow-wake capture

HW6 request 4 selects machine trace mode 3. The dedicated
`__fw0_slow_wake_trace_enable.gdb` supplies diagnostic session parameters:
100 ThreadX ticks (1.0 second at 100 Hz) and a 100-cycle search limit.
These are debugger request parameters, not sleep/scheduling policy knobs.
Normal cycles re-arm at pre-WFI without rebuilding the existing TraceX ring.
Each WFI return starts a new capture sequence. The first cycle meeting the
threshold, with joystick wake-source bit 0x4 and a successful immediate-display
transfer, freezes at pre-WFI. The cycle limit freezes the last cycle with a
distinct non-match reason. Other capture modes remain unchanged.

Use short released movements, allowing low current to settle between inputs.
After a visibly slow movement, allow sleep, wake for debugger access, pause and
source `__fw0_slow_wake_trace_capture.gdb`. A later wake cannot replace frozen
evidence. If still searching, resume without re-enabling. If the device does not
settle within five seconds, retrieve partial evidence; no timer/polling wake is
introduced. A debugger pause during an unfinished cycle can contaminate timing.

The probe reports cycles, start/elapsed ticks, first successful immediate-transfer
elapsed ticks, wake mask and finish reason (1=match, 2=limit). Decode the RECEIVE
sequence matching the retained cycle number and require its start/end markers.
The rolling buffer may overwrite old cycles, or even the beginning of a long
cycle; global wrap count alone does not establish loss of the selected cycle.
The trigger measures WFI-return to pre-WFI in ThreadX time, including scheduling,
input hold and other work. It does not measure physical press latency, optical
completion or STOP2 residency. SWD/trace overhead remains present. No clock,
debug-low-power, ownership or gameplay policy changes are made.

The threshold was reduced after the retained 2026-10-24 cycle 7 showed a
1.08-second cycle with a 789 ms immediate-transfer completion. Its 19-frame,
4048-byte reload took about 532 ms; the previous two movements loaded no sprites.
The threshold is selection only, not a responsiveness target or fault boundary.

Sprite cache diagnostics preserve the latest successful reload in
`ps_candidate_frame_cache.last_reload`; warm zero-read requests do not replace it.
Machine stages 83..92 emit that reload's reason, invalidator, detail, mismatch
mask, previous resident count/bytes, byte/entry capacity, prior generation and
request start tick, immediately following actual-read stages 62/63. Correlate
the trace cycle and start tick: the live retained record may be from a later
reload than a frozen trace. Initial cold loads and warm appends are not faults.

Reasons: 0=warm append, 1=cold/identity mismatch, 2=capacity eviction.
Invalidators: 0=generic, 1=candidate mode (detail=mode), 2=owned package copy
(detail=mode), 3=resident view construction, 4=text layout (detail=graphics offset),
5=loader stop (detail=status), 6=identity mismatch, 7=capacity eviction
(detail=loader phase). Mismatch bits 0..10 identify invalid residency, parent,
port, source, lease, Scene, asset metadata, strings, arena addresses, capacities,
and retained bounds. The invalidator is historical when residency is still valid;
the mismatch mask identifies the current refusal. Capacity eviction now removes
only frames unused by the complete requested animation, compacts retained pixel
and mask bytes in physical address order, and reads only missing frames. It is
still attempted once under the original deadline, before publication and without
outstanding reads or Display borrowers. Generation changes before compaction;
identity failures still invalidate the whole cache. Actual-read stages 62/63
measure the remaining loads, not bytes moved within RAM. The pixel budget is
unchanged; failure/cancellation still invalidates residency and drains reads.

### Flash Quiesce Failure Capture

The HW6 `g_ps_flash_quiesce_probe` records bounded, sequential register reads
immediately before and after the Storage owner's deep-power-down command in
`PS_HW6_SM_QuiesceStorage`. It adds no polling, retries, clock requests, or
register writes. Early owner-state refusals do not produce a capture.
Successful commands replace the latest record; the first failed command freezes
the record until reset. Require `complete=1` before interpreting the pair.
`reason` applies only to a power-barrier cycle; other cycles report zero.

After reproducing a shell/shutdown failure, halt and source
`firmware/peepshow_hw6_fw0/__fw0_flash_quiesce_prints.gdb`.
The helper is read-only and never resumes automatically. Capture controller
state alongside RCC clock enable/source registers and the policy capability
records. The snapshots are not atomic and cannot prove clock continuity between
the two samples. HAL ticks do not measure wall time across suspended ticks or
debugger pauses. Preserve evidence before reset; this probe is RAM-only.

### Installed Package Launch Timing Capture

`g_ps_package_launch_timing_probe` retains one installed launch's candidate
phase time, verifier calls, productive/unchanged Runtime turns, read submissions,
outstanding-read wait time, and ordinary entry-image loading subphases. The
entry-image detail separates candidate preparation, media release, loader start,
image-read waits, image readiness, and synchronous Scene preparation. It observes
the existing bounded verifier; it does not poll Storage, extend the launch
deadline, or authorize package work.
Read-wait time includes owner scheduling and Storage service and is not physical
flash time by itself.

For a one-shot TraceX correlation, source
`__fw0_package_launch_trace_enable.gdb` before selecting Play. Runtime starts
the filtered capture when installed verification begins and freezes it at
playback-ready or launch fault. After the result, halt and source
`__fw0_package_launch_trace_capture.gdb`. Tracing adds overhead, so use the
retained phase/read probe as the primary attribution and TraceX only for event
ordering. Reset clears both records.

- SWD (required)
- SWO structured events (preferred)
- TraceX/Tracealyzer snapshot/ring-buffer traces for RTOS and owner-thread bring-up evidence
- HW6 `PH1` / `PWR_DBG` physical timing marker for PPK2 logic correlation in development evidence builds
- USB CDC developer personality optional, rate-limited, and mutually exclusive with MSC in v1

No UART printf console policy by default.

USB CDC developer mode is defined in [[USB_Development_Mode_Contract]]. Live tuning behavior is defined in [[Live_Tuning_And_Knobs_Contract]].

Rules:

- SWO/SWV is primarily observation from device to host.
- CDC developer mode is the structured control path for live-safe Platform tuning, telemetry queries, captures, and package upload.
- CDC commands must route through owner-thread or Engine service requests.
- CDC must not expose raw memory, protected storage, HAL handles, RTOS objects, or arbitrary filesystem paths.
- release/shipping builds must disable CDC developer control unless a future policy explicitly defines a limited diagnostic subset.

## HW6 Physical Marker

`PH1` / `PWR_DBG` is a spare output routed through the HW6 battery connector
to a PPK2 logic input. Platform diagnostics owns it.

Rules:

- default and idle level is low
- marker use is development-only and enabled by an explicit evidence build or bounded diagnostic scenario
- each scenario defines whether high means a pulse, interval, state, or edge; there is no global active polarity
- the evidence manifest records pin, voltage domain, marker semantics, pulse width or interval rule, firmware commit, build profile, and instrumentation connection
- the marker returns low when the scenario completes or faults
- Engine, packages, and authoring tools cannot access or configure the pin
- normal shipping builds keep it low and compile out marker-driving paths

See [[HW6_Pin_Ownership_Matrix]] and
[[Power_Measurement_and_Trace_Correlation_Runbook]].

---

## Required Event Visibility

Must be observable with low overhead:
- mode transitions
- subsystem state transitions
- runtime lifecycle transitions
- storage ownership transitions
- fault and recovery transitions
- owner-thread scheduling and queue/event wake paths during trace-enabled bring-up builds
- dashboard-facing state vector and bounded telemetry events where a dev/debug profile enables them

---

## HW6 FW0 SWO Lifecycle Tokens

HW6 FW0 may emit sparse three-letter lifecycle tokens over SWO/ITM stimulus port 0 when `KNOB_DEBUG_SWO_LIFECYCLE_ENABLE=1` and the debugger has SWO enabled.

Rules:

- tokens are observation-only and must not change firmware control flow
- token writes must be non-blocking; if SWO is not ready, the event is dropped and counted in `g_ps_hw6_trace_probe`
- tokens mark lifecycle boundaries only, not loop progress or high-rate data
- SWO tokens complement TraceX snapshots and GDB probes; they do not replace owner-thread probes or fault records

Current HW6 FW0 token meanings:

| Token | Meaning |
| --- | --- |
| `BTD` | boot/runtime owner self-tests completed |
| `RDY` | storage entered `STORAGE_FLASH_READY` |
| `REQ` | explicit storage flash initialization requested |
| `WAK` | flash wake succeeded during explicit flash init |
| `LAY` | storage layout validation succeeded during explicit flash init |
| `ERS` | USB staging erase started |
| `FMT` | FAT/FileX format started |
| `DON` | explicit storage flash initialization completed |
| `ERR` | current lifecycle command failed before completion |
| `EXP` | USB MSC export requested |
| `MOK` | MSC media open succeeded |
| `REC` | MSC media open found invalid media and requires explicit flash init |
| `REL` | USB MSC reclaim requested |
| `RDN` | USB MSC reclaim completed |

Target GDB status helper: `firmware/peepshow_hw6_fw0/__fw0_swo_lifecycle_prints.gdb`.

### HW6 FW0 Temporary Display Lifecycle Cues

Until live SWO capture or CDC developer status is validated, HW6 FW0 bring-up may use static on-screen cues for explicit flash provisioning and USB MSC export/reclaim. These cues are observation-only: they must be sent through `thDisplay`, must not access storage or USB directly, and must not decide whether MSC export, erase, format, or reclaim happens.

Current temporary cue meanings:

| Display text | Meaning |
| --- | --- |
| `FLASH INIT / USB STAGING / WAIT` | explicit USB staging provisioning is running |
| `FLASH INIT / USB STAGING / DONE` | explicit USB staging provisioning finished successfully |
| `FLASH INIT / USB STAGING / ERROR` | explicit USB staging provisioning failed; inspect GDB probes |
| `USB MSC / EXPORT / WAIT` | MSC export command has started |
| `USB MSC / ACTIVE / EJECT FIRST` | MSC export started and the host may mount the staging volume |
| `USB MSC / RECLAIM / WAIT` | firmware is reclaiming the exported staging volume |
| `USB MSC / RECLAIM / DONE` | reclaim completed and USB hardware/clock policy returned to firmware control |
| `USB MSC / ERROR / SEE GDB` | MSC export or reclaim failed; inspect GDB probes |
| `USB MSC / MSC NEEDS / FLASH INIT` | MSC export found invalid staging media; run the explicit flash init command before retrying export |

These cues are expected to be removed or replaced once the shell/installer UI and live debug transport are mature.

### HW6 FW0 Live SWO Tooling Block

Status as of 2026-08-12: firmware-side SWO lifecycle markers exist, but live SWO capture is blocked by the current VS Code Cortex-Debug + ST-LINK GDB server backend.

Observed debugger behavior:

- Adding a Cortex-Debug `swoConfig` block to `firmware/peepshow_hw6_fw0/.vscode/launch.json` produced the warning: `SWO support is not available from the probe when using the ST-Link GDB server. Disabling SWO.`
- After boot, `firmware/peepshow_hw6_fw0/__fw0_swo_lifecycle_prints.gdb` reported `swo emit/drop/disabled = 0 / 1 / 0`, `swo last token/status = 0x445442 / 0xfffffffd`, and `swo last text = BTD`.
- That proves the firmware called the SWO marker path for `BTD`, but the debugger had not enabled ITM/SWO, so the non-blocking writer correctly dropped the token as `PS_HW6_TRACE_STATUS_NOT_READY`.

Current rule for HW6 FW0 bring-up:

- Do not keep `swoConfig` enabled in the ST-LINK GDB server launch profile; Cortex-Debug disables it anyway.
- Keep the firmware SWO scaffold because it is harmless when SWO is not ready and will work with a backend that enables ITM stimulus port 0.
- Until live SWO is validated, use GDB status helpers, TraceX snapshots, display text, and `PH1` / `PWR_DBG` for operator feedback.

### OpenOCD SWO Reception Test (2026-10-06)

The separate `HW6 FW0: SWO live trace (debug-in-STOP)` profile uses the
OpenOCD executable and STM32U5 scripts bundled with CubeIDE 1.15.1. Existing
ST-LINK profiles remain unchanged. This profile is attach-only: no build,
download or reset is requested. `debug/swo_attach.cfg` disables the flash work
area and overrides vendor hooks that otherwise change watchdog policy
on examine and system clocks on reset-init. Its AP examine hook enables
TRACE_CLKEN, TRACE_IOEN and DBG_STOP using a preserving register update, on
initial examination and any re-examination. The initial
hardware capture had DBGMCU_CR=0x20 (clock only), with ITM enabled but no received
text. The first replacement used a 0x30 enable mask; live profiling now uses
0x32 to retain debug access across STOP2. This changes debug-in-low-power
behavior deliberately, not the firmware clock/sleep policy.
Hardware reception was confirmed with readable RDY/RDN tokens on 2026-10-06
after enabling TRACE_IOEN. Tracing itself can affect current and execution timing.

The 2026-10-06 wake test with DBGMCU_CR=0x30 emitted 38 words but captured none;
OpenOCD reported debug-port failures and USB bulk trace-read timeouts. With
DBG_STOP enabled (0x32), 14 new target emissions produced 13 decoded host words.
The trailing PRE_WFI word was absent, so this proves partial reception only.
The subsequent attempt to clear DBG_STOP while halted at WFI was followed by
failed memory access and persistent transport timeouts; completion of the write
is unknown. Do not repeat that cleanup procedure or treat a zero read during a
failed debug connection as reliable register evidence.

This profile leaves DBG_STOP enabled for the entire session and on disconnect.
There are no register-clearing halt/detach hooks or GDB cleanup commands.
Before ending a healthy session, resume into shell so the device is awake, then
disconnect. For an uninstrumented power test, disconnect the debugger and fully
power-cycle the unit before measuring; changing profiles alone is not cleanup.
Do not assume NRST clears the debug configuration. If the transport fails,
stop the failed session rather than continuing register writes/reconnect loops.
Automatic session setup and repeated wake reception still need hardware testing.

Initial reception is fixed at a 24 MHz trace clock and 1 MHz SWO, ITM port 0.
Enter shell, disconnect the old debug session, then select this attach profile.
Do not use Restart with this profile. Check `SystemCoreClock` is 24000000 while
halted; this is an initial software clock check, not validation of trace-clock
behaviour across clock transitions. Resume with IDE controls and enter USB mode
through the shell to exercise existing EXP/MOK (or REC/ERR) lifecycle tokens.
Do not format storage or install an egg for this test. Eject safely before leaving
USB mode. After pausing, `__fw0_swo_lifecycle_prints.gdb` reports firmware-side
emission/drop counters. Only readable text in the PeepShow SWO console proves
host reception; emission counters alone do not. Console timestamps are host
arrival times, not target event timestamps.

The profile sources `debug/swo_init.gdb` through `preAttachCommands`, replacing
Cortex-Debug 1.12.1's generic `SWO_Init`. The generic initializer writes
`DWT_CTRL=0x400003FE`, disabling CYCCNT and changing other DWT settings.
The local initializer configures the same ITM/TPI output but never writes DWT
control, counters or comparators. It preserves unrelated DEMCR bits and prints
DWT control before/after. It does not silently enable a stopped cycle counter.
An already affected session can therefore still show CYCCNTENA=0: preserved
configuration is not proof of an advancing clock. Existing capture arming
explicitly enables and checks CYCCNT, without resetting it.

OpenOCD configuration parsing has passed without initializing or touching the
target. Clock-change handling and STOP2 reconnect behaviour remain unvalidated.
The initializer's preservation/readback was confirmed on target on 2026-10-06:
DWT_CTRL remained 0x400003fe, including the already disabled cycle counter.
This test does not stream TraceX, replace its RAM buffer, or
establish a continuous timing log. The original reception test required no firmware changes.

### Sparse Target-Timestamped SWO Checkpoints

`KNOB_DEBUG_SWO_TIMING_ENABLE` adds an independent ITM port-1 timing stream.
It retains TraceX, its existing RAM allocation, and all persistent field logging.
No polling, task, queue, replay buffer, flash write, new sensor sample, clock
request, or sleep blocker is added. Instrumentation still costs execution time;
compare performance/current with tracing detached.

Each marker is a single 32-bit stimulus write: high byte checkpoint ID, low
24 bits HAL milliseconds. Boot IDs are 0x10 plus the existing boot-stage ID.
Wake IDs are 0x40 plus stages 0 through 13 of the existing machine-wake trace.
Only the first attempt for each stage between WFI-return (0) and pre-WFI (7)
is sent; a dropped stage is not retried. Frequent wait-kind/timer/RTC detail
markers are excluded. Boot marks remain first-occurrence-only. This is a
checkpoint stream, not a scheduler trace or a status-bearing fault record.
Pre-WFI means an entry attempt, not proof that physical sleep occurred.

Installed-machine launch markers use IDs 0x60 through 0x73 (the ordered
`ps_swo_launch_stage_t` enum). BEGIN arms a first-attempt-only bitmap; READY or
FAULT closes it. Normal gameplay therefore does not stream these markers.
They split source binding, workspace waiting, verification/index and hash
work, verification parking, scene preparation/waiting, UI handoff waiting,
startup, frame attachment/loading, publication and render return. The filter
adds eight bytes of static RAM and never retries dropped markers.
FRAME_VIEWS_READY means the initial frame views reached candidate preparation;
it is not a per-frame flash-read counter. PUBLICATION_BEGIN to RENDER_BEGIN
includes checks and display-clock acquisition. RENDER_RETURN is not itself
success; the existing successful FIRST_GAME_TRANSFER_COMPLETE and probes
provide that evidence. READY is Runtime's playback-ready acknowledgement.
Intervals include scheduling and IO waits, not just CPU execution. A missing
wait marker can mean that wait was unnecessary or that its word was dropped.
This instrumentation does not explain the measured 8.3-second launch gap
until a new target capture supplies the internal boundaries.

The writer preserves interrupt masking, checks readiness once, then writes one
word or counts the omission. It changes no trace, clock or power registers.
It is supported only with the fixed 24 MHz / 1 Mbaud UART SWO profile; differing
SystemCoreClock, TPI prescaler or protocol values are counted and skipped.
Those checks do not establish clock continuity across STOP2. Partial wake
reception with DBG_STOP enabled is established above; complete, repeatable
capture and clock-change handling remain to be validated.

`g_ps_swo_timing_probe` records attempted, emitted, not_ready, busy and
unsupported_clock counts. Attempted equals the sum of those four outcomes.
The read-only helper is `__fw0_swo_timing_prints.gdb`. Emitted means accepted
by ITM, not received by the host. Record counters before and after a capture;
target counters cannot detect downstream probe/decoder loss.

The OpenOCD attach profile retains the port-0 console and adds binary terminal
`SWO:PeepShow timing[port:1, enc:unsigned]`. Cortex-Debug writes its received
port-1 payload bytes to `TraceFiles/__fw0_swo_timing.bin`; **starting a new
session replaces this host file**. Archive it first when needed. The file is
not a raw TPI/ITM packet stream. Pause using IDE controls, then decode from the
repository root:

```powershell
python tools/swo_timing_decode.py firmware/peepshow_hw6_fw0/TraceFiles/__fw0_swo_timing.bin
```

The decoder rejects partial words and unknown IDs, but cannot prove completeness
or detect every corrupted word. The 24-bit timestamp wraps every
4h39m37.216s; reset and wrap are deliberately not inferred. HAL ticks can stop
during sleep, debugger halt and masked interrupts. Never use this timestamp to
calculate STOP2 residence, or treat host arrival time as target time. A stage
marker proves that checkpoint was reached, not successful logic, visible pixels
or correct sleep current; use the existing status probes and PPK2 alongside it.

For initial hardware testing, flash normally, attach with the SWO profile,
resume, interact with the pet and let it settle, then pause and inspect the
new helper and host file. No egg reinstall is needed. Attach sees future
events only: it cannot capture boot checkpoints that already happened. Use
the existing boot timing helper for that retained snapshot. Full live boot
capture and clock-independent timestamps are not delivered by this step.

### Single-Session Boot Capture

Use `HW6 FW0: SWO boot trace (reset installed firmware)` instead of handing
a stopped target from the normal ST-LINK profile to the SWO attach profile.
The handoff test reached storage work before OpenOCD's first halt; it did not
preserve the stop at main. Cortex-Debug 1.12.1 also issues `monitor gdb_sync`
and `stepi` during its OpenOCD SWO setup. Attach is not a passive, zero-execution
snapshot, and must not be advertised as preserving an exact instruction.

The boot profile intentionally resets the MCU but does not build, download or
install anything. The ELF must match the firmware already flashed. Archive
fault evidence before selecting it. It uses the same debug-in-STOP policy as
live attach, and explicitly reapplies the 0x32 preserving mask after reset.
Existing ST-LINK flash and attach profiles are unchanged.

The installed adapter's startup order is: connect, source the local initializer,
`monitor reset halt`, reapply debug trace/STOP bits, configure the SWO receiver,
perform its one-instruction synchronization, initialize ITM, then run to a
temporary main breakpoint. This bounds the synchronization step to startup
before main rather than arbitrary live owner work. It is not a pre-reset or
instruction-by-instruction startup trace. Only the existing main entry breakpoint
is used. Do not use the Restart button: start a fresh boot-trace session instead.

At main, verify the expected stop and the initializer's debug-in-STOP readback,
then use IDE Resume without disconnecting. This retains one capture session
through startup and into the game. The timing file is
`TraceFiles/__fw0_swo_boot_timing.bin`, separate from the live-attach file and
replaced on each new boot-trace session. After the game appears, enter shell,
wait briefly for transport, Pause, and run:

```powershell
python tools/swo_timing_decode.py firmware/peepshow_hw6_fw0/TraceFiles/__fw0_swo_boot_timing.bin
```

The fixed 24 MHz timing writer intentionally omits MAIN and HAL_READY markers
while the MCU is at 4 MHz; expect two unsupported-clock omissions on this boot
path, not proof of two lost packets. The first supported live checkpoint is
CLOCKS_READY. The existing `__fw0_boot_timing_prints.gdb` retains the first two
timestamps, including their clock samples. No early checkpoint replay, target
clock change or firmware trace-clock retuning is hidden in this profile.
The generated profile and initializer have host-side tests; actual boot stop,
receiver readiness and complete boot reception require hardware confirmation.

Candidate solution path for a separate debug-tooling task:

1. Validate a Cortex-Debug backend that supports live SWO with ST-LINK hardware, likely OpenOCD/ST-Link rather than the ST-LINK GDB server.
2. Confirm GDB script compatibility remains intact by sourcing the existing FW0 helpers after launch.
3. Confirm reset, flash load, halt, interrupt, low-power debug, and reconnect behavior are not worse than the current ST-LINK GDB server flow.
4. Confirm live text tokens `BTD` and `RDY` appear without pausing the target.
5. Confirm a destructive flash provisioning run shows the expected token sequence ending in `DON` or `ERR` without requiring a mid-operation GDB interrupt.
6. Only after that validation should the project launch profile grow a live-SWO variant.

This is a tooling limitation, not evidence of a firmware lifecycle failure.

---

## TraceX Runtime Scaffold

### One-Press V2 Raster Capture

Installed V2 object scenes and the HOME/AWAY development fixture support an
opt-in one-press TraceX capture through `__fw0_object_trace_enable.gdb` (object
capture API 2). The helper only writes a request;
thRuntime restarts the existing static trace ring through ThreadX APIs, verifies
that DWT CYCCNT advances and then arms the existing latency probe. No inferior
function calls, new trace allocation, clock change or STOP2 override is used.
Existing Platform trace/user-event knobs must be enabled. This diagnostic admits
a running V2 object scene with no outstanding candidate/display lease or lease
fault. It does not require the awake-only fixture: installed HELD/LPBAM sleep
selection and normal clock policy remain unchanged. Shell-suspended scenes and
overlapping trace/latency captures cannot arm.

Resume for one second before pressing the chosen scene-change or selection
button. For installed Lobby/Garden, A in quiet Lobby captures Garden entry;
B in quiet Garden captures Lobby return. A pending request is serviced before
the runtime records the next press even if the request waited through STOP2.
In that case there is no pre-receipt input history in the restarted ring. When
armed earlier, the ring may retain recent history. The trace freezes after the matching runtime
transaction completes, whether successful or rejected. Re-arm explicitly for
another capture; a reset cancels an armed capture. Do not halt during the press.
Let any audio finish before halting; the frozen transaction is not overwritten
by a later timer or sound. Do not launch a development fixture to measure an
installed package.
`__fw0_object_trace_prints.gdb` prints the capture state and latency summary;
`__fw0_tracex_dump.gdb` accepts both running and successfully frozen trace buffers.
The existing latest/timestamped `.trx` paths remain unchanged.

Only matching RECEIVE/DONE markers bound the measured transaction. DWT does not
measure STOP2 wall time, and a clock change before RECEIVE cannot be treated as
one continuous fixed-rate history. `hclk_start` is the ARM sample, not necessarily
the clock at runtime receipt. Inspect RECEIVE/DONE and intervening clock events;
use 24000 cycles/ms only for an unchanged 24 MHz transaction. Neither these
markers nor the cumulative WFI baseline establish physical-button-to-panel time
or low-current residency. Tracing adds overhead; compare with untraced captures.

The installed-capture extension passes 11 focused native tests for arm rejection,
awake/autonomous eligibility, pending-request protection, marker lifecycle and
freeze/rearm, plus the Debug firmware build. RAM/SRAM4 remain 553632/15480 bytes;
the existing 32768-byte trace buffer is reused. Retention of the complete installed
scene-change window still requires inspection of a hardware dump, not just a
successful freeze status.

Application markers use these ThreadX user-event IDs:

| ID | Information fields 1 / 2 / 3 / 4 |
| --- | --- |
| `0x5170` | latency stage / capture sequence / candidate token / HCLK Hz |
| `0x5171` | raster phase / begin=0,end=1 / capture sequence / reserved |
| `0x5172` | ARM=1,RECEIVE=2,DONE=3 / sequence / HCLK Hz / tick at ARM/RECEIVE, result at DONE |
| `0x5173` | owner operation / begin=0,end=1 / capture sequence / driver ps_status_t (begin=NOT_RUN) |
| `0x5174` | capture sequence / SysTick LOAD before / VAL before / target LOAD |
| `0x5175` | capture sequence / sampled DWT cycles before retune / ThreadX tick before / ICSR before |
| `0x5176` | capture sequence / sampled DWT cycles after retune / ThreadX tick after / ICSR after |

Latency stages match `ps_hw6_object_latency.h`. Raster phases are validation=1,
overlap closure=2, rectangle clearing=3, drawing=4, framebuffer copies=5 and cold
full-render fallback=6. DRAW includes a nested VALIDATE; do not sum overlapping
intervals. No per-pixel or continuous application marker loop is introduced.

Owner operations are PMIC snapshot=1, joystick wake=2, sample read=3 and suspend=4.
The PMIC marker encloses the driver call in `PS_HW6_PowerOwner_RunSnapshot`;
joystick markers enclose actual driver calls in the cardinal sampling path.
An already-active sensor does not emit a wake marker. They report driver success
or failure (zero is PS_STATUS_OK), not merely owner scheduling. Pair markers by
ThreadX context, operation and capture sequence; elapsed time includes driver
settling sleeps, mutex waits and preemption, not just bus or CPU time. These
markers do not report individual retry counts or prove why a snapshot was requested.

Begin returns the active capture sequence to the caller. End is emitted only
for that same still-active capture; work begun before capture or completed after
freeze/re-arm cannot produce a misleading end in another capture. An unfinished
pair at freeze is truncated work, not proof of failure. Markers are inactive
outside the existing one-press window and do not change polling, retries, driver
configuration, priorities or PMIC safety policy.

The current Cortex-M33 port timestamps from the 32-bit DWT cycle counter, not the
100 Hz kernel tick. The retune diagnostic uses the existing one-press window;
all three records are emitted after the original LOAD/VAL writes. Use the
explicit sampled DWT fields for before/after timing, not these records' insertion
timestamps. Pair ordered triples by thread and capture sequence and reject
incomplete triples or captures with marker errors. Reads are not atomic: pending
SysTick (ICSR bit 26), active SysTick (VECTACTIVE=15), a crossing tick or preemption
can make partial-tick accounting ambiguous. CTRL is not read, because that would
clear COUNTFLAG. At a stable HCLK and unchanged reload, LOAD minus VAL is an
estimate of the partial countdown discarded by the original VAL reset, not an
independent wall-time measurement. Tracing itself does not change interrupt masks;
its added observation cost must still be considered. With same-rate tick
preservation, matching LOAD requests leave SysTick untouched and emit no retune
triple. Actual reload changes retain the existing reset and diagnostic records.
A stable 24 MHz capture should therefore contain no retune triples even when
clock-policy requests occur. Compare the complete cycle/tick interval as well;
absence of markers alone does not prove accurate timekeeping.

The current Cortex-M33 port timestamps from the 32-bit DWT cycle counter, not the
100 Hz kernel tick. At unchanged 24 MHz, 24000 counts equal 1 ms. Check capture
start/end HCLK and existing clock-policy markers; do not apply one conversion
across clock changes. Use unsigned wrap arithmetic. Long halted intervals and
STOP2 are outside this capture's timing contract.

Require complete=1, arm/freeze status=0, marker_errors=0 and retained matching
RECEIVE/DONE events before interpreting the interval. A ring wrap alone does not
prove data loss, but overwritten/unpaired markers invalidate the affected phase.
ThreadX scheduling/queue events distinguish running, runnable and blocked work;
they do not prove pixels were drawn. Application phase markers and the existing
panel result provide that additional evidence. Interrupts without explicit trace
entry/exit hooks remain included in the apparent thread interval: this is not
a complete ISR or isolated CPU profile. Tracing perturbs timings; compare later
with an untraced run and debugger-detached PPK2 measurements.

TraceX is allowed for HW6 FW0 bring-up as a bounded, static RAM trace buffer. It is an observation tool for RTOS scheduling, object creation, event flags, queue activity, and owner-thread lifecycle behavior. It is not a package-facing diagnostic API and it must not become a hidden control path.

Rules:

- TraceX compile/runtime enable is development-only and must be controlled by Platform debug knobs.
- The trace buffer is statically allocated; no heap allocation is allowed.
- The runtime enable call must happen after ThreadX internal trace initialization and before Platform-owned ThreadX objects are created.
- The trace buffer size and object registry count are compile-time knobs, because they change RAM budget and capture depth.
- TraceX capture must not replace explicit owner-state probes, PMIC snapshots, fault records, or USB/MSC evidence.
- STOP2 evidence must state whether TraceX/SWD/debug-in-low-power changed the behavior being measured.

HW6 FW0 validated baseline:

- CubeMX generated Trace Async/SWO and `TX_ENABLE_EVENT_TRACE` support.
- FW0 calls `tx_trace_enable()` from the `tx_application_define()` user block in `AZURE_RTOS/App/app_azure_rtos.c`.
- Current knobs: `KNOB_DEBUG_TRACEX_ENABLE=1`, `KNOB_DEBUG_TRACEX_BUFFER_BYTES=32768`, `KNOB_DEBUG_TRACEX_REGISTRY_ENTRIES=64`, `KNOB_DEBUG_TRACEX_USER_EVENTS_ENABLE=1`, `KNOB_DEBUG_SWO_LIFECYCLE_ENABLE=1`.
- Target GDB status helper: `firmware/peepshow_hw6_fw0/__fw0_tracex_prints.gdb`.
- Target GDB dump helper: `firmware/peepshow_hw6_fw0/__fw0_tracex_dump.gdb`; while halted, it writes the live TraceX buffer to latest snapshot `firmware/peepshow_hw6_fw0/TraceFiles/__fw0_tracex_snapshot.trx` and asks the host shell to copy that dump to a timestamped sibling named `__fw0_tracex_snapshot_YYYYMMDD_HHMMSS.trx`.
- First target status evidence returned `enable status/runtime = 0x0 / 1`, buffer `0x2000a7a0 / 32768`, trace start/end `0x2000b3d0 / 0x20012790`, and registry total/available `64 / 29`.
- First target dump evidence wrote `firmware/peepshow_hw6_fw0/TraceFiles/__fw0_tracex_snapshot.trx` at `32768` bytes. TraceX viewer import was validated by user-provided screenshot showing Azure RTOS TraceX 6.4.0 opening the snapshot with named ThreadX/owner threads and scheduler activity.
- PeepShow app marker validation returned `trace api/count ok/skip/err = 1 / 35 / 35 / 0 / 0`, with last event `0x5110` and last status `0x0`, proving the FW0 user-event wrapper inserted owner/UI/input/power markers successfully during a menu interaction trace.

---

## PMIC Interrupt Observability

PMIC interrupt evidence must show both the MCU edge and the power-owner work it
caused. An ISR counter by itself only proves the MCU saw an edge; it does not
prove PMIC policy ran. Required PMIC_INT evidence includes:

- EXTI edge count and last edge timestamp
- pending/consumed count showing the event reached `thPower`
- normal ADP5360 snapshot status from `thPower` context
- interrupt enable registers and read statuses
- interrupt flag pre-clear values and write-one-clear statuses
- confirmation that VBUS/charger events did not trigger USB MSC export or
  storage ownership by themselves

On HW6 FW0, `EXTI15` is deliberately disarmed during early startup and armed
only after RTOS owner services exist. This prevents early PMIC_INT edges from
running owner-dependent work before ThreadX initialization is complete.

---

## HardFault Record Contract

HW6 field recorder implementation and its retention limitations are defined in
[[HW6_Field_Diagnostics]]. It is independent of TraceX and does not require SWD
to collect records. The shell summary and protected flash journal remain pending.

On HardFault capture:
- PC, LR
- stacked registers
- CFSR, HFSR
- MMFAR, BFAR when valid
- current mode/runtime state identifiers

HardFault data must be captured before reset.

---

## Breakpoint Policy

- avoid high-frequency ISRs and DMA callbacks
- cap active breakpoints during runtime debugging
- prefer event markers over stop-heavy breakpoint sessions for STOP validation

---

## STOP2 Debug Policy

- enable debug-in-low-power when investigating STOP behavior, but do not treat that as physical sleep/wake proof
- classify every wake source with evidence
- avoid instrumentation that materially changes sleep behavior
- STOP2 evidence must record `DBGMCU->CR` before/after entry; on STM32U575 the debug MCU configuration register is at `0xE0044004`, not `0xE0044000`
- controlled physical START-wake proof on HW6 FW0 used `firmware/peepshow_hw6_fw0/__fw0_stop2_debug_low_power_off.gdb` to clear `DBG_STOP` and `DBG_STANDBY`, then restored them only when debug visibility was needed again
- current measurements used for power targets must state whether SWD was physically attached; HW6 FW0 STOP2 floor evidence uses debugger-detached PPK2 current as the trusted value, with GDB probes used only after wake/reconnect to inspect retained ledgers

HW6 FW0 evidence `EV-HW6-20260814-P1-STOP2WAKE-056` showed why this distinction matters: with `DBGMCU->CR = 0x6`, the controlled STOP2 helper entered and returned immediately with no EXTI, GPIO, NVIC, PMIC, or PWR wake-source evidence, so the result was classified as `UNKNOWN`. After clearing `DBGMCU->CR` to `0x0`, the same controlled helper entered STOP2 and woke from physical START with source mask `0x1`, primary cause `START`, PA4 IDR changing `0x6055 -> 0x6045`, START button edges `0 -> 1`, `PWR_SR.STOPF` set, and no unknown wake count.
---

## Production Build Guardrails

### Early boot SWO boundaries

The port-1 decoder also accepts `EARLY.*` IDs `0x80..0xa6`.
These are first-occurrence-per-reset markers covering RTOS readiness,
initial Power setup and USB parking, calibration clock acquisition/read/release
and Input application, BLE reset/startup/command sequence/settling, IMU parking,
and the UI clock request after battery acceptance. Existing `BOOT.*` battery
markers complete the timeline. BLE commands are grouped, not logged per byte.

Each boundary gets one non-blocking attempt under `KNOB_DEBUG_SWO_TIMING_ENABLE`;
there is no retry, replay, extra polling, or RAM trace buffer. An eight-byte seen
mask prevents recurring runtime calls from producing a stream. Shared helper
markers describe their first execution since reset, even on an unusual boot
path; they do not assert that boot succeeded. `RETURN` means the operation
returned, not success. Missing markers may mean a branch was skipped or a word
was dropped; compare transport counters and existing subsystem status probes.

Use the existing SWO boot profile after flashing, let the pet appear, then pause
and decode the boot capture from PowerShell. Attach alone cannot recover earlier
markers. Compare overlapping intervals rather than summing parallel owner work.
HAL time and debug-in-STOP remain unsuitable for standalone sleep-current proof.

`JOURNAL_BEGIN/RETURN` bracket the first admitted Storage journal operation,
after its clock grant and before release. They include flash wake/parking and
initial scan/write work, not solely CRC computation. `BLE_DISPATCH` marks entry
to the Comm command handler before mode selection. Compare these with
`PARK_BEGIN` and `BLE_BEGIN` to distinguish intervening higher-priority Storage
work from work inside the BLE handler. These three IDs append to the existing
early-boot mapping; older captures retain their meanings.

Journal startup detail appends eight markers without changing the scan or writes:
- `JOURNAL_WAKE_BEGIN/RETURN`: flash readiness, including resume if needed.
- `JOURNAL_SCAN_BEGIN/RETURN`: opening the journal and examining existing records.
- `JOURNAL_BOOT_WRITE_BEGIN/RETURN`: appending the boot record, including any
  required sector erase and readback verification.
- `JOURNAL_SERVICE_RETURN`: all service work returned; the interval after the
  boot write can include pending critical-event writes or an error return.
- `JOURNAL_PARK_RETURN`: flash quiesce returned after service.

These are first occurrences, not per-call pairs. A skipped/failed first service
can leave later markers belonging to a later operation. Check journal status,
transport counters, and ordering before interpreting intervals. Scan duration
includes reads and CRC checking; it does not separate CPU work from bus time.
The additional one-shot tracking costs four bytes of static RAM, not a new
capture buffer. No flash format, record retention, or scheduling changes apply.

Release builds must:
- compile out verbose debug paths
- keep structured fault capture
- preserve deterministic timing behavior
