# Authorable dungeon: Engine facilities, reusable objects and Pause Menus

Chapter 1 target and staged GUI/device acceptance: [[Dungeon_Quest_Chapter_1_Plan]] (2026-11-11). This follow-on plan preserves the canonical dungeon and does not change this document's existing capability claims.

Follow-on plan, 2026-11-06: [[Enemy_Groups_and_Combat_Plan]] specifies complete Enemy reuse, ordered gameplay groups, target-directed combat and a from-empty acceptance workflow. This is planned work, not API134 support; existing dungeon behavior is preserved until explicit qualification.

API114 authoring foundation: [[Incremental_Authoring_Foundation]] adds opt-in
independent maps/entities and saveable unfinished source. Existing dungeon source
is preserved. Actor/template and visibility-group editing now use independent
entities; host acceptance and remaining device boundaries are documented there.
The device qualification below is unchanged.

Status: accepted implementation design, 2026-10-27. This document does not grant
capabilities. Discovery must distinguish planned, editable, previewable,
qualification-only and publicly exportable features.

Current implementation status, API112 / 2026-11-04: the supported authored map
subset has public service/CLI export, installed resource admission and completed
operator hardware checks. This includes configured camera Follow, approach-aware
interaction, graphic hierarchical menus, pickup inventory, output receipts and
per-map White/Black base colour. See [[Studio_Authored_Map_Export]] and
[[Authored_Dungeon_Hardware_Acceptance]] for exact support and evidence.

The former 65,920-byte Scene refusal was resolved by separating Scene/Display
budgets and scaling behavior storage. Current canonical Cortex-M33 preparation
uses 60,952 of 65,536 Scene bytes per room; this is reference admission, not a
capacity guarantee for arbitrary games. The user has delivered the GUI handoff;
Studio's from-empty usability acceptance remains separate.

Runtime camera actions, facing-relative/explicit-cell destinations, general
world/layer/group visibility, interaction No target delivery and legacy list/menu
scope forms remain outside the device profile. The full design below includes
future facilities; discovery and project readiness distinguish them. Prior status
preambles are preserved in [[Peep_Studio_Backend_Handoff_History]].

## Objective and ownership

Make the dungeon constructible and understandable through ordinary authoring
operations while preserving tested gameplay and reusing the existing runtime.
The current dungeon is the behavior reference, not the authoring specification.
Internal bridges, numeric operands and memory layout must not become additional
designer tasks. Automated reconstruction of completed graphs alone is not proof
of bottom-up usability.

PeepOS owns source contracts, validation, compilation, preview/runtime semantics
and capability discovery. Studio owns editing, hierarchy presentation and
selection-based tracing. Authors own game rules, conditions, order, content and
explicit external bindings. Prefabs remain source assemblies, not firmware
objects. There is no new Scene type, parallel executor or package power policy.

Authorities: [[Authority_and_Invariants]], [[Game_Authoring_API_Contract]],
[[Input_Focus_API_Contract]], [[State_Scene_World_Entity_and_Turn_Contract]] and
[[Shell_and_UI_Navigation_State_Machine]]. Existing shell suspension is a reuse
reference, not proof that gameplay/menu scopes already exist.

## Map, actor and camera model

Adding a map supplies its world grid and one camera, not a player or game logic.
The initial grid derives from import; future Studio map building uses the same
validated source model. Non-map Scenes require neither map nor camera. Actors
have world positions; HUD/menu objects have screen positions.

The first-class camera has Manual/Follow mode, an optional actor target, offset
and map clamping enabled by default. Follow resolves after accepted transaction
position changes and before presentation, including the first spawn viewport.
Look at positions immediately and enters Manual mode; Follow resumes tracking.
Authors do not create a competing camera-coordinate writer to use this component.
Existing authored camera flows remain supported for older projects.

Facing is a named Up/Down/Left/Right semantic, not user-authored integer mappings.
Directional presentation may bind to facing independently of machine State.

Movement remains an explicit check-destination -> move-to-destination workflow.
Destinations can be an adjacent cell in a named direction or facing, or an
explicit world-grid cell. Engine queries cover terrain, bounds and optionally
blocking actors. Check and move use the same resolved destination in the bounded
transaction; there is no stale cross-event result or author-managed scratch pair.
Bounds block; invalid queries reject rather than mean clear. Authors choose
facing order, turn consumption and blocked outcomes. Low-level position writes
remain available and do not automatically acquire collision semantics.

Dungeon policy remains: face attempted movement, move only if clear, give patrols
a turn only after successful movement. Grid steps are the first implementation.
Smooth/sub-cell movement and timed Pan to are deferred, requiring explicit
timeline, execution and power qualification; do not assume cosmetic animation
semantics suffice for interactive timed movement.

## Interaction, events and complete object reuse

Actors explicitly configure interaction eligibility and permitted approach
sides. Interact ahead of Player finds an eligible adjacent actor using position
and facing and delivers its declared interaction input. No target is a no-op
with an optional authored response. Ambiguous overlapping eligible targets are
rejected, not selected arbitrarily. This dungeon chest permits approach from
below with Player facing Up; that is content configuration, not a chest rule.

Event authoring selects the actual machine or behavior instance and its input.
Ordinary instance delivery requires no manually created sender forwarding event
or bridge. Reusable behavior outputs such as Opened/Caught are explicitly bound
per instance to game-level receivers. Delivery stays queued, ordered and bounded,
not synchronous. Compiler routing may reuse the existing implementation, with
diagnostics mapped to author-facing actions. Existing low-level authored routing
remains readable; conversion is explicit, never a silent source migration.

Callable flows remain inspectable action sequences with optional decisions.
This plan does not grant nested calls, loops, waits or unrestricted shared-local
presentation actions. The game still authors its turn order: player, camera,
both patrol movements, then both adjacency checks. No automatic enemy turn rule.

A prefab assembles world placement defaults, visual/animation/sound references,
behavior references, local parameters, collision/interaction settings and named
external bindings/outputs. Placing another chest creates independent state without
rewiring its internal assets. Behavior definitions and asset data remain shared.
Prefab changes propagate except through explicit instance overrides. Reset
override and Make independent copy are explicit operations. Never silently detach,
drop overrides or repair missing references. Nested prefabs/runtime spawning are
outside the first slice. Scene logic remains traceable through bindings, not an
implicit object-owned execution hierarchy.

## Visibility and menus

The 2026-10-30 [[Menu_Component_Contract]] refines this section: Menu is a
first-class Scene component with pages, entries, shared navigation, typed drafts
and hierarchical Back behavior. It reuses the existing pause lifecycle. The
current two-State Equipment menu is a compatibility/reference implementation,
not the scalable authoring model. Component source/preview/runtime support is
still to be implemented; ordinary custom State menus remain supported.

World visibility is a parent switch over map backgrounds and world actors,
excluding screen-space UI. Layer and actor/group visibility remain independently
editable. Restoring the world preserves those child settings. Visibility does
not change collision, interaction eligibility or gameplay activity.

Hidden visual layers must avoid composition and unnecessary visual reads while
retaining collision data needed by logic. A covering white panel is not implicit
occlusion optimization. Restoring the world may need bounded preparation; publish
coherently before restoring gameplay input.

Pause Menu is a Menu component mode using engine-supported gameplay suspension
and input takeover. Reusable presets may later configure that component; authors
do not assemble manual disable lists. Initial defaults:

- One in-game modal menu; submenus stay in its menu scope.
- Menu receives normal gameplay controls; system-reserved controls retain priority.
- Gameplay machines, relative timers and visual/effect timelines freeze with
  state and remaining durations retained. Menu logic/timers/presentation run.
- Gameplay audio stops without replay on return; menu sounds remain available.
- Full-screen menus hide the world by default; a visible frozen world is optional.
- B backs out of submenus; B at the base menu closes it.
- Inventory choices are staged in menu-owned state. Confirmed changes go through
  the declared gameplay owner before input resumes; cancellation leaves gameplay
  unchanged. Applying changes respects single writers and does not imply a turn.
- Ordinary close does not reload the Scene, re-enter States, restart timers or
  replay accumulated inputs.

Open/close are bounded transitions at safe transaction boundaries, not waits for
an entire animation. Accepted work settles or cancels through its existing owner
before suspension commits. Shell suspension while a menu is open resumes back to
that menu. Prevent held/open/close controls leaking to restored recipients.
System time does not freeze; wall-clock schedules retain explicit reconciliation,
not frozen-relative-timer behavior or unbounded catch-up. Failure must preserve
a coherent usable state and escape path; input ownership must never strand.

A Live Overlay deliberately retains running gameplay while taking input. It is
an explicit alternative to Pause Menu. Input focus, simulation suspension and
visibility are separate facilities; none silently implies the others.

## Delivery sequence and status

Historical implementation sequence: the dated increment descriptions below record
what was connected at each checkpoint. Statements such as export unavailable or
Pause Menu pending apply to that checkpoint only. They do not override the current
API112 support matrix above. Technical contracts remain relevant unless explicitly
superseded; a planned capability still requires discovery support before use.

### Reuse and missing connections

| Area | Existing facility to reuse | Missing connection, not an existing capability |
| --- | --- | --- |
| Events and instances | `instance_source`, `instance_routing`, `instance_preview`; independent local state and bounded mixed queue | Direct sends, opt-in input/output roles and named facing connected for host editing/preview; device qualification remains |
| Movement/interaction | Typed world operands, resident terrain/occupancy, adjacency and ahead queries | Cardinal/facing-relative/explicit-cell destinations connected for Scene and behavior-local editing/preview; approach-aware interaction connected; firmware connections remain |
| Camera/visibility | World-position bindings, camera offsets, map composition and object visibility | Camera, world/background-layer masks and actor groups connected for host editing/preview; device preparation/restoration remain |
| Pause Menu | Input-focus contract, existing package shell pause/drain, timer/presentation suspension | Independently running menu scope, gameplay audio stop, input barriers and owned staged-change application |
| Object prefabs | Shared behavior definitions, independent instance state, imported properties and asset references | Complete assembly source, external bindings, inheritance/override/reset/copy operations |

Runtime remains the transaction owner for gameplay state; Display, Audio,
Storage and Input keep their existing peripheral/work ownership. Compiler
convenience must not let one scope mutate another scope's state or directly
operate those owners. In particular, whole-package shell suspension is not a
drop-in menu implementation: it also stops the logic the menu needs to run.

| Milestone | Deliverable | Initial status |
| --- | --- | --- |
| 1 | This contract and linked Studio guidance | Documented |
| 2 | Direct event recipients, behavior outputs and named facing | Connected for editing/preview; no public device export or new hardware qualification |
| 3 | Destination/movement and interaction approach authoring | Cardinal/facing-relative/explicit-cell check/move for ordinary and shared machines, and stationary-instance interaction connected for host editing/preview; device support pending |
| 4 | Camera and world/layer visibility facilities | Camera, world/background-layer visibility and actor groups connected for host editing/preview; device support pending |
| 5 | Gameplay/menu scopes and Pause Menu lifecycle/audio | Planned |
| 6 | Complete prefab assembly, inheritance and overrides | Planned |
| 7 | Bottom-up canonical reconstruction and hardware qualification | Planned |

Each increment updates schema, discovery, editing, validation and preview
together. Runtime/export claims require their own connected and qualified path.
Keep old projects readable; conversions must be explicit and reversible. Preserve
bounded transactions, static admission, peripheral owners and Platform sleep
selection. No clocks, power policies or memory budgets change implicitly. Record
working-tree build provenance rather than attributing unrelated pending changes
to a small checkpoint. Studio implements published operations, not private binary
assembly. Freeze the existing canonical source as the regression reference until
its replacement satisfies these operations; do not rewrite it ahead of support.

### First connected increment: actual-recipient event sends

Scene transition actions and callable flow action nodes accept:

```json
{"kind":"send_event","instance_ref":"patrol_b","event_ref":"turn"}
```

The existing ordinary-machine form remains unchanged:

```json
{"kind":"send_event","machine_ref":"round","event_ref":"caught"}
```

Exactly one recipient field is required. Instance events are resolved against
that instance's behavior, not the enclosing Scene's event list. A bound outgoing
event cannot be selected as an input. Unknown/ambiguous recipients and missing
inputs reject the edit atomically with `INSTANCE_EVENT_INVALID` and an authored
route/flow action location. No authored forwarding event or static bridge is
needed for direct sends. Existing query bridges and legacy static bridges remain
readable; interaction-ahead authoring is described in the connected increment below.

`scene.machines.set` and `scene.flowcharts.set` remain the editing commands.
Discovery publishes `event_addressing` under Scene machines, flowcharts and
instance behaviors, with `schemas/authoring/send-event-v1.schema.json`.
`instance_send` explicitly distinguishes editing/host preview from unavailable
public device export and unqualified hardware support. Host preview still
requires map bindings in every Scene. The service API envelope remains API93;
clients must inspect the capability, not infer it from the API number.

Lowering operates on a private copy, generates collision-free queue endpoints,
and reuses the existing mixed routing table without adding machine slots or
changing synchronous/queued semantics. Repeated sends retain multiplicity and
action order. Generated endpoint names never appear in saved authored source.
The qualification encoder uses the same lowering, but this is not hardware
qualification or an export grant. Queue/work limits still apply; compiler-level
resource diagnostics remain distinct from source-reference diagnostics.

