# Machine event responses — API 98

Current device status: API112, 2026-11-04. Ordinary/shared responses within the
public authored map profile export and the canonical dungeon has passed operator
hardware checks. [[Studio_Authored_Map_Export]] defines the supported subset;
not every preview action, predicate or package type is thereby exportable.
Non-map pet response conversion remains preview-only. Existing legacy pet export
is unchanged. See [[Authored_Dungeon_Hardware_Acceptance]] for reference evidence.

Common-model contract: [[Composable_Logic_and_Menu_Design]]. Ordinary machines
and shared behaviors now use the same response grammar. API95 introduced the
shared-behavior subset; API96 connects ordinary input, named-event and timer
handlers through the existing executor. Trigger and operand availability still
depend on the receiving context.

API110 adds `destination.clear`/`destination.blocked` decisions and checked moves
to shared responses. [[Actor_Groups_and_Behavior_Destinations]] defines Self,
the map-derived grid, named-facing and explicit-cell forms, invalidation rules
and public declaration edits. The canonical Patrol uses this representation.
Existing collision/property responses remain readable; no silent conversion of
other projects is implied. Device readiness is evaluated against the current profile.

API103 adds the read-only `inventory.compare` operand to ordinary responses and
callable flows. Select an item and compare its count; no shadow variable or writer
is required. See [[Inventory_and_Pickup_Contract]] for transaction timing and
discovery. Shared behavior operands are unchanged. This is host-preview support,
not an additional firmware/export grant.

An event handler can own an editable response graph. The canonical patrol uses
one `Turn` handler in each direction State, followed by a labelled decision:

```text
Turn → Is the next cell clear?
         Clear   → Move one cell; face that direction → Stay
         Blocked → Face the opposite direction → Enter opposite State
```

Blocked movement only reverses direction; it does not also move. The separate
Check Target input remains after both patrol turns, preserving the game's turn
ordering. Each instance retains its own State and property bindings.

The canonical ordinary Player demonstrates the same structure on physical inputs:

```text
Right -> Is the cell right of Player clear?
           Clear   -> Face right; Move there; Finish player turn -> Stay
           Blocked -> Face right -> Stay
```

The query names the input direction, independently of current facing. A facing
write therefore does not invalidate this destination check. Move references the
same checked destination; the compiler enforces that proof. Finish player turn
is an ordinary reusable action flow called only after success, keeping the turn
policy in one place. This is source composition through existing facilities,
not a new movement recipe imposed by the engine.

## Source and editing

Shared behaviors use v3 source; ordinary machines retain their existing Scene
source version. A route contains `route_id`, `machine_ref`,
`event_ref`, `from_states`, and `response` instead of route-level guards, actions
or destinations. A response has `root` and `nodes`. See
`schemas/authoring/behavior-response-v1.schema.json` for shared behaviors, and
`schemas/authoring/event-response-v1.schema.json` for ordinary machines.

- `decision`: a condition, human-readable label, and `when_true` / `when_false`
  edges. Each edge has a persisted label and `next` node. Patrol labels are Clear
  and Blocked. Conditions use existing collision, adjacency or property checks.
- `actions`: an ordered list of existing context-supported actions, followed by `next`.
- `return`: ends the response. No destination means Stay; `target_state` selects
  a State owned by the receiving machine. An ordinary machine may instead supply
  both `scene_exit_ref` and `target_scene`, matching a declared Scene exit. These
  endings are exclusive. State entry is not a new event, and Scene requests use
  the existing settled-transaction replacement path.

## Scene endings and simple responses, API98

Use `scene_exit.add` to declare another-room destination or `scene.restart.add`
for a same-Scene restart. Connect the returned exit identity and target at a
response's return node. Actions before a Scene ending retain the existing limit
of seven. A Scene ending does not bypass ownership, bounded event ordering or
replacement conflict checks. Shared behaviors cannot select a Scene directly;
emit a named output to the owning game's handler instead.

`scene_exit.set_target` updates matching response terminals as well as existing
route destinations. `scene_exit.delete` refuses an exit still used by a response,
identifying its route/node. Disconnect it before deletion; failed edits roll back.

A decision is optional. Open Menu is event -> Open Equipment -> Stay. Loss is
event -> feedback actions -> Caught. Restart can be event -> Restart this Scene,
without an empty action node. Chest interaction and Door inputs use the same
straight action/State structure. Every ordinary/shared handler in the canonical
dungeon now uses response source. This does not mean every response has a condition,
or that a compiled branch is a second authored event handler.

