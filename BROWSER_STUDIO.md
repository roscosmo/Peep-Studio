# Browser Studio — first authoring slice

## Emulator and debugger integration principle — 2 December 2026

**Peep Studio's emulator and authoring debugger are an abstraction layer above PeepOS. They must run the same authored program, but Studio may display its execution in a more user-friendly and logical manner.**

PeepOS remains authoritative for program semantics and execution results. Studio owns how authors observe and step through that execution: source-level action highlights, readable values, pause/step controls, and visual or audio presentation of an action's effects. The authoring experience need not reproduce hardware stepping, internal compiler nodes, transaction boundaries or the timing of committed framebuffers.

For example, when a Move has executed in a pending transaction, Studio should show its recorded effect at the Move action step, even if PeepOS commits the framebuffer only when the response finishes. Studio may adapt runtime receipts and map internal checkpoints back to the authored graph. Preserve the raw evidence for diagnostics; distinguish pending presentation from committed state, and clear it appropriately on abort/reset.

This presentation layer must preserve the authored order, conditions, inputs, outcomes and gameplay timing of the same program. It must not invent successful execution, bypass validation, or introduce different game rules. A presentation or trace-format mismatch is Studio integration work, not automatically an OS capability blocker. Escalate only when the execution capability or evidence actually needed is unavailable after checking what Studio can adapt.


## API168 prefab visibility and persistent appearance — 2 December 2026

Runtime and all 500 imported contract files pin `241ebccbcfecda8f619ed4b5004edffac37967ab`, API168 / protocol 1. Archive SHA-256 verified against the published checksum: `b11f8894c49bece856c1eb42246b4f29e850059a02e5dcdc10b89561269e6f77`. Fresh worker initialization verifies source and contract revisions and captures discovery in `dist-test/debugger/presentation-discovery.json`.

Behaviour actions expose Show / hide object, Set inversion, Set object artwork, Restore object artwork, and Select base artwork / animation. Self and named owned visual bindings replace arbitrary Scene-object targets. Object inspector → Logic → Behaviour attachment → Visual bindings edits each instance's aliases. Callable appearance actions use writable `visual` parameters. One-shot completion callbacks, prefab projectiles and coordinated attacks remain unavailable. Hide is visual-only; no implicit collision, targeting or lifecycle changes.

`tests/browser-api168-appearance.cjs` uses the packaged worker and mounted inspector: two instances share one behaviour; tests cover isolation, Self/named bindings, static frame restore, animation advancement, history, archive reopen, and selector-conflict diagnostics. Direct appearance builds and callable visibility/inversion/frame/clear/static-selection builds pass. A persistent-frame package rebuilds identically after archive reopen. The original Dungeon attack still passes 37 snapshots through 1750 ms. Runtime/snapshot integrity tests: 13 pass. Target capability tests: 2 pass. Production browser build passes.

**Remaining OS dependency:** animation referenced only by `object.select_visual` in a callable flow previews successfully but export fails `PACKAGE_NOT_READY: SMG1: behavior select_visual references unknown animation`. Direct behaviour animation selection builds. A separately authored control with the animation also bound as an object default builds; Studio does not generate that workaround. Exact reproduction and handoff: `browser/API168_APPEARANCE_HANDOFF.md`; project archive and full error in `dist-test/browser/api168-appearance.*`.

Save applied work before reloading Studio to instantiate the new worker. No new Studio hardware or Android qualification. Visibility packages require ISM1 v8 firmware; persistent appearance requires v9.


## API166 coordinated-presentation runtime correction — 2 December 2026

Runtime and offline contracts now pin `ec5e27390ef9fdc1997d7e7cb3cbe67cb4ca402a` (API166, protocol 1). ZIP SHA-256 verified against OS release. Fresh worker initialization verifies both source and contract revisions. The unchanged `Peep Studio production tests/Dungeon.peepproj.zip` passes `tests/run-dungeon-attack-probe.cjs`: A press starts Sword, attachment places sword 32 pixels ahead, 50 ms advances pass the former 750 ms failure and continue through 1750 ms, completion returns the controller to Idle. Evidence: `dist-test/debugger/dungeon-attack-probe.json`. No authored workarounds or firmware changes. Browser build and all 10 contract-sync tests pass. Existing browser sessions need a reload to instantiate the updated worker; save applied work first. Android/hardware not newly qualified by Studio.


Historical pin (1 December): **API166**, revision `59c785e9259576b264fc104021c43a8c08fab2d0`, protocol 1. The runtime ZIP hash is `1b20ee1a4cfc318b599fd3d9a47fe42a22be2473892c45c6b19bf81e84488e9b`; manifest hash is `861572ac785ac0907f8de33149f49efa1204345b95ddc8d13fcdff19867b89d4`. All 500 contract files and 22 runtime files verified; fresh worker discovery matches API166/protocol 1.

Scene properties now separate Directional input (four/eight-way) from Joystick gestures (Legacy events / Return to centre). New Studio projects explicitly select neutral_gesture_v1; opening existing projects never migrates their profile. The profile belongs to the Scene, not the State: replacing a State does not change it. The open Dungeon project in Firefox was not modified. Save it before refresh, then select Main / Four-way / Return to centre and explicitly Save.

