# Studio dungeon and Pause Menu integration — historical handoff

This page preserves the API93/94 handoff and its then-current source/limitations.
It is not the current Studio integration contract. Public export, graphic menu,
inventory, actor-template and hardware connections have since advanced to API112.
Use [[Peep_Studio_Current_Backend_Handoff]], [[Authorable_Dungeon_GUI_Review]],
[[Studio_Authored_Map_Export]] and [[Authored_Dungeon_Hardware_Acceptance]] instead.
Statements below such as unavailable/unfinished apply to their recorded dates.

API94 replacement, 2026-10-30: follow [[Dungeon_Bottom_Up_Authoring]] and the
canonical README. The project is constructed from empty through public edits,
with one Player machine and explicit `menu.open` targeting Equipment on Playing/B.
Pause has a root and Equipment child page. Hidden `open` interception, the dummy
equipment owner and patrol relay are gone. `scene.restart.add` exposes same-Scene
fresh activation publicly. Player owns gameplay controls and confirmed equipment.

Studio needs Open Menu in normal State actions and a discoverable Menu workspace.
Selecting the action must lead to the component it opens. Page construction,
navigation and draft editing belong there; a cramped inspector-only form is not
authorability. The recipe proves API construction, not UI usability or hardware
qualification. Complete prefabs/export remain unavailable. Earlier notes below
are historical where they describe different source structure.

Source/preview update, 2026-10-30: [[Menu_Component_Contract]] now publishes the
accepted `menu_component` version 1 schema and public `scene.menu.*` operations.
Pages, entries, shared inputs and typed draft bindings can be edited, saved and
undone without generating navigation States. Discovery reports
`host_preview_opt_in`: negotiate `scope_host: {version: 1}` for hierarchical
navigation, scrolling, staged choices, Confirm/Cancel and bounded list rendering
through existing input/audio/pause ownership. Per-project readiness still checks
machine-Scene support and presentation fit. The snapshot's `menu_component`
record exposes current page, selection, scroll, rows and drafts for Studio.
Both canonical rooms now use the component, replacing the Equipment State graph.
The navigation sound uses existing menu audio ownership; device component
execution, menu timers and arbitrary item actions remain unavailable. See the
contract's implemented increment for commands, limits and remaining connections.

Current handoff, 2026-10-29, after the canonical source semantic migration.
The earlier scoped dungeon ran on firmware `b5a57f9`; that evidence belongs to
source revision `0f7d6fe`, not the newly migrated source. Source remains
`examples/authoring/dungeon.peepproj`; do not create a second example or remove
the Menu component to make another path accept it.

## What Studio could offer at that checkpoint

| Path | Current support |
| --- | --- |
| Load, inspect, edit, save/reopen, undo/redo | Public source operations; preserve complete logic and scope ownership |
| Run the full dungeon with Equipment | Public opt-in preview adapter v1; requires Studio's input/audio consumer |
| Install the newly migrated source on HW6 | Unavailable; camera, facing-relative destination and interaction device paths remain gated |
| General Studio device export for scoped maps | Unavailable; retain diagnostics and all source data |
| Reusable complete Chest/Patrol/Pause Menu prefabs | Separate unfinished milestone; shared behavior instances are not complete object prefabs |

Fresh `service.hello` advertises `scene_machines.execution_scopes`. Its additive
`device_qualification` record identifies the historical source/firmware revisions
and evidence, with `applies_to_current_source=false`. `runtime=false` and `export=false` describe public
authoring/export support. The qualification record does not certify an edited
project. Service API 93 and preview adapter version 1 are unchanged.

## The source itself has changed

Reload both room documents from `examples/authoring/dungeon.peepproj`; updating
the backend alone does not replace an already loaded or separately copied project.
Do not overwrite a user's edited copy. These are source checks, not display labels:

- `instance_behaviors.bridges` is empty. Patrol turn sequencing sends directly to
  `instance_ref: patrol` / `patrol_b`, with inputs `turn` and `check_target`.
  The inspector must edit these actual recipients, not `patrol_control.enemy_step`.
