# Peep Studio Current Backend Handoff

## API165 checked destinations (software connected; publication pending)

Read [[Checked_Destination_Values_Plan]]. Clear produces a branch-scoped typed
value; ordered line actions consume it for instant or Animated Move. Actions do
not gain exits. Flows explicitly bind writable parameters, return values and join
compatible branch values. Facing is resolved at capture, not again at consumption.
Studio owns contextual presentation; PeepOS owns scope, freshness, ownership and
execution. Use `project.validate.checked_destination_analysis` for available values.
Do not invent hidden coordinates, relay events, implicit checks or action reordering.

Discovery now reports author/save, preview and installed export support, with
hardware validation explicitly untested. Existing commands retain atomic revisions,
Undo/Redo and unfinished Save/reopen. Source errors block Run/build with authored
paths; the blanket intermediate execution-unavailable gate is removed. Eight
capture/alias slots per expanded response and 32 expanded nodes remain bounded.
New packages use RSP1 v15 and require matching firmware/receipt compatibility 27.

The actual browser-worker qualification uses public operations and native/browser
package equality. A local worktree candidate is not a published runtime: Studio
must wait for the pinned release and matching contracts before enabling it.
Self-checking Move remains deferred. The existing dungeon is unchanged.

## API164 action-order corrections (2026-11-29; pending publication)

Read [[Studio_API164_Action_Placement_Audit]] before extending action palettes or
working around rejected action sequences. The worktree corrects fixed-direction/
Facing false rejection in ordinary and reusable checked/Animated Move, plus the
typed-call/concrete-Facing reference failure. It records the historical failures,
current qualification and remaining action/context limits. Target authoring
registry version 3 adds per-action feedback/Send support and marks misleading
combined categories deprecated. Per-action entries take precedence.
All 60 local packaged-worker cases passed, including expected refusals,
Undo/Redo, fresh-worker ZIP reopen, preview and native/browser build equality.
Installed native inspection and retained-receipt tests passed for ordinary and
reusable movement. See the audit for the candidate hash and qualification limits.
Studio must preserve authored order and must not insert checks, substitute raw
coordinate writes or create relay handlers to conceal these OS limitations.
The published `30c6e40` worker still has the old behavior. These corrections need
a newly committed, qualified runtime artifact; editing Python does not update
Studio's bundled worker. They do not introduce unchecked Move, callable Animated
Move/projectiles, composable Menu actions or a new hardware qualification claim.

## API164 START and shell clarification (2026-11-29)

Read [[Studio_API164_System_Start_Ownership]] for current behavior. Physical
START belongs to PeepOS and applies to compatible older eggs as well as newly
authored packages. No generated START handler or `exit_to_shell` action is needed.
Use pausing Menus for authored pause screens; preserve legacy shell actions but
do not offer them for new authoring. Browser Pause All/Pause Next are debugger
controls and do not require a simulated OS shell. Discovery publishes these
distinctions explicitly. Firmware receipt revision 26 requires reinstalling
incompatible installed eggs, independently of their authoring API version.

The API164 publication at source `a35d8cdaeef36e6921d1843a1bcdbaa38a40dae8`
failed the target-authoring qualification because it asserted registry version 1
while the current registry is version 2. The qualifier now admits the two known
versions and retains its capability/workflow assertions. Local worker
qualification is not a published release: commit, push and rerun publication
before giving Studio a new pinned artifact.

## Earlier handoffs

API152 extends ordered gameplay groups with caller continuations. Read
[[Gameplay_Groups_Contract]] for the public semantics and limits. Studio can keep
actions/decisions after a group and explicit State destinations, including self-
transitions, unchanged through preview and device export. No relay handlers or
Stay substitution are needed. Discover `gameplay_groups.device_subset.continuation`
as `response_graph`. Existing group nesting/lifecycle limits remain.

The actual API152 worker passes public editing, undo/redo, save/reopen, ordering,
rollback and browser/desktop egg equality, plus the API151 motion regressions.
Installed native tests cover loading, saved receipts, sequential/empty groups,
State activation and whole-root rollback; the HW6 firmware builds. Physical
hardware and fresh Android qualification of the v10 continuation are pending.
Launch-receipt compatibility is 23: reinstall after flashing the new firmware.
The local browser archive is a worktree candidate; publish from the committed
revision before Studio changes its pin. The publication workflow now requires
the group-continuation report against the same archive hash.

Read [[Animated_Move_Projectile_API151_GUI_Handoff]] first for the consolidated
API151 motion authoring workflow, actual-worker coverage and release requirements.
The version entries below are history; their earlier pending statements are not
current discovery. Input-active gameplay, pathfinding and memory/offscreen
optimizations remain separate work.

