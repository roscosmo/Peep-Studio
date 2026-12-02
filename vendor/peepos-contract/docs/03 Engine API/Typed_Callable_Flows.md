# Typed callable flows and outputs - API126 through API157

API126 introduced opt-in host preview for `terminal_order_v1`; subsequent
increments connected the bounded calls to installed execution. API157 adds typed
received-value forwarding and writable visual/Facing bindings. Existing
fixed-reference flows and old execution contracts retain their behaviour.

Planned extension: [[Checked_Destination_Values_Plan]] defines branch-scoped
captured destinations, typed flow inputs/outputs and Animated Move consumption.
It is not current API support. The `destination` parameter below still binds a
destination definition ID, not a returned captured clearance value.

## Public source and editing

Typed definitions live in `machine_logic.flowcharts`, alongside legacy flows.
A typed definition has `flowchart_id`, `display_name`, `parameters`, `outputs`,
`root` and `nodes`; optional `layout` is editor metadata. It has no writer lists:
writable arguments do not grant rights the calling machine lacks. Its identity
is the link; editing a definition affects all its calls. Project-level definition
libraries and explicit independent-copy tooling remain separate work.

Use `scene.flowcharts.set` for ordinary Scene definitions. Use
`scene.machines.set` for the complete graph, including definitions inside a
shared behaviour's `machine_logic`. Use `scene.response.set` to edit the caller
response (with `behavior_ref` for shared behaviours). Source/schema admission,
revision checks, atomic batches, undo/redo and explicit Save are unchanged.

Schema: `schemas/authoring/callable-flow-v1.schema.json`.
A `call` is a response node, not a Send action or State transition:

```json
{
  "node_id": "try_step",
  "kind": "call",
  "flowchart_ref": "try_move",
  "arguments": { "step": "player_right" },
  "continuations": { "moved": "advance_turn", "blocked": "stay" }
}
```

Each continuation names a node in the caller. That node may perform actions,
make another decision/call, enter a State at a terminal, or end successfully with
Stay. Returning Blocked does not itself select a State or discard preceding
writes. Changing an output label does not change its stable `output_id`.
A helper ends with `{"node_id":"end", "kind":"return", "output_ref":"moved"}`.
Helpers cannot return a State/Scene destination or secretly stop their caller.

A callable body uses the same ordered actions/decision graph as a response,
plus call nodes. Its decisions may follow writes. Decision edges retain the
existing `label` and `next` fields. Every declared output must have a caller
continuation, including intentionally ignored results (connect those to Stay).
Unwired outputs and invalid references can save but block Strict Run.

## Parameter bindings

Each declaration has `parameter_id`, `type`, and optional `access` (`read` by
default, or `write` for references). Variable/property declarations also specify
`value_type` (`int32` or `bool`). Every call supplies all parameters explicitly.
Value arguments are immutable literals for an invocation. In a typed receiver,
API157 also permits the current received `int32` or Boolean argument; arbitrary
runtime expressions remain unsupported. Reference reads continue to observe
current tentative transaction values.

| Type | Actual argument | Use in helper |
| --- | --- | --- |
| `int32` | Signed 32-bit integer | `{"parameter_ref":"amount"}` in a supported value field |
| `boolean` | JSON Boolean | Same expression in a Boolean field |
| `direction` | `up`, `down`, `left`, `right` | Same expression in a named direction field |
| `variable` | `{"variable_scope":"package", "variable_ref":"count"}` (or Scene scope) | `binding` supplies those fields to a variable action/check |
| `object` | Scene visual object ID | Parameter expression in `object_ref` |
| `visual` | Scene object, or reusable-behavior `Self`/named visual binding | Writable parameter in effect/clip `object_ref` |
| `actor` | Independent Scene entity ID | `{"parameter_ref":"actor", "member":"x"}` or `y` supplies its world-coordinate reference |
| `property` | Shared-behaviour property name | Parameter expression in `property_ref` |
| `facing` | Named ordinary Facing reference or shared Self Facing property | `facing_ref` in a named Facing operation |
| `destination` | Existing checked-destination ID in caller context | Parameter expression in `destination_ref` |
| `event` | Actual `machine_ref` or `instance_ref`, plus `event_ref` | `binding` supplies those fields to `send_event` |

For example, a variable write is:

```json
{
  "kind": "set_variable",
  "binding": { "parameter_ref": "counter" },
  "operation": "assign",
  "value": { "parameter_ref": "amount" }
}
```

