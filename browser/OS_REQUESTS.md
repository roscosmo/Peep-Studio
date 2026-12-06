# OS requests and resolution status

Recorded 2026-11-15. Continue independent Studio GUI work while OS is unavailable. These notes are not authorization to modify the OS repository or user projects.

## Complete enemy duplication

User-reported blocker: duplicating the configured Enemy and placing the copy fails with `ACTOR_ASSEMBLY_INVALID: 'object_writes'`, including on empty map cells.

Required authoring result: duplicate the complete object setup, including its reusable behaviour instance and bindings, then place it independently without reconstructing its logic. Preserve shared behaviour definitions and independent per-instance state/properties. Verify normal public transactions, undo/redo and save/reopen.

Status: addressed by published API143, revision 5e85ad2ae579f0706184a834c6fc11b5620abcbb, now installed in Studio. Studio worker regression passes duplication, independent entity bindings/shared definition, undo/redo and save/reopen. Full Studio Map workflow verified in isolated browser storage: select original, Duplicate object, real pointer placement at cell (6,5), Undo, Redo, Save, browser reload and archive reopen. Assertions confirm collision, artwork, properties, writer/Target bindings, independent entity IDs and shared behaviour definition; original entities and routing bridges remain unchanged.

## Play SFX inside reusable behaviours

Required authoring result: an Enemy behaviour can use the same Play SFX action and sound selection as ordinary machine logic, without a relay machine or forwarding events solely for audio.

Verified against Studio's bundled API140 runtime, revision `81112f9667da4683d0271e25fe984895aaf6095a`: a public transaction accepts the action as editable source, but execution validation reports `INSTANCE_SOURCE_INVALID` at `scenes[main].machine_logic.instance_behaviors`, with `SMG1: behavior actions must be property operations or named self SEND`.

OS needs to assess and expose behaviour sound execution through public authoring and preview, and identify device-export support separately. Preserve event order and the existing audio consumer protocol. Studio can then enable the ordinary Play SFX control for reusable behaviours.

Status: OS limitation addressed in API143. Studio now exposes Play SFX directly in behaviour responses, plus Play effect, Play clip and Cancel clip with Self/existing visual bindings. No completion callbacks or relays are generated. Existing Studio audio acceptance passes actual Web Audio start and save/reopen on API143; mounted Studio action-inspector tests now pass SFX selection and actual Web Audio playback, Shake/Invert switching and rendered effects, active clips, cancellation, instance isolation and subsequent archive save/reopen. Shake → Invert incorrectly retained amplitude; Studio now removes that field. Full Map-canvas duplicate-button/place interaction, undo/redo and save/reopen now pass tests/browser-map-duplicate-ui.cjs. The earlier API140 rejection above is historical.

## Live inversion of placement objects

Required authoring result: toggling Inverted on a screen-placement sprite updates the running appearance without resetting gameplay. Undo/redo should behave the same way.

Verified on the same bundled API140 revision: applying `object.set_defaults` with `inverted: true` during preview returns `preview_update: restart_required` and no `preview_snapshot`. The published live-visual subset currently covers only `x`, `y` and `visible` on active-Scene screen objects. Firmware/runtime inversion capability does not by itself provide live authoring-update support.

Request: extend the public live visual-update path to inversion where safe, preserving running State, time and other gameplay values. Specify any exclusions for runtime overrides, menu or world objects. Keep revision checks, undo/redo and explicit Save.

Status: addressed by API143 revision `1cfac44e90044631b82ccf11ea8320eefa5818a3`. Studio consumes live inversion snapshots and preserves preview revision, elapsed time, States, variables and animation/effect phase through edit/undo/redo. Excluded edits keep the source and show the restart reason without silently restarting.

## Visibility-edit latency grows with unrelated asset content

Required authoring result: toggling a placement sprite's visibility updates appearance without a noticeable pause in gameplay.

Measured `project.apply_commands` round-trip times against the packaged API140 browser worker, excluding Studio React rendering:

| Disposable project | Visibility transaction |
| --- | --- |
| One sprite | 19–29 ms |
| 257 frames, 25 objects | 82–91 ms |
| 4,097 frames, 25 objects | 423–455 ms |

Studio serializes preview advances with authoring operations for revision safety, so a slow transaction delays preview. The backend returns the full document and computes validation/readiness information on this path. Asset-count scaling is measured; individual backend phases have not been profiled. These tests do not establish the entire cause of the user's roughly one-second pause in their own project.

