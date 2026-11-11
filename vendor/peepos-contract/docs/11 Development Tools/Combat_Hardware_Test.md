# Authored combat: first hardware qualification

Status: API140, 2026-11-10. Public export and installed native playback pass;
**full operator gameplay qualification is pending**. After the installed animation
capacity fix, the operator reports running without crashing; this is partial smoke
evidence, not completion of the checks below. The canonical dungeon and combat source
have not been rewritten. This is a development package, not a shipping qualification.

## Artifacts and installation

From `C:\Peepshow\PeepOS`:

- Firmware/ELF: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`
- Equivalent raw firmware: `build/authored-combat/peepshow_hw6_fw0.bin`
- Public-built egg: `build/authored-combat/combat.egg` (67,868 bytes)
- Local hashes/provenance: `build/authored-combat/manifest.json`

Flash the firmware with the existing HW6 configuration, then reinstall the egg
through Package Install and select Play. Replacing the egg alone does not install
the new runtime. Use the matching ELF when attaching the debugger.

Rebuild the egg through the public command, without a private qualification builder:

```powershell
Set-Location C:\Peepshow\PeepOS
python tools/authoring/egg_tool.py build examples/authoring/combat.peepproj --output build/authored-combat/combat.egg
if ($LASTEXITCODE -ne 0) { throw 'Combat export failed' }
```

This artifact's SHA256 is
`9dda40921699da787f8d791ebda11811500a8fcaf83d059e507e9a23069fa1e5`.
Firmware SHA256 values live in the local manifest because rebuilding changes the
ELF. The build used runtime baseline `65f22ae74d6049783218e61892e072e60273606d`;
the existing `main.c` modification is indentation only (`git diff -w` is empty).
Other pending field-diagnostic/tool changes are unrelated and excluded from this
milestone's commit commands. The subsequent installed animation-capacity fix
changes Display admission/publication and wake phase repair; it leaves the egg and
canonical dungeon source unchanged. Reflash the rebuilt firmware for that fix;
reinstalling this same egg is not necessary if it is already installed.

## Controls and expected gameplay

- Joystick: face and attempt one cell of movement. Bounds, terrain and live enemies
  block movement; blocked movement does not advance the enemy group.
- A: attack an enemy directly ahead; otherwise interact ahead. Player hit chance is
  75%, enemy adjacent damage chance is 50%. Misses still consume an attack turn;
  an empty interaction does not. RNG is deterministic from the Scene-entry seeds.
- B while Playing: open Pause. Arrows navigate; A activates; B returns one page,
  or cancels at the root. Apply and resume commits the draft; Cancel leaves it unchanged.
- B after Lost or Won: restart the same room. This arena intentionally has one room.

Enemy Health starts at 2, player Health at 3. Defeated enemies become nonblocking
and stop receiving turns. Both enemies must be defeated to win. Open the chest
from below while facing Up; it unlocks the door and plays its opening feedback.
Using that door before both enemies are defeated does not win.

Potion and shield are walk-on pickups. They disappear once collected and make the
corresponding menu rows available. The potion is a collection example, not a healing
command. Equipment confirmation stores the selection; this example does not apply
combat bonuses. The list renderer shows labels/highlights, not numeric quantity
glyphs. There are no authored loss shake/invert effects in this combat example.

## Operator checks

1. Install/launch: correct spawn viewport and controls; normal idle animation and
   low-current STOP2. Walk into a wall, edge and enemy; no enemy turn on blocked movement.
2. Combat: attack from the appropriate facing. Observe both hits and misses over
   repeated turns. Defeat each enemy, walk through its former cell and check the
   remaining enemy continues independently, including when offscreen.
3. Loss/restart: take adjacent damage until Lost; check the loss sound. Press B
   during feedback. Restart must restore Health, enemies and pickup inventory without
   hanging or reporting PKG ERROR.
4. Progression: approach the chest from the wrong side, then from below. Only the
   latter opens it. Check chest sound/animation and door unlock. Door use wins only
   after both enemies are defeated; B then resets the room.
5. Pickups/menu: collect potion and shield, visit Equipment and Items, select Shield,
   cancel and reopen, then select/apply and reopen. Confirm cancellation and ownership
   of the applied selection; gameplay must remain suspended while browsing.
6. Shell: interrupt gameplay and an open submenu with the existing system-shell
   control. Resume returns to the same gameplay/menu state, with no held-input replay.
7. Power/responsiveness: verify STOP2 in gameplay and menu and after closing/restarting.
   Record input-to-visible-update separately from input-to-sleep. Native tests and
   software receipts do not establish either physical timing.

If PKG ERROR occurs, pause and preserve the evidence before restarting. Existing
read-only helpers (matching ELF required):

```gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pkg_failure_snapshot.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_map_development_snapshot.gdb
source C:/Peepshow/PeepOS/firmware/peepshow_hw6_fw0/__fw0_pause_menu_snapshot.gdb
```

## Software qualification and public boundaries

`test_combat_public_export` covers public build/readiness/discovery and authored-path
refusals. `test_firmware_map_inspection` loads the public egg through cold inspection
and encoded receipts, binds the real menu controller/coordinator, and compares
accepted gameplay, instance, world, inventory and menu state with preview after each
input. Test variants use public editing operations without saving over the source.
They cover canonical seeded play, guaranteed win/loss branches, pickups, Apply/Cancel,
shell interruption and restart. Output and SFX request counters prove those requests
were made; they are not evidence that hardware drew pixels or played a sound.
Separate list tests compare raster pixels and candidate rollback with preview.

API140 `service.hello.package_export.map_profile` revision 3 describes the supported
terminal map subset. `project.validate.build_issues`, loaded Scene `export_ready`
and `project.build_package` use the actual installed encoder. Unsupported group
continuations, aggregates beyond all-members-State-equals, typed/nested callable
flows, runtime camera commands and other broader preview features remain refused.
Exact ARM memory/Display admission still happens during installation and launch.
See [[Combat_Hardware_Readiness_Audit]] for the source-specific closure record.

## Installed animation-capacity regression

The first target run installed/launched but failed on ordinary movement. The real
packer reported `sequence_used=3`, `chunk_used=18`, `payload_used_bytes=8760`,
`status=1`, `reason=3` (chunk capacity). This was not evidence of a storage fault
or an animation cadence failure. Candidate deferred packing had no installed
resource fallback.

The fix attempts the exact cycle first, then packs three complete composed steps
starting at the displayed source step, including the closing transition. Source
logic and the 250 ms cadence remain unchanged. Wake repair uses the retained
selected pixels and source mapping, including a partial remaining interval; it
never attempts an omitted frame through released sprite views. A later ordinary
preparation tries the full preferred program again. Target confirmation remains
pending for this fix.

Native qualification: 54 targeted tests pass across object admission, installed
fallback/wake repair, STOP2, mid-frame publication, machine wake timing, prepared
publication, candidate queue ownership and text handoff. The real raster/packer
reproduces the 18-chunk refusal, then admits the complete three-step cycle for
both plain objects and map backgrounds. Owner tests cover all selected frames,
partial intervals, delayed transfer, tick wraparound, repeated retained rearm,
released source views and invalid-asset/failure rejection. Physical DMA completion,
visible continuity and STOP2 residency still require the checks below.

Exercise ordinary movement with player and enemies visible, releasing controls
between wakes; also check a blocked move, combat, restart during feedback, menu
open/close and shell Resume. Confirm visible phase continuity and physical STOP2.
If a failure occurs, preserve the existing package snapshot and add these read-only
expressions with the matching rebuilt ELF:

```gdb
p 'ps_hw6_rtos_probe.c'::ps_candidate_display_result
p 'ps_hw6_owner_services.c'::ps_hw6_object_waiting.step_count
p 'ps_hw6_owner_services.c'::ps_hw6_object_animation.sequence_frame_count
p 'ps_hw6_owner_services.c'::ps_hw6_object_animation.sequence_phase
p g_ps_object_lpbam_probe
```

The candidate result is live and may belong to a later request; it is not a frozen
failure record. A successful packing/publication receipt does not prove that the
panel updated or that the unit physically entered STOP2.