`binding` merges reference fields, never overriding other fields. Parameter
expressions do not interpolate strings. Nested calls may forward whole reference
bindings; forwarded types must agree and read-only access cannot become writable.
A typed helper's reference-writing actions must target writable parameters.
Existing single-writer, object-property, entity-position and behaviour-property
admission still checks the resolved operations, including aliases. Event inputs
must exist; sends retain the recipient restrictions of their execution context.
Shared helpers do not acquire unrestricted cross-instance or Scene writes.

The Try move example uses a writable `destination` parameter. Its Clear decision
precedes `destination.move`; Moved/Blocked outputs go to caller continuations.
The existing same-path collision proof remains in force. This is reuse of an
explicit caller destination, not a new implicit collision side effect on all
position writes. Actor parameters expose x/y positions only in this increment.

## Bounds, execution and evidence

- At most 16 callable definitions per graph, eight parameters and eight outputs.
- Maximum four nested helper invocations; direct/indirect recursion is rejected.
- Maximum 32 nodes in the expanded response, including helper return markers.
- Existing 32-path, eight-decision/eight-action-per-path and transaction work,
  event, effect, ownership and compiler-capacity limits still apply. Expansion can
  therefore reject a helper that fits by itself but exceeds its caller's budget.
- No cycles, waits or suspension. A helper can start supported effects; waiting
  for them remains State/event logic. Legacy `run_flowchart` calls inside typed
  helpers are rejected; use a typed call node. Existing legacy calls outside typed
  helpers keep their existing writer semantics and non-nested restrictions.

Execution is synchronous inside the current response. Event sends queue until
that response terminates; caller State changes remain terminal-ordered. A work
failure or later recipient failure rolls back the root transaction, including
helper writes. No intermediate framebuffer or audio publication is introduced.

Compilation privately binds/expands calls without adding relay events. Saved
source retains definitions, arguments, outputs and caller links. Trace node paths
include `<call-node>/<flowchart-id>/<helper-node>`, recursively for nesting;
helper return nodes remain visible. These are candidate visits, not proof every
action completed. Combine them with the enclosing transaction result. This is
not step debugging or a timing measurement.

## Discovery and limitations

Read `service.hello.execution_semantics.contracts.terminal_order_v1.callable_flows`
and per-Scene `flowcharts.typed_calls` / `event_responses.typed_calls` (ordinary
and shared). The effective contract enables flow parameters, named outputs and
bounded typed nesting. Legacy global fields continue describing legacy flows;
never reinterpret an existing flow based on the newest API number alone.

API127 adds project-level linked definitions and explicit independent copies; see
[[Project_Flow_Library]]. General runtime expressions, general actor-member
references, migration and Draft Run remain unavailable. API129 adds limited
input-driven stepping and breakpoints; see [[Preview_Debugger_Foundation]]. The
admitted terminal-order subset now exports through the target profile; discovery
and readiness remain authoritative for each feature. No canonical source is migrated.

API157 details, including received `input.compare`/`input.apply`, visual/Facing
ownership and browser qualification, are in
[[Studio_API157_Received_Values_and_Callable_Bindings]].

API164 action-order corrections preserve concrete caller `facing_ref` fields
when a response contains typed calls. A concrete query reference is not a helper
parameter expression. Actual typed Facing parameters still require the declared
type/access and caller ownership; expansion never grants write permission.
See [[Studio_API164_Action_Placement_Audit]] for qualification and context limits.

Public-command tests cover bindings, two call sites, output-selected continuations,
nesting/recursion, read-only/type/ownership refusals, graphical visibility,
actor movement, shared properties, checked destinations, event ordering,
work-failure rollback, unfinished Save/reopen, undo/redo and discovery. Existing
pet/dungeon compatibility fixtures remain active.

Related: [[Terminal_Order_Execution]], [[Shared_Trigger_Precedence]],
[[Authoring_Foundations_Contract]], [[Execution_Semantics_Versioning]].

API165 adds the opt-in `checked_destination` parameter/output type. Read access
permits forwarding; write access permits consumption by `destination.move_checked`
or `movement.start_checked`. Return bindings and explicit value joins preserve
single-use identity; aliasing never grants additional moves. These forms compile
through ordinary and shared callable expansion into RSP1 v15 and the preview
transaction. Existing `movement.start` descriptor-call restrictions are not silently
relaxed. See [[Checked_Destination_Values_Plan]] for syntax, bounds and qualification.
