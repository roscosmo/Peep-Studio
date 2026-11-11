# Authorable dungeon: current GUI review contract

Current review: API112, 2026-11-04. The canonical source is constructed through
public operations and the supported public export path has passed operator
hardware checks. The user has delivered the consolidated handoff to GUI.
Studio's from-empty usability acceptance remains separate; use this baseline,
not a cumulative implementation of historical milestone notes.

## What this checkpoint actually provides

For audited scope and separate milestones, read [[Backend_Authoring_Completion_Status]].
The companion [[Pet_Authoring_Review]] preserves the state-based menu alternative
and demonstrates ordinary machine-State/local-time response decisions. Read
[[Behavior_Event_Response_Contract]] for their precise timing and scope.

API110 closes the remaining actor-group and behavior-destination host facilities:
see [[Actor_Groups_and_Behavior_Destinations]]. Patrol Turn decisions now reference
named destinations; Move uses that checked destination, with no authored pixel
offset or extra query event. Group visibility includes all bound visuals of its
actors and leaves collision and behavior active. [[Authoring_Workflow_Audit]]
records passing editing/preview checks and the corrected public compatibility/
export diagnostics. The backend authoring audit is complete. Device support now
follows [[Studio_Authored_Map_Export]]; actor-group visibility and some destination
forms still remain preview-only. Studio's from-empty usability acceptance is next.

Both canonical rooms have one ordinary Player machine and Chest, Door and Patrol
behavior definitions. Two Patrol instances share a definition but keep independent
state. The construction recipe creates Patrol B by duplicating Patrol A's complete
setup through `scene.actor.duplicate`, including its turn/check/loss connections.
B is a Scene-local placement; its former imported marker is unbound. Inspect
the actor for its actual entity identity and connections. Each room has 15
ordinary/shared handlers and one Chest output response, all using saved response
graphs. The remaining
Finish player turn flow is an intentional reusable sequence of actions.

Pause has a root page and Equipment/Items child pages. Its 20 graphic bindings per
room connect ordinary Scene objects to pages/items. Equipment has separate
cursor-focus and pending-choice graphics. Sword is always available; Shield must
be collected. Potion appears with its quantity on Items after collection.

| Facility | Source/editing and host preview | Demonstrated by canonical dungeon |
| --- | --- | --- |
| Ordinary/shared event responses and declared Scene endings | Supported within discovered limits | Yes |
| Observed authored response paths in preview | Supported; selected ports/endings with transaction result, not per-action telemetry | Yes; independent Patrol selections |
| Named facing, checked destinations, collision/occupancy and camera component | Supported within discovered limits | Yes |
| Direct instance inputs and named outputs | Supported | Yes, including independent Patrol instances |
| Object-local output responses and Chest/Door reuse | Supported; own visual feedback, explicit external sends and collision binding | Chest opening is object-local; independent pairs covered by public-operation tests |
| Duplicate a complete placed Patrol, then edit its position/bindings | Supported; explicit connection copying and Scene-local placement | Yes; B is placed from A in each room, third Patrol covered by public-operation tests |
| Remove a complete actor and inspect remaining dependencies | Supported; explicit connection removal, preserving shared resources | Public-operation tests; canonical remains unchanged |
| Hierarchical Pause navigation, drafts, Confirm/Cancel and shell resume | Supported with `scope_host` v1 | Yes |
| Ordinary graphic menu presentation, focus/chosen appearance and per-object edits | Supported | Yes |
| Conditional catalog entries and empty-page Back | Supported; public-operation tests | Ownership-filtered entries and initially empty Items page |
| Named inventory items, placed walk-on pickups and quantity graphics | Supported with `scope_host` v1 | Yes; Potion/Shield, room persistence and loss reset |
| Inventory count decisions in ordinary responses, flows and menu predicates | Supported with `scope_host` v1; public-operation tests | Existing gameplay unchanged; tested as author edits |
| Custom item events and menu-owned machines/timers | Supported; public-operation tests | No |
| Arbitrary runtime inventory collections and repeated-item templates | Unavailable | No |
| Saved Chest/Door/Patrol templates with explicit inherited groups | Supported within the assembly limits; Apply/Reset/Make independent | Saved library and linked Patrol B in both rooms; new pair placement covered by public-operation tests |
| Per-map White/Black base colour | Supported in editing, preview and public device export | Separate mixed-colour hardware fixture; canonical remains white |
| Device export of the supported response/Menu/map source | Public development profile; whole-project readiness and installed admission required | Public canonical egg passed operator hardware checks |

