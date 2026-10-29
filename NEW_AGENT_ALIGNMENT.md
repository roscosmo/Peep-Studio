# Peep Studio new agent alignment

Read this before planning or changing Studio. It records the user's agreed
design intent and working boundaries so a new agent does not restart settled
discussions or mistake implementation limitations for product requirements.
Use the README for current implementation status and verify the relevant code.
Update this document when the user agrees to a change in direction.

## Dungeon integration boundary

The 2026-10-29 Pause Menu handoff adds public scope preview adapter v1. Keep menu
machines, lifecycle actions and explicit input/Confirm bindings in ordinary
authoring tools. Hardware-tested reference evidence does not enable general
device export or complete prefabs. Preview must own real input lifetimes and
audio stops: never retag queued input after a focus change, play diagnostic audio
copies, or acknowledge a stop merely because its request arrived. Studio's
consumer is transport/audio ownership, not another game executor. Protocol tests
with a simulated audio owner do not establish GUI or audible acceptance.

API92 authoring direction: shared definitions belong in the ordinary States
workspace and hierarchy, with independent instance bindings. Do not restore a
stacked dungeon-specific viewer that squeezes the Scene map. Expose the primitives
before prefab workflows. Prefabs must eventually distinguish shared instancing
from independent copies; no prefab importer is currently advertised. First-pass
event links navigate explicit source references and label query candidates rather
than implying broadcasts or simulating execution.

API90 supersedes the earlier preview restriction: the complete canonical dungeon
supports public host preview when discovery advertises it. All Scenes must have
map bindings for the current profile. Device export is still unavailable. Never
use build/export issues alone to block supported preview, and never implement a
GUI-side dungeon engine. Preserve returned camera/instance observations.

Extend the existing Assets, object, States and Flowcharts editors for dungeon
authoring. The tested private dungeon fixture is evidence of firmware behavior,
not a public compiler or a GUI template to copy. Read the current PeepOS dungeon
handoff and live discovery before connecting capabilities. Map import, world
properties/position bindings and shared-instance authoring do not imply public
preview, map export, collision roles or resource admission. Keep those distinctions
visible without blocking ordinary editing or inventing connections. Preserve
newer fields that existing inspectors cannot yet represent.

API89 supplies `examples/authoring/dungeon.peepproj` as the complete PeepOS-owned
editable dungeon reference. Use working copies, just as for the pet. Map roles,
collision/occupancy and spatial shared behaviors are now public authored source,
but not public execution/export. Do not describe those source connections as
missing. The first Studio exploration view is read-only and reuses State-map
geometry; it is not completion of the corresponding authoring tools.

## Fundamental: incomplete projects are normal

Studio is an authoring tool. Incomplete, disconnected and non-executable work is
normal and must remain editable, saveable and recoverable through undo/reopen.
Placing a node creates only that node. Never invent connections, choose an Entry,
assign destinations or reorder execution to make validation pass. Deletion must
not silently bridge the gap either. Only explicit author gestures change wiring.

Preserve what the author made and show diagnostics. Build/export must report
unfinished or invalid work rather than silently omit it or build an older valid
snapshot as if it were current. Preview of a last-valid snapshot must be labelled
as such. Backend runtime validation still owns executable correctness; keep drafts
in Studio-owned storage when the backend cannot accept incomplete records.
Do not confuse a valid runtime package with a valid editing state.
Do not expose internal draft synchronization as Save edits / Apply to runtime /
Discard buttons. Edits belong to the project automatically; normal Save and Undo
handle them. Synchronize valid edits with the shared service and retain rejected
or incomplete edits. Never silently run an older executable snapshot. Routine
creation includes assignment of unclaimed inputs; ask only about genuine conflicts
or changes with a wider/destructive effect. Current implementation scope is in README.

Configuring a variable-writing action implicitly declares its machine/flowchart
as writer when the variable is unclaimed. Preserve existing declarations and never
transfer another writer's ownership automatically. Independent valid edits must
not remain drafts merely because a different edit is incomplete or rejected.
Show persistent, locatable Run/build blockers; do not silently run or export the
older logic while unresolved drafts remain. Saving incomplete work remains valid.