The canonical project has deliberately not migrated yet. Regression tests apply
an explicit direct-send edit to copies, verify persistence/undo/redo and preview,
and compare independent patrol states, loss feedback and queue bounds with the
reference. These tests are not completion of the full bottom-up acceptance below.

### Second connected increment: behavior interfaces and named facing

Version-3 behaviors may opt into an explicit interface. The names refer to their
existing local event declarations, including those events' display labels:

```json
"interface": {"inputs": ["turn", "check_target"], "outputs": ["caught"]}
```

Inputs and outputs must be distinct and unique; other declared events remain
internal. Direct sends and legacy static/query bridges must target inputs.
Output events cannot have local handlers. Behavior actions emit an output with
`{"kind":"emit_output","event_ref":"caught"}` instead of pretending to send
to Self. Each instance connects it using the existing `outgoing` source records.
Only declared outputs may be bound there. An unbound output is a bounded no-op;
it is not a broadcast or an implicit error. Local internal event sends remain
available. Omitting `interface` preserves the legacy event interpretation, so
conversion is explicit and reversible rather than inferred from existing wiring.

World-reference declarations and version-3 behavior properties may declare
`"semantic":"facing"`. It requires an integer actor property (Self in a
behavior), with a valid cardinal default/override. There is no new mutable
string type or extra machine. Actions and comparisons use named directions:

```json
{"kind":"facing.set","reference_ref":"facing","direction":"up"}
{"kind":"facing.compare","reference_ref":"facing","operator":"eq","direction":"up"}
{"kind":"facing.set","property_ref":"Facing","direction":"left"}
```

Scene transitions, callable flows and presentation-selector predicates use
`reference_ref`; behavior routes use `property_ref`. Comparisons permit EQ/NE
only. Existing writer permissions still apply. Numeric/arithmetic operations on
an opted-in reference are rejected; numeric properties without the semantic are
unchanged. Instance writers must agree with facing semantics on their bound
world property. Legacy ahead-query mappings must agree with the named cardinal
mapping when using a semantic-facing reference.

Storage remains the existing integer property representation. The backend owns
the mapping (Left 0, Right 1, Up 2, Down 3); discovery exposes `storage_values`
for adapters reading/editing imported defaults and interpreting existing numeric
preview property snapshots. Studio shows names, not an integer-mapping task.
Named import-default commands and automatic actor construction are not added by
this increment. Defaults and edits are validated before publication, including
offscreen instances; invalid facing never means an arbitrary direction.

Discover `scene_machines.instance_behaviors.interfaces` and
`scene_machines.facing` (also under flowcharts and instance behaviors). The new
schemas are `behavior-interface-v1.schema.json` and `facing-operation-v1.schema.json`.
The existing editing commands, save/load and undo/redo persist the authored forms.
Host map preview lowers them through the same bounded queues, operands and
selectors. Tests compare compiled logic/operands/routing with the equivalent
legacy source and exercise preview facing, patrols and loss feedback. Neither
byte equality nor host preview proves device lifecycle/timing qualification.
The canonical source and firmware are unchanged; public export remains unavailable.

### Third connected increment: checked grid destinations

Scene machines and callable flows can declare a destination without scratch
coordinates, a collision-result variable or a hidden movement machine:

```json
"destinations": [{
  "destination_id": "player_right",
  "entity_ref": "object:2",
  "cell": {"kind": "adjacent", "direction": "right"},
  "include_actors": true
}]
```

The actor must have a map occupancy declaration. Its coordinates and cell size
come from those validated bindings, not a separately authored pixel increment.
Use the same destination in the condition and action:

```json
{"kind":"destination.clear","destination_ref":"player_right"}
{"kind":"destination.move","destination_ref":"player_right"}
```

`destination.blocked` is the complementary condition. Conditions belong in route
`guards` or flow decision branches' `world_guards`; moves belong in route/outcome
actions or flow action nodes. `scene.machines.set` edits declarations and routes;
`scene.flowcharts.set` edits callable flow use. Discovery publishes
`scene_machines.destinations` and `flowcharts.destinations`, referencing
`schemas/authoring/destination-v1.schema.json`.

The compiler requires a clear check on **every** path reaching a move. The check
and move must remain inside one route response or one callable flow. A flow does
not inherit a caller's check, and calling a flow invalidates the caller's prior
checks. No check survives queued event delivery or another input. After a move,
another move needs another clear check. At a flow join, only checks established
on every incoming path remain valid. A default/blocked branch does not imply a
clear result.

Writes to registered actor coordinates or conditional-solidity properties
invalidate prior checks. This first compiler conservatively invalidates all such
checks on any occupancy write, even for terrain-only destinations. Facing,
camera and presentation changes do not invalidate fixed-cardinal destinations. The
existing single-writer rules still apply to movement. An unsupported or unsafe
construction rejects atomically with `DESTINATION_INVALID` and the authored
route/flow/action location; Studio should guide the author to put the clear check
after the intervening write, not add hidden retries or scratch variables.

This proof keeps the actor origin and blockers unchanged between the check and
move. Fixed-cardinal destinations use existing collision and world-add primitives;
the facing-relative extension below additionally protects the facing dependency.
There is no saved query result or new mutable runtime state.
Invalid runtime query data rejects the transaction, rather than permitting a
move; bounds and painted walls block, as do blocking actors when requested.
Raw world-position actions remain available and retain their existing behavior.
Facing changes, render requests, events and turn consumption are still authored;
the engine does not add them to a destination move.

Adjacent named-cardinal, facing-relative and explicit-cell Scene destinations are connected.
Behavior-local destinations remain unadvertised; approach-side interaction is
covered below. Destination extensions
must preserve resolution lifetime, not just rewrite coordinates independently.
Public device export reports
`DESTINATION_DEVICE_UNAVAILABLE`; no firmware or canonical dungeon changes are
included and no hardware qualification is claimed.

Tests construct the new movement flow and routes from empty executable graphs
through public commands, reusing only the existing asset/map/State scaffold.
They cover persistence, undo/redo, preview, bounds/walls/actors, all cardinals,
terrain-only checks, staged-position rechecks, invalid-query rollback and unsafe
path rejection. Equivalent legacy collision/add logic compiles to identical
logic/operand bytes. This is not the full empty-project/prefab acceptance below.

### Facing-relative destination extension

A destination can use the actor's current facing instead of a fixed direction:

```json
"cell": {"kind":"adjacent", "direction":"facing", "facing_ref":"player_facing"}
```

`facing_ref` must declare `semantic:"facing"` on that same actor's integer
property. The declaration does not change the actor's facing. One ordinary flow
can now check and move forward for all four directions. A write to the used
facing reference invalidates its prior clear check; turn before checking, or
check again after turning. Changing an unrelated facing reference does not
invalidate the destination. Both coordinate references must belong to the same
declared writer, since either axis can be selected at execution time.

The existing host transaction evaluator resolves the cardinal direction, checks
terrain/bounds/occupancy and performs one selected-axis step atomically. It
revalidates the destination at the action as a defensive check; there is no
fallback move or hidden retry. Invalid facing, missing query context, journal
exhaustion or overflow reject the candidate transaction and its preceding
staged writes. Source path validation ensures the position, blockers and used
facing cannot change between check and move. No result is retained across events.

The low-level `collision_queries` form also accepts `direction:"facing"` with
the same `facing_ref` requirement. Discovery exposes it under collision queries
and sets `destinations.facing_relative=true`; `explicit_cell` is also true after
the extension below. This increment left `behavior_local` false; API110 connects
it under [[Actor_Groups_and_Behavior_Destinations]]. Existing numeric facing defaults and fixed-cardinal
source retain their previous interpretation. Persistence and undo/redo use the
same public commands; there is no source migration.

Private host operand revision **WOP1 v5** carries facing query kinds 3 (terrain)
and 4 (terrain plus actors). The existing query record stores the facing binding
in its dx field and a reserved zero in dy. The binding must be integer property
storage; source validation additionally proves it belongs to the actor. Action
7 stores the query index and its X binding, with a common non-read-only X/Y owner;
the evaluator writes only the chosen coordinate. Earlier operand revisions
reject these kinds/opcodes. Shared-instance ownership analysis counts both
possible coordinate writes.

This revision is **host-only**, not a firmware format upgrade. Both the hardware
qualification encoder and native Scene-envelope encoder explicitly reject it
with `FACING_DESTINATION_DEVICE_UNAVAILABLE`. Existing v1..v4 output and the
tested canonical dungeon are unchanged. Firmware support and hardware timing
qualification are separate work; do not flash an egg based solely on host tests.

### Explicit grid-cell destination extension

```json
{"destination_id":"landing", "entity_ref":"object:2",
 "cell":{"kind":"cell", "x":8, "y":6}, "include_actors":true}
```

`x` and `y` are zero-based **map-grid cell indices**, not pixel coordinates.
This first slice accepts signed integer literals, not variables or expressions.
Map grid dimensions produce the world coordinates; both products must fit signed
32-bit storage. Negative or beyond-map cells within that representable range
produce **blocked**, not clear. Malformed cells and coordinate overflow are
source errors. The querying actor must still have valid grid-aligned coordinates.

The same `destination.clear`/`destination.blocked` guards and `destination.move`
action are used. The move rechecks the declared destination and sets X/Y together
under their common writer. It reserves both journal entries before changing
either coordinate; candidate rejection rolls back the whole event. Existing
same-path proof rules still apply: actor/occupancy writes invalidate a clear
check, and checks cannot be carried across events or flow calls. Facing is not
used by this expression, so changing facing alone does not invalidate it.

This is **destination-cell admission**, not pathfinding or swept collision. A
distant clear destination may be chosen even with walls between it and the actor.
Use adjacent destinations for ordinary walking; explicit cells support authored
placement/teleport-style rules. No implicit facing change, camera command, turn
consumption or movement animation is added. Moving to the current cell excludes
the actor itself from occupancy, but still checks terrain and other blockers.

Discovery advertises `explicit_cell`, `cell_kinds`, units, literal-only values,
and `pathfinding:false`/`swept_collision:false`. The low-level collision declaration
can alternatively use `cell:{x:8,y:6}` instead of direction/facing. Both forms are
described by their schemas and use the same validator and evaluator.

Private **WOP1 v6** adds query kinds 5 (explicit terrain cell) and 6 (terrain plus
actors); query dx/dy store cell indices. Existing action 7 refers to this query
and performs the paired coordinate update. Revisions 1..5 reject these query
kinds. Prior cardinal/facing source still produces its prior operand revision.
Both native Scene encoding and hardware qualification explicitly refuse v6 with
`EXPLICIT_DESTINATION_DEVICE_UNAVAILABLE`. Public device export remains false.

`test_explicit_destination` builds on the empty-logic public construction scaffold
and covers map units, paired writes, terrain/occupancy/bounds, invalid origins,
writer/refusal rollback, persistence/undo/redo and old-revision rejection. This
does not qualify firmware or migrate the canonical dungeon.

## Connected increment: map camera component

Host editing and preview support one opt-in `machine_logic.map_scene.camera`.
Use this instead of `initial_camera`; both together are invalid. Existing projects
retain their legacy camera flows without automatic migration. Remove declared
writers on `camera_x`/`camera_y` explicitly before enabling the component; read-only
references remain available. No camera machine, forwarding event or scratch
coordinates are needed.

```json
{"mode":"follow","target_ref":"object:2","offset":{"x":16,"y":16},"clamp":true}
```

Targets are registered map occupancy entities in this first slice. Follow centers
the viewport on the actor's **world origin plus offset**; it does not infer sprite
size. A 32-pixel sprite can use `(16,16)` to center on its middle. Offset defaults
to `(0,0)`, clamping defaults to true. Offsets and Manual positions are world
**pixels**, unlike destination cell indices. Manual configuration is
`{"mode":"manual","position":{"x":300,"y":200}}`; position is the viewport's
center focus, not its top-left corner. Manual mode ignores the stored follow offset.

Ordinary Scene transition and callable-flow action lists accept:

```json
{"kind":"camera.look_at","position":{"x":300,"y":200}}
{"kind":"camera.follow","target_ref":"object:5","offset":{"x":16,"y":16}}
```

Look at selects Manual mode. Follow selects its target and resumes following;
omitting offset preserves the previous follow offset. Commands participate in
normal bounded action ordering; the last executed camera command wins. They do
not synchronously invoke other machines. After the accepted event chain settles,
Follow resolves from the target's final accepted position before presentation.
Initial publication resolves from spawn positions. This does not reorder patrol
turns or add a turn. A failed transaction rolls back camera mode, target, offset,
world changes and presentation together. Unclamped viewport arithmetic must fit
signed 32-bit coordinates; invalid results reject, never wrap.

Shell-style preview suspension preserves camera state; Scene restart/entry resets
to that Scene's configuration. Clamping changes presentation only, never actor
coordinates or collision. A map smaller than the viewport clamps to origin zero.

Discovery exposes `scene_machines.camera`, `flowcharts.camera` and
`map_scene.camera_component`, including modes, units, ownership and limitations.
`scene.machines.set` and `scene.flowcharts.set` validate commands. Persistence,
undo/redo and host map preview are supported; `runtime` and `export` remain false.
Readiness and qualification refuse `CAMERA_DEVICE_UNAVAILABLE`. The host compiler
retains commands as location-keyed metadata on existing presentation action slots;
these are not executable device camera opcodes. Qualification refuses original
component source before lowering can erase that distinction.

