# Field Testing and Remaining Bring-up

Agreed 2026-09-30. The integrated virtual pet remains the software milestone;
Studio may develop it in parallel with Platform bring-up.

## Immediate: Field Diagnostics

An untethered battery unit showed unexpected resets and an apparent boot loop.
Cause is unknown: software, supply interruption, terminals and solder joints
remain possibilities. Do not change recovery behavior without evidence.

Capture reset flags before clearing, boot progress, fault registers and bounded
critical-event history. Provide read-only GDB inspection/dump and subsequently
a shell Status & Diagnostics page. Do not require a debugger during collection.
Absence of a final event is not proof against power loss. Distinguish retained
history from missing history. Never add continuous flash logging or a watchdog
as a substitute for evidence. See [[HW6_Field_Diagnostics]].

Implemented for hardware verification: backup fault/checkpoint capture, bounded
RAM history and storage-owned persistent boot/critical-event journal. The flash
journal survives full rail loss; the last unwritten event may not. Host fault-
injection tests pass. Physical cold-power retention passed the user shipment/restart
test. Initial STATUS shell display is implemented for hardware verification; bulk
journal transfer remains future work. Normal sleep with the new page needs checking.

## Boot Responsiveness

Revised user observation from a normal shipment wake: panel visible at about
0.1 seconds with old/undefined pixels, clear at about 2 seconds, game at about
6 seconds. Old pixels are not a firmware-rendered boot response. The current
peripheral self-test recorded 1405 HAL milliseconds, with one successful BLE
AT attempt; this does not explain the whole delay.
Show PEEP SHOW branding as soon as display ownership permits; let the package
take over when ready. Measure first-pixel latency separately from playable time.
Evaluate the existing full-speed clock profile for CPU-bound initialization;
hardware waits will not improve in proportion to CPU frequency. No clock change
is approved without measuring and respecting owner/DMA constraints.

Boot checkpoint instrumentation is available in `g_ps_boot_timing` and the
read-only `__fw0_boot_timing_prints.gdb` helper. Flash, detach, enter shipment,
then boot normally and wait for the game. Attach without resetting and source
the helper. No arming or timed input is needed. Do not halt during startup.
The recorder retains the first occurrence of each checkpoint until reset.
It does not change startup order, clocks, battery policy or display contents.

Stages cover main, HAL, clocks, peripheral initialization, self-test completion,
display-clear return, power startup completion, normal boot admission, runtime
launch, storage-load begin/end and first successful game-frame transfer.
Admission includes calibration readiness, not just the battery decision.
Load time includes storage clock acquisition and the persistent loader, but
not all subsequent validation/admission/rendering. Check statuses; missing
stages are not zero-duration work. Manual launches and calibration waits can
affect the report. The game-frame marker is software transfer completion, not
proof of visible pixels. HAL milliseconds exclude pre-main and suspended-tick
intervals; debugger pauses invalidate clean elapsed-time interpretation.
Clock samples are boundaries, not a frequency trace. Instrumentation builds
and recorder tests pass; a fresh hardware boot report remains outstanding.

Initial hardware report reached first game transfer at 3302 HAL ticks, while
the user measured approximately six seconds from resuming at main (about seven
seconds from shipment wake). Do not treat those ticks as verified milliseconds
or use their proportions as wall-time attribution until reconciled. API 2 adds
PCLK1, RCC CFGR2, TIM6 PSC/ARR/CR1/DIER and raw RTC SSR/TR/DR/PRER/CR snapshots.
RTC samples start at peripherals-ready, after calendar initialization. Shadow
reads finish with DR to release the latch; capture is bounded and read-only.
Compare RTC differences with HAL differences without halting between samples.
These samples do not prove continuous tick service or measure pre-RTC time.
The self-test failure mask 0x2 identifies the IMU test, not a timing root cause.

RTC comparison subsequently showed 5406 ms versus 3276 HAL ticks from
peripherals-ready to game transfer. TIM6 priority 15 matched PendSV priority
15; ThreadX waits inside PendSV when no thread is ready. Equal-priority TIM6
cannot preempt that idle handler, so update events coalesce and HAL undercounts.
The project HAL_InitTick wrapper now supplies knob-controlled priority 14
(allowed 2..14) on every initialization, including clock changes. CMake renames
only the generated timer initializer to PS_Cube_InitTick; its body and ThreadX
remain untouched. STOP2 tick suspension is unchanged. Build and host wrapper
tests pass; hardware RTC/HAL agreement and normal sleep remain to be verified.