API151 adds public projectile authoring, preview and development device export;
see [[Projectile_Launch_Contract]] and [[Projectile_Hardware_Test]]. The separate
sword/bow fixture passed HW6 operator checks on 2026-11-18, including menu/shell
Resume and STOP2. Ordinary-machine launches are supported; reusable-behaviour
and callable-flow launches remain unsupported. Existing dungeon source is unchanged.
Discovery now reports reference_fixture_tested with the dated qualification.
The API151 candidate worker is qualified locally; a remotely consumable release
requires the committed-source publication workflow.

API150 connects Animated Move to public preview and development map export. Use
[[Animated_Move_Design]] for current semantics and [[Animated_Move_Hardware_Test]]
for the separate playable fixture. Ordinary explicit terminal-order responses are
supported, including reusable-behavior movement with independent per-instance
timelines. Callable-flow Starts and continuous-input movement remain unavailable.
The player/reusable-enemy fixture passed HW6 retesting on 2026-11-17: no further
snapping observed, menu/shell resume and STOP2 confirmed. Scene RAM optimization
and offscreen presentation optimization remain open. API151 bundles this capability with projectile support; use the consolidated
handoff for current browser evidence and publication status.

API142 adds named diagonal checked destinations in ordinary/shared logic, preview and installed export. See [[Diagonal_Checked_Destinations]] for corner rules, ownership, debugging and compatibility. The ordinary diagonal movement fixture passed hardware checks (corner blocking, menu/shell resume and STOP2); shared-behavior diagonals have native installed-playback coverage. The four/eight-way input fixtures also passed. No API142 browser artifact has been published.

Planning only: [[Input_Active_Gameplay_Plan]] now defines optional grid movement
transitions (slide, one-shot walk or both), including new-input and menu/shell
behavior. Do not expose these as supported API141 actions; no implementation,
browser artifact or hardware qualification is supplied by this documentation.

API141 adds explicit Scene `joystick_profile` selection and coherent sample submission
for neutral-latched four/eight-direction gameplay. See [[Shared_Joystick_Input_Contract]]
for public commands, preview/debugger transport, installed encoding and qualification.
Legacy projects remain unchanged. Continuous analog gameplay/active ticks and new-profile
browser artifact qualification remains pending (four/eight-way HW6 input fixtures passed); the published API140 browser artifact does
not gain these APIs until a new artifact is built and qualified.

API139 combat acceptance now includes `examples/authoring/combat.peepproj`, constructed from an empty project by `tools/authoring/author_combat.py` through public operations. See [[Combat_Example_Authoring_Workflow]] for the command journal, authoring stages, explicit queued turn boundary, Health/defeat rules and host tests. This is a separate focused arena, not a replacement for the canonical dungeon. It now includes below-only Chest interaction, key/unlocked Door plus combat-clear victory, walk-on Potion/Shield pickups, inventory-gated equipment, count rows, restart reset policy and chest/loss/victory audio through public operations. Native and desktop Edge/Pyodide preview of this combat workflow are qualified; see [[Combat_Browser_Qualification]] for ordering, seeded outcomes, pickups, menu/shell interruptions and audio evidence. Android combat qualification and device export remain unavailable. The door finishes this one-room arena; it does not claim a second-room transition.

API139 adds bounded gameplay-group Any/All/Count decisions. Expose a group, declared member-property/State predicate, and Yes/No branches; Count also has a comparison threshold. All authored members participate regardless of visibility or turn eligibility. Empty Any=false, All=true, Count=0. Queries read tentative values and send no events. See [[Group_Aggregation_Contract]] for schemas, commands, debugger v10 evidence and limitations. Ordinary responses and their typed flows support authoring/save and host preview; shared query callers, browser qualification and device export remain unavailable. Existing projects and canonical examples are unchanged.

API138 adds probability decision nodes to ordinary responses, shared behavior responses and typed reusable flows under terminal_order_v1. Expose one chance (integer 0..100%) and Success/Miss branches. Use existing scene.response.set / scene.machines.set transactions; discover service.hello.probability and the effective terminal contract. Debugger v9 records the actual sample, threshold, seed change and selected branch without resampling. See [[Probability_Checks_Contract]] for endpoint consumption, independent instance streams and rollback. Authoring/save and host preview are supported; browser qualification and device export remain pending. Existing canonical projects and firmware are unchanged.

