# API141 joystick profile hardware qualification

Status: operator hardware acceptance completed on 2026-11-15 for these fixtures. Existing dungeon,
combat and pet sources are unchanged. Continuous analog gameplay and diagonal
collision are outside this test.

## Artifacts

Eggs built on 2026-11-14 from commit `e3d875569dee469cb174597b41880c3faf17dbdd`.
Firmware rebuilt from `3a3ef1d2f6ded18e74d6646a818d0df00d0bc15d` plus the
pending stack correction and eight-way settling changes.

- Firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`
- Four-way egg: `build/input-profile-hardware/input_four_way.egg` (5,680 bytes)
- Eight-way egg: `build/input-profile-hardware/input_eight_way.egg` (7,340 bytes)
- Exact SHA-256 values and build provenance: `build/input-profile-hardware/build-provenance.json`
- Public preview qualification: `build/input-profile-hardware/acceptance.json`

Flash the rebuilt firmware first. Then copy/install the four-way egg through
Package Install and select Play. Replacing an egg requires Package Install;
flashing firmware alone does not replace the installed package. Reuse the same
firmware for the eight-way egg. Use the matching ELF for debugger symbols.

The Debug build succeeded: RAM 779,880 bytes, ROM 1,157,120 bytes, SRAM4 15,480
bytes. The pre-existing main.c difference is one leading whitespace character
before PS_BootMark; it was left untouched and recorded. No other unrelated
working-tree changes were used as firmware source changes.

## What the fixture does

The screen says INPUT 4 WAY or INPUT 8 WAY, shows a gesture count and the last
accepted direction. READY is the initial label. A resets only the count; it does
not reset direction. B opens a two-page Pause Menu. There is a stationary 4x4 map
marker; it is not a player and never moves. No gameplay timers or animations run.

The source is constructed from project.create by
`tools/authoring/author_joystick_qualification.py`, using public map, asset,
entity, object, State, input, response, variable, profile and menu commands.
Its command journal is saved as construction.json in each generated .peepproj.
The blank map and stationary sprite exercise the supported terminal-order
installed map path; this is not non-map export qualification. The generated
projects are isolated build artifacts, not modifications of the dungeon.

Reproduce in a new output directory (existing projects are not overwritten):

```powershell
Set-Location C:\Peepshow\PeepOS
$env:PYTHONPATH = 'tools/authoring'
python -B tools/authoring/author_joystick_qualification.py --output build/input-profile-hardware-new
```

## Operator checks

1. Launch with the joystick neutral. Wait for low-current STOP2. Move right once:
   RIGHT and count 1 should appear. Release fully. Repeat each cardinal and verify
   exactly one increment each time, including wakes after several seconds idle.
2. Hold a direction for two seconds. The count must increment only once. Sweep
   to another direction without returning neutral: no extra increment. Return
   fully neutral, then move again: exactly one new increment.
3. Four-way egg: diagonal deflections resolve to one cardinal, not two events.
   Equal-axis boundaries may choose the calibrated dominant cardinal; do not
   require a particular tie direction. Shallow deflection outside the deadzone
   still produces at most one gesture, not a speed or repeat change.
4. Install the eight-way egg. Make deliberate NW, NE, SW and SE gestures from
   neutral. The corresponding named direction must appear with one increment.
   Repeat the hold/sweep/neutral and idle-wake checks. A physical sweep crossing
   a cardinal first may latch that first direction: use a direct diagonal motion.
5. B opens Input paused. Navigate Focus test and Resume, use A to enter the
   submenu, and B to return one level. B at root closes. Gameplay count/direction
   must remain unchanged throughout navigation. Hold the stick while closing:
   no gameplay gesture until neutral followed by a new movement. Then expect one.
6. Enter the system shell while the in-game menu is open, using the normal
   system control. Resume must return to that menu. Repeat shell/resume directly
   from gameplay. Held controls must not leak to the returning recipient.
7. Verify low-current STOP2 after releasing controls in gameplay and the menu.
   The visible counter proves an authored response ran. Waking or a scheduled
   thread alone does not prove it. PPK2 establishes physical sleep separately.
8. Reinstall your unchanged dungeon egg and verify movement, chest/door, pause
   menu, shell/resume and STOP2 still behave as before with this firmware.

Report which egg, direction, count before/after, hold/neutral sequence, and
whether the failure occurs from sleep or already awake. Do not infer physical
sleep from the display or a software receipt.

## Failure evidence

If it fails, pause once and preserve the first failure. These existing helpers
and the actual bridge symbol are read-only; no firmware function calls:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pkg_failure_snapshot.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pause_menu_snapshot.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_stop2_failure_snapshot.gdb
p 'ps_hw6_rtos_probe.c'::ps_joystick_stream
```

