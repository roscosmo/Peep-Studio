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

## Persistence and preview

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
  It does not run a Studio game engine. Gameplay edits stop preview with a visible
  reason. Moving States or machine frames (empty or populated) sends no backend
  authoring commands. Moves and their undo/redo preserve the running game.
  Losing browser focus
  pauses the session, retains its last frame/State, and offers Resume or Stop.
  Resume uses the public resume operation; it does not reset the game. Preview
  errors stay visible beside its controls rather than only in the footer.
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

Terminal-order machine/State/input responses and linear move/set-position actions
are editable in this slice. Branching responses remain preserved and identified
as response graphs; connection editing refuses to overwrite them. Older execution
models are not migrated. Maps, flowcharts, reusable behaviors, groups,
combat, inventory and graphical menus still need their authoring controls. There
is no device Export control yet; authoring or Run success is not export readiness.

Continue by testing this small workflow before expanding the palette. Do not use
completed example imports or user-project edits as substitutes for construction.
