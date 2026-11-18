# Coordinated sword attack: playable hardware qualification

Status: HW6 retest passed, reported by the author on 2026-11-16: facing works,
animations are much smoother, and attacks, menu, shell Resume and STOP2 all pass.
The existing dungeon and combat project are preserved.

## Files

Rebuild with the existing HW6 Debug configuration and generate the separate fixture:

```powershell
Set-Location C:\Peepshow\PeepOS
python -B tools/authoring/author_coordinated_attack.py --output build/coordinated-attack-cadence
```

Firmware: `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf`.
Egg: `build/coordinated-attack-cadence/coordinated_attack.egg`.
Editable public project: `build/coordinated-attack-cadence/coordinated_attack.peepproj`.
Use the supplied matching build; flash firmware and install this egg. Do not test
only the old installed package. Output directories are disposable generated fixtures.

## Play it

Move in eight directions. L selects sword; R selects the existing instant bow.
A interacts when an eligible chest/door is ahead, otherwise attacks. B opens the
existing pause menu. The sword/body artwork is deliberately basic qualification
artwork, not the final attack art set.

With sword selected, the body plays for one second and a sword appears in the cell
in front for 300 ms. Damage is checked when that sword finishes; enemies take their
turn once the body finishes. Empty swings still cost one turn. The sword should
vanish and the player should return to its underlying visual. Movement and extra
attacks during the swing are discarded, not replayed afterwards.

Play normally, attacking in different directions and continuing through the existing
pickup/chest/door rules. Open the menu during a swing, spend some time there, then
return: the remaining attack should finish once. Try shell entry and Resume during
an attack and while its menu is open. Resume should return to the same context.
Restart/leave the Scene through its existing controls; no old completion should
appear in the new Scene.

Confirm low-current STOP2 returns after settled gameplay and in the menu. A native
unit-test receipt or debugger counter is not proof of physical display or sleep.
If PKG ERROR occurs, keep the target paused and save the existing
`__fw0_pkg_failure_snapshot.gdb` output with the matching ELF.

## Evidence and limits

The public constructor, preview and export, installed loader/receipts/completion
FIFO, and actual packaged browser worker were exercised. Browser and native exports
match byte-for-byte. Desktop browser testing does not qualify Android. No browser
release has been published for this pending work.

The existing TextBindings planning-frame assertion fails at both HEAD and the
working tree (400 measured versus 384 asserted); its limit has not been raised.
The Runtime stack regression tests pass. Preserve this distinction in handoff notes.

## Movement cadence and facing retest

The author reported working coordinated attacks but a right-facing ordinary player
and a visible pause after moving. The fixture now retains its Facing selector;
coordinated clips temporarily overlay it and restore the directional base animation.
Display services the original program's due frame between deferred packing
compositions, including resource-fallback packing. It uses separate existing
Display scratch, does not restart the timeline, and does not replay missed edges.
Packing remains bounded synchronous work; this is not a hard real-time frame-rate
guarantee and hardware timing is still to be measured.

Flash the rebuilt firmware AND install the regenerated egg above. Play normally:
move left/right and diagonally, attack, move again, and check that facing follows
movement and animation no longer freezes while the future cycle is packed. Check
menu/shell interruption and return to low-current STOP2 as before. The previous
browser candidate predates these fixes; do not distribute it as this retest build.

Hardware result (2026-11-16): the author flashed the rebuilt firmware and tested
the regenerated fixture, confirming corrected facing, smoother animation, attacks,
menu, shell Resume and STOP2. This is observed functional qualification; no new
optical latency or power measurement is claimed.