A debugger halt changes elapsed timing; do not count that run as latency or
power qualification. No debugger low-power or clock policy changes are required.

## Automated evidence

Public service checks cover construction, undo/redo, save/reopen, both exports,
all eight sample vectors, held/switch suppression, counter and State results,
and fresh-neutral rearming after menu return. A native regression additionally
runs these exact generated eggs through real firmware package inspection.
Physical calibration, wake direction, focus lifecycle and STOP2 remain operator
checks. No new browser artifact has been published by this task.

## Boot stack regression correction (2026-11-14)

The first operator run faulted at the boot logo, before installing either fixture.
The current-boot record had CFSR=0x100000 (STKOF), HFSR=0x40000000 and no valid
exception frame. Matching-ELF disassembly placed the fault on the 184-byte stack
reservation in _tx_thread_system_suspend, called by joystick startup stabilization.

The new wake window had added 288 automatic bytes to the ordinary poll path even
when the opt-in profile was unused. The corrected window has fixed static storage
inside the shared probe routine. Its only current callers are the Input thread's
ordinary and wake paths; they run serially. The invocation-local count starts at
zero and only populated entries are published. No heap, new queue, driver, stack
allocation, timing, power policy or sampling-order change was introduced.

The Debug ARM regression compiles the actual sources with compile_commands.json
and fresh -fstack-usage output. The diagnosed chain totals 1,328 bytes, versus
1,616 with the old automatic window, against the 1,536-byte Input stack. It also
requires 128 bytes of context allowance. ThreadX entries marked by GCC as ignoring
inline assembly are included, with that explicit allowance; this is a regression
check for the identified chain, not a complete interrupt/call-graph stack proof.
Physical startup subsequently passed on target; exhaustive stack headroom is not established. The debugger
thread-panel usage reading did not establish peak usage at the failing instruction.

Seven adapter/stream/gesture/polling tests and the ARM budget regression pass.
The Debug firmware was rebuilt; both egg bytes remain unchanged. Reflash the ELF,
then resume the checklist above. Artifact hashes were refreshed in build-provenance.json.

## Eight-way settling retest (2026-11-14)

The operator confirmed four-way operation, A count reset, menu/shell resume without
extra gestures and return to STOP2 after the boot fix. Eight-way qualification then
exposed premature cardinal commitment: accepted Right (970,-138), while the later
held sample correctly reported Up-right (659,-656). These observations do not
establish the initial travel time.

The new firmware adds a fixed 100 ms selection window only for opt-in eight-way
input. Short taps commit the last candidate on release. Retest all diagonals from
neutral both awake and after STOP2, cardinal taps, held sweeps (one count only),
menu/shell interruptions and return to STOP2. Recheck the four-way egg for unchanged
response. Neither egg needs rebuilding/reinstalling if already installed. Reflash
firmware and reload the matching debugger ELF. This intermediate build was superseded by the angular correction and the final
operator acceptance below.

Native tests cover cardinal-to-diagonal refinement, deadline non-extension, short
release, held suppression, focus cancellation, acquisition failure, wake-to-awake
continuity, tick wrap, FIFO consumption and unchanged immediate four-way selection.

