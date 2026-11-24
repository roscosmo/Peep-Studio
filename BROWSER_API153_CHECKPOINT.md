# API153 browser checkpoint before the next OS integration

Prepared 25 November 2026. This is a review/commit guide, not an API update. No staging, commit or push has been executed. The index was empty at review.

Baseline: PeepOS API153 at `3748b29f02d999437cc6648f979bc5a6b753b721`. HEAD at preparation: `eafb007` (Document browser restart and complete local flow authoring fixes). The earlier API153 runtime/contract integration is still uncommitted and is included so this checkpoint is reproducible. No newer API has been supplied or integrated in this pass.

## Scope reviewed

The explicit list below includes 94 existing changed/new files plus this guide. It captures the current browser baseline: the verified API153 contract snapshot and runtime pin, target-authoring palette gates and diagnostics, performance instrumentation, Scene flow and Go to Scene authoring, pending-node persistence and machine ownership, New Scene in context, shared graph/socket presentation, prior browser map-object deletion and flow-binding fixes, and their test harness changes. The checkpoint is broader than the latest inspector convenience change.

- root docs and package script: 7 files.
- browser source, pin and docs: 46 files.
- browser tests: 21 files.
- contract snapshot: 21 files.

Excluded: desktop `src/` and `electron/` changes, their tests, `README.md` and `DUNGEON_AUTHORING_GUIDE.md` desktop notes, all authoring projects and external artwork, `.runtime-download/`, generated builds, test evidence and installed worker binaries. No user projects were opened or edited. Shared alignment/restart documents are included as current editor instructions; older entries remain history.

Static relative-import review found no changed dependency outside the proposed checkpoint. The browser's shared `src/placementGeometry.ts` dependency is already tracked and unchanged. The worker files remain generated/ignored: a fresh checkout installs the release named by browser/runtime-release.json using the existing runtime installer; contract files alone are not a worker distribution.

One extra blank line at the end of browser/src/sceneExits.ts was removed during whitespace review; no application logic changed in this checkpoint-preparation pass.

## Verification and limits

- Offline contract verification: 456 files pass at the pinned revision. This integrity check does not claim fresh backend discovery matching by itself.
- Installed API153 runtime verification: passes at the same revision.
- Browser production build and the built GUI authoring journey: pass; all 18 GUI checks passed again in this checkpoint review.
- Browser regression suite: passes again in this checkpoint review, including 19 Scene model tests, 146 general model tests, inspector markup, public-worker and behavior workflows.
- Tracked checkpoint diff: whitespace check passes with CRLF-aware Git settings. New files were also checked directly.

Existing qualification limits remain: author acceptance of the wider Scene visual/lifecycle work is pending; tablet and long-session performance are not qualified. The three-Scene map export fixture still reproduces the documented `PACKAGE_NOT_READY: SMG1: invalid instance metadata context/work bound`, including its Stay comparison. Passing preview/authoring tests is not a claim that this export dependency is resolved. See browser/OS_REQUESTS.md and browser/SCENE_FLOW.md.

## Stage this checkpoint only

