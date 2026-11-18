# Projectile: playable hardware qualification

Status: public authoring/export, preview and installed native tests pass. HW6
operator qualification passed on 2026-11-18. The canonical dungeon is unchanged.

## Install

Flash `firmware/peepshow_hw6_fw0/build/Debug/peepshow_hw6_fw0.elf` and reinstall
`build/projectile-playable/projectile.egg` through Package Install, then Play.
Keep this exact ELF loaded for diagnostics. The editable project is
`build/projectile-playable/projectile.peepproj`; package identity is in `build.json`
in that directory. `firmware-provenance.json` records the working firmware inputs;
this image includes outstanding Animated Move and projectile integration work.

## Play the sword/bow adventure

Move in eight directions. L selects Sword; R selects Bow. A interacts with an
eligible object ahead, otherwise attacks with the selected weapon. B opens the
menu. The sword retains its coordinated attack. Bow shots show a travelling diamond
bolt: line up at a distance to see travel clearly. A shot at an adjacent enemy is
shorter. This fixture uses ordinary grid movement so projectile travel is distinct.

Shots stop at walls, bounds and blocked diagonal corners. They select the first
eligible enemy at launch. Damage happens at arrival, followed by the enemies' turn.
Missing still consumes a turn. Movement/attack inputs while Shooting do not queue
extra turns. The separate visual never occupies a collision cell.

Play normally and try the menu during a longer shot; resume should finish it once.
Try shell entry during travel and while the menu is open. Return should retain the
same flight/menu, with no duplicate damage or extra turn. Fight both enemies,
collect items, use the chest/door and restart. Check settled gameplay and menu
return to low-current STOP2. No prescribed button sequence or debugger counters
are needed for acceptance.

Report visible travel, hits, interruption behavior and sleep. If PKG ERROR occurs,
leave the unit paused and capture the existing `__fw0_pkg_failure_snapshot.gdb`.
A software output receipt is not proof of optical completion or physical STOP2.

## Regenerate

```powershell
Set-Location C:\Peepshow\PeepOS
python -B tools/authoring/author_projectile.py --output build/projectile-playable-new
```

The builder uses public transactions from an empty project, saves/reopens through
its checkpoints, then calls public package export. It does not modify a completed
canonical project or assemble a private binary fixture.

## Automated qualification for this build

The 74,484-byte egg passes public preview/export, real native installed loading
with and without a saved launch receipt, impact-after-final-receipt ordering,
exactly-once completion, menu suspension and shell-over-menu Resume. Owner
acknowledgements and IO are simulated in the host test.

The Cortex-M33 preparation check uses 62,272 of 65,536 Scene bytes (3,264 free),
with 17,360 bytes of separately measured graphics allowance and four behaviour
instances. No memory limit was increased for this fixture. This is enough for
this qualification, not a claim that the planned Scene memory efficiency work
is complete. Details are in `build/projectile-playable/arm-budget.json`.

Sixty adjacent projectile, movement, response and targeting regression tests pass.
The matching firmware build succeeds. Operator STOP2 checks passed as recorded
below; quantitative latency and power measurements are not claimed.

## Empty-square sword preparation regression

The first HW6 run reported PKG ERROR after A with the default Sword selected and
no interaction target ahead. Retained frame loading succeeded (40 frames, 9,128
pixel bytes), but output begin failed: live effect work was paired with a four-step
250 ms waiting program. The real candidate boundary requires one frame and zero
quantum for live work. No package-failure summary was saved; the independent
preparation records establish this refusal, not the entire recovery history.

World-position dispatch now honors transaction-local transient-work intent when
selecting live projection. A coordinated start carries that intent before its
clips are staged into the presentation bank. The fix preserves existing frame
phase origins and keeps the real candidate/ownership checks intact. The installed
host stub now enforces the same single-frame boundary so it cannot silently accept
the invalid program again. A public projectile-fixture sword-on-empty-square test
reproduced the refusal before the fix. Real candidate tests cover both invalid
four-frame admission and valid single-frame admission, including retirement.

The stricter installed-output check also exposed the same format mismatch for
new projectile flights. Projectile projection now converts an autonomous program
to a current single-frame candidate before adding the flight visual. An existing
live snapshot is preserved, including interpolated movement positions. Initial
and menu-resume preparation use their captured world snapshot while holding the
world reservation; InitialResolve still checks that reservation and identity
before publishing. No candidate guard, ownership check or memory limit is relaxed.

The five-test targeted rerun passes: empty-square sword with phase preservation,
public coordinated attacks, the playable bow fixture, installed projectile
impact/completion with menu and nested shell interruption, and real candidate
admission. Installed cases cover full inspection and receipt loading. These host
tests simulate peripheral receipts; they do not qualify hardware timing or STOP2.
The firmware rebuild passes with unchanged RAM use.

The output correction does not change egg encoding, but this firmware requires
launch-receipt compatibility 22. An installation carrying receipt revision 21 must
be reinstalled through Package Install to generate a current receipt. The observed
eggless boot had a VALID installation record; its old receipt was rejected with
UNSUPPORTED. It was not marked FAILED by the earlier gameplay error.

## HW6 operator acceptance — 2026-11-18

The operator installed the correct projectile fixture and reported all requested
checks passed: sword and bow operation, menu and system-shell Resume, and return
to STOP2. The acceptance exercise above included empty-square sword attacks,
projectile hits/misses/blocking, turn completion, interruption and restart checks.
This closes the reported live-output refusal for this tested build; it does not
claim exhaustive fault coverage or measured latency/current.

Tested identities:

- Egg: `build/projectile-playable/projectile.egg`, 74,484 bytes.
- Egg SHA-256: `918b2c6b52b3f30db9ac6887b8a7dd3c17f63aa1bc47a3585ea6db2812857d07`.
- Firmware ELF SHA-256: `5d505fdc72014300146838b6bbbaca19f8782e142ee0fe2d33f7aead733aea54`.
- Source base: `d3046cf3a88739976781bebdfe5964c0c54b124e` plus the pending
  Animated Move/projectile work and pre-existing firmware edits recorded in
  `build/projectile-playable/firmware-provenance.json`. This was a working-tree
  build, not a clean committed-revision build.

The initially reinstalled 75,136-byte egg had zero projectile descriptors and was
not this fixture. Installing the exact egg above restored bow operation. Verify
package identity before interpreting an absent projectile as an execution failure.
Browser-worker publication/qualification remains separate; this hardware result
must not be presented as a newly published Studio runtime.