A/B/L/R emulator controls submit accepted down/up edges through project.preview_button_edge; the worker owns immediate Press, Short Press, Long Press, Release and Repeat timing. No per-binding threshold. Add trigger supports separate named event kinds on the same physical button. Neutral joystick controls submit public samples including actual neutral, with focus identity and monotonic sequence. Dragging around the direction pad changes stick position without inserting artificial neutral. Only Press is offered for neutral joystick triggers. Explicit logical injection is separately labelled in Logic Debug; neutral joystick bypass injection is not offered.

Pause Everything freezes gesture time; Pause Next services the OS deadlines. Retain ordered input_events and timer_events across host acknowledgements. Re-establish actual neutral after debugger startup and a released stick after pending work, without replaying queued directions or implementing a Studio gesture latch. Stale captured button focus is rejected. The thicker State border and rounded internal connectors remain theme-aware.

API166 evidence: dist-test/debugger/api166-input.json and api166-hello.json; dist-test/api166-input.log (worker plus mounted authoring); api166-browser.log (160 core tests plus packaged-worker workflows); api166-debugger.log (worker/audio/visual/group and mounted debugger controls); api166-contract-tests.log (10 integrity tests); api166-build.log. Tests mute Electron audio. Physical Dungeon hardware acceptance remains for the author; the OS release's accepted hardware fixture is separate evidence.

Historical [API165 integration checkpoint](browser/API165_INTEGRATION.md) records the previous runtime increment and remaining unrelated authoring work.

Current drag correction (28 November): artwork retains its drop position until the authoring response is adopted, eliminating the temporary return to old coordinates. Seven fresh-project GUI checks sample frames with delayed real worker requests across eight visual forms, then verify rapid drops, history, refusal recovery, workspace exit and Save/reopen. [Evidence and author checks](browser/PLACEMENT_DRAG.md).

Current snap correction (28 November): Scene Snap 8 px persists across workspace changes and page reload/reopen. Selecting artwork, toggling snap and returning to Scene no longer round existing coordinates. Deliberate dragging preserves untouched axes and supports one-pixel changes with exact history. Nine fresh-project GUI checks reproduce the old reset/click movement and verify source, preview and reopening after the fix. [Evidence and author checks](browser/PLACEMENT_SNAP.md).

Current inspector cleanup (28 November): selected sprites now use the same grouped thumbnail/search/filter picker as the Sprite tool, including static/animated selection. A dedicated current-artwork preview and full source name stay above the library independently of filtering or scrolling. Its row expands/collapses the entire browser; placed objects start collapsed and the Sprite tool starts expanded. Painting tools and selected artwork share compact paint/fill fields and paired geometry; Text font fields and Line direction labels are tidied. Sixteen fresh-project GUI checks cover every tool, normal asset/animation authoring, content swaps/history, runtime pixels, Save/reopen and dark/narrow layouts. [Current inspector author checks](browser/PLACEMENT_INSPECTORS.md).

Current theme correction (28 November): primary panel boundaries share one 6 px divider width and the active application colour. Settings has independent Light mode colour and Dark mode colour preferences; toolbar/footer, sidebar edges, the placement split, Settings and docked/floating emulator use the same active colour. Existing light preferences are preserved; dark starts from the existing dark toolbar colour. Seven isolated GUI checks cover persistence, matching dimensions/colours and zero project/history/preview side effects.

Current Scene placement correction (27 November): Filled edits now capture the actual checkbox choice before queued authoring. Sprite remains active for repeated stamping over existing artwork. Scene inspector shows properties above Layers in a resizable split with independent scrolling and a remembered divider matching the main panels’ 6 px thickness and active application colour, a single artwork stack without runtime-band headings, drag/forward/backward reorder, row-icon visibility and deletion, with history and explicit Save/reopen. Placement properties show only the selected artwork or active painting tool; no selection leaves them clear, without Scene/Logic management controls. Properties omits the redundant Layer and Visible controls. Existing source keeps its composition on opening, cross-band reordering follows the single stack, and new artwork joins its front. Canvas drawing follows runtime layer/z precedence. Fresh-project GUI and 32-object public-worker evidence are recorded in [Scene layers](browser/SCENE_LAYERS.md); author review remains pending.

Current correction (27 November): panel collapse controls now live on each panel with corner reopen icons, and the toolbar uses spacing rather than a divider. Text boxes retain their authored size through font switches and expose Width/Height for both system and imported text. The Scene canvas **View background** is now editor metadata: no runtime edit, preview stop, compilation or thumbnail invalidation. Actual API159 **Game background** remains in Scene properties; existing saved mismatches get an explicit repair before audio preparation. [Updated author checks](browser/HOUSEKEEPING_CHECKLIST.md).

Current housekeeping (27 November): launch/project toolbar positions are shared, icons restored to a larger size, workspaces ordered Scene flow → Scene → Logic → Map → Assets, and Scene-flow icons use Studio artwork. Scene placement now uses Sprite for static/animated assets and exposes Black/White painting choices. Assets → Fonts imports TTF/OTF sources; Text chooses the actual PeepOS system font or bakes an imported font to editable bitmap artwork. Font and text history, explicit Save/reopen, exact system-glyph/framebuffer equality, strict Run and an explicitly authored map-package Build pass. [Author checklist and test commands](browser/HOUSEKEEPING_CHECKLIST.md). Author verification remains pending.

