# Inventory and walk-on pickups

Current API112, 2026-11-04; source facilities introduced in API103. Public editing,
save/reopen, undo/redo, negotiated preview and installed catalog/count/quantity
transport are connected. The public authored map/object-menu export and operator
hardware pickup/menu checks passed; see [[Studio_Authored_Map_Export]] and
[[Authored_Dungeon_Hardware_Acceptance]]. Durable save-game storage remains outside
this contract. Accepted counts persist across the declared Scene lifecycle, not
arbitrary device resets.

This extends [[Authorable_Dungeon_Design]] and [[Menu_Component_Contract]]. It
uses existing world positions, accepted event transactions and pause ownership.
It adds no Scene type, event relay machine, peripheral owner or sleep policy.

## Authoring from an empty project

1. Add an empty inventory with `project.inventory.configure`. Define each named
   item with `project.inventory.item.upsert`: identity, display name, initial
   count and maximum count. Names are editor metadata, not required labels.
2. Place an ordinary world object and assign its visual/animation as usual.
3. Add a Pickup component to it. Choose the item, quantity and collecting actor.
   Both objects must already have world-position bindings to the Scene map.
4. Add a menu entry referring to that item. Ownership controls its availability;
   authors do not copy counts into Boolean variables or build forwarding events.
5. Bind ordinary menu graphics to that entry. Optionally bind a text object's
   content to the item's quantity. Existing selection, page visibility and
   Confirm/Cancel behavior still apply.

The pickup object, item definition and menu entry are distinct authored identities.
Several placed pickups may grant the same item. Their art can be shared, but the
menu does not infer item type from a sprite filename or object name.

## Source and public commands

Project `inventory` uses `schemas/authoring/inventory-v1.schema.json`. It has
`version: 1`, `inventory_id`, `items`, `reset_on_restart`, and `reset_variables`.
Each item has `item_id`, `display_name`, `initial_count` and `max_count`.
There are 0..32 predefined item types; an empty catalog is a valid authoring
starting point. Counts are integers within 0..65535,
with `initial_count <= max_count` and a positive maximum.

Scene `pickups` is an optional array of at most 64 records. Each record follows
`schemas/authoring/pickup-v1.schema.json`:

```json
{
  "pickup_id": "floor_shield",
  "object_ref": "shield",
  "collector_ref": "player",
  "item_ref": "shield",
  "quantity": 1
}
```

| Command | Required arguments besides `kind` |
| --- | --- |
| `project.inventory.set` | `inventory`: complete catalog and lifecycle policy |
| `project.inventory.configure` | `inventory_id`, `reset_on_restart`, `reset_variables` |
| `project.inventory.item.upsert` | `item`: complete definition of one item |
| `project.inventory.item.remove` | `item_id` |
| `project.inventory.remove` | None |
| `scene.pickup.upsert` | `scene_id`, `pickup`: one complete record |
| `scene.pickup.remove` | `scene_id`, `pickup_id` |

Commands accept the normal optional `command_id`. Use
`project.apply_commands`; dependent changes may share one atomic batch.
Invalid identities, duplicate pickup/object bindings, missing world positions,
unknown item references and quantities above capacity reject the batch.
Deleting a referenced item requires explicitly updating/removing its pickup and
menu bindings in the same batch. Removing Pickup does not delete its Scene object.
No source document is silently migrated on load.

`configure` creates an empty catalog when absent. When one exists it changes only
the restart policy, preserves all item definitions, and requires the same
inventory identity. `item.upsert` appends a new identity or replaces that one
definition in place; other items and their ordering are unchanged. Editing a
display name does not change identity. Removing the last item leaves a valid
empty inventory. Explicit whole-catalog replacement remains compatible.

The command schema is `schemas/authoring/inventory-command-v1.schema.json`.
Deletion never cascades or silently rebinds. Validation examines the completed
batch, so an author can explicitly remove an item and retarget every pickup,
entry and quantity binding to a different declared item in the same edit.
If any reference remains, the error names its Scene and pickup/entry/object.
Removing the inventory likewise requires explicitly clearing its references.

## Inspect connections without reconstructing them

`project.inventory.inspect` is a read-only service operation taking only the
current `project_revision`. It returns that revision, `inventory_id`,
`configuration` (version/restart policy), and `items`. Each item contains its
`definition` and `references`. An absent inventory returns null identity and
configuration with an empty item list. A configured empty inventory retains its
configuration. Invalid source and stale revisions are rejected explicitly.

Reference records point to actual saved bindings:

