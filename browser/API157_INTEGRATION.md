# API157 integration — 25 November 2026

Runtime and contracts pair at `7db10aa90b83b934d1858180afa9c9c457897a59`, API157/protocol 1. The Git baseline remains `6ab6b25`; earlier Scene navigation/default-foundation work is still uncommitted. No Git state changes or user-project edits were performed by the agent.

## Artifact and identity

- Release: `browser-api157-7db10aa90b83`, repository `roscosmo/PeepOS`.
- ZIP: `peepos-browser-api157-7db10aa90b83.zip`.
- ZIP SHA-256: `315f1df6f6dcd935375a2965cc149434d92652fa1e66028365f5ab378e096193`.
- Manifest SHA-256: `44cc7feac1cf9be0efe42401fd616078ebb80ddcba579ef7f7ff38e4990116f9`.
- Published acceptance report SHA-256: `e6acecba481b69ab1708ced8741ddfc3f53fffdd9769d6e4c045a463ed184699`.

The ZIP matches the supplied checksum and GitHub asset digest. The normal Studio installer verified all manifest members, identities and file hashes before installing the 22-file distribution. The explicit contract sync imported 461 manifest-listed files from the full remote commit. No vendored files were hand-edited and no local OS checkout was read. Offline snapshot verification against fresh `service.hello` confirms API157/protocol 1. The browser initializes against matching source/contract identities through its existing runtime gate.

The downloaded OS acceptance report names this exact artifact, reports `passed: true`, and includes Scene deletion, targeted thumbnails, received comparisons/forwarding, bounded saturation, writable visual/Facing bindings and native/browser egg equality. This is published OS evidence, separate from Studio consumer tests and author verification.

## Integrated versus next controls

Implemented here: matching runtime/contract pins, current discovery assertions, a repeatable public-worker integration test and existing browser regressions. Target-scoped authoring gates and returned readiness diagnostics remain authoritative. No migration, implicit Save, relays, scratch variables or generated replacement destinations were introduced. Studio has no routine Clamp control to remove.

Fresh discovery exposes:

- `authoring_foundation.scene_lifecycle`: public `scene.delete`, entry/last deletion, no replacement, preserved incoming references, incomplete Save and undo/redo.
- `scene_thumbnails`: single-Scene selection, transitive dependency identity and preserved live preview.
- `targeted_inputs.received_comparisons`: typed operands, response-program revision 12 and saturation to declared bounds.
- Terminal-order callable discovery: visual/Facing bindings, received arguments and bounded build expansion. Dynamic outgoing payload construction remains unsupported.

Subsequent Scene deletion UI now passes its own fresh-project lifecycle (see SCENE_FLOW.md). Remaining Studio UI slices: targeted thumbnail controls/cache integration; received-value pickers/comparisons/forwarding; callable visual/Facing pickers. Backend availability does not qualify these UI interactions. The existing package-wide explicit thumbnail refresh remains in use until its own slice is completed. Scene deletion is no longer an OS dependency.

## Consumer verification

`npm run test:browser:api157` rebuilds the isolated browser test host and exercises the actual installed worker. Its 27 checks cover current discovery, targeted thumbnail closure/identity, layout and unrelated-source exclusion, unfinished unrelated Scenes, unknown target rejection, live preview continuation, atomic deletion failure, independent asset preservation, incoming-reference diagnostics, exact deletion undo/redo, referenced-source fresh-worker Save/reopen, strict Run/Build refusal, entry clearing, last-Scene deletion and empty-project persistence.

The new test separates non-map preview from independent-map deletion. Adding an unattached map to a non-map preview test invokes existing map-package admission; the fixture does not treat that as evidence against targeted thumbnails. The earlier API154 hardcoded version check in the objectless-map regression now follows the runtime pin while retaining all zero-object assertions. The historical deletion probe delegates to positive API157 checks when run against this pin.

Additional checks: frontend build; 13 contract-sync/runtime-installer safety tests; 21 Scene model tests; the actual fresh-project authoring GUI journey (22 checks); the objectless-map GUI journey (5 checks, four intercepted Build downloads). The first sandbox-only contract test attempt could not create its repository-local Windows junction; the permitted local-junction run passed all 13 tests. The GUI journeys use disposable repository-local storage and create source through Studio controls. No user project was opened. Hardware and tablet qualification are not claimed by Studio tests; the OS contract documents bounded-saturation HW6 evidence separately.

The complete `npm run test:browser` regression suite also passed, including the 27-check API157 consumer, existing 34-check Scene-exit worker journey, 19-check objectless-map consumer, map/grid/camera/placement/session checks and reusable-behaviour execution. The new standalone `npm run test:browser:api157` command passed after rebuilding its own host. The integration is complete; the new authoring controls require separate implementation and author verification. Scene deletion has since been implemented and automated-tested, with the backend export limitation recorded in OS_REQUESTS.md.

