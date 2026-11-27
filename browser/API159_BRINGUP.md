# API159 bringup plan - 26 November 2026

Status: API159 runtime/contracts integrated at 06d9e76c4ad443f53ec41a0f9171406a65380c45. See API159_INTEGRATION.md for actual consumer/GUI evidence and target restrictions. Background and the authored Map-camera editor backdrop are delivered; see SCENE_BACKGROUNDS.md. The earlier map-only render-hook blocker was an audit error and the OS request is withdrawn. Condition/join and alignment controls below remain planned. The supplied OS handoff is retained in API159_HANDOFF.txt. Its qualification is OS evidence, not Studio GUI qualification. Do not infer capabilities from this plan before verifying the imported contracts and fresh discovery.

## 1. Integrate the matching pair before new feature work

- Target source/contracts revision: 06d9e76c4ad443f53ec41a0f9171406a65380c45.
- Expected release: browser-api159-06d9e76c4ad4.
- Expected archive: peepos-browser-api159-06d9e76c4ad4.zip.
- Obtain the archive SHA-256 from that release's .sha256 sidecar; no hash was supplied in the handoff. Verify the downloaded bytes and runtime manifest using the Studio installer process. Never mix revisions or guess checksums.
- Import only through scripts/sync-peepos-contract.cjs at the full revision using contracts/export-manifest.json. Read the imported README, Studio_API158_Branch_Convergence.md and Studio_API159_Visual_Placement_and_Scene_Backgrounds.md. Do not inspect or modify the OS checkout or hand-edit vendor files.
- Verify offline contract/runtime integrity and compare fresh service.hello with the pins. Record actual target-context admission and authoring_foundation.scene_background, actor_editing.visual_alignment and convergence discovery.
- Run browser build and the existing aggregate regression. Re-run fresh-project Scene authoring/deletion, staged State/flow/Go to Scene and staged action GUI journeys with this worker. Confirm older unfinished and complete archives remain editable, support history and reopen, and retain staging metadata. Check the outstanding saved-deleted-Scene export issue; mark resolved only if the public reproduction passes.

## 2. Scene Background - the first small authoring increment

Status: Background controls, White/Black canvas, authored Map-camera image below separately editable artwork, history/persistence, named diagnostics and selective caches are implemented and automated-tested. See SCENE_BACKGROUNDS.md (12 fresh-project GUI checks and ten public-worker pixel/source comparisons). No new OS render operation is required; the previously reported blocker is withdrawn. The remaining text is the full intended acceptance scope.

Add one discovery-admitted Scene-level Background control using scene.background.set. White/Black belong to non-map Scenes; offer Map when a map is attached. Loaded unfinished/mismatched source stays inspectable, editable and saveable. Show exact returned authored paths on explicit readiness checks; do not silently attach/detach maps or substitute backgrounds to repair it.

Preserve compatibility effective defaults: map for attached-map Scenes and white otherwise. Use the returned/public source semantics, not generated fill rectangles, objects, States, handlers or Menu components. This is authored presentation, not a gameplay action.

The placement canvas matches the authored effective background. Reuse the existing Map editor tile compositor and camera projection for the authored map view below screen-space UI. Keep it separate from gameplay execution and from the emulator's canonical running state. Cache the local camera image across layout gestures; never compile/reset gameplay or regenerate it per drag.

From New, test White/Black visual changes in editor and real preview, delete/history/reopen where applicable, incomplete mismatches and repair, current-revision Build and zero generated content. Test small-map/overscan base colour, unchanged off-map collision, camera changes and screen-space artwork over Map. Add thumbnail dependency/invalidation tests for background/map base-colour/camera changes while unrelated Scenes stay cached. Layout changes must cause zero semantic/Build/reset/thumbnail jobs.

## 3. Conditions and real branch joins - continue the non-map game slice