| `kind` | Location and context |
| --- | --- |
| `pickup` | `scene_id`, `pickup_id`, `object_ref`, `collector_ref`, authored `quantity` |
| `menu_entry` | `scene_id`, `menu_id`, `page_id`, `entry_id`, `entry_kind` |
| `menu_quantity` | `scene_id`, `menu_id`, `page_id`, `object_ref`, nullable `entry_id` |
| `condition` | `scene_id`, `source_path` array of document keys/indices, comparison `operator` and `value` |

Studio can use these addresses for selection-based navigation from an item to
its placed objects or menu bindings. No connection is inferred from an asset
name, copied compiler output, or matching text label. The operation does not
run preview or change source, input focus, inventory, undo history or revision.
Its initial counts and pickup quantities are authored configuration, **not live
inventory evidence**. Read the existing preview inventory snapshot for live counts.

## Ordinary decisions using inventory, API103

An author can select **Inventory count**, an item, a comparison and a quantity
inside an ordinary event response or callable flow decision. For example:

```text
Interact -> Shield count >= 1?
              Yes -> authored actions -> State or Stay
              No  -> authored actions -> State or Stay
```

The public leaf is:

```json
{"kind":"inventory.compare","item_ref":"shield","operator":"ge","value":1}
```

It follows `schemas/authoring/inventory-condition-v1.schema.json`: `eq`, `ne`,
`lt`, `le`, `gt`, `ge` and an integer literal from 0 to 65535. Boolean literals,
unknown items and extra fields reject the edit. A comparison above the item's
capacity is valid and evaluates normally. The condition reads the inventory;
it does not need a variable declaration, a writer or a copied count property.

Use existing `scene.response.set`, `scene.flowcharts.set` and menu-entry edits.
Ordinary legacy route guards also accept the leaf. Flow predicates and menu
`visible_when`/`enabled_when` can combine it with their existing `all`, `any` and
`not` predicates. Legacy menu opening predicates also accept it. Response graphs
keep their existing explicit decision nodes and eight-decision path limit.

Counts reflect accepted collection before the current event chain. A movement
flow runs before that movement's pickup collection commits; it sees the preceding
count. The next event and settled menu presentation see the new count. Collection
ordering, patrol turns, quantity ownership and rollback are unchanged. Checking
an item never consumes it or automatically sends a new event.

Inspection reports condition references with a `source_path` in the saved Scene,
including the response node or nested predicate. Resolve that path against the
same project revision; edits can change array indices. Deletion must explicitly
remove or retarget these references as well as pickups and menu bindings. The
compiler's expanded response branches are never returned as authored references.

Discovery exposes `inventory.conditions`, also under Scene machines, flowcharts
and menus. Supported contexts are ordinary responses/guards, callable flows and
menu conditions. Shared behaviors still use declared properties/spatial operands;
global inventory references and inventory-driven presentation selectors are not
supported in those contexts. Their existing validators reject such uses. No
device comparison opcode or firmware/export capability is implied.

The existing host executor evaluates these leaves against its transaction's
inventory. Its private structural proof removes/replaces only inventory reads
and restores the actual predicates for host execution; saved source is untouched.
Public readiness rejects inventory device export before this proof is used.

## Collection and transaction ordering

After the existing event chain succeeds, compare each pickup's world position
with its collector's final accepted world position. Collection requires that the
collector moved during that transaction and ends at the pickup position. Sprite
insets, camera position and screen visibility do not affect the comparison.
Intermediate cells crossed by a low-level position jump are not swept.

The inventory count and consumed-pickup flag publish together with the accepted
movement and presentation. If the transaction rejects, none of them publish.
Collection has no extra turn or event delivery. Patrol ordering remains authored
by Finish player turn; this component does not invent enemy turns.

At capacity, leave the pickup available and the count unchanged. Quantity is
all-or-nothing. Simultaneous overlapping pickups are evaluated in saved array
order; each whole pickup must fit after earlier collections. Collected pickups
are masked from presentation without rewriting their source visibility.
Collection does not change collision, interaction eligibility, or an actor's
behavior. An author should leave a walk-on pickup out of solid occupancy.

Initial spawn, room entry, restart, blocked movement and turning without moving
do not collect. Leaving and walking back onto an available pickup does.
Offscreen pickups use the same world-coordinate rule. Menu navigation cannot
collect because its input belongs to the menu scope.

## Menu bindings

V2 `choice` entries may have `inventory_item_ref`. They appear only while the
referenced count is positive, in conjunction with any authored `visible_when`.
Their value still stages into the declared draft; Confirm applies it through the
gameplay owner, and Cancel discards that pending selection.

