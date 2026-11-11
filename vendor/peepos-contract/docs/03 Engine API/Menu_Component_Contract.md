# Menu component contract

Design revision: [[Composable_Logic_and_Menu_Design]] separates navigation from
ordinary object presentation and menu-owned machine behavior. The V1 list below
remains compatible; it is not the target model for every menu. Conditional catalog
entries and general runtime collections are distinct capabilities.

Current status: API112, 2026-11-04. V2 Scene-object menus are connected to installed
Scene preparation, graphics/output receipts, confirmed drafts, package inventory
and quantity text through the existing pause lifecycle. Public development export
and the authored dungeon's operator hardware checks have passed. See
[[Studio_Authored_Map_Export]] for package/operation limits and
[[Authored_Dungeon_Hardware_Acceptance]] for evidence. V1 list menus remain
preview-only; general runtime collections remain unimplemented.

Source history: API96 source/editing and negotiated host preview, 2026-10-30.
Version 1 list menus remain unchanged. Version 2 adds normal Scene-object
presentation, explicit directional neighbors, menu-owned machines/objects/timers
and named item events. General
runtime collections and unrestricted inline item actions remain unimplemented.
The implemented increments define the supported subset; the broader contract
is not a capability grant.
API99 additionally connects graphic choice appearance through `when_chosen`;
the V2 navigation and ownership model is unchanged.
API101 connects owned catalog items through `inventory_item_ref`, read-only
`inventory` entries and ordinary quantity text via `quantity_item_ref`. See
[[Inventory_and_Pickup_Contract]] for collection, persistence and reset semantics.
This is a bounded predefined catalog, not general runtime collections. It adds
no navigation States, compulsory text labels or implicit item-consumption action.
API103 allows `inventory.compare` inside entry visibility/enabled predicates and
legacy opening conditions, including their Boolean combinations. These conditions
read actual accepted counts; see [[Inventory_and_Pickup_Contract]]. Ordinary
response/flow decisions use the same leaf, without menu navigation forwarding.
Existing execution scopes and the authored Equipment State machine remain the
working lifecycle reference; neither is silently converted.

Historical device checkpoint, 2026-10-31: the public menu source first gained a private
MNV1 navigation encoder and a portable firmware navigator, described below.
Both current dungeon rooms pass source-to-native navigation parity tests. This
did **not yet** connect installed Scene preparation, graphics or the modal owner.
Those connections are now complete for the public device subset above. Technical
integration records below retain their checkpoint dates; they are not current
blanket export restrictions.

This refines the menu portion of [[Authorable_Dungeon_Design]]. Authorities remain
[[Authority_and_Invariants]], [[Game_Authoring_API_Contract]] and
[[Input_Focus_API_Contract]]. Platform retains system controls, peripheral owners,
input classification and sleep policy. No new Scene type, general game executor
or package-controlled power policy is introduced.

## Purpose and ownership

A Menu is a first-class Scene component, usable in map and non-map Scenes.
Authors describe pages, entries, value bindings, presentation and consequences.
The engine supplies selection, navigation, submenu history, bounded scrolling,
input takeover and lifecycle. Adding an item normally adds data, not a State
containing copies of initialization, navigation, Confirm and Cancel handlers.

Ordinary State-based menus, including the canonical pet, remain supported.
Choosing a Menu component is explicit; existing machines are not converted on
load. Custom State logic remains useful for genuinely different behavior.

| Responsibility | Owner |
| --- | --- |
| Source model, validation, deterministic navigation, compilation, preview, runtime admission and discovery | PeepOS |
| Page/item editing, placement, binding pickers, selection-based tracing and understandable diagnostics | Studio |
| Content, ordering, enabled/visible conditions, values, activation actions and commit rules | Game author |
| Physical input, system overrides, peripheral work and power decisions | Platform |

The component's behavior must remain inspectable: current page, selected entry,
parent history, conditions, draft values and action destinations. Inspectable
does not require generated navigation States/events to become editable source.

## Private device navigation integration (MNV1)

Lifecycle connection, 2026-11-02: `PS_HW6_MenuController_Bind` attaches a
Scene-owned controller participant to the existing `PS_HW6_MachineModal`
coordinator. After input/audio/display stops and scope preparation, Open
samples accepted variables/inventory into private navigation. Graphical
projection runs after the host's selector finalization and before snapshot
submission; it applies page/entry eligibility and chosen/selected/disabled
appearance to private objects. The component owns those appearance properties;
competing machine writers or State overrides are refused. Quantity projection
now has a concrete `PS_HW6_MenuController_BindInventory` adapter: it associates
the independently admitted package owner with BQT1 text records, samples counts
into a value-only presentation snapshot and uses the ordinary text renderer.
Missing/mismatched catalog data refuses; it does not invent zero quantities.
The callback-based binding remains available for existing native callers.

Confirm validates every staged value against the declared gameplay variable
owner and range before writing any draft to the private bank. Cancel does not
write drafts. Once output receipts and all candidate borrowers retire, the
coordinator validates the participant sequence/activation/token, commits the
bank and navigation on the same Runtime turn, then reopens audio/time/input.
Failed output and stale completion cannot publish drafts or navigation.
Cancellation retains candidate storage until borrowers retire. Whole-package
suspension does not reset the committed navigation state.

Native tests execute this through the actual coordinator, scope transition,
presentation and playback implementations, including zero ordinary menu
machines, graphical inversion, confirm/cancel, invalid draft values, stale
controller tokens, failed output and cancellation with outstanding borrowers.
Owner replies are controlled test doubles, not hardware evidence. SCP1 decoding
still sets no component association and retains its existing validation.

The Scene component reservation now includes both the decoded/controller region
and its stationary lifecycle binding. Modal/scope records also contain their
participant association, so their native sizes increased; all budgets must use
the shared target planner, never old byte totals or old inspection receipts.

**This is a native lifecycle connection, not completed installed export.** The
installed loader still needs to admit/associate MNC1 with its Scene/inventory
tables and attach this binding. Focused menu navigation input, page fencing,
navigation SFX and the installed inventory owner/quantity adapter call sites must be wired
before the canonical dungeon is executable. Public export remains disabled;
do not tell Studio or users that the new authored dungeon is flash-ready.

