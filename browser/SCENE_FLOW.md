# Scene flow reconstruction

24 November 2026. Implemented and automated-tested; author verification and Android touch qualification remain separate.

## Author workflow

New/Open starts in Scene flow. Select Scene and place an empty Scene, then name it. Package entry is an explicit choice or an Egg entry connection. Double-click a Scene to open its Logic workspace; Enter on its focused card also opens it. There is no Open Scene button in the card or inspector.

The green input marks the Scene start. Instead of a repeated Entry label, the card lists each configured machine and its initial State, or identifies the missing start. This summary does not choose entries or create machines.

Add a Go to Scene node using the Logic palette. This creates the corresponding declared exit and labelled Scene-card projection in the same authoring operation; there is no separate exit prerequisite. Give the exit a name describing its purpose and choose its destination, then place it. Wire the relevant response ending to it explicitly. Two exits may have different names and stable IDs while targeting the same Scene. Retargeting does not rename the exit. The current supported ordinary response and flow Out/Blocked authoring paths preserve their actions and independent branches; disconnecting preserves unfinished work. Arbitrary named flow-output wiring and broader compatibility projections remain pending.

Each Go to Scene inspector lists every originating machine, State, trigger and branch, with the exact authored response-node path. Show origin opens the correct Scene and selects that response ending. Multiple responses to one exit remain separately traceable. Unused declared exits say Not used by logic. The inspector refuses removal while responses reference an exit.

API153 accepts display_name when creating an exit but advertises no exit-rename command. Subsequent GUI names are Studio presentation metadata, keyed by Scene ID and exit ID in sceneExitNames. Logic nodes, overview grips, destination choices and origin inspectors share this name. Rename participates in local undo/redo and explicit Save/reopen, with no semantic command or preview reset; backend source identities and bindings are unchanged.

Cards use a 320 × 240 landscape footprint with extra height for additional machine-start rows. Titles, summaries, cached entry thumbnails and named endpoint grips are inside the card. Text wraps without ellipsis; measured containment keeps grips inside at corners. There is no pending + Exit socket. The socket core wires; its labelled grip moves the endpoint on all four sides. Pointer/touch gesture listeners supplement capture, Escape cancels, and keyboard arrows move the grip. Layout history and Save/reopen use the Studio sidecar. Faces and selection rings use SVG. Overview routes retain shared direction and stable jump bridges. Local Scene endings retain the action-aware renderer and route around unrelated nodes using the shared obstacle planner; older local connector qualification is separate.

## Scene properties audit

The shared Scene inspector now exposes Name, Map attachment, package entry, machine starts and named exits with response counts. Machine-start and exit rows select the corresponding authoring context. It is the same inspector in Logic and Scene flow.

The desktop reference also includes camera, destinations and interactables. Browser camera controls already live in Map, where the public-worker camera workflow is regression-tested. This correction does not claim desktop Scene-component parity: complete interactable/menu/inventory authoring, Scene-local variables, Scene deletion and the remaining lifecycle work are still missing or pending under the rebuild plan. Scene deletion specifically lacks a public command. Do not fill the inspector with inert fields or create hidden content to satisfy readiness.

## Entry previews and performance

Refresh entry previews explicitly invokes public project.scene_thumbnails. It is side-effect-free for gameplay, but the API internally builds a whole preview package and returns all thumbnails. It offers no selected-Scene filter. Studio never calls it on mount, selection, dragging, port changes, zoom, Save or reopen. Unsupported/incomplete source keeps a placeholder and a locatable error; there is no automatic retry or substitute frontend executor.

At most 32 framebuffers are retained in the in-session cache. Renaming a Scene, choosing package entry and adding another Scene preserve existing image validity. Scene-addressed edits invalidate that Scene; shared asset/project changes and unknown undo/redo invalidate conservatively. A project generation/Scene epoch rejects stale asynchronous results. Invalidation never schedules rendering. Framebuffers are not stored in the source archive. Repainting a cached image after a workspace remount is distinct from requesting new backend thumbnails.

Routing uses the desktop obstacle-aware planner adapted to browser geometry, with candidates for all four port sides. Geometry is memoized by positions, ports and authored connections, not selection. SVG socket faces have independent hit targets, avoiding the old global blue-handle override and rounded CSS canvas surfaces. The connector uses shared PeepShow colour/dash/arrow rules and stable jump ownership. Dense/overlapping diagrams, further label clearance and performance on large projects remain to qualify.

