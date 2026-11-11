# Authored dungeon hardware acceptance

Recorded 2026-11-04 against the API112 handoff, through commit `7419d6e`.
Evidence comes from the operator's reported hardware checks and the accompanying
software/build records. These results supersede old blanket preview-only,
private-export-only and hardware-pending notes for the supported reference.
They do not grant device support to every editable source operation.

## Public authored dungeon

The operator confirmed all requested checks after the public export connection:

- Gameplay input, collision, independent patrols and pickup removal/collection.
- Inventory entries in the menu, selection, confirmation/application and exit.
- Chest interaction, door Scene change, patrol loss, restart during sound/effects.
- Shell entry/resume, including from the menu, and STOP2 in and out of the menu.

Public canonical egg: `build/authored_dungeon/public_dungeon.egg`, 85,280 bytes,
SHA-256 `bb594b74c7000db9984af0c0d4508989ac9a068833acf180ce0b910014e2e660`.
It is built through `project.build_package` / the ordinary CLI from the authored
source. Asset selection explains its size difference from the earlier private
qualification artifact; that older artifact is not the sole export evidence.

Native inspection and Cortex-M33 preparation separately established a 60,952-byte
Scene requirement within the 65,536-byte budget per room, including the recorded
7,712-byte graphics allowance and 8,728-byte menu storage. These are admission
measurements, not optical timing measurements or an estimate for every game.

## API112 mixed-colour fixture

The operator reported: all checks pass, black in room 1 and white in room 2;
menu, shell and STOP2 all good. This followed flashing the updated firmware and
installing the dedicated fixture. Its source copy exposes base cells and leaves
the canonical white dungeon unchanged.

- Egg: `build/map_base_colour/map_base_colour.egg`, 85,008 bytes.
- Egg SHA-256: `cae9796922ba663674ba172f947830b456e2f364d2f13e2d6c7eccfe0bef3c7f`.
- Firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`.
- ELF SHA-256: `c368a84d487931eae397cb5bbd69958f43b216a07d534b08e4d9a02f59f65841`.

The local `build/map_base_colour/verification.json` is the pre-test software
manifest and originally says hardware pending. It is historical build evidence;
this committed record supplies the subsequent operator result. Build artifacts
may be overwritten, so compare hashes rather than treating a filename as identity.

Native pixel comparisons, public edit/save/reopen/undo/redo and export tests,
viewport movement/hidden-world restoration, exact fixture inspection and the HW6
build passed before hardware testing. Black uses TMB1 v4 and requires updated
firmware. Explicit/default white preserves older compatible binding bytes.

## What is still not established

Reference acceptance is functional evidence, not a guarantee for arbitrary maps,
assets or new logic. Edited projects still require public readiness, installed
resource admission and device testing. [[Studio_Authored_Map_Export]] lists the
remaining preview-only forms and unsupported package combinations.

The operator reported improved menu responsiveness and no further observed package
errors before the checkpoint. That does not prove an intermittent failure can
never recur. Transition timings remained above 250 ms; the 250 ms target has not
been qualified. Thread scheduling, software receipts and preview success alone do
not prove optical completion or physical sleep residency. Debugger pauses can
alter timing; functional STOP2 reports and timing claims must remain distinct.

Studio's bottom-up usability acceptance also remains separate. The current
handoff has been delivered, but backend/hardware success does not establish that
an author can build and understand the game in the editor without hidden wiring.