- Each behavior declares `interface.inputs` and `interface.outputs`. Caught and
  Opened are `emit_output` actions, with explicit per-instance `outgoing` bindings.
- Player input uses `facing.set` with a named direction, then one flow:
  `destination.clear(player_step)` -> `destination.move(player_step)` -> increment
  Turns -> send Patrol turn. Blocked movement returns without a turn. There is no
  Moved scratch flag, four-way numeric check, or Finish player move flow.
- `map_scene.camera` follows Player with clamping and offset `(20,8)`. Camera is
  a Scene component; the Camera machine, event and arithmetic flow are gone.
- A invokes `interact_ahead`. Chest accepts approach from below (Player faces Up).
  Door accepts all four sides. Chest emits Opened; Chest presentation plays its
  clip/sound, shows contents, and sends Unlock directly to Door. Door has readable
  Locked -> Unlocked -> Opened states. Its Opened output reaches Round outcome.
- Patrol policy stays explicit: A takes its turn, B takes its turn, A checks the
  player, B checks the player. Both instances share one behavior and have independent
  state. Checks that find no adjacent player run no Caught action.

Use `scene_machines.event_addressing`, `instance_behaviors.interfaces`, `facing`,
`destinations`, `interactions` and `camera` from `service.hello` with their schemas.
Do not reconstruct these facilities from lowered compiler events or numeric slots.
Event tracing should follow the authored input/output bindings on selection.
The scoped menu input/audio protocol below remains required.

L/R diagnostic controls have been removed from both canonical rooms, including
their test machine, counter and the `R=... OPEN=...` text strip. L/R are unbound.
Chest, loss and menu feedback remain; `dungeon_test.cue` is retained because it is
also the loss sound. Reload the room files to remove the old controls in Studio.

## Equipment is a component, not a navigation machine

Each room now has `menu_component.menu_id = equipment`. Its page contains Sword
(`false`) and Shield (`true`), bound to the `equipment` draft of package variable
`shield_equipped`. Initial selection comes from that draft; navigation stages the
choice and A confirms it through the declared `equipment` gameplay owner. B
cancels at the root. Both directions clamp at the two list ends.

The opening binding is `restart` (B) only while Round outcome is Playing. While
Caught, B still reaches the existing restart handler. Inside menu focus, Left/Up
mean Previous, Right/Down mean Next, A means Activate, and B means Back. These
are shared component controls, not events forwarded through Player controls.
Adding pages/items never requires copying these bindings into more States.

Removed per room: two menu States, six synthetic events, nine routes, the
menu machine, the Scene draft variable and seven hand-built menu UI objects.
The small Equipped item owner remains because it declares who may write the
package equipment variable. It has no apply-event handler: `apply_owner` is a
typed ownership binding and the component applies all confirmed drafts atomically.
Studio should expose that binding directly, not draw a missing event connection.

Presentation is now the component's full-screen system-font list, not the old
cursor/panel objects. The selected row inverts and `*` marks the staged choice.
`navigation_sfx: dungeon_confirm.cue` retains sound on selection changes; inputs
that leave selection unchanged are silent. The audio consumer and stop receipts
are unchanged. No new gameplay choices, enemy turns or room rules were added.

`tools/authoring/migrate_dungeon_menu.py` implements one public, undoable editor
transaction and refuses modified/already migrated reference rooms. The canonical
files already contain the result. Do not run it on arbitrary authored projects.

`tools/authoring/migrate_dungeon_semantics.py` applies public commands in one
undoable transaction. It accepts only the known reference graphs and refuses
already migrated or edited logic. The checked-in project already contains the
result; this is not a command to run over arbitrary Studio projects.

This completes a source migration, not complete object-prefab composition or
device qualification. Patrol-local collision/position primitives remain ordinary
behavior logic; complete asset/behavior assemblies and override editing are still
unfinished. `test_dungeon_semantics` tests persistence, undo/redo, preview and
explicit export refusal; `test_dungeon_pause_menu` runs the complete new game/menu.