`test_camera_source` builds on the empty-logic public construction scaffold and
tests initial framing, retargeting, Manual/Follow ordering, queued delivery,
rollback, clamping, shell-style suspension, restart, public preview, save/reopen
and undo/redo. The canonical dungeon remains unchanged. Timed panning, component
actions inside shared behavior definitions, visibility and hardware execution are
not supplied by this increment. Adding a map through Studio should explicitly
author the chosen camera configuration; importing an asset alone creates no logic.

## Connected increment: world and background-layer visibility

Opt into `machine_logic.map_scene.visibility` to enable host presentation masks:

```json
{"world":true,"layers":[{"layer_ref":2,"visible":false}]}
```

Both fields are optional: `{}` enables the controls with world visible and each
background layer inheriting its imported `visible` flag. Layer references are the
stable integer IDs in `map_scene.background_layers`, not list indices. Collision
and object layer IDs are not visual-layer targets. Unspecified layer defaults are
retained, not forced visible. Existing projects without this field keep their
previous rendering and do not acquire these actions implicitly.

Scene transitions and callable flows can author:

```json
{"kind":"visibility.world","visible":false}
{"kind":"visibility.layer","layer_ref":2,"visible":true}
```

The world switch masks both backgrounds and every sprite with a `world_positions`
binding, including decorations with no occupancy entry. Screen-space HUD/menu
objects are unaffected. Existing `object.set_visibility` remains the individual
actor control with its existing writer rules. Parent masking never overwrites
an object's live/State visibility or a layer's own setting. Authors may change
child settings while the world is hidden; restoring it honors those changes.
Effective visibility is the parent flag AND the child flag. This increment did
not add actor groups; API110 connects their independent masks and public editing
under [[Actor_Groups_and_Behavior_Destinations]].

Masks are part of the existing cloned event candidate. Ordered actions and queued
deliveries apply normally, and the last write to each mask wins. Rejected events
roll back masks with gameplay and frame publication. Scene entry/restart restores
authored defaults; shell-style preview suspend/resume preserves current masks.
Showing the world composes the current accepted positions and visual state before
the host transaction publishes. This synchronous host result is not proof of
bounded device restoration or input handoff.

Hidden worlds skip map composition, hidden background layers skip tile pixel/mask
reads during composition, and masked actors skip sprite-frame resolution/drawing.
All required assets still validate and are compiled/loaded into the host preview
package even when initially hidden. This is not lazy loading, reduced admission
storage, automatic occlusion by a white panel, or a measured device flash saving.
Collision data, occupancy, interaction eligibility and game logic are unchanged.
Animations, effects, timers and audio keep their existing lifecycle: hiding is
**not pausing**. Hidden interactions may still play sound. Pause Menu needs the
separate gameplay/menu scope work.

Discovery exposes `scene_machines.visibility`, `flowcharts.visibility` and
`map_scene.visibility`. Invalid configuration/actions report `VISIBILITY_INVALID`.
Preview snapshots expose `world.visibility.world` and per-layer `visible` and
`effective_visible`; underlying object visibility remains separately inspectable.
Save/reopen, undo/redo and host preview are connected. Qualification and readiness
refuse `VISIBILITY_DEVICE_UNAVAILABLE`; runtime/export remain false. Firmware and
the canonical dungeon are unchanged. `test_visibility_source` covers public
construction, visual read skipping, HUD preservation, independent child masks,
collision, interaction/audio/clip continuity, queued ordering, rollback,
suspension, restart and persistence.

## Connected increment: declared interaction and approach sides

Host editing/preview now supports `machine_logic.interactables` and the Scene
action `interact_ahead`, in transitions and callable flows. API93 discovery adds
`scene_machines.interactions` and `flowcharts.interactions`, including the schema,
supported recipients, commands, diagnostics and explicit device limitations.

```json
"interactables": [
  {"instance_ref":"chest", "input_event_ref":"interact", "approach_sides":["below"]}
]
```

```json
{"kind":"interact_ahead", "entity_ref":"object:2", "facing_ref":"player_facing"}
```

The actor must be registered in map occupancy. Its facing reference must declare
`semantic:"facing"` on that same actor. Grid dimensions and X/Y references come
from the map Scene; authors do not supply numeric direction mappings or bridges.
Targets are existing v3 behavior instances. Each names its own input, so different
behaviors need not use identical input names or event indices. Explicit behavior
interfaces are respected; bound outputs cannot be used as interaction inputs.

Approach sides describe the actor's position relative to the target: `below`
requires facing Up, `above` Down, `left` Right, and `right` Left. A target can
optionally declare `enabled_when:{reference_ref:"chest_enabled",equals:true}`;
that reference must be a Boolean property of the target actor. Eligibility does
not inherit visibility or collision. All declared targets, including offscreen
ones, participate. Omitting a target from this list makes it non-interactable.

No match is a no-op unless the action supplies
`no_target:{machine_ref:"interaction",event_ref:"nothing_here"}`. This first
slice's fallback addresses a named Scene-machine input, not another instance.
No automatic turn consumption or facing change occurs.

The action enqueues selection through the existing ahead-query path. Selection
reads current transaction position, facing and eligibility **when that query is
delivered**, not when the action is authored or first enqueued. A successful
selection appends one target input; a miss appends the optional fallback. Neither
is synchronous: already queued siblings run before those appended responses.
The same bounded event analysis includes every possible target and the fallback,
and rejects cycles. Invalid facing/coordinate overflow rejects the transaction.

Targets must have read-only grid-aligned positions in this slice. Admission
rejects overlapping declared target cells even if conditions currently disable
one; conditions do not make ambiguous placement legal. Moving-target interaction
is not advertised. Existing legacy queries retain their original interpretation.

Private copied graphs contain a v3 query extension (`interaction_targets`, plus
optional `no_target`); the persisted source retains the public action. Schemas
describe both, but Studio should author the action, not generate bridge plumbing.
The hardware qualification metadata encoder rejects the extension explicitly as
`INTERACTION_DEVICE_UNAVAILABLE`, rather than dropping side/eligibility/input
information. Public readiness also reports that limitation. No firmware or
canonical dungeon change is part of this increment.

`test_interaction_source` constructs declarations, actions and an interaction flow
through public edits on the existing asset/logic scaffold. It checks sides,
per-target event identities, eligibility, queued fallback ordering, invalid-facing
rollback, overlap/moving-target refusal, cycles, persistence, undo/redo and
discovery. This is not the complete empty-project or hardware acceptance below.

## Gameplay/menu ownership source checkpoint

`machine_logic.execution_scopes` is an optional version-1 declaration, edited
through `scene.machines.set`. It is **source-only**, not a working Pause Menu.
Existing projects without it retain their execution semantics; no canonical
dungeon migration is performed. Both map and non-map machine Scenes can declare it.

```json
{
  "version": 1,
  "gameplay": {
    "machines": ["player"], "instances": ["patrol_a", "patrol_b"],
    "objects": ["player_visual", "patrol_a_visual", "patrol_b_visual"]
  },
  "menu": {
    "machines": ["inventory"], "instances": [], "objects": ["inventory_panel"],
    "input_receivers": {
      "interact": {"machine_ref": "inventory", "event_ref": "confirm"}
    }
  }
}
```

Lists form complete, disjoint ownership partitions of Scene machines, behavior
instances and presentation objects. Each scope requires an ordinary machine.
Definitions/assets remain shared; membership is per instance. World-position
objects belong to gameplay; menu presentation uses screen space. Callable flows
inherit caller context rather than acquiring independent clocks. Membership does
not grant variable/object write permission or replace existing writer validation.

Ordinary `input_receivers` address gameplay machines. Menu mapping keys are
existing Scene action IDs, not physical pins; values name menu machines and
declared events. An omitted menu input is intended to be consumed, not forwarded
to gameplay. Timers require explicit machine receivers so their ownership is
unambiguous. Ownership reporting includes derived timer scope.

Discovery advertises persistence/editing/undo, but **no scoped execution**.
Any opted-in Scene currently causes whole-project preview to refuse with
`EXECUTION_SCOPE_PREVIEW_UNAVAILABLE`; export and qualification refuse with
`EXECUTION_SCOPE_DEVICE_UNAVAILABLE`. Structural validation alone does not prove
safe cross-scope event delivery, audio, inventory application or pause lifecycle.
Removing the declaration is an explicit undoable edit, never automatic fallback.

The private host timing foundation now uses separate gameplay/menu elapsed
clocks inside the existing `MachinePreview` executor. Relative Scene and State
timers, periodic cadence, random-delay deadlines, looping animation selectors,
one-shot clips and effects use their declared owner's clock. Holding a clock
preserves remaining duration and does not resample random delays or re-enter a
State. Completion events remain on the existing bounded event path. A delivery
to a held recipient rejects the transaction; there is no hidden deferred backlog.

Whole-package suspension freezes both domains without changing their activity
selection; Resume retains the prior selection. Local wall time continues.
Calendar schedules and time-reconciliation handlers are explicitly refused by
the private scoped timing adapter until scoped reconciliation is connected.
Fresh Scene activation resets both relative clocks and starts with gameplay
active/menu inactive. Ordinary unscoped preview retains its existing semantics.

`test_scope_timing` qualifies this through the existing executor with a private
ownership attachment after compiling an ordinary Scene. This is deliberately
not a public compiler bypass or a service command. Source schemas and public
preview/export refusals are unchanged. Discovery's `timing_foundation` reports
private host qualification only, not an executable menu capability.

The private host input foundation now changes focus and relative-clock activity
atomically at a settled transaction boundary. Menu mappings deliver the declared
input event to its actual menu machine through the existing bounded event queue.
Unmapped controls are consumed, never forwarded to gameplay. A menu send to a
held gameplay receiver rejects and rolls back; it is not saved for replay on close.

The qualification adapter supplies a complete normalized held-source snapshot
at handoff. Held buttons are suppressed until release; any held joystick direction
quarantines the joystick as a group until an explicit neutral snapshot. A direction
change or directional release alone does not establish neutral. Event generations
change on handoff, Scene replacement and system preemption. Queued adapters must
stamp generation when enqueuing, not when delivering; stale events and snapshots
cannot release a current fence. The synchronous private input API uses the current
generation by default and initially assumes neutral. A public adapter must establish
coherent snapshots rather than infer physical input state from synchronous taps.

System suspension preserves the selected scope and cancels its active input actions.
Resume requires a fresh snapshot before admission, suppressing controls held in the
shell even when the package never saw their press. START remains a release-qualified
package pulse; hold, repeat and raw release are Platform-reserved. Fresh Scene entry
resets focus to gameplay while carrying held-control fences across ordinary and
scoped Scenes. A failed private handoff leaves the previous focus, clocks and frame
unchanged. Cancellation/focus records are bounded diagnostics, not yet authored
focus-lost/gained callbacks. No input queue or accumulated replay is introduced.

`test_scope_input` qualifies these rules. Discovery reports
`input_foundation=private_host_qualification_only`; public source schemas and
execution refusals remain unchanged. This does not implement a Studio input adapter,
safe device handoff, automatic menu B handling, or an executable Pause Menu.

The private audio foundation tags SFX with the executing receiver's scope; callable
flows inherit their caller. Assets/cues remain package-shared. The existing executor
stages at most eight undelivered requests, atomically with accepted logic and visual
publication. Later receiver, capacity or rendering failure publishes none of that
transaction's cues. This request bound is not a mixer voice count. The private
consumer drains the outbox exactly once; returned `audio_events` are diagnostic
copies, not a second playback channel. An undrained outbox refuses further SFX
transactions rather than silently losing requests.

A focus transfer discards queued-only source sounds and changes the scope's audio
epoch, so those commands cannot become valid again on return. Once any request has
been handed to a consumer, transfer requires an explicit stop acknowledgement.
Zero queued requests does not prove silent playback; elapsed asset duration is not
used as a stop receipt. Stop first closes admission and invalidates old commands;
only the matching token can complete it. Failure/timeout leaves audio admission
closed and retains the current input/clock owner. Audio-free controls and system
escape remain available; requesting SFX while closed rejects the transaction.
There is no polling, automatic retry, decoder continuation or sound replay.
The eventual consumer must reject delayed play commands by scope epoch and
acknowledge stop only after both queued requests and active playback are retired.

Menu SFX remain available while gameplay is held. Closing applies the same stop
rule to menu sounds. Whole-package shell suspension stops both scopes, superseding
any earlier partial stop with a new token covering both. Resume requires successful
stop completion, restores the former menu/gameplay selection, and accepts only new
cues; the fresh input-snapshot requirement still applies. After successful stop but
failed visual handoff, explicitly retaining the original focus can reopen admission
for new cues without replaying old ones. Same-package Scene changes preserve
gameplay sound lifetime; leaving menu focus with submitted SFX requires stop first.
This receipt also survives a scoped-to-plain Scene transition. Private sessions
track audio from their initial Scene even if the first menu-capable Scene comes later.

`test_scope_audio` injects owner acknowledgements and failures into this private
host boundary. It proves request ordering/admission, not physical mixing, audible
stop, owner cancellation or hardware timing. Discovery reports
`audio_foundation=private_host_qualification_only`. The GUI/device audio owner
adapters, their session identity and bounded stop deadlines remain unconnected;
these private stop methods are not public authoring commands.

The private menu lifecycle now coordinates those foundations through one pending
open/close record. It accepts requests only at a settled transaction boundary,
preflights the target presentation before stopping audio, fences normal input,
and holds both relative-clock domains while the owner stop is outstanding. The
previous frame remains published. A matching successful stop plus a fresh held-input
snapshot permits final composition and atomic focus/clock/visibility publication.
It does not wait for clips/effects to finish, re-enter States, restart timers or
reload the Scene. Repeated requests during a pending transition are refused.

