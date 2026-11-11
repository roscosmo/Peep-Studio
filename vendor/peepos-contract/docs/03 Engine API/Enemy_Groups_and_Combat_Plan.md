# Authorable enemies, ordered groups and targeted combat

Status: agreed plan, 2026-11-06. Baseline: API134, repository HEAD 5bf2e426.
Implementation update: API135 implements the versioned ordered gameplay-group
authoring/host-preview increment and same-Scene Enemy membership copying; see
[[Gameplay_Groups_Contract]] for supported operations and limits. Targeted combat,
probability, aggregation, browser qualification and device export remain future work.
API136 adds ordinary-response targeting and typed delivery to shared behavior inputs;
see [[Targeted_Inputs_Contract]]. API137 adds shared Enemy-to-bound-Target ordinary
machine delivery and receiver-owned variable application. These are host-preview
capabilities; browser qualification and device export remain pending.
API138 adds common probability nodes, seeded candidate-owned execution and debugger evidence; see [[Probability_Checks_Contract]]. Aggregation and the combat example remain outstanding, alongside browser/device qualification.
API139 adds read-only Any/All/Count decisions in ordinary responses and typed helper flows; see [[Group_Aggregation_Contract]]. Combat example construction and browser/device qualification remain outstanding.
A separate API139 combat arena now exercises public construction and the core combat loop; see [[Combat_Example_Authoring_Workflow]]. Chest/key/door progression, walk-on pickups, inventory menus and audio are now integrated through public operations. A second room, browser parity and device qualification remain outstanding.
No canonical project migration is authorized by this plan.

## Objective

An author builds one complete Enemy, places independent copies, and addresses
those copies through explicit gameplay groups and spatial targeting. The Enemy
is the placed object; Patrol is its reusable behavior. The dungeon demonstrates
these general facilities rather than introducing a separate combat executor.

Keep event -> decision -> branch actions -> State/Stay terminal semantics.
Use the existing transaction evaluator, ownership rules, bounded event execution,
preview debugger and eventual device runtime. Studio must not implement targeting,
random rolls, group scheduling or damage semantics independently.

## Decisions confirmed by the user

1. Gameplay groups have an explicit authored recipient order. Newly copied members
   append by default; the author can reorder them.
2. Each enemy finishes its turn and queued consequences before the next enemy
   starts. Group completion occurs after the last participating member settles.
3. Multiple eligible targets in the queried cell reject the transaction. There is
   no arbitrary first-match selection. An empty cell has an authored No target path.
4. Enemy runtime state resets to authored defaults on room entry, including an
   explicit room restart, for this slice. In-game menu and system-shell suspension
   preserve it. Persistent enemies across room entries are deferred.

## Existing facilities and missing connections

| Area | Existing API134 support | Extension needed |
| --- | --- | --- |
| Complete actors | Duplicate/place authored assembly, independent instance State/properties, shared assets/behavior, explicit template overrides | Gameplay membership copying and qualification of the new combat assembly |
| Property ownership | Writable Self bool/int32 properties; explicit writer admission | Typed selected-recipient delivery, not arbitrary cross-object writes |
| Groups | Visual groups only; hiding does not stop logic/collision | Ordered gameplay membership, eligibility, sequential delivery and completion |
| Spatial checks | Destination clear/blocked and bound-Target adjacency | Moving-target query yielding a typed usable reference |
| Interact ahead | Stationary recipients and configured queued input | Not a replacement for moving-enemy selection or returned target identity |
| Messages | Fixed recipient and named event; no payload | Typed arguments and dynamic selected-recipient addressing |
| Randomness | Deterministic legacy weighted ordinary routes | Probability decisions in ordinary/shared response graphs and debugger evidence |
| Aggregation | No gameplay-group Any/All/Count | Bounded queries independent of event delivery |
| Persistence | Scene activation recreates world defaults; suspension preserves values | Expose and test the agreed reset policy; no new persistent-world facility |

Existing public commands remain useful: scene.actor.duplicate, scene.actor.set_position,
scene.actor.set_bindings, project.actor.inspect, project.actor_template.capture,
scene.actor_template.place, template override/reset/apply operations, scene.response.set,
and project/Scene behavior-library operations. Existing complete assembly limits
include one behavior per entity and exclusions for nested/runtime-spawned objects,
pickup/menu assemblies and explicit execution-scope partitions. Do not imply those
restrictions disappear merely because a gameplay group exists.