Request: profile the live-visual transaction and assess how to avoid work proportional to unrelated project assets for small appearance edits. A supported efficient update path should retain atomic edits, revision handling, returned preview state, diagnostics and undo/redo. Studio must not bypass public transactions or conceal a gameplay stall with an optimistic checkbox update.

Status: backend correction integrated at `1cfac44e90044631b82ccf11ea8320eefa5818a3`. Studio runtime-client medians: 16 ms (1 frame/1 object), 42 ms (257/25), 140 ms (4,097/25). Seven measured transactions after warmup. These are disposable workload measurements excluding React paint, not the user project or Android. Large full-document responses still cause measurable latency.

## API143 integration verification

Runtime and 417-file contract snapshot are pinned to 5e85ad2ae579f0706184a834c6fc11b5620abcbb. Runtime ZIP SHA-256 verified against the delivery. Studio initialization enforces API143/protocol 1 and the matching revision. Both offline integrity checks pass. Existing patrol workflow passes. New regression tests complete duplication/history/persistence and admission of behaviour Self inversion. Visibility latency and live authored inversion remain open: runtime effect inversion is not the same operation as live editing an object default. Physical HW6 and Android are not qualified by these Studio tests.

Map UI acceptance uses an isolated Electron browser profile and real pointer events against Studio at localhost:5174. No user project was loaded or modified. The fixture is generated by tests/browser-api143-check.cjs, then imported through the normal Open control. The screenshot is retained in dist-test/browser/duplicate-ui.png.

## API143 duplication replaces shared callable references (resolved)

Reproduced against the published API143 worker, revision `5e85ad2ae579f0706184a834c6fc11b5620abcbb`, in a disposable Studio-authored project with two States and two linked Cell clear flowcharts.

Before `scene.actor.duplicate`, both Scene and behaviour graphs contain `flowchart_links` mapping placement aliases to project `flowchart_definitions`. After duplication, those links disappear and the behaviour contains embedded `flowcharts` under the same aliases. Calls, conditions, actions and continuations survive; `execution_issues` is empty. The conversion persists through public Save/archive reopen. Undo restores the links.

Please preserve the authored shared-definition references when duplicating an instance. Duplication must not silently turn a shared project definition into an independent embedded copy. Keep unrelated Scene links, source definitions and graph metadata unchanged. Verify typed callable conditions, pass/blocked continuations and actions, not only legacy inline decisions.

Studio previously displayed only linked placements and dropped their layout during cleanup. Studio now reads both linked and embedded flows for canvas, hierarchy and layout, without inventing a shared link or altering source on load. This recovers visible existing embedded logic but cannot reconstruct the lost definition identity safely.

The earlier Map duplication acceptance above used legacy inline decisions; it did not establish callable-flow or arranged-layout preservation. New regression: `tests/browser-callable-duplicate-check.cjs`, exercising actual callable branches, custom positions, duplicate, undo/redo, archive save/reopen and embedded editing. Runtime correction must arrive through a new published browser artifact; Studio has not modified OS or vendored contracts.

Studio verification for this regression passes: both typed callable nodes and blocked wires render before/after duplication, Undo/Redo and archive reopen; saved flow positions survive pruning; machine dragging translates both flows; embedded naming remains editable. The real Map Duplicate/click-to-place test now uses the callable-flow fixture and checks both flow positions after duplication and fresh reopen. No user source was edited.

## Corrected API143 release verification — 2026-11-15

Current runtime and 422-file contract snapshot: `1cfac44e90044631b82ccf11ea8320eefa5818a3`, API143/protocol1. ZIP SHA-256: `dff0bbb5797da0dca311cd2166cf95da5a826e36a2a23f9983bcba80d0dcc8a0`. Earlier revision statements above describe historical acceptance.

Complete runtime resources are loaded from a revision-specific URL directory. Initialization verifies full source/contract revision, not merely API143. No application service worker is installed. Save then reload the browser to start the corrected worker.

Linked typed-flow duplication now preserves Scene links and shared behaviour definitions exactly. Real Map Duplicate/click-to-place, undo/redo and Save/reopen pass. Both independent enemies traverse clear/blocked branches and turn at both boundaries. Existing embedded flows remain supported without guessing lost shared identities.

Mounted object-inspector inversion, visibility and undo/redo preserve live time, active effect and animation phase. World-object exclusion returns an understandable restart reason. Evidence: tests/browser-callable-duplicate-check.cjs, tests/browser-map-duplicate-ui.cjs, tests/browser-patrol-branches.cjs, tests/browser-live-visual-check.cjs and tests/browser-visibility-latency.cjs. All projects/profiles are disposable; no user project or local PeepOS checkout was used. Physical audio, Android and hardware qualification are not claimed by these tests.

