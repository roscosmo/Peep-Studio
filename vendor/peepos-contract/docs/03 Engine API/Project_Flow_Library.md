# Project linked flow library - API127

Implemented for opt-in `terminal_order_v1` host authoring and preview. Existing
contracts, local flows, canonical projects and device export behaviour are unchanged.
This is generic typed-flow reuse. API128 adds [[Project_Behavior_Library]] for
project-level v3 shared behaviors.

## Authoring model

A project owns `flowchart_definitions`, an array of typed callable definitions
using the API126 parameter/output contract in [[Typed_Callable_Flows]]. An ordinary
Scene graph or shared behavior graph owns `machine_logic.flowchart_links`:

```json
{"flowchart_id": "check_target", "definition_ref": "adjacency_check"}
```

The first identity is a local alias; the second names the project definition.
Call nodes use the local alias and retain their own typed arguments and output
continuations. Names do not grant ownership: supplied writes still require the
caller's existing writer permissions. Project definitions cannot capture literal
Scene resources; use explicit parameters for variables, objects, actors,
properties, destinations and event recipients. Literal values remain supported.

Nested helper calls inside a project definition refer to project definition IDs,
never an accidental same-named Scene helper. Missing or recursive dependencies
produce authored-path execution diagnostics. No event bridges are generated.

## Public commands

Submit these through `project.apply_commands` with the normal revision check:

| Command | Required payload beyond kind | Effect |
| --- | --- | --- |
| `project.flowchart.set` | `definition` | Create or replace by definition.flowchart_id |
| `project.flowchart.remove` | `definition_ref` | Remove definition; preserve callers and links |
| `scene.flowchart.link` | `scene_id`, `flowchart_id`, `definition_ref` | Create or retarget an explicit local link |
| `scene.flowchart.unlink` | `scene_id`, `flowchart_id` | Remove link; preserve calls |
| `scene.flowchart.make_independent` | `scene_id`, `flowchart_id` | Replace link with local definitions |

Scene commands accept optional `behavior_ref` to select a shared behavior graph.
They do not change that behavior's instances or bindings. `command_id` is optional.
Set is a whole-definition update, not an implicit merge or migration. Local
identities and links must not collide. Linking does not overwrite a local flow.
Use existing graph/response editing operations to author calls and continuations.

Make independent copies the root and all transitive project helper dependencies.
The root retains the local alias, so calls need no rewiring. Copied dependencies
receive collision-free local `copy.N` identities; their calls are rewritten only
inside the copied definitions. Library edits can no longer affect that closure.
A missing dependency refuses the entire copy transaction. There are no per-link
body overrides or automatic detach operations. To relink an independent flow,
explicitly remove/rename the local definition before creating the link.

## Persistence, readiness and compatibility

All commands use the existing atomic batch, undo/redo and explicit Save mechanisms.
Library data lives in project.json; links live in Scene source. Preview resolution
is private and never writes generated definitions back into the authored project.
No virtual sources, canonical fixture changes or firmware changes are involved.

Incomplete definitions and missing links can be saved. Strict Run diagnoses
missing dependencies when participating calls require them. An unused missing
link does not by itself activate work or block preview. Machine participation is
resolved before library preparation. Namespace collisions remain invalid.
Removing a referenced definition or link does not repair the calls; fixing the
reference or undo restores execution. No implicit migration is performed: library
commands require terminal_order_v1, and legacy contracts retain their semantics.

Library edits take effect on the next preview preparation/reset, not by patching
a currently executing transaction. Source diagnostics identify the Scene alias
and project definition dependency where resolution fails. Existing typed-call
errors retain their caller/helper paths. Trace paths use resolved local aliases;
these are candidate visits, not an instruction-step debugger or proof of commit.

## Discovery, bounds and unsupported paths

Read `service.hello.execution_semantics.contracts.terminal_order_v1.flow_library`
and effective per-Scene `flow_library` / `supported_commands`. Ordinary and shared
response capabilities also expose `flow_library`. `project_logic_library` is true
only for this effective contract; `project_definition_kinds` includes `typed_flowcharts` (and, since API128,
`shared_behavior_v3`).
Typed-call discovery reports `project_definitions: true`.

Schemas:
- `schemas/authoring/flow-library-v1.schema.json`: definitions and links.
- `schemas/authoring/flow-library-command-v1.schema.json`: command payloads.
- `schemas/authoring/callable-flow-v1.schema.json`: definition bodies.

Limits: 64 project definitions, 16 links per graph, and at most 16 resolved local
plus imported definitions per graph. Separate root links may materialize separate
private dependency closures. Existing maximum four nested calls, eight parameters
and outputs, 32 expanded response nodes and transaction/path/work limits still
apply. No recursion, waits, unbounded loops or implicit ownership elevation.

Supported: authoring/save, undo/redo, ordinary and shared-behavior host preview.
Not supported: device export for terminal_order_v1, arbitrary ordinary-machine
library bodies, automatic migration, Draft Run or flow overrides. API129 adds limited
input-driven stepping and breakpoints; see [[Preview_Debugger_Foundation]].
Existing legacy project export remains unchanged.

## Verification

Public-service tests construct definitions/links and cover two-Scene propagation,
independent nested copies, shared-behavior calls, missing/captured/recursive
references, alias collisions, atomic refusal, stale revisions, unused links,
undo/redo, Save/reopen and discovery/export boundaries. Compatibility suites
continue exercising legacy local flows, startup, trigger precedence, map execution
and existing incremental projects.
