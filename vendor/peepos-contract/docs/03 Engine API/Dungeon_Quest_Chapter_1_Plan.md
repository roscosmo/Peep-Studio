# Dungeon Quest Chapter 1: requirements and authoring coverage

Status: agreed direction, 2026-11-11. Reference: Chapter 1, Shion's Adventure.
This is a requirements and implementation plan, not a new API capability claim.
The current service baseline is API140. No example, firmware or schema is changed
by this document. Preserve the canonical dungeon and pet as regression references.
The separate combat example is an early implementation vehicle, not Chapter 1 parity.

## Objective and evidence

Enable an author to build the complete game structure of Chapter 1 through public
PeepOS authoring operations and Studio, then extend it into a spiritual successor.
Implement every reference feature incrementally; do not redefine parity around
whatever the current fixture happens to execute. Original artwork is not required
for semantic parity. The canonical pet remains a generic virtual-pet reference.

The user's supplied breakdown is the requirements inventory, not verified evidence
for every Chapter 1 detail. It mixes chapters. The user owns multiple physical
Chapter 1 units and can confirm behavior. Record observations with the input,
starting state, result and unit/version where relevant. Contradictions stay open
until resolved; do not silently choose a rule from another chapter.

Reference material supplied by the user:
- [Chapter 1 official guide scans](https://archive.org/details/dungeon-quest-chapter-1-shions-adventure-perfect-guide).
- [Guide text](https://archive.org/stream/dungeon-quest-chapter-1-shions-adventure-perfect-guide/Dungeon%20Quest%20-%20Chapter%201%20Shion's%20Adventure%20Perfect%20Guide_djvu.txt).
- Local supplied breakdown: `C:/Users/Rosco/.codex/attachments/aaad24c0-fe68-4821-99a0-148b5c852996/Pasted text.txt`.

These references have not been independently reverified for this plan. Chapter 2/3
menus and numbers are hypotheses for Chapter 1 until confirmed. Dina's personality
system, Chapter 6 party selection and Mother Base training are outside Chapter 1
parity; preserve extension room without implementing them as unrequested features.
Trading belongs to the Chapter 1 target and is not excluded by that distinction.

## Agreed controls

| Physical input | Exploration intent | Menu intent |
| --- | --- | --- |
| Joystick | Move one cell in the indicated direction | Navigate |
| A | Act ahead: attack/interact; empty target means Wait | Activate/confirm |
| B tap | Inspect ahead | Back; root cancels/closes |
| Hold B + joystick | Face without moving or consuming a turn | No special chord initially |
| L | Open the game menu | Unassigned initially |
| R | Unassigned; possible future quick equipment switch | Unassigned |
| START | Existing Platform/system controls | Existing Platform/system controls |

Confirmed by the user: movement requires return to neutral before another move;
there is no held-direction repeat. Chapter 1 has digital switches without repeat.
Changing joystick direction while still deflected must not generate another move.
Eight-direction movement/facing is required, but not currently claimed implemented.

Proposed gesture detail to qualify: a B release inspects only if no facing direction
was used while B was held. A consumed facing gesture must not also inspect. Shell,
menu and Scene handoffs cancel pending gestures and quarantine held controls until
release. Qualify press ordering and near-simultaneous input deterministically.
Using the neutral requirement for facing is the initial proposal, not a separately
confirmed original-game rule. Menu repeat policy remains open and independent of
world movement. Inspect, turn and menu navigation do not implicitly spend turns.

Studio exposes named gameplay inputs and editable physical bindings. Chord/neutral
recognition is an input facility, not author-written relay logic. It must be
implemented consistently in preview and device input, including eight directions.
System-reserved controls retain precedence; packages never own power policy.

## Complete requirements inventory

IDs remain stable through implementation. Numeric rules below marked provisional
come from the supplied breakdown and require Chapter 1 confirmation.

| ID | Required behavior | Confirmation/acceptance detail |
| --- | --- | --- |
| C1-01 | Eight-direction grid movement, facing, walls and occupancy | Confirm diagonal corner cutting, attack adjacency and blocked-move turn cost. |
| C1-02 | Separate Act, Inspect, Face and Wait | Empty A spends a turn; facing is free. Confirm inspect information, turn cost of chest/trap operations and held-button behavior. |
| C1-03 | Turn-based player and monster actions | Explicit order, eligibility, death handling and status processing; confirm offscreen activation and movement/attack order. |
| C1-04 | Map symbols, facing marker, enlarged character presentation, HUD and warning icons | Confirm original reveal/visibility and combat presentation; provide equivalent readable feedback on PeepShow. |
| C1-05 | Status, map, equipment, items and negotiation menus | Graphical hierarchical navigation, category shortcuts, back behavior, selection and dynamic contents; verify Chapter 1 category layout. |
| C1-06 | HP, attack, defence, accuracy, experience and level progression | Confirm formulas/rounding/caps. Current combat's HP 3/2 and 75%/50% odds are test values, not reference rules. |
| C1-07 | Melee and ranged attacks, ammunition and charged magic | Two-cell range with one intervening cell is provisional; confirm obstacles, targeting and resource consumption on misses. |
| C1-08 | Enemy-specific movement and special abilities | Enumerate Chapter 1 enemies/abilities; do not import Chapter 2 examples without confirmation. |
| C1-09 | Hidden traps: reveal then disarm; confusion, sleep, warp and pitfall | Confirm triggers, turn costs, duration, disarm success and destination rules. |
| C1-10 | Thirty-floor adventure with varying layouts and populations | Sixteen layouts for floors 1-10 are reported; verify remaining floors, selection, stairs and exit restrictions. Do not assume unrestricted procedural generation. |
| C1-11 | Gold, supplies and collection | Inventory capacity, stacks, overflow, dropped items and pickup timing need confirmation. |
| C1-12 | Equipment slots, bonuses, equipped marker, upgrades and curses | Equipped state must affect actual rules; curse removal and removal restrictions are explicit. |
| C1-13 | Consumables and charged items with selectable targets | Healing, cures, damage, reveal, identification, transformation, teleport/swap and ability suppression as applicable to Chapter 1. Enumerate actual item tables. |
| C1-14 | Unidentified items and per-run appearance/effect assignments | Separate true identity from known identity; confirm identification sharing and what survives a run. |
| C1-15 | Step/turn-based recovery and conditions | Provisional: 1 HP per four steps; poison costs 1 HP per four turns. Confirm which actions count and effect ordering. Include sleep, confusion and curses. |
| C1-16 | Lamp oil, darkness and low-resource warnings | Provisional: one oil per floor. Confirm refill, thresholds, darkness visibility and interactions. |
| C1-17 | Negotiation using money/items, possible refusal and monster eggs | Confirm eligibility, cost on failure, acceptance rules and how a one-use ally fights. |
| C1-18 | Trading, costs and item transformation | Provisional Chapter 1 cost: 10 gold. Define equivalent PeepShow exchange separately from original electrical compatibility. Failure must not duplicate/lose items. |
| C1-19 | Death, new runs, victory and carryover | Death reportedly resets level/items/layout/identities; victory preserves equipped weapon/defence. Confirm all retained fields and final-floor behavior. |
| C1-20 | Suspend to clock, resume, inactivity, sound, input preferences and reset | Preserve equivalent user functions through Platform facilities; confirm persistence across ordinary suspension versus power loss and explicit erase. No game-defined sleep policy. |

## Engine facilities versus authored rules

PeepOS owns validated data, deterministic execution, bounded queues/transactions,
resource admission, persistence mechanisms, preview semantics and package export.
Studio owns editing, spatial placement, graph presentation, bindings, inspection
and debugging. Authors own rules, ordering, content and explicit external references.

Provide reusable facilities for directions/destinations, targeting, ordered groups,
item ownership/selection, menu navigation, graphical bindings and explicit state
lifetimes. Damage remains receiver-owned property arithmetic, not an opaque RPG
engine. Poison, levelling, traps and negotiation should be inspectable behavior and
flow definitions composed from those facilities. Identify missing general primitives
through a concrete author workflow before adding a special-purpose command.

An item definition, an owned item instance/stack, and player knowledge of its
identity are different concepts. Counts alone do not represent per-item charges,
upgrades or curses. A selected item must be a validated reference usable by authored
checks/actions; Studio must not manufacture scratch variables and forwarding events.
Capacity and worst-case work remain statically bounded even with dynamic inventories.

Lifetime model to design and qualify: persistent profile/carryover, current run,
current floor, object/behavior instance, response-local data and menu draft. Explicit
new-run/death/stairs actions choose what resets. Menu/shell suspension preserves
current run/floor state. Restart Scene must not stand in for all these operations.

## Coverage at this checkpoint

This is a conservative source-specific assessment, not a new discovery schema.
A reusable backend primitive is not proof that a whole reference mechanic works.
Use [[Combat_Hardware_Readiness_Audit]], [[Combat_Device_Integration]],
[[Combat_Example_Authoring_Workflow]] and [[Combat_Hardware_Test]] for existing evidence.

| Facility | Authoring/save | Preview | Public device export and hardware |
| --- | --- | --- | --- |
| Cardinal maps, collision, actors, Follow camera, chest/door, pickups | Existing public workflows | Existing | Existing dungeon has operator evidence; exact supported profile applies. |
| Ordered combat responses, groups, typed damage, seeded probability | Combat constructed through public operations | Qualified for the example | API140 admitted subset exported and native-tested. Operator installed/launched; packing overflow was fixed and user reports running without crashing. Full combat behavior is not yet confirmed. |
| Menu navigation, inventory counts/equipment drafts and suspension | Existing examples | Existing | Connected, with prior dungeon hardware evidence; combat effects of equipment/consumables are not implemented by these bindings alone. |
| Runtime text/graphical feedback | Existing facilities, subject to profile | Existing facilities | Choose and qualify supported bindings; combat currently has help/loss/win labels, no HP or hit/miss display. |
| Eight directions, neutral-latched movement and Inspect/Face gesture | Required extension/audit | Not claimed | Not claimed. Current example still uses A attack/interact and B menu. This plan does not change it. |
| Rich owned items, unidentified identities, charges/curses and selected-item actions | Partial foundations only; audit required | Full workflow not claimed | Full workflow not claimed. |
| Floor/run/profile lifetimes and new-run carryover | Properties and transitions are foundations | Full adventure not claimed | Room restart is not run persistence; full adventure not claimed. |
| Enemy abilities, traps, resources, progression, recruitment | Can reuse ordinary logic; specific authoring paths need construction | Not qualified as Chapter 1 mechanics | Not qualified as Chapter 1 mechanics. |
| Reliable device trading | Missing end-to-end public workflow | Not qualified | BLE scaffolding is not exchange support. |
| Browser logic debugging | Existing public debugging foundation | Supported subset | Debugging success is not firmware support or physical timing evidence. |

Preserve current project semantics/versioning. New direction values, input gestures,
item representations and lifetimes require explicit compatibility behavior and
migration where necessary. No automatic reinterpretation of old cardinal projects.
Do not advertise a feature as executable solely because it saves or previews.

## Milestones and GUI acceptance

All milestones include the common acceptance procedure below. Finish the device path
alongside each executable feature; do not accumulate a preview-only successor game.
Share contracts with GUI early for review, then deliver a tested milestone handoff.
Resolve authoring blockers before building the next stage on the affected facility.
Independent work can continue without treating a blocked stage as complete.

| Stage | Deliverable / requirements | From-empty Studio acceptance | Device acceptance |
| --- | --- | --- | --- |
| 0: reference and contracts | This matrix, physical-unit observations, versioned gaps | GUI/user review controls, data ownership and the first construction recipe; identify absent controls before coding around them | No new hardware claim; retain dungeon regression and record remaining combat checks. |
| 1: readable turns and combat | C1-01/02/03/04 and initial C1-06/07; eight directions, gestures, explicit Wait, HP and hit/miss/damage/defeat feedback | Place map/player/enemy; bind named inputs; author one event -> decision -> branch actions -> terminal State; connect visible health/results. Duplicate enemy without rewiring internals | Same source exported; verify each input/turn cost, diagonals, neutral latch, damage ordering, feedback, STOP2 and shell recovery. |
| 2: useful inventory/menu | C1-05/11/12/13 foundations | Add collectible potion; graphical item row/icon; select and consume it to heal; equip gear that changes combat; add a second item without a new machine per slot | Verify ownership, quantities/instances, atomic use, cancellation, capacity/empty cases, menu and shell interruption. |
| 3: exploration systems | C1-07/08/09/15/16 and XP/levelling in C1-06 | Author ranged targeting, one trap and reusable status behavior; bind warnings; configure another enemy ability and resource rule | Verify range/occlusion, traps, effect durations/order, recovery, oil/darkness and offscreen rules against confirmed reference. |
| 4: complete run | C1-10/19/20; lifetime and floor selection support | Create two floors first, then data-driven 30-floor progression; specify run/floor/profile resets and carryover visibly | Verify stairs, population/setup, deterministic layout selection, suspend/resume, death/new-run and victory carryover; budget representative large content. |
| 5: identification and recruitment | C1-12/13/14/17 complete | Author unknown item identity, charged/cursed gear, identify/cure actions, offer selection, negotiation and one-use ally; extend catalog by data/behavior bindings | Verify independent item state, seeded assignments/outcomes, resource debits, failed offers, ally lifetime and interruption rollback. |
| 6: communication and parity closure | C1-18 plus every unresolved requirement/content table | Author exchange eligibility, costs/results and usable failure feedback; complete all Chapter 1 menus, enemies/items/floors and preferences | Two-device exchange tests including disconnect/retry/recovery; physical-unit comparison of complete game loop and every requirement. |

Stages 3-5 may reveal a prerequisite in the item/lifetime foundation; revise that
contract explicitly instead of embedding private fixture wiring. Never remove a
reference feature merely to mark a stage complete. A 30-floor game also needs
measured memory/admission headroom, not just duplication of a two-floor fixture.

### Common acceptance procedure for every stage

1. Publish source contract, commands, discovery fields/defaults, bounds, diagnostics,
   ownership and compatibility behavior. Distinguish save, preview, export and
   operator-tested support. Publish missing capabilities as limitations, not options.
2. Construct the stage from an empty project using public operations. Raw art/audio
   imports are allowed; copying a completed logic graph or private binary is not proof.
3. Save/reopen incomplete intermediate work. Disconnect/delete/reconnect, undo/redo
   and invalid edits must preserve unrelated content. Strict Run/build report gaps
   at authored paths; editing and Save remain available.
4. Provide GUI a short manual construction recipe, expected diagrams, named bindings,
   visible results and debugger assertions. Author ordinary and reusable behaviors
   using consistent event -> decision -> branch actions -> terminal semantics.
5. The user builds/modifies it through Studio, including a second instance/content
   entry. Expose graphical page editing, selected-item binding, explicit Open Menu
   and ownership where needed. No hidden sender bridges or backend IDs to invent.
   Structural service tests alone cannot satisfy this usability acceptance.
6. Preview and export the same saved source. Exercise real installed loading,
   admission and firmware execution, then hardware controls/visuals/audio, shell,
   menu interruption and STOP2. Record display latency separately from return to
   sleep. Keep the measured 250 ms objective distinct from animation cadence.
7. Record evidence and remaining limits against requirement IDs. Hand off to GUI at
   every stage; if the workflow is unintelligible, the stage is not authoring-complete.
   Preserve canonical dungeon/pet regressions and previous projects throughout.

Do not add a parallel executor or let Studio calculate gameplay independently.
Debug traces should expose authored checks, actions, queued delivery and committed
state, including why an action did or did not consume a turn.

## First physical-unit questions

Before freezing the corresponding rules, check:
- Diagonal corner restrictions, adjacency/ranged obstruction and turning behavior.
- Whether blocked movement, inspection, trap reveal/disarm, chest use and item/menu
  actions consume turns; when enemies act relative to damage, recovery and poison.
- Enemy pursuit/activation offscreen and enemy ordering when several can act.
- Actual Chapter 1 menu categories, inventory capacity, stacks, charges, curses and
  identification scope; original numbers/formulas belong in authored data.
- Floor transition/reset details, population/layout selection and final victory.
- Sleep/confusion duration and movement effects, oil/darkness, negotiation outcomes,
  egg use, trade failure behavior and what survives suspension or loss of power.

Record unknowns rather than blocking all progress. Stage 1 can first make current
combat visible and expose the accepted input intents; uncertain rules remain clearly
marked until confirmed. No implementation is authorized by this document alone.

## Shared input and continuous-movement roadmap

See [[Input_Active_Gameplay_Plan]] for the coordinated roadmap. Its first two stages share normalized joystick and eight-direction foundations with C1-01/C1-02. Chapter 1 remains discrete and neutral-latched; continuous gameplay is an explicit alternative, not a change to reference rules. Later Chapter 1 milestones remain required.