V2 `inventory` entries require `entry_id`, `label`, `kind: "inventory"` and
`inventory_item_ref`. They display owned items and support the existing optional
visibility/enabled predicates. Activation currently has no use/consume action.
The host snapshot supplies `inventory_count` for item-bound visible rows.

With object presentation, a binding may additionally contain
`quantity_item_ref`. It requires an ordinary text object large enough for the
item's maximum decimal count at the authored font/scale. This overrides its
display text only; page/entry masking and appearance bindings still apply.
Icons, cursor graphics and layout remain ordinary authored Scene objects.
An empty Items page still supports Back. No repeated-item templates or automatic
layout of runtime-created item types is implied by this bounded catalog.

## Lifetime and restart

Counts and consumed pickup identities survive room replacement within one
preview session. A pickup's consumption identity is `(scene_id, pickup_id)`;
returning to a room does not respawn it. Project source is never changed by play.
Shell interruption preserves the same inventory and pending menu selection.

With `reset_on_restart: true`, a Scene replacement targeting the current Scene
clears consumed flags throughout the run and restores catalog initial counts.
`reset_variables` explicitly lists package variables restored to their declared
initial values at that same accepted replacement. This is a reset policy, not
another gameplay writer. It must not name variables implicitly or clear all
package state. Failed replacement preserves the departure inventory and values.
When the reset policy is false, `reset_variables` must be empty.

The dungeon starts Potion/Shield counts at zero and resets `shield_equipped` to
false on loss restart. Thus the equipped Shield cannot outlive its owned item.
Other projects can choose different initial counts and restart policy. This
slice does not promise persistence across process/device resets or saved games.

## Canonical example and limits

### Private device count owner and quantity transport (2026-11-02)

`ps_inventory` supplies a bounded, pointer-free catalog and Runtime-owned live/
candidate counts plus consumed-pickup flags. It binds to the verified installed
source `(epoch, generation, size)` and package activation. Rebinding the same
catalog preserves counts across rooms; a changed source or catalog refuses until
retirement. Installed terrain Scene preparation now attaches this package owner;
inspection uses catalog defaults without creating a live package session. No
physical storage read or peripheral operation occurs in these helpers.

IVC1 is a private catalog record: a 20-byte header (magic, u16 version/header
size, u32 total size, u16 item/reset/flags/string counts), eight bytes per item
(package-string ID, initial count, maximum count, reserved zero), followed by
reset-variable string IDs. `inventory_wire.compile_catalog` uses the enclosing
package's exact item and string orders. Decode rejects truncation, duplicate IDs,
invalid ranges and reserved bits without changing the destination.

Begin copies accepted counts and consumed flags to a private candidate. Collect
is all-or-nothing and uses a compiled Scene slot (1..8) and pickup slot (0..63);
the enclosing compiler must preserve those identities for the package lifetime.
It does not infer movement or generate a turn. Restart preflights all named
package-variable resets before changing private destination values. Resolve
publishes only on matching accepted world/Scene and output receipts; refusal
discards the inventory candidate and the caller discards its destination bank.

BQT1 is a 12-byte quantity record (magic, u16 version/item index/catalog maximum/
reserved zero) inside the ordinary object-index/record-size text wrapper.
`compile_quantity_bindings` resolves the canonical menu's quantity bindings in
the exact Scene object order. It emits content records, not another renderer or
synthetic gameplay variables. The enclosing encoder must merge BQT1/BPT1 in
object order and reject duplicate object bindings. It must transport the matching
IVC1 catalog; these private helpers do not enable public export.

Presentation admission checks the bound object is text and its existing font,
scale and rectangle can hold the catalog maximum. The existing text planner
reserves one to five decimal bytes per binding in each output bank. Rendering
uses a value-only inventory snapshot copied into the presentation candidate;
zero is rendered as `0`, missing counts reject, and changes to the owner cannot
rewrite a frame already lent to Display. `PS_HW6_MenuController_BindInventory`
checks source identity, admitted count and each quantity object's item binding,
then uses the real owner for predicates and quantity projection. A changed owner
revision invalidates an outstanding modal candidate before publication.

Native tests cover the canonical catalog/quantity orders, owner commit/rollback,
room preservation, capacity, restart/reset rollback, ordinary text resolution,
modal output receipts and stale inventory rejection. Owner replies are test
doubles. Shared planners use `sizeof`; receipt compatibility is revision 6 for
the admitted metadata and separate consumed-pickup visibility mask. Earlier
recorded structure sizes are not current admission budgets.