API137 connects shared Enemy responses/typed flows to their explicitly bound Target ordinary machine. Ordinary machines declare typed inputs and apply arguments to variables they own, including in non-map Scenes. Expose `instance.target_machine_ref` through actor bindings, `machine.input_arguments`, `send_input`, and scope-qualified `input.apply`. Show one queued delivery, not private proof edges. See [[Targeted_Inputs_Contract]] for public operations, group ordering, debugger evidence, rollback and limits. Host tests include empty-project construction, binding/copying, undo, Save/reopen, and canonical source/preview/egg compatibility. No browser bundle or firmware was rebuilt. Browser qualification, shared-to-shared Target sending and device export remain unsupported.

API136 adds ordinary response target queries, captured typed delivery to shared behavior inputs, receiver-owned argument application and selected_target flow parameters. See [[Targeted_Inputs_Contract]] for authoring examples, debugger v8, FIFO/rollback semantics and exact limits. Shared-behavior senders and ordinary-machine typed receivers remain outstanding; browser/device support is not qualified. Existing canonical projects are unchanged.

API135 implements ordered gameplay groups and same-Scene Enemy membership copying under the opt-in terminal_order_v1 contract. See [[Gameplay_Groups_Contract]] for commands, schemas, completion ordering, debugger v7 and limits. Host preview is tested; group browser execution and device export are not qualified. Target queries, typed damage, probability and aggregation in [[Enemy_Groups_and_Combat_Plan]] remain planned. Existing canonical projects are unchanged.

For the consolidated current authoring/debugger integration contract and measured desktop-browser qualification, see [[Preview_Debugger_API134_GUI_Handoff]]. The entries below are an incremental history; older unsupported statements are scoped to their API version. API134 is unchanged by the qualification. Android debugger testing and one historical SFX fixture golden mismatch remain explicitly outstanding.

API134 adds actual variable, inventory-count, machine-State and local-time decision operands to the host debugger. Studio can explain the selected branch using recorded values without evaluating the condition again. Pending/short-circuited checks must not be shown as false. See [[Preview_Debugger_Foundation]]; source behavior, legacy execution and device export limits remain unchanged.

API133 adds recorded spatial predicate evidence, affected world-write values and stored object before/after values to the host preview debugger. Typed object and behavior-property parameters now expose checkpoint values. Inspect never reruns collision/adjacency queries or renders an object. See [[Preview_Debugger_Foundation]] for exact coverage and pending-versus-committed semantics. Existing source behavior and export support are unchanged.

API132 adds explicit startup debugging through project.preview_reset(debug_mode=logic/state/run). Machine initialization remains atomic; Scene Activated response actions, decisions, calls and queued recipients are stepable, including restart and room-entry paths. Entry effects remain private until settlement. See [[Preview_Debugger_Foundation]] for retry/discard, input ownership and legacy-entry limitations. Existing execution semantics and device exports are unchanged.

API131 added typed flow-call inspection to [[Preview_Debugger_Foundation]]: resolved parameter bindings/access, checkpoint values for variable/literal parameters, and selected output-to-caller continuations. This is inspection over the existing executor, not a source migration. At API131, startup stepping was pending; API132 adds it below the atomic initialization boundary. Full operand inspectors and Draft Run remain unavailable.

API130 extends [[Preview_Debugger_Foundation]] with explicit Advance time, timer-delivery breakpoints and atomic lifecycle debugging. Use project.preview_debug commands advance/suspend/resume/host; preserve focus generations, held-input snapshots and real audio-stop receipts. Continue settles the current command, not an unbounded simulation. Show pending values separately from committed display/audio; lifecycle setup is atomic, not individually stepped. Startup instruction coverage, raw operand inspection and Draft Run remain unsupported. No Studio/browser bundle or firmware changes are included.

API128 adds [[Project_Behavior_Library]]: project v3 shared-behavior definitions, explicit Scene links and Make independent copy, including linked flow dependencies. Instances retain separate state and their actor/target/writer/output bindings. Show library definitions separately from Scene links and instances; editing a link must not silently copy or detach it. Public commands and effective behavior_library discovery distinguish authoring/host preview from unsupported device export and arbitrary-machine reuse. Preserve existing local behavior projects.

API127 adds [[Project_Flow_Library]]. Expose a project typed-flow library, explicit links in ordinary/shared graphs and Make independent copy. Each call keeps its own arguments and continuations. Library edits affect linked uses at the next preview preparation; copies include nested dependencies and keep the local alias. Do not silently detach, migrate, capture Scene resources or generate event bridges. Read terminal_order_v1.flow_library and effective Scene supported_commands. Editing, Save, undo/redo and host preview are supported; device export and generic project behavior libraries are not.