Current presentation increment: [Scene Background authoring](browser/SCENE_BACKGROUNDS.md) adds White/Black/Map Scene properties, White/Black canvas rendering, incomplete-source repair and selective cache invalidation. Eleven fresh-project GUI checks pass. The authored Map camera view now appears beneath separately editable artwork using the existing Map renderer, with no OS update. The earlier render-hook blocker was withdrawn; see browser/SCENE_BACKGROUNDS.md for twelve GUI checks and ten worker pixel/source comparisons.

Current pin (26 November): **API159**, revision `06d9e76c4ad443f53ec41a0f9171406a65380c45`, protocol 1. [Integration evidence](browser/API159_INTEGRATION.md) supersedes older pin/status statements below; [bringup plan](browser/API159_BRINGUP.md) separates the new background/alignment/join controls from the completed worker integration. Non-map preview works, but this terminal-order target still requires map-bound Scenes for Build.

Current action increment (25 November): [standalone actions](browser/STAGED_ACTIONS.md) can be placed/configured before path attachment, moved between transitions or staged again, with history and explicit Save/reopen. The fresh-project GUI journey passes 11 checks. Author verification remains pending.

Current Logic increment (25 November): [workspace staging](browser/LOGIC_WORKSPACE.md) covers background State/flow/Go to Scene configuration, connection-based membership, last-link detachment, history and explicit Save/reopen. It supersedes the older placement-based ownership and immediate detached-exit publication descriptions below. That increment originally used API157; the current pin is recorded above.

## Current pin: API157 — 25 November 2026

Worker and contracts both pin `7db10aa90b83b934d1858180afa9c9c457897a59`, API157/protocol 1. See [browser/API157_INTEGRATION.md](browser/API157_INTEGRATION.md) for artifact checksums, tested integration scope and checkpoint commands. Scene deletion and targeted thumbnails are now public backend capabilities. The Scene delete inspector control now passes its fresh-project GUI lifecycle (see browser/SCENE_FLOW.md); targeted thumbnail UI remains next; historical API154 blocker statements below are superseded. Typed received values and callable bindings are available through discovery, not yet through new Studio controls. Save/download existing work before refreshing, then reopen to start the new worker. No separate backend process restart is required.


## Scene flow reconstruction — 24 November 2026

After the author's screenshot review, cards now follow the compact specimen and show full movable exit labels beside their paths. Run problems name the Scene/machine, explain the missing machine, State or Start wiring, and navigate directly to the repair. The actual New → Scene link → repair each Run issue → A transition → Save/reopen journey is now exercised by `npm run test:browser:authoring` (13 checks plus inspected screenshots). It also caught and fixed the first-machine edit crash on an empty Scene. See [browser/SCENE_FLOW.md](browser/SCENE_FLOW.md) for current evidence. Author visual acceptance and tablet qualification remain separate.

New/Open now starts in Scene flow. Empty V2 Scene placement, naming, opening, explicit package entry and portable local arrangement are implemented. Scene exits are created from an on-card socket, retargeted through wiring, and bound from local responses/Out/Blocked flow outputs. Their labelled layout grips stay on canvas. References, disconnect and guarded removal live in contextual properties. Entry previews remain explicitly refreshed and cached. See [browser/SCENE_FLOW.md](browser/SCENE_FLOW.md) for scope and verification: public non-map/map Scene transitions pass preview, while the three-Scene map export fixture hits a reproduced metadata/context admission refusal even without Scene endings. Scene deletion still needs a public operation. Save/download then refresh for frontend changes; backend is unchanged. Current exit GUI/touch/visual acceptance remains pending author review.

## Diagnostics foundation — 24 November 2026

Settings -> Diagnostics now exposes bounded operation/timing snapshots and JSON export, also available from operation errors with trace IDs. Runtime requests, semantic edits, local layout history, actual builds/preview resets/render requests, emulator drawing and initial owned resources are measured. No diagnostic polling, request payload retention or project Save side effect. See [browser/DIAGNOSTICS.md](browser/DIAGNOSTICS.md) for coverage and remaining work. Save/download then refresh Studio for the frontend update; backend is unchanged. Long-session responsiveness and tablet qualification remain pending.

## Browser harness repair — 24 November 2026

`npm run test:browser` now passes on API153: 144 model tests, target-policy/watcher/inspector checks, strict browser type checking, and packaged-worker authoring, map, camera, placement, session and reusable-behaviour workflows. The earlier CommonJS compilation failure recorded below is resolved. This is coverage of this runner, not every standalone browser test or tablet/hardware qualification. Production browser build also passes.

Inspector and model test artifacts now use Vite with explicit CommonJS entry paths; generated directories are cleaned, avoiding TypeScript inferred-root changes leaving stale flat artifacts in use. Browser source remains strictly type-checked under its ESNext/Bundler configuration. Fixtures now explicitly select the condition, include the duplicated source object, distinguish camera tool/visibility controls, use current local/shared flow semantics and compare the actual API with the runtime pin.

The refreshed tests exposed two application defects: ownership updates could restore the old shared-flow link after choosing a preset; the Animation placement palette entry was missing despite the implemented workflow. Both are repaired and covered by the worker regressions. No user project was opened or changed. Refresh Studio for these frontend fixes; the API153 worker is unchanged from the integration above/below.

## API153 integration — 24 November 2026

