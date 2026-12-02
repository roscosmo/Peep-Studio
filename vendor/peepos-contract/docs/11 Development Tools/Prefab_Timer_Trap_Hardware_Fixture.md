# Prefab Timer Trap Hardware Fixture

This qualification derives a disposable two-trap project from an authored
project ZIP. The source ZIP is never edited.

## Build

```powershell
python -B tools/authoring/author_prefab_timer_traps.py `
    --source "G:\PeepShow Assets\PREPARATION WORKSPACE\Dungeon.peepproj.zip"
```

Outputs are written beneath `build/prefab-timer-traps/`:

- `Dungeon-prefab-timers.peepproj/` — editable derived project.
- `Dungeon-prefab-timers.peepproj.zip` — portable project archive.
- `Dungeon-prefab-timers.egg` — hardware package.
- `build.json` — source/package hashes and qualification identities.

The recipe uses only public authoring operations. It clears the Trap object's
default looping animation, retains the cracked first frame, creates one shared
Pitfall Prefab behavior, adds a fixed one-shot Scene-time timer, binds the
Prefab's `fell` output to the Player-owned fall presentation, and duplicates
the complete actor. It also uses API163 `object.set_z_order` to keep the Player
fall presentation above the pit artwork. The map asset itself is unchanged.

## Playable check

The Player begins at cell `(2,3)`. Trap A is at `(5,3)` and Trap B is at
`(7,3)`.

1. Move RIGHT three times. Trap A should sound its warning and arm, but remain
   visually cracked for two seconds.
2. Move RIGHT twice more before Trap A opens. Trap B should arm independently.
3. Trap A should open first. Its five-frame floor animation plays once and the
   final open-pit frame remains visible.
4. Trap B should open later. If the Player remains on Trap B, the Player fall
   clip plays visibly above the opening pit. The pit remains non-colliding; it
   is logic, not a new wall.
5. Walk away and back onto an already-open pit. The Player fall response should
   run again without replaying the floor-opening clip.
6. Restart the Scene. Both placements return to their cracked, closed State and
   neither retains a timer deadline.

Each placement owns its State and deadline independently; the behavior,
artwork, animation and sound references remain shared.

## Lifecycle and power checks

- Let the unit return to STOP2 while a trap is armed. It must wake for the due
  Scene-time deadline, present the opening, and return to STOP2 afterward.
- Enter the shell while a trap is armed, wait beyond the two-second delay, then
  resume. The deadline must resume from the preserved Scene scope without a
  duplicate expiry.
- If a pause menu is later attached to this project, the same pause/resume rule
  applies. This fixture does not generate a menu merely to test the timer.

The installed Prefab timer expiry and dispatcher fix have been observed without
PKG ERROR on hardware. On 2026-11-29, the regenerated API163 fixture confirmed
that the warning can settle into STOP2, the timer wakes the unit for its due
animation/audio, and the Player fall clip plays visibly above the opening pit.
Shell entry during playback pauses the animation and shell resume continues it.
Reboot resets the traps, while re-entering an already-open pit replays the fall
SFX/VFX. With the subsequent API164 system-owned short START toggle, the user
also confirmed that entering the shell pauses the armed timer and exiting
continues its remaining delay. The earlier long-press test limitation is closed.

These are operator-confirmed hardware observations, not exact latency/current
measurements. Independent overlapping trap deadlines, every Start/Restart/Cancel
combination and authored pause-menu behavior were not separately confirmed by
this hardware report. Native/browser coverage remains distinct. No calendar
schedule was used by this fixture; a relative timer waking from STOP2 does not
establish wall-clock schedule support. Host preview and package construction do
not prove STOP2 or panel timing.

## API164 release checkpoint (2026-11-29)

After the receipt-compatibility correction, the user confirmed the new
reinstall-required message, reinstalled the egg successfully, and confirmed
launch, short START, shell resume and return to STOP2. This closes the
revision-26 recovery acceptance; it does not expand the timer combinations
qualified above. The trap's relative timer, warning/expiry presentation and
shell-paused remaining delay are ready for Studio integration once the matching
API164 browser worker and contracts are published.

Local actual-worker qualification passes for START ownership, target authoring
and timer Pause Next (relative, calendar without Menu, and independent Prefab
timer delivery). Calendar plus pausing Menu remains rejected. The initial API164
release run failed on an outdated target-registry-version assertion; the fixed
qualifier passes locally. Publication must be rerun from the new committed SHA;
local qualification alone is not a downloadable release.
