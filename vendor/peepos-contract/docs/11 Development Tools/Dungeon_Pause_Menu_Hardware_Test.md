# Canonical dungeon Pause Menu hardware test

Current acceptance, API112 / 2026-11-04: the supported public authored dungeon and
mixed White/Black map fixture have passed operator hardware checks. See
[[Authored_Dungeon_Hardware_Acceptance]] for current artifact identities and
[[Studio_Authored_Map_Export]] for the public build and exact supported subset.

The dated build/test records below preserve investigation history, including
obsolete Scene-budget refusals and pending-test instructions. They describe their
named checkpoints, not current blockers or current firmware/egg identities.
Use their diagnostics when relevant; do not install an old artifact merely because
it appears later in this log. Reference acceptance does not prove the 250 ms target.

## Scene asset reuse and combined sprite reads (2026-11-03, hardware run passed)

After descriptor batching, the user's transition sequence 4 reached Scene 2 in
206 ticks (2.06 s), down from 245. Metadata fell from 97 to 57 ticks; descriptor
requests fell from 53 to 14 for the same 848 bytes. Preflight still took 112 ticks.
Its detailed record accounts for 110 ticks: terrain 4, projection 2, viewport 52,
background/park 3, sprite/text 49. These are phase durations including scheduling
and owner work, not measurements of flash transfer alone. The user reports the
same cost on restart. Both rooms use identical map artwork.

The tested build includes two changes:

- A Runtime-owned immutable package-byte cache survives Scene retirement while
  the verified source remains pinned. Tile/block/sprite bytes can be copied into
  freshly prepared Scene buffers without another Storage request. Mutable Scene
  state, collision admission, projection and presentation still rebuild. The
  old graphics allocation is not retained: preparation can use it as scratch.
- Adjacent sprite pixel/mask planes are read as one stream, split only at the
  existing reader-window limit. Nonadjacent planes keep their separate reads.

Export additionally shares byte-identical map, tileset and terrain banks between
rooms. Identical map bytes with a different tileset interpretation do not share.
No Scene logic, entity state or authored menu content is merged or changed.
The new egg is **86,052 bytes**, previously 102,448; reinstall is required to use
the shared bank references. There is no package-format or receipt-version change.

The cache is 16,384 bytes with 128 bounded FIFO records. Eviction can still cause
rereads; this is not a promise that a whole package remains resident. Failed and
cancelled reads do not populate it. New package/source leases begin cold. The
allocation does not reduce either 64 KiB Scene or Display budget.

Final Debug build: main RAM **779,064 / 786,432 bytes** (7,368 unallocated), ROM
**1,112,232 bytes**, SRAM4 **15,480 bytes**. Main RAM increased by 18,056 bytes
including cache bookkeeping and parent controls. Existing fixed thread stacks
are included in linked RAM; this number is not a stack high-water measurement.
ELF SHA-256:
`c82233fe1867a3bb651c4982aa480d35287c05bd61eeec3ee0bbe2cf96185d9f`.
Egg SHA-256:
`8fefa7673bab67676f47109e35ed9aa3da56d6d5a2b649a6fec68cc5a84b8eef`.
Build provenance is `a4b6658` plus the pending descriptor/preflight, cadence and
asset-reuse changes. The pre-existing `main.c` indentation-only change is also
in the working tree used for this build; it adds no behavior.

Software validation covers real read-broker ownership, cold/warm/subrange hits,
Scene-buffer overwrite, independent viewport/frame-cache rebuilding, eviction,
new leases/packages, failed/cancelled reads and combined-plane cancellation.
Full host restart/cancellation and two-room execution tests pass. Current-source
native inspection and emulated Cortex-M33 preparation pass for both rooms: each
requires **61,048 / 65,536 Scene bytes**, including 7,712 graphics bytes and 8,728
menu bytes; initial camera is `(0,64)`. This is software admission evidence only.

The old frozen-reference `test_dungeon_menu_budget` still expects a target
capacity refusal at `native_dungeon_menu_budget.c:473`. It fails identically
with the committed exporter, package reader, sprite loader and cadence code:
the old fixture now needs 62,844 bytes and fits. That obsolete refusal expectation
is not counted as a pass. The current-source test above is the relevant fit
check. No new hardware result is inferred from either test.

Hardware result: transition sequence 3 reached destination Scene 2 successfully
in **171 ticks (1.71 s)**, versus 206 after descriptor batching and 245 originally.
The departing activation is 4; load and preflight both identify Scene 2,
activation 5. Transition phases are retirement 5, metadata 57, preflight/host
publication 79, and playback preparation 30 ticks. The detailed preflight record
accounts for 77 ticks: terrain 4, projection 2, viewport 40, background/park 3,
and sprite/text 28. Compared with the preceding capture, viewport preparation
fell from 52 to 40 ticks and sprite/text preparation from 49 to 28. Total latency
fell by 350 ms (17%), or 740 ms (30%) against the original baseline. These remain
software-ready timings, not optical transfer or CPU-only measurements.

