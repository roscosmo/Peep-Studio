# Browser Studio — first authoring slice

This is a separate browser entry inside Studio, built around the agreed authoring
workflow. The current slice adds **import sprite → place Scene object → move it
from a State transition** to New project → State transition → Run → Save/reopen.
It does not import a finished example, launch the desktop backend or access a local
PeepOS checkout. The existing desktop app is still launched with its existing commands.

## Launch

From PowerShell in Studio:

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
npm ci
npm run browser:runtime
npm run browser:dev
```

Open **http://127.0.0.1:5174/** in a desktop browser. The runtime install is already
done in this working copy; repeat it only for a fresh checkout or explicit update.
If dependencies are already installed, only `npm run browser:dev` is needed.
The dev-server command runs until Ctrl+C. End users of a hosted build do not run
these commands or install Python, Node, Electron or a companion service.

## Try the authoring workflow

1. Click **New**. The public create operation supplies Main, its Main machine and
   Start. Egg → Main is shown in the hierarchy; the machine's initial connection
   is visible on the logic canvas.
2. Select **State** in the palette and click free space inside the machine. Select
   the new State and rename it in the inspector. It has no automatic transition.
3. In Start, click **Add trigger**, choose **A / Pressed**, and add it. Its output
   starts unconnected. Drag that output to the new State's green input. The
   inspector destination selector provides the same operation.
4. Click **Run**, then **A** in the preview controls. The destination State should
   highlight. The device display is blank because no graphics have been authored.
5. Select the initial connection and choose **Disconnect entry**. Reconnect by
   dragging Initial State's output to a State. State and trigger deletion are in
   the inspector; machine deletion explicitly includes its contained States.
   Undo/Redo are visible in the toolbar. No replacement entries are invented.
6. **Save** stores the public project archive in this browser's IndexedDB.
   **Download** saves the current project and downloads a portable ZIP. **Open**
   offers both browser-saved projects and uploaded project ZIPs.
7. Save with a trigger unwired, reload the page and reopen it. The unfinished work
   should remain editable. **Run** can refuse unfinished executable logic; Problems
   exposes the returned execution issues separately from device-export issues.

Machine/State placement is click-to-place, then switches back to Select. Clicking
existing content also selects it for editing; a machine's empty body remains the
State placement target while that tool is active. Dragging only moves an item.
Selection uses a blue outline, independently of the active State's green border.
Palette placement never guesses connections. Machine bounds grow to contain
their States. Select tools, connection controls, deletion and history are visible;
no essential action requires hover, right-click or a keyboard shortcut.

Dragging canvas background pans; wheel/pinch zooms. Fit view and zoom buttons are
visible. The inspector can be collapsed, and is bounded on narrow screens. Touch
controls are provided, but physical tablet usability has not been accepted yet.

## Unfinished connections

The Problems button distinguishes **unfinished connections** from other errors.
Each unfinished item names its Scene, machine, State and trigger, explains what
needs connecting, and offers **Show output to connect**. This opens Logic,
selects the trigger, focuses its source State and highlights its output. The
inspector offers the existing destination control or explicit Stay. Original
backend diagnostics are retained under Technical details; unfamiliar errors
remain visible. Studio lists all known unwired responses, even when validation
reports only the first. Connecting clears the notice; Undo restores it.

This is presentation only: no automatic wiring, source cleanup or readiness
changes. Save remains available for unfinished authoring. Run still uses public
backend validation.

## Try sprite placement and movement

1. Open **Assets → Import PNG** and choose a single sprite (up to 168 × 144).
   Studio converts it to black/white, retaining transparency. Spritesheet slicing
   and animation authoring are not exposed in this browser slice.
2. Choose **Place in Scene** on the sprite and click inside Main's device canvas.
   Placement returns to Select. Click or drag the object to select/move it; its
   name, sprite, initial position and visibility are in the inspector. Objects
   also appear in the hierarchy. Selecting there does not switch workspaces.
3. The generic **Object** palette tool places a placeholder without choosing
   artwork. Choose its sprite in the inspector. Sprite assignment updates bounds
   atomically while retaining the object identity and State overrides.
4. In **Logic**, select the existing A transition, then **Add action to transition**.
   Alternatively, select **Action** in the palette and click its line. The diamond
   belongs to the line; it is not a State and has no separate input/output sockets.
5. Choose **Move object**, select the object, and set **Right = 8, Up = 0**.
   Negative amounts move left/down. **Set object position** instead uses absolute
   coordinates measured from the top-left. Choosing the target declares this
   machine's position ownership; an existing different owner is never stolen.
6. Run and press A: the preview sprite moves eight pixels right and the transition
   reaches its existing destination. Scene placement continues to show the authored
   starting appearance. For repeated A moves, explicitly choose **Stay** as the
   response destination; Studio does not invent this connection.
7. Undo/Redo cover import, placement, properties and actions. Deleting an action
   preserves its transition; disconnecting/reconnecting preserves its actions.
   Incomplete object/action references remain saveable and appear in Problems.
   Save/Download and reopen retain artwork, objects and response actions.

Importing and placing artwork creates no machines, input handlers or actions.
All gameplay edits use public transactions; the public browser file transport
only stages PNG files. Nothing is written to the user's original project.

## State cards and connections

Browser State cards use the desktop PeepShow presentation: four green corner
entries, physical input controls, trigger sockets and dynamic trigger rows.
Use Add trigger → Inputs to reveal the controller; exposure does not generate logic.
Existing controls select their authored response. Multiple responses on one input
(e.g. press and release) have separate labelled rows and output sockets.

Drag a trigger socket to any green entry corner on the same State to author a
self-transition, or to a State in the same machine. Self-loops run around the card
and keep ordered action diamonds on the wire. An explicit Stay also renders back
to its source State; a rejected flowchart check remains Blocked, not a return action.

Drag an existing destination arrow to another corner of that same State to move
its entry point. This is Studio layout only: it preserves preview, supports local
undo/redo and is included in explicit Save/download. It does not retarget the
transition to a different State. Unpinned connections choose a nearby corner;
explicit corner choices are retained. Existing archives without corner metadata
remain readable. Machine bounds account for the full State-card dimensions.

The headless checks cover same-State public execution on repeated A presses,
actions preserved by wiring, same-machine connection validation, loops outside
the State body, and corner metadata archive round-tripping/local undo/redo.
They do not establish actual pointer/touch usability.

## Add a check before movement

1. In **Logic**, select **Flowchart** in the palette and click the existing A
   transition line. This deliberately inserts a blank flowchart before its
   actions; it keeps those actions and the destination. Clicking empty canvas
   instead places an unwired flowchart. Drag a trigger output to its input, or
   choose the trigger in its inspector, when ready to connect it.
2. Select the flowchart. **Flowchart source & presets** in its inspector chooses a
   shared project definition or **Copy preset: Variable check**, which creates a new editable project copy.
   Alternatively use **Add condition** on the blank flowchart, or select its
   contextual **Condition** palette tool and click the blank flowchart.
3. Choose/create a number variable and set the comparison and value. A variable
   is created only on the explicit **Create variable and use it** action. Its
   initial value is under its variable details. It is a project variable and is
   retained across Scene changes; starting a new Run uses its initial value.
4. At normal/close zoom the selected flowchart shows its check inside its boundary:
   green True leads to Pass, red False leads to **Blocked — No State change**.
   At distant zoom it is compact. Selection sets editing context; zoom never
   changes connections or selects a different item. **Logic tools** returns the
   main palette. Dragging a flowchart only moves its Studio layout.
5. The numbered move diamond stays on the Pass connection. Run with a false
   comparison: neither movement nor a State change should happen. Make the
   comparison true, Run again and press A: the existing movement/destination run.
   For example, `steps` initially 0 compared with 1 using Equals blocks; compared
   with 0 it passes. This is a public worker check, not a GUI simulation.
6. Place another flowchart and select the existing definition to share its check.
   Its variable/value and wiring are independent. Editing the comparison or name
   changes every placement of that definition. A preset makes a separate copy.
7. A missing variable is shown in Problems with **Show flowchart**. Unfinished and
   unwired work can be saved. An unused definition does not invent a handler or
   activate logic. **Remove from transition** explicitly bypasses the check while
   retaining the original actions/destination. **Delete placement** instead leaves
   the response disconnected, retaining its actions and the project definition.
   Undo restores the previous wiring.

This slice supports one number-variable comparison flowchart before the actions
of a response, with Pass and Blocked outcomes. It is not yet a general multi-node
flowchart editor: additional decision branches, arbitrary flow actions, nested
calls, other parameter types and custom output wiring still need controls.
Existing more complex definitions are preserved. No backend bundle change is
needed; save before refreshing the browser to load Studio changes.

## Shell and presentation

The browser retains the desktop shell: emulator/project at left, file actions,
Studio branding, workspace selectors and global controls in one top toolbar.
Original artwork is bundled under `browser/public/topbar-icons` and `tool-icons`.
Only implemented browser workspaces appear. Settings contains Application colour, which changes application
chrome as a local UI preference. It does not change or save project source.
Run/Pause/Resume/Stop live with the emulator, without duplicate main-toolbar
controls. The emulator toolbar icon only shows or hides the device.
Both side panes have visible resizable dividers and toolbar visibility controls.
Emulator show/hide does not alter the hierarchy width or stop preview. Its display
fills that pane, with directional buttons, centred transport/Start and face buttons
following the desktop arrangement. Narrow screens retain the toolbar groups with
horizontal scrolling and use independently toggleable side panes over the canvas.
Palettes use the established dark treatment. Normal canvases/properties do not
carry persistent instructions for selecting, placing, dragging or panning.
Actionable diagnostics and actual configuration constraints remain available.

This shell update adds React state: **save, refresh the browser and reopen the
saved project** when testing it. No backend or dev-server restart is required.
Build and headless worker tests do not validate visual layout or touch usability;
those remain user acceptance checks.

## Persistence and preview

- The hierarchy and inspector have draggable edge separators (mouse or touch;
  keyboard arrows are also supported). Their independent widths are browser UI
  preferences, independent
  of project Save, undo history and preview. Selecting a different item scrolls
  its properties to the top. Flowchart checks show variable/comparison/value
  first; source/presets and connections collapse once configured. Shared-use
  notices appear only for definitions with multiple placements.

- **Reload guidance:** ordinary interface Fast Refresh needs no manual reload.
  The page owns one worker, one initialization and one preview consumer; React
  cleanup/rebinding does not destroy them. The live project, backend history,
  preview input generations and audio consumer stay with that session. This is
  memory retention, not autosave or source reconstruction.
- Changes to the browser backend client/preview consumer or bundled runtime need
  **Save/Download, browser refresh, then reopen the saved project** to start the
  new implementation. Vite/server configuration changes additionally need a
  dev-server restart. Changes that force a full React component remount also
  need an explicit Save/refresh/reopen, with notice before applying those changes.
  A full browser refresh discards unsaved session state.
  The initial session-lifetime repair itself needs one refresh/reopen; it cannot
  recover a worker already destroyed by the old code.
- The project session has explicit empty, editing, choosing, loading and recovery
  states. Only editing displays the hierarchy, workspace tools, canvas and
  inspector. Open another project is a separate screen: Cancel returns to the
  current document and selection without loading or saving it. Choosing a project
  leaves preview running, with Pause/Resume and Stop available in the chooser.
- Failed operations display their actual error. Only a Run-readiness refusal
  automatically opens Problems. `PROJECT_NOT_LOADED` removes stale editing
  controls and shows persistent recovery; dismissing the error cannot restore the
  stale canvas. Worker failure is observed even without an edit and requires a
  refresh/reopen. A failed dispatched load/create also leaves recovery visible
  because Studio cannot assume the previous backend project survived. Archive
  decoding/import errors before dispatch retain the existing project.
- Queued edits are bound to the project session that accepted them. Losing or
  replacing that session invalidates them. No automatic load, project replay,
  replacement or hidden Save is performed. Unfinished logic remains editable and
  saveable; it is not a lost session.

- There is **no autosave**. Edits remain in the browser session until explicit Save
  or Download. Replacing dirty work requires a visible discard choice. Closing the
  tab warns when possible, but browser termination can still lose unsaved work.
- Browser storage belongs to the current origin/browser profile. Download project
  archives for backups or moving between devices. Browser storage is not cloud sync.
- The name in the browser project header is Studio's browser-library/download label;
  it does not rename internal project IDs or gameplay references.
- Public authoring transactions use the latest returned revision and are serialized
  with preview operations. Logic and local layout steps share one chronological
  Undo/Redo toolbar. Undoing a move does not invoke backend undo.
- **Machine positions are Studio-owned.** Save and Download put them, with child
  positions, in `.peep-studio-browser.json` inside the project ZIP. Studio reads
  and removes this sidecar before importing the gameplay archive into PeepOS.
  Source entries are preserved byte-for-byte. Older projects without the sidecar
  retain their existing positions as initial layout; saving adds Studio metadata
  without rewriting their gameplay definitions. Layout does not autosave.
- Preview renders the backend framebuffer and highlights returned machine States.
  The emulator docks above the hierarchy in the left project pane, following
  Electron's layout. Run reveals it; the Emulator toolbar button shows/hides it
  independently of the inspector. The device keeps its directional pad, A/B,
  L/R, Start and Run/Pause/Resume/Stop together. Its input controls collapse,
  and the hierarchy sits beneath the device in the scrollable left pane. Runtime State details
  are available in the device's collapsed details rather than the inspector.
  Hiding/collapsing the dock releases held host input through the current snapshot
  but neither pauses nor stops preview. Scene labels follow the running Scene,
  independently of the Scene selected for editing.
  It does not run a Studio game engine. Gameplay edits stop preview with a visible
  reason. Moving States or machine frames (empty or populated) sends no backend
  authoring commands. Moves and their undo/redo preserve the running game.
  Clicking away or hiding the browser tab does not pause preview. Studio clears
  held buttons and synchronizes the actual held-input snapshot without inventing
  gameplay release events. Pause is an explicit toolbar/emulator control.
  Resume uses the public resume operation; it does not reset the game. Preview
  errors stay visible beside its controls rather than only in the footer.
  Browsers may throttle or suspend hidden pages; Studio does not deliberately
  suspend the game on blur and cannot guarantee background wall-clock timing.
- The host retains input generations/held snapshots and acknowledges audio stopping
  only after Web Audio sources have ended. The first slice has no audio authoring
  controls. Physical audio, menu interruption and Android still need acceptance.

## Runtime and contracts

Both are pinned to `81112f9667da4683d0271e25fe984895aaf6095a` (API140/protocol1).
Start reading contracts at `vendor/peepos-contract/contracts/README.md`. The runtime
README is installed at `browser/public/peepos/README.md`; never edit delivered files.

`browser/runtime-release.json` records the release, full source revision and
SHA-256 hashes. `scripts/install-browser-runtime.cjs` downloads from the GitHub
release, verifies the exact archive, manifest and every listed resource, then
replaces the installed directory. Download/staging/backup storage stays under
`.peepos-browser-download/` in Studio. Failure before publication preserves the
installed runtime; publication failure attempts rollback and retains a blocked
backup. An interrupted installation leaves a lock: inspect/recover it before
retrying, rather than deleting a surviving backup.

If the repository is private, existing GitHub Git credentials or `GH_TOKEN`/
`GITHUB_TOKEN` are used in memory. Never commit credentials. A downloaded archive
can also be supplied as a **Studio-relative** path:

```powershell
node scripts/install-browser-runtime.cjs dist-test/runtime-download/peepos-browser-api140.zip
npm run browser:verify
```

Runtime files are ignored in source control; the verified installer and exact pin
are committed. The full contract snapshot is committed and readable offline.
An installed runtime can be verified and built offline. A fresh source checkout
requires obtaining the pinned runtime once. Startup never updates either pin.

## Build and deployment

```powershell
npm run browser:build
```

Deploy **all of `dist-browser/`**, including `peepos/`, over HTTPS. The build checks
the installed runtime and copies it intact. No remote Python/backend service is
required. Serve `.mjs`/`.js` as JavaScript, `.wasm` as `application/wasm` and `.json`
as JSON. Missing `/peepos/` files must return 404, never the app's HTML fallback.
For CSP allow worker/connect from self and WebAssembly compilation as documented
in the bundled README. This slice has no service worker or offline reload cache.

## Verification and limits

```powershell
npm run test:browser
node scripts/sync-peepos-contract.cjs --verify --hello dist-test/browser/hello.json
npm run browser:build
```

The tests use an invisible Chromium **backend harness**, not automation of Studio's
interface. They exercise the actual packaged worker, public commands and Studio's
preview consumer with temporary generated projects inside `dist-test/`. They verify
construction, an actual A-driven State change, unfinished Save and Run refusal,
fresh-worker archive reopen, layout preservation, undo/redo, stale revision refusal,
entry disconnection, deletion, preview stopping and no external runtime requests.
The sprite slice also verifies PNG transport/conversion, placement without logic
generation, unfinished objects/actions, actual framebuffer movement on A, action
deletion/reconnection and fresh-worker archive reopen.
Installer tests cover unsafe archive paths and preservation after a rejected update.

These results do **not** establish mouse/touch usability, Android support, physical
audio or hardware qualification. The visible workflow above is the user's next
acceptance exercise.

Terminal-order machine/State/input responses, move/set-position actions and the
single-comparison typed flowchart described above are editable in this slice.
Broader branching responses remain preserved and identified as response graphs;
connection editing refuses to overwrite them. Older execution
models are not migrated. Maps, broader flowcharts, reusable behaviors, groups,
combat, inventory and graphical menus still need their authoring controls. There
is no device Export control yet; authoring or Run success is not export readiness.

Continue by testing this small workflow before expanding the palette. Do not use
completed example imports or user-project edits as substitutes for construction.


State control exposure follows the desktop interaction: a basic State has no
physical controls. Add trigger → Inputs reveals the whole controller (L/R,
Start, A/B and directions) with stems and sockets. This is Studio layout only,
persisted with explicit Save and local undo/redo. Unused controls are pale and
unused sockets pink; authored buttons are orange and sockets red. Green corners
are State entries. Dragging a socket to a destination creates the public response;
unused sockets do not block Run. Existing physical responses reveal the controller
without generating more responses. Never silently delete authored logic.