Runtime and 456-file contract snapshot pin `3748b29f02d999437cc6648f979bc5a6b753b721`, API153/protocol 1. ZIP SHA-256: `4d32bf250129409b01504045003c8df809b4c8d9cb3b6f8da830b515b539794b`. Offline integrity and fresh hosted-worker identity/target registry checks pass. Production build and isolated hosted New/Save/reload/archive reopen/Run/Stop pass. Contract sync/runtime installer tests: 13 pass. Target-policy test passes. Aggregate browser runner currently stops compiling its CommonJS inspector harness because it traverses runtime.ts (import.meta); it is not a passing full regression claim.

Studio consumes target_issues with exact paths in Problems. Local callable action choices now use target_authoring support and exclude target-unsupported camera/visibility and typed send contexts. Ordinary logic tools require supported contexts. Existing compatibility source is preserved; no generated package-readiness content. Hardware status and build projections remain independent. Broader reconstruction controls must use this registry plus their narrower schemas, not host-preview flags.

The existing ordered-group regression also passes against API153: two enemies move in order, explicit self destination, complete object deletion, undo/redo and fresh-worker archive reopen; repeated builds agree (3,344 bytes). This tests a disposable fixture, not the user's project or new hardware qualification.

Save/download your current session, refresh the browser to load the new worker, then reopen. No companion/backend server restart is required. No new Android or hardware qualification.

## Build game

Use **Build game** in the file toolbar to compile the current session and download a `.egg`. Save and Download project remain source-project operations. Build neither saves the project nor restarts preview. Returned bytes are checked against the backend checksum; errors appear in Project problems.

Historical API151 native-map test result (not a general API152 export restriction): a disposable one-map project returned `MAP_ENCODING_UNSUPPORTED: private world logic requires exactly one map asset`. This is recorded in the authoring plan; the UI does not bypass the compiler. API152 now passes the configured two-enemy map/group export regression described below. The original minimal-map fixture remains a separate test case.

## Current authoring roadmap

See [Browser authoring implementation plan — API151](BROWSER_AUTHORING_PLAN.md) for the agreed model, coverage audit and delivery order. It supersedes historical slice priorities below; Animated Move is not the immediate next slice.


## Current runtime baseline — 18 November 2026

The browser and contract snapshot now pin API152, protocol 1, revision
`e1083629d01c83c9754ff17a317106a4f4afd40f`. Runtime ZIP SHA-256:
`312aa061edfe076525fdadde4a3f3085bddcf392f47a9e2b4b94e3be6d63310d`.
The published bundle was verified and installed in its revision-specific directory.
Save before reloading an existing browser session; worker replacement loses its
in-memory project. Open the saved project after reload. No project migration or
implicit Save is performed.

Production `/peep-studio/` acceptance passes exact live API/protocol/source/contract
identity, New project, browser Save, reload, archive reopen and preview Run/Stop,
with no missing resources or external requests. `npm run website:package` includes
this acceptance and only packages the pinned runtime. This is baseline acceptance,
not completed Animated Move/projectile authoring acceptance or Android qualification.

API152 discovery verifies group continuation `response_graph`, RSP1 revision 10,
explicit State destinations and actions after groups. The existing wire after a
group action is its Completed continuation; source and destinations are preserved.
No relay handlers or Stay substitution are introduced.

`tests/browser-api152-group-export.cjs` passes public construction of two enemies,
ordered movement, explicit self-transition, undo/redo, archive save/reopen and
identical package builds (3,352 bytes). Evidence: `dist-test/browser/api152-group-export.json`.
This is a disposable regression, not a retest of the user's original dungeon.
New continuation eggs require matching RSP1 v10 firmware and reinstall after
flashing (receipt compatibility 23). Physical hardware and Android are not qualified
by Studio's desktop browser tests.

Fresh discovery confirms Animated Move in ordinary and reusable responses, with
Self and local completion inputs for reusable definitions. Callable-flow starts
are unsupported. Projectiles support ordinary terminal-order responses only;
reusable and callable-flow launches are unsupported. Both admit unfinished saved
source and preserve references on definition removal. Export remains subject to
loaded Scene readiness, resource admission and explicit Build.

Remaining Studio authoring work: Animated Move action settings and explicit arrival
connections, movement-busy checks, then projectile visual/shooter/target settings,
typed impact and Hit/Miss/Blocked completion connections. Keep these on ordinary
action inspectors and selection tracing; do not generate relay wiring or frontend
movement/completion logic. Verify from-empty authoring, unfinished save/reopen,
history, independent enemies, interruptions and explicit export before claiming
these workflows complete. Contract: `vendor/peepos-contract/docs/11 Development Tools/Animated_Move_Projectile_API151_GUI_Handoff.md`.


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

1. Open **Assets → Import PNG** and choose a sprite or spritesheet.
   The inline preview exposes frame width/height, X/Y margins and spacing. It
   shows every complete slice before **Import sheet**; Cancel leaves the project
   unchanged. Conversion remains black/white with transparency. The sheet itself
   can exceed device dimensions; each frame currently fits within 168 × 144.
   Import stores one complete image source with stable frame references.
   Sheets stay grouped in Assets; zoom, click a frame, or drag a rectangular
   selection. Shift-click also selects a rectangle. Frame selection changes no
   source and does not consume frames. Animation creation is the next slice.