Authoring/save, native preview, browser qualification and device export are distinct
capabilities. In particular terminal_order_v1 is not currently device-exportable.
Restricted older map export support does not grant export to this new combat model.
Parent/nested discovery export flags and stale schema descriptions identified in the
assessment must be reconciled against actual supported profiles, not broadened blindly.

## Complete Enemy assembly

An Enemy includes artwork/presentation, world placement, occupancy configuration,
authored property defaults, one reusable behavior and its explicit external bindings.
It can also declare gameplay-group membership. Health, blocking and turn eligibility
are authored properties/rules, not special dungeon globals.

Copy/place creates new entity, instance and owned-component identities. Self
references follow the copy; behavior definitions and assets remain shared. Copy
authored defaults, never current preview Health, RNG outcomes or execution State.
Preserve applicable external bindings visibly; do not infer a different target,
output receiver or property writer. Explicit independent-copy operations remain
separate from sharing a definition or overriding template component defaults.

Gameplay membership is explicit placement configuration, separate from visibility
membership. Duplicating into the same Scene preserves selected gameplay membership
and appends to those ordered groups. Cross-Scene placement must explicitly bind
Scene-local groups; it must not match groups by display name or invent them.
Templates may expose those bindings but must not capture another Scene's group identity
as a universal reference. Incoming per-enemy turn wiring is unnecessary once the
controller uses the group operation; legacy incoming connections are not silently
converted or copied on top of that operation.

## Gameplay groups and bounded completion

Groups belong to a Scene and identify placed entities with explicit compatible
behavior receivers. Membership is unique within a group and ordered in source.
No object-name convention, implicit global broadcast or visibility coupling.

The group operation captures ordered member identities at dispatch. Authored
membership edits affect a later execution view, not a pending transaction. Runtime
spawn/removal or arbitrary membership mutation is outside this first slice.

Immediately before each member's turn, evaluate its authored eligibility against
current tentative transaction values. A defeated/disabled member is skipped with
recorded evidence. A missing or incompatible receiver is a readiness error, not an
eligibility skip. Broken references remain visible at authored paths.

The group invokes members sequentially. Finish the current member's handler and
its causally queued consequences before advancing to the next member. Ordinary
messages inside that work retain existing queued ordering; do not globally replace
FIFO with recursive synchronous sends. Implementation must represent bounded
continuation/completion ownership explicitly in the existing executor.

A group action must expose an explicit completion continuation to its caller. Do
not implement it as two ordinary sends or an author-maintained acknowledgement
counter. The caller cannot execute its post-group continuation before the group
operation settles. Empty/all-ineligible groups complete with zero deliveries.

Settlement here is logical execution, not waiting for an animation or sound to
finish. Effects remain buffered under existing publication rules. The initial
operation is bounded and non-waiting; nested group dispatch is deferred. Admission
must account for member count, expanded handler work, queued consequences, writes
and effects. No unbounded loop, heap growth or hidden retry is permitted.

Member settlement is not a partial world commit. The initiating transaction owns
the candidate changes: failure in a later member or continuation rolls back earlier
member writes, State changes, RNG changes and unpublished effects. Debugger evidence
must distinguish completed member work from committed game state.

## Target selection and typed delivery

Provide a group-filtered query for the cell ahead of an actor, using its world
position and named facing. Preserve existing bound-target adjacency checks for the
enemy-to-player case. General radius/path queries are deferred.

Query against current tentative positions and eligibility, including offscreen
members. Zero matches follows No target. One match produces a typed entity/receiver
reference. More than one eligible match rejects the root transaction with query and
candidate identities. Unlike stationary interactables, moving targets cannot rely
only on initial-placement overlap checks.

The selected reference is scoped to the current transaction and identifies the
same entity through subsequent decisions and queued delivery. Do not re-run the
spatial query when delivering damage. It is not a persistent pointer, integer world
slot, or author-managed scratch coordinate. Invalid references reject rather than
being interpreted as no target. Runtime entity destruction is outside this slice;
defeat changes eligibility and state rather than destroying identity.