## API boundary

API153 advertises scene.add, scene.rename and project.set_entry_scene, plus Scene-exit operations. It advertises no Scene removal operation. editor.scene_flow.delete_reference deletes a reference, not a Scene. Studio therefore offers no fake Scene delete that rewrites source files or removes unrelated content. See OS_REQUESTS.md for the confirmed dependency.

## Evidence

- node tests/run-browser-scene-tests.cjs: eighteen tests cover creation/view projection, portable layout/history, bounded cache invalidation, jump ownership, routing, pointer gesture control, exit bindings, branch/action preservation, ownership guards stable neighbour positions, orphan-free flow disconnection and the actual edit-cleanup pipeline.
- tests/browser-flow-inspector.test.tsx: three markup tests include the actual Scene-card component's named core/grip controls and machine starts, contextual exit properties and absence of socket layout forms. Static markup is not pointer usability or screenshot qualification.
- tests/browser-scene-exits-runtime.cjs: packaged worker acceptance, 33 checks. Includes explicit destination requirements; no fabricated content; exit creation, retargeting and removal undo/redo; reference guards; ordered actions; unused/unfinished/complete save and fresh-worker reopen; non-map transition/restart; map-to-map preview; ordinary flow Out Scene execution and unfinished flow Save/reconnect; archived socket/node positions; and layout/archive request isolation. The full runner includes this fixture. STUDIO_TEST_SCENE_EXITS_ONLY=1 selects it through the runtime harness after compiling the browser host.
- npm run test:browser: existing model, inspector, worker/map/camera/placement/session/behaviour regressions continue to pass with the new Scene projection.
- Historical UI evidence before the grip correction, using STUDIO_TEST_SCENES=1 when running tests/browser-website.cjs: real palette placement, naming, explicit entry, undo/redo, socket layout isolation, empty Logic opening, strict Run/Build refusal, continued Save, source archive inspection and reload/reopen. It verifies no hidden gameplay/map records and no implicit thumbnail requests.
- Generated evidence: dist-test/browser/scene-flow-ui.json and scene-flow-ui.png, scene-flow-dark.png, scene-flow-browser75.png. The last is browser zoom 75% with canvas zoom 100%, not Android qualification. Screenshot inspection caught and corrected premature fitting, dark title contrast and a route crossing an unrelated card.

Refresh the browser after Save/download to load this frontend increment. No backend restart or worker update is required. No user project was opened or changed.

## Pending

Author verification of current exit wiring, keyboard/touch interaction and revised card clearance; arbitrary named flow-output Scene wiring; broader compatibility source projections; Scene deletion public API; broader zero-Scene asset-mutation recovery; dense-route/manual-bend editing; general scale/touch/performance qualification. The full project/Scene/machine lifecycle milestone is not complete yet.

## Export evidence, separate from preview

The three-Scene map fixture has explicitly created maps, tile artwork, visual objects and sprite-bound world actors. Map-to-map public preview passes. Build returns PACKAGE_NOT_READY: SMG1: invalid instance metadata context/work bound. Replacing the Scene ending with Stay produces the identical error. This is a reproduced public profile admission dependency; no OS source was inspected or changed. Do not claim Scene-exit map export qualification from the passing authoring tests. Non-map Build also retains its advertised map-profile readiness refusal. Studio creates no content to satisfy either restriction.

Generated evidence: dist-test/browser/scene-exits-runtime.json and dist-test/browser/scene-exits-map-fixture.zip. These are disposable test source, not a user project. See OS_REQUESTS.md for the reproduction and owner dependency.

## Checkpoint commands