## Angular selection follow-up

The operator reported improvement but unreliable diagonals after settling. A held
Up-left sample (-680,-450) was recognised, but the accepted near-identical sample
(-675,-441) was Left. This isolates sensitivity to independent axis thresholds.
The next firmware retains the activation gate and 100 ms window but selects an
angular sector for opt-in eight-way gestures. Native regressions require both
reported vectors to classify Up-left and retain Left for the four-way path.
Reflash only; the eggs are unchanged. Repeat all four diagonals, cardinal taps,
neutral rearming, held sweeps, menu/shell handover and physical STOP2 checks.

## Final operator acceptance (2026-11-15)

On the angular-selection firmware, the operator reported diagonals much more
reliable, successful menu and shell resume, no extra gestures, and return to STOP2.
The four-way egg was then retested on the same firmware and worked as expected.
A count reset had also passed during fixture testing. This accepts the exercised
four/eight-way fixtures; it is not a population-wide calibration study, quantified
input-latency measurement or a fresh regression of the full dungeon.

Qualified ELF SHA-256:
`31d3031a2518a042d3fc050ffe516839adf635703485508b4293cf5c7be5f521`.
Four-way egg SHA-256:
`e8570cc81a7163134fb5e78e64da06eddc8c0945029738c46882f09df9fa2ecb`.
Eight-way egg SHA-256:
`174bc81efff76400eeeb005b56db60e588c411259b665baaf80a28168687701f`.
Ten targeted native/input/focus/stack regression tests and the Debug build passed.
No new browser runtime artifact was published.

## API142 diagonal map movement — operator accepted

This is a separate movement fixture; the input eggs and canonical dungeon are
unchanged. See [[Diagonal_Checked_Destinations]] for the source/runtime contract.
Build with `python -B tools/authoring/author_diagonal_qualification.py --output build/diagonal-hardware`
into a new output directory. The generator uses public operations, checks undo/redo
and save/reopen, exports, and exercises fourteen public preview inputs.

Current generated egg: `build/diagonal-hardware/diagonal.egg` (8868 bytes), SHA-256
`5f16bdd24165c3a3b0e324f6e1af97b21a4d94930a3bd04288138fa43a556712`.
Firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`.
SHA-256: `23f8bc1d04969579eab1e2089ea6264e301aa19f1e647443cba1afc9b87b3aa5`.
This build produces the ELF; no `.bin` artifact is supplied.
Reflash firmware **and** install the new egg. Reload matching debugger symbols.

Player starts at cell (2,2), a black wall is at (2,1), and a solid actor at (3,2).
Coordinates are zero-based. At spawn:

- Up and Right are blocked directly.
- Up-left is blocked by the wall side cell.
- Down-right is blocked by the solid actor side cell.
- Up-right is blocked by both side cells despite an empty diagonal destination.
- Down-left moves to (1,3); Up-right can then return to (2,2).
- Left to (1,2), then Up-left to (0,1), then Up to (0,0) are clear.
- Attempts beyond the map edge stay put. No partial-axis movement is allowed.

Only accepted moves advance the counter and direction label. The label intentionally
stays at its last accepted movement on a blocked input. A resets the counter, not
the player position. B opens the ordinary test Pause Menu. Release between gestures;
holding or sweeping must not add extra moves. Check menu/shell interruption and resume,
then physical return to STOP2 both after clear and blocked gestures. Retest the
previous four-way egg and the unchanged dungeon for regressions. Operator acceptance on 2026-11-15: all requested checks passed; diagonals and corner blocking work, menu/shell resume work, and the unit returns to STOP2. This accepts the ordinary-movement fixture. Shared-behavior diagonal movement remains native-tested; no separate hardware claim or measured latency is made.

The build includes a pre-existing whitespace-only main.c edit; unrelated diagnostic
and trace work is not part of this feature. No power policy, clock or input sampling
changes were made for diagonal map movement.