## API151 ordered-group export continuation limitation — resolved in API152

Runtime/contracts: 4241a3e2d136e35f777e177f7b804bf0c9b8fdf9, API151/protocol 1. User's authored dungeon runs in preview but public Build rejects:

`RESPONSE_PROGRAM_UNSUPPORTED: scenes[main].machine_logic.routes[response_1].response.nodes[action_2]: installed groups require a following Stay terminal; pending continuations are not supported`

Pinned Combat_Device_Integration.md explicitly admits group-then-Stay but refuses following actions or an explicit State destination. Studio serializes its group diamond as a public group response node and preserves its next connection. An explicit self-loop is therefore not silently converted into Stay. The user's exact following chain has not been inspected; do not claim otherwise.

Request: support ordered-group continuations through public device export, including subsequent actions and explicit State destinations/self-loops already admitted by preview, preserving member/descendant-event settlement and authored order. If forms must remain restricted, expose precise diagnostics distinguishing the next action from a destination and identify their support separately. Do not require authors to generate relay machines or change intended gameplay just to export.

Studio will allow drag reordering on the same transition segment so the author can put a group send last. This does not remove the separate explicit-State restriction: last group followed by a State destination may still be rejected. No automatic rewiring or source migration is authorized.


### API152 integration verification — 18 November 2026

Resolved by runtime/contracts `e1083629d01c83c9754ff17a317106a4f4afd40f`, protocol 1.
ZIP SHA-256 `312aa061edfe076525fdadde4a3f3085bddcf392f47a9e2b4b94e3be6d63310d`.
The complete worker is installed at its revision-specific URL; all 453 contract
files verify offline. Fresh worker discovery confirms response-graph continuation,
RSP1 v10, explicit State destinations and actions after groups.

Studio's isolated two-enemy fixture moves both members in order and builds with its
explicit self-transition unchanged. Undo/redo and archive reopen preserve the
response; the reopened build has identical bytes. The original user's dungeon
still needs Build after Save, browser reload and reopen. No source conversion was
performed. Packaged /peep-studio/ loading, new project, save/reopen and Run/Stop pass
without external runtime requests. Evidence: tests/browser-api152-group-export.cjs
and tests/browser-website.cjs.

Use matching RSP1 v10 firmware and reinstall eggs after flashing (receipt 23).
Nested/recursive group restrictions remain; no new physical hardware or Android
qualification is claimed.


## API152 received-value comparisons — public authoring gap

Current browser pin: e1083629d01c83c9754ff17a317106a4f4afd40f.
Studio can author typed Damage(Amount), subtract Amount from Self.Health using
input.apply, compare Health to literal zero in a typed callable property check,
and set Self.Alive=false before an explicit Defeated destination. The actual
packaged worker admits, previews and exports this sequence.

The next requested operation is a direct check of a received value, e.g.
Damage -> Amount > 0, and eventually Health <= Amount. The pinned behaviour
response schema admits property.compare against a literal; targeted-input-v1
publishes input.apply but no received-value comparison. Typed_Callable_Flows.md
specifies literal value call arguments rather than runtime value expressions;
Spatial_Query_Plan.md also records the literal comparison limitation.

Please confirm whether a public received-value comparison/typed call argument
form exists outside these contracts; if not, provide that general capability.
Specify ordinary/reusable responses, callable-flow forwarding, preview/export
support and typed diagnostics. Studio will not invent argument.compare fields,
copy Amount into hidden scratch properties, or generate relay wiring.

Separate UI work remains for other admitted condition types; that is not an OS
request. No backend change is needed for the Health defeat sequence above.


## API152 actions inside local callable flows — confirmed binding gaps

Studio integration uses the packaged API152 worker at
`e1083629d01c83c9754ff17a317106a4f4afd40f`. Local flowcharts are still public
callable graphs even when the author has not shared their definition.

- `input.apply` is rejected within a called graph. Receiving Damage(Amount) can
  subtract Amount on the outer response, but cannot perform that same operation
  inside the local flow. Literal `property.add` inside a typed flow works and has
  been exercised through the inspector, save/reopen, undo/redo, preview and Build.
  Please provide a public way to forward received values into the flow and use
  them in actions; do not require hidden scratch variables or relay handlers.
