# Authored dungeon hardware qualification

2026-10-26: the operator accepted the two-patrol behavior and subsequently
reported equivalent gameplay with the new authored dungeon installed, including
the shared patrol adjacency-report conversion. The failed-load recovery fix
also passed: a rejected older egg leaves shell controls usable. The earlier
Player conversion and restart-during-effects fix passed hardware checks.

The candidate is compiled directly from `examples/authoring/dungeon.peepproj`
(API93 ordinary Player collision queries). It does not use the old private dungeon graph,
fixture metadata, coordinate-case camera routes or post-build binary patching.
The public service still refuses device export: this is an explicit qualification
entry point, not a general supported export profile.

## Reproduce

From `C:/Peepshow/PeepOS`:

```powershell
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:PYTHONPATH = 'tools/authoring;tools/authoring/tests'
python -m unittest test_map_qualification -q
python tools/authoring/build_authored_dungeon.py
```

The qualification encoder compiles Scene graphs, shared behavior definitions,
instance bindings, mixed event bounds, world operands, positions, selectors,
painted terrain and actor occupancy from source. Existing package encoders supply
sprites, clips, effects, text and audio. The map payloads are currently emitted
per Scene; cross-Scene asset deduplication is not claimed.

Native tests check the package through the production inspection/load/playback
preparation/retirement code with simulated IO, both with and without a captured
installation receipt. They do not measure display timing, sound or STOP2 current.
The Scene graph bytes are compared with the canonical source compiler output.
Detailed gameplay execution is covered by host preview and requires the hardware
checks below; native launch success is not a complete gameplay acceptance claim.

Current local qualification artifact: 100548 bytes.
SHA256: `537df113cbbc7730473011e913e0245c3d9c68a49e6be4bd2f2145492687b852`.
This identifies the local build, not a device-side readback of the installed egg.
Regenerating after source changes may change both values.

Prior two-patrol verification: 37 authoring, preview, collision-source and native
qualification tests passed (two fixture assertions corrected and rerun). No
firmware changes were needed for this content update. Player movement has four
ordinary input routes, one movement decision flow and no Player instance bridge.
Chest, Door and Patrol retain their existing shared definitions; Patrol now has
two independent instances. Older build
totals and broad-suite caveats below are historical, not newly measured totals.

## Exact operator order

1. Use the current firmware including the failed-load recovery fix, through the
   existing VSCode flash workflow:
   `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`.
2. Copy `build/authored_dungeon/authored_dungeon.egg` onto the unit through the
   existing USB package-transfer workflow. Keep this as the only candidate egg
   in the device root; move other egg candidates aside so the current installer
   cannot select the wrong one. Preserve backups.
3. Leave USB transfer mode and use **Package Install**, then launch the installed
   package using the existing shell workflow. No map-enable GDB script is needed.
4. Confirm the first displayed viewport is already at the player spawn.
5. Test JOY movement, including blocked walls/edges: blocked movement changes
   facing but does not advance the patrol. Successful movement advances its turn.
6. Confirm the camera follows and clamps, while the player can reach map edges.
7. Face the adjacent chest and press A: opening animation/sound and OPEN text.
   Chest remains solid. Door is solid before the key, passable afterward; face it
   and press A to change room.
8. Let the patrol catch the player: player inversion, patrol shake and loss sound.
   Movement/interaction should disable. B restarts with fresh room state. Also
   check B restart before being caught.
9. Test L sound and R text-counter controls, shell exit/resume retaining state,
   and low-current STOP2 after release while idle animation continues.
10. Find Patrol B in the upper-right corridor (spawn 416,96). Confirm both enemies
    advance once per successful player move, reverse independently at obstacles,
    block movement, and can trigger loss. Loss shakes both enemies with one sound.
    Restart during that feedback, then check both positions/states reset. Repeat
    the shell/STOP2 checks with both enemies visible when practical.

If PKG ERROR occurs, pause without resetting and save the existing installation
or launch/package failure snapshots appropriate to the failing operation. Do not
overwrite the installed candidate or resume repeatedly before collecting evidence.

## Build evidence and limits

Latest recovery Debug build: RAM 755688/786432 bytes; SRAM4 15480/16384 bytes;
ROM 1037104/2097152 bytes. The build includes outstanding working-tree integration
changes; commit `40bc0fb` alone is not complete build provenance. Hardware
acceptance does not establish the 250 ms deadline. The earlier evidence below
is retained for context, not as the latest memory measurement.

The Debug build completed from the current working tree. This step changed no
firmware source; it includes the already-existing firmware changes in that tree.
Linker totals: RAM 755448/786432 bytes; SRAM4 15480/16384 bytes;
ROM 1028480/2097152 bytes. These are static allocations, not measured stack margin.
Two unused-function warnings remain in the unchanged owner-state-machine source.

Additional coverage caveat: `test_firmware_machine_package` could not run any
tests because its extracted-function harness lacks existing map transition and
recovery declarations (`ps_map_transition`, `PS_HW6_RTOS_MapTransitionTiming`,
retained-probe helpers and related symbols). No firmware or harness change was
made to conceal this failure. The two dedicated `test_map_qualification` cases
passed independently; this is not a claim that the full regression suite passes.

Qualification-only encoder hooks default off. Normal container parsing and public
export discovery are not relaxed. A successful hardware run will qualify this
source/artifact combination, not arbitrary user-authored maps or a new public
resource-admission contract.