Live package counters at capture were 276 hits, 197 misses, 46,848 hit bytes,
30,960 stored bytes and 90 evictions with the 16,384-byte/128-entry cache. They
demonstrate actual asset-byte reuse without Storage requests, but cover the
package session and cannot be attributed solely to this transition.

The user reports improved responsiveness and confirms restart, menu, shell and
physical STOP2 checks pass. No further PKG ERROR has appeared so far. This is
the accepted commit checkpoint for the combined cadence, descriptor/preflight
and asset-reuse work; the intermittent failure remains under observation.
The following steps are retained for reproducing these checks.

Flash `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`, reload matching
symbols, then install `build/authored_dungeon/authored_dungeon.egg` through Package
Install. Capture after initial playback has settled, then after caught-B restart
and after a door transition:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_map_transition_timing.gdb
```

Save each capture before the next restart/transition replaces it. Repeat a
restart in the same room. Compare viewport and sprite/text preflight durations,
total transition ticks, and cache hits/misses/bytes/evictions. Cache counters are
live package totals; intervening gameplay or the wake used for debugger access
can add work. Hits prove bytes were copied without Storage submission, not that
a display frame completed. Metadata and mutable Scene preparation still perform
their normal work. Do not halt during the measured transition.

Check correct spawn camera, reset chest/patrol state, package inventory retention,
menu Apply/Cancel, restart during loss audio/effects, shell Resume and physical
STOP2. The pending cadence fix remains under intermittent-error observation.
No latency improvement or hardware acceptance is claimed by the build alone.

## Frame-preserving cadence alignment (2026-11-03, hardware run passed)

The ordinary-movement failure retained at tick 1452/1453 rejected output timeline
conversion: eight steps at a 125 ms quantum, with no output publication. At the
100 Hz tick rate, that quantum requires 12.5 ticks. The existing candidate builder
only aligned phases after a sequence-capacity refusal, so this fitting eight-step
case bypassed alignment. A native offset sweep reproduced the same refusal at
125 ms between two four-frame, 250 ms clips.

Candidate preparation now preserves the authored duration GCD as its cadence.
If phase offsets would subdivide it, one bounded recompile aligns future edges
to the first visible repeating clip's existing grid. Each selected frame is
preserved; clips are not reset to frame one. Already aligned updates, hidden,
offscreen and suspended clips retain their origins. The immediate transfer and
fixed following-frame preparation budget are unchanged. This corrects schedule
construction; it does not establish that every future package error has the same
cause or that packing always meets its deadline.

Native coverage sweeps all 250 offsets at four sample times, verifies the selected
frame and each subsequent 250 ms edge, checks repeated updates for phase drift,
and retains raw rejection of unsupported 125 ms hardware schedules. Additional
coverage checks unequal authored durations, hidden/offscreen/suspended content,
live one-frame admission and source-bank isolation. Hardware acceptance is still
required; a native timing conversion is not an optical or STOP2 measurement.

Validation: all ten object-waiting tests and nine separate machine-presentation
integration tests pass, including playback/startup, selective suspension, scope
transition, modal coordinator and host-menu binding. The combined
`test_real_object_bank_and_machine_transactions` case still fails waiting for a
read at `native_effect_player_media_cases.inc:277` (`i < 100U`). Recompiling that
same case with the previous scheduler from `a4b6658` produces the identical
failure. It is unresolved and is not counted as a passing regression.

Debug build from `a4b6658` plus this fix and the pending descriptor/preflight work:
RAM **761,008 bytes**, ROM **1,110,224 bytes**, SRAM4 **15,480 bytes**. This cadence
change adds no static RAM. ELF SHA-256:
`4d474eed3f80e38c381fa4deb4dd637cfa950147b63324af0f4a4ca8bdf3aa3b`.
The installed egg remains 102,448 bytes, SHA-256
`a8862e50a6f831d9617d3ac658d32ccbffb81a3b1bd3878952c0cdfbc271a107`.

Initial hardware observation: the user reports normal operation after flashing.
Because the original failure was intermittent, this is not confirmation that it
is eliminated. The subsequent combined-build checks above passed without a
recurrence, and the user approved this checkpoint. Continue observing the
intermittent failure during ordinary use.

Flash the rebuilt Debug ELF and reload its matching symbols. Keep the installed
authored dungeon egg. Repeat ordinary movement and direction changes with the
player and patrols onscreen, then pickups, menu open/close, loss/restart and shell
resume. Check visible animation continuity and physical STOP2. If PKG ERROR
recurs, save `__fw0_pkg_failure_snapshot.gdb` before relaunching. After gameplay
passes, continue the room/restart timing capture below; descriptor batching and
preflight timing remain in this same build; their later measurement is recorded
in the asset-reuse section above.

## Scene reload descriptor batching (2026-11-03, measured above)

Room transition sequence 2 reached Scene 2 successfully in 245 ticks (2.45 s):
5 retirement, 97 metadata load, 112 output preflight/publication and 31 playback
preparation. Both rooms currently reuse the Room 1 banner artwork; this is not
evidence that the transition returned to Room 1. Artwork is unchanged.

The load record requested 53 individual 16-byte tileset descriptors (848 bytes).
Metadata now batches up to four descriptors through its existing 64-byte scratch.
For this bank and a parent read limit of at least 64 bytes, that is 14 requests.
Every descriptor and exact payload coverage is still validated. Smaller read
limits split a batch; cancellation retains its destination until the read owner
settles. No new Scene/graphics storage or package format is introduced.

`__fw0_map_transition_timing.gdb` also prints `g_ps_map_preflight_timing`.
Its scene and activation must match the load record: it is the latest accepted
entry, including initial launch, and survives ordinary inputs and Scene cleanup.
A refusal before entry can leave the preceding record, so do not match by timing
alone. Phase durations separate terrain preparation, activation/projection,
viewport loading/setup, background composition/reader parking, sprite/text
preparation, resolve and borrower retirement. Durations include scheduling and
owner waits. The record starts after host binding/scratch setup and ends before
host publication; it need not account for all of transition phase 5. No sprite
preparation duration is a measurement of optical transfer or LPBAM installation.

Targeted metadata, viewport/entry and terrain/Scene regressions pass, including
empty/large/partial batches, limited reads, malformed descriptors, outstanding
read cancellation, failure, wraparound timing and retained-record lifetime.
The native output ports are synthetic receipts, not hardware display evidence.
Debug build uses RAM 761,008 bytes, ROM 1,109,392 bytes and SRAM4 15,480 bytes.
The timing record plus owner pointer adds 80 bytes of static RAM; Scene and
graphics capacities are unchanged.

Flash `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf` and reload
matching debugger symbols. Keep the installed authored dungeon egg. Test a room
exit, let playback and physical STOP2 settle, then capture:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_map_transition_timing.gdb
```