2. Select one frame and choose **Place in Scene** on its sheet and click inside Main's device canvas.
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

Both are pinned to `1cfac44e90044631b82ccf11ea8320eefa5818a3` (API143/protocol1).
Start reading contracts at `vendor/peepos-contract/contracts/README.md`. The runtime
README is installed at `browser/public/peepos/1cfac44e90044631b82ccf11ea8320eefa5818a3/README.md`; never edit delivered files.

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

### Spritesheet acceptance

Public-worker tests import a 256 × 128 sheet containing 512 frames, assign a
frame to an existing object, undo/redo, save and reopen in a fresh worker. The
complete source sheet and all frame references must survive. Slicing tests cover
margins, spacing, row-major order, invalid dimensions and reverse rectangular
selection. These checks do not establish mouse/touch usability; verify the visible
import preview, frame picker and object appearance through Studio.

## Browser Map workspace

The top-bar Map icon opens a dedicated native map editor. It follows the desktop
layout: map properties first in the dark palette, then selection, paint, bucket
and erase; BG1/BG2/Collision selection and independent visibility controls are in
one top bar. The tile picker is in the inspector, never a popout or another import.

1. Open Map and create a named map with columns, rows, tile dimensions and a
   Black/White base colour. This creates an independent asset, no Scene attachment,
   objects, machines, input handlers or preview session.
2. Select Paint and choose an already imported compatible spritesheet in the
   inspector. Frames must match the map's tile dimensions. Click one tile or drag
   a rectangular stamp; sheet zoom controls remain available. Paint is persistent.
3. Paint BG1/BG2; choose Collision to paint blocked cells independently. Bucket
   fills a contiguous region. Erase clears only the selected layer. Select can
   box-select tiles and delete them with the visible button or Delete key.
4. Maps appear in the project hierarchy. Drag one onto Main, or select Main and
   set its Map reference in the inspector. Attached maps appear beneath their
   Scenes. Select a map and use Open in Map editor; selecting alone does not switch
   the workspace. Attachment is not a map property and never generates gameplay.
5. Wheel zooms around the pointer; middle-drag pans. Touch supports two-finger
   pan/pinch. Fit centres the map; views and brush sheet choices survive workspace
   switches within the open project. Zoom above 100% uses integer multiples.
6. Map properties allow rename, colour and resize. Names are Studio layout metadata;
   dimensions/paint/colour are public transactions. Saving is explicit. Cropping
   painted cells is refused, and tile dimensions are fixed after creation.

Paint strokes show immediately and queue through the existing project-operation
queue with current revisions. Waiting for the worker must not reset the tool or
block the next stroke. A failed stroke is removed from the speculative display;
its error remains visible. Sheet artwork is cached across document updates.
Selecting, panning, zooming, changing layer visibility and renaming never stop
preview. Actual source edits stop preview through the existing explicit policy.

Source frames with margins/spacing are packed into a derived PNG inside the same
project through browser file transport, then referenced with map.tilesets.set.
This is asset preparation, not another user import or a private exporter. The
original sheet and frame IDs remain intact. No native map JSON file is written.

Verification covers map creation with unchanged Scene content, both artwork layers,
collision, sliced-sheet preparation, attachment, undo/redo, resize, invalid-edit
rollback and fresh-worker save/reopen. A separate API140 Run probe on a newly
created Scene containing one attached map and no entities currently refuses with:
`PREVIEW_START_FAILED: MAP_PREVIEW_UNSUPPORTED: private world logic requires exactly one map asset`.
The returned source does contain one map asset. See tests/browser-map-check.cjs and
its generated dist-test/browser/map-acceptance.json for the public-only reproduction.
Do not add entities or hidden logic, rewrite source or use private hooks to bypass
this refusal. Authoring/persistence passing does not establish map preview readiness.
Mouse/touch usability still requires the user's Studio check.

## Palette-aware artwork import

Import now retains the original PNG and conversion recipe in Studio-owned archive
metadata. Public `asset.upsert` receives only the converted monochrome PNG. A
single import/update is one backend + metadata history step; Save remains explicit.
The original artwork is not a runtime colour capability or exported game asset.
Studio metadata is bounded to 48 MiB; the existing complete archive limit is 64 MiB.

The import workspace has Colour / PeepOS / Compare views, shared pan/zoom, frame
slicing in source pixels, and explicit output scale. Methods: Atkinson,
Floyd–Steinberg, Jarvis–Judice–Ninke, Bayer 4x4/8x8, threshold, and editable scale-sized
patterns for five tones. Nearest/smooth resampling, gamma, threshold and alpha cutoff
are configurable. At output scale N, each source pixel produces one N×N painted pattern.
Each scale retains its own edits in the saved recipe. Custom patterns use source
pixel tones without smooth resampling; older 4×4 edits remain available at 4×. Output dimensions are validated against
frame limits before import. Pattern/scale settings are not preview zoom settings.

Aseprite (.ase/.aseprite), GPL, JASC PAL and hex/text palettes map exact RGB values
to editable black/75%/50%/25%/white tones. Initial assignments use luminance and are
visible for review. Image colours absent from the palette appear in the same assignment list, marked
Out of palette, with their own tone dropdown. These assignments are saved separately
from the imported palette and do not block import. Older nearest-colour choices
remain the initial mapping until explicitly reassigned. Transparency is independent.