[[Authored_Dungeon_Hardware_Acceptance]] records hardware evidence for the current
authored/exported reference. Preview alone still cannot qualify edited firmware,
optical latency or physical STOP2. Query fresh discovery and whole-project
readiness; the table's editing support does not grant export for every form.

## Read and edit authored responses

Use saved `routes[].response`, not compiler-lowered guarded routes. The same
structure applies to ordinary machines and shared behaviors:

**Event -> optional decision -> labelled branches -> ordered actions -> ending.**

An ending is Stay or a State. Ordinary machines may also select a declared Scene
exit, including restart; shared behaviors emit outputs to game-level owners.
Simple handlers do not need an artificial condition. A branch ending at Stay
does not indicate the destination of a sent event.

For Patrol in Right: one Turn event enters "Is the cell to the right clear?"
Clear moves right and stays in Right. Blocked faces left and enters Left. The
Left State has the equivalent leftward response. These are two direction States,
not four copies of a machine or duplicate Turn triggers for alternative outcomes.

Player direction inputs similarly expose their Clear/Blocked decision. Both
branches set facing; only Clear moves and calls Finish player turn. That helper
increments the turn count, sends Turn to Patrol A then B, and checks A then B.
Show it as an inspectable call; do not copy its actions into every input.

Sending an event names its actual machine/instance and input. Emitting an output
uses its explicit output response or direct output connection. Delivery remains queued. On
selection, reveal the relevant receiving definition **in the selected instance's
binding context**. Highlight possible responses together; do not draw one copy
of the behavior for every conditional path. A static connection is not a claim
that a particular runtime branch executed.

For actual preview selections, discover `event_responses.preview_trace` in both
ordinary/shared capabilities. Use `machine_execution.trace[].selected_response`
to highlight saved nodes and the chosen decision ports in one definition with
its instance bindings. It supplies the original handler/State and departure
Scene identities. Do not decode generated route names or re-evaluate conditions
against the final snapshot. Read the record's `result` before showing success:
selected paths may be rejected or rolled back. No field means no observed
authored path, not an inferred branch. Full limits and the output schema are in
[[Behavior_Event_Response_Contract]]. Expose this through the ordinary logic
workspace, preserving the distinction between authored links and observed execution.

Use `scene.response.set/remove` for a handler. Create States, events and Scene
destinations before referencing them, or include dependent edits in one valid
batch. Conversion of legacy guarded handlers is explicit. Current responses are
bounded acyclic graphs with decisions before actions; do not offer loops, waits,
nested flow calls or unrestricted actions absent from discovery.

## Build a menu through navigation, placement and behavior

Keep these concerns connected and individually inspectable:

1. **Opening:** Playing/B explicitly performs Open Equipment. It is an ordinary
   Player response with `menu.open`, not an invisible component input hook. B in
   Caught instead selects Restart Scene.
2. **Navigation:** pages, entries, hierarchy, directional neighbors and Back belong
   to the Menu component. Page/item identity does not require a State per entry.
3. **Placement:** use ordinary screen-space shapes, sprites, animations and text.
   An entry's editor label does not require rendered text. Bind each object to a
   page and optionally an item; edit its appearance through existing placement
   tools and the selected binding.
4. **Custom behavior:** an event item targets an explicitly menu-owned machine.
   Author its response using the same event/decision/action/ending structure.
   Built-in navigation and choices need no forwarding handlers.

For graphics, choose V2 object presentation explicitly. Place objects, declare
menu ownership with `scene.menu.scope.set`, then connect them individually with
`scene.menu.binding.upsert`. Binding removal disconnects page/item appearance;
it keeps the object and its menu ownership. Delete all three references explicitly
in one batch when deleting a menu graphic. No automatic ownership transfer or
silent list-to-graphics conversion is permitted.

Selected means cursor focus. Chosen means the item's value matches the pending
menu draft. The dungeon's square represents selected; its underline represents
chosen. Navigation alone does not stage equipment under this page's policy.
A stages it, Back returns to Pause, Apply commits it through Player, and Cancel
discards it. Opening/closing uses the existing pause lifecycle; do not add disable
events, Scene reloads or an empty machine solely to apply the draft.

