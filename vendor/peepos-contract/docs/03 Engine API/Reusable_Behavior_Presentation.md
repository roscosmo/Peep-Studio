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