- Reusable behaviour effects/clips accept Self on the outer response, but a typed
  callable's writable object parameter requires an ordinary owned Scene object.
  The packaged worker rejects `self` with “Caller does not own writable object
  self”; a literal Self action instead fails “Typed flow writes must use explicit
  writable parameter”. Please support the existing instance-owned visual binding
  within callable actions, preserving instance isolation and the existing
  completion restrictions.
- Ordinary Facing is a writable world reference, while the public callable
  property parameter binds behaviour properties and actor members bind x/y only.
  Studio currently exposes Set Facing inside behaviour flows via their writable
  Facing property, but leaves ordinary Facing on the response. Please confirm or
  supply the public typed binding for ordinary Facing inside a flow.

No backend files, vendored contracts or user projects were modified. These are
specific callable-context gaps, not requests for new combat-specific operations.
## API153 Scene lifecycle dependency — 24 November 2026

Pinned runtime/contracts: 3748b29f02d999437cc6648f979bc5a6b753b721. Fresh discovery's state_scene_graph.scene_commands contains scene.add, scene.rename and project.set_entry_scene; no public scene.remove/scene.delete operation is advertised. The pinned scene-object command catalog agrees. editor.scene_flow.delete_reference only removes editor references. This is an API gap, not permission to edit project files privately or inspect the OS checkout.

Required authoring result: remove a selected Scene, including the last or entry Scene, through one public undoable transaction. Preserve independent assets and unrelated Scene source; expose reference/readiness issues and retain incomplete editing states without inventing a replacement Scene or package entry. Specify reference rejection/preservation policy and save/reopen behaviour. Studio can add its delete control once that public capability is published. No OS implementation work was performed here.

Separate performance limitation: project.scene_thumbnails accepts only the project revision and internally builds the whole preview package. Studio now caches its results and requests refresh explicitly, never for layout. A future targeted entry-render operation/invalidation contract would allow independent Scene refresh without rebuilding unrelated content; this is not being approximated by starting runtime preview.

## API153 three-Scene map export admission — 24 November 2026

Public-worker reproduction in tests/browser-scene-exits-runtime.cjs, revision 3748b29f02d999437cc6648f979bc5a6b753b721. The fixture explicitly creates Main, Garden and Hall, with terminal-order machines, an ordinary response, mapped world data, tile artwork and one independently sprite-bound actor in each Scene. Main also contains an explicitly authored rectangle/action. Ordinary response Scene transitions, explicit same-Scene restart, and map-to-map preview work.

project.build_package returns PACKAGE_NOT_READY: SMG1: invalid instance metadata context/work bound. Replacing the same response's Scene ending with Stay produces the same refusal. The error therefore does not establish a Scene-ending-specific defect. No current fixture export/hardware qualification is claimed. Earlier no-entity and non-sprite-bound fixture failures were resolved with explicit fixture authoring, never automatic editor content creation.

Owner dependency: identify the exact installed metadata/context/work admission bound for this otherwise previewable source, and expose an authored path/actionable readiness issue if the source is outside supported limits, or correct the public build projection if it is admitted. Studio must not bypass admission or inspect local OS source. No external repository was touched.

The deterministic consumer fixture is tests/browser-scene-exits-runtime.cjs. Running the browser suite writes dist-test/browser/scene-exits-runtime.json (with and without Scene ending comparison) and dist-test/browser/scene-exits-map-fixture.zip. These generated files contain disposable source and can be supplied to the backend owner; they are not user projects and are not part of source staging.


## API154 retest — 25 November 2026

The three-Scene map admission issue above is resolved for the exact Studio consumer fixture under revision 2e1876bfc9571950ebfc09cd5253f29cbc455869. Both the Scene-ending package and Stay comparison build successfully. The test now requires those builds on API154 instead of accepting the historical metadata/work-bound refusal. Do not report that API153 fixture failure as an open API154 issue. This retest does not close the separate Scene-removal or targeted-thumbnail API requests.

The new API154 zero-object consumer fixture passes strict preview, Build, last visual deletion, history and deterministic fresh-worker Save/reopen. The built GUI separately passes map painting and attachment without objects, deletion of the last screen visual and last Scene-owned map entity, preserved map/camera/machine/State/entry data, and four verified Build/download operations with download files intercepted. No preview-accepted/Build-rejected semantic was found in these tested workflows. Broader target completeness remains the OS's planned API155 gate, not a qualification claim for all Studio controls.

## Scene deletion blocker reverified on API154 — 25 November 2026