Retained transport follow-up: MPR1 revision 15 adds an inventory-size u32 to
the revision-14 header (36 bytes total). Sections are text, scope, IVC1 catalog,
then the unchanged presentation body. `inventory_wire.attach_catalog` and the
native Scene loader agree on this order; the scoped map graph reader recognizes
the revision. The catalog span borrows the same verified metadata lifetime as
the other Scene sections. Length/truncation checks are transport validation,
not semantic catalog admission or permission to execute. Legacy SCP1 scope
admission refuses an inventory-bearing definition rather than ignoring it.
### Installed admission and transaction connections

IVC1 version 2 uses a 24-byte header: the version-1 fields plus u16 pickup count
and exact Scene object count. After the catalog/reset records, each eight-byte
pickup row contains u16 object, collector object, item and quantity. The enclosing
compiler supplies the exact object/item orders; row order supplies stable pickup
slots. Version 1 remains readable with no placements. Maximum retained size is
856 bytes (32 items, 32 reset IDs, 64 pickups). Duplicate pickup objects, invalid
IDs, zero/excess quantities and mismatched object counts are rejected.

The installed scoped-map reader admits the catalog, MNC1 component and BQT1
quantity bindings together against the same verified Scene and string table.
Reset IDs must name package variables. Pickup and collector must have distinct
world entities and gameplay-owned visuals. Borrowed component/placement spans
remain stationary through Scene retirement. Inspection and Runtime preparation
use the same admission path and storage planners.

Runtime holds the inventory owner outside retiring Scene storage. Scene loading
copies accepted counts and that Scene's consumed flags into its first projected
frame, then attaches the Scene-owned menu controller to that same owner. Room
changes preserve counts/flags; loading or spawning on an item does not collect.

After a pending movement transaction changes a collector's position, matching
pickups stage counts and consumed flags. Dispatch commits these with world
positions, machine state and pickup visibility only after output admission.
Refusal or stale identity discards the candidate. Full inventory leaves the
pickup available. The consumed visibility filter is separate from world/menu
visibility, so reopening the world cannot restore collected objects.

A same-Scene restart with the declared reset policy stages counts, consumed
flags and named package-variable defaults in the private destination. Runtime
commits the inventory reset only when the destination's first output is ready;
failed replacement discards it. Ordinary room changes do not reset inventory.

Native coverage includes movement acceptance/refusal, stale world/owner, capacity,
duplicate pickup, no-movement, first projection, menu visibility, menu binding and
restart output readiness. The Debug firmware links, but these are software
results with simulated owner receipts, not hardware qualification. The shared
package encoder now associates the current authored MNC1 menu, IVC1 catalog and
per-Scene pickups with MPR1 v15, including BQT1 quantity bindings. Catalog item
identities enter the actual package string table; menu references use the exact
compiled machine/event/state/variable/object orders. BPT1 and BQT1 records merge
in object order and duplicate text ownership is rejected. Both current rooms
pass native scoped Scene loading and semantic menu/catalog/quantity admission
in `test_component_package`; the source remains unchanged.

Configured camera Follow and approach-aware interaction are now connected to the
public exporter. The current authored dungeon is a complete public-build egg and
has passed installed admission and operator tests. Legacy qualification fixtures
remain compatibility tests; [[Authored_Dungeon_Hardware_Acceptance]] records the
actual public-source hardware evidence. Unsupported camera/destination forms are
still diagnosed by whole-project readiness.

`tools/authoring/author_dungeon.py` adds this component through public commands
while constructing both rooms from raw art and an empty project. Walk onto the
Potion/Shield floor objects. Potion appears with its count on Items; Shield
becomes an Equipment choice. Sword remains available. Potion consumption/health
mechanics are deliberately absent. Collection, equipment selection and confirmed
equipment application remain distinct operations.

`service.hello.inventory` advertises schemas, command fields, bounds and support.
It also advertises `inspection.operation` and the individual-editing policies.
Preview requires `scope_host: {"version": 1}`. Legacy preview returns
`INVENTORY_PREVIEW_UNAVAILABLE`. Device export requires the supported map package
profile with V2 object menus in every Scene; other forms receive readiness issues.
Every Scene in an inventory preview session must use the
ordinary machine executor and object Scene source. Unfinished/legacy Scenes
remain saveable but produce an explicit preview-unavailable diagnostic; inventory
is not silently ignored when crossing into an unsupported executor.
Do not offer device execution from successful loading or host tests alone.
Runtime spawning, arbitrary collections, item consumption and repeated menu
templates remain separate increments, not hidden workarounds in this example.
