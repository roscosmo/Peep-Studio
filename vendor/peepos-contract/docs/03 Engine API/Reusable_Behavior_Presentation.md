# API143: reusable actor duplication and presentation

This increment supports complete actor duplication and direct presentation actions
inside reusable behaviours. It does not introduce relay machines, private Studio
hooks, a second executor, or new power policy. The canonical dungeon is unchanged.

## Authoring workflow

Use the existing public `scene.actor.duplicate` command through
`project.apply_commands`. Supply the source instance, new instance identity,
placement and explicit `copy_connections` choice. Artwork, collision, property
defaults, bindings and behaviour reference are copied; instance state remains
independent and the definition remains shared. Unconnected typed flowcharts need
not declare `object_writes`. Duplicate, inspect, undo/redo and Save/reopen all use
normal revisions. Pickup/menu assemblies retain their existing restrictions.

Inside a reusable behaviour response, ordinary action nodes now accept:

- `play_sfx` with `cue_ref`.
- `object.play_effect` with `object_ref`, `effect` (`shake` or `invert`),
  `duration_ms`, `step_ms`, and shake `amplitude`.
- `object.play_clip` with `object_ref`, `animation_ref` and `end_policy`
  (`restore` or `hold_last`).
- `object.cancel_clip` with `object_ref`.

Use `object_ref: "self"` for the instance's sole world visual. If explicit naming
is needed, the instance has optional `visual_bindings`, an array of
`{binding_ref, object_ref}` records; the action uses the binding name. A binding
may reference only a visual belonging to that instance's entity. An ambiguous
Self, unknown sound/animation, invalid effect, or foreign visual is an execution
diagnostic, not an arbitrary target selection. Incomplete source remains editable.
Existing source without this optional field remains valid.

Use existing response/behaviour editing operations (`scene.response.set`,
`scene.machines.set`, or linked behaviour definition editing). Studio should show
Play SFX, Play effect, Play clip and Cancel clip alongside other actions; select
Self/visual binding, then the asset or effect settings. It must not generate a
forwarding event. Actor duplication remaps concrete object bindings.

Completion-event callbacks on these shared actions are explicitly unsupported in
this increment (`completion_inputs: false`); do not offer a callback editor or
silently ignore a callback. Existing ordinary-machine callbacks are unchanged.

## Execution and ownership

Actions retain authored response order and existing queued delivery ordering.
Presentation requests are staged in the enclosing transaction. Failure in a later
recipient rejects the whole chain without publishing sound, effects or clips.
A clip temporarily overlays the instance's selected looping animation. Existing
base-visual writer conflicts remain errors. The compiler derives presentation
claims under the instance's existing declared writer; authors do not maintain
extra owner machines. Asset bytes and behaviour definitions remain shared.

Preview uses the existing scope audio consumer: take queued commands, honour
focus/epoch changes and acknowledge required stops. A queue entry proves a
request, not audible playback. Effects and clips use the existing presentation
scheduler and menu/shell lifecycle.

## Discovery, export and compatibility

Read `scene_machines.instance_behaviors.presentation` in public discovery and
per-Scene capabilities. It publishes supported actions, Self/binding semantics,
callback restriction, rollback, audio protocol and hardware qualification status.
API143 browser transport remains version 1. Installed export is supported only
through the existing map profile and normal whole-project readiness/admission;
this does not enable general non-map shared behaviour export or unbounded effects.

New private ISM1 revision 6 maps instance-local effects to the enclosing Scene
presentation catalog. Old wire revisions retain their prior restrictions.
Firmware launch receipt compatibility is 10 because retained receiver/workspace
layouts changed. Reflash matching firmware and reinstall newly exported packages
for hardware qualification; do not reuse old byte budgets.

## Qualification and distribution

Public Python regressions cover duplication with an unfinished helper, placement,
undo/redo, Save/reopen, direct SFX/shake/invert, clips/cancellation, explicit bindings,
missing references and whole-chain rollback. Native installed-package tests load
fresh and receipt-based packages, exercise shared feedback and menu/shell paths,
and compare gameplay snapshots with preview. These are host tests, not hardware
or audible/optical measurements.

