# Terminal-order execution - API124

API129 adds [[Preview_Debugger_Foundation]]: cooperative input-driven debugging for the supported response-graph subset. Ordinary terminal_response traces retain their visited-node meaning; debugger candidate execution evidence is separate and must be read with transaction outcome.

Status: implemented opt-in host preview for ordinary machines, shared behaviours
and map Scenes. No firmware changes
or new hardware qualification. Existing projects retain their execution contract.

## Opt in and author

Create through `project.create` with `execution_semantics: "terminal_order_v1"`.
This implies incremental authoring and inherits [[Machine_Startup_and_Participation]]:
one starter Scene/machine/State, editable machine entries, inactive null-entry
machines and no primary Scene State. Missing markers still mean `api120_v1`;
`machine_startup_v1` still uses its original destination-before-actions ordering.
There is no migration or semantics-switch command. Compatibility pinning is not
migration. Do not rewrite existing projects to this marker.

Use `scene.response.set` / `scene.response.remove` to edit one handler, or
`scene.machines.set` for the graph. The ordinary response grammar is unchanged:
`routes[].response` contains `root` and `nodes`. An `actions` node has ordered
`actions` and `next`; a `decision` has `condition`, `when_true.next` and
`when_false.next`; a `return` is the response terminal. A terminal without a
destination means Stay; `target_state` selects a State. Existing Scene-exit fields
remain supported. Labels and node identities remain authored source.

For example: Turn -> set count to 1 -> check count equals 1 -> check this machine
is still in Start -> terminal Done. Both checks succeed. Earlier writes are
visible to later decisions; the State remains Start until the terminal. Existing
fixed-reference inline flows execute where called, with the same pending values
and source State. A flat route's action list likewise finishes before its target
State becomes visible. Stay does not re-enter the State; an explicit State entry
resets its State-relative timer through the existing entry mechanism.

Sending remains queued. If the sender sends Observe, then writes count=1, then
terminates in Done, the receiver runs afterward and observes count=1 and Done.
It does not interrupt the sender at the Send action. Scene replacement remains
at the existing deferred transaction boundary, after queued work settles.

All these operations remain inside the existing bounded candidate transaction.
A failed action, work-budget failure or later receiver failure rejects the root
transaction and rolls back pending writes and State changes. This does not enable
partial Draft Run, waits, recursion or synchronous events. API126 adds bounded
typed nesting under [[Typed_Callable_Flows]]; legacy inline calls remain non-nested.

## Shared behaviours and map transactions

The same response graph applies to ordinary routes, shared-behaviour routes and
actor output responses. An instance observes its own source State until its
terminal; its property writes and pending world-position writes are visible to
later decisions. Output delivery remains queued through the existing instance
bindings. A later failing recipient rolls back earlier instance changes too.
Camera Follow resolves the accepted positions through the existing map
presentation path; no additional camera machine is required.

For checked movement, author a destination decision and put `destination.move`
on its Clear branch (or the false branch of Blocked). A move requires proof on
the executed response path. Writes to the selected actor's coordinates, queried
occupancy, or a Facing value explicitly read by the destination invalidate that
proof. Unrelated Health/variable/Facing writes preserve it. Fixed-direction and
explicit-cell movement neither read nor change Facing implicitly. Reference
aliases to the same world field count as the same dependency.

Previous moves, legacy inline calls, synchronous group dispatch and receiver
`input.apply` remain conservative proof barriers. Typed calls are expanded and
their actual actions are checked in order; an empty helper does not invalidate
a check. Behavior Boolean writes remain conservative occupancy dependencies.
Proof is local to the response; queued sends do not interrupt it. Bounds remain
blocking, invalid references remain execution errors, and Move without a prior
Clear check is not introduced. These API164 corrections are qualified separately
in [[Studio_API164_Action_Placement_Audit]].