The author requires every implemented authorable item to be deletable and undoable. Scene creation is not a complete lifecycle without this capability. The bundled worker at revision 2e1876bfc9571950ebfc09cd5253f29cbc455869 still rejects both scene.delete and scene.remove through project.apply_commands:

```json
{"code":"COMMAND_EXECUTION_MODEL_MISMATCH","message":"'scene.delete' is not supported for scene-owned objects"}
```

The scene.remove attempt returns the same code and corresponding command name. Reproduction: allocate a disposable project; project.create with terminal_order_v1; scene.add with schema version 2; try each deletion using the returned Scene ID and current revision. A subsequent command using that same revision succeeds and source comparison confirms both refusals preserved the project. No user project or OS checkout was opened.

Owner request: expose public revision-checked Scene deletion, discoverable for the browser's terminal-order V2 context, with undo/redo and Save/reopen. Cover an unreferenced Scene, package-entry Scene and last Scene. Retain independent assets and other Scenes. Specify incoming exit/response reference policy with exact authored-path diagnostics; reject atomically or preserve truthful unresolved references, never retarget or remove unrelated logic silently. Undo must restore the same Scene, owned machine/State/content identities and references. Studio will preserve its matching layout history and add the delete interaction after the public capability is published. This does not authorize implementation in PeepOS from Studio.

Run the focused public-worker probe from this repository (requires existing browser test-host build):

```powershell
$env:STUDIO_TEST_SCENE_DELETE_PROBE = '1'
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
& node_modules/.bin/electron.cmd tests/browser-runtime-check.cjs
Remove-Item Env:STUDIO_TEST_SCENE_DELETE_PROBE
```

Evidence: tests/browser-scene-delete-probe.cjs and generated dist-test/browser/scene-delete-probe.json. This is a verified API blocker, not an implemented or author-verified GUI deletion feature.

## Current resolution: API157 integration — 25 November 2026

The API154 Scene deletion blocker and targeted-thumbnail limitation above are historical. Runtime and contracts now pair at 7db10aa90b83b934d1858180afa9c9c457897a59. Actual Studio public-worker tests verify Scene deletion, preserved incoming references, exact undo/redo, entry clearing, last-Scene deletion, empty Save/reopen and dependency-scoped thumbnails preserving live preview. Their Studio controls remain next; do not confuse backend integration with completed GUI lifecycle.

Fresh API157 discovery and the matching published worker acceptance report also address the earlier received-comparison/forwarding and callable Self visual/Facing requests. Studio-specific controls and their context-by-context tests remain outstanding. Dynamic construction of outgoing event payloads is explicitly unsupported. Bounded runtime input.apply writes saturate to declared bounds; literal authoring errors and ownership/type diagnostics remain errors. The OS report's received-value, visual/Facing and native/browser egg tests are OS evidence, not new Studio GUI or hardware qualification.

See API157_INTEGRATION.md for current checksums, verification scope and exact checkpoint commands. No new OS target-contract defect was found in the API157 integration tests. This integration does not claim an exhaustive audit of every advertised action/context.

## API157 deletion of previously saved Scenes retains their files in exported ZIPs — open

Found during the actual fresh-project Scene-deletion GUI journey, then reproduced using only public worker operations at revision 7db10aa90b83b934d1858180afa9c9c457897a59. Logical deletion, undo/redo and fresh reopen work: the Scene is removed from the manifest and public document. However, project.save followed by project.export still includes the previously saved Scene source file, with its old bytes unchanged. An empty saved project can therefore contain unreferenced files for all deleted Scenes. The earlier backend integration deleted the target before its first Save, so it did not cover this case.

Minimal public sequence:

1. project.allocate; project.create with execution_semantics terminal_order_v1.
2. project.apply_commands: scene.add, display_name Previously saved room, scene_schema_version 2.
3. project.save, then project.export. Observe scenes/previously_saved_room.state.json in the ZIP.
4. project.apply_commands: scene.delete, scene_id previously_saved_room.
5. project.save, then project.export again.
6. project.json.scene_sources correctly excludes the deleted Scene, and fresh project.import/project.load exposes only main, but the ZIP still contains scenes/previously_saved_room.state.json with the same bytes.

Request: ensure explicit Save/export removes deleted Scene-owned source files while preserving independent maps, artwork, audio and unrelated source. Preserve atomicity, stable identities, undo/redo restoration and fresh reopen. Qualify deletion both before first Save and after Save/reopen, including entry and last Scenes, in the actual browser worker. Clarify the intended export cleanup contract if retention is deliberate. Studio is not filtering or rewriting backend Scene files in the archive.

