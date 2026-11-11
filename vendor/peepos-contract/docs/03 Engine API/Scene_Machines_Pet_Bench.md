# Four-machine pet bench

This is the first readable installed fixture for the scene-owned machine runtime.
It exercises independent input, mood, hunger and hygiene machines in one scene.
The machines, events and care rules are authored data, not pet-specific firmware.
It is not a complete virtual-pet game or a public machine-export capability.

## Build and install

From the repository root:

```powershell
python tools/authoring/build_pet_machines_fixture.py
```

Generated files live in `build/machine_pet_bench/`:

- `pet_machines.egg`: internal bench package for the ordinary installer.
- `pet.peepproj/`: reopenable source project, including its sprite asset.
- `healthy.png` and `needs.png`: host-rendered reference screens.

Current egg: 2,444 bytes; SHA-256
`46ef5d679abf5407b35dc08960df50c60d1ba4bea6e6b8dcb5bcb8db6e9cbb6d`.
Use firmware containing `1b06e50` (single-scene machine installer validation).
No development runtime-enable helper is needed. The generator uses the internal
machine encoder; normal public machine export remains blocked under API 55.

## Untimed hardware check

Purpose: demonstrate that each machine keeps its own state and receives events
without replacing the input machine or unrelated behavior states.

Fresh launch shows Happy, Full and Clean, with a blinking pet sprite.

| Button | Expected result |
| --- | --- |
| R NEEDS | Sets Sad, Hungry and Dirty through three addressed events. |
| A FEED | Changes Hungry to Full; mood and hygiene stay unchanged. |
| B PLAY | Changes Sad or Bored to Happy; hunger and hygiene stay unchanged. |
| L CLEAN | Changes Dirty to Clean; mood and hunger stay unchanged. |

Press R, then use the three care buttons in any order. Repeating care when its
condition is already healthy does nothing. Input remains usable throughout.
R is an explicit bench convenience, not an intended production pet command.

HOLD START opens the shell. Resume should preserve the pet's conditions without
fresh entry. A fresh package launch resets all conditions. Observe that the
sprite continues animating across care actions. No debugger timing is required.

One scene timer runs every 60 seconds by explicitly restarting itself. Each
expiry sends `check` to the three behavior machines: Happy has a 10% chance of
becoming Bored, Bored 25% of becoming Sad, Full 50% of becoming Hungry, and Clean
25% of becoming Dirty. Otherwise the machine stays unchanged. These are seeded,
scheduled checks, not polling. Shell suspension pauses this relative timer.
Do not require a visible change on any particular check; the automated replay
verifies this path without waiting in real time.

## Automated evidence and limits

`test_pet_machines_fixture.py` covers independent event recipients, no-op care,
source reload, export blocking, animation continuity, pause/resume and a
130-operation native-C versus host-preview replay. The replay compares all four
machine states, activation counters, elapsed time and random state.

`test_firmware_object_candidate_queue.py` also sends this egg through the real
installer validation, machine decoder, composition and raster/packing path with
simulated owner queues. This does not prove physical display or low current.
Hardware observation is still required; a blinking sprite alone does not prove
STOP2 residency.

The preview projection requires 20 private bindings. Its already-declared
32-binding machine limit is now preserved through nested object validation;
legacy scenes retain their 16-binding/handler limits. Tests cover exact 32,
rejection at 33, and rejection of a source-supplied bypass flag. No firmware
capacity or public capability was increased for this fixture.

## Selector Bench: GUI Artwork, OS Logic

This follow-up uses the same OS-authored machines with the four Studio animation
clips. It does not execute Studio's overlay-based scene logic. One sprite is
selected with ordered read-only rules: Dirty, then Hungry, then Sad, otherwise
Happy (Bored also uses Happy). See [selector contract](Scene_Presentation_Selectors.md).

Generate with `python tools/authoring/build_pet_selector_fixture.py`. The default
artwork source is the neighboring Studio project
`G:/PEEPSHOW-PeepStudio/examples/authoring/native_v2_pet_machines.peepproj`;
`--artwork` can override it. Output is `build/machine_pet_selector_bench/`, including
reopenable OS source, reference PNGs and `pet_selectors.egg`.

Current egg: **4,744 bytes**, SHA-256
`15ed1d42df03e4d9444ece7eaeb2c3308673f928b3e607583985773d1d1936b8`.
This remains an internal test encoder, not public machine export.

The generated firmware embedded egg now contains this bench. To regenerate it:

```powershell
python tools/authoring/build_pet_selector_fixture.py --embed-c firmware/peepshow_hw6_fw0/Core/Src/ps_embedded_egg_autogen.c
```

Flash the rebuilt Debug firmware. If the previous pet starts, HOLD START until
the shell menu appears first. Halt there, request the existing persistent
embedded install, then resume:

```gdb
source G:/PEEPSHOW/firmware/peepshow_hw6_fw0/__fw0_package_persistent_install_enable.gdb
continue
```

Wait for INSTALLED / A PLAY, then press A. This replaces the installed test egg
through the normal storage owner; no USB or debugger peripheral calls are needed.
If installation fails, use `__fw0_package_persistent_install_prints.gdb`.

### Untimed visual check

Fresh launch is Happy / Full / Clean, with the Happy animation.
Press **R, L, A, B** in that order, looking after each press:

| Button | Expected visible animation |
| --- | --- |
| R NEEDS | Dirty |
| L CLEAN | Hungry |
| A FEED | Sad |
| B PLAY | Happy |

Labels should independently match the machine conditions. There must be only one
pet image, not layered competing pets. Every changed clip starts fresh; each has
two frames. To check unchanged selection, press R then A: Dirty remains selected
and should continue rather than restart while Hunger becomes Full. Shell Resume
preserves the conditions and animation phase; reset restores the initial state.
No timed button sequence or debugger capture is required. Physical behavior and
power remain pending until observed on hardware.

2026-09-24: user reported the selector bench builds/runs and looks correct on two
units; committed as `522acd6`. This is visual/functional evidence, not a new power
measurement or qualification of arbitrary exported selector scenes.