Save that capture before restarting (restart replaces the transition record).
Then repeat for restart, including restart during loss feedback; check menu,
shell resume and physical STOP2. Compare descriptor counts/bytes and total load
time against the baseline, then use the new breakdown to locate remaining
preflight cost. Do not pause during the measured transition. Passing host tests
and a successful build do not establish a hardware latency improvement.

## Background animation cache fix (2026-11-03)

The completed API 4 equipment navigation (sequence 3) took 164 ticks. Focus
committed at 44 ticks; rebuild preparation ended at 66. Publication token 41
then took 98 ticks: clock grant at 1, installed at 96, transfer at 97 and
completion/Runtime observation at 98. The 95-tick clock-to-installed interval
includes immediate-frame work and deferred full-cycle composition/packing;
it is not a measurement of LPBAM installation alone or CPU-exclusive time.

Background admission previously bypassed the existing raster/text caches.
It now reuses them only across frames of one synchronous preparation. Changed
regions restore canonical background pixels before redrawing intersecting
objects. Cache validity is cleared at both batch boundaries; changing a map,
menu or borrowed assets cannot reuse an unkeyed prior image. The immediate
transfer, full-cycle admission, publication receipts and animation timing are
unchanged. No additional framebuffer, Scene allocation or linked RAM is used.

Renderer and publication regressions pass (26 tests), including comparison
against full rendering for masked sprites, clipped/moving/hidden objects,
overlap, scene/object inversion and changing resolved quantity text. Packed
animation data is compared against uncached composition, including a changed
background at the same address. Reuse counters prove avoided raster work;
they do not establish device latency or physical STOP2.

Debug build: RAM 760,928 bytes, ROM 1,108,816 bytes, SRAM4 15,480 bytes.
ELF SHA-256:
`5eb19600bf1c2e629403bb93e9b4e9453478e810e218f306642bfbcfdb4e5e4b`.
Flash this firmware and reload matching symbols; the installed egg is unchanged.
Test Equipment navigation with both collected items, quantity labels, animation,
apply/cancel and return to gameplay/STOP2. After a slow navigation settles,
capture `__fw0_pause_menu_snapshot.gdb` and compare the matching publication's
clock-to-installed interval. The movement PKG ERROR remains a separate,
unresolved issue; retain its failure snapshot if it recurs.

Hardware acceptance (2026-11-03): user reports noticeably improved response,
no anomalous behavior, and physical STOP2 both inside and outside the menu.
API 4 sequence 4 retained the slowest animated navigation: focus at 32 ticks,
playback ready at 98; publication 42 clock-to-installed was 41 ticks versus
95 in the prior capture. These are different captured actions, not a controlled
CPU benchmark. Static navigation completed in 29--32 ticks; opening in 39.
Confirmed close sequence 18 returned gameplay focus at 22 ticks and playback
ready at 55, with zero error/status. Opening sequence 19 and navigation 20 then
completed successfully; the final menu focus reflects reopening, not a failed
close. The software records prove completed publication/lifecycle receipts;
physical sleep evidence is the user's separate observation. This accepts the
menu latency fix, not resolution of the earlier movement PKG ERROR.

## Movement PKG ERROR capture (2026-11-03)

The first API 4 hardware run reported an error during ordinary movement, before
menu latency could be tested. Launch completed successfully. The first package
failure at tick 2901 retained activation 2, frame/admission status 5 and an
unattempted commit after 28 delivered inputs. Scene preparation admitted 61,048
bytes successfully. Candidate/publication 41 and display handoff 13 reported
success; no retired handoff fault was saved. Those records do not identify the
rejected preparation. In particular, `MachineFrames_Drain` clears the live
loader before the package snapshot, so its zero loader status is inconclusive.

