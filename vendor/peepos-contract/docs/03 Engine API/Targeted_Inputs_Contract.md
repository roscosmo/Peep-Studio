# Target selection and typed inputs

Current status: API147 public authoring, browser preview and conditional installed
map export. Uses the existing bounded terminal-order response/event executor.
Existing projects and canonical examples are not migrated. New directional queries
have software qualification; physical HW6 qualification remains pending.
The API137 sections below describe the original typed-input model; the API146
section adds versioned directional search; API147 extends it to reusable
behaviours and callable flows without changing legacy queries.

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
Sending grants no permission to write another machine's variables. For RSP1 v12,
`set`, `add` and `subtract` saturate an authorized variable write to that
variable's declared minimum and maximum. Authors do not supply the bounds again.
Older installed response revisions retain strict out-of-range rejection.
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

## Original API137 qualification record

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
and device transport/runtime/export were pending for that host-only increment.
Current conditional installed support is described below and in export discovery.

## API146 directional target selection

This additive extension is implemented through public authoring/save, preview and
conditional map device export (profile revision 7). It does not change legacy
one-cell facing queries. Physical qualification of the new ranged search is pending.

In an ordinary terminal response, author **Find target along direction** followed
by Found/Missing continuations. Found may lead to `send_input`, a different action,
or simply Return. The query has no interaction or damage side effect.

```json
{
  "node_id": "find", "kind": "target", "target_id": "selected",
  "actor_ref": "player", "group_ref": "interactables",
  "search": {
    "direction": "up_right", "range": 8, "stop_on_terrain": true,
    "blocker_group_ref": "obstacles"
  },
  "when_found": {"label": "Found", "next": "use"},
  "when_missing": {"label": "Nothing found", "next": "done"}
}
```

The separate action can be `{"node_id":"use","kind":"send_input",
"target_ref":"selected","event_ref":"interact","arguments":{},"next":"done"}`.
Its receiver must declare that input; it is not an engine-defined interaction.
The enclosing response must also contain the `done` terminal node.

- Directions: `left`, `right`, `up`, `down`, `up_left`, `up_right`, `down_left`,
  `down_right`, or `facing`. Facing requires `actor_ref` and its `facing_ref`;
  existing facing is cardinal. Named diagonals do not extend facing encodings.
- Range: 1..256 map cells, inclusive; the origin is excluded. Non-square pixel
  cells still count as one step. No arbitrary-angle ray or continuous coordinates.
- Origin: omit `search.origin_cell` to use the actor's prospective position, or
  provide `{ "x": 4, "y": 6 }` for an explicit cell. `actor_ref` can be omitted
  for explicit origins with named directions. The installed map still needs its
  normal registered actor table; no synthetic gameplay actor is created.
- Target/blocker groups use existing explicit membership and eligibility.
  All members are considered, including offscreen members. Visibility is ignored.
  These are bound behaviour instances, not arbitrary visual-only sprite objects.
- Bounds stop the search. Enabled terrain blocking wins over a same-cell target.
  Otherwise the nearest eligible target wins before a blocker on that same cell.
  Multiple eligible targets there reject the root transaction. A blocker group is
  optional; omitted means actors do not obstruct the search.
- Diagonal steps require both orthogonal side cells to pass terrain/blocker tests.
  Side cells are not searched for targets. Walls cannot be bypassed at corners.
- Invalid/off-grid member positions or stale bindings reject the transaction.
  Prior candidate writes are visible. Query failure rolls back the root chain.
  The selected receiver remains captured if queued work subsequently moves it.

Use `scene.response.set` or the existing `scene.machines.set` transaction; normal
revision checks, undo/redo, explicit Save and save/reopen apply. The schema remains
`targeted-input-v1.schema.json` with additive `search`; discovery reports targeted
inputs version 3 and `directional_search` in both the terminal contract and its
conditional installed subset. The whole project must pass export readiness.
Shared behaviour and callable-flow query nodes remain unsupported; callers can
send to a captured receiver through their existing supported paths. No relay
machines are generated in authored source.

GQT1 v2 uses 64-byte query records and the existing 32-byte member records. V1 is
still emitted for entirely legacy queries. The installed path budgets actor ray
reach and explicit-origin terrain anchors during inspection and preparation,
including receipt reuse. Terrain reads occur before dispatch, never inside the
query. Large ranges can exceed static Scene/terrain capacity and must be refused;
256 is a format ceiling, not a promise of hardware capacity for every project.

See [spatial query planning](Spatial_Query_Plan.md) for movement and later queries.

### API146 software qualification

Public workflow tests cover all eight directions, nearest/range results, explicit
origins without actor fields, walls/corners, blockers, overlap rollback, selection
without delivery, invalid-edit atomicity, undo/redo and save/reopen. Native tests
cover all eight directions, stale journals, legacy/v2 wire compatibility and
malformed operands. Exported packages pass real installed Scene loading, target
execution, terrain preparation and launch-receipt reuse, plus corrupted-package
refusal. The legacy dungeon ARM memory-budget test still passes.

The actual API146 worker passed public edit/history/archive reopen, preview and
egg export, alongside the pet, dungeon and combat regression suite in desktop
Edge 157. Its local report is `build/browser-directional-api146-final.acceptance.json`.
This is an unpublished working-tree qualification candidate; Android and physical
HW6 testing of this new query remain pending. Firmware builds successfully.


## API147 reusable directional queries

This increment connects directional selection to shared behaviour responses and
bounded callable flows. The API146 ordinary-query path and legacy projects retain
their semantics. Public authoring/preview, packaged browser execution and native installed
loading/receipt execution are software-qualified. It is not yet a published
browser release or a physically qualified HW6 feature.

A shared query may use `actor_ref: "self"`, `actor_ref: "target"`, a named Scene
entity, or an explicit origin cell. Self/Target are resolved separately for each
placed instance. A missing Target is an authored-path execution diagnostic, not an
implicit fallback to Self. Shared queries require explicit `search`; existing
ordinary one-cell queries remain unchanged. Named directions include all eight;
facing uses the bound actor's named cardinal-facing property. Group membership,
range, terrain blocking, corner blocking and ambiguity rules are unchanged.

Callable flows may contain a target query, Found/Missing branches, a separate
selected `send_input`, and their normal output returns. Parameters may bind actors
(read-only Self/Target in shared contexts), eight-direction literals, range values,
and read-only `gameplay_group` identities. A local capture can be passed to a nested
flow through a `selected_target` parameter. It cannot be leaked by naming a child
call's internal capture. Repeated calls namespace captures independently; Found
dominance is checked after expansion. Calls retain the four-level/no-recursion,
32-expanded-node and eight-capture response bounds. API157 permits `input.apply`
inside a bounded callable when its typed value comes from the receiver's current
argument and its destination is supplied as an explicit writable variable/property
parameter. No waits or implicit sends are introduced.

Installed GQT1 v3 retains one concrete query row per bound sender instance, with a
family identity and exact sender index. Shared code and authored definitions remain
shared; only query operands vary. Terrain coverage includes every admitted variant.
TIP1 v3 admits shared selected sends and checks each possible receiver signature.
Runtime selects the caller's admitted row, captures once, and queues the explicit
send after the sender terminal. Whole-chain admission and rollback remain required.
Older GQT1/TIP1 encodings remain emitted when their older facilities suffice.

Use the existing `scene.response.set`, `scene.machines.set` and callable/library
operations. Saved source keeps links and original identities; compiler proof edges
are never author-facing connections. Discovery publishes targeted-input version 6,
all four query contexts and map export profile revision 8. Device export remains
conditional on the complete project's readiness and static memory/event budgets.