These files include earlier browser changes; review the complete diff before staging. No Git state changes have been executed. User projects, desktop files, vendor files and generated evidence are excluded.

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
git diff --stat -- package.json tests/run-browser-authoring-ui.cjs tests/browser-scene-authoring-ui.cjs tests/browser-feedback.test.cjs tests/browser-behavior-interactions.tsx browser/src/authoringFeedback.ts browser/src/flowEndpoints.ts browser/src/sceneExits.ts browser/src/SceneExitProperties.tsx browser/src/SceneExitNode.tsx browser/src/GraphConnectionLine.tsx browser/src/LogicCanvas.tsx browser/src/model.ts tests/browser-scene-exits-runtime.cjs tests/browser-runtime-check.cjs tests/browser-host-entry.ts browser/src/BoundaryGrip.tsx browser/src/boundaryLayout.ts browser/src/SceneOverview.tsx browser/src/SceneProperties.tsx browser/src/sceneAuthoring.ts browser/src/entryThumbnails.ts browser/src/GraphConnector.tsx browser/src/GraphSocket.tsx browser/src/GraphZoomControls.tsx browser/src/graphCrossings.ts browser/src/sceneFlowRouting.ts browser/src/desktopTransitionRouting.ts browser/src/App.tsx browser/src/behaviorAuthoring.ts browser/src/flowPlacements.ts browser/src/flowAuthoring.ts browser/src/layout.ts browser/src/runtime.ts browser/src/styles.css tests/browser-flow-inspector.test.tsx tests/browser-scene-authoring.test.cjs tests/browser-scene-ui.cjs tests/run-browser-scene-tests.cjs tests/run-browser-tests.cjs tests/browser-website.cjs browser/SCENE_FLOW.md browser/DIAGNOSTICS.md browser/OS_REQUESTS.md BROWSER_STUDIO.md BROWSER_REBUILD_PLAN.md BROWSER_VISUAL_SYSTEM.md NEW_AGENT_ALIGNMENT.md
git add -- package.json tests/run-browser-authoring-ui.cjs tests/browser-scene-authoring-ui.cjs tests/browser-feedback.test.cjs tests/browser-behavior-interactions.tsx browser/src/authoringFeedback.ts browser/src/flowEndpoints.ts browser/src/sceneExits.ts browser/src/SceneExitProperties.tsx browser/src/SceneExitNode.tsx browser/src/GraphConnectionLine.tsx browser/src/LogicCanvas.tsx browser/src/model.ts tests/browser-scene-exits-runtime.cjs tests/browser-runtime-check.cjs tests/browser-host-entry.ts browser/src/BoundaryGrip.tsx browser/src/boundaryLayout.ts browser/src/SceneOverview.tsx browser/src/SceneProperties.tsx browser/src/sceneAuthoring.ts browser/src/entryThumbnails.ts browser/src/GraphConnector.tsx browser/src/GraphSocket.tsx browser/src/GraphZoomControls.tsx browser/src/graphCrossings.ts browser/src/sceneFlowRouting.ts browser/src/desktopTransitionRouting.ts browser/src/App.tsx browser/src/behaviorAuthoring.ts browser/src/flowPlacements.ts browser/src/flowAuthoring.ts browser/src/layout.ts browser/src/runtime.ts browser/src/styles.css tests/browser-flow-inspector.test.tsx tests/browser-scene-authoring.test.cjs tests/browser-scene-ui.cjs tests/run-browser-scene-tests.cjs tests/run-browser-tests.cjs tests/browser-website.cjs browser/SCENE_FLOW.md browser/DIAGNOSTICS.md browser/OS_REQUESTS.md BROWSER_STUDIO.md BROWSER_REBUILD_PLAN.md BROWSER_VISUAL_SYSTEM.md NEW_AGENT_ALIGNMENT.md
git diff --cached --stat
git commit -m "Add browser Scene flow and explicit Scene exit authoring"
```

## Socket interaction correction — 24 November

Removed the inspector dropdowns/range and permanent implementation-status paragraphs after author review. Added the shared labelled canvas grip, separate from wiring. Build, seven Scene model/gesture tests and two inspector markup tests pass. The gesture controller tests threshold, unrelated pointers, preview-only movement, one release commit and cancellation without history; coordinate tests cover all sides at multiple scales. Existing layout persistence tests continue to pass. The browser acceptance helper now uses a pointer drag instead of inspector changes, but has not been rerun for this correction. New screenshots, actual pointer/touch behavior and visual clearance remain author-verification work. Earlier screenshot/GUI evidence must not be presented as verification of the corrected grip.

Historical exit-increment verification: frontend build and browser regressions passed, including the targeted Scene suite (15), relevant flow/model/layout regressions (58), and packaged-worker fixture (33 checks). That increment did not exercise the complete Studio authoring journey and the author subsequently rejected its GUI. It is not current visual acceptance evidence.

## Screenshot-driven correction and actual GUI acceptance

The author explicitly requested actual authoring-workflow testing after rejecting clipped labels and generic errors. Tests now drive the built Studio interface in a disposable repository-local browser session. Run `npm run test:browser:authoring`; it builds the current frontend first. It does not call authoring RPCs directly or load user projects. Pointer input performs creation, linking, endpoint layout, machine/State placement, Start wiring and emulator A. Text is typed into visible inspector fields; focus-out is explicitly delivered for the offscreen test window. Save uses the visible control, followed by archive inspection, reload and the normal Open input.

The 13 acceptance checks cover explicit entry-preview refresh; New/rename; a full readable 25-character exit label; four-side layout with exactly one commit per gesture; undo/redo; zero semantic/build/preview/thumbnail work from arrangement; Escape cancellation and drained temporary listeners; three named Run repairs; actual A-triggered Scene transition; no fabricated content; Save/reopen and replay; light/dark and browser 75% rendering. The long-session soak and physical tablet/hardware qualification remain separate.

This workflow caught and fixed an additional functional defect: the shared edit pipeline crashed when creating the first machine because reusable-logic preparation received a raw Scene without machine_logic. It now receives the existing view-only empty projection. The public machine creation is still explicit; the test archive verifies that only the requested machine, State and wiring were added.

Readiness presentation derives missing machine, State or Start connection from the named Scene's current source. Repair buttons select that Scene, machine and relevant palette/entry context. Equivalent MACHINE_PARTICIPATION_INVALID and AUTHORING_MACHINE_REQUIRED reports share one repair card; every original diagnostic/code/path remains in Technical details. Source and backend validation are unchanged.

Evidence: `dist-test/browser/scene-workflow/report.json`, `01-linked-scenes.png`, `02-missing-machine.png`, `03-missing-entry.png`, `04-authored-scene-transition.png`, `05-light.png`, `06-dark.png`, `07-browser75.png`. Screenshots were inspected, not merely generated. This is automated GUI evidence; the author's acceptance remains independent. No user project was read or changed.

Repair verification completed: `npm run test:browser` and `npm run test:browser:authoring` both passed. The browser model suite includes 146 tests; the dedicated Scene model suite has 15; the built-app journey has 13 acceptance checks. The existing behavior harness was changed from a fixed render delay to waiting for its original required socket/edge condition (bounded at five seconds), with counts on failure and React-root cleanup. Its standalone run and the full suite pass. No production behavior logic was changed for that harness correction.

## Named-exit correction evidence — 24 November 2026

The built GUI journey now has 15 checks: explicit cached preview refresh; Scene creation/naming; Logic exit creation; local rename undo/redo; four-side layout with zero semantic/build/reset/thumbnail work; Escape cleanup; two independently named exits to one destination; named machine/State/Start errors and their explicit repairs; three authored input responses; actual A transition; multiple-origin tracing to the exact B ending; explicit Save/source inspection; fresh reopen and Run; light/dark and 75% browser captures. The Scene model suite has 18 passing tests, including branch origins, stable naming/history and routes avoiding both endpoint card interiors. Author verification remains pending; automated evidence does not establish tablet or long-session qualification.

Evidence is in dist-test/browser/scene-workflow/report.json and its PNG captures. No user project was opened or changed. Refresh the browser for this frontend update; no backend restart is required.

Additional file for the existing explicit-path checkpoint commands: browser/src/NewSceneExitProperties.tsx. Review and stage it alongside the Scene files listed above; do not stage unrelated desktop/user-project changes.

```powershell
Get-Content browser/src/NewSceneExitProperties.tsx
git add -- browser/src/NewSceneExitProperties.tsx
```


## Author-confirmed Go to Scene model — 24 November 2026

The author specified: “logic machines can have a 'go to scene' node, which changes scene. if a 'go to scene' is added in logic it should create a corresponding labelled scene exit.”

Go to Scene is authored in Logic. Its matching labelled Scene-card exit is the overview projection of that same operation, not an independently created prerequisite. One palette placement creates the Logic node and its labelled overview projection; an unconfigured node is a saved Studio draft, and selecting its destination creates the public exit declaration; incoming trigger/response wiring remains explicit. The runtime representation is an ordinary response return with matched scene_exit_ref/target_scene when connected. Do not invent a new runtime opcode. An unconnected node remains saveable and its overview exit remains visible. Naming and targeting must stay consistent in both views. Selecting the projection can locate the Go to Scene node even without incoming responses; connected responses also retain exact machine/State/trigger/branch tracing.

Callable helpers return outputs to their caller; a caller continuation can reach Go to Scene. Shared behaviours cannot directly change Scene. Editor-only Go To references are visual aliases and must not be confused with executable Go to Scene logic.

All labels stay inside Scene cards. Double-click opens Logic; no Open Scene buttons or separate + Exit workflow. Use existing SVG surfaces, sockets and line styling. This slice must not introduce another card redesign. The previous agent's machine-start rows and 320 × 240 size were implementation decisions, not author-approved requirements. Layout and names stay editor metadata with zero semantic/build/framebuffer/reset work. Preserve incomplete source, explicit Save, undo/redo and stable identities. Referenced-node removal must require explicit disconnection; never silently replace the response with Stay.

The previous “Latest Scene correction” text incorrectly treated the agent's decisions as agreed rules. This section replaces it. Broader Scene lifecycle, visual acceptance, tablet and long-session qualification remain separate.


## Go to Scene acceptance — 24 November 2026

Implemented the Logic palette and node as Go to Scene, with the existing shared SVG surface/socket treatment. Placement must work before name/destination configuration, including inside the only machine of a fresh project. The prior destination-before-placement prerequisite was a defect, superseded by the fresh-project correction below. Placing the node creates its declared exit and overview projection; no independent exit prerequisite or automatic trigger is introduced. The overview inspector can Show Go to Scene node even while unconnected; incoming responses remain individually traceable. Removing an unconnected node removes the projection through the public service; referenced nodes require explicit disconnection first. Dragging now retains the correct selected Go to Scene context (the real-pointer test caught and fixed its previous erroneous State selection).

The built GUI journey passes 17 checks. It includes unconnected removal/undo and overview recovery; navigation to the exact node; one layout commit per node move with zero semantic/build/reset/thumbnail requests; two independently named nodes to the same Scene; multiple response origins; named readiness repair; actual A transition; explicit Save/reopen; target changes and undo/redo; archive inspection proving both bound terminals retargeted; and fresh reopen retaining the unfinished third Scene without fabricated machines. The browser regression suite passes (18 Scene model tests, 146 general model tests, markup and public-worker workflows). Existing map-export fixture refusal remains separately documented; this is not new device or hardware qualification.

Evidence: dist-test/browser/scene-workflow/report.json, 00-empty-scene-flow.png, 00-unconnected-go-to-scene.png, 05-exact-origin.png, 05-light.png, 06-dark.png, 07-browser75.png, 08-retargeted-reopened-go-to-scene.png. Screenshots were inspected. User acceptance remains pending. Refresh the browser for this frontend change; no backend restart. No user projects changed.

Additional checkpoint review, alongside the explicit-path commands above (not executed):

```powershell
Get-Content browser/src/SceneExitNode.tsx
Get-Content browser/src/NewSceneExitProperties.tsx
Get-Content browser/src/SceneExitProperties.tsx
git diff -- browser/src/App.tsx browser/src/LogicCanvas.tsx tests/browser-flow-inspector.test.tsx NEW_AGENT_ALIGNMENT.md BROWSER_VISUAL_SYSTEM.md BROWSER_RESTART_HANDOFF.md
git add -- browser/src/SceneExitNode.tsx browser/src/NewSceneExitProperties.tsx browser/src/SceneExitProperties.tsx browser/src/SceneOverview.tsx browser/src/App.tsx browser/src/LogicCanvas.tsx tests/browser-scene-authoring-ui.cjs tests/browser-flow-inspector.test.tsx NEW_AGENT_ALIGNMENT.md BROWSER_VISUAL_SYSTEM.md BROWSER_RESTART_HANDOFF.md browser/SCENE_FLOW.md
```


## Fresh-project Go to Scene placement correction — 24 November 2026

Place Go to Scene directly in a machine before choosing a destination. A fresh project has only its starter Scene: do not require another Scene, silently choose Restart, or fabricate a target. The unconfigured node and its labelled overview exit are saved Studio draft metadata (goToDrafts), with local history and no semantic RPC. The published API requires a real destination for scene_exit.add, so the public declaration is created only when the author selects one. Keep the draft name, placement and machine ownership when configuring it. Wiring requires a selected destination; no response or trigger is invented. Pending nodes stay selectable, renameable, removable and saveable/reopenable. The shared Scene inspector lists pending exits too.

Configured nodes retain machine ownership in goToOwners. Both pending and configured nodes placed inside a machine are its children and contribute to frame containment. Machine movement carries their saved positions. Layout pruning must retain draft metadata and draft overview ports through Save/load and unrelated semantic changes. Do not lose unfinished nodes merely because there is not yet a backend exit identity.

The prior GUI test pre-created a destination and placed outside the machine; it did not cover the reported fresh-project interaction. The new test starts before any other Scene exists, places inside Main, checks an empty destination, renames, verifies the matching overview exit, inspects saved source for zero fabricated exits/routes, reloads/reopens, then tests removal/history. The normal journey configures a node placed inside the machine and wires it through actual Run. See dist-test/browser/scene-workflow/00-fresh-machine-draft.png and 00-fresh-overview-draft.png. User acceptance remains separate.


Fresh-project repair verification completed: browser build, npm run test:browser and the 18-check built GUI authoring journey pass. The Scene model suite has 19 tests. The fresh-project check also verifies moving the machine carries the unconfigured node with zero semantic/build/reset/thumbnail requests. Saved source inspection confirms no fabricated exits or routes before a destination is selected. Screenshots show the node inside Main before any additional Scene exists and its pending overview exit. Author acceptance and tablet/long-session qualification remain separate.

Additional checkpoint file (commands provided for review, not executed):

```powershell
Get-Content browser/src/GoToDraftProperties.tsx
git add -- browser/src/GoToDraftProperties.tsx browser/src/layout.ts browser/src/SceneProperties.tsx tests/browser-scene-authoring.test.cjs
```


## New Scene from the destination inspector — 24 November 2026

The shared SceneDestinationField exposes New Scene… in the Go to Scene destination controls for pending nodes, configured nodes, and the creation palette, including their overview inspector counterparts. New Scene… reveals an inline name field with Create Scene and Cancel. Creation uses public scene.add with an explicit V2 empty Scene, selects that target for the existing Go to Scene item, and keeps the source workspace and selection. No machine, State, map, object, input or response is fabricated. Normal readiness diagnostics explain what the author still needs to add.

The public API returns the allocated Scene identity. Scene creation and the subsequent exit configuration/retargeting therefore retain their normal separate history steps. Undo first restores the previous destination/draft, then removes the newly created Scene; redo recreates and reconnects it. History now restores the correct draft/configured node inspector rather than leaving it blank after the identity changes. Cancellation creates nothing and retains the previous target.

The actual GUI journey now creates Garden from a pending node's destination inspector while remaining in Main Logic; tests Cancel without a semantic request; undo/redo of creation and configuration; the normal explicit-machine/State/Start repair and A transition; and New Scene from an existing overview exit, updating both bound response terminals through public retargeting. Normal Save/fresh reopen preserve source and unfinished destinations. The global place-first/configure/move-wire rule is recorded in NEW_AGENT_ALIGNMENT.md and BROWSER_VISUAL_SYSTEM.md; other older tools are not claimed fully corrected by this increment.

Checkpoint additions for review (not executed):

```powershell
Get-Content browser/src/SceneDestinationField.tsx
git add -- browser/src/SceneDestinationField.tsx browser/src/GoToDraftProperties.tsx browser/src/NewSceneExitProperties.tsx browser/src/SceneExitProperties.tsx browser/src/SceneOverview.tsx browser/src/App.tsx tests/browser-scene-authoring-ui.cjs NEW_AGENT_ALIGNMENT.md BROWSER_VISUAL_SYSTEM.md BROWSER_REBUILD_PLAN.md browser/SCENE_FLOW.md
```


New Scene acceptance completed: browser build and regression suite pass; the final 18-check GUI journey passes creation from a pending node in Logic and from an existing overview exit, undo/redo, Run and fresh Save/reopen. Target assignment waits for the returned Scene identity to appear in the current document before invoking the consumer, preventing stale-document “destination no longer exists” refusals. Evidence: dist-test/browser/scene-workflow/00-new-scene-in-context.png and report.json. User projects were not changed; browser refresh only, no backend restart.
