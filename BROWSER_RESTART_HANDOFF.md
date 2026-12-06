# Browser Studio restart handoff

## Current startup checkpoint — 6 December 2026

This section supersedes the historical implementation status and blanket Git
prohibition below; those older sections remain design/history evidence, not a
fresh roadmap. Read AGENTS.md and the relevant NEW_AGENT_ALIGNMENT.md sections.

- Last application checkpoint: d3dbf3decbee2c905f386e2877b882863c9efcb3,
  `codex/studio-integration-cleanup`, pushed to origin. The agent-routing setup
  is subsequent configuration/documentation work; inspect Git log and status
  for its checkpoint and any later changes.
- Start with STUDIO_AGENT_ROUTING.md and .codex/VALIDATION.md for the approved
  Astra/Sol/Luna split, verified capabilities and remaining activation checks.
  Do not copy old chat history or treat recommendations as approved UI design.
- Browser runtime/contracts: API168, pinned revision
  241ebccbcfecda8f619ed4b5004edffac37967ab. Use vendor/peepos-contract/contracts/README.md;
  PeepOS/sibling source remains out of scope. Never hand-edit the snapshot.
- Latest delivered UI: shared Scene tool/object identities, paint/text/geometry
  icons, current artwork identity and contextual deletion. See
  browser/PLACEMENT_INSPECTORS.md. Existing 44px identity/toolbar/palette sizing
  remains authoritative; no shrinking icons to fit.
- Recent logic work: condition/action availability and standalone Flow action
  ownership/deletion. See browser/AUTHORING_AVAILABILITY_AUDIT.md,
  browser/STAGED_ACTIONS.md and browser/CONDITIONS_FIRST_PASS.md.
- Application-checkpoint evidence: browser build passed; Scene inspector suite
  16 checks; fonts `--inspectors-only` 14; condition/model suite 101; staged Flow
  actions 5. These are recorded previous results, not a new full regression run.
  Legacy staged-actions journey still has obsolete UI selectors; see the audit.
- OS dependencies: ordinary Machine State predicates and Cell offset admission
  are documented in browser/CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md. Scene artwork
  property reads are requested in browser/OS_REQUESTS.md, not implemented.
- Preserve unfinished authoring and editor-only ownership/layout; no fabricated
  runtime membership/wiring. Ordinary Flows are one-offs. Save is explicit.
- The user has not selected another product feature after this agent setup.
  Do not infer a new roadmap from old pending items. For future frontend changes,
  explicitly state save/refresh/reopen requirements; configuration alone needs
  no Studio refresh. Author visual/hardware acceptance remains separate.

Maintain this current checkpoint in place at meaningful boundaries. Keep accepted
decisions in alignment and feature-specific progress/evidence in the linked plans.

## Historical planning baseline — 23 November 2026

Updated 23 November 2026. This is a planning baseline for a new chat, not a claim that the current interface is finished. **Plan the complete authoring workflow and visual system before rebuilding or extending controls.** Use the existing browser app and desktop app as references, inspect actual behavior, then decide what to retain or replace. Do not silently import legacy design decisions.

## Read first

24 November API153 integration supersedes the API152 runtime baseline below: contracts and worker pin 3748b29f02d999437cc6648f979bc5a6b753b721. Read the pinned Studio_API153_Target_Authoring_Contract.md and BROWSER_STUDIO.md integration record. Palette authority is target_authoring; target_issues retain exact authored paths. Historical test results below are not API153 retests.

Current planning checkpoint: [BROWSER_REBUILD_PLAN.md](BROWSER_REBUILD_PLAN.md) records the 23 November source/evidence inventory, agreed rebuild sequence, diagnostics/performance foundation and author decisions on Scene previews and movable State controls. Its implementation slices remain pending. Read it alongside the visual system; API151 status below remains historical.

1. `AGENTS.md` and `NEW_AGENT_ALIGNMENT.md` for the repository boundary and authoring intent.
2. This handoff and `BROWSER_VISUAL_SYSTEM.md`.
3. `vendor/peepos-contract/contracts/README.md`, the pinned API152 contracts, and fresh `service.hello` discovery for public capabilities.
4. `BROWSER_AUTHORING_PLAN.md` for the agreed authoring model. Its API151 status table and sequencing are historical; audit against current code before using them as a task list.
5. `browser/OS_REQUESTS.md` for investigated public API gaps, and `browser/FLOW_ACTIONS.md` for the most recent local-flow implementation.

Work only inside the Peep Studio repository. Do not inspect or edit a local PeepOS checkout or the user's projects. Contracts and browser worker are separate pinned artifacts. Browser runtime currently pins API152, protocol 1, revision `e1083629d01c83c9754ff17a317106a4f4afd40f` in `browser/runtime-release.json`. Confirm that this remains current when starting the new chat.

## Product model agreed with the author