## Shell Direction

### Temporary Boot Screen

Normal startup now skips the legacy pre-RTOS peripheral self-test by default
(`debug_boot_peripheral_self_test_enable=0`). Actual peripheral initialization,
power-owner battery admission and Bluetooth system-off preparation remain.
The display owner draws centered system-font `PEEP SHOW` on the bootstrap page
immediately after its initial clear, under the same bounded clock lease. The
approved exception permits this single static frame before battery admission;
no animation or LPBAM program is published. The later queued logo request has
been removed, so it cannot overwrite a destination/recovery page. Failed clock
acquisition or clear prevents the logo transfer. Unknown battery still blocks
normal startup through existing monitor admission; no polling rate changes.

This is honorary shell artwork, to be replaced during the shell overhaul.
It is static, without cursor animation or a new LPBAM program. Future animation
must use the display owner's normal handoff and clock protections. No CPU-speed
increase is made. Boot timing stage 12 records logo transfer return; stage 4
NOT_RUN is expected with self-test disabled. Hardware first-logo latency and
normal game/sleep handoff remain to be checked. Host text-bounds tests and the
firmware build pass.

User observed the logo at about two seconds from cold start. Captured HAL
times: power-ready 289 ms, logo 1351 ms, game 4025 ms. API 3 adds first battery
evaluation (13), accepted battery (14), and logo queue result (15), preserving
first fuel validity/read mask/VBAT/VBUS and accepted VBAT. This distinguishes
the existing one-second invalid-sample retry from queue/render delays without
changing battery policy. The helper no longer references the self-test symbol,
which can be removed by the linker when the optional test is disabled.

- Inputs: input test (buttons and joystick), joystick calibration.
- Audio: master, SFX, music, UI controls as corresponding paths become available.
- Date & Time.
- Eggs: browse and launch/install.
- USB mode.
- Bluetooth: deferred radio bring-up, no working capability implied.
- Status & Diagnostics: battery voltage/validity/sample age, power/charging
  status, firmware identity, reset cause and diagnostic history.

Minimal observability precedes the visual overhaul. Do not offer nonfunctional
controls merely to fill out the desired layout.

## Battery and Charging

User reports a 400 mAh pouch rated for 2C charging (800 mA), independently tested,
with a cell-contact thermistor monitored by ADP5360. Intended board experiment:
300 mA charging, not 300 mAh. Verify cell documentation, configured thermal
limits, input/current/termination settings and assembled-board behavior before
admitting the setting. Thermistor presence alone is not full thermal proof.
Use the thermal camera to inspect charger/board hot spots as well as the cell.

Confirm PPK2 ammeter wiring and direction limitations before interpreting charge
current. Investigate USB-associated repeated wakes separately. Complete deferred
battery-side shutdown/shipment evidence. No charging settings change as part of
the diagnostics implementation.

### 300 mA Bench Candidate (2026-10-01)

Baseline with the old periodic fixture awake: approximately 3.33 mA battery
discharge without USB; net charging observations 52, 63 and later 80 mA.
The initial device voltage was 3857 mV; the subsequent charger snapshot was
4155 mV. These are separate observations, not simultaneous cell/meter readings.
Successful readback showed 0x02=0x81 (100 mA input), 0x04=0x29 (100 mA charge),
status1=0x22 (constant-current charging with input limiting) and status2=0xE4
(thermistor okay, no battery over/undervoltage flag).

The user-approved bench build changes only the existing current knobs to
0x02=0x86 (400 mA input limit) and 0x04=0x3D (300 mA charge target). Termination
0x82, function 0xAC and thermistor control 0x80 remain unchanged. This is not
production charging qualification or a USB-source negotiation policy. Use a
known suitable 5 V supply rated for at least 500 mA, not an unqualified host port.

Before charging, compare cell-terminal voltage with the device reading and
check the series ammeter range, fuse and burden voltage. Monitor cell, PMIC,
connectors and wires with the thermal camera; disconnect USB for abnormal
heating, swelling, unstable connections or unexpected voltage. Keep the cell
thermistor attached. Do not leave this qualification run unattended.