Run this block in PowerShell. It deliberately refuses an already populated index or a changed runtime pin, and uses explicit paths rather than `git add -A`. It does not commit. Review the short staged summary before using the separate commit command.

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
$existingStaged = @(git diff --cached --name-only)
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the index.' }
if ($existingStaged.Count -ne 0) { throw 'The index already contains staged work. Review it separately before staging this checkpoint.' }
$checkpointPin = Get-Content -LiteralPath 'browser/runtime-release.json' -Raw | ConvertFrom-Json
if ($checkpointPin.api -ne 153 -or $checkpointPin.revision -ne '3748b29f02d999437cc6648f979bc5a6b753b721') { throw 'The runtime pin has changed since this checkpoint review.' }
$checkpointPaths = @(
    'BROWSER_API153_CHECKPOINT.md'
    'BROWSER_REBUILD_PLAN.md'
    'BROWSER_RESTART_HANDOFF.md'
    'BROWSER_STUDIO.md'
    'BROWSER_VISUAL_SYSTEM.md'
    'NEW_AGENT_ALIGNMENT.md'
    'browser/DIAGNOSTICS.md'
    'browser/OS_REQUESTS.md'
    'browser/SCENE_FLOW.md'
    'browser/planning-specimen.svg'
    'browser/runtime-release.json'
    'browser/src/App.tsx'
    'browser/src/BoundaryGrip.tsx'
    'browser/src/DiagnosticsPanel.tsx'
    'browser/src/EmulatorDock.tsx'
    'browser/src/GoToDraftProperties.tsx'
    'browser/src/GraphConnectionLine.tsx'
    'browser/src/GraphConnector.tsx'
    'browser/src/GraphSocket.tsx'
    'browser/src/GraphZoomControls.tsx'
    'browser/src/LogicCanvas.tsx'
    'browser/src/NewSceneExitProperties.tsx'
    'browser/src/PlacementWorkspace.tsx'
    'browser/src/SceneDestinationField.tsx'
    'browser/src/SceneExitNode.tsx'
    'browser/src/SceneExitProperties.tsx'
    'browser/src/SceneOverview.tsx'
    'browser/src/SceneProperties.tsx'
    'browser/src/StudioSettings.tsx'
    'browser/src/VisualInspector.tsx'
    'browser/src/authoringFeedback.ts'
    'browser/src/behaviorAuthoring.ts'
    'browser/src/boundaryLayout.ts'
    'browser/src/desktopTransitionRouting.ts'
    'browser/src/diagnostics.ts'
    'browser/src/entryThumbnails.ts'
    'browser/src/flowActions.ts'
    'browser/src/flowAuthoring.ts'
    'browser/src/flowEndpoints.ts'
    'browser/src/flowPlacements.ts'
    'browser/src/graphCrossings.ts'
    'browser/src/layout.ts'
    'browser/src/mapObjects.ts'
    'browser/src/model.ts'
    'browser/src/operationErrors.ts'
    'browser/src/preview.ts'
    'browser/src/runtime.ts'
    'browser/src/sceneAuthoring.ts'
    'browser/src/sceneExits.ts'
    'browser/src/sceneFlowRouting.ts'
    'browser/src/styles.css'
    'browser/src/targetCapabilities.ts'
    'package.json'
    'tests/browser-api152-group-export.cjs'
    'tests/browser-behavior-interactions.tsx'
    'tests/browser-camera-check.cjs'
    'tests/browser-camera-interactions.tsx'
    'tests/browser-diagnostics.test.cjs'
    'tests/browser-feedback.test.cjs'
    'tests/browser-flow-inspector.test.tsx'
    'tests/browser-grid-check.cjs'
    'tests/browser-group-delete.cjs'
    'tests/browser-groups.test.cjs'
    'tests/browser-host-entry.ts'
    'tests/browser-runtime-check.cjs'
    'tests/browser-scene-authoring-ui.cjs'
    'tests/browser-scene-authoring.test.cjs'
    'tests/browser-scene-exits-runtime.cjs'
    'tests/browser-scene-ui.cjs'
    'tests/browser-target-capabilities.test.cjs'
    'tests/browser-website.cjs'
    'tests/run-browser-authoring-ui.cjs'
    'tests/run-browser-scene-tests.cjs'
    'tests/run-browser-tests.cjs'
    'vendor/peepos-contract/_snapshot.json'
    'vendor/peepos-contract/contracts/README.md'
    'vendor/peepos-contract/contracts/export-manifest.json'
    'vendor/peepos-contract/docs/01 Platform/Power/Power_and_Sleep_Policy.md'
    'vendor/peepos-contract/docs/01 Platform/Rendering/Display_and_Rendering_Contract.md'
    'vendor/peepos-contract/docs/01 Platform/Shell_and_UI_Navigation_State_Machine.md'
    'vendor/peepos-contract/docs/01 Platform/Storage/Storage_and_Installer_Contract.md'
    'vendor/peepos-contract/docs/03 Engine API/Studio_API152_Capability_Audit.md'
    'vendor/peepos-contract/docs/03 Engine API/Studio_API153_Target_Authoring_Contract.md'
    'vendor/peepos-contract/tools/authoring/browser_runtime/README.md'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/actor_output_response.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/actor_templates.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/behavior_library.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/callable_flows.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/coordinated_source.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/flow_library.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/inventory_conditions.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/map_export_discovery.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/response_conditions.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/service.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/target_authoring.py'
)
git add -- $checkpointPaths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; do not commit until the index is reviewed.' }
$unexpectedStaged = @(git diff --cached --name-only | Where-Object { $_ -notin $checkpointPaths })
if ($unexpectedStaged.Count -ne 0) { throw 'The index contains files outside this checkpoint.' }
git -c core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Resolve the reported staged whitespace issues before committing.' }
git diff --cached --stat
```

After reviewing that staged summary, commit with:

```powershell
git commit -m "Checkpoint API153 browser authoring, diagnostics and Scene workflow"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; do not begin the API integration yet.' }
git log -1 --oneline
git status --short
```

Unrelated desktop/project changes are expected to remain unstaged after this commit. This checkpoint does not resolve or include those changes. Do not push as part of these commands. Keep the next API integration in a separate commit after this baseline exists.