## Agreed States / Flowcharts direction

Flowchart decisions use state-style rounded cards with ordered yellow condition
rows inside. Green arrows exit right when a row matches; red downward arrows
continue to the next check on failure, ending at a bottom Otherwise socket.
Entry is a green top-left corner socket; outputs remain red. Arrow colour denotes
the check result, not the socket type. Overall flow is left to right, with numbered
action diamonds on connections. Preserve all authored predicates and branch order;
layout must never rewrite logic. Card, socket, route and frame measurements share
one geometry model. Arrangement is explicit and saves only Studio layout.

States and Flowcharts are separate header workspaces. Flowcharts displays all
definitions in the selected Scene together, not individual pages. Single-click
selects a check; dragging moves it; double-click opens/focuses its definition.

The intended authoring workflow is to drop an unconfigured check reference on
empty States canvas, initially with one entry and exit, then wire it into a
transition. No forced setup dialog. A reusable definition is agnostic of source
and destination; each reference owns its destination connections. Multiple
outcomes remain visible. Rejection means the State never changed, not a return
transition. Do not claim this whole workflow is implemented: consult README
for the current increment and preserve existing backend semantics while building it.

A newly placed decision starts with one unconfigured condition and unconnected
True/False exits. It must not require an extra "add condition" step or choose a
variable, State or destination on the author's behalf. Selecting it opens the
condition fields directly; chart name, Entry and ownership belong to chart
properties. Additional branches remain optional. Flowchart actions use the same
numbered diamonds and action icons as State transition actions, not full cards.
Creation tools belong in the canvas palette, matching the States workspace.
Actions are placed on a transition line, not independent socket-bearing cards.
Dropping an Action tool (or selecting it then clicking a line) creates a generic
`?` diamond at that position. The inspector configures its type afterward. This
applies to States and Flowcharts alike. No default action is chosen. Selecting
and moving are normal interactions, not a separate Move palette tool.
Backend-only `request_render` records remain preserved but hidden. Wiring a
physical input into a check implies assigning an unclaimed input to its source
machine when the draft is activated. Do not require a bookkeeping checkbox;
never take an input already assigned to a different machine.
In draft action inspectors, supported action types must be selectable before
their targets exist. Start references blank; never select the first available
target implicitly. Missing choices remain saveable and are reported before
applying to runtime. Capability restrictions and unsupported editors are distinct
from missing project content. Existing authoring tools create the targets.

## Studio owns the editor experience

Peep Studio is authoring software, not just a viewer for the canonical pet.
The user must be able to construct new logic, not merely inspect logic that
already exists. Preserve and extend the established V2 visual language and
working controls instead of inventing replacement UI layouts.

PeepOS owns executable behavior, package schemas, device capabilities,
validation, compilation and resource calculations. Studio owns editor
interaction and presentation. These are different kinds of authority.

**The positions of things in the logic diagram are not hardware capabilities.**
The device runs the underlying logic; it does not care where a State card,
timer card or transition-action diamond is drawn in Studio.

| Edit | Ownership and meaning |
| --- | --- |
| Move a State or timer card across the logic canvas | Studio presentation only |
| Move a diamond along its connection or reposition a bend | Studio presentation only; action order and destination remain unchanged |
| Zoom, focus a machine or choose an input-card presentation | Studio presentation only |
| Change a transition destination, reorder actions or change a timer duration | Authored behavior; use the shared service and its validation |
| Move a sprite on the device screen | Authored object placement, not diagram layout; use the shared service |

Some editor metadata is currently saved by the shared authoring service, whose
source happens to live in the PeepOS repository. That location does not make
diagram arrangement firmware behavior or give hardware profiles authority over
the editor's visual design.

If an existing save command cannot store a new diagram position, describe that
as a persistence integration gap, not as an unsupported hardware feature. Work
out how Studio-owned editor metadata should persist and participate in
save/reopen, Save As and undo/redo. Do not claim that moving a card requires
permission or implementation from an OS agent.

