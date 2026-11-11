# Target selection and typed inputs: API137

Status: host authoring/preview, 2026-11-07. Uses the existing bounded terminal-order
response/event executor. Existing projects and canonical examples are not migrated.
No firmware changes, browser qualification, or device-export grant.

## Public authoring model

Damage, Health and HP are arbitrary authored names. The engine supplies typed
messages, target selection and receiver-owned writes, not built-in combat rules.
Use incremental_v1 with terminal_order_v1. Old input/event semantics remain unchanged.

A shared behavior declares its inputs and argument signatures:

```json
"interface": {
  "inputs": ["turn", "damage"], "outputs": [],
  "input_arguments": {"damage": {"amount": "int32"}}
}
```

An ordinary machine instead declares `input_arguments` on the machine record.
Declare that input identity in the Scene's named events. Both support up to sixteen
typed inputs and eight arguments per input: exact int32 or boolean, no coercion,
optional arguments or defaults. Boolean receiver application supports Set only.

## Player targeting shared Enemies

1. Place entities and bind reusable behaviors. Bind each Enemy's ordinary writable
   Self Health property explicitly, and declare its damage input.
2. Author an ordered gameplay group of eligible entity/instance pairs. The optional
   group eligibility predicate also filters targeting; visibility is irrelevant.
3. Add an ordinary `target` response node: actor_ref, semantic facing_ref, group_ref,
   response-local target_id, and labelled when_found/when_missing edges.
4. On Found, add `send_input` with target_ref, event_ref, literal arguments and next.
   A fixed instance_ref is supported instead of a query result.
5. The receiving shared response uses `input.apply` with argument_ref, property_ref,
   operation set/add/subtract, and next. Only an ordinary writable Self property is
   accepted. Thresholds, defeat, sounds and State changes remain authored logic.

Selection reads current tentative world coordinates/facing, including offscreen
members. One match captures identity, not coordinates. No match (including a cell
outside the map) follows No target. Ambiguous overlapping eligible matches, invalid
operands/facing and coordinate overflow reject the root transaction.

Every path to a selected send must pass the query's Found branch. The identity is
local to this response, survives queued movement, and is not reused by later input.
An ordinary reusable flow may accept a read-only selected_target parameter and
literal int32/boolean values; caller outputs and continuations remain explicit.

## Shared Enemy sending to its bound Target

A reusable Enemy response authors **Send to Target / damage(amount: 3)**:

```json
{"node_id":"hit","kind":"send_input","bound_target":true,
 "event_ref":"damage","arguments":{"amount":3},"next":"done"}
```

Each placed instance explicitly supplies its existing spatial `target` entity and
`target_machine_ref`, naming the ordinary machine responsible for receiving its
Target's messages. No inference from names, position writers or variable names.
An event-only Target does not require artificial Target X/Y property declarations.

`scene.actor.set_bindings` accepts `bindings.target_machine_ref` (null is allowed
for unfinished work). Complete actor duplication preserves that external binding.
`scene.machines.set` can author the binding before visuals exist. The existing
complete-actor commands still require a placed visual assembly. Missing entities,
receivers and signatures remain authored-path diagnostics; no auto-repair occurs.

The Target machine can declare:

```json
"input_arguments": {"damage": {"amount": "int32"}},
"variable_writes": [{"scope":"scene","variable_ref":"hp"}]
```

Its damage response applies the argument, then follows its normal condition/branches:

```json
{"node_id":"hurt","kind":"input.apply","argument_ref":"amount",
 "variable_scope":"scene","variable_ref":"hp","operation":"subtract",
 "next":"check_hp"}
```

Package variables are also supported. The receiver must declare write ownership.
Sending grants no permission to write another machine's variables. An out-of-range
result rejects the root transaction, rather than wrapping or silently clamping.
Negative amounts are valid int32; positive-only damage is an authored policy.

Ordinary senders use `machine_ref` in place of bound_target, including without a
map. Shared senders can call a bounded reusable flow that sends to bound_target
with literal arguments (including literal flow parameters). The placed instance
supplies its Target receiver. Shared-to-shared bound-Target sending is not supported.

## Execution, ordering and persistence

Sender actions finish and its terminal State becomes observable before queued
receivers run. Each delivery has private arguments; no sender scratch variable or
authored relay event is required. Ordinary input arguments survive a group call.
An ordered group's member consequences, including typed Target handling, settle
before its next member. Nested groups and lifecycle changes through those
consequences retain existing admission restrictions.

All mutations remain tentative until the root transaction commits. A later failure
rolls back sender State, prior receiver writes and group members together. Existing
queue/chain, node, action and write bounds apply. Private proof-only output edges
expose shared Target causal delivery to static admission. They are never saved or
required authoring wiring. Selected-target proof conservatively accounts for every
possible recipient; it does not silently enlarge budgets.

Untyped sends cannot invoke inputs requiring typed arguments. Invalid bindings or
incomplete semantic work can be saved; strict preview/build is blocked. Structural
errors, stale revisions and failed batches retain normal atomic edit behavior.
Undo/redo and explicit Save/reopen preserve authored source.

## Public commands, schemas and discovery

- `scene.response.set`, `scene.machines.set`, `scene.machine.set` and existing
  callable-flow/library commands edit these declarations and response graphs.
- `scene.actor.set_bindings` edits target_machine_ref for complete placed actors.
- `schemas/authoring/targeted-input-v1.schema.json` defines target, send, apply,
  arguments and inputs. Send requires exactly one of target_ref, instance_ref,
  machine_ref or bound_target. Apply requires either property_ref or both
  variable_scope and variable_ref.
- API137 `service.hello.targeted_inputs.version = 2` publishes contexts,
  ordinary_typed_receivers, shared_sender, shared_target_receiver=ordinary_machine,
  target_binding=instance.target_machine_ref, limits and qualification flags.
- The terminal-order contract and effective per-Scene discovery carry the same
  capability. Ordinary response node kinds include target/send_input/input.apply;
  shared response kinds include send_input/input.apply.

Debugger v8 target checkpoints cover query, enqueue and receiver application.
Evidence includes candidates, eligibility, selected identities, payload arguments
and writes; ordinary variable application exposes scope, before and after. These
are tentative checkpoints: inspect the final committed/rolled-back outcome.
Inspect does not rerun queries. Private proof edges are not execution trace steps.

## Qualification and remaining work

Public-operation tests begin with empty projects, with and without maps. They cover
query ambiguity, offscreen/eligibility, exact argument types, receiver ownership,
terminal/FIFO/group ordering, rollback, callable sends, actor binding/copying,
undo/redo, Save/reopen, debugging/abort and compatibility. Canonical pet/dungeon
source, preview and egg comparisons remain unchanged.

Still unsupported: shared-to-shared bound-Target sending, typed output payloads,
dynamic argument expressions, input arguments in arbitrary expressions/call
parameters, target queries or input.apply inside reusable flows. This slice uses
literal arguments, including literal flow parameters. Probability, aggregation and
the replacement combat dungeon remain later work. Browser worker qualification
and device transport/runtime/export remain pending. No hardware test is required
for this host-only increment.