## Integrate the ordinary authoring workflow

1. Show Equipment as a Scene Menu component with a page and editable entry list.
   Expose the shared controls, draft/apply binding, opening condition and sound.
   Keep ordinary game machines in their normal States workspace.
2. The component owns tentative selection and menu focus; authored machines and
   instances remain gameplay-owned. Do not generate disable events, duplicate
   owner variables, or reload the Scene to close the menu.
3. Use `scene.menu.*` operations and the current revision. Adding a submenu is a
   new page plus a submenu entry. Show unavailable capabilities as diagnostics.
   Legacy `menu.open`/`menu.close` remain for explicitly State-authored menus;
   they are not required for this component.
4. Read selected page/row/scroll/drafts from the `menu_component` preview snapshot.
   Do not convert that session state into authored States or event webs.
5. Use selection-based event tracing to reveal the actual recipient and handlers.
   Keep event delivery distinct from local State transitions. Group response
   alternatives under one receiving behavior, not duplicate machine canvases.

This handoff adds no GUI layout requirement and no special dungeon executor.
Do not infer new camera, interaction or prefab capabilities from hardware success;
use each facility's discovery and schema.

## Run through the public preview protocol

Read `schemas/authoring/scope-preview-host-v1.schema.json` and the **Public scoped
preview adapter** section of [[Authorable_Dungeon_Design]]. Use the normal project
and preview revision checks on all requests.

- Negotiate `scope_host: {version: 1}` on `project.preview_reset`; send an initial
  full held-input snapshot. Stamp input with its enqueue-time `focus_generation`.
- Consume audio once through `project.preview_audio_take`. Diagnostic copies in
  other responses are not playback commands. Stop the requested audio before
  acknowledging its exact token through `project.preview_audio_stop_complete`.
- Finish pending transitions through `project.preview_menu_finish` with the
  matching token and a fresh held snapshot. Input acceptance is not completion.
  `project.preview_menu_cancel` cancels an unfinished transition; an open menu
  closes through its authored input/action.
- Shell Resume returns to the previous menu/gameplay focus. Supply fresh held
  input and required audio acknowledgements. Before edits, reset or project
  replacement, settle the preview audio owner; honor `PREVIEW_AUDIO_STOP_REQUIRED`.

See [[Peep_Studio_Current_Backend_Handoff]] for the existing consumer checklist.
Do not acknowledge audio merely because a message arrived or discard focus
generations to make the UI appear responsive.

## Studio acceptance

Verify the complete source, not a menu-free projection: open with B while Playing;
choose Sword/Shield; confirm with A; reopen and cancel with B. Confirm applies
once, cancel leaves equipment unchanged, and neither consumes a gameplay turn.
Check gameplay freeze, menu selection audio, held controls, shell interruption,
equipment across restart/room change, and B while Caught retaining restart.

Then edit a menu label, add a submenu and change a binding through public commands;
undo/redo, save/reopen and Run again. Show invalid ownership/bindings as diagnostics
without discarding authored data. Automated public-service tests cover backend
semantics; this interactive authorability check remains Studio's responsibility.

## Hardware evidence and next OS work

The user reports the installed menu works and the latency correction is much more
responsive. The retained slowest completed opening reports accepted input to
request **70 ms**, focus **630 ms**, playback ready **1,070 ms**; the comparison
capture was **480 / 990 / 1,420 ms**. A completed cancel reports **330 ms** to focus
and **710 ms** to ready. The latest opening was halted during its following
rebuild, with no recorded error. Software receipts are not optical or STOP2 proof.
The 250 ms objective is not achieved by these numbers.

These timings describe the historical source only. Further timing optimization
is deferred. The next OS export milestone must connect the migrated camera,
destination and interaction paths, plus a public scoped-map target/profile and
the new Menu component runtime/presentation with resource-admission diagnostics using
the existing lowering/runtime. It must preserve all source logic, reject unsupported
features explicitly and advertise only implemented paths. Do not have Studio
shell out to the qualification builder as its general Export operation.