This distinction does not authorize inventing runtime/package fields, bypassing
validation, or silently writing arbitrary fields into a service-owned schema.
Machine-map positions, bends and diamond placement now use Studio's versioned
`.peep-studio-layout.json` inside the project directory. It travels with Save As
and participates in normal Undo/Redo alongside backend edits. Existing service
positions remain the fallback. Do not silently substitute installation-local
preferences for portable project layout, or move this metadata into runtime fields.

## Runtime authority remains with PeepOS

Use the shared authoring service for semantic edits, validation, preview and
export. Do not reproduce its compiler, resource calculations or runtime
interpretation in the GUI.

Discover actual capabilities through `service.hello`; version numbers alone
are not feature checks. Gate device export using the machine export profile,
not the broader capabilities of host preview. A missing runtime capability is
a genuine backend concern; a missing editor-layout persistence hook is not
the same thing.

Never alter behavior just to make a diagram easier to draw. In particular:

- Moving an action diamond must not reorder the actions it represents.
- A visual return to the active State must not introduce an explicit
  self-transition, State re-entry or timer restart.
- Machine-wide logic uses the machine group to convey its scope. Do not add
  implied return lines to every State or synthetic junctions for those lines.
- Selection, focus and zoom must not force the emulator into another State.

## Agreed visual language

Event delivery is inspected on selection, not drawn as a permanent cross-machine
web. Send labels resolve authored bridges/outgoing bindings to receiver instance
and event; raw event identity remains editable. Selected sends expose receivers,
received events expose senders, with navigation and binding inspection. Use a
distinct event-delivery trace style, clear it on deselection, and mark query
recipients as candidates rather than broadcasts. Never synthesize transitions,
duplicate handlers, or rewrite bindings for visualization.
An event trace must reveal actual receiving State handlers and their local
checks/actions alongside the selected send, with temporary delivery connectors
anchored to the send and handler. Selecting a received trigger reveals the actual
sender flowchart and its conditions. An annotated action/address list alone is
not tracing. Offscreen destinations need a visible, clickable reveal card.
Keep blue local State response loops distinct from teal event delivery lines.

Do not label ordinary response paths "Continue": staying in a State is not an
extra action. Failed checks have no return transition. Use the established
Go to Scene icon and wording for Scene destinations, distinct from exiting to
PeepOS. The destination marker body must be draggable without changing its target.

Current State-trigger presentation supersedes the earlier shared-response cards:
show named-event, timer-expiry and schedule responses inside each applicable State.
One authored route may appear in several State cards without duplicating its source.
Keep ordered checks/actions on connected paths to explicit destinations. A response
with no destination visibly loops to its own State and means "remain here", not
exit/re-entry or a timer restart. Do not change target_state to draw that loop.
Rejected checks remain rejection, not transitions. Standalone timer/event definitions
are distinct from State responses. The older shared-card notes below are historical
and must not be used to restore floating response cards or disconnected action tails.

A Scene contains machines and objects. A State is a selection within a machine.
Use those terms consistently. For user-facing logic, say timer, schedule, event,
check or transition action rather than calling everything a "handler".

- Reuse the original V2 State card geometry, controller alignment and connection
  components. Basic cards omit input controls from that same design.
- Inputs must be available before connections exist. The inspector's Inputs
  choice exposes authoring controls. Existing physical-input States default to
  input cards; an explicit user choice can retain the trigger-row alternative.
- Green corner entries and red configured exits retain their established
  meanings. Transition actions belong on connection diamonds, with order made
  clear, just as in V2. Conditions remain distinguishable from actions.
- Hexagons for checks and diamonds for actions are temporary placeholders. The
  user will supply custom nodes matching the established icon/card artwork.
  A check can be dropped from the palette onto empty canvas before configuration
  or wiring. Do not require an existing transition or a creation popup. Its
  connections determine its place in the transition path.
  A check may choose several paths. Rejection is no transition: the current
  State remains active, without a return arrow or re-entry. An explicitly wired
  path back to the source State is a different, deliberate outcome. Never
  manufacture that connection as the default for an unconnected/rejected branch.