The actual packaged worker is tested in desktop Edge through the public protocol:
empty-project editing, unfinished Save/reopen, complete Enemy duplication,
feedback editing, preview, audio consumption/stop acknowledgement, and pet/dungeon/
modified-combat egg compilation. Android and physical HW6 feedback remain operator
qualification tasks. A worktree candidate is not a published release: after commit,
use the existing qualified browser prerelease workflow. Studio must update both its
pinned contract snapshot and runtime artifact; changing local Python is insufficient.

## Linked-logic duplication correction (compatible API143 patch)

Actor editing now preserves project `flowchart_links`, including typed callable
parameters, actions, pass/blocked outputs and caller-connected State destinations.
It also preserves project-linked behaviour identities and flow links within embedded
behaviours. Duplicated actors still get independent instance state and remapped
placement bindings; definitions remain shared. Nested and unused/unresolved links
remain authored source rather than becoming saved execution copies.

The additive actor capability `preserves_linked_logic: true` identifies this correction.
An attempted mutation of an expanded shared definition is refused atomically as
`ACTOR_ASSEMBLY_LINKED_EDIT`, with an authored graph path. Authors can explicitly
edit bindings or make an independent copy; duplication never chooses that conversion.
Normal revision checks, undo/redo and explicit Save remain unchanged. This is an
API143-compatible source-preservation correction, not a new gameplay or firmware API.

Public-service regressions cover typed actions, both continuations, nested helpers,
copy_connections true/false, copied connections, later shared-definition edits,
placement editing, linked behaviours, undo/redo and Save/reopen. Browser qualification
now exercises actual project-linked helpers instead of only an embedded Helper.
The [audit and correction status](Studio_API143_Authoring_Audit.md) separates the
published baseline from local candidate qualification. Studio must consume a new
pinned published artifact; the original 5e85ad2 API143 bundle remains affected.


## API167: instance-local Show/Hide and action audit

API167 adds `object.set_visibility` to reusable Prefab responses and their
callable flows. This is implemented source support, not a proposed GUI adapter.
The unchanged operation is:

```json
{"kind":"object.set_visibility","object_ref":"self","visible":false}
```

Set `visible:true` to show again. Self is implicit only for one owned world
visual. With several visuals, declare `instances[].visual_bindings` and use its
`binding_ref` in `object_ref`. An explicit `self` binding may name one visual.
A binding cannot reference another instance's visual. It selects one visual,
not every member of the Prefab or gameplay group. Foreign/unbound/ambiguous
bindings and competing active writers remain execution diagnostics.

A typed callable parameter uses `type:visual, access:write`; its action uses
`object_ref:{parameter_ref:"visual"}`. The call binds Self or the named visual.
The resolved action still requires the normal property-specific writer claim.
Passing a writable visual does not grant arbitrary object ownership.

Visibility executes in authored action order and participates in whole-chain
rollback. It changes the live visual override, not authored defaults. Restart
restores authored defaults. Menu/shell presentation masks remain separate;
Show cannot bypass those masks. Hiding does not stop timers, change State or
health, remove collision/targeting membership, cancel clips, or delete content.
Thus a Defeated response can set its gameplay properties and hide its own art,
without a generated relay event. Defeat collision/target policy remains authored.

Discovery: `instance_behaviors.presentation.actions` includes the action;
`presentation.visibility` publishes the visual-only semantics and schema.
`target_authoring.actions.object.set_visibility` overrides the older aggregate
category. Source schema versions 3/4 and protocol 1 remain unchanged. Packages using
prefab visibility require ISM1 revision 8 and the matching firmware; older
firmware rejects that metadata at admission. Packages without prefab visibility
retain their prior metadata revision. Existing instance-effect mappings bind the ordinary visibility
operation and derive the instance writer's `visible` claim. The firmware instance-effect filter now admits only the existing object
visibility opcode, with a live visibility-writer check. Other object operations
remain refused. No new allocation, timer, driver, sleep policy or receipt revision
is needed.

### Audit of prefab logic boundaries