API126 adds [[Typed_Callable_Flows]]. Expose typed definitions, per-call argument bindings and output-to-caller-node connections. Show calls and return paths as synchronous control flow, not events. Parameters do not grant ownership. Read effective per-contract/per-Scene discovery; this is host preview only, with literal value arguments, bounded nesting and no implicit conversion of legacy flows.

API125 adds [[Shared_Trigger_Precedence]]: explicit trigger_scope on ordinary/shared routes, with State-specific full override and overlap diagnostics. Use scene.response.set or scene.machines.set; expose State, Selected States and Any State without cloning graphs. Unannotated handlers are unchanged; mixing old and explicit scopes for one machine/event blocks Run until resolved. Conflicts can save/reopen. This remains terminal_order_v1 host preview only, not device export or implicit migration.

API124 extends [[Terminal_Order_Execution]]: opt-in terminal_order_v1 now covers ordinary machines, shared behaviours, actor outputs and map host preview. Decisions see earlier writes; State changes occur at response terminals and queued receivers run afterward. Use the effective execution contract and per-Scene capabilities, including checked-destination invalidators. The map adapter still requires all Scenes to be map-bound. Device export remains unavailable for this contract. Existing projects and canonical eggs are unchanged; do not migrate them implicitly. This is not the complete authoring_v2 model or debugger support.

API122 adds opt-in [[Machine_Startup_and_Participation]]: project.create with machine_startup_v1 creates one Scene/machine/State; machine entries independently control participation. Use scene.machine.set_entry (including null) and machine_participation reports. Scene entry_state stays null; existing projects are unchanged. This increment supports host preview, blocks device export, and preserves legacy response ordering. It does not enable the complete planned authoring_v2 model.

API121 adds [[Execution_Semantics_Versioning]]: optional api120_v1 compatibility pin, explicit effective-version reporting, and separate planned/unsupported authoring_v2 discovery. Existing project execution, preview and egg bytes are preserved; there is no new-model migration or execution support yet. Studio should use the published support flags, not planned_semantics, to enable controls.

Design update, 2026-11-05: [[Authoring_Foundations_Contract]] records the agreed post-API120 startup, parameterized flow/outcome, terminal-order execution, shared-trigger, Strict Run, linked-library and debugger model. This is a design contract, not shipped capability. Its support matrix and migration sequence distinguish API120 compatibility from new semantics and deferred Draft Run. Studio must not emulate the missing facilities with hidden wiring.

API117 makes incremental State editing reversible: `state.set_entry` accepts
null, and `state.delete` allows the last/entry State. Entries are cleared without
replacement; machine membership is removed, other references stay as authored
readiness diagnostics. Read `authoring_foundation.state_editing`. Save and editing
remain available for these unfinished Scenes. See [[Incremental_Authoring_Foundation]].

API116 makes `map_assets[].base_colour` the authored white/black default.
`map.create` accepts the optional field (white by default), and
`map.base_colour.set` edits it without tile arrays. New attachments inherit it in
preview and export. Existing attachment overrides retain their appearance and
produce `map_colour_issues` warnings; choosing one shared asset colour with
`inherit_attachments:true` is the explicit, undoable migration. Read
`authoring_foundation.map_base_colour` discovery and the compatibility section in
[[Incremental_Authoring_Foundation]]. No new firmware or runtime colour action.

API115 adds public native map resizing through `project.apply_commands`:
`map.update {asset_id, width, height, layers:[{layer_id, data}]}`. Read
`service.hello.authoring_foundation.native_map_update` and the command schema.
Every tile layer is submitted completely; resizing preserves cell coordinates,
expands with zeroes and rejects cropping painted artwork/collision. Tile pixel
dimensions, asset/layer identity, tilesets and all Scene content stay unchanged.
Edits remain in-session until Save, with ordinary revisions and undo/redo.
Affected entity references produce authored-path readiness issues rather than
automatic repairs. See [[Incremental_Authoring_Foundation]] for exact limits and
acceptance coverage. This is a desktop operation; no firmware or egg-format
change and no new hardware qualification are claimed.

API114 extends the opt-in [[Incremental_Authoring_Foundation]] workflow: standalone
map assets, independent Scene attachments/entities, persisted unfinished source,
explicit-save tile transactions and individual machine deletion. Actor/template
editing and visibility groups now use those independent entities. Read that
contract and per-Scene discovery: group visibility remains preview-only; supported
actor expansions use normal public export readiness.
Existing dungeon source and its API112 hardware qualification are unchanged.