Full-screen open saves and clears the world parent visibility bit; close restores
that exact prior value, including an already-hidden world. Individual layer/actor
flags and collision data are untouched. Visible-frozen-world opening is an explicit
option. Menu-owned objects have a parent visibility mask while gameplay owns focus,
without rewriting their authored/live flags. Non-map Scenes need no map component;
a map Scene must declare visibility configuration before this private lifecycle
can control it. Scope membership still does not provide arbitrary writer permissions.

Each accepted transition has a caller-supplied positive host wait budget, capped
by the existing preview advance range (600000 ms). `advance` observes timeout while
wall time continues; gameplay/menu timers and presentation progress remain held.
Expiry restores the previously published scope, without simulating a missed timer
backlog. Cancellation, failed stop and final composition failure also retain that
scope/frame and require a fresh input snapshot. Successful audio stops are never
undone or replayed. An uncertain/failed stop keeps audio quarantined; system escape
remains available. A late acknowledgement can retire audio, but cannot commit the
cancelled/timed-out menu transition. Fresh Scene entry invalidates old transition
tokens and starts closed. Shell preemption cancels an in-flight transition and
returns to its previously committed menu/gameplay state, not its requested target.

`test_scope_menu` covers opening/closing, map masks, held input, stop failures,
timeouts, cancellation, stale completion, shell nesting and fresh Scene entry.
Discovery reports `menu_lifecycle_foundation=private_host_qualification_only`.
The budget bounds a virtual-time owner wait; it does not measure render CPU time,
device stop latency or actual optical publication. No new firmware timeout, clock
or power policy is introduced. Internal timing/focus qualification controls must
not bypass a pending menu transition.

The optional `execution_scopes.menu.confirm_receiver` now saves the gameplay
owner's `{ "machine_ref": "equipment", "event_ref": "apply_choice" }` address.
Use `scene.machines.set`; discovery advertises `confirm_receiver` and resolved
ownership reports expose `menu_confirm_receiver`. Existing declarations without
this field retain their meaning. This is a source-editing capability, not public
menu execution or a new inventory storage system.

Choices are ordinary menu-owned variables; the gameplay owner reads them in its
ordinary guarded handlers and writes its exclusively owned equipment variables.
In this first slice every handler for that address must contain only nonempty
`set_variable` actions. No State change, random outcome, flow call, event send,
timer, audio, visual, world or Scene action is admitted. Existing type, range,
writer and action-budget checks remain authoritative. Authors explicitly map
choices to assignments; there is no new arbitrary variable-copy primitive.
Unmatched current-State/guard conditions refuse confirmation rather than silently
closing. More general apply behavior needs a separately defined contract.

Private close defaults to Cancel. Confirm requires that declared address and
runs the owner on an isolated candidate before presentation preflight, then again
on the final candidate after the matching audio-stop receipt. Preflight writes
are discarded. The owner receives a temporary delivery grant, not a resumed
gameplay clock or reopened controls. The existing executor performs the handler;
only successful apply plus restored presentation publish together. An additive
write therefore commits once, not once per preflight/retry. No gameplay turn,
State re-entry or timer restart is implied. Final rejection/failure preserves the
open menu and staged choice; timeout, cancellation and shell preemption never
apply. Shell Resume returns to the open menu with that choice intact.

Cancel leaves gameplay unchanged; it does not erase ordinary menu-owned state.
Initializing/resetting the next menu session's selection remains explicit authored
focus behavior, not an inferred copy or rollback of all menu variables. Successful
close reports confirmed/cancelled and the accepting owner/handler for diagnostics.
`test_scope_inventory` constructs variables, handlers and bindings through public
operations and privately qualifies this lifecycle. Discovery reports
`inventory_apply_foundation=private_host_qualification_only`; scoped public
preview/export and Pause Menu remain unavailable.

### Authored menu requests and new-open initialization

Public source editing now accepts two ordinary-machine actions through
`scene.machines.set`:

- `{ "kind": "menu.open", "hide_world": true }` from a gameplay machine.
  `hide_world` is optional and defaults to true.
- `{ "kind": "menu.close", "disposition": "confirm" }` or `"cancel"` from a
  menu machine. Confirm requires the declared `confirm_receiver`.

For this first slice a lifecycle request must be the sole action in a deterministic
ordinary-machine route, with no State/Scene change. Guards remain available.
Flows, shared-instance actions, random outcomes and queued event-chain delivery
cannot initiate these requests. The private executor accepts them only as a root
dispatch at a settled boundary, not from Scene activation or entry/apply callbacks.
That restriction is explicit in discovery; it is not an implicit synchronous send.
No author-selected timeout or power policy is added. The host adapter supplies
the bounded wait policy; missing policy refuses execution.

Optional `execution_scopes.menu.entry_receiver` names a menu machine and its
named initialization event. Its handlers may update exclusively owned variables
and optionally select their own State, so a new open can reset the selection and
return to the base menu. An explicit State target has the normal State-entry/timer
semantics; without it, existing State/timers are preserved. No other effects,
random outcomes, flow calls or event sends are allowed in this first entry slice.
Authors can use guarded assignments to initialize from equipment values; nothing
is inferred or copied implicitly. The callback runs on preflight and final private
candidates; only final publication commits its writes and State entry once.
Unmatched guards or presentation failure keep the previous gameplay state usable.
Shell Resume is not a new open and never reruns this callback.

`test_menu_actions` constructs and saves these actions, then qualifies ordinary
input-driven open/choose/confirm/cancel and map visibility restoration using the
existing executor. Only the public-readiness refusal is injected out in tests;
there is no public service bypass. Map proof graphs reserve inert request slots;
the host restores and handles the authored lifecycle action at the transaction
boundary, rather than pretending it is a native world instruction.
An accepted input request is not proof of menu publication: `waiting_audio` is
still pending; `committed` confirms the lifecycle transition.
Pending, completed and aborted action requests retain their initiating machine,
event, route and action in diagnostics, separate from the entry/apply handler.

Discovery lists editable `lifecycle_actions`, their schema, placement and delivery
limits under `execution_scopes`; `lifecycle_action_support` explicitly says
`source_editing_private_host_qualification`. These are not additions to the general
device-executable action list. Resolved ownership includes `menu_entry_receiver`.
Public scoped preview/export, Pause Menu prefab and Live Overlay remain disabled.
Next work connects public input snapshots/focus notifications, audio receipts,
menu execution adaptation and scoped calendar policy. Clock holding alone is not
a complete gameplay suspension policy or proof of hardware behavior.

## Public scoped preview adapter (2026-10-27)

This increment supersedes the public-preview refusal described in the historical
foundation checkpoints above **only for clients negotiating adapter version 1**.
The API93 envelope is unchanged. Discover
`scene_machines.execution_scopes.preview_adapter`; ordinary `host_preview=false`
continues to describe the legacy, unnegotiated path. Source ownership/action
support now reports `host_preview_opt_in` / `preview_adapter_v1` foundations.
The compiled preview carries original scope ownership into the existing machine
executor, including map contexts and subsequent Scene replacements. No private
readiness injection is required. Device export, Live Overlay, scoped calendar
reconciliation and a packaged Pause Menu prefab remain unavailable.

Call `project.preview_reset` with `scope_host:{version:1}`. The service applies a
1000 ms **virtual preview** menu-wait budget; this is not a firmware timing knob
or power policy. `scene_capabilities[*].scope_host_preview` reports scope-specific
readiness/issues across the project; normal map/compiler restrictions still apply.
Sessions with local calendar schedules or `time_reconcile` are refused before
start, including such schedules in plain Scenes of a scoped project. Scoped map
Scenes require explicit `map_scene.visibility`. Legacy preview calls, thumbnails
and placement-only preview remain refused for scoped projects; no silent fallback.

The request payload contract is
`schemas/authoring/scope-preview-host-v1.schema.json`. Serialize all host requests
and audio-consumer actions. Keep project/preview revisions on every session call.

- Initial reset requires `project.preview_input_snapshot` with the current
  `focus_generation` and complete `held_sources` array. Stamping an input uses the
  generation at enqueue, not the generation when eventually delivered. Stale
  events are consumed with a diagnostic, not retagged. Snapshots never invent
  presses; joystick neutral releases the joystick fence. START remains a
  Platform-qualified press pulse, never a held source.
- Authored `menu.open`/`menu.close` run via normal `project.preview_input`, which
  now requires `focus_generation` for scoped sessions. Inspect `scope_menu.last`
  and `pending`; input acceptance alone does not mean publication. Focus changes
  expose bounded `scope_input.last_handoff` records including cancelled active
  actions. These are host notifications, not new authored callback events.
- `project.preview_audio_take` returns up to eight `audio_commands` once. Only
  these commands authorize playback; entry/input/timer event copies and queued
  snapshot rows are diagnostics. Cache cue data using existing
  `project.audio_audition` with `scope_host:{version:1}`; fetching a WAV is not a
  playback acknowledgement. Track revision, scope epoch and sequence; discard
  stale commands. Do not execute old play work after a stop request.
- Observe `scope_audio.pending_stop`, invalidate queued consumer work and stop
  all voices in its scopes before calling `project.preview_audio_stop_complete`
  with its exact `audio_token` and Boolean `success`. Empty outbox, message receipt
  or elapsed nominal clip duration is not stop evidence. An explicitly silent
  test consumer can acknowledge only if it guarantees no voice/queued play exists.
- After the matching stop completes, call `project.preview_menu_finish` with
  `menu_token`, current `focus_generation` and a freshly sampled held set. Final
  entry/apply, presentation and input transfer commit together. Stop failure or
  final preparation failure preserves the preceding published scope. No submitted
  sound means the core may commit immediately without a host stop round trip.
- `project.preview_advance` accounts virtual owner-wait time. Timeout preserves
  the previous scope, fences input and does not replay sound or timer backlog.
  `project.preview_menu_cancel` explicitly cancels a pending token, not an already
  open menu. Outstanding audio stop still needs acknowledgement after cancellation.
- `project.preview_suspend` can preempt a pending transition and supersede its
  audio stop token. After stopping both scopes, use `project.preview_resume` with
  current generation and fresh held set. It atomically returns to the committed
  menu/gameplay state; malformed/stale snapshots or missing stop receipts do not
  resume clocks. Menu initialization is not rerun.
- Before reset, project replacement, edits, undo/redo or service shutdown, suspend
  and acknowledge submitted audio. The service refuses session invalidation with
  `PREVIEW_AUDIO_STOP_REQUIRED` while submitted audio or a stop is outstanding.
  On transport loss the consumer itself must stop all session voices; reconnection
  cannot prove the old owner's work stopped. Never replay `audio_take` on retry.

`test_scope_preview_host` constructs source using public edits and exercises
negotiated service operations for input, inventory, map menus, stop receipts,
timeouts, cancellation, shell interruption and stale revisions. These tests prove
host semantics with a simulated consumer, not audible output, firmware timing,
STOP2, or Studio integration. Studio must implement the consumer before enabling
its Run UI for this profile. A complete reusable Pause Menu object is still a
separate authoring milestone.

## Canonical dungeon Pause Menu composition (2026-10-27)

The public scoped adapter is now used by the existing canonical two-room dungeon,
not a separate demonstration project. B while Playing opens Equipment with world
hidden. Up/Left select Sword; Down/Right select Shield; A confirms; B cancels.
B while Caught still restarts. System shell interruption returns to the open menu.
Selection uses menu-owned State/cursor and a tentative Scene Boolean; the declared
gameplay equipment owner applies the confirmed package Boolean. Entry starts from
the equipped value. Equipment survives room changes/restart but has no combat
effect yet. Closing does not spend a turn or reload/re-enter gameplay.

The source is built through public commands in `add_dungeon_pause_menu.py`, saved
in `examples/authoring/dungeon.peepproj`, and tested via negotiated public preview
operations. Shared-behavior source validation and map preview share a validated
host-lifecycle structural projection: menu requests occupy inert proof slots and
the original actions are restored for host execution. This neither changes saved
source nor grants device export. The complete scoped project still refuses both
normal and qualification device builds. No firmware timing/STOP2 claim follows.

This is authored menu composition, not the complete reusable-object/prefab
milestone. Studio's input/audio consumer remains necessary to run it. Existing
gameplay primitive tests may explicitly remove this composition inside test
scaffolding; production never silently removes it to make an egg executable.

## Native selective time/delivery boundary (2026-10-28)

Hardware qualification of the complete canonical menu is required before treating
the new path as device-ready. The committed host preview is not a firmware menu.
This increment adds a private native boundary inside the existing machine and
presentation banks; it does not add a second executor or enable scoped eggs.

`PS_SceneMachines_SuspendMachines` sets an explicit machine mask at a settled
boundary. Queued events and unsettled periodic occurrences refuse the change.
Armed relative timers belonging to suspended machines retain their remaining
duration while the common Scene clock and active timers advance. Suspended
recipients reject external posts, timer delivery and internal sends; candidate
actions cannot restart/cancel their timers. Unowned/global timers refuse a split,
and global event delivery is refused while any machine is suspended. This is not
a wall-clock/calendar reconciliation policy.