| Facility | Authoring, preview and installed export | Boundary |
|---|---|---|
| Properties and Facing | Supported | Declared writable instance bindings; Target coordinates remain read-only |
| Checked destinations and instant/Animated Move | Supported | Existing collision, ownership, single-use and completion rules |
| SFX | Supported | Existing audio consumer protocol and bounded transaction budgets |
| Shake/invert effects, play/cancel clip | Supported | Self/named owned visual; individual completion callbacks remain unsupported in this direct presentation path |
| Show/hide | Supported in API167 | Visual-only; direct response and writable visual flow parameter |
| Callable flows | Supported for admitted actions | Bounded calls, no recursion/waits; not permission to use every Scene action |
| Fixed one-shot timers | Supported | Independent instance timers; explicit Start/Restart/Cancel; freeze in menu/shell |
| Named sends/declared outputs and typed input | Supported within published bindings | Existing queue/order/ownership limits; arbitrary dynamic payload forwarding is not implied |
| Persistent inversion, set/clear static frame, select visual | Implemented in API168 working tree | Owned visual; frame selection cannot compete with a presentation selector; HW6 fixture confirmed |
| Projectile launch inside shared behaviour | Not build-supported | Ordinary Scene response support does not imply prefab support |
| Raw Scene-object positioning, camera and Scene-wide visibility control | Not generally admitted as prefab presentation actions | Use supported entity movement and explicit Scene ownership; do not generate hidden workarounds |
| Whole-instance activation/deactivation | Proposed only | No new public operation in API167 |

This table describes execution admission. Incomplete/unsupported authored source
may remain saved and diagnosed; that is not permission to offer it as executable.
Existing generic errors and legacy aggregate discovery must not be read as a
complete list of context-specific actions. Per-action/nested capabilities win.

### Separate proposal: Activate/Deactivate instance

A whole-object switch should be distinct from visibility. A future deactivation
contract must define collision, target/group eligibility, queued events, timers,
ongoing moves/projectiles/clips, completion delivery, and reactivation (resume
versus reset). It should preserve authored identity and permit reactivation rather
than deleting Scene source. This is recorded for planning, not implemented or
advertised as available. Do not label Show/Hide as Remove/Deactivate.

### Verification

Public tests cover Self, named bindings, two-instance isolation, multiple owned
visuals, ambiguous Self, foreign/unbound targets, competing writers, boolean
validation, action ordering, rollback, typed flows, undo/redo, Save/reopen and
package export. Installed playback uses the public compiled package and existing
firmware loaders/dispatcher; Platform receipts are simulated. The API167 worker
qualifier covers Self and named callable visuals, isolation, shell resume,
history/archive persistence and browser/native package-byte equality. Release
publication requires its report for the exact artifact. The author confirmed HW6
API167 visibility on 2026-12-02: A hides one enemy, Left shows it again, the other
instance remains visible, shell Resume works, and the device returns to STOP2.
Android interaction is not newly qualified by these tests.

## Remaining prefab action support: implementation plan (2026-12-02)

Status: approved planning scope, not implemented capabilities. API167 visibility
is the baseline. No API numbers, command names, or wire versions below are reserved
by this plan. Publish exact forms only with their versioned contracts and working
authoring, preview and installed execution. Preserve existing projects and the
canonical dungeon; build the acceptance example as a separate public-authored project.

### Goal and authoring boundary

An author can build a melee enemy, ranged enemy, timed trap and defeated enemy
inside a linked reusable behaviour, with independent placed-instance state.
Self and named instance bindings must work in direct responses, lifecycle handlers
and admitted callable flows. Actions stay on transition lines in authored order;
flows provide decisions. Asynchronous actions return without waiting. Completion
arrives as an instance-local input, not a suspended flow or a generated relay machine.

Studio owns labels, graph presentation, binding pickers and reusable editing UX.
PeepOS owns reference scope, permissions, lifecycle, ordering, transactions,
preview semantics, compilation, device admission and bounded execution. Studio
must not synthesize hidden properties, forwarding handlers, timers approximating
completion, or coordinate writes to bypass missing operations.