Inventory owner/quantity implementation details and the remaining installed
container/preparation connections are recorded in
[Inventory and pickups](Inventory_and_Pickup_Contract.md#private-device-count-owner-and-quantity-transport-2026-11-02).
Receipt compatibility is revision 4 for the larger copied presentation banks and
controller binding. Planning must measure current structures, including empty
inventory Scenes; old numeric byte totals are historical evidence only.

Integration update, 2026-11-02: `menu_component_wire.compile_component` now
encodes an MNC1 binary descriptor containing MNV1 navigation, exact compiled
table counts, scope masks, input operations, draft bindings, entry predicates,
inventory references, graphical bindings/overrides and navigation cue. State
indices and instance count must also come from the enclosing compiled Scene;
they are not guessed from authored order. The native decoder checks ranges,
canonical contiguous sections, predicate stack bounds, navigation topology,
receiver membership, duplicate bindings and reserved fields. Counts are not
source identity; enclosing admission must associate the same verified tables.

MNC1 has a 64-byte little-endian header (`<4sHHI8HQ8HIII>`): magic/version/header
size/total size; machine, event, State, variable, object, inventory, cue and
instance counts; menu-object mask; menu-machine mask, apply owner, navigation
cue, hide-world flag, input/draft/entry/binding counts; navigation byte length,
predicate token count and reserved zero. Contiguous sections are four-byte
input records, u16 draft variable indices, 16-byte entry records, 32-byte object
bindings, eight-byte predicate tokens, then MNV1. Each entry names its inventory
item (or NONE) and two bounded postfix predicates. Predicates support constants,
machine-State, variable and inventory comparisons, Not/All/Any. Each graphical
binding includes its object/page/entry/quantity references and chosen, selected,
disabled overrides in that order. Absent optional indices are 65535.

Installed list update, 2026-11-10: the private scoped encoder accepts the existing
V2 list source without changing the project. It creates ordinary UI text and
rectangle objects plus MNC1 **wire version 2**; object menus retain wire version 1.
The authored menu version remains 2. Public readiness/export are not promoted by
this transport connection; see [[Combat_Hardware_Readiness_Audit]].

In wire version 2, header offset 60 is the list-section length, exactly
`16 + 2 * binding_count`. This section follows the bindings and precedes predicate
tokens. Its first eight little-endian u16 values are x, y, width, height, row
height, visible row count, zero, zero. Then one u16 role per binding: 1 panel,
2 title, 3 scroll-up, 4 scroll-down, 5 selected-row rectangle, 6 label, 7 chosen
marker, 8 disabled marker. Page roles have no entry. Entry roles reference their
own page's global entry. Every page requires roles 1–4; every entry requires
5/6/8, and choices additionally require 7. Duplicate or missing roles refuse.
Quantity references and per-binding overrides must be absent in this generated
layout. Scene admission checks matching UI object kinds, geometry and text style.

The existing modal controller projects candidate visibility, inversion and row
position through the existing Display pipeline. It retains the old receipt,
draft-owner, audio and input-focus rules; rejected output preserves live selection
and presentation. Native tests compare all three combat pages pixel-for-pixel with
the current preview layout, including hidden/disabled entries and scrolling.
The existing list renderer exposes counts in its snapshot but draws item labels,
not numeric quantity glyphs. This device path deliberately matches that behavior;
object-menu quantity text remains supported separately.

Generated objects count toward the existing 64-object Scene limit (the combat
Scene uses 45, including 35 list objects). Over-capacity and exhausted overlay
z-order report `MENU_LIST_DEVICE_UNAVAILABLE` at the authored menu path. No source
objects, bindings or machines are added to the saved project. Complete combat
inspection, cold loading, receipt reload and Cortex-M33 preparation now pass.
Receipt compatibility is **9** because decoded menu storage gains two pointers;
older receipts require reinstall rather than reuse of stale storage budgets.
Full combat replay, public terminal export and hardware qualification remain
separate completion work.

`PS_MenuComponent_Prepare/Resolve` keeps live navigation separate from its
candidate and rejects wrong activation/token completions. Open samples drafts
from the accepted snapshot. Failed publication must resolve with rejection;
Confirm/Cancel remain intents, not direct writes to gameplay or input ownership.
Its scratch availability may change on a refused preparation; live navigation
does not. Native tests exercise both canonical descriptors, malformed transport,
predicate parity, input mapping, candidate rollback and stale completion.

The shared Scene planner now appends a separate component region after the
existing modal region for MNC1, with exact-fit/refusal and two-Scene coexistence
tests. Ordinary and SCP1 layouts retain their prior byte totals. The format tag
selects sizing only: it does not bypass semantic admission. Runtime preparation
zeros this separately planned region along with other fresh Scene storage.

Installed activation now uses the component association below and the admitted
package inventory. Legacy SCP1 remains distinct from MNC1; public export follows
the V2 object-menu subset in [[Studio_Authored_Map_Export]].
The lifecycle connection described above now supplies graphical projection,
confirm-owner writes and receipt-coupled navigation commits. The new native
`PS_ExecutionScopes_DecodeComponent` associates MNC1 only from the selected
Scene's retained metadata span, derives Scene table counts independently, checks
draft ownership and rejects competing authored close handlers. The inventory
count must come from an admitted package catalog, not the MNC1 header. Component
instance membership is gameplay-owned; the legacy SCP1 input lookup explicitly
refuses component descriptors rather than interpreting operation codes as events.

Focused component input now enters the existing modal candidate/publisher path.
Unmapped controls are consumed, stale activations refuse, and controls during a
handoff cannot reach gameplay. Selection and graphical overrides remain private
until the matching output receipt and borrower retirement. The UPDATE operation
preserves menu focus, gameplay suspension and current world visibility, without
restarting States, advancing gameplay time or stopping menu audio. Confirm applies
the staged draft through the declared owner; root Back cancels. Named entry
events are queued on the candidate for ordinary execution after publication,
never run synchronously by the controller. Open/close timing records are not
reclassified as navigation records. Navigation cue playback remains unconnected.

Native lifecycle tests now use the exact Scene metadata association and exercise
focused navigation, receipt-delayed graphics/drafts, confirm/cancel, stale and
unmapped controls, plus cancellation while presentation still borrows the candidate.
These use controlled owner completions, not actual device input/display work.

Installed host/inspection callers now use admitted package inventory and connect
quantity projection to the ordinary text planner/renderer. Catalog/count ownership,
collection, restart and quantity transport are connected. No zero-count substitute
is permitted. The native tests above establish controlled lifecycle semantics;
the later public export and operator checks establish the reference's device path.

Integration update, 2026-11-01: `menu_device_bindings.bind_menu` now resolves the
component against caller-supplied compiled Scene/package identity tables. This
compiler intermediate includes input operations, scope masks, apply owner, draft
variable indices, inventory references, object/page/entry bindings, appearance
overrides and the navigation cue. Tests permute identity tables for both canonical
rooms and verify that source is unchanged and missing/duplicate bindings refuse.
Predicates are preserved as source expressions at this stage; this is not yet a
complete binary descriptor or an installed execution path. No export grant changes.
The canonical component has zero menu-owned machines, which is valid authored
source. The old SCP1 runtime requires a nonempty menu-machine mask; the new
component connection must explicitly support this case, without generating a
dummy authored machine or weakening validation for existing SCP1 records.

`menu_navigation_wire.compile_navigation` validates the actual public menu source
and encodes its page, entry and draft identities without rewriting the saved
project or inventing author-visible navigation machines. Named entry events use
the exact enclosing compiled Scene machine/event tables; a missing receiver is
an error with the authored page/entry path. Returned source identity tables are
for the enclosing component's bindings and diagnostics, not runtime strings.

`PS_MenuNavigation_Decode/Open/Step` implements the bounded navigation in C. It
supports remembered page cursors, hierarchical Back, explicit directional
neighbors, linear/wrapping selection, scroll position, choice staging, choice
results, named event intents and an empty page. Conditions and inventory counts
are evaluated by the enclosing transaction into one availability byte per entry
(bit 0 visible, bit 1 enabled). Hidden entries do not occupy rows; disabled
entries can remain visible but cannot be selected. Loss of eligibility repairs
selection using the same next-then-previous rule as host preview.

Navigation does not own gameplay variables, input queues, timers, audio, display
or power. Open copies already-validated initial draft values. Step receives a
committed state and writes a separate caller-owned candidate. Refusals preserve
both outputs and the committed state; overlapping input/output storage is
refused. No heap allocation or recursion is introduced. A navigation state is
216 bytes; the MNC1 Scene reservation above includes both copies, its decoded
view and availability scratch. Format maxima are 32 pages, 256 entries total, 64 per page,
16 drafts and hierarchy depth 8. These bounds do not establish that an entire
Scene fits the device memory budget.

Step returns intents rather than executing their consequences:

- Confirm/Cancel must go through the existing bounded modal lifecycle. Confirm
  must apply drafts through the declared gameplay owner before input resumes.
- Named events must enter the existing ordered, bounded transaction queue.
- A changed page requires the existing held-input handoff fence. It does not
  resume gameplay or restart the menu's paused clocks.
- `selection_changed` describes navigation after eligibility has settled, for
  navigation feedback. It is **not** proof that presentation is unchanged:
  availability, quantities and appearance may change independently. Publication
  must compare/admit the complete candidate presentation.

The little-endian MNV1 header is ten u32 words: magic `MNV1`, version 1, total
bytes, page count, entry count, draft count, root page, wrap, visible rows and
reserved zero. Contiguous tables follow:

- Page: eight u16 fields: first entry, count, initial local entry, initial draft,
  flags (stage-on-navigation=1, explicit neighbors=2), choice result
  (stay=0/back=1/confirm=2), parent page and reserved zero.
- Entry: kind/operand u16, value i32, four local neighbor indices u16 in
  Left/Right/Up/Down order, machine/event u16. Kinds are inventory=0, submenu=1,
  choice=2, confirm=3, cancel=4, named event=5. Operand is a page or draft index
  for submenu/choice. Unused indices are `0xffff`; other unused values are zero.
- Draft: minimum/maximum i32 from the declared variable (Boolean is 0..1).

Native decode validates exact size, reserved fields, contiguous ranges, unique
parentage, root reachability, bounded depth, draft values and local neighbors.
The immutable bytes remain borrowed for the navigator's lifetime. MNV1 is only
the navigation portion; it is **not** a new installable egg chunk or a complete
Menu component descriptor. Predicates, object bindings, quantity text, input and
scope ownership still require their compiled associations and static admission.

Validation: `test_menu_navigation_device` compiles the actual C implementation
with warnings as errors, runs both current canonical room menus against host
`MenuSession`, and compares 400 deterministic mixed operations. Tests also cover
eight-level/empty navigation, dynamic eligibility, draft staging, named-event
indices, malformed/truncated transport and unchanged state on refusal. The
Cortex-M33 compile emits static per-function stack-usage records; each is at most
256 bytes in that check. This is not a Runtime stack peak or hardware measurement.

Next device connections are installed component transport/preparation, evaluated
availability and graphics, input/modal lifecycle binding, and inventory/pickup
state. The complete source export also still needs camera/interaction and other
currently refused source paths. Keep these limitations visible until the same
authored dungeon can be installed and tested; do not substitute the historical
State-based menu or omit unsupported source to produce a test egg.

## Implemented V2 navigation wrapper, API96

Schema: `schemas/authoring/menu-component-v2.schema.json`. Discovery reports
`menu_component.source_versions`, `schemas_by_version` and `navigation_wrapper`.
Use the existing public `scene.menu.set` and page/entry commands. The saved source
remains V2; private validation adapters never rewrite it as V1.

### Individual object connections, API100

Discover `menu_component.object_editing`, including its command schema. These
public edits operate on an existing V2 menu and validate atomically with the rest
of the submitted command batch:

| Command | Fields beyond `kind`, `scene_id` | Meaning |
| --- | --- | --- |
| `scene.menu.scope.set` | `scope: {machines: [...], objects: [...]}` | Explicitly replace menu ownership lists; preserve presentation and navigation |
| `scene.menu.binding.upsert` | `binding: {object_ref, page_ref, entry_ref?, when_chosen?, when_selected?, when_disabled?}` | Add or replace one complete binding, identified by object; retain its position on replacement |
| `scene.menu.binding.remove` | `object_ref` | Remove only that object's navigation appearance binding |

Binding edits require `presentation.kind: objects`; they do not convert a list,
create objects or assign ownership. Use ordinary `object.add`/placement commands,
declare menu ownership, then connect the object to its page/item. Creation and
connection may share one atomic batch. Writer ownership, screen coordinates,
existing pages/items and appearance rules retain their normal validation.

Removing a binding keeps its object and menu ownership: it becomes ordinary
menu-wide presentation, with authored visibility, rather than page/item-specific
presentation. To remove the graphic, remove its binding and scope membership and
delete the object explicitly in one batch. Dangling references are refused; no
silent cleanup is performed. Undo/redo and save/reopen preserve these edits.
These commands leave entry order, drafts, inputs and unrelated bindings alone.
Use `scene.menu.set` only when an intentional complete component replacement or
version/presentation conversion is needed. Device support is unchanged.

### V2 source and execution semantics

- `scope: {machines: [...], objects: [...]}` explicitly declares menu ownership.
  These objects must be screen-space. Object/effect writers must belong to the
  same scope as their objects; the draft apply owner remains gameplay-owned.
  Relative timers inherit the receiving machine's scope.
- `presentation: {kind: "objects", bindings: [...]}` delegates drawing to normal
  objects. Each binding names `object_ref`, `page_ref` and optional `entry_ref`.
  Optional `when_chosen`, `when_selected` and `when_disabled` override `visible`,
  `inverted`, `x` or `y`, in that order over the ordinary object's appearance.
  `when_chosen` requires a choice entry: its value matches the current menu draft,
  not necessarily the applied gameplay value. Moving the cursor does not choose
  an item unless the page explicitly uses `stage_on_navigation`. A disabled
  choice may still match the draft; disabling or hiding it does not change that
  value. Page/entry absence hides the object regardless of appearance overrides.
  Normal
  object assets, animation, effects and text retain their existing semantics.
  Entry labels identify editor items; this renderer never prints those labels.
  The V1 list presentation remains an optional V2 presentation as well.
- Optional page `neighbors` maps an entry to `left/right/up/down` entry identities
  on the same page. With this field present, a missing, disabled or hidden
  neighbor means stay; without it, list-order navigation applies. No geometry
  inference or mandatory text layout is introduced.
- An `event` entry names `machine_ref` and `event_ref`. Activation dispatches to
  that menu-owned ordinary machine using the existing transaction executor.
  Author its handler as event -> decision -> actions -> State/Stay, just like
  gameplay. An entry is not a second action language. Menu-owned handlers may
  request `menu.close` with `disposition: confirm|cancel` subject to existing
  root-dispatch lifecycle restrictions; it cannot be mixed with other effects.
- Existing choice drafts, Confirm/Cancel, hierarchy, focus fences and shell
  interruption use the existing pause coordinator. Gameplay timers freeze;
  menu-owned timers continue. No Scene reload occurs on ordinary close.

Conditional catalogs support acquired/consumed items through existing
`visible_when`/`enabled_when` variable conditions. Selection uses stable identity;
if the selected item disappears it repairs forward in catalog order, then
backward. Empty pages still allow Back. This is a bounded catalog of possible
entries, not an arbitrary runtime inventory collection or repeated-item template.
Discovery explicitly reports `runtime_collections: false`.

The canonical dungeon uses normal text objects on the Pause root and sword/shield
graphics on Equipment. A small square tracks cursor focus; an underline marks the
pending choice. Confirm applies it through Player; Cancel discards it. Both are
ordinary placed shapes with bindings, not generated menu logic. Discover
`navigation_wrapper.appearance_overrides`, `appearance_order`, `chosen_value`
and `chosen_requires` before offering these controls.
Public-operation tests separately construct menu-owned
item behavior, timers, conditional disappearance and empty-page exit. Neither
backend proof claims that Studio exposes these facilities usefully yet.

## Public source model

These are the full contract's required concepts. The narrower accepted version 1
fields and commands are listed under **Implemented source/editing increment**
below. Do not infer support for the remaining concepts or create a private
Studio-only menu schema.

| Element | Required authored information |
| --- | --- |
| Menu | Stable identity, root page, lifecycle mode, input map, presentation binding, root Back policy, draft/apply bindings |
| Page | Stable identity, title, ordered entries, initial-selection rule, choice-page policy, presentation overrides |
| Entry | Stable identity, label, entry kind, visible/enabled conditions, optional disabled explanation, kind-specific binding |
| Selection binding | Typed draft value, initial read source, explicit entry/value mapping and declared apply owner |
| Presentation | Screen-space bounds, text/style assets, selected/disabled appearance, visible rows and scroll policy |

Identity is independent of label, list index and layout position. Reordering or
renaming an entry must preserve its bindings. A selected entry and an equipped
value are different concepts; value mappings use named choices or typed values,
not implicit row numbers.

Initial entry kinds:

- **Submenu:** enter a named child page.
- **Choice:** select a declared value into a menu-owned draft binding. Selection
  remains on the page by default; an explicit return-to-parent option may follow
  a successful choice. It never confirms gameplay changes implicitly.
- **Action:** invoke a declared, bounded action sequence or supported callable
  flow. It can also request a supported terminal operation such as Confirm and
  close or Cancel and close, subject to the lifecycle rules below.

A Boolean setting can use a two-choice page. Sliders, free-form text entry,
unbounded generated inventory lists, runtime page spawning and arbitrary script
callbacks are deferred. The source must allow later versioned extensions without
changing existing entry semantics.

Conditions use existing typed, side-effect-free predicates. They must not access
hardware or perform storage IO. Labels use supported bounded text facilities;
dynamic sigils must declare their value dependencies and maximum rendering needs.

## Hierarchy and navigation

The initial page structure is a rooted tree within one Menu. Every non-root page
has one parent submenu entry. Page cycles, missing destinations and unreachable
pages are validation errors. Reusing one page under multiple parents is deferred;
authors can explicitly copy a page with new identities. A submenu is neither a
new Scene nor a second modal menu.

Runtime retains a bounded path of page identities with the selected entry and
scroll position for each visited page. Entering a submenu pushes one level; Back
pops one level. The parent selection/scroll position is restored, subject to
current visibility and enabled conditions. Sibling changes and returning to a
previously visited child retain that child's selection for the current session.

A successful root close ends the navigation session. The next open starts at the
root and initializes selections from the declared bindings/defaults. Persistence
across separate opens or Scenes is not implicit. Shell interruption is suspension
of the same session, so it preserves page history, drafts and scroll positions.

Default controls are package-level mappings:

| Logical menu action | Default HW6 package mapping | Meaning |
| --- | --- | --- |
| Previous | Up or Left | Previous selectable visible entry |
| Next | Down or Right | Next selectable visible entry |
| Activate | A | Perform the selected entry's operation |
| Back | B | Parent page; at root apply the declared close policy |

These are component defaults, not new universal Platform meanings. Authors may
change supported mappings. Platform-reserved controls retain precedence.

Selection clamps at list ends by default; optional wrap is explicit. Disabled
entries remain visible with their disabled appearance but are skipped by default
navigation. Hidden entries take no layout space and cannot be activated. Entry
conditions and draft mappings are evaluated on opening/entering a page and after
relevant accepted transactions, including declared Live Overlay dependencies.
They must not require a periodic polling loop.

If a selected entry becomes unavailable, choose the next selectable entry in
authored order, then the preceding one if there is no next entry. If none exists,
selection is empty. An empty page still permits Back; Activate is a no-op. A bound
initial value with no available entry uses this deterministic selection fallback
without silently changing the bound value. Invalid references/types are errors,
not unavailable-entry fallbacks.

Scrolling keeps the selected entry visible and preserves the page's scroll
position where possible. The initial implementation uses bounded list rows and
instant scroll changes. Smooth scrolling, grids and animated transitions require
separate presentation/power qualification.

Activate rechecks the entry against the current transaction, rather than trusting
a stale rendered row. One accepted Activate performs at most one entry operation.
Navigation repeat may use supported Platform-classified repeat events. Activate,
Back, opening and closing do not repeat by default. A held Activate must not open
a submenu and then activate its first entry; page changes fence further activation
until the relevant control has been released. Focus changes retain the stronger
existing generation/snapshot quarantine rules.

## Selection, actions and confirmed changes

Browsing, choosing a value, navigating Back and applying gameplay changes are
separate operations. By default, moving selection changes only selection.
Activating a Choice updates its draft; ordinary Back keeps drafts while returning
to the parent.
Opening a weapon page may highlight the equipped weapon without applying it.

A choice page may explicitly select **stage on navigation** for a direct picker:
its choice entries map to one draft binding, and accepted navigation also stages
the selected value. Initial-selection fallback and layout/condition-driven repair
do not write the draft. Activating the selected choice stages its value and then
performs the page's declared operation: stay, return to parent, or Confirm and
close. These are bounded component operations with one terminal result, not a
grant to embed lifecycle requests in arbitrary action lists. This supports the
existing Equipment interaction (arrows select, A confirms, B cancels) with two or
many entries. The default hierarchical browser remains highlight then Activate.

On open, after accepted gameplay work settles, snapshot each declared gameplay
value into its typed menu draft before publishing menu focus. A session has one
draft set shared across its pages, so Weapon and Armour can be
edited independently before one explicit Confirm. Navigation does not copy draft
values between pages or discard them. Root Back defaults to **Cancel and close**.
An explicit **Confirm and close** entry applies the draft. Labels such as Resume
do not determine disposition; an author must choose the close operation.
Confirm and close always closes the entire Menu session, even when invoked from
a child page; return to parent changes only the navigation level.

Cancellation discards uncommitted drafts and leaves gameplay values unchanged.
It cannot undo already executed sounds or explicitly authored immediate actions.
Keep such actions distinct from staged choices in both source and UI. The first
slice stages gameplay changes; ordinary immediate actions are restricted to their
existing permitted scope. Arbitrary immediate writes into paused gameplay are not
introduced by the Menu component.

Confirm submits the complete typed draft set to its declared gameplay apply owner.
Use one apply owner for the initial slice, allowing multiple fields under that
owner. That owner validates and applies all changes atomically before gameplay
controls resume. Failure applies none, preserves the menu/drafts, exposes the
reason and permits retry or Cancel. Do not resolve multi-owner inventory updates
by silently weakening single-writer ownership; they require later explicit support.

Apply does not consume a game turn, reload a Scene, re-enter a gameplay State or
restart timers. If a game wants a cost or another consequence, it must author an
explicit supported operation; the component does not infer one from a selection.
Live Overlay additionally requires the apply owner to revalidate against current
gameplay data so a stale draft cannot overwrite intervening changes unnoticed.

Ordinary activation actions use the existing supported action/flow restrictions.
There are no new nested calls, loops, waits or unrestricted cross-scope effects.
An action targeting a machine or behavior instance names the actual recipient and
input. Menu navigation and close operations are component operations, not synthetic
messages authors have to forward between machines.

Terminal lifecycle requests are not ordinary queued events. A page transition or
terminal operation must not be buried in a potentially recursive activation chain.
Define one explicit terminal result per activation; contradictory terminals and
unsupported action/lifecycle combinations are rejected. The lifecycle adapter
must settle accepted work at a safe transaction boundary. Compilation must not
pretend the existing root-only `menu.open`/`menu.close` restriction already supports
arbitrary component action chains. For the first slice, Confirm/Cancel close are
dedicated terminal operations. Scene exit/restart from an open component menu
remains unavailable until its explicit cleanup path is connected and tested.

## Integration with the existing pause system

One Menu component session owns the package's active in-game menu focus at a
time. The initial implementation is **Pause Menu**. **Live Overlay** is an explicit
future mode in the model and must remain undiscoverable as executable until
qualified. Non-map Pause Menus use the same lifecycle with screen-space content;
the world-visibility policy is simply inapplicable when there is no map world.

| Operation | Lifecycle requirement |
| --- | --- |
| Open root | Validate/admit the menu, fence gameplay input, settle/cancel accepted work, stop gameplay audio, suspend gameplay scopes, initialize drafts from settled values and prepare coherent menu presentation |
| Commit open | Publish the menu and commit menu input ownership with a fresh focus generation; failures before this preserve/restore a coherent gameplay view and focus |
| Navigate submenu | Update navigation state and menu presentation only; keep the same gameplay suspension and menu focus session |
| Confirm root close | Fence menu input, settle work, perform the declared atomic apply once, restore presentation and resume gameplay only after required receipts |
| Cancel root close | Fence menu input, settle work, discard drafts, restore presentation and resume gameplay only after required receipts |
| Enter system shell | Suspend the package using existing system ownership; retain the menu session and resolve any in-flight lifecycle operation coherently |
| Resume from shell | Restore the same committed menu page, draft, selection and focus, or the coherent pre-transition state chosen by cancellation; do not automatically resume gameplay |

The component reuses `execution_scopes`, not a second independent pause flag.
Gameplay machines/instances, relative timers and gameplay presentation timelines
retain state and remaining duration. Menu logic, relative time, visuals and audio
continue. Gameplay audio stops on opening and is not replayed on return. System
time continues; wall-clock schedules retain their explicit reconciliation policy,
without an unbounded catch-up queue.

Full-screen Pause Menu hides the world by default. Authors can retain a visible
frozen world. World/layer/actor visibility and collision stay independent, and
closing restores the previously committed visibility configuration. Covering the
world with a white panel is not sufficient to suppress its visual reads/work.

Opening once and navigating three levels must suspend gameplay once. Returning
from a submenu must not resume gameplay, stop/restart the gameplay clocks, replay
entry handlers, reconstruct the Scene or repeatedly execute the equipment apply.
Submenu hierarchy does not imply hierarchical game State-machine support.

Input generations and held-input snapshots remain authoritative. Opening input
must not activate an entry; closing input must not reach the player; queued inputs
from the old focus are not replayed. Unmapped normal inputs are consumed while the
menu owns focus. System-reserved controls are always routed by Platform policy.

All transitions remain bounded and receipt-driven. No wait for an entire clip,
unbounded polling, hidden retries or manual per-machine disable list. A failed
open leaves gameplay usable. A failed close before apply keeps a usable menu and
draft. If apply has committed but restoration fails, retain the committed result
and completion identity: do not reapply on retry or claim Cancel can undo it.
Use existing bounded recovery/system escape if coherent presentation cannot be
restored. Input ownership must never be stranded by an error.

## Presentation and Studio behavior

Menu pages and entries appear under their Scene Menu component. Actors, maps and
gameplay machines remain linked through explicit bindings, not moved under an
artificial menu-owned object tree. Pages are screen-space presentations, with
ordinary supported text/icon assets, selection indicators and disabled styles.

The normal editing surface should expose the entry list/page hierarchy, value
bindings and activation actions. Shared navigation rules are configured once.
An author should not see duplicated A/B or initialization handlers under every
selected item, or need a graph of generated navigation events to add a submenu.

Selecting an activation or apply binding can reveal its actual receiver, guards
and actions in the usual logic workspace. Keep those temporary delivery links
separate from page navigation. Preview should report current page, selected entry,
draft versus committed values, active lifecycle stage and failure, including the
reason an entry cannot activate. This is inspectability of one component, not a
new special-purpose game debugger.

Canonical pet State menus remain editable as authored. Conversion to a Menu
component is explicit, reversible and must report unsupported custom behavior;
no silent approximation or deletion. Sharing a menu definition/preset later is
separate from complete object-prefab composition and must not block the base model.

## Bounded resources and capability boundaries

The backend must admit maximum page count, total/per-page entry count, hierarchy
depth, draft fields, text length, visible rows, condition work and action/queue
cost against a target profile. Navigation history and draft storage are planned
explicitly with deterministic initialization, no heap or recursive traversal.
Actual target limits must be measured and published; this design assigns no
invented hardware capacities. Exceeding any limit rejects with an authored path
and the required/available quantities, never truncates a menu.

Hidden/offscreen rows need not be rasterized but still count toward admitted
source/navigation budgets. Dependency evaluation is bounded; changing an entry
must not require a wake loop merely to redraw an unchanged menu. Platform decides
whether the settled menu can sleep. Animated menus require separate resource and
power measurements, not an automatic REALTIME requirement for all menus.

Discovery must distinguish schema/read/write/undo support, hierarchical navigation,
choice drafts/apply, supported action kinds, scoped preview adapter requirements,
runtime and device export. A readable source must preserve unsupported content
and report limitations; it must not become falsely executable because scopes
already exist. Diagnostics must locate menu/page/entry/binding rather than expose
generated bridge IDs. No API capability or firmware support is enabled by this doc.

Existing foundation: `execution_scopes` describes gameplay/menu membership;
preview adapter v1 negotiates input generations, held snapshots and external audio
receipts. Current authored lifecycle operations are sole actions in deterministic
ordinary-machine root routes, and confirmed application is a restricted gameplay
receiver. The component preview now uses those same lifecycle facilities with
component-owned navigation and typed variable application. The historical
installed Equipment State-machine menu is not the qualification evidence for the
component. The later public object-menu hardware run is recorded separately in
[[Authored_Dungeon_Hardware_Acceptance]].
The optional navigation sound uses the existing menu audio owner and stop receipts.

## Implemented source/editing and host preview increment

Version 2 Scenes accept one optional `menu_component` record, validated by
`schemas/authoring/menu-component-v1.schema.json` and the public project's semantic
validator. The Scene schema version remains 2; the component has its own
`version: 1`. Map and non-map Scenes use the same record.

Fresh `service.hello.menu_component` and per-Scene `menu_component` capabilities
advertise `status: host_preview_opt_in`, editing/persistence/undo support and
`preview_adapter.version: 1`. The adapter advertises `host_preview: true` with
`reset_option: {scope_host: {version: 1}}`; the top-level `host_preview: false`
means the legacy preview without that negotiation is still refused. Current
discovery additionally advertises the public map `device_subset`, runtime/export
support and whole-project readiness requirements. Loaded-project readiness checks each Scene, including
presentation fit, rather than granting support merely because it saves.
Unsupported forms retain precise preview/device readiness diagnostics. A client must not execute the remaining game
while silently ignoring its Menu. Existing projects without the field retain
their existing behavior and capabilities.

All commands use `project.apply_commands`, its current project revision and the
ordinary save/undo/redo operations. They carry `kind`, `scene_id` and optional
`command_id`, plus the following fields:

| Command | Fields | Meaning |
| --- | --- | --- |
| `scene.menu.set` | `menu` | Create or explicitly replace the entire component |
| `scene.menu.clear` | none | Explicitly remove the component |
| `scene.menu.page.upsert` | `page` | Add a page or replace it at its existing index by `page_id` |
| `scene.menu.page.remove` | `page_id` | Remove a page; references must also be removed in the same edit |
| `scene.menu.entry.upsert` | `page_id`, `entry` | Add or replace an entry by its page-local `entry_id` |
| `scene.menu.entry.remove` | `page_id`, `entry_id` | Remove an entry |
| `scene.menu.entry.move` | `page_id`, `entry_id`, `before_entry` | Reorder within a page; null means end |

Upsert replaces the whole identified record, not selected fields. Commands in one
edit validate as one transaction. Add a child page and its referring entry
together; remove both together. Invalid edits preserve source and revision.
Labels and ordering can change without changing identity. No navigation machine,
event forwarding route or per-item State is added to authored source.

The minimal component below assumes existing Scene input actions `up`, `down`,
`activate` and `back`. These are action identities, not raw hardware pin names.
The same action may open the menu in gameplay and serve as Back in menu focus.
Within menu focus, one logical source cannot map to competing operations, even
through different action IDs.

API94 adds an explicit game-side action: `{"kind":"menu.open","menu_ref":"pause"}`.
Place it on an ordinary machine's root input route, for example Playing/B. It is
the sole action of a deterministic route without State/Scene change; flow and
queued-event opening remain unavailable. The target is this Scene's component,
and visibility comes from its `hide_world`. Source and preview trace expose the
actual opening route.

For this form omit `open` from the component. Absence invents no opener: an
unconnected component is an editable draft. The older `open` input/condition
binding stays compatible, but mixing it with explicit Open Menu actions is
rejected. Discovery's `opening` record exposes both forms. Confirm may use an
existing gameplay machine's exclusive variable ownership; no dummy owner is needed.

```json
{
  "version": 1,
  "menu_id": "pause",
  "mode": "pause",
  "root_page": "root",
  "input_map": {
    "previous": ["up"], "next": ["down"],
    "activate": ["activate"], "back": ["back"]
  },
  "hide_world": true,
  "wrap": false,
  "root_back": "cancel",
  "presentation": {
    "x": 0, "y": 0, "width": 128, "height": 80,
    "row_height": 16, "visible_rows": 4,
    "font_id": "peepshow.system.8x8.basic.v1"
  },
  "drafts": [],
  "pages": [{
    "page_id": "root", "title": "Pause",
    "entries": [{"entry_id": "resume", "label": "Resume",
                 "kind": "action", "operation": "cancel"}]
  }]
}
```

Accepted configuration:

- `open.when`, `visible_when` and `enabled_when` accept Boolean constants or the
  bounded machine-State/scoped-variable predicates used by presentation
  selectors (`all`, `any`, `not`, typed comparisons). World operands and draft
  predicates are not supported. Preview evaluates these against current gameplay
  state and variables. A false opening condition leaves ordinary gameplay input
  handling available, such as B restarting after loss.
- A submenu entry supplies `page_ref`. Every non-root page has exactly one
  referring entry; cycles and unreachable pages are invalid. Empty pages remain
  representable and retain Back in preview even without a selectable item.
- A choice supplies `draft_ref` and an explicit typed `value`. A draft supplies
  `draft_id` and `source: {variable_scope, variable_ref}`. Drafts bind existing
  scene/package variables. `apply_owner` names an existing gameplay machine
  declaring those variable writes. Duplicate draft destinations and conflicting
  writers are rejected. Existing machine input declarations still describe
  gameplay focus; the Menu input map describes menu focus, without forwarding
  events or navigation handlers.
- Pages optionally select `initial_entry` or `initial_draft`, not both.
  `choice_mode` defaults to `highlight`; `stage_on_navigation` requires a
  choice-only page with one draft binding. `choice_result` defaults to `stay`;
  `back` requires a parent, and `confirm` denotes whole-session confirmation.
  These policies execute in the negotiated preview.
- Action entries currently support terminal `confirm` and `cancel` only.
  Confirm requires drafts and their apply owner. Arbitrary actions, recipient
  activations, custom render assets, per-page style overrides, disabled-row
  selection, selectable group headings and Live Overlay remain later connections.
- Source presentation currently accepts the existing system 8x8 font, bounded
  geometry and visible-row count. Preview separately checks glyph coverage and
  rendered fit and implements bounded scrolling. Neither validates device memory
  admission or display timing.
- Optional `navigation_sfx` references an existing audio cue. A successful change
  of selected entry or page queues that cue in the menu audio scope, at most once
  per accepted input. Opening, initial selection, selection repair, clamped moves
  and closing are silent. Cue validation and bounded outbox admission occur before
  publication; a refused sound cannot leave half-applied navigation. Consume it
  through ordinary `project.preview_audio_take`, not by replaying snapshot data.
  Shell entry and menu close still require a real stop receipt for submitted audio.
  Discovery advertises `menu_audio_operations: [navigation_sfx]`; this is not
  arbitrary menu audio actions, background music or timers.

Host source limits are 32 pages, 256 total entries, 64 entries per page, eight
hierarchy levels including root, 16 drafts, 96 characters per label and 24 visible
rows. Each menu operation binds at most eight input action IDs. Predicate limits
remain eight nesting levels and sixteen tokens. These are validation limits,
**not HW6 resource capacities or runtime allocation promises**; discovery marks
`source_limits_are_device_capacity: false`.

A component and the old authored `machine_logic.execution_scopes` menu cannot
coexist in one Scene in this increment. Conversion must explicitly remove the
old configuration and supply the component in one transaction. Do not perform
that migration silently in user projects. The historical
`tools/authoring/migrate_dungeon_menu.py` migration produced the first one-page
menu and refuses edited/already migrated rooms. The current from-empty recipe
instead builds a Pause root with Equipment and Items pages, graphic bindings and
inventory-driven entries; see [[Dungeon_Bottom_Up_Authoring]]. The gameplay apply
owner retains single-writer authority. Existing copied projects are not silently
replaced by the newer reference.

Structural acceptance constructs a new empty Scene, adds Menu source through
public commands, creates three page levels with eight weapon choices and one
apply owner, then verifies editing, reference rejection, save/reopen and undo/redo.
Additional public-preview tests construct and run that hierarchy, including
scrolling, wrap/repeat, empty/disabled/hidden items, typed multi-draft Confirm and
Cancel, actual audio stop acknowledgements, preserved relative timer duration,
held input fencing, deep-submenu shell resume and pending-open interruption.
Failure cases cover audio refusal, timeout, late receipts and presentation failure
without partial variable application. Map tests cover hidden world, blocked
gameplay movement and coherent restoration. These are automated host tests, not
Studio usability acceptance or hardware qualification.

### V1 preview integration and list presentation

Use the existing public preview reset with `scope_host: {version: 1}`. Send input
with the current focus generation and supply the held-input snapshot after each
handoff. Child-page navigation also changes the generation to fence a held
Activate or Back; it does not start another pause transaction.

Opening and closing use the existing scope-host audio take/acknowledgement and
menu-finish operations. A stop request must receive its real consumer receipt
before focus commits; do not synthesize success to make a preview advance.
In V1 all authored machines, instances, visual timelines and relative timers
belong to gameplay; V2 declares menu owners explicitly as described above.
Navigation belongs to the component. Confirm validates every
typed draft and applies them together through the declared gameplay owner's
variable-write authority before restoring input. It causes no State re-entry or
automatic game turn. Cancel drops drafts. System-shell resume retains menu page,
selection, scroll and staged values when the menu was already open.

The `menu_component` snapshot exposes the page ID/title, stack, drafts, selected
entry, scroll offset, visible rows and previous/next scroll availability. Each
row carries enabled/selected/chosen flags and any disabled reason. Studio should
show and edit pages and entries directly, using this snapshot for preview state;
it must not reconstruct a navigation State graph from implementation details.

The first renderer draws a white panel at the configured screen coordinates,
an 8-pixel title row, and the configured number of item rows. Labels reserve
16 pixels for markers and must fit on one line in the system 8x8 font; unsupported
glyphs or overflow refuse preview with a source location, never silent clipping.
Selected rows invert, `*` marks the staged choice and `-` marks disabled rows.
The title displays a scroll indicator when needed. Panel bounds must fit the
168-by-144 display. Hidden map world uses existing visibility semantics; screen
UI outside the panel remains available.

This adapter requires ordinary Scene machines, in map or non-map Scenes.
Legacy route-only Scenes remain editable but cannot preview the component yet.
Map Scenes require explicit visibility configuration. V1 does not provide
menu-owned timers, behavior audio or normal-object rendering; V2 adds these
through declared scopes. Calendar reconciliation, unrestricted inline activation
actions and Live Overlay remain unavailable. Device export refuses this V1 list
presentation; V2 object menus use the supported public map export path. A private
preview projection is not an export artifact.

## Construction proof and implementation sequence

Design and test with a real hierarchy before reducing it to the two-choice demo:

```text
Pause
  Resume (Cancel and close; no draft means ordinary resume)
  Equipment
    Weapon -> at least eight named weapon choices, requiring scrolling
    Armour -> several named armour choices
  Settings -> at least one bounded choice page
  Apply changes and resume (Confirm and close)
```

Back from Weapon returns to Equipment with Weapon selected. Back again returns to
Pause with Equipment selected. Drafts survive both operations. Root Back cancels
them. Confirm applies all declared choices once through the owner. Disabled and
hidden choices, and a page with no selectable choices, must remain navigable.
The acceptance fixture uses at least three page levels and more than two choices;
it is not satisfied by generating a larger copy of the two-State Equipment graph.

1. Publish versioned source/schema, editing operations, validation and truthful
   discovery. Construct/save/reopen/undo/redo an empty Scene plus Menu component.
2. Connect bounded page/selection/history/draft semantics to the existing preview
   transaction and menu scope, including all input/audio-owner requirements.
3. Connect activation and atomic apply, failure recovery and nested shell resume.
   Reject unconnected entry/terminal operations explicitly.
4. Provide coherent presentation/resource planning and the equivalent runtime
   path; qualify the hierarchical fixture on hardware before advertising export.
5. Migrate canonical Equipment through public operations. It becomes two entries
   in this same component model. Preserve gameplay behavior and the old State-menu
   compatibility path; keep complete object prefab work a separate milestone.

Step 5's source/preview migration is complete ahead of device qualification.
The canonical reference keeps its two-choice controls; public tests also add a
parent page without changing any gameplay graph. Device support remains step 4,
not an implied consequence of the checked-in migration.

Public-operation tests must construct the menu incrementally from no menu: add
root, add entries, add child pages, bind drafts, bind activation/apply, configure
presentation. Adding an entry or page must not require duplicating existing
navigation handlers. Automated structure/preview tests do not substitute for a
designer completing that workflow in Studio.

Acceptance covers list ends/wrap, scroll, unavailable initial selections, dynamic
condition changes, empty pages, repeated/held controls, submenu Back, draft
Confirm/Cancel, invalid binding rollback, capacity/cycle rejection, apply refusal,
stale/duplicate receipts, and failure after apply but before focus restoration.
Also test active gameplay timers/effects/audio, menu audio/timers, shell entry at
each lifecycle stage, resume to a deep submenu, and external Scene retirement
cancelling navigation without leaking pending input or drafts into the next Scene.

Hardware checks retain shell escape and STOP2 behavior. Measure accepted input
to visible menu update separately from input to yield/sleep, for root open, child
navigation, scrolling and close. The 250 ms objective remains measured, not a
claim derived from preview correctness or thread scheduling counters.