Discovery distinguishes `terminal_kinds` for ordinary and shared responses;
ordinary capabilities expose `scene_terminal_fields` and `scene_restart`.
The schema and compiler validate terminal shape and declared-exit consistency.
Device export uses the supported map profile. Source/host tests alone are not
hardware evidence; the later reference hardware run is recorded separately.

Use `scene.response.set` through `project.apply_commands` to create or replace
one handler. Supply `scene_id` and `route` (the five fields above). Omit
`behavior_ref` for an ordinary machine; supply the existing definition's ID for
a shared behavior. Shared edits change its definition for all bound instances;
they do not create independent copies. All other handlers, bindings and definitions
remain unchanged. The response supplies its full connected node graph, so adding
an edge and its destination can be committed together without a dangling graph.

`scene.response.remove` takes `scene_id`, `route_id` and optional `behavior_ref`.
It removes only a response handler, not its events, States, machines or bindings.
Unknown identities are errors. Existing definitions, machines and events must
be explicitly declared; these commands never create them implicitly.

To convert a legacy guarded route deliberately, set the same route ID and
`replace_legacy: true`. Without that flag conversion is refused. Undo restores
the original route. Whole-graph `scene.machines.set` remains supported for
structural edits. Neither command changes the saved source format automatically.

Normal save/load and undo/redo preserve decisions, labels and edges. The entire
command batch must validate before publication; invalid bindings, duplicate
event/State handlers and destinations owned by another machine roll back the
whole batch. Per-node partial-draft persistence is not introduced here.

Command schema: `schemas/authoring/event-response-command-v1.schema.json`.
Both response capabilities expose it and the command names in discovery.
For example, after declaring Player and its left input, create a Stay handler:

```json
{"kind":"scene.response.set","scene_id":"main","route":{
  "route_id":"left","machine_ref":"player","event_ref":"left",
  "from_states":["start"],"response":{"root":"done","nodes":[
    {"node_id":"done","kind":"return"}
  ]}
}}
```

Replace that response with a connected decision and its action/return branches
using the same command. Studio can edit this handler independently without
reconstructing the containing machine graph.

One response may apply in multiple source States. An event/State covered by a
response cannot also have another handler. Alternative outcomes belong inside
the response. Existing legacy routes without response graphs remain readable.

## Boundaries and lowering

Existing callable Scene flowcharts have decisions/actions/returns but cannot
select the caller's State. Terminal-order responses may call bounded reusable
flows in ordinary machines and Prefab Behaviors. Event responses still have
their own explicit contract: a call returns to the response and does not grant
the flow an independent State, timer or lifetime. Prefab-local callable flows
may Start, Restart or Cancel declared Prefab timers, but cannot wait for expiry.

At most 32 nodes, 32 terminal paths, eight decisions and eight actions per path.
All nodes must be reachable and acyclic. Decisions must precede actions: no
checking values changed earlier in the same response. There are no nested calls,
waits, loops or new presentation actions inside the response. Ordinary input,
named-event and timer handlers can start responses. Shared behaviors still take
their declared named inputs. Ordinary decisions support variable, world, facing,
collision, resolved-destination, inventory, ordinary machine-State and local-time
checks; shared decisions support their existing
property, collision and adjacency checks. The same graph does not grant access to
another context's operands, actions or ownership.

Compilation copies the source and lowers the paths to existing guarded routes.
True and false paths use complementary comparisons, so one outcome is selected.
Invalid queries still reject the transaction; they are never the Clear branch.
Property ownership, admission and queued output delivery remain enforced by the
existing compiler. Generated routes are not saved back into authored documents.

Discovery: `scene_machines.event_responses` (ordinary machines) and
`scene_machines.instance_behaviors.event_responses` (shared behaviors).
These advertise editing, persistence, undo/redo and host
preview, together with the current bounded device subset and project-readiness
requirements. Do not apply an old blanket device refusal to map responses.
API104 adds observed response selection to host preview. This identifies the
chosen authored path; it does not add per-action execution telemetry.

## Observed response selection (API104)

Both discovery locations above expose `preview_trace`. After an authored response
is selected, its `machine_execution.trace[]` record includes `selected_response`,
validated by `schemas/authoring/response-preview-selection-v1.schema.json`:

- `scene_id`, `machine_ref`, `route_id`, `event_ref` and `from_state` identify the
  saved handler at dispatch. Shared responses also include `behavior_ref` and
  `instance_ref`; two Patrol instances remain distinct.
- `node_path` lists the selected authored nodes in order. `decisions[]` identifies
  each decision's `node_id`, chosen `port` (`when_true`/`when_false`), branch `label`
  and Boolean `result`. Rejoining branches retain their distinct port selection.
