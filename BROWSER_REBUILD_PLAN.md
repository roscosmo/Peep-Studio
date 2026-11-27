# Browser Studio rebuild plan

Updated 24 November 2026. Implementation is underway following the author's approval. Each delivered increment records its actual evidence; the remaining slices are plans. BROWSER_AUTHORING_PLAN.md remains historical API151 evidence. BROWSER_VISUAL_SYSTEM.md defines the shared visual grammar. Repository-only boundaries in AGENTS.md apply throughout.

Current next gate (26 November 2026): [API159 bringup](browser/API159_BRINGUP.md) precedes further reconstruction. Integrate the matching contracts/worker at 06d9e76c4ad443f53ec41a0f9171406a65380c45, then deliver Scene backgrounds, conditions with genuine branch joins, and per-visual alignment in the map-core slice. The API159 pair is now installed; see browser/API159_INTEGRATION.md for verified scope. Scene backgrounds and the ordinary embedded-flow condition/join increment now have automated implementation evidence; see browser/SCENE_BACKGROUNDS.md and browser/CONDITIONS_AND_JOINS.md. Author acceptance and the remaining contexts are separate. Per-visual alignment remains planned. Non-map terminal-order Build still requires an OS target projection: current discovery requires map-bound Scenes, while non-map preview works. The handoff includes API158 convergence and API159 presentation changes, not new runtime background/alignment actions. Historical API153 restrictions and missing-operation statements below must not override newer discovered contracts.

Current increment: Scene exit declaration/retarget/removal, ordinary response binding and local endpoint layout are implemented. SCENE_FLOW.md now records the screenshot-driven repair and actual built-GUI authoring test, alongside model/markup/public-worker checks and independent pending author acceptance. The empty-Scene first-machine edit pipeline and endpoint gesture lifecycle were repaired from actual UI failures. Non-map and map-to-map preview work; the three-Scene map fixture's public export admission fails identically with Scene ending or Stay. This is recorded with a reproduction in browser/OS_REQUESTS.md. Lifecycle delivery is not complete and export qualification is not inferred from preview.

## Purpose and agreed decisions

API153 integration, 24 November: contracts/runtime now pin 3748b29f02d999437cc6648f979bc5a6b753b721. Use service.hello.target_authoring as the normal HW6 palette authority: author_save, strict_preview, build_supported and installed_runtime must all be true in the selected semantic context. Hardware qualification is independent. Source reuse can have build projections without installed source identities; do not reject supported links merely because the link itself is not runtime encoded. Keep narrower callable binding restrictions. New unsupported edits fail atomically; compatibility source remains inspectable/saveable/removable with exact target_issues paths, and strict preview refuses it. Never generate visuals, maps or Menus to satisfy readiness. In map packages every Scene must be map-bound and have a visual; Menus are all Scenes or none, and installed inventory requires V2 Menus in every Scene. See the pinned API153 target authoring contract. The API152 evidence below remains historical.

Build a general authoring tool through incremental, from-New workflows. Existing example projects are compatibility exercises, not the architecture or the main acceptance test. Reuse existing components only after checking their interactions, persistence and performance.

- Scene flow is the project overview. Each Scene card shows its title and cached entry framebuffer; labelled links show explicit Scene transitions. Opening a card enters its workspace. Do not nest all machines inside the overview.
- States, Scenes and flows have movable boundary entries/outputs. Physical controls begin in their familiar controller positions. Moving B to the top moves its icon/label, stem and output together, preserving its identity and response.
- Author socket positions remain authoritative. Automatic arrangement is explicit. Selection, zoom and preview never rearrange source or layout.
- One Logic workspace contains machines and flows. Scene is screen presentation; Map is terrain and world objects; Menus retains its name.
- Incomplete authoring is normal. Preserve it, support undo and Save, and report precise Run/Build blockers. Never invent wiring or erase broken configured references.
- Variables must retain values across leaving/re-entering a Scene unless explicitly reset. Current package variables offer session lifetime; API152 Scene variables reset on fresh entry. Do not expose that resetting scope as the agreed persistent experience or invent runtime storage.
- Save, Run and Build are separate. Pure diagram arrangement never sends semantic authoring commands, rebuilds packages, regenerates framebuffers or resets preview.

## Evidence baseline

Source audit and retained evidence inspected 23 November. Read-only runtime integrity and all 453 pinned contract-file checks passed at API152/protocol 1, e1083629d01c83c9754ff17a317106a4f4afd40f. Retained website discovery identifies the same API. Fresh worker discovery and fresh interactive acceptance were not run in this planning pass.

