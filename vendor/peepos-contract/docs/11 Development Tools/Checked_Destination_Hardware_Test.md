# Checked destinations: playable hardware qualification

Status: fixture exported on 2026-11-30; Menu/shell movement resume and return to
STOP2 are **hardware confirmed** by the user after the firmware correction.
The pre-existing preview Menu/Enemy-animation timer regression is corrected.
Packaged-worker qualification passes. Physical testing found a separate firmware
Menu-resume failure during a slide; the correction below passed the user's retest.
Successful software qualification is not a hardware acceptance result.

## Fixture and controls

Build a fresh, separate project with:

```powershell
Set-Location C:\Peepshow\PeepOS
python -B tools/authoring/author_checked_destination.py --output build/checked-destination-new
```

Current candidate:
- Project: `build/checked-destination-hardware-ready/checked_destination.peepproj`
- Egg: `build/checked-destination-hardware-ready/checked_destination.egg`
- Build record: `build/checked-destination-hardware-ready/build.json`
- Matching firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`

The 75,232-byte egg SHA-256 is
`a12cdfa08372ab2273d76de2004af3f9118f5cfb511cc02a54a8cc45ef0eac71`.
This is a worktree candidate using API165/RSP1 v15 and receipt compatibility 27.
Install the new egg after flashing the matching firmware. No automatic receipt
revalidation is assumed. The canonical dungeon and existing examples are unchanged.

Play the familiar eight-way adventure. **L selects STEP; R selects SLIDE**;
the HUD displays the selected mode. A interacts/attacks and B opens the pausing
Menu. Short START opens/resumes the OS shell. Weapon selection remains available
through Equipment in the Menu. SLIDE starts selected, with 500 ms Player slides
and 250 ms Enemy slides. This is neutral-rearmed grid movement, not held-input play.
For this movement fixture, diagonal sword swings reuse cardinal artwork, as the
Player artwork already does. Sword attachment and targeting remain eight-way;
the existing coordinated attack lifecycle is retained.

Every successful Player movement captures the Facing-relative destination, changes
Facing to the opposite direction, consumes the original capture and restores the
requested Facing in the same response. This must still move in the direction
pressed. LEFT exercises a returned flow value and writable instant/Animated Move
consumers; the other directions consume directly. Shared Enemies consume through
a writable reusable flow with independent state and arrival. This selection keeps
the existing 128 installed-route bound; no production capacity was increased.

## Natural gameplay acceptance

- Try STEP and SLIDE while exploring. Both must move in the requested direction;
  Slide must visibly travel and return to normal animation without snapping.
- Walls and blocked diagonal corners stop both modes. Blocked attempts do not
  spend a turn. Pickups and Enemy turns occur on arrival for a slide.
- Enemies slide independently. Extra movement during a Player slide must not
  become a delayed extra step. Release the stick between deliberate moves.
- Open/close the Menu and shell during Player and Enemy movement. Resume the
  remaining motion once, with no extra turn or package error.
- At rest, confirm return to low-current STOP2. Software receipt/test completion
  does not prove optical transfer or physical STOP2.

No pixel-position measurements or prescribed debugger choreography are required.
If PKG ERROR occurs, preserve the matching-ELF `__fw0_pkg_failure_snapshot.gdb`
evidence before resetting.

## Software findings and limits

The public builder exercises undo/redo and Save/fresh reopen. All seven playable
preview tests and the original Animated Move Enemy/Menu regression pass (eight
tests, 60.234 seconds). Thirty-three Prefab, Scene, random-delay and calendar
timer tests also pass. A dedicated regression verifies that an earlier copied
movement deadline cannot suppress a later genuine Prefab timer.
The fixture was rebuilt from empty after the correction and produced the same
egg bytes as the ARM-qualified candidate.

The actual Edge/Pyodide API165 worker passed 14 cases, including both enemies
sliding through Menu and nested shell suspension, exact remaining duration,
one arrival each, no replay, fresh-worker archive reopen and byte-identical native
and browser egg compilation. All dependency requests stayed local.
Evidence: `build/browser-checked-api165-menu-fixed.checked-destinations.json`.
Candidate archive: `build/browser-checked-api165-menu-fixed.zip`, SHA-256
`3fcce40d8439bd2c426ec4bc12ee82b9e09498f70a5bd29314d3d050e5c7491f`.
This is an uncommitted-worktree qualification candidate, not a published release
or pinned contract revision. Android and physical HW6 testing are not established
by this desktop browser result.

The first version required 66,696 bytes in the real 65,536-byte Cortex-M33 Scene
arena and was correctly refused. The fixture now shares cardinal sword clips to
reduce its presentation storage. The revised, matching egg passed actual ARM
preparation with **62,688 / 65,536 bytes**, leaving **2,848 bytes**. Graphics consume
14,032 bytes; all four instances and the 8,784-byte Menu were prepared. The
98.869-second finite test run passed, including the unchanged production limit.
Evidence: `build/checked-destination-hardware-ready/arm-budget.json` (same egg hash).
This is limited remaining Scene headroom, not completion of the broader RAM work.
The desktop inspection uses a test-only larger
arena for 64-bit pointer overhead; that is never evidence that an egg fits HW6.
`test_checked_destination_device` separately executes the actual ARM preparation
code and requires the fixture to fit the unchanged production arena. This is
Scene preparation coverage, not Display, event-playback or STOP2 qualification.

Original failure sequence: after Player arrival and 125 ms of Enemy movement, both Enemy
flights have `elapsed=125`, `received=False`. Opening B makes the Menu visible;
the Scene correctly reports both flights paused. Its next timer nevertheless
becomes `(125, 64551, ('instance_timer', 1, -1001, ('animated_move',)))`.
`InstancePreviewContext.next_timer` previously asked each private behavior player's
general scheduler for a timer and wrapped its copied movement deadline as a Prefab
timer. Dispatch then asked the paused Scene to take a movement receipt that did
not exist. The original Animated Move fixture reproduced the same failure.

Implemented correction: private behavior players enumerate actual timer bindings
separately from Scene-owned presentation completion deadlines. The Scene scheduler
still combines its completion roots and timers with the existing ordering rule.
This does not drop the earliest synthetic deadline after selection, which would
hide legitimate later timers. No firmware or package encoding change was needed.

Firmware build is up to date. The finite Runtime stack check passed:
3,856 bytes including reserve, 2,288 bytes remaining in the configured 6,144-byte
stack. That is a scoped software bound, not total hardware stack instrumentation.
The rebuilt ELF SHA-256 is
`49f91182356e23ef4092a8e1eeae855bf799adba41e767aaceec4e4e56b5039d`.

## Firmware Menu-resume correction (2026-11-30)

On hardware, opening B during a Player slide succeeded, but closing the Menu
failed at output admission. At tick 883 the retained frame failure was stage 5
(output begin), and admission reason 8 reported a live effect with four steps
and a 250 ms quantum. Asset loading had completed successfully. Display requires
a live effect to contain one frame with zero quantum; this guard was correct.

`MoveProjection` previously rebuilt non-initial movement samples as live pictures,
but left initial/resume preparation as an ordinary waiting loop while marking it
as transient work. It now rebuilds a running slide's resume picture using the
captured initial world, before projecting interpolated actor/camera positions.
The world reservation and final identity checks remain in place. Frozen Menu
snapshots retain their visibility masks. No movement elapsed time, arrival,
animation clock, package encoding or receipt compatibility change is made.

The installed public Animated Move regression now interrupts both the Player at
250 ms and both Enemies at 125 ms, using Menu, shell over Menu and direct shell
resume with real looping artwork. It checks retained motion and animation time;
the existing remainder checks intermediate pictures, final-receipt-before-arrival
ordering and independent Enemy completion. Before the fix this test failed the
live-program shape assertion in native output admission.

Final native public-playback qualification passed all six modes (input clock
debt, uninterrupted delayed receipts, and the new Menu/shell scenario, each
through cold inspection and retained receipts) in 108.903 seconds. Evidence:
`build/animated-move-menu-resume-public-final.log`. Installed movement storage,
receipt/refusal/completion and authored projectile playback tests also passed;
the focused animation timeline/camera/receipt test passed separately. Firmware
build and the Runtime stack check passed with the unchanged 3,856-byte scoped
bound including reserve. The user subsequently confirmed movement resumes after
Menu/shell and the device returns to STOP2.

The older `test_authored_animated_move_installed_dispatch` acceptance-marker
failure also persists: its native acceptance branch is restricted to response
format v8. This is one of the separately reproduced baseline failures recorded
in the checked-destination plan, not a passing qualification result. The new
regression uses the public playable fixture and does not depend on that branch.

Hardware retest (2026-11-30): the user reports "working as expected", movement
resuming after Menu/shell, and return to STOP2. This closes the reported resume
failure. It does not independently qualify every checked-destination edge case
or change the separately documented baseline test limitations. The egg is unchanged.