- Authoring paths start with a trigger: an input or timer expiry can be a State
  exit. A timer exit references its existing timer definition, not a new timer
  started by entering that State. Conditional checks run authored flowcharts and
  belong on the path as visually distinct decision points with their possible
  outcomes visible. Keep action diamonds in authored order. Double-clicking a check
  opens its flowchart for editing; single-click selects it.
  Pure classification events may be presented as outcome connections rather than
  independent cards. Never infer threshold progression from pet names or evaluate
  conditions in Studio. Complex/unsupported structures must remain accessible and
  preserve their authored behavior. See README for the current projection limits.
- Show shared logic once inside its machine group, rather than repeating it on
  every State; State-attached timer exits are references to that shared definition.
  Keep shared checks and ordered action diamonds visibly connected to
  the card by the blue action path, not floating beside it. Removing implied
  State-return lines must not remove the card-to-action connections.
  Draw State/Scene connections only for explicit destinations; do not draw
  transitions merely to express which States the shared logic applies to.
  Preserve exact scope labels for logic restricted to a subset of States.
  State-specific logic stays attached to its State. Backend terminology does not
  automatically justify a new GUI concept; agree further visual abstractions
  with the user before implementing them.
- Do not add dead-end "End of response" arms to represent continued operation.
  State-local visual loops must not change runtime semantics. Machine-wide logic
  needs neither a return fan-out nor an "End of response" node.

## Development now starts with authoring

Events, Scene timers, State-entry timers and calendar schedules start in the
States palette as unconfigured, movable objects. Do not invent a time, receiving
machine or connection. Configure in the inspector; normal Save/Undo preserves
unfinished work. A trigger with no destination is not an implicit self-transition.
Only explicitly authored self-transitions draw return arrows. Preserve ordered
actions without depicting State re-entry.

The agreed next direction is to reconstruct the canonical behaviours from a new,
disposable Studio project using the GUI, rather than continuing to rearrange the
completed canonical example. The PeepOS canonical egg remains the unchanged
reference, not a project for Studio to rewrite or a second maintained example.

Develop one usable slice at a time: create Scene/machine/States and wire physical
inputs first, then flowcharts/checks, timers and cross-machine connections.
Reuse V2's palette, icons, popovers, sockets and drag-to-create interaction.
The author creates pieces and connects exits to entries; Studio composes the
underlying supported records. Named connectors are references to a chosen signal,
not a rule that matching variable names execute logic. Different endpoint kinds
must retain their distinct meanings; cross-machine wiring is not an arbitrary
State jump. Do not expose backend send/receive bookkeeping as mandatory separate
steps when one authoring gesture can create the connection safely.

The agent implements and runs headless tests; the user builds and exercises the
workflow in the app. A step requiring hand-edited project records is an unfinished
authoring workflow, not an acceptable substitute. Current first-slice status and
manual checks are in README.

## The map belongs to the author

Show all machines in a large map. Machine focus is available through the
hierarchy. Single-click selects a State; double-click behavior remains
unassigned. Do not load an arbitrary State into the emulator on double-click.

