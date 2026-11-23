# Browser Studio restart handoff

Updated 23 November 2026. This is a planning baseline for a new chat, not a claim that the current interface is finished. **Plan the complete authoring workflow and visual system before rebuilding or extending controls.** Use the existing browser app and desktop app as references, inspect actual behavior, then decide what to retain or replace. Do not silently import legacy design decisions.

## Read first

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