Group membership and behaviour identity remain separate: a group selects instances;
it does not own their behaviour, artwork or mutable state. A convenient GUI prefab
editor must preserve that distinction. Visibility is not activation.

### Milestone 1: finish the action/context inventory and binding contract

Extend the audit from presentation categories to every public executable action
and condition relevant to prefab authoring. Trace each through source validation,
typed-flow substitution, preview, package lowering and installed dispatch. Record
direct response, State entry/exit, callable-flow and declared-output contexts
separately. Include coordinated presentations, projectile descriptors, recurring
and calendar timers, received values and event forwarding; ordinary-machine
support must never be inferred to imply reusable support.

For each row publish implemented, deliberately restricted, or missing, with the
exact public form, diagnostic path and firmware requirement. Replace misleading
aggregate capability claims with per-action/context discovery. Keep incomplete
authoring and Save available while Run/build readiness rejects unsupported logic.
Do not advertise a newly executable action until both preview and export work.

Unify the existing binding rules rather than create a second ownership system:
Self identifies the current instance; named visuals select its owned artwork;
readable target references grant no write permission; writable flow parameters
retain property-specific authority. Duplication preserves linked definitions while
copying instance state and bindings independently. Sharing artwork shares asset
bytes, not visibility, animation phase or completion identity.

### Milestone 2: complete instance-owned visual actions

Connect persistent inversion and supported base-art/animation-selection operations
to Self and named visuals, reusing ordinary object semantics where they exist.
Distinguish authored defaults, persistent runtime overrides, temporary effects and
one-shot clips. Define and test restoration when these overlap: finishing an effect
must not overwrite a newer base choice, and hiding must not cancel a clip implicitly.

Do not expose an arbitrary frame number as a substitute for selecting admitted art.
All selectable assets and frame combinations must be known to export/admission and
included in graphics budgets. World position continues to belong to the entity;
visual offsets/attachments must not become unauthorized logical position writes.
Expose supported positioning through named visual/attachment bindings only.

### Milestone 3: instance-local completion and coordinated attacks

Extend the existing clip/effect completion mechanisms and coordinated presentation
descriptors to reusable instances. Reuse the receipt and timeline mechanisms in
[Coordinated Attack Presentation](Coordinated_Attack_Presentation_Plan.md), rather
than introducing another playback engine. Audit which effects already have a
meaningful completion boundary before advertising a callback for them.

Bind completion to a declared input of the initiating instance. Tokens include
Scene activation, instance identity and operation generation; stale/replaced or
cancelled work cannot complete a later operation. Normal completion is exactly
once. Preserve established cancellation semantics; add an explicit cancellation
outcome only if the authored contract requires it, never report cancellation as
successful completion. Declare the final Display receipt boundary for new forms.

Support named multi-visual attack members, captured Facing/attachments, per-instance
busy state, milestone delivery and overall completion. Two enemies may attack
independently. Keep hit logic separate from visuals and preserve existing ordered
group/descendant-event semantics. A flow may start an attack and return; its caller
does not retain a flow stack until the animation ends. Menu/shell pause and resume
retain the operation and suppress duplicate completion.

### Milestone 4: reusable projectile launch

Bind existing projectile descriptors to the instance shooter, named projectile
visual, query/group and declared hit/miss/blocked completion inputs. Connect direct
and typed-callable launch through the same installed path described in
[Projectile Launch Contract](Projectile_Launch_Contract.md). Do not create an
enemy-specific projectile implementation or built-in damage operation.

Retain the existing captured target, eight-direction ray/corner rules, impact
eligibility check, typed impact delivery and impact-before-completion ordering.
No retargeting to a different occupant at impact. Each admitted shooter/visual has
independent bounded flight state; busy overwrite is rejected transactionally.
Launch bindings, completion recipients and all descendant effects participate in
whole-chain admission. Failure before commit leaves no flight, sound or mutation.
Admission reserves storage for simultaneous instances and all retained art phases.

### Milestone 5: Activate/Deactivate instance

This is a distinct lifecycle facility, not Show/Hide or authored deletion. The
following is the recommended first contract, requiring explicit agreement before
implementation because it determines gameplay semantics:

- Deactivation takes effect atomically at the response transaction commit. Actions
  before it and the terminal still obey authored order; asynchronous cleanup cannot
  expose a partially active instance. Never silently reorder authored actions.
- An inactive instance retains its identity, properties, bindings and authored
  membership, but contributes no collision/occupancy, target eligibility or group
  delivery and runs no ordinary gameplay handlers/timers. An explicit lifecycle
  operation from an authorized active owner can reactivate it.
- Cancel outstanding instance-owned moves, clips, coordinated attacks and flights
  through their existing retirement paths. Do not roll back an Animated Move's
  already committed destination or emit successful arrival/attack completion.
  Remove temporary presentation only after safe owner retirement. Other shooters'
  captured targets become ineligible through the existing impact check.
- Already queued ordinary deliveries carry lifecycle identity and become stale
  after deactivation. Their suppression must be observable in diagnostics/trace,
  not treated as a transaction failure or delivered to a reactivated generation.
- First increment reactivates retained properties at the configured initial State,
  with fresh operation generations, timers and State-entry lifecycle. Preserve
  stored position and persistent visual choices; release the inactive visual mask.
  Activation must validate occupancy before commit. A blocked activation must have
  an authored outcome, not cause a package error or overlap silently.
- Resume-in-place, reset-to-authored-defaults and spawn/despawn are separate future
  policies. Do not overload this first switch with implicit respawn behaviour.

Before coding this milestone, settle inactive-member aggregation, group traversal
when one member deactivates another, cancellation callbacks, and blocked activation's
public result. Decide these using the existing scoped values/flow branching model;
do not add action exit sockets or hidden variables. Deactivation is not required
for earlier visual/completion/projectile milestones to ship.

### Scene-wide actions and deliberately separate work

Do not grant a prefab unrestricted camera, unrelated visual, Scene transition or
map mutation authority. Where a reusable action needs one of these, assess an
explicit typed capability/binding to the existing owner; either support it end to
end or publish a precise restriction. Ordinary enemy attacks, defeat, disappearance
and timer-driven behaviour must not require such an adapter. Persistent savegame
state, spawning, pathfinding and continuous input-active gameplay remain separate
planned capabilities, not promises hidden inside this action-support work.

### Delivery sequence and completion criteria

For each milestone, complete this vertical increment before starting the next:

1. Version the public schema/discovery and compatibility fixtures; retain old
   semantics and encoding for projects not using the extension where possible.
2. Connect editing, diagnostics, duplication, linked definitions/independent copies,
   undo/redo and explicit Save/reopen. Recheck revision/ownership failures atomically.
3. Connect preview and device lowering/dispatch together, including installed Scene
   storage, event-chain limits, graphics budgets and receipt compatibility. Size by
   admitted use, share immutable definitions and assets, retain independent mutable
   state. Measure stack/RAM; do not merely squeeze a small fixture into fixed arrays.
4. Test direct/lifecycle/callable contexts, two independently operating instances,
   foreign bindings, failed transaction rollback, stale completion and menu/shell
   interruptions. Test old public packages as regressions.
5. Qualify the actual packaged worker: public edits, execution, history, archive
   reopen and package compilation. Run those compiled packages through the real
   installed loader/executor with bounded simulated receipts; then verify hardware.
6. Publish a pinned browser artifact and matching contracts, with per-context
   capability/limits and exact firmware compatibility. GUI receives each complete
   increment, not a preview-only promise. Report Android qualification separately.

### Playable acceptance example

Use a small separate arena with two duplicates of each relevant enemy, visibly
different positions and a clear player attack. A melee enemy winds up, swings its
named weapon and recovers on completion; a ranged enemy launches a visible shot
and recovers through hit/miss/blocked outcomes. Defeat plays its clip/SFX, then
hides; after lifecycle support lands, it deactivates and stops blocking/targeting.
Show persistent visual changes as an obvious damaged appearance, not a pixel test.