- The author builds a general game, not a dungeon template. Both map and non-map Scenes must work.
- Project has Scenes and independent assets. A Scene references a map asset; attaching or detaching a map does not create/delete objects or logic. Shared map changes affect every Scene referencing it.
- Scene placement handles on-screen UI objects. Map mode handles world objects and tiles. Objects own their artwork and optional properties; machines reference them. Optional object features use a checkbox plus collapsed settings, avoiding a permanent giant inspector.
- One Logic workspace contains machines and flowcharts. A machine owns States; a flowchart is a logic component placed in a route and can also be edited internally. Selection sets editing context. Zoom changes detail but must not jump or rearrange the canvas. Palette tools are consistent; inspector edits selected properties.
- Triggers are on States, including Any State when supported. Routes are explicitly wired. Actions are diamonds on their paths, in execution order. A failed condition that does not change State has no visual loop back. Unwired material can be saved; configured broken references are reported rather than silently erased.
- Named events/inputs and typed values should read as sender → receiver → response. Event delivery and State transitions have distinct visuals. Trace only selected relationships, not a permanent web. Groups contain explicitly ordered members; duplication does not silently join a group or connect inputs.
- Reusable behavior instances share their definition and keep independent properties and State. The object called Enemy is separate from the Left-right patrol behavior. Targeting and damage are general object interaction tools, not a combat-only editor.
- Menu remains the author-facing term. The Scene workspace remains general presentation. Preview, Build, and Save are separate actions; Save is explicit. Editing layout never changes running game logic.
- Desktop and tablet must share visually accessible operations. Keyboard shortcuts may help but cannot be the only way. Avoid popups, hidden configuration, sprawling helper text and raw backend vocabulary where an author-facing concept exists.

## Current browser implementation: verified versus incomplete

- API152 worker and contract snapshot were integrated earlier. The current browser includes New/Open/explicit Save, undo/redo, Run, public Build and `.egg` download, Assets, Scene placement, Map and Logic workspaces. Do not infer that all public API152 operations have GUI controls.
- The author has exercised map painting, object placement, four-way checked movement, camera follow, a reusable two-State patrol, object duplication, an ordered Enemies group, Facing, SFX, and a hardware build. These are evidence for those paths, not qualification of all authoring paths or Android.
- Recent local-flow work added internal action controls and descriptive condition labels. The latest fix treats an unwired internal branch as “finish without changing State,” while preserving successful branch routing. A disposable copy of the supplied Dungeon archive built after cleanup; undo/redo and save/reopen passed. The user's original ZIP was unchanged. See `browser/src/flowEnds.ts`, with tests in `tests/browser-flow-ends.test.cjs` and `tests/browser-flow-endpoint-project.cjs`.
- A browser refresh is needed to load changed frontend code; backend restart was not needed for the latest flow fix. When making future changes, tell the author explicitly whether refresh, backend restart, or neither is required.
- Important unfinished areas include general Scene/machine lifecycle editing, complete menu and inventory authoring, broader reusable bindings and event tracing, general probability/targeting presentation, API151 Animated Move and projectile authoring, Android touch qualification, and full authoring-level performance profiling. Re-audit these before making a new roadmap; some may have changed in the current tree.
- `browser/OS_REQUESTS.md` records confirmed callable-context gaps, including received values inside a callable flow, Self visual actions in behavior callables, and ordinary Facing writable binding. Never request OS work solely because Studio lacks a control.

## Known documentation and workspace caveats

- `BROWSER_AUTHORING_PLAN.md` was written against API151 on 18 November. Its “slices not started” and “next is Build” statements are stale. Retain its authoring model, but rewrite its implementation status as part of planning.
- `BROWSER_STUDIO.md` is a long development log and still contains early claims that only a single comparison flowchart is editable. These are historical descriptions, not current capability limits. Consolidate it rather than adding more contradictory paragraphs.
- `NEW_AGENT_ALIGNMENT.md` includes both browser and legacy desktop/incremental decisions. Observe the browser-specific precedence it declares.
- The working tree contained many desktop files, authoring projects, tests and an untracked `.runtime-download/` directory at the last audit. Do not run `git add -A` or push everything without classifying them. User projects and download caches are not automatically source assets. The agent must not commit or push; provide exact PowerShell commands for the user after a clean, reviewable checkpoint.

## Required planning work before more implementation

1. Inventory the current browser screens and operations, and compare them against the agreed authoring model and API152 discovery. Mark each item implemented, automated-tested, author-verified, or missing. Keep preview and device export separate.
2. Draw a screen and interaction map: project hierarchy, Assets, Scene, Map, Logic, Menus, inspector, palette, emulator, Problems, Save and Build. Walk through both a simple non-map project and a map game from empty project. Show creation, wiring, editing, deletion, undo/redo and reopening at each stage.
3. Define the reusable visual system in `BROWSER_VISUAL_SYSTEM.md` before touching another graph primitive. Identify the exact existing state, flow, line, socket and action styles and where they live in code. Decide shared tokens/components and interaction tests. Review with the author before broad implementation.
4. Plan vertical slices around actual author tasks. For each, specify UI steps, public command sequence, unfinished state behavior, history/persistence behavior, preview/build behavior, and test evidence. Avoid a backend-field-first control list.
5. Update stale docs once the plan is agreed. Do not delete historical evidence, but make the current source of truth unmistakable.

