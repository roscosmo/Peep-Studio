# Project linked behavior library - API128

Implemented for opt-in `terminal_order_v1` authoring and host preview. Existing
projects, Scene-local behaviors, canonical fixtures and supported legacy exports
retain their behavior. No migration or firmware changes are introduced.

## What is reused

`project.behavior_definitions` contains existing v3 shared-behavior definitions:
States, properties, interface inputs/outputs, collision and adjacency queries,
checked destinations, machine logic, local typed flows and project-flow links.
A Scene's `machine_logic.instance_behaviors.behavior_links` contains explicit links:

```json
{"behavior_id": "patrol", "definition_ref": "horizontal_patrol"}
```

Instances continue referring to the local `patrol` identity. Each instance retains
its own entity, target, writer and output connections and its own runtime State
and property values. Sharing a definition does not share instance state. Scene
objects, placements, maps, ordinary machines and presentation bindings are unchanged.
This is logic reuse, not a complete actor prefab or automatic placement operation.

The reusable definition is the existing one-role v3 behavior grammar, not an
arbitrary ordinary machine. Existing restrictions on physical inputs, timers,
presentation actions and external writes remain. Scene resources enter through
existing instance bindings; local property and query names belong to the behavior.
Outputs connect through explicit instance/Scene bindings. Existing validation
checks same-map identities, target pairs, writers, interfaces and bounded ordering.
Library links do not confer additional permissions or introduce event relays.

## Public authoring workflow

1. Create a definition with `project.behavior.set`.
2. In each Scene, use `scene.behavior.link` with a chosen local behavior ID.
3. Create/bind instances using the existing public shared-behavior graph operations.
   Set each entity, target, writer and output connection explicitly. An existing
   instance can use a link without changing its behavior_ref.
4. Edit the project definition to update linked uses at the next preview
   preparation/reset. This does not live-patch a running transaction.
5. Use `scene.behavior.make_independent` when this Scene needs separate logic.

Commands through `project.apply_commands`, with normal revision checks:

| Command | Required fields beyond kind | Effect |
| --- | --- | --- |
| `project.behavior.set` | `definition` | Create/replace by definition.behavior_id |
| `project.behavior.remove` | `definition_ref` | Remove definition; retain links and instances |
| `scene.behavior.link` | `scene_id`, `behavior_id`, `definition_ref` | Create or explicitly retarget a link |
| `scene.behavior.unlink` | `scene_id`, `behavior_id` | Remove link only |
| `scene.behavior.make_independent` | `scene_id`, `behavior_id` | Replace link with a local definition |

Optional `command_id` is accepted. Set replaces the entire definition; it is not a
partial merge. Linking can create an empty v3 envelope on a Scene that already has
a machine graph. It never converts an older shared-behavior envelope automatically.
A local definition and link cannot own the same ID. Linking a missing definition
is saveable incremental work. There is no implicit promotion of existing local
logic: set the project definition and explicitly replace its local definition
with a link using the existing graph edit and link commands in one atomic batch.

## Independent copies and dependency lifetime

Make independent keeps the local behavior ID, so instances and outgoing bindings
are not rewired. It copies States, logic and local helper definitions. Any linked
project flow and its transitive helper closure are copied into that behavior's
local graph, retaining the root flow alias and allocating collision-free helper
identities. There are no hidden dependencies on the original behavior/flow library
after the copy. Missing flow dependencies refuse the copy atomically, even when
those links are unused during preview. The author can repair or explicitly unlink
them; they are never silently discarded.

All instances referencing that local behavior use the newly independent definition
but still have independent state. This operation copies a definition for a Scene;
it does not duplicate an actor or detach just one of several instances. To give
one instance separate logic, create a separate local link/identity, repoint that
instance explicitly, then make that link independent.

No per-link overrides, implicit detach, nested behavior instantiation or automatic
reference repair. Re-linking an independent copy requires explicitly removing or
renaming the local definition first. All operations participate in normal atomic
batches, undo/redo and explicit Save; no virtual files are written.

## Readiness and diagnostics

Preview privately resolves links required by existing instances, before flow
resolution, response lowering and existing admission. Source remains linked on
Save. Uninstantiated missing links can remain as inactive drafts. Missing/duplicate
required definitions report `BEHAVIOR_LIBRARY_INVALID` with Scene, local alias and
project definition paths. A removed link leaves its instances' missing-reference
diagnostics intact. Invalid instance writer/target/output bindings remain visible
through existing authored-path diagnostics and block Strict Run, not Save.

This is not Draft Run. Invalid connected behavior is not silently skipped. Source
edits do not reset or patch current preview instance state; preview preparation
creates a fresh execution view under the existing lifecycle.

## Discovery and limits

Read `service.hello.execution_semantics.contracts.terminal_order_v1.behavior_library`,
effective per-Scene `behavior_library`, `instance_behaviors.project_library` and
`supported_commands`. `project_definition_kinds` now includes `typed_flowcharts`
and `shared_behavior_v3`; it does not mean arbitrary machine definitions.

Schemas:
- `schemas/authoring/behavior-library-v1.schema.json`: project definitions/Scene links.
- `schemas/authoring/behavior-library-command-v1.schema.json`: commands.
- `schemas/authoring/instance-behaviors-v3.schema.json#/$defs/behavior`: definition.

At most 64 project definitions and 16 links per Scene. Existing compiled behavior,
instance, graph, flow expansion and bounded-transaction limits still apply; these
source-library capacities are not a device capacity increase.

Supported: editing, Save/reopen, atomic revision-checked commands, undo/redo and
host preview through the existing shared-behavior execution paths.
Unavailable: device export for terminal_order_v1, arbitrary machine library bodies,
per-link overrides, automatic migration and Draft Run. API129 adds limited input-driven
stepping and breakpoints; see [[Preview_Debugger_Foundation]]. Existing
Scene-local definitions and legacy export support are unchanged.

## Verification

Public-operation tests cover two-Scene propagation, independent instance States,
copy isolation, flow dependency copies, removal/missing-reference diagnostics,
invalid writer bindings, atomic copy failure, local-name collisions, stale
revisions, unused links, undo/redo, Save/reopen and legacy/export boundaries.
The regression suite also exercises existing local behaviors, flows, maps,
terminal ordering, shared triggers and canonical compatibility fixtures.

Related: [[Project_Flow_Library]], [[Typed_Callable_Flows]],
[[Authoring_Foundations_Contract]], [[Terminal_Order_Execution]].