Do not reduce this to one large inspector form. Authors must be able to reach the
menu from its opening action, construct its hierarchy, place its graphics and
follow a custom item's behavior. This specifies authoring tasks, not a particular
panel layout. Input, state paths, event delivery and menu navigation must remain
distinguishable; unrelated connections should stay hidden until selected.

## Studio acceptance before declaring the workflow usable

Use a new project and normal editor operations. Do not import the completed
dungeon graph or invoke its whole-project recipe as a substitute for these edits.

1. Create two Patrol direction States. Connect one Turn event to a Clear/Blocked
   decision, branch actions and Stay/opposite-State endings. Save/reopen and
   undo/redo. The editor must retain one handler per event/source State.
2. Do the same for an ordinary Player input. Inspect the action that calls Finish
   player turn and trace one send to one Patrol instance without duplicating the
   behavior graph or displaying compiler bridges.
3. Add a Pause root and Equipment child. Connect an explicit Open Menu action.
   Place graphic choices without text labels, set their neighbors and bind separate
   focused/chosen markers. Use an `int32` draft with explicit values when adding
   a third choice in this scratch project; do not clone navigation States or
   alter existing connections.
4. Preview navigation, stage a choice, return, Confirm or Cancel, and reopen.
   Verify the pending and applied values remain distinguishable. Interrupt with
   the system shell and resume into the same menu session.
5. In that scratch project, add a conditional item and a custom menu-owned response.
   Verify disappearing/empty entries retain Back and gameplay remains paused.
   This tests capabilities not yet demonstrated in the canonical game.
6. Create an empty inventory, add one item through the individual item command,
   attach a Pickup to a placed world object, choose Player as its
   collector, then bind a menu entry/icon to the item and optional count text.
   Walk onto it; inspect inventory growth, object disappearance and menu
   availability. Change rooms and return, then restart and verify the explicitly
   configured reset. Do this through the public operations in
   [[Inventory_and_Pickup_Contract]], without manually wiring count variables.
   Inspect that item's source references to navigate to its pickup/menu graphics.
   Edit its display name without affecting another item, then try deleting it:
   the remaining reference must be identified rather than silently removed.
7. In the scratch project, add a normal event decision: Inventory count / Shield /
   at least / 1. Connect its Yes and No actions and endings. Preview before and
   after collection. Use the same condition to enable a menu entry. Do not create
   a second ownership Boolean or a count-copy event. Inspect the item's references
   and navigate back to the authored decision node. See API103 in
   [[Inventory_and_Pickup_Contract]] for supported contexts and collection timing.
8. Run both branches of an ordinary response, then a Patrol instance's Turn.
   Locate the selected authored nodes using the response trace and confirm the
   correct instance and originating State. A failed chain must remain visibly
   rejected/rolled back. Editing source must discard stale preview highlights.
9. Select a Patrol and duplicate its complete setup. Choose its cell, review the
   copied turn/check/loss connections and keep or change its target/Caught binding.
   Preview its independent movement and collision, then save/reopen and undo/redo.
   Do not ask the author to recreate sprite, facing, occupancy or event bridges.
   Use [[Placed_Actor_Assembly_Contract]]; shared behavior/assets are live links,
   while copied placement/bindings are independent. This is not prefab inheritance.
10. Remove that placed Patrol and its explicitly selected connections; preview
    the freed cell and remaining turns, then undo. Bind the camera to the Patrol
    and try removal again: navigate to the reported dependency, retarget it and
    remove the actor. No collision-only remnant or dangling turn send may remain.

Backend public-operation tests support these primitives; they do not prove this
editor workflow is usable. Report the first missing operation or misleading view
with its intended author action. Do not compensate by asking authors to write
private JSON, add relay events or inspect binary/compiler output.

Saved templates now extend tasks 9/10: save the selected actor, place it with named
external bindings, override its interaction/presentation group, Apply a changed
setup to the template, Reset the override and Make independent. See
[[Actor_Template_Contract]]. Keep these operations distinct from independent
duplication. Inheritance is per component group, not per field. The handoff has
been delivered; these are acceptance tasks for the ongoing Studio integration.

Detailed authorities: [[Behavior_Event_Response_Contract]],
[[Menu_Component_Contract]], [[Composable_Logic_and_Menu_Design]] and
[[Dungeon_Bottom_Up_Authoring]]. Keep existing source readable; no forced migration
or new gameplay rule follows from this review.