## Acceptance rule for the restart

A new control is not finished because a backend transaction passes. The author must be able to discover it visually, use it predictably, see its result on the canvas, undo it, save/reopen it, and understand any blocker. Before adding a new node, socket, connector, overlay, palette control or inspector section, compare it with the existing equivalent and apply the visual system. No default-looking transition lines or one-off node styles.


## Current named Scene exits correction — 24 November 2026

The latest author correction supersedes earlier Open-footer and outside-label claims: labels stay inside landscape Scene cards; double-click opens Logic; repeated Entry becomes the actual machine/initial-State summary. Exit creation is in the Logic palette with explicit name/destination/placement. The same stable exit name appears across Logic, Scene flow and destinations, independent of target name. The shared inspector exposes every machine/State/trigger/branch origin, exact response-node path and Show origin navigation. New source names use public display_name; later name edits use stable-ID Studio sidecar metadata because API153 has no rename operation. Names/layout never issue semantic or preview work.

The actual built GUI workflow now tests two distinct exits to one Scene, A/B origins to one exit, a third input to the other, exact B ending selection, named readiness recovery, explicit source construction and Save/reopen. Scene model coverage is 18 tests; see browser/SCENE_FLOW.md and dist-test/browser/scene-workflow/report.json. Scene-component parity, author verification, tablet and long-session qualification remain separate. This update does not claim to complete the lifecycle milestone.


## Author-confirmed Go to Scene model — 24 November 2026

The author specified: “logic machines can have a 'go to scene' node, which changes scene. if a 'go to scene' is added in logic it should create a corresponding labelled scene exit.”

Go to Scene is authored in Logic. Its matching labelled Scene-card exit is the overview projection of that same operation, not an independently created prerequisite. One palette placement creates the Logic node and its labelled overview projection; an unconfigured node is a saved Studio draft, and selecting its destination creates the public exit declaration; incoming trigger/response wiring remains explicit. The runtime representation is an ordinary response return with matched scene_exit_ref/target_scene when connected. Do not invent a new runtime opcode. An unconnected node remains saveable and its overview exit remains visible. Naming and targeting must stay consistent in both views. Selecting the projection can locate the Go to Scene node even without incoming responses; connected responses also retain exact machine/State/trigger/branch tracing.

Callable helpers return outputs to their caller; a caller continuation can reach Go to Scene. Shared behaviours cannot directly change Scene. Editor-only Go To references are visual aliases and must not be confused with executable Go to Scene logic.

All labels stay inside Scene cards. Double-click opens Logic; no Open Scene buttons or separate + Exit workflow. Use existing SVG surfaces, sockets and line styling. This slice must not introduce another card redesign. The previous agent's machine-start rows and 320 × 240 size were implementation decisions, not author-approved requirements. Layout and names stay editor metadata with zero semantic/build/framebuffer/reset work. Preserve incomplete source, explicit Save, undo/redo and stable identities. Referenced-node removal must require explicit disconnection; never silently replace the response with Stay.

The previous “Latest Scene correction” text incorrectly treated the agent's decisions as agreed rules. This section replaces it. Broader Scene lifecycle, visual acceptance, tablet and long-session qualification remain separate.


## Fresh-project Go to Scene placement correction — 24 November 2026

Place Go to Scene directly in a machine before choosing a destination. A fresh project has only its starter Scene: do not require another Scene, silently choose Restart, or fabricate a target. The unconfigured node and its labelled overview exit are saved Studio draft metadata (goToDrafts), with local history and no semantic RPC. The published API requires a real destination for scene_exit.add, so the public declaration is created only when the author selects one. Keep the draft name, placement and machine ownership when configuring it. Wiring requires a selected destination; no response or trigger is invented. Pending nodes stay selectable, renameable, removable and saveable/reopenable. The shared Scene inspector lists pending exits too.

Configured nodes retain machine ownership in goToOwners. Both pending and configured nodes placed inside a machine are its children and contribute to frame containment. Machine movement carries their saved positions. Layout pruning must retain draft metadata and draft overview ports through Save/load and unrelated semantic changes. Do not lose unfinished nodes merely because there is not yet a backend exit identity.

The prior GUI test pre-created a destination and placed outside the machine; it did not cover the reported fresh-project interaction. The new test starts before any other Scene exists, places inside Main, checks an empty destination, renames, verifies the matching overview exit, inspects saved source for zero fabricated exits/routes, reloads/reopens, then tests removal/history. The normal journey configures a node placed inside the machine and wires it through actual Run. See dist-test/browser/scene-workflow/00-fresh-machine-draft.png and 00-fresh-overview-draft.png. User acceptance remains separate.