Implemented means controls and handlers exist. Automated-tested means the named test exercises that scope; a script alone is not a fresh passing result. Author-verified means the restart handoff records the author's experience. None of these implies full usability, Android or hardware qualification.

| Area | Implemented | Automated evidence inspected | Author-verified | Missing / limitation |
| --- | --- | --- | --- | --- |
| Files | New/Open, explicit Save, project archive, history | website-acceptance.json dated 23 November: New, Save, reload/reopen, Run/Stop, local resources | No separate full matrix recorded | Recovery and all-editor lifecycle coverage |
| Scenes | Main, selection, map reference | Browser map/attachment tests | Attachment used in map exercise | Scene flow, general Scene lifecycle and entry/exit controls |
| Presentation/assets | Sprites, animation, text, rectangle, oval, line; artwork/audio import | browser-placement-check.cjs checks palette markup, public operations, history/reopen; animation/audio tests exist | Artwork/SFX used | Complete non-map GUI exercise and library repair workflow |
| Map | Creation, colour, dimensions, paint/fill/erase, collision, layer controls | browser-map-check.cjs; map viewport/selection tests | Painting | Full touch/deletion/recovery matrix |
| Objects/camera | Placement, properties, artwork, Facing, collision, behaviour, duplicate, camera follow | Duplicate UI, camera and patrol retained evidence | Placement, duplicate, Facing, camera follow | General binding/lifecycle consistency |
| Machines/States | Creation, naming, deletion, Start, inputs, wires, layout | Layout/state connections/runtime tests | Two-State patrol | Any State, lifecycle/timers/schedules, movable whole controls |
| Flows/actions | Internal nodes/actions/outputs, wires, socket movement, history | internal-flow.json retained pass; flow actions/ends/pointer tests | Recent feedback; no whole visual acceptance | Shared geometry/style and action parity across contexts |
| Values/communication | Package int/bool, properties, typed behaviour inputs, sends, groups, targeting | Variable/input/property tests; retained target/group results | Ordered group and patrol | Variable rename/delete; broader receivers, aggregation/probability and tracing |
| Menus/inventory | Preview transport support | Desktop/backend tests are not browser authoring tests | None recorded | Complete browser construction workflow |
| Animated Move/projectiles | Runtime capabilities pinned | Published reference qualification is separate | None recorded | Studio controls and completion construction |
| Preview/Build | Emulator/audio/live map, State highlight, Problems, explicit checksum-checked egg | Retained API152 group export and website results | A hardware build and exercised gameplay | Debugger, long-session performance, Android |

Evidence lives in browser/src, tests/browser-*, dist-test/browser, browser/OS_REQUESTS.md and browser/FLOW_ACTIONS.md. Generated evidence may be absent on a clean checkout. test:browser currently omits several newer action/flow/UI scripts; passing it is not complete acceptance. Existing result: API152 group egg is 3,344 bytes; BROWSER_STUDIO.md's 3,352-byte statement needs reconciliation. Retained screenshots are historical, not current visual qualification.

Desktop references: SceneInspection.tsx SceneCardNode supplies framebuffer/title/exits; MachineMapView.tsx, machineMap.css and SceneInspection.tsx supply States, routed edges and numbered actions. Copy intended language, not known defects.

## Screen and navigation map

```text
Project toolbar: New / Open / Save / Download project / Undo / Redo / Build
Hierarchy                Workspace                         Inspector
  Scenes                 Scene flow: cards and links       Selected properties
    presentation         Scene: screen artwork             Optional features
    map reference        Map: terrain and world objects    Binding/ownership
    objects              Logic: machines and flowcharts    Relevant issues
    machines/groups      Menus: pages and navigation
  independent assets     Contextual creation palette
  variables/inventory
Preview dock: Run / Pause / Stop / display / input
Problems: editing, Run and Build issues; Show affected item
Diagnostics: bounded activity recording and Export diagnostics
```

Single-click selects. A visible Open action and desktop double-click open a Scene; touch has the visible action. Returning to Scene flow restores its camera and selection. Hierarchy selection does not silently start preview.

## Diagnostics before feature growth

Every author gesture receives an operation ID. Record its type, stable authored location, revision, queue delay, request duration, UI adoption duration, result/error and preview-update disposition. Related backend calls share that ID. Local layout operations are recorded without semantic RPCs. Instrument actual Build/thumbnail/render/reset boundaries rather than inferring calls from React render counts.

