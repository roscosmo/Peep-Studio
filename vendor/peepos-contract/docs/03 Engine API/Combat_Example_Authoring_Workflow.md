# Combat arena: public authoring acceptance example

Current discovery/commands/export audit and Studio acceptance: [[Combat_API140_GUI_Handoff]] (2026-11-11).

API140 facilities, desktop-browser preview and native installed playback qualification. The separate project is
`examples/authoring/combat.peepproj`. The canonical dungeon and pet remain regression
references and are unchanged. This arena now integrates chest/key/door progression,
walk-on pickups, inventory menu bindings and audio. It remains a single-room combat
example: using the unlocked door after defeating both enemies enters Won, not another room.
No new service API or firmware semantics are introduced by this example.

## Reproduce from an empty project

Run from the PeepOS root, using a new output directory:

```powershell
$env:PYTHONPATH = 'tools/authoring'
python tools/authoring/author_combat.py build/my-combat.peepproj
```

The builder refuses an existing project through `project.create`. It copies only
raw Player/Patrol/Chest/Door/Potion/Shield PNG sheets and WAV sounds from the canonical
dungeon's assets, generates a small terrain PNG, and imports assets via public commands. It does not load the dungeon's
project, machine logic or compiled bytes. `construction.json` records ordered
public edit batches; project creation uses `terminal_order_v1` and one initial
Scene/machine/State. No private bundle mutation or binary assembly is used.

Each checkpoint exercises undo/redo, explicit Save and reopening through a fresh
service. It includes construction before all combat handlers exist, not only the
finished game. Readiness is checked again by actual public preview startup.

| Stage | Author operation |
| --- | --- |
| Assets/map | Create native map, import tiles and sprites, paint wall/collision cells |
| Player | Add owned Scene Health, controls and named facing; place visual and world entity |
| Movement | Follow camera; face -> destination clear? -> move and queue Finish player turn, or stay |
| Enemy | Place Enemy A; bind Self properties, Target Player and typed damage input |
| Behavior | Author right/left Turn responses and Take damage response separately |
| Group | Add Enemies, Alive eligibility and conditional occupancy |
| Copy | Use scene.actor.duplicate to place B; defaults, visual, behavior, occupancy and membership travel with it |
| Attack | Query ahead -> probability -> typed damage -> queued Finish player turn |
| Turn end | Ordered Enemies turn -> Stay; defeat alone does not finish the room |
| Lifecycle | Explicit B Open Menu; nested equipment page; B after loss/win restarts Scene |
| Pickups | Configure inventory, place world-bound objects, bind walk-on collection to Player art |
| Menu inventory | Upgrade to menu v2; gate Shield choice on ownership; add Items/Potion count row |
| Chest/key | Static Chest, below-only interaction; Opened output plays clip/sound and sends Door Unlock |
| Exit | Unlocked Door Used output -> All Enemies defeated? -> victory feedback/Won or Stay |
| Audio | Imported cues referenced by Chest Opened, Player loss and successful exit actions |

## Rules are authored, not engine defaults

- Player starts at cell (2,2), facing Right; Enemy A starts at (3,2), B at (8,2).
- Player Health is a Scene-owned int32 variable, initially 3. Enemy Health is a
  writable Self property, initially 2. Damage is 1, applied by the receiver.
- Player hit chance is 75%; Enemy hit chance is 50%. Graph seeds are 1. Independent
  identically seeded Enemy streams may initially produce identical draws.
- A attacks the eligible enemy in the adjacent facing cell. A target attack consumes
  a turn on hit or miss. No enemy target runs Interact ahead; interaction or an empty
  cell consumes no turn. Blocked movement changes facing
  but consumes no turn. Successful movement consumes a turn.
- Damage is queued first, followed by the visible **Finish player turn** event to
  Player. This is the game's explicit turn boundary. The receiver processes damage
  before the group begins; putting a group node directly after a queued send would
  run it before that send settles. No synthetic bridge or acknowledgement variables
  exist in the source.
