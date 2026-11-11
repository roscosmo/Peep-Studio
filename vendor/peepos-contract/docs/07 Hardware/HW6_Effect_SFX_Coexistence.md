# HW6 Effect And SFX Coexistence

Status: ordinary coexistence behavior confirmed by the user, 2026-09-28.
Shutdown and recovery were observed on 2026-09-29; playback overlap is provisional
(see the bench result below). Native tests use mocked
owner receipts; they do not prove audible playback, cadence under load or current.
No shell audio integration or power-policy change is part of this fixture.

## Artifact

- Generator: `tools/authoring/build_effect_sfx_fixture.py`.
- Source: `build/effect_sfx_bench/effects_sfx.peepproj`.
- Public-compiler egg: `build/effect_sfx_bench/effects_sfx.egg`.
- Size: 61,784 bytes, within the 65,536-byte resident package bound.
- SHA-256: `b36484a51bc38baff69d6b0982d9bbe12022742c180cd62d6c164be7bb45fee2`.
- The embedded firmware payload is this egg. Previous effect-only sources remain intact.

Original audio is preserved under `assets/audio`; see its README for provenance
and hashes. Confirm uses the original 1.333-second UI recording. Game Over is a
derived first-four-seconds excerpt. Both use the existing importer and resident
ADPCM path, cue volume 160/255 and priority 96. No synthesized tones are used.
All four UI source recordings are retained for future shell work, but only
Confirm is included in this package.

## Install

Flash Debug. Enter shell before halting, then:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_package_persistent_install_enable.gdb
continue
```

At INSTALLED / A PLAY, press A. The scene says READY and shows A INVERT+SFX,
B SHAKE+SFX, L CONFIRM, R LEAVE and the shell hint. This is a new egg;
flashing alone does not replace the installed package.

## Independent Checks

- A: ten-second invert and four-second Game Over start together. The audio ends
  first; invert continues, then the label changes to DONE once.
- B: same behavior with shake instead of invert.
- L during either effect: Confirm plays without restarting or interrupting the
  effect. During Game Over it exercises two overlapping voices.
- HOLD START during playback: shell discards audio and pauses the effect. Resume
  continues the remaining effect silently; it does not replay the cue.
- R during playback: the effect is cancelled by scene exit. Existing audio may
  continue. B returns to the fresh READY scene without restarting old work.

No stopwatch or debugger halt during playback is needed. After everything ends,
check the animation remains normal and the PPK2 returns to ordinary sleep behavior.
For optional post-playback inspection:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_effect_sfx_prints.gdb
```

After drain, expect no host/event/audio fault, active voices, outstanding audio,
held audio clock or underruns. Producer IDLE=1 and owns=0. Decoded samples and
transfers show subsystem work, not audible output or measured low current. A
counter increase alone is not proof of audio quality or correct effect cadence.

## Follow-Up

The isolated-source interruption result is recorded below. This document does not
change battery gates, thresholds or supply wiring and makes no complete
discharge-protection claim.

The generator refuses an existing output project; use a fresh output directory
for regeneration. Build with normal `build_egg`, never a private encoder override.
Before the battery bench controller, Debug RAM used 725,632 bytes with 60,800
spare; SRAM4 used 15,480/16,384. Updated usage is below.

## One-Shot Battery Interruption

Use only isolated PPK2 source mode on the battery input, with the cell and device
USB disconnected. Never lower a connected cell. Do not go below 3.2 V. Restore
3.8 V before starting again. This is not a charging or discharge-protection test.

Flash the firmware containing `ps_battery_effect_test`; the existing 61,784-byte
egg needs no reinstall. Start it at 3.8 V and wait for all playback to finish.
Halt and run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_battery_effect_test_enable.gdb
continue
```

After about one second, halt and `p g_ps_battery_effect_test`. Require `active=1`.
Resume immediately, lower PPK2 to 3.2 V, then press A. Observe the invert and real
audio begin, followed by shutdown. No voltage adjustment during playback is
needed. Do not halt during playback. Shipment removes RAM; collect the physical
current drop rather than trying to read probes after power has gone.

The explicit request defers only routine battery monitoring for at most 30 seconds
of running kernel time and holds the device awake. A completed non-cancelled
effect-frame transfer plus fresh audio decode work with an active voice releases
the deferral and requests a real sample through the unchanged battery policy.
Timeout, shell departure or other loss of eligibility also releases it and forces
a sample. PMIC interrupts remain live and cancel the test before their normal
snapshot/policy work. No voltage result, shutdown threshold or shipment gate is
overridden. Debugger halts freeze the timeout, so never leave it halted at low
voltage. Routine monitoring is normal unless explicitly armed.

Only one arm attempt is accepted per reset. To cancel while powered:
`set var g_ps_battery_effect_test.request = 2`, then resume. If protection shuts
down before playback begins, or the window expires, it is not an overlap pass.
Restore 3.8 V and reset before retrying. Reasons are IDLE=0, OVERLAP=1, TIMEOUT=2,
CANCELLED=3, REJECTED=4, PMIC=5. Counters establish software work, not audible
output or physical power removal. Do not use debugger-connected current as a
precision low-power measurement.

This firmware uses 725,680 bytes of main RAM (60,752 spare), plus 15,480/16,384
bytes of SRAM4. The one-shot and its frame counter add 48 bytes of main RAM.

## Bench Result: 2026-09-29

- The user lowered the isolated source to 3.2 V and pressed A, then reported
  immediate shipment-mode shutdown.
- The user believes they saw the invert and heard audio start before shutdown.
  Record active-playback interruption as provisionally observed, not a definitive
  measured overlap result. No retained release-reason record or synchronized
  audio/video/current capture was supplied to exclude an independent PMIC path.
- After restoring 3.8 V, the user confirmed normal operation again.
- Conclusion: reported low-voltage shutdown and recovery passed this bench check;
  exact overlap timing, shutdown current and complete discharge protection are
  not established by this result. No immediate repeat is required.
- The helper now uses native GDB conditionals, not Python (the bundled ARM GDB
  lacks Python). It refuses shell-suspended operation and reports actual
  package/page/lifecycle values. No refusal writes an arm request.

Next work should return to the readable pet integration. Callable flowcharts
already have public support (API 61). Fixed-cadence periodic timers remain a
separate future increment; do not reinterpret existing restart actions as that
mode. Keep power/performance investigations driven by observed regressions or
meaningful expected savings, not by small speculative gains.