The library has Colour / PeepOS display and Edit import for newly imported sheets.
Edit import reuses asset/frame IDs. Older sheets lack their original colour source
and retain their existing display. Scene placement colour display is a later integration;
the emulator continues to render the actual monochrome output.

Tests cover palette formats/chunk bounds, exact tone assignments, transparency,
unmatched colours, deterministic patterns, conversion limits, and original-source
archive roundtrip above the old 1 MiB metadata limit. Mouse/touch usability still
requires interactive acceptance; automated tests do not claim it.

Map navigation batches view updates and canvas drawing with animation frames. The
wheel listener stays attached across view changes, and rapid input accumulates
against the latest view. The tile-picker inspector is memoized independently of
pan/zoom/hover. Canvas buffers resize only with the viewport/device pixel ratio;
brush hover and selection reuse a cached viewport raster. Map/source/layer/image
changes invalidate that raster. Navigation remains local and sends no backend edits.
Headless scheduling/buffer tests do not establish interactive performance on a
particular user's map; verify that through Studio after saving and refreshing.

Spritesheet headers select the whole asset, independently of frame selection.
The asset inspector exposes its name and frame details; Edit import opens the
source preview with slicing, conversion and palette controls in the inspector.
Renaming uses the existing asset ID and preserves frames and references. Individual
frames still select for placement. Dither/Colour are explicit library display modes;
assets without a preserved original show Original colour artwork unavailable.
Studio layout initialization and logic-edit cleanup preserve artworkSources.
Regression coverage includes archive open -> initializeLayout -> logic cleanup ->
undo/redo -> resave/reopen, not merely the ZIP sidecar roundtrip. If an older save
already omitted the original, it cannot be reconstructed from monochrome pixels.

Map mode has Dither / Colour buttons beside the top Grid and layer controls.
They switch the map, paint cursor and sprite palette together. Colour crops the
preserved original using frame rectangles and conversion scale, preserving margins,
spacing, transparency, tile IDs and multi-tile selection. Tiles without a preserved
original retain their monochrome appearance. The choice is remembered with the
map viewport for this session. Decoded originals are cached and the map raster is
invalidated when display mode or artwork changes, not decoded again on navigation.
This changes editor display only: painting, atlas generation, preview and export
continue to use the converted monochrome artwork.


### Checked grid movement

Map objects are created directly on the attached Scene's map, using its Objects
palette tool. A click places a blank entity at the grid cell and selects it; no
visual, occupancy, machine or response is generated. The Objects layer supports
selection, box selection, group dragging, visibility and deletion. Inspector fields
expose Name, Column/Row, Artwork, Movement controller and occupied-cell registration.
Artwork assignment creates/binds the ordinary presentation object through public
commands; the author does not detour through Placement. Map objects have hierarchy
entries with Open in Map editor; their backing graphics are not duplicate rows.
Objects stays visible for standalone maps too. Its inspector identifies the target
Scene; if no Scene uses the map, Open Scene properties leads to the Scene-owned
attachment control. A shared map requires a specific receiving Scene, never an
implicit attachment. Shared maps show only that Scene's objects. The older Use map grid position control is removed from Placement.

Flowchart presets include Cell clear (or Add collision check on a blank flow).
After connecting its input, choose the grid object, cardinal adjacent cell and
whether other objects block it. The definition uses a typed destination slot;
each placement binds its own Scene declaration. The action selector exposes Move
to checked cell, referencing that same declaration. Choosing a movement action
binds its existing machine as position writer; conflicting ownership is reported.
No event, State destination or route connection is invented. A failed check ends
without executing the movement; the authored pass continuation remains intact.

Public API140 discovery advertises destination.clear/destination.move. A dedicated
packaged-worker test constructs the workflow from scratch, saves the unbound check,
verifies all four directions, painted collision, map edges and optional occupied-cell
checks, then undo/redo and save/fresh-worker reopen. Authoring/preview evidence is
not a broader callable-flow device export claim; public readiness remains decisive.
Camera authoring remains subsequent work.

### Scene artwork palette

Scene follows desktop's screen/UI placement palette: Select, Sprite, Animation,
Text, Rectangle, Oval and Line, using the desktop icons and shape normalization.
Sprites/animations are chosen in the inspector and placed on the device canvas.
Text and shapes are drawn with a pointer drag. Creation returns to Select after a
successful transaction; artwork can be moved, edited or deleted in Scene without
creating a world entity or gameplay machine. Map-backed graphics are excluded
from this canvas. Text, fill, dimensions, layer/order, animation and visibility
properties use public authoring commands. Text on the editing canvas uses an
8-pixel-cell browser font approximation; the emulator uses backend font rendering.
Animation appearance playback is editor-only and never starts gameplay.

Scene uses one viewport for wheel zoom, middle-button dragging, the zoom buttons
and Fit. Wheel zoom anchors at the pointer; middle dragging also works over
artwork. Palette scrolling remains separate. Navigation changes no authored
coordinates and sends no backend requests. Focused navigation tests cover pointer
anchoring, capture/cancellation, Fit and separation from left-button editing.

Animation's inspector can create a clip from explicitly selected equal-size frames
and a frame duration. No clip, machine, trigger or binding is inferred from an
imported sheet. Selecting a clip and placing it adds only the presentation object
and its authored animation binding.