`PS_SceneObjects_SuspendObjects` freezes selected looping-animation phases without
changing position or visibility. Frozen visuals remain in snapshots but do not
generate autonomous animation steps. Active menu visuals can continue advancing.
The bounded waiting-program alignment fallback does not reset suspended phases.

`PS_MachinePresentation_SuspendMembers` applies both masks atomically using the
existing caller-owned staging workspace. It also freezes finite clips and effects,
including pending completions. Whole-package pause remains independent: resuming
from shell pause retains the selective masks and only resumes active timelines.
These primitives do not infer membership from visual writers, enforce all scope
ownership, hide the world, stop audio, acquire controls or quiesce peripheral work.
The future Runtime lifecycle must validate membership, settle accepted work and
obtain owner acknowledgements before committing this boundary. Restored schedule
admission must preserve phases or refuse coherently, not silently rephase them.

Native tests cover relative-time preservation, periodic settling, blocked sends,
menu-only progress, frozen animation schedules, finite effects/clips, nested
whole-package pause, pending completion retention and atomic refusal/exhaustion.
Cortex-M33 measurements against `6a08e6c`: machine bank 1032 bytes (unchanged),
object bank 1360 (+8), presentation bank 2920 (+8), presentation stage 5408 (+16).
The selective presentation function's compiler-reported local stack is 32 bytes;
that is not a complete call-chain or hardware high-water measurement.

Validation caveat: the broad presentation test stops at the existing effect-media
read-pending assertion (`native_effect_player_media_cases.inc:277`), and the
canonical hunger classification test stops at Scene loading
(`native_machine_scene.c:178`). Both reproduce with the pre-change bank/core
sources and matching headers substituted into the same current working tree.
That comparison excludes these changes as the cause; it is not a clean-repository
qualification or a diagnosis of either failure. No unrelated fixes were included.

Still required for the same canonical dungeon hardware slice: scope metadata and
authored lifecycle action lowering/loading; shared-instance scheduling and scoped
input routing; bounded audio/display handoffs and menu apply/rollback; nested shell
integration and coherent visual restoration; then export/build and on-device
qualification. Public discovery and device-export refusals remain unchanged.

## Private scope descriptor boundary (2026-10-28)

`execution_scope_wire.compile_execution_scopes` lowers scope membership and menu
addresses to a private **SCP1 revision 1** record. The caller supplies the exact
compiled machine, event, object and instance identity order; source-list order is
not assumed. It does not rewrite or discard lifecycle actions. Named menu input,
entry and confirm events are required for this native slice. Calendar/wall-clock
reconciliation remains unsupported and is refused.

All integers are little-endian. The fixed header is 40 bytes:

| Offset | Field |
| --- | --- |
| 0 | `SCP1` magic, 4 bytes |
| 4, 6 | Revision 1 and header size 40, each uint16 |
| 8 | Exact record size, uint32 |
| 12..15 | Machine, event, object and menu-input counts, each uint8 |
| 16, 18 | Instance count and menu-machine mask, each uint16 |
| 20 | Menu-object mask, uint64 |
| 28..31 | Confirm machine/event and entry machine/event, each uint8 |
| 32, 36 | Flags and reserved, both uint32 zero |

The body is one scope byte per compiled instance (0 gameplay, 1 menu), then four
bytes per menu input: logical source, logical kind, recipient machine, named
event. Input records are strictly ordered by source/kind, with no duplicates.
An absent lifecycle receiver is exactly `(255,255)`. Ordinary machines and
objects not selected by the menu masks belong to gameplay. Both machine scopes
must be nonempty. Existing native limits apply; the instance field's uint16
capacity is a wire limit, not a runtime admission allowance.

`PS_ExecutionScopes_Decode` validates this record against a stationary, already
decoded Scene: counts, masks, named recipient semantics, explicit timer owners,
gameplay ownership of normal Scene input and matching physical input bindings.
Output is cleared on refusal. Successful input and instance spans borrow the
immutable descriptor for the full Scene lifetime. Parent code must associate the
descriptor and Scene with the same verified image; matching counts are **not**
proof of source identity. Handler body restrictions and cross-scope action
ownership still require lifecycle admission.

`PS_ExecutionScopes_MenuInput` performs lookup only. An unmapped menu input returns
EMPTY without changing the output address. The future focus owner must consume
that input rather than fall through to gameplay. This helper does not acquire
controls, send events, suspend anything or apply inventory changes.

Tests encode both canonical rooms, relocate identity tables, preserve source
actions and verify the public device-export refusal. Native tests load an
ordinary compiled Scene before decoding, then exercise input lookup, malformed
records, incompatible recipients/owners and cleared failure output. This module
is compiled explicitly by native tests, not yet registered in the firmware
target: no installed Scene envelope contains SCP1 yet. Neither these tests nor
the descriptor enable hardware menu support. The next integration is versioned
Scene-envelope association plus lifecycle action lowering/loading, followed by
the owner handoffs listed above. Discovery remains unchanged.

## Scoped Scene loading and lifecycle records (2026-10-28)

The next native increment associates SCP1 with ordinary Scene metadata through
**MPR1 revision 14**. Its header is 32 bytes: the existing 24-byte MPR header,
uint32 bound-text byte count at offset 24, and uint32 SCP1 byte count at offset
28. Optional bound-text records come first, then the required SCP1 record, then
the revision-12 five-writer body, visual/selector records and full clip/calendar
footer. Existing revisions 1..13 are unchanged. The descriptor borrows the same
immutable presentation span as the Scene, not an independently supplied record.

Private `compile_machine_scene(..., _execution_scopes=True)` preserves authored
menu actions as effect kinds **10 OPEN** (reference 0 keeps world visible, 1 hides
it) and **11 CLOSE** (0 cancels, 1 confirms). It uses the ordinary transaction
core's effect IDs and owner table; it does not replace these actions with render
requests or introduce a second executor. Normal encoding refuses scoped sources
without this explicit opt-in. This first combined encoder refuses shared
instances and still requires the existing explicit world lowering for map logic;
it is not yet the full canonical dungeon export connection.

`PS_MachineScene_Load` reads revision 14's base metadata. It is **not scope
admission**: callers must use `PS_ExecutionScopes_LoadScene`, which loads the
ordinary Scene, checks the embedded zero-instance descriptor, checks OPEN is
gameplay-owned and CLOSE menu-owned, and requires a confirm receiver for confirm
actions. Both caller-owned outputs clear on any refusal. References remain
borrowed and the decoded Scene must remain stationary.

Every current presentation Init path refuses scoped definitions, including those
whose scope metadata has passed validation. Scene Start therefore also refuses
them. Decoding must never silently permit partially implemented menu execution.
Native lifecycle route/body admission (including restricted entry/confirm
handlers), atomic apply/rollback, shared-instance/map association, input focus,
audio/display settling and nested-shell handoffs remain outstanding. Public
device discovery/export stays disabled; existing preview uses its host adapter.

Tests construct ordinary scoped logic through public machine editing, then check
private encoding/native loading, retained OPEN/CLOSE actions, optional bound text,
malformed lengths and masks, invalid lifecycle ownership, and refused playback.
These are source/loader tests, not hardware qualification. This increment changes
the decoded presentation definition layout; any later firmware qualification
must rebuild and use matching metadata/admission budgets, not reuse old RAM-size
receipts as proof.

## Canonical scoped map metadata connection (2026-10-28)

The private `build_scoped_inspection_egg` now carries the **actual canonical
dungeon source**, including the equipment menu, through world and shared-instance
lowering. It does not remove the menu or substitute a gameplay-only fixture.
Scope membership is encoded against the final ordinary machine/event identities,
object order and compiled instance order. The ordinary projected graph temporarily
omits instance membership because it contains no instances; the final SCP1 record
uses the original complete partition and the actual compiled ISM1 identities.
The compiler checks that presentation and world logic agree on machine, event,
variable and effect identities before associating these records.

**MGW1 revision 4** has the same 56-byte terrain envelope and section order as
revision 3, but requires MPR1 revision 14 with embedded SCP1. Existing installed
revision-3 readers reject this new revision. Private scoped encoding accepts the
canonical default visible world only; nondefault visibility and camera components
remain explicit refusals. OPEN's hide-world flag is retained as an instruction,
not executed during loading. Normal device export and qualification encoding
continue to refuse scoped source; discovery gains no device capability here.

`PS_ExecutionScopes_LoadMap` associates the selected graph, its terrain instance
metadata and scoped Scene. It checks catalog map/terrain identities, entry State,
package count, ordinary machine/event/world-binding counts, actual instance count
and lifecycle action ownership. Its caller supplies operands and query count
decoded from that same verified graph in disjoint stationary storage. Outputs
clear on refusal; successful spans borrow the immutable image. Shared-instance
materialization, routing/actor coverage, resource admission and lifecycle handler
body checks remain separate work, not implied by structural metadata acceptance.

The query-aware Scene decoder is now an explicit dependency of this connection:
`LoadTerrainMapImageQueries` supplies the admitted query count, while existing
zero-query wrappers retain their prior contract. Both ordinary and map scope
association use the same OPEN/CLOSE ownership checks. Presentation Init and Scene
Start still refuse scoped definitions. No input, audio, display or power owner
handoffs are introduced, and the new map association module is compiled directly
by native tests rather than registered as an executable installed path.

Tests compile and load both real canonical rooms, preserving four independent
instance descriptors, six menu input bindings and OPEN/confirm/CLOSE actions.
They cover malformed scopes, truncation, catalog identity/entry mismatch, cleared
failure outputs, old-reader rejection and refused playback. Existing ordinary
scope/source/menu and gameplay-only qualification tests remain regression checks.
These checks establish transport and loading, **not a flashable Pause Menu**.
Next work is native lifecycle admission and the bounded runtime handoffs, followed
by installed integration and hardware qualification before Studio device handoff.

## Native lifecycle handler admission (2026-10-28)

Ordinary and map scope association now enforce the authored lifecycle handler
restrictions, not just descriptor addresses. `PS_SceneMachines_ValidateLifecycle`
walks the existing compact route views of an already validated stationary graph;
it supports native tables and packed routes without expanding a route array on
the stack, executing logic, reserving runtime memory or allocating storage.

- Every OPEN/CLOSE effect must belong to an ordinary machine and occur alone in
  an unweighted route with one outcome and no State change. Flow-owned lifecycle
  effects are refused. Existing scope checks still require OPEN from gameplay,
  CLOSE from menu, and a confirm receiver for confirmed closes.
- Every declared entry/confirm address must have a handler. All matching routes
  are inspected, including conditional alternatives that would not currently
  run. They must be deterministic and may only assign, add to or reset variables
  owned by that receiving machine, under the existing type/range rules.
- Confirm handlers must contain an assignment action and preserve State. Entry
  handlers may instead have an explicit own-State target without assignments;
  otherwise an empty handler is refused. Ordinary guards remain available.
- SEND, CALL, world writes, timer actions, presentation/audio effects and nested
  lifecycle requests are not permitted in entry/confirm handlers. This matches
  the existing source restrictions; it does not narrow the authored dungeon.

`PS_ExecutionScopes_Decode` applies this policy before publishing a descriptor,
so both associated loaders clear their outputs when it fails. General metadata
decoding still does not imply lifecycle admission. Tests distinguish this
explicitly with a canonical confirm handler whose self-State transition is legal
ordinary logic but refused by scope association. Both canonical rooms remain
accepted; native and packed tests exercise alternative handlers, missing handlers,
weighted routes, mixed actions, entry-only State selection and variable operations.

No source schema, editing command, preview meaning or discovery readiness changes.
Playback remains refused. This increment does **not** prove general cross-scope
action/visual ownership or shared-instance routing, nor enforce root-only delivery
at runtime. Those checks and atomic entry/apply, scoped input/timers/presentation,
audio/display settling, failure recovery and nested-shell handoffs remain required
before installed execution and hardware testing. A handler passing static checks
can still have no matching State/guard at runtime; that must refuse the transition
without stranding input ownership, not silently close/open the menu.

## Native cross-scope ownership readiness (2026-10-28)

Private `PS_ExecutionScopes_CheckOwnership` now checks resource-scope coherence
after unchanged Scene and SCP1 decoding. This is deliberately separate from
structural loading: it reports device-readiness restrictions without invalidating
or rewriting saved source, changing preview semantics, or granting playback.

The first device path requires each mutable visual writer to share that object's
scope. For flow-owned properties, `PS_SceneMachines_FlowCallers` collects every
ordinary caller across native/packed routes and all outcomes, without pruning
guards or States. Every possible caller must share the target object's scope.
A flow callable from both scopes therefore cannot write a scope-specific visual
on this conservative path. Read-only/action flows are not categorically banned;
uncalled flow writers are inert for this check. No independent flow clock is
created. Runtime selector freezing and source-level writer permission remain
separate responsibilities.

Clip/effect owners must share their target object's scope. Authored completion
receivers must also share that scope on this first device path, preventing a
running timeline from completing directly into a held receiver. More permissive
cross-scope timeline use still needs an explicit execution policy; the checker
does not silently reroute or suppress completions. Global polarity, selector/text
dependencies and full runtime effect ordering are not certified by this check.

`PS_ExecutionScopes_CheckMapOwnership` additionally requires each behavior
instance's scope to agree with its enclosing ordinary writer and requires
world-position visuals to remain gameplay-owned. It consumes an unchanged scoped
map load result. It does not replace world-slot/actor admission, instance
materialization or mixed routing verification, and does not prove that a mapped
writer has permission to write every property merely because scopes match.