The firmware now retains two independent first-failure records outside Scene
storage. `g_ps_machine_frame_failure` identifies the failing preparation boundary
and preserves loader/parent state before cleanup. `g_ps_machine_admission_failure`
identifies output-preparation refusals before cancellation clears their state.
Both are Runtime-owned and survive cleanup and later attempts until reset.
Correlate their ticks, tokens and available activation IDs; an earlier refusal
must not automatically be attributed to a later package failure. Ordinary
cancellation does not populate the frame failure record. The diagnostic never
changes an admission result, retries work or supplies scheduler decisions.

Reflash and reload the matching ELF, keep the existing egg, and repeat ordinary
movement. If PKG ERROR returns, pause before relaunch/reset and source
`__fw0_pkg_failure_snapshot.gdb`; it now prints both retained records and their
stage/reason legends. If movement remains stable, continue the equipment-menu
timing test below. The underlying gameplay failure remains undiagnosed.

Verification: all 18 frame-lifecycle scenarios pass, including original error
retention after cleanup/later attempts, cancellation exclusion and deadlines.
Playback and host-menu regressions pass, including first audio-refusal retention
across later successful output and a handoff failure; Cortex-M33 compile checks
pass. The updated GDB helper executes offline against the ELF. Debug link:
RAM 760,928 bytes, ROM 1,108,384 bytes, SRAM4 15,480 bytes. The two records total
196 bytes (200 bytes linked RAM increase); Scene layouts and egg content are
unchanged. ELF SHA-256:
`3eb96822c368da27ef93b5340095daa1bd1a7a10d1eadfd88478dfba6bd43777`.
No target was flashed or resumed by the agent. This is a diagnostic build,
not a claim that the gameplay error or remaining menu latency is fixed.

## Animated equipment latency follow-up (2026-11-03)

API 3 hardware evidence confirms that completed static menu output is reused:
the latest navigation took 44 ticks and recorded stage 25 without a rebuild.
The slow equipment navigation took 166 ticks. Its animated rebuild prepared at
68 ticks, but Runtime observed the Display receipt at 165 ticks. That 97-tick
interval is not proof of waiting for an animation edge: it includes Display
scheduling, clock acquisition, publication work, transfer and Runtime observation.
The equipment shield has four looping 250 ms frames, so it correctly uses the
animated fallback rather than the static shortcut.

API 4 adds a retained breakdown for each snapshot and rebuild publication.
Runtime initializes the diagnostic before handing the request to Display;
Display records its work and seals the record before publishing completion.
Runtime copies only a matching completed token into the menu record. These
observations do not change animation timing, clock requests or sleep policy.
This increment identifies the remaining delay; it is not another latency fix.

Flash the API 4 firmware and reload the matching ELF; retain the same egg.
Open Equipment and move between its items, then let output settle before
pausing and sourcing `__fw0_pause_menu_snapshot.gdb`. No precise capture timing
is needed: the slowest completed navigation retains its publication breakdown.
Each `publication[]` record has its own queue-origin tick, elapsed points and
validity mask. Missing points mean unavailable, not zero duration. The script
describes each point, including owner completion versus Runtime observation.
Avoid debugger halts during the action being measured. Continue to verify
visible animation, shell Resume and low-current STOP2 separately.

API 4 verification: nine targeted native tests pass, covering the host menu,
matching publication retention, stale tokens, tick wrap, admitted frame transfer,
late-frame catch-up, candidate failures and owner lifetimes. The host harness also
passes its Cortex-M33 compilation checks. The snapshot executes offline against
the rebuilt ELF and reports API 4. Debug link: RAM 760,728 bytes, ROM 1,107,136
bytes, SRAM4 15,480 bytes. ELF SHA-256:
`7bbeeac302eaf63bee71a45656e6a9f6e368478984d76203316eb6b2d062b089`.
The added publication records cost 672 bytes of linked RAM; Scene storage and
egg content are unchanged. Hardware timing confirmation is still pending.

## Component gameplay input correction (2026-11-03)

The first test of the memory integration woke on controls but performed no
gameplay action. The Scene and modal controller were ready with gameplay focus;
the event adapter still required at least two ordinary machines and a nonempty
menu-machine mask. The current dungeon has one ordinary gameplay machine and a
component menu, so that legacy validation rejected both movement and B before
enqueueing either input.

Scoped input now accepts the same component shape as modal initialization.
Component navigation continues through its participant; legacy State menus
retain their separate-machine requirements. Activation, focus and exact
suspension-mask checks remain in place.

The native host regression failed at the first valid gameplay input before the
fix. It now executes a gameplay mutation and accepts the authored menu-open
request through production Host/Input/Service and modal/event code. It also
checks stale activation, blocked focus, incorrect suspension and rejection of
component navigation by the legacy receiver. The modal regression passes
navigation, Confirm/Cancel and output-receipt checks separately. Platform owner
replies in these tests are simulated; physical input/display/STOP2 still need
the hardware check below.

