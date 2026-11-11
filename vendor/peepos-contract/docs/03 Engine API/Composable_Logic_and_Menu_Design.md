# Composable logic and menu navigation

New-model decision, 2026-11-05: [[Authoring_Foundations_Contract]] supersedes decisions-before-effects and restricted helper assumptions for future explicitly versioned responses. It specifies diagram-order execution and State changes at terminals. Existing projects retain their implemented ordering until explicit migration; the menu/navigation design below is otherwise unchanged.

Decision, 2026-10-30. This supersedes the assumption that fewer machines or a
fixed text-list menu demonstrates authorability. Implementation status must be
advertised separately from this design.

## Common event responses

Ordinary machines and shared behaviors use the same editable structure:
trigger -> condition -> labelled branch -> ordered actions -> State destination.
A trigger may be a supported physical input, named event or timer; shared
behaviors retain their named-input restrictions. Each branch ends with Stay or
an explicit State. One event/State has one response, rather than duplicated
handlers for each alternative. Existing guarded routes remain compatible.

The response graph owns the transition. Callable helper flows remain reusable
action sequences under their existing restrictions. Conditions/actions use the
receiving context's bindings and ownership. The initial bounded implementation
requires decisions before effects, rejects cycles and preserves atomic rollback.
Compiler routes must never replace saved authoring graphs or drive GUI layout.

Machines represent understandable responsibilities, not a count to minimize.
Movement, round outcome and custom menu behavior may be separate when that makes
their inputs and outputs easier to follow. No requirement to combine them into
a large Player machine follows from reducing forwarding events.

## Menu as a navigation wrapper

Keep three independent concerns: navigation, presentation and authored behavior.
The wrapper tracks stable selected-item identity, pages, parent history, bounded
scrolling, directional navigation and held-input fences. Pages do not require
machines, and entries do not require States. Game-specific behavior uses ordinary
machines and the common event-response vocabulary, with explicit recipients.

Presentation uses ordinary screen-space objects: sprites, shapes, text and
animations. The menu exposes page, selection, enabled and chosen information for
bindings. An editor label is not a required on-device label. Text lists are an
optional presentation preset, never the universal representation of a menu.
Custom layouts use explicit directional neighbors; list order remains a useful
default. Presentation must not infer navigation from ambiguous sprite positions.

Menu-owned logic/objects/timers stay active while gameplay is suspended. The
existing pause/input/audio coordinator remains responsible for opening, closing,
shell interruption and coherent restoration. Opening is an explicit ordinary
action. The wrapper must not become another game executor. Custom entry activation
delivers a named event to an explicitly menu-owned ordinary machine through the
existing bounded transaction engine. Gameplay stays paused and retains its
single-writer rules; confirmed draft application still uses its declared owner.

## Dynamic content

First support a bounded authored catalog of possible entries whose availability
depends on owned/count variables. Collecting an item makes it available; consuming
the last removes it. Stable identity survives filtering and reordering. Empty
pages retain Back; activation rechecks eligibility. Selection repair chooses the
next eligible entry in catalog order, then the preceding one, without modifying
inventory or a draft. Visibility is not ownership and never grants an item.

A later typed collection binding can populate repeated entry visuals from item
records. Runtime-created identities, arbitrary lists, sorting and collection
mutation need their own admitted data contract; they are not implied by conditional
entries. Discovery must distinguish these capabilities. Do not require a new
State for each acquired object in either model.

## Acceptance and implementation order

1. One common response format for ordinary/shared machines; verify input, named
   event and timer delivery, branches, destinations, ownership and persistence.
2. Separate menu presentation from navigation, using existing screen-space
   objects; support graphic selection and explicit neighbors without text.
3. Let menu-owned machines receive item events while gameplay remains paused;
   preserve lifecycle, drafts and system-shell suspension.
4. Prove conditional inventory entries, including an empty page and disappearance
   of the selected entry. A general runtime collection API remains separate.
5. Use the same canonical dungeon to demonstrate the available facilities and
   publish a stable GUI contract only after these backend paths are tested.

Preserve V1 menus unchanged. Opt-in source versions and explicit edits introduce
new presentation/bindings. Host preview is not device qualification or Studio
usability evidence. No firmware power/peripheral policy change follows here.