Both helpers report the first refusal as reason/index/owner; success clears all
three fields. Completion indices enumerate clips followed by effects. These are
read-only diagnostics over immutable inputs, not owner-thread work or publication.
Native tests exercise both canonical rooms, visual/instance scope conflicts,
clip/effect owner conflicts and cross-scope completion receivers. Flow-caller tests
cover native and packed routes, including weighted alternatives and output cleanup.

General cross-scope SEND and timer references are **not statically banned** by
these helpers. The existing selectively suspended core refuses delivery/timer
changes against held ordinary receivers during staging, allowing the enclosing
transaction to roll back without a backlog. Instance routing needs the equivalent
active-scope check when its runtime connection is made. This preserves the path
to explicit Live Overlay rather than assuming only one scope can ever be active.

Installed integration must run complete admission and connect scoped dispatch,
presentation, audio and focus handoffs before enabling execution. The new checks
alone do not permit flashing a Pause Menu build, and discovery stays unchanged.

### Native unpublished menu transitions (2026-10-28)

`PS_ScopeTransition_Prepare` connects scope membership and the restricted
entry/confirmation handlers to the existing native presentation executor. It
prepares a disjoint caller-owned bank; it does not create another game executor
or enable installed scoped playback. The descriptor and resource ownership must
already be admitted for that same immutable Scene.

OPEN requires the menu members to be suspended; CANCEL/CONFIRM require gameplay
members to be suspended. Preparation freezes all candidate members, temporarily
grants delivery only to the declared entry/apply receiver, executes that handler
through normal staging/commit, then installs the destination suspension masks.
CANCEL does not invoke apply. A handler with no matching response rejects the
operation. No clock advances, accepted gameplay event or queued completion is
replayed, and gameplay State is not re-entered. Failed preparation clears the
unpublished candidate and leaves the source unchanged.

The small persistent transition record issues a monotonic token. Resolve accepts
only that token and origin; duplicate or unrelated receipts cannot publish or
discard a newer operation. Successful resolution also checks source activation,
machine revision and object serial. New input, time advancement or shell pause
invalidates a prepared result. Rejection discards it without undoing newer source
work. Token exhaustion refuses rather than wrapping. Large candidate/staging
storage is explicitly caller-owned and still needs inclusion in device admission;
it is not allocated on the Runtime stack.

This is the **logical preparation/resolution part**, not the complete asynchronous
menu lifecycle. Runtime must hold normal input and clock advancement at a settled
root boundary, retire accepted output work with matching owner acknowledgements,
finalize selectors/world visibility, admit coherent output, and bound the wait
before resolving success. It must then transfer focus with held-input suppression.
Timeout or unknown/failed owner retirement is never an OK receipt. A stopped sound
is not replayed on rollback. Shell entry cancels a pending handoff before whole-
package pause; an already open menu keeps its member masks across shell resume.

Native tests cover entry, confirm/cancel, unchanged source before publication,
timer duration preservation, shell nesting, stale/duplicate receipts, outstanding
input, unsafe/missing handlers and exhaustion. These do not prove audio/display
retirement, input focus, instance suspension, map visibility or hardware latency.
Those Runtime connections remain required; public device discovery stays disabled.

### Runtime Audio stop connection (2026-10-28)

The existing package-SFX stop barrier now has nonblocking Begin/Result/Remaining
entry points for the modal transition coordinator. This is connected to the real
Audio owner bridge and its retained request/receipt, not a simulated menu audio
executor. Current shell/recovery callers use the same implementation through
their bounded-wait wrapper. If shell interruption arrives during an asynchronous
stop, that wrapper joins the existing request rather than replacing its token.

Begin closes audio admission and discards unconsumed batches. Audio alone stops
voices and releases its clock intent, records the completion tick, and notifies
Runtime through the existing wake path. Runtime must check the exact receipt
and service the existing owner deadline; a wake message proves neither stop nor
clock release. Completion time, not delayed receipt consumption, determines
whether the owner met its budget. Failures keep the existing audio quarantine;
a late completion cannot reopen admission or replay stopped sounds.

The new API is private Platform integration, not package-controlled audio/power
policy. No source schema or public capability changes. Input takeover, coherent
display replacement, recovery coordination and installed scoped activation still
need connection before the dungeon Pause Menu can be flashed and qualified.

### Runtime Display handoff connection (2026-10-28)

The existing Runtime -> Power -> Display stop/reconciliation path now exposes
nonblocking Begin/Result/Remaining calls, matching the Audio integration style.
The display scheduling claim blocks autonomous rearm while the owner barrier
settles. Power retains one timestamped receipt before waking Runtime; repeated
commands cannot repeat the stop. The existing synchronous admission path shares
the controller and can join a pending request without extending its budget.

This covers ordinary prearm and retained animation without waiting for an
authored animation to finish. It does not by itself publish menu pixels or
suspend gameplay timelines. Failed/late stops retain normal fault handling;
the API never releases the claim or pretends a failed display is usable.

Native tests compile the actual handoff and retained-stop methods against fake
owner replies: pending and completed claims, overlapping requests, old tokens,
duplicate commands, timely/late receipts, timeout, send/stop failure, tick wrap,
token exhaustion and the bounded synchronous join. Cortex-M33 isolated compile
checks are not a linked firmware build, physical stop proof or stack high-water
measurement.

Still required before hardware qualification: input takeover with held-input
suppression, modal lifecycle coordination of these owner receipts and logical
scope preparation, coherent menu/world presentation, shell/fault integration,
and installed scoped activation. Public device capabilities remain disabled.

### Runtime input handoff connection (2026-10-28)

`PS_HW6_ScopeInput_Begin/Result/Remaining/Commit/Cancel` provide the private
Input/Runtime focus boundary. The actual package sender and Runtime dequeue
validator now carry/check a full generation in the internal `RIB2` envelope.
Begin invalidates older queued inputs and closes package delivery. Input alone
acknowledges after draining logical/raw input and observing a successful joystick
sample in that generation. The existing owner deadline bounds the handshake;
no new sampling loop, queue or thread is introduced.

Commit selects gameplay or menu after the caller has published coherent output.
Buttons held at that boundary require release, START's old gesture cannot become
a new menu/game pulse, and a held joystick requires a successful neutral sample.
A direction switch is not neutral. A release/repeat without an accepted press
does not create an action in the new scope. Input arriving while output is being
prepared is included in held-input quarantine. Failed enqueue is not an accepted
press. System controls still use the existing higher-priority UI/Power routes.

Cancellation or timeout keeps package input closed; explicit recovery/resume
requires a fresh acknowledgement and may restore the last coherent scope. The
primitive does not decide to close a menu on shell resume. Generation exhaustion
refuses without wrapping. Ordinary unscoped input remains generation zero and
does not enable held-input filtering until a scoped handoff is requested.

Native tests compile the real handoff, sender and dequeue validator and exercise
old queued inputs, stamp/enqueue races, open/close suppression, all physical
buttons, START, cardinal/diagonal switches, neutral, cancellation, fresh resume,
timely/late receipts, overflow, tick wrap, generation exhaustion and mask
preservation. Existing joystick lifecycle and shell routing regressions remain
covered. These are transport/ownership checks, not hardware input-latency proof.

Still not enabled for installed scopes: the Runtime modal coordinator must join
Input, Audio and Display receipts with logical preparation, settle already
accepted Engine input, hold scope clocks/sleep admission, publish menu/world
output and route menu bindings through scoped dispatch. The current gameplay
entry explicitly refuses MENU rather than using the gameplay input table.
Public device discovery/export remains disabled until that path is qualified.

### Native modal coordinator and scoped inbox (2026-10-28)

`PS_HW6_MachineModal_*` joins the existing Input, Audio and Display handoffs with
`PS_ScopeTransition_Prepare/Resolve`. It is private Runtime integration, registered
in the firmware source list but not bound to the live host or enabled for installed
scopes. No second executor, new queue, peripheral access or public capability is
introduced.

The existing event adapter now supports a modal hold. It closes elapsed/input
admission, cancels an unexecuted scheduled root using the existing policy, and
settles accepted inputs, generated children and output receipts before holding.
Unlike whole-package shell Pause, it does not set the entire bank's paused bit.
One bounded Service turn still performs at most the existing root/receiver work.
The coordinator then requires matching Input acknowledgement and Audio/Display
stop receipts before preparing the private candidate. Runtime must merge its
absolute millisecond deadline (the existing owner budget) into scheduling; a
held adapter's PAUSED result is NOT permission to sleep or release Display's claim.

PREPARED is not a publication. The future scoped publisher must finalize selectors
and world visibility, publish coherent output and retire candidate borrows before
calling Presented with the exact coordinator sequence. Only then does resolution
commit logical state, reopen the existing audio gate, rebase elapsed time and
commit input focus. Stopped gameplay audio is not replayed. If a later reopening
step fails, the recorded focus identifies the already committed logical scope;
recovery must not silently assume the old scope or re-run the inventory apply.

The admitted scoped input path uses the ordinary bounded event inbox, timestamp
ordering and timer-root checks. It validates focus against suspension membership.
Menu bindings address their actual receiver; unmapped menu controls are consumed,
never forwarded to gameplay. Input accepted before the hold settles before owner
stop; new input is refused during the transition. Existing unscoped input and
whole-package Pause/Resume retain their paths.

Cancellation, timeout, stale identity and owner/presentation failure request host
recovery with package input closed. Candidate storage survives while a publisher
may still borrow it. Discard is only legal after that borrow retires; it neither
releases the display claim nor restores input. Host recovery must restore coherent
output and perform a fresh focus handshake, or retire the package. A failed
coordinator cannot accept another transition without host lifecycle recovery.
System-shell routing remains outside this package-input gate.

Native coverage uses the real event adapter, presentation bank and scope lifecycle
executor with controlled owner replies: open/confirm/cancel, independent suspended
timers, menu-only binding lookup, ordered accepted-root drain, stale sequence and
revision, inbox bounds, wrong-scope binding, owner submission/receipt failures,
deadline/time reversal, cancellation, post-commit reopening failure and retained
candidate lifetime. Existing playback and Input/Audio/Display handoff regressions
also pass. Isolated Cortex-M33 compilation measures per-function stack frames,
not complete call-chain or hardware stack use. The broader machine-package smoke
harness currently fails to compile against existing RTOS map-transition and
recovery paths unrelated to this change; this increment does not claim a clean
full firmware build.

Next: bind the coordinator to admitted host storage, actual scoped menu/world
publication and shell/fault recovery, then route normalized Runtime input to this
scoped inbox. The existing live Runtime MENU refusal remains intentional until
those bindings are complete. Installed scoped activation, device export/discovery
and hardware qualification remain disabled/outstanding.

### Modal candidate frame publication (2026-10-28)

The coordinator now has a private `BeginOutput/StepOutput` connection to ordinary
machine playback and the map preparation job. Runtime supplies a selector-finalized
candidate and validated hidden-object/background settings. This is one static
publication, not a new executor or a replacement animation pipeline:

- Sample the candidate's current clips and paused shake/invert effects into one
  frame. Do not advance clocks, align animation phases, emit completion events,
  replay sound, or change the source bank's authored visibility.
- Project world positions through the existing map adapter. A hidden background
  clears the candidate background to white, skips viewport/tile loading and map
  composition, and keeps the previously published viewport/cache alive. Collision
  data, camera and world positions are unchanged. Visible restoration uses normal
  bounded map preparation. This flag alone does not hide actors; the caller supplies
  their admitted mask separately, leaving screen-space menu objects visible.
- Wait for playback output receipts and preparation retirement before resolving
  the logical scope transition or granting controls. READY with a retained snapshot
  still refuses ordinary input/time mutation until the snapshot is released.
- On cancellation, deadline, stale identity or output failure, keep input blocked
  and retain borrowed candidate storage until the existing owners drain. Discard
  cannot free a frame still borrowed by Display or map preparation.

Native coverage exercises actual playback/admission with controlled owner replies,
open and confirmed close, source immutability, sampled effects, output errors,
stale revision, timeout and cancellation. Actual map-job/viewport tests cover both
visible and hidden backgrounds, zero additional tile-read submissions while hidden,
world/generation identity rejection and delayed frame retirement. These owner
replies are test doubles, not proof of physical Display completion or STOP2.

This checkpoint initially provided only the transition frame; persistent filtering
is connected in the next increment below. Still required: bind admitted host storage
and lifecycle actions, resume the appropriate presentation producer,
and connect shell/fault recovery and Runtime scheduling/input. Installed scoped
activation and device capability discovery remain disabled. No new egg or hardware
test is requested by this increment; native checks and isolated ARM compilation do
not establish a clean full firmware build or end-to-end menu behavior.

### Persistent modal visibility (2026-10-28)

The private candidate visibility policy now survives logical commit, ordinary
event redraws, effect projection, waiting-program compilation and whole-package
pause/resume. `objects.render_hidden` is applied after authored State overrides;
`background_hidden` controls map composition. Neither changes child visibility,
interaction eligibility, collision, world state or timeline suspension. Changing
this policy advances the candidate's object serial; only admitted publication may
commit it. No public source action or new executable capability is enabled here.

Modal output sets the policy on its unpublished candidate before publication.
Cancelled/refused output leaves the live policy unchanged. Hidden-map event
transactions retain the current viewport and skip tile reads/composition while
still resolving their ordinary world journal atomically. A later visible candidate
prepares the current camera/world view, not the retained old viewport. Identity,
output failure and cancellation retain the existing rollback/retirement rules.