Play normally, defeat one enemy while its duplicate remains active, and interrupt
an attack with Menu and shell. Verify no duplicate impacts, stuck busy state or
lost completion, independent timers, and STOP2 when no awake work remains. Include
a clear activation control only for the lifecycle milestone. Exercise wall-blocked
shots and a target moving out of the captured impact cell. Automation covers all
directions and boundary cases; hardware acceptance must not become a long sequence
of memorized button presses. Preserve the existing dungeon as a regression reference.

## API168 action audit and binding contract

Status: source, public tests, native installed playback and actual browser-worker
qualification pass; firmware builds and stack check passes. Not yet published;
physical API168 appearance is confirmed below; Android qualification remains pending.
This section supersedes the API167 persistent-appearance restriction only. It does
not imply that the later completion/projectile/deactivation milestones have landed.

### Exact persistent visual operations

```json
{"kind":"object.set_inversion","object_ref":"self","mode":"inverted"}
{"kind":"object.set_frame","object_ref":"body","frame_ref":"enemy.damaged"}
{"kind":"object.clear_frame","object_ref":"body"}
{"kind":"object.select_visual","object_ref":"body","animation_ref":"enemy.damaged_loop"}
```

Inversion mode is `normal`, `inverted`, or `toggle`. These mutate live presentation,
not authored defaults. Set frame selects an admitted sprite frame with exactly the
visual's dimensions; clear frame removes that static selection and restores the
existing base artwork/animation. It does not choose a new animation, reset State,
rewind gameplay, or cancel a clip. `object.select_visual` selects exactly one
admitted `visual_ref` or `animation_ref` as the persistent base. Restart restores
authored defaults. Temporary
effects/clips remain overlays over the current underlying appearance; restoration
must not reinstate the appearance from before a later persistent action.

Frame operations cannot coexist with a presentation selector owning the same
base visual. This preserves the ordinary-machine ownership rule. Inversion,
visibility and temporary clips/effects can coexist with selectors under their
existing separate ownership rules. `select_visual` uses the ordinary final-identity
phase policy: an unchanged selection preserves phase. It is not runtime asset import.

All four actions use the same implicit Self/named owned-visual rules as visibility.
Typed flows use `object_ref:{parameter_ref:"visual"}` and `type:visual, access:write`.
The bound action still needs `inverted` or `visual_ref` authority respectively;
possession of a writable visual is not blanket permission to move the entity.
Read-only, foreign, unresolved and ambiguous bindings remain diagnosed. Setting a
frame on a non-sprite, unknown frame or mismatched size fails execution admission.
The authored data remains available for repair; it must not fail only after Run.

ISM1 revision 9 admits these instance object operations, using the existing object
opcodes and journals. The byte layout is unchanged from revision 8. New packages
using these actions require updated firmware. Visibility-only packages retain v8;
packages using neither retain their existing encoding. No new Scene allocation or
receipt layout is introduced. Discovery includes `presentation.persistent_visuals`,
`presentation.action_bindings` and `presentation.binding_rules`; schemas publish
`persistentVisualAction` in instance-behaviors-v3 (also applicable to source v4).

### Per-operation prefab boundary

The table concerns reusable behaviour execution, not arbitrary ordinary-machine
operations. A typed callable body inherits its caller's scope; expanding a flow
does not grant Scene authority. Declared actor-output responses are separately
owned ordinary responses, not evidence of direct reusable support.