Evidence is generated under `dist-test/browser/`: `api157-integration.json`, `website-discovery.json`, `api157-authoring.log`, `api157-regression.log`, `api157-objectless-ui.log`, `scene-workflow/report.json`, and `api154-ui/report.json`. The latter retains its historical fixture name while testing the current pinned worker.

## Reload and repeat

Save/download existing browser work, refresh, then reopen to start the API157 worker. No separate backend process restart is required. A fresh checkout installs the pinned bundle through `npm run browser:runtime`.

```powershell
npm run browser:verify
node scripts/sync-peepos-contract.cjs --verify --hello dist-test/browser/website-discovery.json
npm run test:browser:api157
npm run test:browser
npm run test:browser:authoring
npm run test:browser:api154
```

## Checkpoint commands for the author

These commands include the preceding uncommitted browser Scene workflow so its source, tests and documentation remain together. They exclude desktop and user-project changes. The agent has not staged or committed anything. Review the summary before committing; no push is requested.

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
if (@(git diff --cached --name-only).Count -ne 0) { throw 'Review the existing index first.' }
$api157Paths = @(
    'BROWSER_STUDIO.md'
    'BROWSER_VISUAL_SYSTEM.md'
    'NEW_AGENT_ALIGNMENT.md'
    'PEEPOS_CONTRACT_SYNC.md'
    'browser/API157_INTEGRATION.md'
    'browser/OS_REQUESTS.md'
    'browser/SCENE_FLOW.md'
    'browser/LOGIC_WORKSPACE.md'
    'browser/STAGED_ACTIONS.md'
    'browser/src/stagedActions.ts'
    'browser/src/StagedActionInspector.tsx'
    'browser/src/ActionValueFields.tsx'
    'browser/src/ActionDiamond.tsx'
    'browser/src/actionDropGeometry.ts'
    'browser/src/actionKinds.ts'
    'browser/src/FlowCanvas.tsx'
    'browser/src/VisualInspector.tsx'
    'tests/browser-staged-actions-ui.cjs'
    'tests/browser-staged-actions.test.cjs'
    'tests/run-browser-staged-actions-ui.cjs'
    'tests/run-browser-tests.cjs'
    'BROWSER_REBUILD_PLAN.md'
    'browser/runtime-release.json'
    'browser/src/App.tsx'
    'browser/src/LogicCanvas.tsx'
    'browser/src/SceneExitNode.tsx'
    'browser/src/SceneOverview.tsx'
    'browser/src/SceneProperties.tsx'
    'browser/src/SceneDestinationField.tsx'
    'browser/src/GoToDraftProperties.tsx'
    'browser/src/pendingGoTo.ts'
    'browser/src/logicWorkspace.ts'
    'browser/src/logicWorkspaceBindings.ts'
    'browser/src/goToWorkspace.ts'
    'browser/src/flowActions.ts'
    'browser/src/visualAuthoring.ts'
    'browser/src/stateConnections.ts'
    'browser/src/authoringFeedback.ts'
    'browser/src/model.ts'
    'browser/src/layout.ts'
    'browser/src/sceneAuthoring.ts'
    'browser/src/styles.css'
    'package.json'
    'tests/browser-api154-objectless.cjs'
    'tests/browser-api157-check.cjs'
    'tests/browser-runtime-check.cjs'
    'tests/browser-scene-authoring-ui.cjs'
    'tests/browser-scene-authoring.test.cjs'
    'tests/browser-scene-delete-probe.cjs'
    'tests/browser-scene-delete-ui.cjs'
    'tests/browser-scene-delete-export.cjs'
    'tests/browser-goto-before-config-ui.cjs'
    'tests/browser-logic-workspace.test.cjs'
    'tests/browser-logic-workspace-worker.cjs'
    'tests/browser-logic-workspace-ui.cjs'
    'tests/browser-layout.test.cjs'
    'tests/browser-goto-unfinished-worker.cjs'
    'tests/browser-host-entry.ts'
    'tests/browser-website.cjs'
    'tests/run-browser-api157-check.cjs'
    'tests/run-browser-scene-delete-ui.cjs'
    'tests/run-browser-scene-tests.cjs'
    'tests/run-browser-goto-before-config-ui.cjs'
    'tests/run-browser-logic-workspace-ui.cjs'
    'vendor/peepos-contract'
)
git add -- $api157Paths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed.' }
git diff --cached --stat
```

After reviewing the summary:

```powershell
git commit -m "Integrate API157 and complete Scene lifecycle and unfinished wiring"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed.' }
git log -1 --oneline
git status --short
```