Extend declared inputs with typed arguments sufficient for target-directed damage.
Validate the receiver, argument types and ownership before execution. Propagate the
captured target through typed calls/branches without shared relay variables. Sender
identity, if exposed, must be an explicit typed contract rather than an implicit
permission to inspect or write any sender property.

The selected Enemy's behavior owns and writes Self Health. Player never receives
write authority over Enemy Health. The same rule applies when an enemy attacks
Player: deliver to Player's declared owner. Damage amounts and consequences remain
authored logic. Use existing property/value bounds; invalid writes fail atomically.

## Authored probability and defeat

Add a probability decision to the common ordinary/shared response grammar, with
explicit Success/Miss continuations and configurable validated probability. Reuse
the existing deterministic random facility where compatible. Specify seed scope,
reset, endpoint probabilities and draw consumption in the versioned source contract
before implementation; do not assume legacy weighted-route behavior automatically
supplies the new node. Expose the actual draw, threshold and selected branch.

RNG changes belong to the candidate transaction. Abort/rejection restores its prior
state; inspect and rendering do not consume draws. Identical source, seed, inputs
and time advances must produce identical native/browser outcomes.

Defeat is authored: for example Health <= 0 -> Defeated, set Blocks movement false,
set Takes turns false, optionally play feedback. Graphics visibility is independent.
Stopping turn participation does not implicitly hide the actor, and hiding it does
not implicitly remove occupancy or stop behavior.

Any/All/Count are bounded group queries over an authored supported predicate and
current tentative state. They do not send events. Planned empty-set semantics:
Any=false, Count=0, All=true. Document that All=true does not prove a group is
nonempty; combine with Count when needed. Record the predicate, evaluated membership
and result. These details must be reflected in discovery/schema before GUI enables them.

## Dungeon rules and lifecycle

Preserve the existing dungeon as a regression reference. Build the replacement
through public operations in a separate test project until qualified. It retains
map/camera, chest/door, pickups/inventory, menu and room transitions as applicable.

The new combat slice replaces adjacency-implies-loss with explicit authored rules:

- Successful Player movement starts one ordered Enemies turn operation.
- Blocked movement does not consume a turn, preserving the existing rule.
- A queries the cell ahead; on a selected target, authored attack logic decides
  hit/miss and sends damage to that target.
- An enemy's turn checks Player adjacency; adjacent -> authored attack, otherwise
  -> its authored patrol movement.
- Loss follows Player Health, not adjacency alone.

Attack chance, damage, misses consuming turns, no-target turn consumption and
feedback are fixture parameters/rules to specify during authoring, not engine defaults.

Room entry/restart creates Enemy State/properties from defaults. Menu and shell
suspension do not invoke that reset. Shell entered from a menu resumes the menu with
both game and menu state intact under the existing focus/audio protocol. This enemy
reset policy does not change existing package-variable or inventory lifetime.

Scene exit, restart or menu opening during an unfinished group transaction must
follow the existing safe-boundary rules or produce an explicit unsupported diagnostic;
never silently continue remaining enemies in a different activation. Define admission
for these combinations before exposing them. Lifecycle support is not inferred from
ordinary event support.

## Implementation sequence

1. Version the contracts and fix misleading discovery descriptions. Publish planned
   versus supported fields without granting execution/export. Add compatibility fixtures.
2. Add explicit gameplay groups, membership editing/copying, ordered eligible delivery
   and completion. Prove with patrol-only turns before adding combat.
3. Add moving-target selection and typed recipient delivery. Use guaranteed fixed
   damage initially to isolate identity, ownership and rollback from randomness.
4. Add authored defeat, occupancy/participation changes and Any/All/Count queries.
5. Add common probability decisions and deterministic debugger evidence.
6. Rebuild the combat dungeon through public operations from an empty project; qualify
   browser behavior and Studio's actual construction workflow.
7. Connect/admit device export for the exact new contract and qualify the same source
   on hardware. This is a separate milestone, not an automatic consequence of preview.

Each increment updates schema, discovery, commands, validation, native preview,
debugger evidence and tests together. Keep legacy source readable and unchanged;
conversion is explicit and reversible. New command names/API revisions are not
reserved by this document. Do not publish guessed operations as existing support.

## Bottom-up acceptance workflow

