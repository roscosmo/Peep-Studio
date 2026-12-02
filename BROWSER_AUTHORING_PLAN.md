## Agreed API165 exposure sequence — 1 December 2026

## Logic layers implementation — 1 December 2026

The Logic canvas has named layers and a Trigger layer selector in properties.
States/machines stay shared and retain their geometry. Assignment moves an entire
response without editing its actions, call/return wiring, bindings or execution
order. Layer choice imposes no gesture grouping: A Short and A Long can be on the
same layer. Add/rename/remove and trigger assignment persist in the Studio archive
sidecar with local Undo/Redo. Removing a layer moves its contents to Main.
New triggers and loose flows/actions use the current layer. Existing projects open
on Main; shared call targets are shown wherever their callers need them. Follow
execution is a view option; layers do not filter runtime input or execution.

Verification: `tests/browser-layout.test.cjs` covers layout history, archive
round-trip, pruning and unchanged source. `tests/run-browser-input-policy.cjs`
exercises the mounted layer controls, Short/Long grouping, creation, removal,
State geometry, connected flow visibility and absence of authoring/preview RPCs
for layer changes. Its browser is hidden and audio-muted.


Current plan; older slice status below is historical. Deliver complete authoring workflows in this order:

1. Scene four-way/eight-way input setting, matching trigger choices and emulator controls; remove gameplay START. Preserve existing diagonal responses when changing policy. Hold/Repeat and profile-specific configuration follow in the input workflow.
2. Contextual State trigger authoring: device inputs, named events, ordinary timers and calendars. Show authored triggers, not every possible socket. Share ordinary/Prefab interaction where capabilities permit.
3. Complete ordinary fixed, periodic and bounded random timers: declarations, expiry wiring, lifecycle/actions and runtime inspection.
4. Named-event receivers and action completion delivery, with selected sender/receiver tracing.
5. Prefab per-instance timers, calendar modes, State/time conditions and inspection. Initial clock seeding before Scene entry remains an OS dependency.
6. Checked destination values, flow inputs/outputs/joins, instant and animated movement and arrival diagnostics.
7. Map-object stacking, Prefab ownership UI and compatibility qualification; separately track Menu and projectile authoring.

Each increment must cover unfinished Save/reopen, Undo/Redo, visible authoring, debugging and supported Build. Input policy belongs to the Scene; the emulator follows the running Scene. New Scenes default to four-way. Never delete existing bindings or rewrite wiring on policy changes.

Implementation checkpoint: Scene direction policy, diagonal trigger exposure, matching emulator controls and START removal implemented. Focused worker/mounted UI checks, Save/reopen, Build, Undo and full debugger regressions pass. Visual capture inspected at dist-test/debugger/input-policy.png. API166 now exposes joystick profiles and button Press/Short Press/Long Press/Release/Repeat with OS-owned edges, plus separate logical injection for debugging. New projects use neutral rearming. Named events, timers and later increments remain planned.

# Browser authoring implementation plan — API151

> Historical API151 baseline. For a new planning pass, start with
> [BROWSER_RESTART_HANDOFF.md](BROWSER_RESTART_HANDOFF.md) and
> [BROWSER_VISUAL_SYSTEM.md](BROWSER_VISUAL_SYSTEM.md). The runtime is now
> API152; the implementation status and some gap claims below are stale.

Updated: 18 November 2026. Status: audit complete; implementation slices not started under this plan.

## Purpose and authority

Build a general game-authoring tool through visible, incremental operations. The dungeon is an acceptance exercise, not the application's architecture. Map and non-map projects must both fit the model.

This document consolidates the agreed browser model and the API151 gap audit. It supersedes historical browser planning/defaults where they conflict. Desktop interaction is the reference for established tools; desktop implementation does not establish browser coverage.

Runtime and contracts are pinned together at API151, protocol 1, revision `4241a3e2d136e35f777e177f7b804bf0c9b8fdf9`. Runtime ZIP SHA-256: `aaa2e57470c80cfaf8e4d57cb0c4cc6a8b379b3615e4a9b7446d5bd15c3e2ca6`.

Read [contract entry point](vendor/peepos-contract/contracts/README.md), [API151 handoff](vendor/peepos-contract/docs/11%20Development%20Tools/Animated_Move_Projectile_API151_GUI_Handoff.md), and [browser runtime guide](vendor/peepos-contract/tools/authoring/browser_runtime/README.md). Current discovery, effective Scene capabilities and readiness govern support; older handoffs and proposed features do not grant it.

Work entirely in Studio. Never access the local PeepOS checkout or edit vendored contracts. Identify a specific missing public operation before proposing OS work. Do not edit the user's saved projects to make acceptance pass.

## Agreed authoring model

