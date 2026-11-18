# Dungeon weapons: eight-way melee and ranged authoring slice

Status: agreed rules, 2026-11-16; implementation and qualification in progress.
This is a separate public-authored variant. Preserve the canonical dungeon and
combat example as regression references. This is not full Chapter 1 parity.

## Controls and rules

- Joystick moves/faces in eight directions, once per neutral gesture.
- A first tries an eligible interaction ahead. If none is found, attack.
- L selects Sword; R selects Bow. Both write the same equipment value as the
  menu, cost no turn, and remain gameplay inputs (the menu owns focus when open).
- Sword queries one adjacent cell along facing. Bow queries up to eight cells
  and selects the first living enemy. Both respect terrain and blocked corners.
- Every attack, including empty shots and misses, spends exactly one turn.
- Successful movement spends one turn. Blocked movement only changes facing.
- Damage is applied before the ordered surviving-enemy group takes its turns.
- B opens the pause menu; after loss/victory B restarts. Platform shell controls
  keep their existing precedence. Inventory/equipment survive menu and shell;
  this slice resets them on room restart.
- Chest/door interaction retains its existing no-turn behavior and approach-side
  configuration. Interaction priority is selected by eligibility, not by whether
  the receiver changes state. An opened chest may therefore consume A harmlessly.

Defaults for this demonstration: guaranteed player hits, one damage per hit,
two enemy HP, three player HP, existing 50% enemy hit chance. These are authored
rules, not OS damage semantics. Sword and Bow are initially available; Potion and
Shield remain collected items. Shield is not silently repurposed as a bow.

## Bottom-up construction

1. Create a terminal-order project. Import raw art, create/paint a native map,
   attach it, place Player and configure camera Follow.
2. Give Player named Facing and checked destinations in eight directions.
   Each input response is Face -> Cell clear? -> Move/Stay. Only Move sends
   Finish turn. Keep the existing strict corner policy.
3. Place an Enemy, bind the reusable patrol/damage behavior to Player, register
   Alive occupancy and ordered Enemies membership, then duplicate the assembly.
   The copy shares its definition but has independent position, HP and State.
4. Add a package-owned Bow equipped Boolean, owned by Player. L/R and menu
   confirmation write that same value. HUD labels expose its current value.
5. A invokes public Interact ahead with a named No target destination: Attack
   on Player. Attack checks Bow equipped, selects range 8 or 1, performs a
   directional target query, sends typed damage if found, then Finish turn.
   No compiler bridge addresses are authored or displayed. The no-target edge
   is an explicit connection to an actual response, not a self-event placeholder.
6. Preserve the chest's approach restriction, key/door progression, pickups,
   loss audio and restart. Preserve menu draft/confirm/cancel ownership.
7. Save/reopen and undo/redo at unfinished stages, then run preview and export
   through the public service. The construction journal records the actual edits.

## Acceptance

Preview: all eight melee directions; range-one rejection of distant enemies;
nearest-only ranged hits; terrain/corner blocks; every missed attack spends a
turn; weapon switch and blocked movement do not. Verify chest priority, menu
confirmation/cancel, pickups, independent enemies, loss, restart and exit.

Installed execution: compare public preview state after the same inputs with
real installed response/terrain/menu execution through cold and receipt loads.
Use repaired-invalid receipt tests already established by the regression suite.
Hardware: play the dungeon naturally with both weapons, collect items, open the
chest and exit; interrupt with menu/shell and check return to STOP2. Report
hardware evidence separately from simulated native peripheral receipts.

Studio handoff follows qualification with a matching published worker and
contract snapshot. Do not claim browser packaging or hardware acceptance from
Python preview alone. Sliding movement and input-active gameplay remain later.

## Construction audit: named-facing connection required