Reflash `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`.
The existing 102,448-byte authored dungeon egg is unchanged, and receipt
compatibility remains 8; no reinstall is required if that egg is already
installed and validated on the memory-integration firmware.

First verify joystick movement and B opening the menu, then navigation, cancel
back to gameplay and movement again. Continue with pickups/quantity text,
Confirm, shell Resume and release-to-STOP2. Hardware confirmation of this fix
is pending.

## Current memory integration status (2026-11-03)

The memory blocker is removed: both unchanged authored rooms pass production
ARM preparation/initialization at 61,048 / 65,536 bytes (4,488 bytes free).
Independent Scene/Display budgets remain 64 KiB each. See the
[memory breakdown](Dungeon_Memory_Breakdown.md) for actual costs and scaling.

Debug firmware builds at RAM 759,584, ROM 1,104,232 and SRAM4 15,480 bytes.
The qualification egg remains 102,448 bytes with the hash below. Launch receipt
compatibility is now 8: flash matching firmware and reinstall/revalidate the egg
through normal Package Install before gameplay qualification. No private GDB
enable is needed. Old receipt budgets must not be patched to force a launch.

Hardware testing is still outstanding. Exercise initial Follow/clamp, facing and
restricted chest approach, both patrols, walking onto pickups, inventory quantity
text, hierarchical menu Confirm/Cancel, restart/room change (including during
loss effects/audio), shell interruption/Resume and release-to-STOP2. Measure
input-to-display separately from input-to-yield. A software fit does not prove
output, timing, recovery or low-power behavior. Public device export remains
restricted. The previously documented effect-media simulation failure remains
outside this memory change; do not claim the complete presentation suite passes.

The existing audit command below now produces `fits_device: true` and successful
production-capacity results, rather than the historical expected refusal.

## Prior source status (2026-11-02; superseded by memory integration)

The current source now exports a complete qualification egg containing MNC1 menu,
IVC1 catalog/pickups, BQT1 quantities, TMB1 v3 camera policy and ISM1 v5 interaction
policies. **Do not flash/install this checkpoint for gameplay yet:** both rooms
exceed the current Scene arena by 384 bytes. Public device export stays disabled.
The controls and flashing instructions under Historical hardware reference below
describe the older scoped-machine menu, not the current inventory component.

The [memory breakdown](Dungeon_Memory_Breakdown.md) measures the full 65,920-byte
ARM reservation and identifies the fixed overhead and whole-device constraints.
Recovering only the 384-byte excess is not the capacity objective.

Current artifact: `build/authored_dungeon/authored_dungeon.egg`, 102,448 bytes,
SHA-256 `a8862e50a6f831d9617d3ac658d32ccbffb81a3b1bd3878952c0cdfbc271a107`.
Generated from the actual canonical project, without stripping camera,
interaction, menu or inventory semantics, using:

```powershell
Set-Location C:\Peepshow\PeepOS
$env:PYTHONPATH = 'tools/authoring;tools/authoring/tests'
python tools/authoring/build_authored_dungeon.py --scoped
$env:PEEP_CURRENT_DUNGEON_REPORT = 'build/authored_dungeon/current_device_preparation.json'
python -m unittest test_current_dungeon_device.CurrentDungeonDeviceTests
```

The optional ARM test needs the existing `build/arm_budget_deps` Unicorn runtime.
A skipped test is not a measurement. A passing budget test includes **expected
capacity refusal**; read `fits_device`, which is currently false.

Evidence at `0563e21` plus the camera/interaction connection changes:

- Full native inspection accepts both rooms with a 7,712-byte graphics allowance
  and 33 frame entries. Its host-layout runtime budget is 69,856 bytes; this is
  not a target RAM measurement.
- Real Cortex-M33 preparation/initialization, executed in software with enlarged
  test-only RAM, measures 65,920 bytes per room. Both initialize four independent
  behavior instances, the component menu/inventory, hidden menu scope, and spawn
  camera `(0,64)`. A mismatched map extent is refused.
- Repeating with the production 65,536-byte limit refuses both rooms at stage 7,
  `PS_SM_ARGUMENT=4`, prefix 10,394, Scene peak 64,130. No bank is initialized.
  This is deterministic capacity refusal, not a hardware crash or timeout.
- Focused mixed-receiver tests pass, including 28 interaction cases and camera
  spawn/movement/clamping/cancel/stale/capacity rollback. TMB1 v1/v2 compatibility
  and v3 truncation/corruption checks pass.
- Debug firmware builds: RAM 759,504 / 786,432 bytes, ROM 1,101,744 / 2,097,152,
  SRAM4 15,480 / 16,384. ELF SHA-256:
  `32eac1295ac02feebebed5befa7292e50078589692f58c7c647dd858139b8ca4`.
  The build includes the pre-existing whitespace-only change in `Core/Src/main.c`;
  it is not a clean-HEAD build and that change is not part of this checkpoint.
- The broader presentation suite fails in
  `native_effect_player_media_cases.inc:277`, waiting for a simulated pending
  read. The same isolated failure reproduces when its firmware and native test
  inputs are compiled from a read-only `0563e21` archive. It remains unresolved;
  do not describe the complete presentation suite as passing.