Previously delivered baseline: API112, 2026-11-04. The user has delivered the combined API/export/base
colour handoff to GUI. Public authored dungeon export and the mixed-colour map
fixture have passed operator hardware checks. Studio's bottom-up usability
acceptance is still separate from backend and hardware acceptance.

## Current entry points

- [[Dungeon_Bottom_Up_Authoring]]: construct a game from assets and an empty Scene.
- [[Authorable_Dungeon_GUI_Review]]: what the editor must expose and how to assess it.
- [[Studio_Authored_Map_Export]]: public build operations, readiness and device subset.
- [[Authored_Dungeon_Hardware_Acceptance]]: tested artifacts, operator results and limits.
- [[Backend_Authoring_Completion_Status]]: completed facilities and work still excluded.
- [[Map_Base_Colour_API112]]: per-map White/Black presentation and firmware compatibility.

## Public build and discovery

Restart the backend and read fresh `service.hello`. The map profile is
`hw6_authored_maps_v1`, revision 2, `development_restricted`. Build through
`project.build_package` with the current `project_revision`, or the ordinary
`egg_tool.py build` command. No private builder, fixture identity or special
canonical-project name is required. Save the returned package bytes/checksum.

Use whole-project `build_issues`, per-Scene `export_ready` / `export_profile_id`,
and discovered `device_subset`. Source `issues` and export blockers are different:
a valid saved/previewable project may contain an unsupported device operation.
`PACKAGE_NOT_READY` returns authored paths and a compatibility report. Keep those
paths navigable rather than hiding the unsupported edit or inventing a workaround.

The supported profile covers ordinary/shared responses, direct queued recipients,
named outputs/facing, checked cardinal movement, collision/occupancy, approach
restrictions, configured camera Follow, actor assemblies, graphic hierarchical
menus, pause/input ownership, inventory pickups/counts/quantity text, animations,
audio, restart and Scene changes. See the export contract for exact combinations.

Only referenced assets enter packages; unused source-library content remains in
the project. Discover `asset_library` limits rather than imposing the old 256-tile
source-sheet restriction. Exact Scene/Display admission remains on the installed
path. Desktop `pending_validation` / `not_analysed` resource results are intentional,
not unfinished qualification of the reference game.

## Authoring model to expose

Use the same **event -> decision -> branch actions -> State/Stay/Scene ending**
model for ordinary and shared machines. Display saved responses, not lowered
routes. Sends name the actual recipient/input; named outputs connect explicitly.
Show a selected instance's bindings and relevant connections without duplicating
its definition for every possible response. Static links are not live execution.

Keep Menu navigation, ordinary graphic placement and custom menu-owned behavior
connected but separately inspectable. `menu.open` is an explicit gameplay action.
Pages/entries do not require navigation States. Focus, staged choice and applied
value are distinct. Pause is supplied by the existing lifecycle, not authored
lists of disable events. State-based menus remain a valid alternative.

Complete Chest/Door/Patrol placement includes local setup and explicit external
bindings. Duplication, shared definitions and saved templates are different
operations; preserve their override/reset/independent-copy semantics.

## API112 map base colour

Expose **Base colour: White / Black** on each Scene's map presentation settings.
Edit `machine_logic.map_scene.base_colour` through `scene.machines.set`; omission
means white. Discovery is `scene_machines.map_scene.base_colour`.

The base consumes neither of the two visual layers and needs no fill tiles or
machine. Empty/transparent areas reveal it; opaque artwork still covers it.
Two Scenes using the same map artwork can choose different bases. Hidden-world
menus keep their existing white clear and restore the configured map base.

Preview and public export preserve this setting. Black bindings require updated
firmware (TMB1 v4); an egg install alone does not update firmware. Existing all-white
package bytes remain unchanged. Black room 1 / white room 2, menu, shell and STOP2
were confirmed on hardware; this is no longer a pending reference test.

## Remaining boundaries

Runtime camera Follow/Look at actions, facing-relative/explicit-cell destinations,
authored interaction No target events, general world/layer/group visibility,
legacy list menus and explicit legacy scope source remain outside the current
device profile. The canonical legacy pet remains exportable; its explicit
non-map response conversion remains preview-only. Shipping and standalone map
binary execution inspection are not enabled. Read the export contract rather
than extrapolating from one feature's `export: true` flag.

Edited projects still need installed resource admission and hardware tests.
Reference acceptance does not prove the 250 ms objective or absence of every
intermittent fault. No further reference-hardware gate is required merely to
resume Studio integration; demonstrate usability by building through its UI.

Older increment notes are preserved separately in
[[Peep_Studio_Backend_Handoff_History]]. They are historical evidence, not additive
current requirements or a reason to reintroduce compiler plumbing into the editor.