Use only public operations and shared asset inputs, never private binary assembly,
completed-graph replay or direct edits of compiler output.

| Step | Author operation | Required observation |
| --- | --- | --- |
| 1 | Create a project, Scene and map; place Player | Valid initial State/entry and map/camera; no generated enemy logic |
| 2 | Place Enemy A with artwork and property defaults | Incomplete behavior/binding work saves and reopens; readiness identifies gaps |
| 3 | Attach Patrol and occupancy; bind Player explicitly | Self/Target references and independent writable Health are inspectable |
| 4 | Create Enemies and add A; author successful-move group turn | One turn rule, explicit group receiver/input and completion continuation |
| 5 | Copy A to B and C; change positions | Fresh identities/defaults, shared behavior/assets, ordered appended membership; no controller edit |
| 6 | Reorder C before B and run | Observed turns follow authored order; each member's consequences finish before the next |
| 7 | Author Player's ahead query and fixed-damage attack | Selecting B changes only B Health; empty cell takes No target |
| 8 | Author enemy adjacency attack versus patrol branch | Attack and movement remain ordinary inspectable branches |
| 9 | Author Defeated, collision/participation and aggregation | Defeated B can remain visible, no longer blocks or takes turns; counts reflect predicates |
| 10 | Add probability decisions | Native/browser reproduce recorded rolls and branches for the same seed/input history |
| 11 | Add/use pause menu, shell, restart and room change | Pause preserves Enemy state; room entry/restart resets it; input ownership remains usable |

At every step: undo/redo, explicit Save, reopen and project archive round trip must
preserve source identities, bindings and order. Save unfinished construction checkpoints
as well as completed steps. Structural/type-invalid commands fail atomically; valid
incomplete source retains authored-path readiness diagnostics. Do not silently select
replacement references, generate relays or remove unrelated gameplay to make it run.

Run additional adversarial cases:

- A queues damage/defeat affecting B: its consequences finish, then B's eligibility
  is checked and a skipped turn is recorded. A final continuation sees settled work.
- A/B both match the attack cell: reject with both identities and no retained damage,
  RNG change, State change or published effects.
- A later member fails: earlier tentative Health/movement/State changes roll back.
- Missing/incompatible group receiver: precise readiness location, not silent skip.
- Group operation exceeds admitted work/queue/storage bounds: deterministic refusal.
- Empty group and all-ineligible group: zero deliveries and one completion.
- Multiple selected attacks: no target-reference leakage between transactions.
- Health/State divergence between copies survives menu and nested shell suspension.
- Restart during feedback retains a usable lifecycle and resets only the documented data.
- Legacy canonical pet/dungeon tests and egg export behaviour remain unchanged.

## Debugger and qualification evidence

Use existing authored locations, instance identities and revision checks. Add evidence
for captured group order, member delivery/skip reason, per-member consequence completion,
selected target/matches, probability draw/branch, typed payload and affected owner writes.
Keep pending values separate from committed values. Show rollback explicitly.

Logic Step must expose the relevant authored operations; State Step and Continue must
respect group continuations and existing breakpoints. Inspect performs no queries,
random draws, deliveries or property writes. Audio/display remain commit-controlled.

Native tests establish semantics. Browser-worker tests must compare the same seeded
scenarios, target identities, order, writes and rollback with native execution. Test the
actual GUI construction/debugging workflow on desktop and Android separately; neither
structural tests nor a hand-built final graph prove usability.

Device export needs matching transport, storage/admission and runtime support plus
operator tests of combat, menu/shell recovery and STOP2. Measure input-to-display and
input-to-yield separately; the 250 ms objective is measured, not inferred from host tests.

Deferred: runtime spawning/destruction, nested group operations, persistent-world enemy
state across room entry, general radius/path queries, asynchronous/waiting turns and
new multi-behavior assembly composition. None is silently emulated by Studio.

## Combat arena progression increment

The separate combat example now composes chest/key/door interaction, Potion/Shield
pickups, inventory-bound menu entries and audio with combat through public commands.
See [[Combat_Example_Authoring_Workflow]] for construction order and exact rules.
The single arena ends at Won after using the unlocked door with both Enemies defeated;
second-room entry and browser/device qualification remain outstanding. Canonical
pet/dungeon source and their compatibility fixtures are preserved.