| Public action or response node | Direct prefab response / callable body | Binding or restriction |
|---|---|---|
| `property.set`, `property.add` | Supported | Declared writable local property; existing bounds policy |
| `facing.set` | Supported through existing lowering | Writable bound Facing, independent of movement |
| `destination.move` | Supported | Existing prior clear-check and invalidation rules |
| `destination.move_checked` | Supported | Scoped checked destination, correct owner, single use |
| `movement.start`, `movement.start_checked` | Supported through reusable move descriptors | Independent instance timelines; same checked destination and arrival semantics |
| `play_sfx` | Supported | Admitted cue; existing audio protocol and transaction budget |
| `object.set_visibility` | Supported, HW6 confirmed | `visible` writer; visual only |
| `object.set_inversion` | API168 | `inverted` writer; normal/inverted/toggle |
| `object.set_frame`, `object.clear_frame` | API168 | `visual_ref` writer; static frame/base restoration; selector exclusion |
| `object.select_visual` | API168 | Owned admitted frame or animation; final identity/phase policy; selector exclusion |
| `object.play_effect` | Supported | Effect writer; admitted temporary effect; no prefab completion input yet |
| `object.play_clip`, `object.cancel_clip` | Supported | `visual_ref` ownership; no individual prefab completion input yet |
| `start_timer`, `restart_timer`, `cancel_timer` | Supported | Behaviour-local fixed one-shot action-started timer, source v4 |
| `send_event` | Supported within declared addressing | Local named input or admitted interface lowering; no unrestricted Scene recipient |
| `emit_output` | Supported through declared interface | Explicit output binding; does not itself create a relay handler |
| `target`, `send_input`, `input.apply`, `input.compare` nodes | Supported by typed response lowering | Declared types, captured target, recipient/write authority and queue limits |
| `probability`, `group.aggregate`, ordered `group` nodes | Existing terminal-response support | Admitted group bindings, seeded decisions, descendant-event/continuation budgets |
| `call`, `return` | Supported bounded callable/terminal graph | No waits/recursion; outputs retain caller scope and terminal ordering |
| Property/collision/adjacency/distance/destination decisions | Supported | Existing named query/property scopes; runtime values observed in authored order |
| `object.set_position`, `object.move_by` | Not admitted by prefab presentation filter | Logical movement belongs to the bound entity; not a sprite-coordinate shortcut |
| Arbitrary Scene/package variable writes | Not admitted as implicit prefab local actions | Use explicitly supported typed/property binding forms; no hidden scratch variables |
| `projectile.launch` | Not yet reusable | Milestone 4; ordinary-machine launch is not prefab support |
| Coordinated presentation start | Not yet qualified for reusable bindings | Milestone 3, including completion recipient and member ownership |
| `menu.open`, `menu.close`, `exit_to_shell`, Scene replacement | Not direct prefab actions | Scene/scope ownership; START remains OS-owned |
| Runtime camera, world-layer/group visibility | Not generic executable prefab facilities | Existing target restrictions remain |
| Recurring/random/calendar prefab timers | Unsupported by prefab timer contract | Fixed `time.scene_elapsed` action-started one-shot only |
| Activate/Deactivate, spawning, runtime asset import | Not implemented | Separate lifecycle/asset contracts required |

There is no new general `on_entry`/`on_exit` action list in this increment. Existing
State transitions and named-event routes keep their lifecycle; neither this table
nor a writable flow parameter promises a new startup or completion hook. Future
lifecycle actions need an explicit public form and both preview/device tests.

### Evidence and acceptance

The audit follows `instance_source`, `instance_behavior`, `behavior_response`,
`behavior_interface_source`, `behavior_presentation`, `callable_flows` and
`terminal_order`, then the existing instance/response/device presentation paths.
The restrictive instance compiler is intentional: its error message describes
post-lowering operations, not the complete author-facing supported action list.
Discovery must use the per-action binding records, not that legacy error sentence.

API168 tests cover implicit Self, named writable callable visuals, instance
isolation, static frame/clear, animation selection and inversion order, overlay restoration, unknown
frames, read-only parameters, selector conflicts, rollback, history and archive
reopen. Native qualification loads the public compiled egg through full inspection
and saved-receipt paths and tests independent appearance through shell interruption.
Actual browser-worker qualification must match the native compiled package bytes.
The author confirmed the API168 HW6 appearance fixture on 2026-12-02: all
appearance controls affect only one enemy, its duplicate remains unchanged, shell
Resume works and the device returns to STOP2. This qualifies the tested fixture,
not every authored combination. Android interaction remains unqualified.

Local worker qualification passed for API168 candidate SHA-256
`591ddae3184b6111a02d88585820f1e7f6790f530b088b432345c6621c7a19e5`,
including named callable animation selection, static override, instance isolation,
history, save/reopen and browser/native package equality. Publication rebuilds and
requalifies the committed revision; this local worktree candidate is not a release.