Native tests cover ordinary menu repaint, parent hide/show with preserved child
visibility, paused effect sampling, whole-bank pause/resume, hidden world writes,
viewport-generation rejection, output failure, cancellation and visible restoration.
These tests use controlled owner replies, not hardware Display or STOP2 evidence.
The host still needs admitted storage/lifecycle binding, presentation-producer
resumption, shell/fault recovery and Runtime scheduling/input integration before
installed scope activation or a hardware Pause Menu test.

The preceding checkpoint's zero-context selective staging patch misplaced two map
insertions in the committed source (the tested working tree was unaffected).
This increment corrects those placements. Partial-file handoffs now use contextual
patches and reconstructed committed-content checks, not a working-tree test alone.

### Authored lifecycle request delivery (2026-10-28)

Open/Close actions now produce a Runtime-local request instead of falling through
to a generic redraw. The request is part of the private presentation bank and
becomes visible only with a successful transaction commit. It carries Open's
world-visibility choice or Close's confirm/cancel choice. Invalid operands,
multiple lifecycle effects and conflicting Scene replacement do not publish it.
Ordinary installed scoped initialization still refuses activation; this is the
request connection needed by the forthcoming host binding, not that binding.

While a committed request awaits acceptance, the event adapter settles output
receipts/borrow retirement but does not select another root or accrue gameplay
elapsed time. Its `SCOPE` wait result requires modal-owner service; it is not an
idle or STOP2 grant. Direct playback input/advance and whole-package Pause cannot
bypass that boundary. The shell coordinator must resolve/cancel the lifecycle
before attempting package suspension.

`PS_HW6_MachineModal_AcceptRequest` bridges the settled request into the existing
owner handoffs. It consumes it once, preserves its policy for the publisher,
cancels a queued schedule via the existing hold path and discards unposted controls
from the departing focus. These are queued controls, not already executing root
children. They must not execute in the menu or replay on return. Logical time is
held at the accepted root, not advanced to the later output receipt. The existing
bounded coordinator then owns entry/apply, output and focus publication.

Native tests execute authored Open/Close routes with a validated scope descriptor
through ordinary events, dispatch, deferred output receipts and modal publication.
They cover visible/hidden request policy, confirmed/cancelled close, exactly-once
apply, queued-control suppression, failed/stale admission, asynchronous preparation
resolve/cancel and failed Display receipt. Owner replies remain controlled fakes.
The hidden-background rendering path is covered separately by the map tests; this
non-map request fixture preserves the flag rather than claiming map composition.

Still required before hardware qualification: live-host admitted workspace and
scope initialization, request scheduling/input binding, presentation-producer
resumption, nested shell interruption and fault recovery. No public capability,
installed scoped activation or device-export support is enabled by this increment.

### Live-host modal binding (2026-10-28)

The ordinary host now has an explicit `PS_HW6_MachineHost_BindMenu` connection.
Its caller supplies a separately admitted, stationary Scene-lifetime region for
the decoded scope descriptor, coordinator, candidate and staging workspace.
The host keeps only a pointer; it does not allocate a second global bank or reuse
dispatch/map/loader scratch. Binding repeats descriptor/ownership checks and
requires settled initial gameplay publication with menu members suspended.
This first binding accepts ordinary-machine membership, not shared instances.

Host Service accepts committed lifecycle requests, drives the bounded Input,
Audio and Display handoffs, finalizes and publishes the private static snapshot,
then rebuilds the active scope's ordinary waiting program without State re-entry
or SFX replay. Host Input uses the active scope's declared bindings; unmapped menu
controls do not fall through to gameplay. Host Next reports runnable work or an
owner wait with the shared absolute deadline, never an idle/STOP2 grant during
handoff. Pending debug delivery remains runnable after a settled handoff.

A map binding requires snapshot-capable preparation and its caller's same-world
selector finalizer; that callback may only change the private candidate and must
not perform IO or wait. Host retirement cancels the modal transaction and drains
snapshot borrowers before clearing its storage after Scene detachment. Failures
mark the ordinary host fault and retain blocked package input for recovery.
Settled whole-package Pause/Resume retains menu focus. In-flight shell interruption
and Scene replacement while bound remain deliberately refused until connected.

Targeted native tests exercise the production host binding, Service, Input, Next,
Pause and Resume functions with real events/playback/dispatch and controlled owner
receipts. They cover open/confirmed close, scope input, publication failure,
timeout, cancellation/borrow retirement and retained focus across package pause.
They do not establish full Runtime recovery or hardware behavior. The ordinary
package test harness currently has an independent mismatch with pending RTOS
transition/recovery edits; its compatibility run cannot complete until those test
dependencies are reconciled. Do not describe it as a passing package regression.

Still required: installed startup storage admission and scoped initialization,
shared-instance suspension, map finalizer binding, the outer Runtime menu-input
route, in-flight shell interruption, replacement and full recovery integration.
Installed scoped activation, export/discovery claims and hardware qualification
remain disabled. Host tests do not imply the canonical installed dungeon can yet
use this binding.

### Checked private startup and menu storage (2026-10-29)

`PS_ExecutionScopes_InitUnselected` now initializes a fresh ordinary-machine
presentation bank from its unchanged, associated SCP1 descriptor. It repeats
presentation validation, scope decoding and ownership checks, then uses the
existing machine/object initialization and selective-suspension facilities.
Menu machines and objects begin suspended; menu visuals begin hidden. It does
not run entry handlers, evaluate selectors, advance clocks or publish output.
The caller must restore retained values and select/admit initial presentation.
Already initialized banks are refused unchanged; failed fresh initialization
clears its unpublished bank and staging workspace. Shared instances still refuse.
Generic Scene/presentation startup still rejects scoped definitions.

`PS_HW6_MachineHost_PlanMenuStorage` appends the complete menu region after a
caller-established component prefix. `MenuStorage` resolves only that canonical layout
in an aligned arena without zeroing it or acquiring/extending a Storage loan.
Later component reservations must continue from the returned end, never the old
prefix; the final Scene budget includes all preparation scratch. No overlap or
scratch reuse is implied. On Cortex-M33
the current region is **8,544 bytes**, plus preceding alignment padding. This is
a target structure measurement, not proof that any installed dungeon fits its
Scene loan. The common-planner connection below now includes this reservation.

The host lifecycle tests now create their bank with this initializer and bind
storage resolved from the checked arena plan, rather than copying an already
suspended test bank. Tests cover exact capacity, overflow, alignment, modified
layout refusal, arena canaries, invalid scope/ownership and live-bank refusal.
A Scene authored through existing public schemas and the private scoped encoder
also initializes/selects successfully while generic activation remains rejected.
Native scope/map and modal tests pass; isolated ARM compilation is not a firmware
build or hardware qualification. The outer installed startup, receipt sizing,
shared-instance suspension, map binding and lifecycle work listed above remains
necessary; no installed capability or new hardware-test egg is enabled here.

### Shared Scene menu reservation (2026-10-29)

The common Scene-memory planner now appends the native host menu workspace after
graphics when validated presentation metadata carries execution scopes. It
returns explicit menu offset/size and raises the Scene alignment as needed.
Graphics capacity remains unchanged. Outer instance controls, routing scratch
and terrain reservations continue from the enlarged Scene end, so they cannot
borrow this region. Inspection and runtime budget paths use this same planner;
the planner does not decode scopes or authorize scoped activation. Unscoped
Scenes retain their previous offsets, sizes and alignment.

The target menu region measures **8,544 bytes** (host-native tests use 8,864).
The installed Scene arena is **65,536 bytes** shared between live/destination
Scenes. Verification controls occupy an alternative overlay, not a permanent
deduction from that Scene arena. One menu region therefore leaves at most
56,992 bytes before alignment for all other allocations; this is not a fit
claim for the canonical dungeon or a two-Scene transition.

Tests cover exact fit, one-byte-short refusal without output mutation, overflow,
paired Scene separation, unchanged graphics capacity and downstream instance/
terrain placement. Host lifecycle tests still pass with the shared sizing helper.
Isolated Cortex-M33 compilation verifies target structure sizes, not a complete
firmware build. Current-source canonical target admission, shared-instance
suspension, installed menu binding and lifecycle qualification remain required.
No discovery/export capability or hardware-test egg is enabled by this increment.

### Canonical target sizing bounds (2026-10-29)

`test_dungeon_menu_budget` now compiles the complete unchanged canonical dungeon
through the private scoped inspection encoder, then loads both rooms with the
real associated scope/world decoders. It materializes all four shared instances,
checks routing, derives reach for all five collision actors and uses the same
Scene/instance/query/terrain memory planners. It does not activate either Scene.

The same harness runs natively and as Cortex-M33-compiled Thumb code in an optional
build-local Unicorn software runner. No debugger/probe connection, peripheral
model, firmware image, install or power/timing measurement is involved. The
262,144-byte harness scratch is deliberately oversized measurement storage, not
a proposed target allocation. Native pointer-size results are not ARM results.

For both rooms at this checkpoint, ARM measurements are:

| Reservation | Bytes |
| --- | ---: |
| Retained raw metadata prefix | 10,473 |
| Menu workspace (included below) | 8,544 |
| Complete layout with **zero sprite graphics** | 59,796 |
| Maximum graphics allowance fitting the 65,536-byte arena | 5,736 |
| Complete sprite catalog | 10,848 |
| Complete layout with that whole catalog reserved | 70,644 |

The zero-graphics result is a lower bound, **not playable Scene admission**. The
whole-catalog result is a conservative alternative cache policy, **not the
installed initial-projection/selector reservation**. Its 5,108-byte excess does
not prove ordinary playback fails. Before enabling installed scoped menus, derive
and test their actual initial/selector graphics requirement against the 5,736-byte
ceiling. Neither bound establishes two-live-Scene coexistence or retirement/reuse
safety. No arena increase, scratch overlap, content stripping or capability
enablement was made to obtain these figures.

Tests also verify exact terrain-layout capacity and one-byte-short refusal,
source preservation and matching instance counts. Optional JSON output records
the private egg hash, compiler/emulator versions, and compiler-discovered project
source/header hashes, including pre-existing working-tree dependencies; this is
not a claim that the dirty firmware tree is a qualified build. Regenerate the
report when those inputs change.

Run from the repository root (the emulator is optional and build-local):

```powershell
python -m pip install --target build/arm_budget_deps --no-deps unicorn==2.1.4
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:PYTHONPATH = 'tools/authoring;tools/authoring/tests'
$env:PEEP_BUDGET_REPORT = 'build/dungeon_menu_budget.json'
python -m unittest test_dungeon_menu_budget -q
```

An unavailable runner/compiler reports a skipped test, not successful target
sizing. The next connection remains scoped graphics/admission and shared-instance
menu lifecycle, not GUI discovery or a new hardware-test egg.

### Canonical initial/selector graphics sizing (2026-10-29)

The sizing harness now projects the unchanged canonical starting states and
world positions with menu members suspended/hidden, builds the waiting visual
program and uses `PS_SceneViewsLoad_BeginSizing` to deduplicate its required
frames. It then applies the exact production `SelectorReserve` function,
extracted from `ps_map_scene_check.c` and included in dependency provenance.
This preserves that policy's deliberate conservative counting of selector
alternatives; it is not a new cache policy or a whole-catalog reservation.

Both rooms give the same Cortex-M33 result:

| Measurement | Result |
| --- | ---: |
| Initial projected graphics | 4,048 bytes / 19 frames |
| Initial plus selector reservation | 7,712 bytes / 33 frame entries |
| Complete layout with this reservation | 67,508 bytes |
| Existing arena | 65,536 bytes |
| Excess | 1,972 bytes |

The full layout therefore **does not fit today's arena under this policy**.
Tests assert exact-size success, one-byte-short refusal and existing-capacity
refusal without mutating the result on failure. Passing this test means the
measurement/refusal is correct, not that the dungeon is admitted for playback.
No future TraceX removal is credited as available RAM.

This remains an isolated unpublished sizing test: it initializes the validated
scoped definition through the existing underlying presentation primitives,
without enabling the installed shared-instance scope path. It asserts there is
no Scene activation root to run before projection. The metadata-only parent has
no I/O callbacks; no sprite pixels are read or submitted, and no display output
is published. Opaque host HAL types only satisfy header dependencies.

Menu-visible graphics, live pause/resume, cache behavior across gameplay and
installed lifecycle qualification remain separate requirements. Neither these
figures nor future RAM reclamation justify advertising export support. The next
step is an explicit storage/reservation decision for this measured excess,
without stripping content, weakening admission or silently increasing the arena.

### Reservation overlap and preparation lifetimes (2026-10-29)

The canonical sizing test now enumerates all 128 combinations of one alternative
per selector, retaining the initial frame set and deduplicating frame IDs across
selectors. It does not prune combinations using predicates or viewport position.
This is bounded fixture analysis (at most 64 frame IDs and 65,536 combinations),
not an algorithm added to firmware admission. Both rooms produce:

| Graphics policy measured | Graphics bytes | ARM complete layout |
| --- | ---: | ---: |
| Existing initial plus independent selector maxima | 7,712 | 67,508 |
| Initial plus largest deduplicated selector combination | 6,688 | 66,484 |
| Initial plus union of every selector alternative | 9,408 | Not replanned |

Deduplication removes 1,024 bytes from the existing conservative bound, but
leaves the layout 948 bytes over capacity. Removing initial/selector overlap
alone does not reduce the bound; the saving is between selectors. Reserving
every alternative instead would increase residency demand. None of these
calculations proves all-State/menu-visible feasibility or cache hit behavior.