Reproduce inside Studio with `npm run test:browser:scene-delete-export`. Evidence: tests/browser-scene-delete-export.cjs; generated dist-test/browser/scene-delete-export.json and scene-delete-export.zip. The GUI test also records leftover paths separately in dist-test/browser/scene-delete-workflow/report.json. Its assertions read active Scenes from project.json.scene_sources rather than counting all JSON files under scenes/; this distinction must remain explicit in verification claims.


## API159 retest and non-map Build scope - 26 November 2026

At revision 06d9e76c4ad443f53ec41a0f9171406a65380c45, the saved-deleted-Scene ZIP retention issue above still reproduces in the 11-check fresh-project GUI lifecycle. Public source and manifest exclude the deleted Scenes; old unreferenced files remain in the archive. See dist-test/browser/scene-delete-workflow/report.json.

A separate target-scope clarification is needed before promising the agreed terminal-order non-map game's package delivery. Fresh API159 discovery advertises target_authoring.package_requirements.all_scenes_map_bound=true and terminal-order device export map_profile_subset_and_readiness. A public project.create(execution_semantics=terminal_order_v1), followed by scene.background.set(main,black), previews as a full black non-map viewport. Build returns PACKAGE_NOT_READY with MACHINE_STARTUP_DEVICE_UNAVAILABLE at project.execution_semantics: 'Device export for this startup contract requires a supported terminal-order map package'. An explicitly authored converging input response also previews correctly and receives the same Build restriction. This matches the advertised package readiness, so it is not reported as a new preview/build contract defect. Please clarify which public startup/target projection produced the handoff's black non-map hardware package, and whether terminal-order non-map Build is intended to be admitted for Studio's selected target.

Reproduction/evidence: npm run test:browser:api159; tests/browser-api159-check.cjs; generated dist-test/browser/api159-integration.json retains returned paths and readiness policy. Its separate, explicitly map-bound fixture verifies convergence, black overscan and semantic alignment Build deterministically. Studio does not generate a map, no-op handler, hidden object or replacement destination to satisfy this restriction. No OS implementation/source was accessed.


## Withdrawn: API159 map-only authoring camera render request - 26 November 2026

The earlier report incorrectly treated the absence of an isolated backend framebuffer as a blocker for Studio's authored map camera view. Studio already has authoritative map/atlas source and an editor camera projection. Those existing components can be reused without executing gameplay or changing runtime semantics. The request for a new OS hook to complete this editor view is withdrawn; do not forward it as an active dependency.

Scene placement now reuses the Map editor's native tile compositor and cameraViewport, with a cached camera-sized world image below separate editable screen artwork. Actual public-worker comparisons check fixed/follow cameras, sprites/nudges/inversion, negative origin and base-colour overscan pixel-for-pixel. GUI construction verifies terrain display, artwork movement without ghosts, zero map repaint on layout, Save/reopen and Map Build. See SCENE_BACKGROUNDS.md. A canonical isolated runtime layer could be a later optional backend convenience, but is not required by the delivered authored view.

The separate non-map terminal-order Build restriction and deleted-Scene export retention requests above remain open; this withdrawal does not resolve them.


## API159 callable Find current-facing execution — confirmed blocker

See [API159_FIND_FACING_OS_REQUEST.md](API159_FIND_FACING_OS_REQUEST.md) for the actual packaged-worker reproduction. Literal Facing references fail callable expansion; typed Facing parameters expand to the wrong field for target-query admission, failing strict preview and Build. Fixed-direction strict preview is the passing control. Studio parameter conversion alone cannot complete this feature. The author checklist remains blocked pending an OS correction and full execution retest.


## Ordinary-flow follow-through and Find Build limit — 26 November 2026

Studio now publishes ordinary response-local charts directly as native response DAGs. The callable Facing expansion defect remains a real issue for explicit callable source, but no longer blocks ordinary Find current-facing preview. Actual A/turn/A and fresh-worker reopen pass. The ordinary Cell/shared-action package builds. The populated native Find-facing/shared-tail fixture rejects Build with RESPONSE_PROGRAM_UNSUPPORTED: typed: transport limits exceeded. See dist-test/browser/ordinary-flow-worker.json for the exact returned report. No package/hardware success is claimed for that query fixture and no limits are bypassed.

## API159 Find conversion with no attached map — 28 November 2026

Observed in the packaged API159 browser worker pinned at
`06d9e76c4ad443f53ec41a0f9171406a65380c45` during fresh-project transition tests.
This is a separate unfinished-authoring case, not a branch-selection dependency.