The first public build exposed a missing connection on 2026-11-16. Eight-way
input, explicit destinations and explicit directional queries are implemented,
but `facing.set`/`facing.compare` and their schema accept only left/right/up/down.
`facing_source.py` preserves four numeric values; the installed ray evaluator
in `ps_group_target_ray.inc` rejects facing values outside 0..3. The existing
interaction query transport also contains exactly four cardinal approach mappings.
Therefore the hardware-qualified ruins room (explicit query direction arguments)
does not establish diagonal queries driven by a named Facing property.

Before completing this variant, extend named Facing through schema/discovery,
preview and installed consumers. Preserve existing cardinal encodings and legacy
projects. Qualify facing-relative destinations, ray targeting, behavior-local
Facing and callable flows. For this slice chest/door approaches remain cardinal:
a diagonal facing has no eligible interaction and must reach the Attack fallback,
not fault. Keep corner blocking for both melee/ranged terrain checks.

The public builder `tools/authoring/author_dungeon_weapons.py` is currently an
in-progress construction scaffold, not a qualified example or artifact. Attempts
are confined to `build/dungeon-weapons*`; no canonical source was changed. A public
Preview refusal correctly prevents claiming export/hardware readiness. The
additional unresolved aggregate-state diagnostic may be downstream of the facing
rejection and must be rechecked after that blocker is resolved.

## Current implementation evidence

API148 connects named diagonal Facing in source/schema/discovery, preview cell
math and atomic coordinate writes, installed terrain predicates and ray execution.
Cardinal approach interactions produce no target for a diagonal rather than an
invalid-facing fault. The firmware rebuild and public save/reopen/export pass.
The separate 70,484-byte egg is generated at
`build/dungeon-weapons-api148/dungeon_weapons.egg`; its project and public command
journal are alongside it. The native installed loader/runtime matches preview
through cold and receipt-based loading. Reference combat playback also passes.
The canonical dungeon and combat projects remain unchanged. Operator hardware
acceptance and an updated published browser artifact remain pending.

## Installed fallback connection (API148)

The gap recorded above is now connected in source: `interact_ahead.no_target`
emits an optional Scene machine/event pair in ISM1 revision 7. Successful empty
selection appends it to the existing FIFO; found targets suppress it and query
errors reject the transaction. Event-budget admission follows either descendant
chain and rejects cycles. Firmware receipt compatibility is 12. Prior packages
without a fallback retain their encoding and no-op semantics.

The author does not create compiler bridges: A has one Interact ahead action
with an explicit No target connection to the weapon attack response. The attack
response chooses Sword/Bow, queries a target in Facing, delivers damage if found,
and consumes exactly one turn on hit or miss. L/R selection consumes no turn.
This is a separate playable variant; the canonical dungeon/combat remain intact.

Hardware acceptance is play-based: fight with Sword and Bow, turn and attack
diagonally near walls, collect both items, open the chest and finish at the door.
The equipped-weapon HUD and menu must agree. Interrupt with menu/shell, restart
while feedback plays, and verify return to low-current STOP2. Host/native tests
use simulated peripheral receipts and cannot establish display timing or power.

### Local qualification result (2026-11-16)

Public construction, save/reopen and export pass. The 29 metadata/interaction/
facing contract tests pass, as do 35 real mixed-FIFO interaction cases and native
routing cycle/budget checks. The actual installed host compares equal to preview
on cold and receipt-based weapon playback, with explicit assertions for menu
apply, independent enemy HP and defeat. The canonical combat playback regression
passes unchanged. Firmware builds; no device flash or power result is inferred.

Artifact paths and hashes are recorded in
`build/dungeon-weapons-api148/qualification.json`. Flash the matching rebuilt
firmware and install the new egg before testing. No browser artifact is published
for API148 yet. Keep this milestone uncommitted until operator testing passes.

## Coordinated attack presentation

See [[Coordinated_Attack_Presentation_Plan]] for the positioning, clip completion,
visibility and assembly audit, the proposed Player + Sword workflow, artwork
requirements and shared interruption lifecycle. This is planned work, not a new
public capability or a change to the existing weapons rules.