Launch receipt compatibility is now 7 for the changed native layouts. Once the
capacity gap is resolved, rebuild/flash matching firmware and reinstall the
new egg; an older receipt is not upgraded by reboot. No GDB enable is required.
Hardware acceptance must then cover spawn/follow/clamp, chest approach from below
while facing Up (other sides do nothing), both patrols, pickups/count text,
hierarchical menu Confirm/Cancel, restart/room change, shell Resume and STOP2.
Software execution here proves no peripheral work, optical timing or sleep.

## Historical hardware reference

Prepared 2026-10-29 from `7da88e9` plus the scoped-runtime integration changes.
The firmware builds and native/ARM checks pass. The user reports working menu
operation, with intermittent slow opening; timing qualification remains open.
This tests the existing canonical authored dungeon, not a separate menu example.

## Flash and install

Use the Debug firmware at
`firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf` and the newly built
`build/authored_dungeon/authored_dungeon.egg` (102,432 bytes).
The egg SHA-256 is
`6adbbfeef27b11f063474ad5b571081ccc1a995adac33eab57c3c561fa8a3387`.

1. Flash the Debug firmware using the existing HW6 launch configuration.
2. Reinstall that egg through the normal Package Install workflow, then Play.
3. Check the initial viewport is at the player's spawn and ordinary movement,
   collision, interactions and both patrols still work.

**Reinstall is required:** receipt compatibility is now 3 because retained Scene
storage changed. An older receipt-bearing installation is unavailable until
reinstalled; reboot does not upgrade it. No GDB enable script is needed.
Keep the matching ELF available for any diagnostic captures.

The subsequent timing-only firmware does **not** change Scene storage or receipt
compatibility. If the scoped egg above is already installed successfully, flash
only the new firmware; no egg rebuild or reinstall is needed for these timings.

To regenerate the same source-based qualification artifact:

```powershell
Set-Location C:\Peepshow\PeepOS
$env:PYTHONPATH = 'tools/authoring'
python tools/authoring/build_authored_dungeon.py --scoped
```

This explicit qualification command does not enable public Studio device export.

## Controls and first checks

- **B while playing:** open Equipment. The world hides and gameplay pauses.
- **Up/Left:** select Sword. **Down/Right:** select Shield. Selection plays the
  menu confirmation sound; the patrols and player must not move.
- **A:** confirm and return to the same position without consuming a turn.
- **B in Equipment:** cancel and return without changing the equipped item.
- **B when caught:** restart the Scene, as before.

Select Shield and confirm, then reopen: Shield should still be selected.
Select Sword and cancel, then reopen: Shield should remain selected. This checks
the gameplay-owned equipment value, not just the cursor. Equipment choice is
package-scoped; verify it survives restart and the room transition. It is not a
save-to-flash feature or a new combat mechanic.

## Lifecycle checks

1. Press L for the existing long audio test, then B while it is playing. Opening
   Equipment stops gameplay audio; it must not replay on close. Menu selection
   sound must still work.
2. Open during the chest clip if practical. The handoff must settle or cancel
   accepted presentation work without freezing. Returning must preserve logical
   state and remaining gameplay timing rather than restart the Scene/clip.
3. Enter the system shell while Equipment is open. Resume must return to
   Equipment with the same pending choice. Confirm/cancel should still work.
4. Try shell entry immediately after opening and immediately after closing the
   menu. The accepted handoff settles under the existing timeout, then shell
   pauses that resulting scope. Resume must not leak controls or lose state.
5. Hold the opening B or a joystick direction briefly across a handoff. Release,
   then make a fresh press. No opening press should cancel the menu and no
   closing press should move the player or immediately reopen it.
6. Finish both rooms, get caught and restart, including during loss feedback.
   Chest, door, patrols, camera, animations, effects and audio should retain the
   established behavior. Reopen Equipment in the destination/restarted Scene.
7. Exit to shell and launch again, including after leaving a menu open. Controls
   must belong to the new game, without a stale menu input lock.

Use PPK2 to verify low-current STOP2 returns after gameplay input and after menu
work settles. A static menu is not permission to keep the CPU awake. Measure
input-to-display separately from input-to-yield on representative movement and
menu transitions. The 250 ms target remains a measured objective.

The canonical menu has no submenu or menu timer; those foundations have native
coverage, but this fixture does not establish their hardware behavior. A visible
frozen-world overlay is also outside this hidden-world fixture's acceptance.

## If it fails

### Intermittent slow menu opening

The API 3 timing recorder also retains the latest menu selection/navigation
update (`operation=3`) and the slowest completed update ranked by input to
playback ready. These do not overwrite opening or closing records. Direct
component input (including confirm/cancel) is timed from controller dispatch
after its readiness check; any earlier input wait and rejected/busy input are
not measured. Machine/event IDs are unknown for this direct input path.