Current evidence: the ordinary embedded-flow condition/join increment is implemented and automated-tested. See CONDITIONS_AND_JOINS.md for fresh-project GUI, nine model checks plus shared-SVG coverage, 25 packaged-worker checks, the eight-check direct-arrow/boundary-exit GUI journey, the shared line treatment and context limits. Author verification, broader contexts, queued-send/rollback GUI coverage and complete Title/Play/Results acceptance remain pending. The following paragraphs retain the full intended gate.

Continue the agreed place/configure/attach workflow for conditions and consistent variable actions. API158 permits multiple incoming edges and genuine shared tails within its advertised ordinary, reusable-behaviour, actor-output and callable graphs. Inspect existing serializers, action removal/reordering, flow wiring and graph traversal for assumptions that a node has one predecessor. Preserve loaded joins even in contexts whose complete creation UI is not yet delivered.

Use ordinary converging edges and stable node identities. Never duplicate the tail per branch or create relays/hidden States. Discovery and the public schema determine which roots/branches may share source; do not assume separate trigger response graphs can be merged by a client-only link.

Preserve bounded DAG semantics: no cycles/recursion, maximum 32 nodes and 32 expanded paths, at most eight decisions/eight actions on the selected path and existing whole-chain budgets, verified against discovery/contracts. Keep incomplete experiments saveable and local until attached; report actual atomic rejection without losing drafts. A merge is not a new inspector ownership/position form or a new connector style. Use the agreed SVG routing, junction semantics and line-jump rules; crossings do not create joins.

Test two independently configured paths converging onto one identifiable action/tail through GUI construction from New. Observe the tail exactly once for either selected branch, terminal destination after the tail, queued recipients after the sender and complete event-chain rollback on failure. Include shared-tail deletion/retarget, detach/reattach, undo/redo, unfinished Save/reopen, actual preview and Build. Authoring coverage of other contexts follows separately; public-worker tests alone do not qualify their GUI.

Then complete Title -> Play -> Results with inputs, score checks and explicit restart/reset, using alternate names and layouts. Current API159 target discovery still requires all Scenes map-bound for terminal-order package Build; non-map preview is supported but non-map package delivery needs a public OS projection/clarification. Keep this limitation explicit and never attach maps as a workaround. This remains an acceptance exercise rather than a game-specific construction path.

## 4. Per-visual alignment - map-core slice

Expose a compact 3x3 anchor and signed X/Y pixel nudges separately for the primary visual (visual_alignment) and every additional visual (visual_bindings). Use discovered public entity operations and exact schemas. Keep alignment separate from animation frame pivots. Each binding submits semantic alignment OR legacy numeric offsets, never both; preserve old numeric bindings until an explicit author edit chooses conversion.

Test all nine anchors, positive/negative nudges, art larger than a cell with negative resolved offsets, distinct settings for multiple visuals and different animation frame sizes. Confirm logical cell/collision/camera ownership does not move when only artwork alignment changes. Cover removal, undo/redo, Save/reopen, actual preview and Build; duplication and any later template/copy UI must preserve semantics. OS reports lowering to existing runtime offsets with no added per-frame device cost; Studio must not add a per-frame authoring/offset loop.

## Evidence and delivery

Deliver integration and each UI slice separately. Record implemented, automated-tested, author-verified and missing independently. Keep diagnostics/request counters and deletion/history/failure/reopen checks in every slice. OS reports hardware and browser/native equality qualification; no new Studio hardware, tablet or long-session qualification is claimed. User projects remain untouched. Save/download before refreshing for a newly integrated worker; no separate backend process restart is needed.


### Reviewed flow overhaul

Condition check-type consolidation and configure-before-connect now cover Variable, Cell clear, Property and Find object in the ordinary-machine GUI slice. Typed available-data cues and light/dark flow tokens are ready for author review. See FLOW_OVERHAUL.md for tested outcomes and remaining context/ability gaps; API presence is not GUI completion.
