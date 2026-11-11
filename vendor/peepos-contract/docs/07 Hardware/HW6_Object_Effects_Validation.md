# HW6 Object Effects Validation

Status: user confirmed steady invert/shake cadence, replacement in both directions,
and no effect carry-over after scene exit, 2026-09-28. The ten-second bench also
confirmed continuation after shell pause/resume. Ten-second effects ensure shell entry does not consume
the entire test duration; the authored step remains 120 ms.

API 66 enables development-restricted normal public export. The public service
build matches the ten-second internal artifact byte-for-byte; separate Studio
artifact hardware validation and broader stress tests remain pending.

## Cadence Investigation

User observed both modifiers working, with uneven/pulsing inversion intervals.
The post-effect snapshot showed host status=0, producer IDLE, owns-output=0,
15 accepted/delivered inputs, five completion roots and event fault=0. The final
timeline was 3000/3000 ms with step=120 ms, state=IDLE. This proves completed
software work, not evenly spaced visible frames or measured current.

Follow-up observation: RUNNING/DONE text alternates during both invert and shake,
sometimes after only two visible frames. Code inspection found that ordinary
waiting-animation service did not exclude the effect output lease. Clearing the
renderer waiting-visual flags left its selected animation pointer available to
the ordinary frame-copy path. That path could overwrite effect frames with stale
scene content. The effect duration itself is independent of sprite frame count.

The firmware now excludes ordinary animation eligibility, periodic service and
its queue-wait deadline while the effect owns output. The effect producer still
advances and composes the base clip. Ordinary playback becomes eligible only
after the existing restoration receipt releases ownership. Native tests cover
exclusion between frames, restoration, failed delivery and eligibility after
release; source checks cover service/deadline guards. The user confirmed the
three-second effects now run once at a fixed cadence, without the label flicker.

Delayed frame delivery followed by current-phase sampling can separately skip
inversion phases. The capture below remains available if cadence is uneven after
the ownership correction. No clock policy, authored cadence or duration changed.

The instrumented Debug build retains one effect session in
`g_ps_effect_trace`: 64 fixed rows, no ring wrap, no continuous output. Runtime
records scene time, previous visual deadline, effect elapsed time and sampled
phase. Display records claim, clock-ready, raster-done, transfer-done and
clock-release boundaries; Runtime records receipt consumption. HCLK is sampled
after clock grant, not continuously. Later effects cannot overwrite a completed
capture unless explicitly rearmed. A replacement, yield, fault, stopped session
or full buffer ends the capture with a distinct reason, not a successful verdict.
The ten-second bench can exceed 64 rows: FULL is expected in that case. This
short diagnostic capture is not required for the shell pause/resume check.

Flash the instrumented firmware; the installed egg does not need reinstalling.
In the effects scene with no effect running, halt and run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_object_effect_trace_enable.gdb
continue
```

Press A once, let EFFECT DONE appear, then halt and run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_object_effect_trace_prints.gdb
```

Do not halt or provide other input during the effect. Helpers do not change clock,
STOP2/debug policy or TraceX. Arming is refused while the producer is not idle.
Resolution is 10 ms at 100 Hz; intervals include scheduling and instrumentation.
Transfer completion is a driver/DMA observation, not an optical timestamp. A row
with zero modifiers is the clean final frame; its phase is not a visible inversion.
Phase jumps are meaningful only for the captured object/generation, with one
modifier and no intervening author edits.

Capture storage adds 5,688 bytes. Instrumented Debug RAM is 725,632 bytes used,
60,800 spare; SRAM4 remains 15,480/16,384. Instrumentation itself does not change
playback policy; the ownership correction above intentionally excludes stale
ordinary draws during effects.

## Artifact

Generator: `tools/authoring/build_object_effect_fixture.py`.
Input artwork: pinned `build/studio_pet_machine_bench/pet.peepproj`.
Output: `build/object_effect_bench_10s/object_effects.egg`, 16,772 bytes.
SHA-256: `f3e1f0631c13a0113b25343c0f2f2b5fb3a8715bcc47825f8cf190eab95c2828`.
The embedded installer payload contains this same egg. No Studio source is edited.
The earlier three-second artifact remains in `build/object_effect_bench/` with
SHA-256 `15440800d65df45251b16424e3c4c304b296446ae1ab0c126f942d68e306f77e`.

To regenerate, choose a fresh output directory; the generator refuses to overwrite
an existing source project:

```powershell
python tools/authoring/build_object_effect_fixture.py --output-dir build/object_effect_bench_new --embed-c firmware/peepshow_hw6_fw0/Core/Src/ps_embedded_egg_autogen.c
cmake --build firmware/peepshow_hw6_fw0/build/Debug
```

Flash the Debug firmware through the existing workflow. Pause the old game into
shell before halting GDB, then run:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_package_persistent_install_enable.gdb
continue
```

Wait for `INSTALLED / A PLAY`, then press A. The new scene shows the large pet,
READY, and labelled controls. If installation fails, use the existing
`__fw0_package_persistent_install_prints.gdb`; do not force a runtime launch.

## What To Check

These are independent checks, not a timed button sequence. Watch without halting.

| Control | Expected result | Purpose |
| --- | --- | --- |
| A | Pet inverts for about ten seconds, then EFFECT DONE | Finite modifier and completion |
| B | Pet shakes for about ten seconds, then EFFECT DONE | Position modifier and clean restoration |
| A or B during an effect | Replaces it with the newly selected ten-second effect | Single effect per object; no old completion |
| L during an effect | Moves the pet right; effect keeps running | Normal input remains live |
| R during an effect | LEFT SCENE; B returns to READY | Scene exit cancels, no delayed old completion |
| HOLD START during an effect | Shell appears; Resume continues remaining effect | Pause preserves, rather than restarts, effect time |

For the remaining shell check, start either effect and hold START. Leave the
shell open for more than ten seconds, then Resume. The unfinished effect should
continue and finish once, not have expired in shell or restart a full ten seconds.
No debugger capture or exact button timing is required.

Base blinking continues underneath the modifier. After completion, neither invert
nor shake remains stuck on the sprite. With PPK2, expect awake operation during
the effect and ordinary low-power animation residency afterward. Debugger attachment
and debug-in-low-power configuration must be recorded for current measurements.

Optional inspection after observing, not during playback:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_object_effect_prints.gdb
```

Counters prove software execution only. Pixels and current require observation.
Power-driven quiescence, error recovery and broader concurrent-effect stress remain
separate follow-up checks; API 66 admission is development-restricted, not shipping.

## Automated Evidence

API 66: 126 targeted authoring, discovery, export, flowchart and native package
tests pass. Normal public effect export is byte-identical to the internal bench;
eight-target source/package bounds and effect-free artifact identity are covered.
No firmware changes or new hardware run were needed for this backend increment.

Earlier implementation checkpoint:

Debug build, 53 targeted tests and `git diff --check` pass for this checkpoint.

Native tests use the encoded egg with production parsing, host, event, transaction,
producer and lease code; hardware receipts are controlled stubs. They exercise both
effects, replacement, movement, completion, shell lifecycle and fresh scene return.
Other tests cover scene-activation effect starts, malformed records in host/native
readers and unchanged legacy egg bytes. Public export rejection remains covered.

Debug RAM: 719,944 bytes used, 66,488 bytes spare; SRAM4: 15,480/16,384.
This checkpoint adds 1,280 bytes for decoded definitions, not additional frame buffers.