- `ending` identifies the terminal node and Stay, State or declared Scene exit.
  A Scene transition retains the departure Scene identity in its trace.

These fields come from the exact compilation map of the route selected by the
existing evaluator. No conditions are re-evaluated against the final state, and
clients must not infer source identities from generated route names. Source maps
are host-only and are never written into the project or device package.

Interpret the containing record's `result`: `applied` is a successful receiver
in the accepted chain, `rolled_back` means the chain later failed, and `rejected`
means that receiver failed. A rejected record can contain a selected path if its
guards succeeded before a later refusal. That does not prove its actions or
ending completed. A refusal before selection, unhandled delivery, legacy guarded
route or target-selection query has no `selected_response`; absence is not a
guess that the False branch ran. Existing callable-flow traces remain separate.

Use the response's `project_revision` and `preview_revision` envelope when
relating evidence to source. Public edits invalidate the preview; reset it before
running the changed graph. This is the most recent dispatch trace, not a retained
session history. A queued event trace keeps delivery order. Menu open/close
requests can also retain the original record under `scope_menu.last.request` or
`scope_menu.pending.request`; an applied request does not prove that the modal
transition finished. Consult its lifecycle status separately.

Studio may highlight the observed ports and ending on the saved graph in the
selected instance's binding context. Show rejected/rolled-back evidence as such;
do not animate it as completed actions. Static event tracing still shows possible
receivers and must remain distinguishable from this observed host selection.
No device execution, optical completion or timing evidence is added.

## Ordinary machine-State and local-time decisions (API109)

`scene.response.set` accepts these conditions on ordinary decision nodes, with
the same field meanings as callable flows:

```json
{"machine_ref":"sleep","state_ref":"awake"}
{"time_available":true}
{"time_of_day_range":{"start_seconds":72000,"end_seconds":28800}}
```

Each example is a separate condition. The first asks whether Sleep is in Awake;
the third asks whether local time is between 20:00 inclusive and 08:00 exclusive,
including midnight. Use the labelled False branch for the inverse. Combine
checks by connecting decision nodes; this increment does not add Boolean
expression trees inside response conditions. Existing flowchart predicates are
unchanged. A range requires distinct integer endpoints in 0..86399. Unknown
time makes the range False; this does **not** prove it is daytime. Use a preceding
Time available decision to author an explicit unknown-time policy.

Machine-State references must name an existing ordinary machine and one of its
States in the same Scene. Reading needs no write ownership and does not change
input ownership. Shared-instance State references are not part of this facility.
Decisions read the private state at delivery, before the receiving response's
destination/actions. They see State changes from earlier recipients in the same
queued chain. They do not re-evaluate after the selected branch runs. Later
failure rolls back the chain, including earlier State changes.

Local-time conditions use the existing single snapshot per external transaction.
They neither poll nor schedule themselves. An ordinary input, timer or named
event invokes the response. Existing `time_reconcile` can explicitly deliver its
named event on clock changes and shell resume even when all time decisions are
in responses and no callable flows remain. Suspension still coalesces and defers
reconciliation under the existing policy. Scoped Pause Menu preview retains its
separate calendar-reconciliation restriction; API109 does not lift it.

All existing node/path/action limits remain. State/time predicate evaluations
charge the existing transaction work budget; invalid conditions or exhausted
work reject rather than selecting False. Schema and final-project validation
check types, endpoint rules and reference membership. Errors point to the authored
handler/decision. Save/reopen, atomic command failure and undo/redo retain the
authored nodes, never private guards or generated routes.

Discovery adds `machine_state`, `time_available`, `time_of_day_range` and
`state_time_conditions` under `scene_machines.event_responses`. Shared behaviors
and placed actor output responses retain their existing condition sets. The
private host map admission copy proves all
branch effects without encoding these predicates; the actual ordinary host
executor retains and evaluates them. This is not native execution evidence.
The original non-map response conversion still receives device readiness refusal.
For map projects, use current whole-project readiness and authored diagnostic
paths rather than treating every ordinary response as unavailable.

## Studio acceptance

Show one event port leading to the actual decision node, its labelled branches,
action lists, and Stay/State endings. Do not expand compiled routes into duplicate
event handlers. Display conditions directly rather than only “1 condition”.

From an empty behavior, create two direction States, add a Turn response, add its
collision decision, wire the Clear actions to Stay and Blocked actions to the
opposite State. Repeat for the other direction. Save/reopen and undo/redo must
retain that structure. The canonical source and construction tests prove backend
support; actual Studio creation is a separate acceptance test still to perform.