GUI reproduction: New Project; create screen artwork and an A-triggered response;
place and connect an ordinary flowchart; connect its Entry to an unconfigured
Variable Condition. With the Scene still having no map attachment, select that
Condition and change Check type to Find object. The normal existing
`project.apply_commands` / `scene.machines.set` edit returns
`BROWSER_TRANSPORT_ERROR`, with the public worker traceback ending in
`targeted_inputs.prepare`: `AttributeError: 'NoneType' object has no attribute
'get'`. The failing readiness expression attempts to read occupancy through
`scene.get('world',{}).get('map',{}).get(...)` when map is null.

Expected: preserve unfinished supported source with a named authored-path
readiness diagnostic, or return the appropriate atomic authoring rejection.
Never create a map, object, occupancy or handler silently. The frontend retained
the previous check after the failed response; backend rollback/revision
atomicity for this exception has not been qualified. This note records a GUI
reproduction, not a captured full JSON command transcript. Backend source was
not inspected or changed. Branch deletion testing continues independently with
Variable conditions and an explicitly authored map-based Find object workflow.

## API168 ordinary Machine State check takes the wrong branch — 6 December 2026

**Status: open; OS investigation requested when available.** Confirmed against
Studio's bundled API168 worker and pinned contracts at
`241ebccbcfecda8f619ed4b5004edffac37967ab`.

Required authoring result: an ordinary response can read a Scene machine's
current State and take True or False correctly. A one-off Flow is an editor
grouping of ordinary response nodes; it must not need reusable-callable semantics
to perform this check.

Fresh-project reproduction, with no imported project or previous preview:

- Observer owns Quiet and Alert and starts in Quiet.
- Main starts in Start. Its A-press response tests
  `{"machine_ref":"observer","state_ref":"alert"}`.
- True ends in Main/Yes; False ends in Main/No.
- Preview reset confirms Main/Start and Observer/Quiet.
- **Expected:** False, entering Main/No.
- **Actual:** the public trace records `when_true`, result `true`, and enters
  Main/Yes. Observer remains in Quiet.

The public source validates without execution or target issues. The emitted
decision is an ordinary response node, with no callable function or parameters.
The failure also reproduced when querying the receiving machine itself, but the
cross-machine case as the first preview rules out self-reference and stale preview
state as necessary causes. The underlying cause has not been established.
Discovery advertises ordinary Machine State predicates and sampling before the
receiving machine's destination/actions.

Run with Electron, with `ELECTRON_RUN_AS_NODE` unset:

```text
electron tests/browser-first-pass-conditions.cjs --probe-machine-state
```

This probe intentionally fails on the pinned worker. Evidence containing the
authored graph, actual machine States and returned trace:
[machine-state-failure.txt](../dist-test/first-pass-conditions/machine-state-failure.txt).
Full reproduction and Studio handling:
[CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md](CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md).

Request: investigate ordinary Machine State predicate evaluation and reconcile it
with the advertised sampling contract. Qualify both True and False for own-machine
and other-machine checks in a fresh project, including reset, edits, Undo/Redo and
Save/reopen. Identify preview, package-build and installed-runtime results
separately; these Studio tests do not establish a device-runtime defect.

Studio currently leaves the new Machine State choice unavailable, preserves saved
checks and their inspector, and blocks unreliable ordinary Machine State preview
with a diagnostic at the actual node. No substitute execution, invented wiring,
backend changes or vendored-contract edits were made. Enable the choice only after
the corrected public worker passes the reproduction and branch-outcome checks.

## API168 incremental Cell offsets rejected despite advertised support — 6 December 2026

**Status: open; OS investigation requested when available.** Same pinned API168
worker/contract revision as above.

Required authoring result: an ordinary Scene object's Cell clear/blocked check can
inspect an object-relative endpoint, such as one column to its right, using the
advertised public form. This is an endpoint check, not swept clearance or pathfinding.

In the same fresh public-project fixture, `scene.machines.set` rejects a destination
whose `cell` is:

```json
{"kind":"actor_relative","x":1,"y":0}
```

**Actual:** `AUTHORING_STRUCTURE_INVALID` at
`scenes[checks].machine_logic.destinations[0].cell`, reporting that the object
does not match any allowed schema. Rejection occurs before preview execution.