Problems provide plain-English consequence, authored item, repair guidance, Show affected item and expandable technical details including the operation ID. Missing targets remain visible. Unsupported context, unconfigured content and broken references are different problems. Selecting an issue reveals the correct workspace and item even when it is offscreen. A failed edit preserves local work and cannot claim success.

Use bounded ring buffers and aggregate counters, not unlimited console messages or full-document copies. Diagnostic export includes versions, timings, operation IDs and errors; exclude artwork, archive contents and project values by default. Do not store browser file-system paths unnecessarily. Diagnostics are locally downloadable, never implicitly uploaded.

Track preview queue depth/oldest age, outstanding operations, active timers/listeners/subscriptions where owned, thumbnail cache bytes/jobs, asset URL ownership, history retention and long tasks. Stop/unmount must cancel owned work. Queue backpressure must remain visible and prevent unbounded stale work, without dropping semantic edits.

## Update and cache contract

| Change | Work permitted | Work forbidden |
| --- | --- | --- |
| Select, pan, zoom | View update | Authoring RPC, compile, thumbnail generation, preview reset |
| Move/resize graph node, socket, bend, action position | Local layout/history; explicit Save persists sidecar | Semantic command, package build, framebuffer regeneration, preview reset |
| Change action order/destination/trigger | Public semantic transaction and affected projection | Silent execution changes via layout |
| Change entry-visible artwork | Invalidate dependent Scene thumbnails | Regenerate every Scene indiscriminately |
| Gameplay edit | Public transaction and affected projections; consume backend live-update/restart indication | Automatic package build or silent preview restart |
| Explicit Save | Source/archive/layout persistence | Compile or reset preview |
| Explicit Build | Current revision public compiler | Save, source cleanup or stale package fallback |

Thumbnail cache identity includes Scene identity, rendering contract/options and the inputs determining entry appearance, not the global project revision. Track asset and shared-definition dependencies. If entry appearance depends on logic, invalidate its dependants conservatively; never assume all logic is visually irrelevant. Coalesce edits; prioritize visible cards; bound cache memory; discard obsolete job results. No continuous render loop for the overview.

Use a public side-effect-free rendering path only where available. Never start/reset gameplay to manufacture an overview image. Show Unavailable/Incomplete with a locatable explanation when a supported path is absent. Thumbnail invalidation and regeneration are distinct; hidden cards may remain invalidated until visible.

Performance acceptance: record initial and late measurements on the same populated fixture. Run at least a 60-minute mixed edit/preview session plus repeated workspace/open-close cycles. Compare latency distributions, long tasks, queue age and retained resources after warmup/cleanup. Initial provisional target: local drag feedback stays within a 16.7ms frame budget at 60Hz on the recorded desktop; investigate repeated >50ms main-thread tasks. Establish tablet budgets on actual hardware. Do not claim a universal hardware threshold from desktop results.

Hard assertions: 100 layout gestures produce zero semantic authoring calls, compiler calls, framebuffer jobs or preview resets. Editing one independent Scene leaves other thumbnail caches intact. Rapid edits cannot publish an older thumbnail over newer content. Repeated workspace changes leave no growing timer/listener/job counts. Any unresolved growth blocks qualification.

## Incremental delivery and exercises

Each slice records UI steps, public operations, unfinished behaviour, history/reopen, preview/build and measured evidence. Tests construct disposable projects inside Studio only. No user project is an acceptance fixture. Existing examples are compatibility tests. Each slice includes real GUI construction from New; command-built fixtures are supplementary.

### 0. Shared visual specimen and diagnostic foundation

24 November first implementation increment: bounded session traces, request/layout/framebuffer counters, owned-resource gauges, long-task observation and Settings diagnostic export are implemented. See browser/DIAGNOSTICS.md for exact coverage, tests and limits. The 60-minute soak, complete resource accounting, all-operation parent propagation and Scene thumbnail instrumentation remain pending. Visual reconstruction has not started.

Review BROWSER_VISUAL_SYSTEM.md and the specimen below. Establish the shared geometry/tokens and operation instrumentation before replacing graph controls. Record the old application's baseline performance before attributing a cause to lag. The author's reported lag is confirmed experience; its cause is unproven.

### 1. Project, Scene and machine lifecycle