Incremental destination declarations use
`schemas/authoring/incremental-destination-v1.schema.json`: `entity_ref` accepts
an independent entity ID and retains legacy `object:N` syntax. Shared behaviours
continue using their existing behaviour-local destination schema and bindings.
No new author-managed coordinate scratch or event forwarding is introduced.

Actor-output traces include `origin` with context, instance, behaviour, event and
authored route identities. Ordinary/shared traces retain source route/node IDs.
These identify candidate execution, not a separate committed action log.

## Validation, source and persistence

Normal revision checks, atomic edit batches, undo/redo and explicit Save apply.
Saved response graphs contain authored nodes, not private compilation routes.
Unfinished/unsupported incremental source can save, but Strict Run refuses its
execution issues. The existing complete-response checks still enforce event-cycle,
write ownership and Scene-exit constraints before individual nodes are compiled.
The existing response node/path/decision limits, queue/work budgets and compiler
capacity checks remain in force. This increment does not increase any limits.

The compiler creates private node-operation records for the existing action
executor. These are not author-facing relay events or extra receiving machines.
Studio must edit and display the source response, not reconstruct the compiled
records. API125 adds explicit [[Shared_Trigger_Precedence]] without reinterpreting existing
handlers. API126 adds [[Typed_Callable_Flows]] for typed literal/reference parameters and
caller-connected outputs. API127 adds [[Project_Flow_Library]] for linked typed definitions and explicit independent copies.

## Discovery and evidence

Read `service.hello.execution_semantics.contracts.terminal_order_v1` and the
loaded project's `scene_capabilities`. The effective contract overrides legacy
ordering defaults: `destination_before_actions:false`,
`response_decisions_before_actions:false`, `decisions_after_actions:true`,
`operation_order:authored_diagram_order`, `state_change:at_response_terminal`.
Per-Scene ordinary response, shared-behaviour and flowchart discovery reflects this ordering.
Global legacy capability fields must not override the explicit project contract.

`machine_execution.trace[].terminal_response` records the source `route_id`,
visited `node_path`, decision results/ports and reached `terminal`, when present.
Schema: `schemas/authoring/terminal-response-trace-v1.schema.json`.
These are candidate visits, not proof every action in a visited node completed.
Always combine them with the enclosing transaction `result`: rejected or
rolled-back paths did not commit their game changes. This is execution evidence,
not pause/step/breakpoint support or optical/device timing evidence.

## Boundaries

- Ordinary-machine host execution and existing non-nested inline flows are supported.
- Map Scenes and shared behaviours use the same terminal ordering. The existing
  map preview adapter requires every Scene in a map project to be map-bound.
  Mixed map/non-map preview is not added by this increment. Existing contracts
  retain their existing map/shared behaviour preview and export support.
- Menu/shell lifecycle handlers retain their dedicated root handling. Lifecycle
  actions inside sequential response nodes are rejected, not partially executed.
- Device export for this new contract remains blocked, including ordinary machines.
  Existing canonical pet/dungeon source and export bytes are unchanged.
- Full reachable-only validation, runtime value expressions,
  debugger stepping and Draft Run remain unavailable.

## Verification

Public-service tests construct ordinary machines through commands and exercise
writes before decisions, source-State checks, false/Stay branches, inline flows,
queued receivers, Scene exits, State timers, work-failure rollback, whole-response
cycle/ownership rejection, Save/reopen and version-specific discovery. API120
canonical pet/dungeon source, preview observations and egg hashes are replayed
against the committed compatibility fixtures; API122 startup tests remain active.
Additional public-command tests create independent map entities and shared
instances from an empty project. They cover writes before collision decisions,
clear/blocked/bounds paths, occupancy, camera follow, restart, inline world flows,
independent instance State, queued outputs, authored output trace identities,
Save/reopen, mixed event-cycle rejection and rollback after a later instance
fails. This qualifies host semantics only, not a device package.

Related: [[Execution_Semantics_Versioning]], [[Authoring_Foundations_Contract]],
[[Peep_Studio_Current_Backend_Handoff]].