Discovery advertises `actor_relative` destinations. The pinned
`destination-v1.schema.json` and behaviour destination schema contain that form,
but `incremental-destination-v1.schema.json`, used by ordinary incremental Studio
projects, omits it. Adjacent, absolute-cell and facing-relative adjacent checks
pass in the same fixture. These are ordinary one-off checks, not reusable calls.

Run with Electron, with `ELECTRON_RUN_AS_NODE` unset:

```text
electron tests/browser-first-pass-conditions.cjs --probe-cell-offset
```

This probe intentionally fails on the pinned worker. Returned rejection:
[cell-offset-failure.txt](../dist-test/first-pass-conditions/cell-offset-failure.txt).
See also [CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md](CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md).

Request: reconcile incremental authoring admission with the advertised destination
capability, then qualify signed offsets, clear/blocked results, out-of-bounds
behavior, registered occupancy, persistence/history, preview and package export.
If the supported subset is narrower, publish that distinction explicitly so Studio
can offer accurate choices. Behaviour-local schema support is not evidence that
ordinary incremental authoring accepts the same form.

Studio leaves ordinary object-relative Cell offsets unavailable, preserves existing
source, and exposes the tested adjacent/absolute/facing alternatives. No schema
validation was bypassed and no backend or vendored files were changed. Without
probe flags, `tests/browser-first-pass-conditions.cjs` passes 60 checks for the
available first-pass conditions, history, Save/reopen and public package build.

## Scene artwork properties exposed to conditions — 6 December 2026

**Status: open; new public capability requested by the author.** Reference:
Studio's pinned API168 contracts at
`241ebccbcfecda8f619ed4b5004edffac37967ab`. This is a missing authoring/runtime
capability, not a reproduced predicate-evaluation defect.

Required authoring result: conditions can select a Scene object—rectangle, line,
text, sprite or other supported artwork—and compare its properties directly.
This must work in White, Black and Map Scenes without adding a map, converting
artwork into a map entity, creating a behaviour or maintaining mirror variables.
Examples: “Rectangle / X > 40”, “Score text / Visible = True” and
“Overlay / Inverted = False”. Ordinary one-off Flows must inherit ordinary
response support; they must not require reusable/callable authoring.

Current boundary, confirmed by contract/Studio inspection:

- Scene-object actions already change position, visibility and inversion.
  Their write support does not expose corresponding condition reads.
- `event-response-v1.schema.json` exposes variable/world and specialised
  conditions, but no general Scene-artwork property predicate/reference.
- Existing world references expose `property`, `entity_x`, `entity_y` and camera
  coordinates against map/world targets. Studio's Property selector consequently
  reads map-entity custom properties or behaviour Self properties, not arbitrary
  members of `scene.objects`. The filtering pass did not remove an existing
  Scene-artwork property reader.
- `scene-object-model-v2.schema.json` describes artwork and its defaults/State
  overrides. That source model alone does not grant executable property reads.

Request to OS:

1. Publish typed, read-only Scene-object property references/conditions. Prioritise
   current X/Y position, visibility and inversion. State whether dimensions,
   drawing order/layer and selected artwork/animation identity are also readable;
   distinguish static authored properties from changing runtime properties.
   Explicitly document support or exclusions for text content and identifier
   comparisons rather than treating strings as integer/Boolean properties.
2. Define the value being observed: effective runtime value versus authored
   default, State overrides and temporary visual effects. Specify transaction
   sampling, including a property write followed by a check in the same response.
   Reading must not acquire a writer or change existing writer ownership.
3. Expose supported object kinds, property types, comparisons and execution
   contexts through public discovery and incremental authoring schemas. Separate
   author/save, strict preview, package build, installed runtime and hardware
   qualification; do not infer one from another or from broad family support.
4. Preserve unfinished/deleted-object references as editable, saveable source with
   diagnostics identifying the actual condition, Scene object and property.
   Never silently substitute defaults, omit a condition or invent supporting logic.
5. Qualify True/False outcomes for rectangles, text and sprites in non-map and Map
   Scenes, including earlier writes, State overrides, multiple objects, missing
   references, Undo/Redo and Save/archive reopen. Include ordinary responses and
   local Flows; document any separately qualified behaviour/callable subset.

Studio integration after delivery: an object selector using each object's proper
icon, followed by Property, Comparison and Value fields with the existing icons.
Filter properties by the selected object and actual published support, keeping
existing unavailable selections inspectable. This request covers property
comparisons; overlap/hit-testing, animation completion and received-value/event
semantics require separate deliberate contracts and are not implied here.

No backend or vendored contracts were changed. Studio must consume a published
capability before offering these as executable checks.