24 November first Scene-flow increment: create/name/select/open Scenes, explicit package entry, local Scene/socket positions, source-preserving empty Logic views and explicit cached entry previews are implemented. See browser/SCENE_FLOW.md for acceptance evidence and remaining scope. Scene deletion is blocked by the absence of a public API153 Scene-removal operation. Exit construction/response binding and broader machine lifecycle work remain pending; this milestone is not complete.

UI: New, Save/reopen; create/rename/remove Scenes; set package entry; author labelled exits; open Scene; create/remove machine and State; connect/disconnect Start. Use project.create, discovered scene lifecycle/entry operations, scene.machine.set/remove/set_entry, state.add/delete and public response edits. Confirm exact scene removal/exit schemas through fresh discovery before implementation. Do not infer fields.

Preserve empty projects, disconnected entries and incomplete destinations. Removal retains unrelated assets/world/source and reports references; no automatic reconnection. Test deletion of first/last/entry items, undo/redo, reopen and explicit refusal recovery. Preview refuses unsupported executable state with an item link. Build reports current-source issues. Verify cached Scene thumbnails and movable sockets with no layout RPCs.

### 2. Complete a simple non-map game

From New, place a sprite, text and shapes; create package Score; add A trigger; insert Add score; check Score >= target; wire success to Won and failure to finish without State change; author explicit restart/reset. Add a title Scene and explicit links. Use asset/object operations, package_variable operations and scene.response.set / admitted callable definitions. Unify action controls across outer/inner locations subject to actual public restrictions.

Save/reopen after every incomplete stage. Remove artwork/variables/States to exercise reference diagnostics; undo restores identity. Verify game through actual preview input and current-revision Build. Test Boolean and integer variants and different names/layouts so example IDs cannot become assumptions. Variable rename/delete must preserve or explicitly report consumers, not silently retarget them.

### 3. Complete map core

Create/paint map, attach it to a Scene, place blank objects, configure artwork/collision/Facing and explicit controller; wire checked-cell movement; set camera follow. Create a two-State behaviour, duplicate its object, add ordered group membership explicitly and send its input. Use map.create/paint/tilesets/base_colour, scene.map.attach/detach, entity/object operations, public behaviour authoring, scene.actor.duplicate and group operations.

Check shared map independence, detach/replace/remove, objects without visuals, duplicate independent state/shared definition, collision branches, ordered sends and full deletion. Every stage supports history/reopen. No hidden gameplay to satisfy readiness. Preview/build qualification covers only admitted combinations; user hardware evidence remains separate.

### 4. Selected communication and broader logic

Expose sender -> receiver -> actual response with one receiver card per instance; query candidates are labelled candidates. Add admitted ordinary/typed inputs, Any State precedence, lifecycle, timers/schedules, probability and aggregation. Use discovered public schemas and preserve queued settlement/order. Do not create a frontend executor.

Inspect unsupported context explicitly. Known callable received-value, Self visual and ordinary Facing binding gaps are in browser/OS_REQUESTS.md; do not generate scratch values or relays. Test override precedence, deletion, missing receivers, alternative branches, repeated sends and independent instances. Save/reopen and deterministic seeded preview where public support permits; Build each admitted subset.

### 5. Menus and inventory together

Author item, quantity/collector pickup, graphical Menu pages/entries, explicit navigation, availability/count bindings, Open, Apply/Cancel and Resume. Use project.inventory operations, scene.pickup operations and scene.menu operations. Open Menu remains subject to root-response context restrictions. Menu artwork is ordinary presentation; focus, chosen draft and applied gameplay value are distinct.

Test pickup -> quantity -> menu -> activation from New. Delete/reorder entries and remove item references; preserve drafts and source. Undo/reopen must retain bindings and navigation. Verify pause, held-input release, audio stop ownership and separate Build admission. No duplicated count variables or generated forwarding logic.

### 6. Animated Move and projectile completion

Configure destination/duration/clip and explicit Arrival via scene.animated_move.set/remove, movement.start and movement.busy. Configure projectile shooter/visual/target/travel plus typed impact and Hit/Miss/Blocked via scene.projectile.set/remove and projectile.launch. Ordinary/reusable move support differs from callable starts; projectiles launch only in admitted ordinary responses.

Test unfinished definitions, remove-with-reference diagnostics, undo/reopen, two independent movers, busy input, arrival ordering, pause/interruption/restart and stale completion cancellation. Backend presentation receipts own completion. Build and hardware qualification are separate outcomes.

### Throughout: debugger, tablet and performance