For both the transition snapshot and following playback rebuild, additional
cumulative observations separate program construction/frame preparation,
successful display publication observed by Runtime, and borrower retirement:
`17..20` are snapshot start/prepared/display receipt/retired; `21..24` are the
same for rebuild. Preparation includes scheduling and asset work, not just CPU
time. Retirement can overlap display delivery, so do not add these intervals
as independent costs. Missing observations remain absent, not zero duration.

Static menu opening/navigation now retains the successfully published snapshot
after its borrowers retire and the scope commits, instead of publishing it a
second time. Stage `25` records this reuse; `15` and `21..24` must remain absent
on that path. The committed, unfrozen presentation must contain no visible
animation or pending effect work, and display admission must be idle/successful.
Animated/effect menus retain ordinary rebuilding. Closing always rebuilds the
restored gameplay presentation. No candidate storage is retained by this shortcut.

The API 2 hardware sample showed 390 ms snapshot preparation plus 370 ms
duplicate preparation on a normal navigation, and a 970 ms wait for the second
display receipt on the slowest navigation. The cause of that exceptional wait
is not established. Removing the second publication avoids it on eligible
static menus; the first preparation cost remains. Hardware measurement is still
required and no 250 ms claim follows from native tests.

Flash the matching API 3 firmware and reload its ELF. Keep the same egg. Open
the menu, move between the collected items several times, apply/cancel, and
let work settle before pausing and running the snapshot below. No arming or
precisely timed capture is needed. A completed slow selection survives later
faster selections, closing, and shell/Scene cleanup until reset. Check that
static open/navigation reaches outcome 2 with stage 25, and confirm/cancel
restores gameplay with the rebuild stages. Also check shell Resume while a
menu is open, active gameplay audio/animation when opening, and physical STOP2.

Timing capture is automatic: no enable command, threshold or precisely timed
debugger pause is needed. Open and close Equipment normally. After a slow open,
let work settle, wake for debugger access if necessary, then pause and run:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pause_menu_snapshot.gdb
```

Save the full output before resetting. The latest opening, slowest opening and
latest close are separate records. Closing, subsequent controls, shell entry and
Scene retirement do not erase the retained slowest opening. Its Scene activation
and global sequence identify which transition it describes. The current record
also shows an unfinished handoff or the playback work following it.

`elapsed[]` holds cumulative ThreadX ticks, **not individual phase durations**.
At 100 Hz each tick is 10 ms. `seen` bit N says whether entry N was observed;
unseen entries cannot be interpreted as zero duration. Subtract the appropriate
observations to locate a wait. Audio and display acknowledgements may overlap.

| Entries | Observations |
| --- | --- |
| 0, 1, 2, 3 | Accepted logical input, root delivery, committed scope request observed, handoff begins |
| 4, 5, 6 | Input acknowledgement, gameplay drain, audio/display stop requests issued |
| 7, 8 | Audio and display acknowledgements observed by Runtime |
| 9, 10 | Synchronous scope preparation begins/ends |
| 11, 12, 13 | Snapshot selection begins, submission accepted, output receipt and borrower retirement complete |
| 14, 15, 16 | Input focus committed, ordinary playback rebuild requested, playback ready |

The slowest opening is ranked by **accepted input to committed menu focus**
(0 to 14), not by rebuild completion. An authored request without a tracked input
starts at entry 2, reports unknown input fields, and cannot replace that maximum.
Outcome 1 means focus has committed but rebuilding is unfinished; 2 means ready;
3 means failure; 4 means interruption before the measured work finished. The
failure domain distinguishes event-adapter, modal and host error codes.
Host failures without a specific classification retain error 0 and their actual
status; this is not a claimed root cause.

These records include queue and owner waits. They exclude physical press/debounce
before acceptance and do not measure CPU-exclusive work, optical completion or
physical STOP2. Halting during a transition contaminates its timing: let it settle
before reading. A matching software receipt is stronger evidence than a scheduled
thread, but the visible update and power trace must still be checked separately.

The observer uses fixed Runtime-owned storage outside the Scene arena. It changes
no scheduling, timeout, pause, input routing, audio, display or sleep policy. No
latency improvement is claimed by adding this capture.

### Outgoing-frame latency correction

The 2026-10-29 capture completed successfully, but reported cumulative ticks
`0 / 0 / 48 / 52 / 99 / 142` at accepted input, root delivery, committed request,
snapshot submission, focus commitment and playback ready. At 100 Hz this is
480 ms before the request reached the modal coordinator, 470 ms from snapshot
submission to focus, and another 430 ms for the ordinary playback rebuild.

The next firmware omits outgoing map/frame preparation only for a validated,
presentation-neutral lifecycle request. It keeps normal transaction validation,
terrain-turn retirement and modal ownership handoff. Transactions that also
change graphics, world/instance state or issue audio still use ordinary output
preparation. No egg format, Scene allocation or installed receipt changes.

Flash the new firmware with its matching ELF; keep the already installed scoped
dungeon egg. Repeat short B presses at different animation phases, cancel/confirm,
and shell entry/Resume while the menu is open. Retain the restart-during-loss
check: caught B remains the authored restart action. Check the visible update and
physical STOP2 separately. Then run the same `__fw0_pause_menu_snapshot.gdb`.
Compare stage 0 to 2 first, and report stages 14 and 16 as well. A lower request
delay does not establish that snapshot publication or rebuilding is now fast.

### Operator result after the correction

On 2026-10-29 the operator reported "much more responsive" and committed the
16-file milestone as `b5a57f9`. The slowest completed opening (sequence 5) recorded
70 ms to request, 630 ms to focus and 1,070 ms to ready, all status/error fields
zero. Latest completed cancel (sequence 10) recorded 330 ms to focus and 710 ms
to ready. Sequence 11 reached menu focus at 610 ms and was halted during rebuild;
it did not record a failure, but its completion was not captured.

Input was unblocked, modal focus was menu, and expected gameplay/visual scope
masks were retained. This supports the latency correction; it does not provide a
new physical STOP2 or optical measurement. Further optimization is deferred while
Studio integrates the authored workflow. See [[Studio_Dungeon_Pause_Menu_Integration]].

### Failure snapshots

Pause with the matching ELF and save these read-only snapshots before relaunching:

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pause_menu_snapshot.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pkg_failure_snapshot.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_map_development_snapshot.gdb
```