- New browser projects begin with Main, one machine and one State, with the initial entries established by project creation. Additional content is explicitly authored. New-project defaults do not prohibit incomplete editing states.
- Scenes contain presentation, placed objects and logic. A Scene may reference a map; maps are independent shared assets. Detaching a map or deleting a machine must not delete unrelated content.
- Scene placement is for UI/presentation: sprites, animations, shapes and text. World objects are placed in Map mode. Map artwork belongs to the asset; placed world objects belong to the Scene.
- Objects own their properties and artwork. Machines access those properties through explicit references. Optional properties use a checkbox and a collapsible settings section, as Facing and Collision do.
- Machines and flowcharts share one Logic workspace. States belong to machines. Placed flowcharts appear beneath their machines in the hierarchy; shared definitions retain their identity.
- A flowchart is a reusable custom logic node, with its own editable internal graph. Each placement has independent connections and optional typed reference/value slots. Editing a shared definition changes every use; choosing a preset creates an editable project copy.
- Flowcharts begin with one input and one output. Authors may add outputs and optional display names. Studio manages stable identities; names are not mandatory compiler administration.
- Selection establishes editing context. Zoom controls detail; the current expanded threshold is 150%. Compact blocked outputs appear only when wired; expanded view exposes the blocked connection. Rejected checks do not imply leaving and returning to a State.
- Wire output to input explicitly. Moving nodes never creates connections. Actions sit on transition paths, execute in authored order, and can be moved along the path. Deleting an action preserves the path. Layout edits never interrupt preview.
- New unconfigured actions are red placeholders skipped until configured. Preserve real broken references and report them. Unwired/incomplete work must remain editable and saveable; do not silently omit configured broken logic to obtain a runnable/exportable project. Execute only what the public backend admits and identify any mismatch with the desired disconnected-work semantics.
- Any State is the agreed way to avoid duplicate handlers; State-specific handling overrides it. Verify public semantics before implementation rather than synthesizing duplicate routes.
- Named inputs/events are reusable references, not compiler routing records. Avoid duplicate names case-insensitively within the applicable input namespace; preserve established spelling and stable identities. Show received values in author terms, not unexplained argument jargon.
- Event delivery and local State transitions are distinct. Show selected sender/receiver relationships on demand. Group handlers by receiving instance; alternatives are not multiple deliveries. Authoring shows possibilities, live preview shows observed execution.
- Complete object duplication preserves artwork, properties and shared behaviour binding with independent instance state. It does not silently add group membership or new incoming connections. Groups have explicit ordered membership and may contain different enemy/object types; an object may belong to multiple groups.
- Targeting is a general interaction mechanism: find an object, test conditions, send an input. Combat is one use, not a special editor.
- Keep the name **Menus**. Scene remains the general presentation workspace. Menus provide pages, entries, navigation and focus/pause policy. No new Screens abstraction is planned.
- Save is explicit. Edits, creation/deletion and layout support undo/redo and save/reopen. Never silently migrate projects, choose fallback references or generate gameplay to satisfy validation.
- Desktop and tablet share visible tools. Keyboard shortcuts are conveniences, not the only access. Prefer consistent palette placement and contextual inspectors; avoid popups, redundant tips and configuration forms inside palettes. Selecting hierarchy content need not switch workspace; offer Open in editor explicitly where appropriate.

## Audit baseline and evidence

The coverage below is a source/discovery audit, not a claim that every interaction was freshly tested. Sources: `browser/src/`, the pinned contracts, and actual-worker discovery captured in `dist-test/browser/website-discovery.json` (generated local evidence, not a required committed artifact).

Baseline packaging acceptance verified API/revision identity, New, Save, reload/archive reopen and Run/Stop at `/peep-studio/`. This does not qualify new authoring controls, Android, physical audio or hardware export.

| Area | Browser currently exposes | Remaining authoring gap |
| --- | --- | --- |
| Project / Scenes | New, explicit Save/Open/download; Main | Multiple Scenes, Scene entry/exits/restart authoring |
| Map assets | Creation, dimensions, base colour, sprite painting, collision, layers, attachment | Broader runtime map visibility operations |
| Objects / presentation | Placement, sprites/animations, Facing, Collision, custom integer/Boolean properties | General property/reference editing, presentation rules and reusable setup tools |
| Machines | States, entry, physical/named triggers, local connections and self-loops | Any State, lifecycle triggers, timers/schedules and broader destinations |
| Reusable behaviours | Attachment, duplication, named inputs, patrol actions | General binding/output tools and consistent action/condition coverage |
| Groups | Explicit membership, order and Boolean eligibility | General queries, count/aggregation and supported continuations |
| Flowcharts | Variable check / Cell clear presets, shared uses, pass/blocked wiring | Arbitrary internal decision/action graphs, multiple branches, exposed slots and supported nesting |
| Variables | Integer/Boolean, initial values, integer ranges, type conversion | Rename/delete, general runtime changes/resets and explicit lifetime handling |
| Typed inputs | Behaviour received values, direct sends, property application | Ordinary receivers, broader value sources and tracing |
| Menus | No complete browser authoring workflow | Graphical pages/entries, bindings, navigation, opening and Apply/Cancel |
| Inventory / pickups | No complete browser authoring workflow | Items, quantities, collection, availability, equipment and menu links |
| Interaction / targeting | Direct object delivery | Target queries, probability and general property decisions |
| Animated Move / projectiles | API151 runtime adopted | Action/definition settings and completion/arrival connections |
| Preview / export | Emulator, audio, live map, State highlights, readiness diagnostics | Logic stepping/debugger and explicit device Build/export UI |