Add public debugger startup/step/continue/abort with returned revisions and observations. Never simulate pending values. Every slice has visible touch equivalents, cancellation and long-session measurements. Preserve camera/selection through semantic refreshes. A feature is not complete until failures are locatable and no unresolved performance regression remains.

## Visual specimen to review before graph implementation

The first rendered specimen must contain a Title -> Play -> Results Scene overview, each with a cached entry image and labelled links; a separate package entry marker; Play opening into its workspace. Include three movable exits on different Scene sides.

Within Play show a machine with Start, Idle and Won States. Idle has A on its default controller position, B moved to the top (button/label/stem/socket together), and a named timer output below. Connect through a two-condition flow and three numbered actions. Include an unwired rejection, an explicit self-transition, a selected teal event delivery and two crowded routes that can be tidied with socket movement/bends. Do not use an empty canvas as visual acceptance.

Review at overview, 75%, 100%, 150%, 200% and high zoom in light/dark themes; selected, hovered, active, incomplete and broken states. Exercise moving, wiring, socket repositioning, resizing, action ordering, cancellation and touch. The specimen is pending, not an approved implementation. It must follow the tokens/geometry in BROWSER_VISUAL_SYSTEM.md.

## Completion record

For every slice record: implemented controls; automated command/model evidence; real GUI evidence; author acceptance; preview result; Build result; hardware/tablet result; performance measurement; remaining blockers; refresh/restart requirement. Keep these independent. Update the aggregate runner to include applicable newer tests before claiming suite coverage.

## Next Logic foundation: staged workspace — 25 November 2026

Agreed model: place/configure any Logic node on the workspace, including States, without creating executable source. Connections between detached nodes remain drafts. An explicit connection to a machine's logic attaches the connected material; loss of its last machine connection returns it to staging with configuration and internal wires preserved. Rectangle overlap and movement have no authoring effect. Keep the approved connected New Scene foundation. This supersedes the older machine-click State placement and placement-owned Go to Scene rules. The ordinary-Logic increment below is now implemented; see browser/LOGIC_WORKSPACE.md for current evidence.

Evidence of the mismatch: LogicCanvas.place immediately calls createState only when a machine was clicked. model.createState sends state.add and scene.machines.set. Go to Scene's parent is selected from draft.machineId/goToOwners; rendered-content measurement only includes that parent, so wiring an outside node does not make its frame contain it. Configuring a detached Go to Scene currently creates scene_exit.add before it is connected. A local bounding-box adjustment would leave these source/model inconsistencies intact.

Implement and verify in this order:

1. Define one saved workspace graph with stable editor identities, node configuration and explicit connections. Separate attachment from runtime reachability: detached cycles stay staged, and a second live connection prevents premature detachment. Map editor identities to returned public identities. Preserve already-authored projects without automatic migration/deletion. Check references and execution contexts before projecting any shared or multiply referenced content; do not merge machine ownership or clone executable content to solve visual containment.
2. Prove public attach/detach transactions against the bundled API157 worker in repository-local disposable projects. Include State membership, routes/actions, configured and unfinished Go to Scene, shared definition references, atomic failure and history. Public state.delete preserves incoming references; it alone is not a sufficient detach implementation. Capture everything needed for staging before submitting the appropriate supported transaction; retain other source unchanged. A failed transaction must preserve both editor and backend state.
3. Integrate State and Go to Scene placement, inspector editing, wiring and disconnection using the existing node/socket/connector components. Attach an outside node without moving it; expand the machine frame to contain the connected geometry and carry it on subsequent machine movement. Disconnecting the last link leaves the node where it is. No ownership side/position forms, new node styling or implicit Start selection.
4. Extend the same graph/history model to flow instances and route actions rather than leaving incompatible per-tool rules. Keep reusable definitions, instances and scene exits distinct from installed runtime identities. Do not delete shared definitions because an instance becomes detached.
5. Test through the actual GUI from New Project: place a State and named/configured Go to Scene on blank background; wire a detached chain; explicitly Save/reopen; attach to the starter machine; verify source, frame containment and actual Run/Build; disconnect one of two machine connections, then the last; verify source removal, preserved draft configuration/chain, Run/Build and Save/reopen. Undo/redo every transition and test failed attachment without partial publication. Reattach the same drafts and execute again. Verify fractional zoom with the existing visuals and inspect screenshots.

