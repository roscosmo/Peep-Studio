# Peep Studio new agent alignment

Read this before planning or changing Studio. It records the user's agreed
design intent and working boundaries so a new agent does not restart settled
discussions or mistake implementation limitations for product requirements.
Use the README for current implementation status and verify the relevant code.
Update this document when the user agrees to a change in direction.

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
The storage mechanism for additional diagram layout is not yet settled. Explain
any necessary storage or history design choice before implementing it. Do not
silently substitute installation-local preferences for portable project layout.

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
- Shared return lines indicate alternatives for the applicable active State,
  not simultaneous transitions to every State.
- Selection, focus and zoom must not force the emulator into another State.

## Agreed visual language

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
- Show shared timers, schedules and named events separately beside their
  machine, rather than repeating their logic on every State. Give them distinct
  appearances; they are not extra States. Make the path from trigger through
  checks and actions to its destination or continuation readable.
- Do not add dead-end "End of response" arms to represent continued operation.
  Use the agreed return-path presentation without changing runtime semantics.

## The map belongs to the author

Show all machines in a large map. Machine focus is available through the
hierarchy. Single-click selects a State; double-click behavior remains
unassigned. Do not load an arbitrary State into the emulator on double-click.

The author chooses the layout. There is no single correct arrangement. Avoid
forcing all machines into vertical columns. Automatic arrangement is an explicit
user action, not something to repeat during preview, selection or reopening.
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

At the current checkpoint, State and machine-group movement is implemented;
several other map elements remain fixed. Existing backend layout edits also
invalidate preview. Those are current implementation limits, not desired
restrictions on diagram editing. Do not automatically reset or replay the
emulator to hide that limitation.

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