Concrete source starting points: `VisualInspector.tsx`, `BehaviorInspector.tsx`, `FlowInspector.tsx`, `flowAuthoring.ts`, `VariableInspector.tsx`, `variableAuthoring.ts`, `PropertyFields.tsx`, `InputArguments.tsx`, `gameplayGroups.ts`, `placementAuthoring.ts` and `App.tsx` under `browser/src/`.

The current action picker includes group delivery, Send input, received-value application, Set Facing, Play SFX, checked-cell movement and position movement. Effects/clips are exposed for behaviours but lack ordinary-response parity. General variable changes, visibility/frame/inversion actions, timers, Menu opening and broader presentation actions are not all constructible through the picker. An icon or a renderer for loaded content is not an authoring tool.

## Delivery order and acceptance slices

All slices remain **planned**, unless their acceptance evidence is recorded below. Reuse the same tools across ordinary machines, reusable behaviours and flowcharts wherever public support permits. Unsupported contexts must be clear without inventing relay logic.

### 0. Build and export .egg — first implementation priority

Expose an explicit Build / Export game operation using public `project.build_package` and the browser artifact transport. Deliver the resulting `.egg` as a browser download. Keep it distinct from Save and Download project, which preserve editable source. This is an early foundation for testing output throughout authoring, not an end-of-roadmap feature.

Build the current authored session through normal revision handling. Show progress and actionable build diagnostics with navigation to the affected content. Respect Scene `export_ready`, validation/build issues and final backend admission. Do not silently save, strip unsupported logic, use private qualification builders, or download an older successful build as if it represented the current project. A failed build leaves editing and Save available.

Acceptance: construct a minimal admitted project through Studio, build it and download a nonempty `.egg`; verify the downloaded bytes match the backend artifact. Change authored content and rebuild to verify the new output belongs to that revision. Test unfinished and unsupported content produces navigable diagnostics without altering source. Test build/download on the hosted `/peep-studio/` path and save/reopen before rebuilding. Record hardware testing separately; obtaining a file alone does not prove on-device behavior.

Every subsequent authoring slice includes an export check for its admitted subset, or records the exact public limitation. Keep successful preview and successful export as separate results.

### 1. General values, actions and checks

Expose supported variable/property changes and comparisons through the normal action diamond and condition node. Start with assign/add/reset where admitted, literal values and supported received values/references. Use the same author vocabulary in ordinary and reusable logic. Extend existing controls rather than building a combat panel.

Acceptance: from an empty project, create an integer and Boolean, change them from explicit inputs, and gate an action with a comparison. Give an object Health, add a Damage input carrying Amount, and author the supported property change. Verify the correct instance changes and a second instance remains independent. Delete a referenced value and navigate the resulting diagnostic. Verify unfinished Save/reopen, undo/redo, completed preview and supported context boundaries.

Before coding, confirm exact operation/type support for each context and the narrow first increment. This plan is not permission to assume every arithmetic operation supports every value source.

### 2. General flowchart internal editing

Replace the preset-only construction limit with internal checks, branches, action paths and outputs on the unified Logic canvas. Preserve current shared references and per-placement connections. Expose typed slots only when the author chooses to expose a value/reference.

Acceptance: create a flow without a preset, add a comparison and two outcomes, place actions in order, reference it twice with different configured values, then edit the shared logic and confirm both uses update. Test a preset copy remains independent. Save unfinished branches, undo/reorder/delete, reopen and execute both outcomes. No automatic wiring to unrelated nodes.

### 3. Menus and inventory

Provide compact page navigation plus device-sized graphical editing using ordinary presentation tools. Bind decoration and selectable graphics explicitly. Keep focus, chosen draft and applied value distinct. Entry names need not render as text. Directional neighbours are separate from position. Keep supported list presentation available without silently converting formats.