Performance assertions throughout: placement/configuration/movement of detached material and all layout-only edits cause zero semantic/Build/reset/thumbnail requests. Only explicit attachment or changes to attached executable source may submit semantic edits; they must not trigger package-wide framebuffer reconstruction. Track actual request counts and timings through repeated attach/detach cycles; check for accumulating subscriptions, nodes or retained history beyond established bounds. No long-session or author qualification is claimed by model/worker tests.

Status: the first ordinary-Logic increment is implemented and automated-tested. See browser/LOGIC_WORKSPACE.md for actual source projection, fresh-project GUI, public-worker execution/Build/history/reopen and performance request-count evidence. Author verification remains pending. The earlier mismatch paragraph is the pre-change audit; it no longer describes the corrected State/Go to Scene placement paths. This does not complete every execution context or older inspector.

Historical planning checkpoint: the agreed authoring model and delivery sequence were documented before implementation. Current delivery evidence is recorded above and in browser/DIAGNOSTICS.md and browser/SCENE_FLOW.md. User projects remain untouched by reconstruction work.


## Global authoring interaction rule — author instruction, 24 November 2026

Place first, configure in the inspector, then move/wire. This is the default semantic for every authoring tool, not a special case for Go to Scene. Preserve unconfigured items through local history and explicit Save/reopen. If the public API cannot represent an incomplete item, use truthful Studio draft metadata until it can be configured; do not invent runtime records or silently pick values. Do not make pre-placement configuration or a workspace detour a prerequisite for ordinary creation. Existing tools must be checked against this rule as their slices are rebuilt; recording this rule does not claim every existing tool has already been corrected.

When a reference requires another authorable item, offer New in its inspector picker where the public API supports creation. Keep the current editing workspace, item and unfinished work. Create only the item explicitly requested; do not synthesize machines, States, artwork or gameplay to make it executable. The author wants a convenient and fun game-making workflow. Verify discovery and the real fresh-project journey, not only backend acceptance or preconfigured fixtures.


## Action staging increment — 25 November 2026

The author's action correction is implemented: blank placement/configuration precedes attachment, both on Logic background and inside expanded flows. Existing diamonds/inspectors are shared; explicit path drops preview execution order. Detachment, direct transition transfer, deletion, cancellation, one-step history and fresh Save/reopen pass the 11-check New Project GUI journey. Actual framebuffer order and general variable assignment/condition/Build pass against API157. See browser/STAGED_ACTIONS.md for precise evidence and context/composite-node limits. No user project or backend source was changed. Author, tablet and long-session qualification remain pending.


## Scene Background increment - 26 November 2026

Discovery-admitted Background inspector, White/Black canvas clear, exact unfinished-source guidance, history/Save/reopen and selective/transitive thumbnail invalidation are implemented and automated-tested. Eleven fresh-project GUI checks include actual artwork drawing/deletion/history over Black and explicit Map-mode preview/Build with no generated content. See browser/SCENE_BACKGROUNDS.md. API159 supplies composite entry images but no isolated map/world camera view; Map imagery beneath separately editable screen artwork remains a confirmed OS presentation-render dependency. It is not completed by the current labelled neutral editor backdrop. Author/tablet/long-session qualification remains pending.


## Map background correction - 26 November 2026

The claimed OS dependency for the authored map camera backdrop was incorrect. Reuse of Studio's existing map compositor/camera helper supplies this editing view without a new runtime or public operation. Scene placement now displays terrain and authored world visuals behind independently editable screen artwork. The old placeholder is removed. Twelve fresh-project GUI checks include movement without ghosting/repainting; ten public-worker comparisons verify camera/world pixels and source separation. The earlier blocked status is superseded and the OS render request is withdrawn. See browser/SCENE_BACKGROUNDS.md; author/tablet/long-session qualification remains separate.


### Flow overhaul review gate — 26 November 2026

The approved Condition consolidation, staged Cell/Property configuration, typed available-data cues and themed flow surface are implemented for author review. Current evidence and limits are in browser/FLOW_OVERHAUL.md. Complete the author's real authoring check before adding the broader API abilities still listed by the flowchart audit. Preserve the unanswered unwired-success policy and do not claim full flowchart API coverage.


### Ordinary response-local flowcharts — 26 November 2026

New charts now publish ordinary DAG response source; callable reuse is no longer forced. Existing single-response charts have an explicit conversion and shared source is preserved. See browser/ORDINARY_FLOWCHARTS.md and browser/FLOW_AUTHOR_CHECKLIST.md. The current author gate is native ordinary preview/configuration/history. Populated Find-facing Build remains a separate transport-limit qualification gap.