The public-worker acceptance fixture checks all palette-created object kinds,
text/fill edits, identity/override/logic preservation through geometry edits,
delete/undo/redo, archive reopen in a fresh worker, Map object separation, and a
changed rendered framebuffer. Static component markup checks the actual Scene
tool buttons and that Objects stays present in both attached and standalone Map
contexts. These checks do not automate Studio or prove pointer/touch usability.

## Camera authoring

In Map, select Camera in the palette. This selects the Scene camera; it does not
create gameplay logic. Camera also appears beneath its Scene in the hierarchy.
Hierarchy selection opens its inspector without switching workspaces; Open in
Map editor shows the viewport. The Camera viewport toggle beside Grid keeps the
outline visible while other tools or objects are selected; the passive outline
does not intercept clicks. This visibility preference is remembered per map for
the current browser session and does not edit the project.

Fixed mode has a draggable 168 × 144 viewport and numeric centre coordinates.
Follow object accepts a Scene object reference or the map eyedropper. Choosing a
new follow target initially centres on its grid cell. Offset and Keep inside map
use the public camera component; editor pan/zoom remains independent of runtime.
A fixed viewport drag submits one scene.map.attach transaction, preserving every
other attachment setting. Camera edits use normal revision checks, undo/redo and
explicit Save. They do not change the shared map asset or generate machine logic.

Camera acceptance exercises the mounted palette/picker/drag controls, then public
worker follow during checked movement, edge clamping, Fixed, undo/redo and a
fresh-worker archive reopen. Delayed/failed transaction tests verify that camera
and object drops retain their displayed position until acknowledged, or roll back
on failure, without applying the drag offset twice. This does not claim physical
tablet acceptance.


## First reusable patrol authoring slice

Map object inspector now offers **New behaviour**, an existing-behaviour reference,
and **Edit behaviour**. Explicit creation adds an empty shared definition and one
instance bound to the selected object's Self position; it adds no States, handlers,
patrol actions or event senders. Existing position ownership is retained. If no
position controller exists and the Scene has one ordinary machine, that machine
is the declared writer; with multiple possible owners, choose one explicitly.

The definition appears alongside ordinary machines on the Logic canvas and in
its hierarchy. Place States with the existing State palette; name them in the
inspector and connect Start explicitly. Add trigger exposes a named behaviour
input (new or existing), rather than physical controller buttons. For example,
create Take turn once, then use it in both Left and Right States.

Select the response and Add collision check (or place Flowchart on its connected
transition). The decision has Clear and Blocked outputs. Choose a cardinal cell,
explicitly enable Move to checked cell on Clear, and connect each output to a State
or choose Stay. Nothing chooses a blocked destination or installs patrol logic.
The existing Action palette also adds the checked move on the Clear branch.
This first behaviour response editor supports a single cardinal cell decision;
broader response graphs remain preserved and are not flattened into that form.

Ordinary transition actions now include Send input to object, with the actual
placed instance and its input selected separately. Delivery uses public queued
send_event; it is not a synchronous function call or a generated relay. A first
Enemy can therefore be tested after the Player's successful movement. Ordered
group authoring, complete-object duplication and the queued Finish player turn
phase remain the following slice; do not claim these controls already exist.

Definition diagram IDs are presentation-only. Edits translate back into the
owning definition through scene.machines.set. Diagram positions use Studio layout
history and explicit Save; gameplay edits use normal backend revisions/history.
The fixture in tests/browser-behavior-check.cjs constructs its own project, checks
clear/blocked/reversed patrol movement, unfinished Save, undo/redo, fresh-worker
save/reopen and mounted decision selection. It never opens a user's project.

## Custom object properties and typed inputs

Map object Properties > Custom properties adds named Integer/Boolean initial values. Values belong to each placed object; deleting a property preserves authored consumers for diagnostics. Facing remains in its existing optional editor. During preview, bound instance properties show their current values separately from authored initial values.

Select a reusable behaviour input trigger to edit its directly visible Received values (Integer/Boolean). Arguments are shared by every handler of that input. Add a normal action diamond and select Use received value: Received Amount (or another named received value), object property, and Set/Add/Subtract (Boolean supports Set only). Binding requires the same compatible property on every attached object, and refuses conflicting ownership. It does not generate properties, handlers, States or combat logic.

Send event to object exposes Receiving object, Event and Values to send. Missing configuration remains a red editor draft, skipped until complete. Configured sends use public send_input nodes and receiver actions use input.apply nodes, projected as ordinary diamonds. The serializer retains execution order, next links and node identity. Health, Damage and Amount have no built-in significance.

Acceptance: tests/browser-typed-inputs.cjs covers two independent objects, Integer subtraction and Boolean Set, source undo/redo, archive save/reopen and re-execution. tests/browser-property-input-ui.cjs exercises real property, argument and action inspectors, including incomplete argument drafts. All fixtures are disposable.


## Reusable object-property checks — API152

Flowchart source & presets now offers **Copy preset: Object property** for
reusable behaviour responses. Connect its input, select Health (or another
Integer/Boolean property), comparison and literal value. Both existing output
connections remain ordinary caller paths. Checks read the instance's Self
property without acquiring write ownership. Labels use compact comparisons and
Boolean if/not notation. Ordinary machine property checks are not exposed by
this preset; received-value comparisons remain the OS question recorded in
browser/OS_REQUESTS.md, not implemented controls.