Acceptance: author an Equipment page with Sword/Shield graphics, focus and chosen indicators; gate Shield availability on inventory; add an Items page with supported quantity binding. Author an explicit gameplay Open Menu response. Navigate, collect, Apply, Cancel and reopen; verify undo/redo and Save/reopen. No generated navigation machines or global input hooks. Follow the bounded predefined catalog model; do not imply arbitrary runtime-generated rows.

### 4. Scene lifecycle, timers and broader action coverage

Expose additional Scenes and explicit destinations, supported lifecycle/timer/schedule tools, Any State where admitted, and remaining ordinary/behaviour presentation actions. Keep Scene entry distinct from machine entry. Keep independent assets intact across edits.

Acceptance: create two Scenes, author a transition and restart, attach an existing asset, and author timer-driven logic without generated routes. Exercise entry, interruption/resume and supported variable lifetime. Verify no surprising reset or asset deletion. Confirm exact Any State override semantics before marking it delivered.

### 5. General targeting, probability and motion

Expose target queries by direction/range/group/blocking policy, probability decisions and typed delivery. Then integrate Animated Move and projectiles as ordinary configurable actions, with selectable completion connections. Do not prioritize motion ahead of the general tools solely because API151 added it.

Acceptance: find a target and send a typed input, exercise no-target/blocked paths and probability, then author checked Animated Move with arrival logic and two independent moving instances. Add a separate projectile visual, impact and completion paths. Verify ordering, busy input, menu/shell interruption, undo/redo and unfinished/completed Save/reopen. Backend supplies movement, impacts and arrival; browser never simulates them.

### 6. Debugging and device usability — alongside the above

Add public logic stepping and selected execution traces as general tools mature. Build/export is delivered first in slice 0 and exercised throughout subsequent slices.

Acceptance: step an input through decision/action/terminal destination, inspect instance values, and build admitted content through `project.build_package`. Preserve failures without stripping logic. Test hosted subfolder loading and real tablet touch authoring; do not substitute desktop qualification for Android evidence.

## Backend boundaries and actual unresolved decisions

- Scalar variable support is int32 and Boolean, not an unrestricted type system. Named choices may be editor labels over supported values; do not advertise a new runtime enum type.
- The user expects no unexpected variable resets. Current backend package-session and fresh-Scene-entry lifetimes differ. Current browser variables use package scope. Before adding Scene variables, establish how explicit reset policy will be presented; do not silently choose a resetting lifetime.
- `menu.open` is supported as the sole action of an ordinary-machine root route, not a queued response or callable-flow action. Make this contextual restriction visible at creation.
- Menus are bounded authored catalogs. List quantity text and object-menu quantity bindings are not interchangeable capabilities. Pause/input ownership is component behavior, not general live-overlay support.
- Animated Move starts are ordinary/reusable response actions, not callable-flow starts. Projectiles launch only from ordinary terminal-order responses in this baseline.
- Events are queued. Preserve Damage before Finish turn and descendant-settlement order for groups. Never replace this with synchronous GUI execution.
- Export requires loaded Scene readiness, `project.validate.build_issues` and final public Build. Broad flags or hardware fixture evidence do not grant general export combinations.
- The desired ignore-unwired-work behavior must not be confused with suppressing backend execution diagnostics. If a concrete authoring exercise cannot run without unsupported projection/filtering, report that exact gap before changing semantics.

No new OS request is established merely by a missing Studio control. Investigate the relevant public schema/discovery at the point it is needed.

## Completion and progress recording

For each slice record: delivered controls, supported contexts, files changed, automated evidence, interactive authoring results, save/reopen/history results, remaining limitations and any reload/restart requirement. Separate implemented, automated-tested and user-verified status. Do not call a slice complete based on a loaded fixture or backend-only test.

Current record: API151 runtime/contracts and basic hosted workflow adopted; full authoring audit documented; slices 0–6 planned. Next work is slice 0: explicit Build and .egg download, followed by general value changes and comparisons. No application code was changed to create this plan.

### Build slice implementation evidence — 18 November 2026

Build game is now a toolbar control using the current session revision, public project.build_package and checksum-verified bytes. It does not Save or restart preview. Backend issues appear in Problems with navigation where an authored location can be resolved.

Compilation and real browser toolbar failure handling passed at /peep-studio/, including archive reopen, unfinished source and continued Save availability. Native-map success is NOT verified: API151 rejected a disposable single native map (tileset, attachment and visual present) with MAP_ENCODING_UNSUPPORTED, "private world logic requires exactly one map asset". Do not mark export complete or imply this is repaired. The test records the public response in dist-test/browser/build-acceptance.json. The user's dungeon has not been inspected or changed; their build will establish its own readiness. No backend workaround was introduced.