The author chooses the layout. There is no single correct arrangement. Avoid
forcing all machines into vertical columns. Automatic arrangement is an explicit
user action, not something to repeat during preview, selection or reopening.
Arrange places timer/schedule/event cards and their actions on the left and
States on the right, following the cards' right-facing outputs. A fresh canonical
working copy is initialized with that Studio-only layout; normal Open preserves
existing saved arrangements. Never write this initialization into the PeepOS example.
That order is only a sorting default, not designated or labelled sides. The author
may place cards wherever makes visual sense. Machine frames use left-drag on their
empty background/header to move the frame and its contents; edges/corners resize
with the appropriate cursor. Resizing changes only the frame, not member positions
or scale. Middle-button drag pans anywhere, including over cards and controls.
Frame dimensions are Studio metadata with Save/reopen and Undo/Redo support.
Incoming arrows can be dragged between the existing green corners of the same
destination State. This changes only Studio layout and participates in Save/reopen
and Undo/Redo. Do not allow an arrow drag to change the destination State yet;
semantic retargeting and any confirmation interaction remain a future agreement.
When either connected State moves, automatically choose the shortest route among
the destination State's existing corner approaches. This may replace a manually
chosen corner, but preserves manual bends and diamond ordering/placement. Show
the choice during dragging and save it with the State move as one undoable layout
edit. Whole-machine movement retains its internal corners; preview and selection
alone must not cause automatic rerouting.
Use the existing inspector for selection details, not duplicate selection/action
panels below the map. Arrow dragging is a layout gesture, not an instruction to
open an inspector. Keep measured sockets alive across selection/preview refreshes
so connection components and their active pointer listeners stay mounted.
Preserve the camera and user positions while backend-reported active States are
highlighted. Do not imply event-trace playback that has not been implemented.

Zoom is continuous: fade details progressively while keeping card dimensions,
socket positions, titles, connections and active-State highlights stable. Do not
restore the rejected hard switch between full cards and shrunken overview cards.
Fully faded controls must not intercept clicks or keyboard focus.

The next milestone is V2 authoring parity for the machine view, including
repositioning State cards, machine groups, timers, schedules, named-event cards,
transition diamonds, bends and Scene destination markers. Restore the familiar
wiring and editing interactions rather than redesigning them. Save/reopen and
undo/redo are part of the intended arrangement workflow, not optional polish.
This is the target, not a claim that all these controls already work.

The repositioning pass now covers those map elements using the existing V2
connection renderer. Studio-only layout edits and their Undo/Redo do not invalidate
preview or exported bytes. Semantic edits still use the backend and invalidate
preview. Graphical wiring/retargeting parity is a subsequent pass, not implemented
by the movement work. Headless tests establish persistence and semantic isolation;
the user verifies the actual GUI. Do not automatically rearrange the map or reset
or replay the emulator during layout editing.

## Repositories and reference project

- Studio: `C:\Peepshow\Peep Studio`.
- PeepOS: `C:\Peepshow\PeepOS`, located through `PEEPSHOW_FIRMWARE_ROOT`.
- `G:\PEEPSHOW` is historical archive material only. Do not import old
  monorepo or fork changes without explicit approval.
- Use the existing PeepOS-owned
  `examples\authoring\virtual_pet.peepproj` as a development reference. It is
  not a special pet API and must not become a competing Studio-maintained example.
- Editing tests use disposable copies. Do not modify the canonical source or
  change PeepOS incidentally during Studio work.

Cosmetic pet work, animated icons, age/discipline mechanics and unsupported
SEQUENCE/PROGRAM features are not part of the current GUI parity milestone.

## Working with the user

Read the repository instructions, this alignment and the relevant README
sections before proposing work. Inspect current code and read-only Git state;
historical delivery-stage descriptions do not establish what works today.
For backend integration, read the relevant contracts in the configured PeepOS
checkout. Preserve working UI and unrelated edits.

The agent programs and runs headless tests. The user verifies the desktop app.
Explicitly tell the user when a change requires restarting the GUI. Electron
main/preload changes do not hot-reload with the renderer; distinguish a full
Studio restart from renderer-only updates when handing off changes.
Do not use computer or browser automation to operate the app unless the user
explicitly changes that arrangement. Distinguish implemented code, passing
tests, user-observed GUI behavior and hardware evidence.

Keep communication direct. Explain concrete behavior and consequences instead
of introducing unexplained terms or unnecessary coordination. When an actual
cross-repository change is needed, name the exact code responsibility and why;
do not turn an editor task into an automatic handoff to another agent.

Do not execute Git state changes. At coherent checkpoints, provide exact
PowerShell commands with explicit file paths for the user to stage and commit.
Use `git diff --cached --stat` for the short summary; do not routinely ask the
user to print the entire patch. Do not push unless separately requested, and
provide the commands rather than executing them.