The ordinary action palette now offers **Set object property** in a reusable
response, with compatible property and Integer/Boolean value controls. Writes
use public property.set and explicit existing ownership checks. No property,
Damage handler, destination, Alive rule, occupancy filter or group rule is
created automatically. Authors may place Apply input value before the check,
Set object property on its passing path and wire Defeated themselves.

Acceptance: tests/browser-property-check.cjs mounts the real FlowInspector and
ActionInspector, selects Boolean then Integer properties, checks read-only
binding, configures Health <= 0 and Alive=false, and runs the packaged API152
worker. Unfinished save/load, undo/redo, fresh-worker archive reopen, independent
duplicated enemy Health, first-hit survival, second-hit defeat and public egg
build pass. tests/browser-property-ui.ts is its React import adapter. This does
not claim Android/touch or physical hardware qualification of the new controls.


Received-value presentation keeps backend identities unchanged: the receiver
declares names/types, while the sender sets their values. Receiver declarations
are directly visible below the event name, not hidden in Input arguments.
Outgoing diamond labels include supplied values (Enemy -> Damage (Amount=1));
receiving labels say Subtract Received Amount from Health. These labels retain
the existing hover/selection visibility policy. Selecting a received Integer
preserves the selected arithmetic operation; Boolean still permits Set only.
The property-check acceptance test now configures both sender and receiver
through the real action inspectors and checks source is unchanged by inspection.


### Sender-first values and target checks

Select an ordinary trigger response and choose **Add target check**. Its visible
Find object node selects from an authored group using an object, direction (including
Facing), range in cells and collision-tile policy. Configure Found and Nothing found
through its inspector or wire its outputs to States. Nothing found starts unwired;
no handler or State is generated. The check uses the public `target` response node,
not a flowchart pretending to export a locally selected target.

On the Found transition, add **Send event to object**, choose **Found object**, then
an event shared by the possible recipients. **Add value** creates a named Integer
or Boolean event field and sets this sender's value in one undoable transaction.
Existing field spelling/type is retained; conflicting definitions are not replaced.
The receiver's Received values and Use received value selectors use the same event
signature. Existing receiver actions, checks and States are unchanged. Other sends
missing a newly required field remain diagnosed rather than receiving invented values.

Current query editor covers one target decision in an ordinary response with ordered
before/Found/Nothing found actions. More complex loaded graphs are preserved. Target
checks inside callable flowcharts and shared behaviours are not exposed by this slice.
Sends are queued: this tool does not install a turn controller or turn-completion event.

`tests/browser-target-send.cjs` exercises actual inspector controls and the API152
worker: sender-created Amount, target configuration, unfinished save/reopen, receiver
Health application, two hits to defeat, Nothing found, independent enemy Health,
history, archive reopen and public egg build. Existing property-check acceptance is
retained separately. These tests use disposable projects, not author projects.


## Current pin: API154 — 25 November 2026

The previous API153 baseline was committed as fda7324 before this integration. Runtime and contract snapshot now both pin 2e1876bfc9571950ebfc09cd5253f29cbc455869. Read browser/API154_INTEGRATION.md for checksums, tested scope and exact checkpoint commands. API154 admits zero-object map Scenes; no hidden Player, visual anchor or handler is created. Normal machine/entry and map-package readiness still applies. Target-scoped discovery continues to control normal HW6 authoring; API155 is not implemented or inferred from plans.

Save or download work in the existing session, then refresh and reopen to load the new worker. No separate backend process restart is needed. A fresh checkout installs the runtime named in browser/runtime-release.json with npm run browser:runtime.


## Conditions and joins — API159, 26 November 2026

Condition is available in the normal Logic palette through target-scoped discovery. Place/configure before connecting; inside an expanded flow it follows the same draft rule. Branches can share a later node and tail without cloning it. Select a line to disconnect it; the last incoming removal stages the configured fragment. Delete, undo/redo and explicit Save/reopen are covered by the fresh-project GUI checks. Internal lines use the shared dashed routed treatment and jump bridges. Editing starts at 200% zoom. See browser/CONDITIONS_AND_JOINS.md for commands, evidence and precise remaining scope. Author verification remains pending.


## Direct flow wire editing — 26 November 2026

Drag flow arrows directly to retarget or detach; drag to the boundary to create an exit. Move exit cores along the edge to reposition, or away to remove. Click for the exit name. The context Disconnect line button and Output palette item are removed. Creation/wiring share one history step; movement is layout-only. See browser/CONDITIONS_AND_JOINS.md and npm run test:browser:flow-wires for the fresh blank-flow GUI journey.


## Conditions stay inside flowcharts; no stub arrows — author correction, 26 November 2026

The separate outer Condition shortcut and persistent arrows on unconnected node exits were agent additions, not agreed design. Both are removed. Create/select a Flowchart, then place and configure Condition nodes inside it. Unconnected ports show sockets only; start a connection by dragging from a socket. Show a temporary wire only during that gesture. Actual authored connections retain draggable directional arrows and genuine joins. Do not add loose-end stubs as stand-ins for connections. Existing one-check flowcharts remain editable as flowcharts; do not migrate or rewrite author projects to remove the palette shortcut. This supersedes earlier descriptions of a normal outer Condition tool and stub-arrow gestures.
