# Shared-trigger precedence - API125

Implemented for host preview under the opt-in `terminal_order_v1` contract.
Existing projects and unannotated handlers retain their previous resolution.
No firmware change, device export, implicit migration or Draft Run is added.

## Public authoring contract

Use `scene.response.set` for a response graph, including `behavior_ref` when
editing a shared behaviour, or `scene.machines.set` for the complete graph.
The route retains its identity, event, machine and response. Add `trigger_scope`:

| Value | `from_states` | Meaning |
| --- | --- | --- |
| `state` | Exactly one State | Explicit State-specific handler |
| `selected` | Nonempty unique State list | Shared handler for those States |
| `any` | Empty array | Shared handler for every State owned by the machine |

Any coverage is resolved from current machine membership when preparing preview;
adding a State does not require editing the handler or cloning its graph. Source
keeps `from_states: []`. Selected coverage must name existing owned States.
Flat routes may also declare scope; their existing guards/actions remain intact.
Actor-output responses are event outputs rather than State subscriptions and do
not acquire trigger scope.

All handlers for the same machine/event must have explicit scope before enabling
this precedence. Mixing annotated and unannotated handlers is an execution error,
not an implicit reinterpretation of old multi-State or guarded routes. Unrelated
unannotated events remain supported. Other execution contracts do not execute
explicit trigger scopes.

## Selection and execution

For the current State, select its explicit State handler if present; otherwise
select the shared handler covering it. Selection precedes checks. A false check,
Stay terminal or no-op in the State-specific handler does not try the shared
handler afterward. Array order and number of covered States are not priorities.

Example: shared B opens Pause; Caught's State-specific B restarts. In Caught only
the restart response runs. If that response chooses Stay, Pause still does not
open. Sending events remains queued; terminal ordering and root-transaction
rollback are unchanged.

Two State-specific handlers for one State/event are errors. Two shared handlers
whose coverage overlaps are errors, including Any versus Selected. This remains
an error even if a State-specific handler would mask their overlap. A single
shared handler and a State-specific override may overlap intentionally.

Structurally valid conflicts and missing State references remain editable and
saveable. `execution_issues` reports `SHARED_TRIGGER_INVALID` with the authored
Scene, behaviour (when applicable), route identity and `trigger_scope` path.
Strict Run refuses them. No handler is deleted or rewired in saved source.
Disconnected ordinary machines remain inactive under the existing startup model;
this is not a new general reachability relaxation.

Normal revisions, atomic command batches, undo/redo and explicit Save apply.
Compiled coverage is private; Studio must preserve and display authored scope.

## Studio and discovery

Read `service.hello.execution_semantics.contracts.terminal_order_v1.shared_triggers`
and the loaded Scene's ordinary/shared `event_responses.shared_triggers`.
Schema: `schemas/authoring/shared-trigger-v1.schema.json`. Existing response
command and machine schemas publish the new field. `host_preview` is true;
`runtime` and `export` remain false for this execution contract.

Show shared handlers once, with their coverage. On a State, distinguish inherited
handlers from explicit overrides and offer navigation to the shared definition.
Creating an override authors a distinct handler; it does not modify the inherited
one. Removing an override restores inherited coverage. Keep overlapping shared
handlers visible with diagnostics; never resolve them by visual order.

Execution traces retain the selected authored route and response node IDs. They
are candidate visits, not proof all actions committed. The enclosing transaction
result still determines commit versus rollback. No debugger stepping is added.

## Verification

Public-command tests start with empty projects and exercise Any, Selected and
State coverage, false-check suppression, both source orders, future States,
shared map instances, flat guarded routes, conflicts, malformed coverage,
undo/redo and Save/reopen. Compatibility fixtures retain existing pet/dungeon
preview observations and egg hashes. No new hardware qualification is claimed.

Related: [[Terminal_Order_Execution]], [[Authoring_Foundations_Contract]],
[[Execution_Semantics_Versioning]], [[Peep_Studio_Current_Backend_Handoff]].
