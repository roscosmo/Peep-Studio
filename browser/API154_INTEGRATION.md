# API154 integration — 25 November 2026

Baseline checkpoint: fda7324 (95 files committed by the author). Runtime and offline contracts are now paired at 2e1876bfc9571950ebfc09cd5253f29cbc455869, API154/protocol 1. No Git state changes were executed by this agent.

## Published artifact

- Repository/tag: roscosmo/PeepOS, browser-api154-2e1876bfc957.
- Archive: peepos-browser-api154-2e1876bfc957.zip.
- ZIP SHA-256: 536f090ad5858b14eb1f793e5d91f123c2419cb1c09a860488acbc74082a95f3.
- Manifest SHA-256: 4eb9d977f28a548fac02d2b80a634615388f2258144450e784d4d93277c05eff.

The ZIP hash agrees with the published release notes and GitHub asset digest. The normal Studio installer checked manifest identity, snapshot revision, every member hash and archive membership before installation. The explicit contract sync tool imported 457 manifest-listed files; no vendored files were hand-edited and no local OS checkout was read. Fresh packaged-worker service.hello reports API154/protocol 1 and minimum_visual_objects_per_scene: 0. Snapshot verification against that fresh hello passes.

## Studio behavior and target policy

Studio already keeps map assets, Scene-owned entities and Scene screen visuals independent. There was no client-side minimum-one-object rule to remove. The paired backend now admits zero-object map execution/export. Attachment adds no Player or visual. Both existing deletion paths preserve unrelated foundation records. Readiness and build diagnostics remain authoritative; missing machines/entries are still refused.

The API154 registry change is the object minimum. Existing API153 target-scoped palette gates remain active and require author/save, strict preview, build projection and installed execution support for the selected context. The min-zero value is asserted from fresh discovery; it is not guessed from a service version or replaced by a client-side profile rule. Existing unsupported source remains compatibility inspection/removal material; no automatic migration, relays or replacement destinations were introduced. API155 and its future gameplay facilities remain plans, not palette grants.

## Verification

- npm run browser:verify: matching installed worker verified.
- node scripts/sync-peepos-contract.cjs --verify --hello dist-test/browser/website-discovery.json: all 457 files pass; live backend API/protocol match.
- npm run test:browser: existing model, inspector, worker and behavior regressions pass, including the new API154 worker workflow.
- npm run test:browser:authoring: all 18 actual GUI authoring checks pass on API154, including Go to Scene, context creation, strict readiness repair and Save/reopen.
- node tests/run-browser-api154-ui.cjs: five actual GUI workflow checks pass; four package downloads were validated by Studio and intercepted without writing files.
- Focused Scene-exit worker retest: 34 checks pass; both the previous three-Scene map exit package and Stay comparison now build. API154 requires both builds and no longer accepts the historical SMG1 bound refusal.

The new public-worker fixture has 19 checks: empty-project construction, standalone painted map, explicit attachment, Run and Build refusals before machine/entry setup, zero-object preview and Build, explicit addition and deletion of the last visual, undo/redo, unchanged camera/map/machine/State/entry data, no generated gameplay, deterministic package bytes and fresh-worker Save/reopen. Its first zero-object package hash is 2c2e5fb59d2de0b668b6a32e901e1e55498b464b8d91e9a4d4b9a40cc3b799d4 (2004 bytes). The ordinary map-object UI test separately adds/deletes its last independent Scene entity and builds again.

Evidence: dist-test/browser/api154-objectless.json (public command sequence and build hash); dist-test/browser/api154-ui/report.json and screenshots; dist-test/browser/scene-exits-runtime.json; dist-test/browser/scene-workflow/report.json. These are disposable test projects, not user projects. Screenshots were inspected.

No preview-accepted/Build-rejected semantic was found in these exercised API154 workflows. This does not claim API155-style exhaustive action/context qualification. If another admitted case fails, retain its public command sequence and returned authored-path diagnostics as an OS target-contract defect; do not generate workaround content.

PeepOS reports physical HW6 qualification for its genuinely zero-object fixture (install, launch, map rendering and STOP2) on 25 November. Studio's evidence here is desktop-browser/public-worker testing, not a new physical-hardware or Android test. The separate Scene deletion and targeted-thumbnail requests remain open.

## Reload and repeat

Save/download current work, refresh the browser, then reopen to load the API154 worker. No separate backend process restart is required. A fresh checkout installs the pinned artifact with npm run browser:runtime. To repeat the targeted GUI workflow:

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
npm run test:browser:api154
```

## Separate API154 checkpoint commands

Unrelated desktop and authoring-project changes remain excluded. These commands are provided for the author; they were not executed. Review the staged summary before committing, and do not push as part of this checkpoint.

```powershell
Set-Location 'C:\Peepshow\Peep Studio'
if (@(git diff --cached --name-only).Count -ne 0) { throw 'Review the existing index before staging API154.' }
$api154Paths = @(
    'BROWSER_STUDIO.md'
    'PEEPOS_CONTRACT_SYNC.md'
    'browser/API154_INTEGRATION.md'
    'browser/OS_REQUESTS.md'
    'browser/runtime-release.json'
    'package.json'
    'tests/browser-api154-objectless.cjs'
    'tests/browser-api154-ui.cjs'
    'tests/browser-runtime-check.cjs'
    'tests/browser-scene-exits-runtime.cjs'
    'tests/browser-website.cjs'
    'tests/run-browser-api154-ui.cjs'
    'vendor/peepos-contract/_snapshot.json'
    'vendor/peepos-contract/contracts/README.md'
    'vendor/peepos-contract/contracts/export-manifest.json'
    'vendor/peepos-contract/docs/03 Engine API/Response_Program_Transport.md'
    'vendor/peepos-contract/docs/03 Engine API/Studio_API152_Capability_Audit.md'
    'vendor/peepos-contract/docs/03 Engine API/Studio_API153_Target_Authoring_Contract.md'
    'vendor/peepos-contract/docs/03 Engine API/Studio_API154_Objectless_Map_Contract.md'
    'vendor/peepos-contract/docs/11 Development Tools/Peep_Studio_Empty_Scene_Validation_Handoff.md'
    'vendor/peepos-contract/tools/authoring/browser_runtime/README.md'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/service.py'
    'vendor/peepos-contract/tools/authoring/peepshow_authoring/target_authoring.py'
)
git add -- $api154Paths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed.' }
git diff --cached --stat
```

After reviewing that summary:

```powershell
git commit -m "Integrate API154 and verify objectless map authoring"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed.' }
git log -1 --oneline
git status --short
```