For an install failure use the existing `__fw0_install_failure_snapshot.gdb`;
for a launch failure add `__fw0_map_launch_failure_snapshot.gdb`.
Report the last action, whether audio/display changed, and whether current fell
back to STOP2. A scheduled thread or completed software phase alone does not
prove a visible frame or physical sleep. Debugger pauses distort timing.

## Build evidence and limits

- Static-menu reuse build from `96e1226` plus this fix and timing instrumentation:
  RAM **760,056 bytes**, ROM **1,105,664 bytes**, SRAM4 **15,480 bytes**.
  ELF SHA-256: `564e1b00ed090685872a25802f238c75740b2d335ef96eae11dda6542d005cda`.
  Targeted host-menu, modal coordinator and ordinary playback regressions pass,
  including Cortex-M33 compile checks. Static open and inventory navigation
  publish once and wait for the matching receipt; animated menus rebuild;
  confirm/cancel restores gameplay; shell retention and failure paths remain
  covered. The API 3 script executes offline against this ELF. These checks
  do not measure device latency or physical STOP2. Egg content is unchanged.
- Both rooms initialize through scoped terrain preparation in native and
  emulated Cortex-M33 tests. Open/select/confirm/reopen/cancel and menu-visible
  frame selection pass; confirmed equipment changes and cancellation preservation
  are checked against the decoded source.
- Target Scene allocation: **65,460 / 65,536 bytes**, including the 7,712-byte
  graphics allowance and 8,552-byte menu region. Only **76 bytes** remain in that
  arena; this fixture fitting does not establish capacity for larger games.
- Original integration Debug link: RAM 756,624 / 786,432 bytes; SRAM4
  15,480 / 16,384; ROM 1,064,976 / 2,097,152. The timing recorder adds
  800 bytes of RAM outside the Scene arena. These are region totals, not
  measured stack headroom.
- Timing-only build from `ffe9a8e` plus this increment: RAM 757,424 bytes,
  ROM 1,067,424 bytes; SRAM4 unchanged. ELF SHA-256:
  `6510e5cb54fc8441338b2605dd9900fda8648ddd77390ad6e35196869ec3e714`.
  Targeted host-menu, modal coordinator, scope transition and playback native
  tests pass, including Cortex-M33 compile checks. The snapshot also executes
  offline against that ELF; this checks symbols/script execution, not hardware
  timing. Queue attribution, tick wrap, delayed acknowledgements, separate
  publication/rebuild receipts and retention across close/retirement are covered.
- The only unrelated compiled working-tree edit is the existing indentation-only
  change before `PS_BootMark` in `main.c`. It is excluded from this milestone's
  commit list. Existing field-diagnostic tools and captured traces are also
  excluded. Original integration artifact hashes and its file list are recorded in
  `build/authored_dungeon/hardware_manifest.json`.
- Outgoing-frame correction built from the same `ffe9a8e` base plus the timing
  observer and the scoped dispatch/map-job changes: RAM **757,424 bytes**, ROM
  **1,068,448 bytes**, SRAM4 **15,480 bytes**. No additional RAM over the timing
  build and no Scene layout change. ELF SHA-256:
  `a071940e36578e7961ee262a3c9ba462007a5ba64fafeb3bd6d6c57b47d60f5c`.
  Regression coverage includes lifecycle commit/rollback, active finite effects,
  cue/visual/world/instance changes refusing the shortcut, wrong tokens, stale
  origins, missing journals and preserving the fallback output program. The
  canonical B route is exercised in both rooms natively and on emulated M33;
  host menu, ordinary playback and terrain lifetime regressions also run.
- No device was flashed by the agent. Optical timing, actual audio, input
  behavior and physical STOP2 still require the checks above.
- The ordinary-package compatibility run excludes the legacy audio/pet bench
  whose pinned `build/studio_pet_machine_bench/pet.peepproj` input is absent.
  Its original fixed-hash assertion is preserved. This does not substitute for
  the dungeon audio checks above; no complete repository-wide pass is claimed.