The lifetime audit identifies two preparation-only allocations currently carried
in the Scene layout: 1,030 bytes of routing proof scratch and 2,072 bytes of
terrain reach cost/flow scratch. `PS_InstanceMetadata_VerifyOutputRouting`
returns scalar routing bounds, not pointers into its work area.
`PS_TerrainAdmission_Plan` stores derived actor radii separately from its cost
table and flow workspace. However, the actor records and per-turn areas are
**live**: `PS_TerrainSceneSession_Prepare` binds them into `PS_TerrainTurn`.
They are not included in the 2,072-byte preparation-only figure.

The 8,544-byte ARM menu region is not disposable proof scratch. It includes a
2,936-byte candidate bank and 5,432-byte transition workspace, plus controls.
`MenuService` publishes from that candidate; the modal lifetime contract retains
it through output completion/cancellation. It must not be overlaid with live
dispatch, frame loading or rendering storage.

Recommended next implementation: explicitly owned preparation scratch with a
proved preparation-to-live handoff, before considering reduced graphics
reservation or more RAM. The current planner deliberately appends all regions;
the audit does not authorize simply subtracting 3,102 bytes from its receipt.
Any new layout must budget its actual preparation peak, preserve actor/area
storage, keep inspection and runtime plans identical, and refuse premature
reuse. No such handoff, arena change or installed scope enablement is implemented
by this measurement checkpoint.

### Explicit terrain preparation borrow (2026-10-29)

`ps_terrain_preparation.h/.c` now provide an opt-in, unpublished-Scene helper.
It borrows only the complete Scene plan's uninitialized graphics region for
terrain reach cost/flow scratch. Derived actors and live per-turn areas remain
after the Scene peak, followed by the existing terrain cache. Routing proof
storage and the menu region are unchanged. The legacy append-only admission
and replan APIs are unchanged; the new plan must not be passed to them.

The stationary owner progresses from EMPTY to BORROWED, then through synchronous
PROVING to PROVED. Only an explicit matching-activation Release hands the region
to GRAPHICS. Early, stale and repeated release, rebind and repeated proof refuse.
A failed proof enters FAILED and cannot hand storage to graphics. The enclosing
caller still owns source identity, the fresh Scene loan and retirement; this
helper does not authenticate source pointers or acquire a loan.

The canonical test rematerializes both rooms at the full 7,712-byte graphics
layout and executes real terrain reach analysis rather than subtracting sizes
from an old receipt. Native and emulated Cortex-M33 checks cover exact-fit and
one-byte-short capacities, insufficient scratch, alias refusal, handoff ordering,
unchanged output on failure, and preservation of metadata, actors and per-turn
areas across graphics overwrite and terrain-cache reserve/release.

Both ARM rooms now measure **65,436 bytes**, leaving **100 bytes** in the existing
65,536-byte arena. The 2,072-byte saving does not reduce graphics allowance.
The 64-bit native layout is larger and correctly refuses the device capacity;
native success at its own exact capacity is not a device RAM measurement.

This is a tested helper, **not installed support**. It is linked by the test
harness only. Next integrate the same layout and handoff into inspection receipts
and runtime preparation together; do not reinterpret existing append-only
receipts or begin graphics loading before release. External owner/control storage
must also be accounted for during integration. The 100-byte arena margin is not
total free system RAM, menu-visible graphics qualification or hardware readiness.
No new export capability is advertised and no firmware flash is required here.

### Inspection/runtime layout connection (2026-10-29)

Final terrain inspection sizing now selects the graphics borrow when the complete
graphics span can hold cost/flow scratch. Its compact preparation remains legacy
append-only and is not relocated. Fresh runtime preparation makes the same choice,
executes reach analysis in the actual loan, checks query coverage, then explicitly
releases the borrow before exposing a ready Scene. Small graphics spans use the
legacy layout; a failed selected borrow never retries through another layout.
The host compares the common live storage view against receipt bytes, peak and
alignment. The alternative plan workspaces share a tagged union; only the borrow
owner is added to each stationary preparation control, outside the Scene arena.
No runtime heap or additional Scene arena is introduced.

Canonical native/ARM tests compare the inspection replan field-for-field with
the real borrowed proof. Terrain preparation tests exercise both layout choices,
exact/short capacities, ready-owner reuse refusal and early live-view refusal.
The receipt codec revision is raised to 2 to invalidate old budgets.

**Upgrade policy: one-time package reinstall, explicitly accepted by the user.** Storage's
current `PS_StoragePackageIndex_Scan` rejects installed availability for any
receipt-load failure, including an unsupported revision. It does not automatically
fall back to re-inspection. After flashing revision-2 firmware, an existing
revision-1 receipt-bearing package is unavailable for Play until it is installed
again through the normal Package Install workflow. Reinstall validates the
package and writes a revision-2 receipt; reboot alone does not upgrade it. No
automatic migration, flash erasure or relaxation for corrupt, wrong-identity or
future-version receipts is introduced. A later downgrade likewise cannot use a
newer receipt. Keep the source egg available before hardware qualification.

Native Scene preparation, receipt codec/storage tests and the 32-test map
inspection suite pass. The non-modal inspection harness now explicitly refuses
menu execution rather than pretending to test it. Canonical ARM planning still
measures 65,436 bytes with the full 7,712-byte graphics allowance. These are
working-tree test results, not a full firmware build or device qualification.
This connection does not enable scoped dungeon playback/export or qualify
menu-visible graphics. Do not flash solely on this checkpoint.

### Firmware build and remaining execution connections (2026-10-29)

The Debug firmware builds and links at checkpoint `c74e058`. Main RAM usage is
756,384 of 786,432 bytes (30,048 bytes remaining); SRAM4 usage is 15,480 of
16,384 bytes (904 bytes remaining). These are linker-region totals, not available
Scene storage or measured thread stack headroom. Existing unused-function warnings
remain for `PS_HW6_SM_ParkImuDeepPowerDownForStop2` and
`PS_HW6_SM_RunAudioTone`. The build includes the pre-existing whitespace-only
`main.c` change; unrelated diagnostics changes remain outside this checkpoint.

Separate compile-only stack measurements use the generated Debug compilation
commands with `-fstack-usage`, without replacing firmware objects. The commands
select STM32 GCC 12.3.1. The largest local frame across terrain preparation,
Scene preparation and Scene session sources is 240 bytes (`Prepare`);
`PS_TerrainPreparation_Prove` uses 200 bytes and session preparation uses 120.
These are individual frames, not summed call-chain peaks or hardware measurements.

The scoped dungeon remains an integration target, not an installable qualification
artifact. The concrete remaining boundaries are:

- Installed terrain preparation still uses `PS_MachineScene_SplitTerrainMapGraph`
  and `PS_MachineScene_LoadTerrainMapImageQueries`. Connect scoped decoding and
  ownership validation through inspection and runtime preparation consistently.
- `PS_ExecutionScopes_LoadMap` and `PS_ExecutionScopes_CheckMapOwnership` exist,
  but decoding alone does not initialize the scoped playback lifecycle.
- Ordinary `PS_MachinePresentation_InitUnselected` deliberately refuses execution
  scopes. Retain that refusal; connect the supported scoped initialization,
  instance ownership and gameplay/menu lifecycle instead of bypassing it.
- `build_scoped_inspection_egg` remains private decoder input. Enable public
  export/discovery only after the installed execution path is connected and tested.

No target was flashed or exercised for this build review. The one-time reinstall
policy above still applies when hardware qualification is ready.

### Installed scoped dungeon wiring (2026-10-29)

This supersedes the execution gaps in the preceding build-review checkpoint.
Inspection and runtime terrain preparation now decode MGW1 v4, validate scope
ownership and initialize the gameplay/menu masks together. Menu storage is
reserved and initialized in the admitted Scene arena. Shared instances remain
gameplay-owned; menu-owned instances are explicitly refused. Receiver delivery
checks the admitted owning machine and cannot execute a suspended instance.

Installed startup binds the existing modal coordinator after initial output is
ready. Menu entry and confirmation use the current map world for selector
resolution; their admitted variable-only handlers cannot issue terrain reads.
Normal menu controls use the existing transactional dispatcher. The map publisher
prepares hidden-world/menu and restored gameplay output before committing focus.
This connects the existing audio-stop, Display and Input owner acknowledgements,
not a parallel executor or new package power policy.

Shell entry during an accepted menu handoff services that work within the existing
UI deadline before pausing; Resume preserves the resulting menu/gameplay scope.
Map replacement requires settled gameplay and retires menu storage before
releasing the Scene. Initial package launch reacquires gameplay input through
the held-input handshake when the preceding package left menu/blocked focus;
ordinary shell Resume does not reset that focus.

Receipt compatibility is now **3**, superseding revision 2 above, to cover receiver
ownership and the retained menu callback layout. The accepted one-time reinstall
policy remains: install again to obtain matching budgets; no automatic migration.

Both canonical ARM rooms now reserve **65,460 / 65,536 bytes**, including an
8,552-byte menu region and the unchanged **7,712-byte / 33-frame** graphics
allowance. The remaining 76 bytes are Scene-arena space, not system RAM. Native
and emulated ARM tests initialize the real scoped map, open/select/confirm,
reopen/cancel, and check menu-visible graphics against the reservation. Native
inspection, owner/lifecycle, held-input, receipt and receiver regressions pass.
The Debug firmware links successfully; no target acceptance is claimed.

`python tools/authoring/build_authored_dungeon.py --scoped` now emits an explicit
hardware qualification egg from the complete canonical source. The ordinary
public export path still refuses unsupported scoped export, and discovery is
unchanged pending hardware acceptance. Use the
[Pause Menu hardware test](../11%20Development%20Tools/Dungeon_Pause_Menu_Hardware_Test.md)
for installation, controls, interruption checks and read-only evidence capture.

### Presentation-neutral menu requests (2026-10-29)

The installed map adapter may commit a settled Open/Cancel/Confirm request
without preparing another outgoing gameplay/menu frame. This is a narrowly
proved transaction path: the projected schedule has already validated, all
required world/instance journals are attached and current, neither journal has
writes, and machine States, object presentation, animation/effect clocks,
polarity and rendered text are unchanged. No cue, render request, Scene exit or
unresolved visual action may escape through this path. Existing finite effects
may still be running; an unchanged timeline does not require completion first.

The proof uses no new Scene storage and leaves the validated output program
untouched if ordinary preparation is required. Resolution repeats the proof and
the normal identity/journal checks. The map job releases its terrain turn before
returning the committed request, preserving the current viewport and owner lease.
The existing modal coordinator then performs the input/audio/display handoff and
publishes the new scope. This does not bypass owner acknowledgements or change
pause, audio, input, sleep or failure-recovery policy. Entry publication and
transactions that change presentation retain their existing preparation path.

The hardware timing motivating this change recorded 480 ms from accepted B/root
delivery to the committed menu request, 990 ms to focus commitment and 1,420 ms
to playback ready. These are cumulative software observations, not optical
latency. This increment targets the outgoing-frame delay only; menu snapshot
publication and the subsequent playback rebuild still require hardware timing.

### Return to Studio integration (2026-10-29)

The operator accepted the installed Pause Menu and reports improved responsiveness
after `b5a57f9`. The new slowest completed opening records 70 ms to the committed
request, 630 ms to focus and 1,070 ms to playback ready. These are software timing
observations; general export qualification and optical/STOP2 measurements remain
distinct. Further latency work is deferred.

[[Studio_Dungeon_Pause_Menu_Integration]] is the current GUI handoff. Public source
editing and preview adapter v1 are ready for Studio's consumer integration;
discovery identifies reference hardware evidence separately from public runtime/
export support. Complete object prefabs and public scoped-map export remain open.

## Acceptance

Start from assets and an empty Scene, not a copy of completed logic:

1. Add a map, grid and camera.
2. Place Player; author facing and checked movement.
3. Configure Follow and clamp.
4. Place and duplicate a Chest prefab with contents and approach side configured.
5. Place two patrol instances, send Take turn directly and connect Caught outputs.
6. Add key/door, loss feedback, restart and room changes.
7. Add inventory Pause Menu; confirm/cancel equipment and return without reload.

At every stage: save/reopen, undo/redo and preview through public operations.
Automated tests must build the relevant logic rather than replay canonical graphs;
Studio designer acceptance is separate. Check bounds, blocking, facing, approach,
offscreen enemies, independent instances, ordered delivery, duplicate loss
suppression, invalid-reference rollback and writer protection.

Cover prefab propagation/overrides, hidden-world collision, initial/retargeted
camera, timers/effects/audio during pause, menu activity, staged inventory changes,
held inputs, nested shell interruption, restart/exit and failure recovery.

Native/preview tests do not prove hardware timing. Preserve dungeon behavior,
shell recovery and measured STOP2. Measure input-to-display separately from
input-to-yield; 250 ms remains an objective, not a claim from functional tests.
Deferred: timed pan, smooth movement, animated terrain, multiple views,
distance-based activation, nested prefabs and runtime spawning.

## Input-active gameplay planning (2026-11-14)

See [[Input_Active_Gameplay_Plan]] for the agreed extension plan covering analog input, fractional checked movement, active gameplay ticks, independent timers and rest/STOP2 handoff. This develops the deferred sub-cell direction; it does not claim implementation or change existing dungeon behavior.