- Each eligible Enemy checks adjacency: adjacent -> probability/damage; otherwise
  checked horizontal patrol movement, reversing when blocked.
- Health <= 0 enters Defeated and sets Alive=false. The same property controls turn
  eligibility, target eligibility and occupancy. Defeated artwork remains visible;
  hiding actors is not an implicit consequence of defeat.
- Player Health <= 0 enters Lost and requests the loss cue. Enemy defeat alone leaves
  Player Playing. Using the unlocked door tests All Enemy States equal Defeated; true
  requests the confirmation cue and enters Won, false stays Playing. Aggregation
  includes defeated members even though turn eligibility excludes them.
- B opens Pause while Playing; B at its root cancels. Equipment demonstrates staged
  selection and Apply. Sword/Shield selection has **no combat modifier** in this
  acceptance arena. Shield is selectable only after collection. B after Won/Lost
  restarts the Scene.
- Scene restart resets Scene Health and Enemy defaults. Pause and nested system
  shell preserve combat, chest/door and inventory state. The explicit inventory policy
  resets collected counts/objects and shield_equipped on restart. Chest/door defaults
  reset with the room. No hidden reset or inventory write is added to the engine.
- Chest is at (5,4), always solid, and opens only from (5,5) facing Up. Its Opened
  property represents obtaining the key; its named output plays the opening clip and
  confirmation sound, then directly sends Unlock to Door. Opening is one-shot.
- Door is at (10,5), solid until the chest opens and passable afterward. A from an
  adjacent cell uses it. Both the key and defeated Enemies are required for victory.
- Potion at (1,3) and Shield at (2,3) collect once by walking onto them. Pickup collector
  is the world-bound player_art object; interaction/targeting uses the player entity.
  Items displays the owned potion count; activating it does not consume/heal. Equipment
  uses an inventory-gated draft choice; Cancel preserves the original equipped value.
- Audio commands use the existing scope-host protocol. A host that takes a playback
  command must acknowledge the requested stop before completing a menu transition or
  replacing the preview. Shell Resume does not replay stopped gameplay audio.

## Qualification and limitations

Host acceptance tests construct through public commands and verify copied assemblies,
blocked/no-target rules, typed targeting, FIFO damage-before-turn ordering, miss turns,
Enemy defeat/skipped delivery, released occupancy, chest approach restrictions, locked
door refusal, key-plus-combat victory, pickups, count rows, inventory-gated choices,
confirm/cancel, restart, nested shell preservation, audio stop receipts and seeded
replay. Debugger operations are available under the existing API139 contract; this increment does not add debugger features.

The example uses the existing public v2 list-menu presentation and a dedicated root
`menu.open` action because lifecycle actions inside terminal response graphs remain
restricted. Result labels use owned visibility actions, not sprite-only presentation
selectors. These are explicit limitations, not generated hidden wiring.

This project now exports through `project.build_package` and the normal CLI. Native
installed playback matches preview, including menu/shell interruptions, confirmed
drafts, pickups and restart. The separate canonical dungeon remains unchanged.
See [[Combat_Hardware_Readiness_Audit]] for exact scope and [[Combat_Hardware_Test]]
for the firmware/egg paths and pending operator checks. Native tests simulate owners;
they do not establish physical display/audio timing or STOP2.

A second room, potion consumption/healing, equipment combat modifiers and loss
visual effects are not authored in this arena. Inventory list labels are rendered;
numeric quantity glyphs are not. The ordinary object-menu quantity-text facility
remains available. Unsupported edited source stays saveable and previewable when
valid, but build/readiness reports its authored location without a legacy fallback.

## Browser qualification

The desktop Edge/Pyodide public-service workflow passes native parity and real
browser audio/input lifecycle checks. See [[Combat_Browser_Qualification]] for
coverage, reproduction and evidence. Android combat performance and operator hardware playback
remain unqualified; this does not broaden feature-wide discovery claims.