Use the existing read-only __fw0_charger_power_prints.gdb helper after running
with USB connected. Expected configuration values are 86/82/3D/AC/80 (hex),
configuration read mask 0x1F and successful profile/read statuses. The input
limit may reset on VBUS insertion; verify the actual readback rather than
assuming the boot setting persists. Do not bypass this by debugger register
writes. Record current, cell/device voltage and temperatures before claiming
success. Near full charge, current taper can prevent reaching 300 mA.
Rollback knobs are input=129 and charge=41; regenerate and rebuild.
Hardware current/thermal results for this candidate are pending.

The first candidate hardware snapshot retained charge target 0x3D but showed
input limit 0x81 and status1 0x22: input limiting, not constant-voltage taper.
The follow-up bench-only debug_charger_known_supply_enable knob explicitly
authorizes applying the configured input limit once on first valid VBUS-present
snapshot after boot or an observed disconnect. thPower writes only register
0x02; it does not repeat the complete charger profile. Failed reads do not
change connection state; failed writes are recorded without retry until a
subsequent observed disconnect/reconnect. A disconnect too short to be sampled
does not rearm this policy. There is no new polling cadence. The following
normal snapshot supplies actual readback; the write itself is not readback proof.
The helper exposes g_ps_charger_attach_probe. Production source qualification
is still absent. Disabling the bench gate must be accompanied by restoring
the low-current boot profile for unqualified sources.

### Charging Checkpoint and Deferred Retest

Hardware readback after the attach fix confirmed 86/82/3D/AC/80, successful
attach writes and successful configuration reads. Later snapshots showed
status1=0x03 (constant-voltage charging, no input-limit flag), status2=0xE4
(thermistor okay), and charge_complete=0. This verifies the configuration and
attach path, not sustained 300 mA or thermal qualification.

Observed net charge current varied from roughly 47-80 mA to 173-175 mA.
The test cell measured about 3.8 V while firmware reported 4.192-4.198 V.
The user subsequently measured about 4.17 V at the board battery terminals
while charging at 175 mA, and 3.6 V there during discharge. The temporary
connection is a chain of jumper wires and alligator leads, not the normal
battery plug/socket. Board-side voltage broadly agrees with PMIC sensing;
external connection/meter voltage drop is the leading explanation for early
voltage regulation. These manually collected measurements are not a calibrated
simultaneous resistance characterization. Earlier captures with VBUS absent,
4155 mV and zero attach attempts were from a different unit and must be excluded.

The user chose to retain the setup and let a cell discharge normally before
retesting. Charging work is parked; do not require a wiring rebuild to resume.
Lower cell voltage may provide enough headroom to reach the configured current,
but failure to reach 300 mA with this setup is not alone a firmware failure.
Do not raise the termination voltage to compensate for connection losses.

On resumption, record the unit, USB source, meter range, net charge current,
cell-terminal and board-terminal voltages under the same charging condition,
and cell/PMIC/wire/connector temperatures over the observed interval. Run
__fw0_charger_power_prints.gdb on that same unit after it has run with USB
connected. Confirm configuration and distinguish constant-current mode (2)
from constant-voltage mode (3), input limiting and thermal status. No timed
button sequence or fixture replacement is required. Keep normal low-battery
protection active during discharge; no deliberate deep discharge is required.

Still open: sustained 300 mA evidence, temperature rise/stability, termination
behavior, production USB-source qualification and USB-associated wake testing
on a known sleep-capable fixture. The old periodic fixture's steady awake load
does not establish a USB sleep regression. No temperatures were reported in
this run; normal thermistor status alone is not thermal qualification.

## Following Milestones

The shared example is now governed by
`docs/03 Engine API/Canonical_Virtual_Pet_Slice.md`: one OS-authored project
integrated into Studio, not tandem independently authored pet examples. That
design distinguishes backend conditions from optional presentation overrides
and records pending random-delay scheduling and scene-wide inversion work.

Complete a public-export pet combining machines, retained state, effects/audio,
daily/weekly schedules and periodic checks. Validate realistic resource use and
cross-feature interruption/recovery. Then advance package library/launch UX,
firmware update with games stopped, interrupted-update recovery, and compatible
installed-egg preservation. Tiled/maps and broader animation scenes remain later
targets. Saved-game persistence is not currently required. Revisit optimization
when measured latency/energy or integration evidence justifies it.
