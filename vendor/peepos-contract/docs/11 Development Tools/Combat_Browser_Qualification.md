# Combat browser qualification

## Result and boundaries

Qualified on 2026-11-09 in desktop Microsoft Edge 157.0.4341.42 using the
static browser PoC and Pyodide 0.29.3. The browser worker executes the existing
public authoring service; Studio does not supply a separate combat executor.
Native Python and browser Python produced matching combat traces, seeded outcomes,
selected state snapshots, framebuffer hashes and audio asset bytes.

This qualifies the tested API139 combat workflow, not every combination of the
combat APIs. Feature-wide `browser_qualified` discovery flags remain conservative.
Android combat performance, audible quality and Studio usability were not tested.
At this API139 browser checkpoint, device export was unsupported and Build returned
PACKAGE_NOT_READY, including MENU_PRESENTATION_DEVICE_UNAVAILABLE. API140 now exports
the admitted combat source; see [[Combat_API140_GUI_Handoff]] for the 2026-11-11
contract audit. The browser tests below are historical API139 evidence, not a fresh
API140 browser qualification. No firmware or service API changed in that browser test. The canonical dungeon, pet and saved combat
source were preserved. Tests edit disposable project copies through public commands.

## Coverage

- Repeating the original seeded attack sequence produces the same decisions and
  outcomes after reset. Public probability edits to 0/100 exercise guaranteed
  miss/hit paths separately; these do not alter the saved reference.
- Typed damage settles before the queued Finish player turn and ordered Enemy
  group. Defeated members are skipped; blocked movement does not take a turn.
- Chest approach restrictions, unlocked Door plus defeated-group victory, loss,
  and restart reset policy pass.
- Walk-on Shield/Potion collection occurs once, removes pickup visuals, populates
  inventory/count rows and gates equipment choices. Cancel preserves equipment;
  confirm applies it without changing inventory quantities.
- Host shell suspension and resume return to the same open menu with inventory
  and Enemy state preserved. Held B cannot leak into the resumed recipient.
  This exercises the public package-host interruption protocol, not a physical
  device shell.
- Chest audio interruption waits for its stop receipt before menu completion;
  nested shell interruption does not replay the sound. Loss audio and restart
  are exercised. Both imported WAV payload hashes match native Python.
- The actual browser Web Audio consumer decodes both cues, starts the loss cue,
  stops it, observes its completion and acknowledges the scope stop. Observed
  counts were started=1, ended=1, playing=0 after stop; AudioContext was running.
  This proves consumer lifecycle handling, not speaker output or acoustic quality.
- Public edit, undo/redo, Save/reopen and unsupported-export diagnostics pass.

The existing pet/dungeon parity checks, browser debugger checks, live-edit
zero-build checks and ZIP download/fresh-worker reopen checks also pass. Four
archive tests and JavaScript syntax checks pass.

## Reproduce and inspect evidence

From the repository root:

```powershell
python -B tools/authoring/browser_poc/build.py --output build/browser_combat_qualification
# Set PLAYWRIGHT_MODULE to an installed Playwright module and BROWSER_EXE to Edge/Chromium.
node tools/authoring/browser_poc/smoke.cjs build/browser_combat_qualification
```

`combat_scenarios.py` supplies identical public-service scenarios to native Python
and Pyodide. `smoke.cjs` additionally exercises the page's real audio and input
consumer. The automation serves static files locally and closes its browser/server
when finished. Maintainer Python/Node are test tools, not end-user requirements.

Local evidence is in `build/browser_combat_qualification/browser-results.json`,
`manifest.json` and `browser-smoke.png`; logs are
`build/browser_combat_build.log` and `build/browser_combat_smoke.log`.
These generated files are not source fixtures. Whole-suite durations include
initialization, edits, resets and checks: they are not input latency measurements.

Use the same bundle for a later manual Android pass, covering movement, seeded
combat, inventory/menu interruption and audio. That remains separate qualification.
