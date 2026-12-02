# Preview debugger foundation - API134

Implemented host-only for a supported `terminal_order_v1` response-graph profile.
This is a first debugger increment, not complete coverage of the planned debugger.
Existing Run, project source semantics, canonical projects and device exports are
unchanged. No firmware or browser UI changes are included.

## Qualification update (2026-11-06)

See [[Preview_Debugger_API134_GUI_Handoff]] for the consolidated integration contract. Desktop Edge/Pyodide ordinary-machine and map debugger scenarios now match native results; canonical pet/dungeon normal preview and compilation parity also pass. The browser harness has no graphical debugger UI. Android debugger testing remains outstanding. The targeted native suite passes 215 tests; a separate historical SFX golden mismatch remains visible in the stale-test audit. No runtime semantics or API version changed.

## Execution and scope

### Timer Pause next qualification (2026-11-29)

The actual Edge/Pyodide worker, using only public service requests and browser
file transport, passed these cases:

- Relative State-entry timer: advance to 99 ms, then 100 ms; stop at `kind: timer`
  before the expiry handler changes a value; Step exposes the handler and Continue
  commits once. Inspect does not advance the pending timer; zero advancement
  after settlement does not repeat it.
- A daily 08:00 calendar schedule: set local time to 07:59, advance 59,999 ms then
  1 ms, stop before its response and deliver exactly once on Continue.
- Public calendar edit undo/redo and project ZIP Save/reopen preserve build bytes.
- A map with a V2 list Menu and a relative timer builds and supports the same
  Pause next boundary while gameplay owns focus.
- API164 Prefab timer: the addressed instance stops before expiry, then completes
  once; the other placement remains waiting. The fixture's ordinary handlers
  were authored as response graphs to meet debugger admission.

Pause next is a consumer mode composed from existing operations, not a new
backend command: start the debugger in `run` mode, install the reported `timer`
breakpoint for the active Scene, and submit bounded `advance` commands while
idling. Preserve the input/handler breakpoints used for input Pause next. Stop
submitting advances as soon as a breakpoint leaves a command pending. Continue
settles that command or reaches another breakpoint. It is not an indefinite run
loop. Use fresh project, preview and debug revisions on every request.

Pause everything submits neither input nor time advancement. No debugger wall
time is applied automatically. Do not catch up the time spent paused on resume.
This debugger freeze is different from a gameplay menu or device shell pause.
The expiry clock and effects remain candidate state until the whole command
settles; show `debugger.pending` separately from committed gameplay/framebuffer.

Clock editing uses `project.preview_set_local_time` before starting the debugger
in these tests. Setting 07:59 and advancing across 08:00 delivers the schedule;
editing directly from 07:59 to 08:01 skips the crossed occurrence. A dedicated
clock-edit command inside a pending debugger transaction was not qualified.

Calendar plus an authored pause Menu remains blocked for both preview and build.
Merely negotiating `scope_host: {version: 1}` without a menu does not cause this
rejection. See [[Studio_Machine_Calendar_Export_API68]] for the exact boundary.

Qualification identity:

- Current worktree candidate: API164, archive SHA-256
  `096a97b9407083abc7aa85eacf97c442756114332ef37bcdc672416849dca2f4`.
  This is a local qualification bundle, not a published release.
- Comparison: locally packaged committed API161 source
  `4d2443ca7cd1881312f96703ef9f32b44577896d`, archive SHA-256
  `c94222365458fe6b5d5fd14d4c49f4ce63d79d71f9aaeaa23d1532b7248c2751`.
  Relative/calendar stepping and the menu/calendar rejection match; this is
  not proof of the identity of Studio's currently loaded artifact.
- Reproduction: `prepare_timer_debug_fixture.py` and `qualify_timer_debug.cjs`
  in `tools/authoring/browser_runtime/`. The latter writes `<bundle>.timer-debug.json`;
  an optional API162 fixture directory adds per-instance timer checks.
- All browser resource requests stayed on localhost. No Studio checkout or
  private service qualification hooks were used. Android and the graphical
  Studio debugger were not tested, and no new hardware calendar claim is made.

The existing transaction evaluator is now a cooperative Python iterator. Normal
execution drains it to completion; debugging resumes it at authored operations.
There is no instruction replay, worker thread or alternate game executor. Pending
candidates, loop cursors and call state remain alive between service requests.
This is compatible with the browser's single-worker Python execution model; this
increment has not yet been separately qualified in the Android browser PoC.

Supported: explicit input; ordinary terminal-order response graphs; map operations;
addressed shared behaviors and their outputs; linked/local typed flows; decisions,
individual actions, call entry/return and State/Stay terminals. API130 adds explicit
time advancement, due timer/effect-completion delivery, Scene change/restart and
scoped menu/shell lifecycle boundaries. Ordinary gameplay handlers must use response
graphs. Dedicated root lifecycle handlers and declared menu entry/apply owner handlers
are admitted as atomic operations; their internal actions are not individually stepped.

Not yet supported: legacy entry-graph stepping, arbitrary legacy flat handlers,
legacy run_flowchart calls, full raw-operand inspectors, Draft Run or firmware debugging.
API131 supplies typed binding/value inspection; API132 adds machine Scene Activated
response stepping after atomic initialization. Existing source restrictions remain: lifecycle actions
belong to dedicated root handlers, not inline response actions. This does not add
new authoring semantics or silently migrate projects.

Time never advances from debugger wall time. Use explicit Advance time, not ordinary
preview_advance. Scene initialization, component navigation and menu owner setup/apply
execute as atomic lifecycle operations. Their completion does not claim instruction
coverage of the internal setup logic.

## Public operation and revisions

Use `project.preview_debug`, with the normal project_revision and preview_revision
plus these fields. First prepare a Strict Run preview with project.preview_reset.

| command | Additional fields | Behavior |
| --- | --- | --- |
| start | mode: logic / state / run | Admit the profile and start a paused debugger session |
| input | debug_revision, logical_source; optional event_kind and focus_generation | Submit one explicit input (press by default) |
| advance | debug_revision, elapsed_ms | Advance 0..600000 ms through bounded due deliveries |
| suspend | debug_revision | System/package suspension boundary |
| resume | debug_revision; scoped focus_generation and held_sources | Resume, reconcile and process currently due events |
| host | debug_revision, host_operation, params | Existing scoped host receipt/snapshot operation |
| step | debug_revision, mode: logic / state / run | Resume to the corresponding boundary |
| continue | debug_revision | Resume the pending input to settlement or breakpoint |
| inspect | debug_revision | Read without execution or cursor advancement |
| breakpoints | debug_revision, breakpoints | Replace the breakpoint list atomically |
| mode | debug_revision, mode | Set behavior for subsequent submitted inputs |
| abort | debug_revision | Discard pending candidates, retain committed game state |
| stop | debug_revision | Abort pending work and return control to normal preview |

Every successful mutating debugger command increments debug_revision. Inspect does
not. Reject stale revisions before stepping or delivering input. This prevents a
repeated request from executing a second operation accidentally. Only one command
may be pending; another input/time/lifecycle command is refused rather than queued.
Unknown sources are refused; unbound input retains the normal unhandled behavior.
Release/hold/repeat can be submitted explicitly; none are synthesized automatically.

Start mode logic/state pauses before the first operation. Run mode processes
a submitted command until a breakpoint or settlement. Continue processes that command
only; it is not an automatic clock, input pump or indefinite run loop.

Schema: `schemas/authoring/preview-debug-command-v1.schema.json`.
Discovery: `service.hello.preview_debugging` and
`execution_semantics.contracts.terminal_order_v1.debugger`. Contract flags
logic_step/state_step/visual_breakpoints describe this admitted subset. The debugger capability is now version 6; the v1 command schema has additive API130
commands. Legacy contracts remain false. Device export and Draft Run remain false.

## Stepping semantics

Logic step consumes handler boundary bookkeeping and executes one action,
decision, call marker, helper return or terminal, stopping before the next operation.
Timer dispatch and lifecycle operations have their own checkpoints. An authored action list does not execute as one block: its action_index advances individually.
Calls are followed automatically; no separate Into/Out operation is required.
Empty authored action nodes are pass-through checkpoints, not effect executions.

State step completes the current response through State change or Stay. It stops
at handler_complete before subsequent queued deliveries or later due timers. A final ordinary handler
settles the transaction without inventing another gameplay event. A shared-handler
boundary may still require Continue to settle its outer transaction. Breakpoints
interrupt both State step and Continue. Continue skips the breakpoint at the
current cursor once, then honors later matches; it does not get stuck re-hitting
the same paused location.

A completed handler is not necessarily a committed transaction. Later receivers
can still fail and roll back all earlier candidate work. The last committed
framebuffer remains displayed until final settlement. Actions may perform private
render preparation; that is not a display publication.

## Visual breakpoints

The debugger returns supported `locations`. Use these identities to bind canvas
breakpoints, rather than guessed compiler routes. A graph breakpoint requires scene_id,
route_id and kind; node_id and action_index select a particular node/action.
instance_id and behavior_id optionally narrow a shared behavior breakpoint.
Supported kinds: handler, action, decision, call, flow_return, terminal, time, timer
and lifecycle. Time/timer/lifecycle breakpoints require scene_id and kind, without
a fabricated route_id; lifecycle operation can narrow the match. Timer breakpoints
currently stop at every due delivery in that Scene. Locations refresh after a Scene
change; ordinary graph breakpoints must refer to a currently exposed location.
At most 64 breakpoints. Unknown locations are refused.

Typed helper node paths retain `<call>/<flow>/<node>` segments. call_stack records
those contexts; node_id remains the complete path so two calls to one definition
are distinguishable. Scene/shared aliases are the execution identities; Studio can
resolve their explicit library links to reveal the project definition. Do not draw
helper call/return edges as event deliveries.

## Evidence and pending/committed presentation

Responses contain the ordinary committed preview snapshot plus `debugger`:

- next: the operation that has not executed yet, including authored identity.
- executed: completed candidate observations, including action_index and decision
  result/selected_port; use the transaction outcome before claiming committed effects.
- pending: values for the currently paused receiver candidate, separate from committed.
  This is not a replacement framebuffer or a full merged Scene transaction snapshot.
- committed: settled machine States, scoped values, objects, inventory and world slots.
- queued_deliveries: known queued recipient identities/events at handler boundaries.
  Sends being prepared inside a response are not yet enqueued deliveries.
- outcome: idle, pending, committed, rolled_back, aborted or failed; reason explains
  breakpoint, handler boundary, steady state or failure.
- source_revision and debug_revision: the source/cursor identity of this evidence.

An action's executed_pending result proves it ran on a private candidate. It does
not prove commit, audio playback, a framebuffer publication or hardware work.
On rollback/abort, discard candidate highlights as committed effects. Old ordinary
terminal_response traces still only prove visited candidate nodes; their meaning
has not changed because a debugger exists.

No framebuffer or audio effects publish from a partial candidate. Only the command
that settles successfully returns the ordinary input audio_events. Inspect does
not replay them. For unscoped preview, host_audio_stop_required on start tells Studio to stop
previously playing preview audio. Scoped preview retains the explicit audio-stop
receipt protocol; it never converts that hint into a fabricated acknowledgement. Inspection time does not count as game time, and stopping
the debugger does not replay stopped audio. Studio must release held physical
controls before returning to normal preview input, as indicated in the response.
Scoped audio acknowledgement uses the existing protocol through debugger host commands
at settled boundaries (below).

## Edits, cancellation and bounds

While debugging owns execution, normal preview input/time/reset/scope operations
are refused. Use abort/stop first; inspection and Save remain available. Executable
edits, undo or redo require stop before changing the execution source. Metadata
edits already classified as execution-neutral (for example project.editor) may
remain; arbitrary graph-layout fields are not yet a broadly recognized exception.
The source revision stays attached to the suspended execution even if permitted
editor metadata changes the current project revision. Restart preview is separate
from abort.

At most 8192 checkpoints per submitted command, in addition to all existing event,
action, path and transaction budgets. Limit failure aborts pending work. The
iterator lives only in the service session; it is not saved into the project.
Breakpoints are session-local, not project metadata in this increment.

## Validation

Tests compare stepped and normal committed values/framebuffers; verify one-action
map movement, nested call markers, decisions, State/Stay settlement, shared-instance
breakpoints, outer event ordering, stale cursor refusal, blocked extra input/time,
abort, transaction rollback, exactly-once audio publication, repeated inspection,
legacy refusal and executable-edit refusal. Existing behavior/flow, menu, effect,
rendering and compatibility suites exercise the normal draining executor.

Validation for this increment: the broad compatibility run passed 230 of 232
checks. The two failures also reproduce using the committed API128 implementations:
`test_audio_owner_must_stop_before_preview_reset_or_project_edit` expects an audio
stop error before invalid-command validation, and
`test_unrenderable_source_and_device_export_remain_refused` expects the older menu
capability status. Neither was changed here. After the final cancellation and
source-location refinements, all 19 focused debugger/map checks pass.

Next: richer spatial/object operand inspection. Do not
claim instruction-level inspection inside atomic lifecycle operations.

## Explicit clocks and lifecycle receipts (API130)

An Advance command is a private candidate batch: due deliveries run in the existing
scheduler order, including deterministic ties, with the existing 128-dispatch cascade
bound and debugger checkpoint budget. Logic Step exposes each delivery and its
response graph. State Step stops after a response even when another timer is due.
Continue finishes the submitted duration or stops at a breakpoint; it never keeps
advancing indefinitely. The current response and remaining duration are retained.
On failure or Abort, the entire debug batch, its clocks and candidate effects are
discarded. Normal preview advancement retains its existing commit behavior.

`timer_events` is returned only by the successful settling command. Inspection does
not replay it. Pending inspection includes elapsed_ms, local_ms and suspended. During
system suspension, explicit advancement follows the existing wall-clock policy while
relative gameplay clocks remain frozen. Menu activity follows existing scope clocks.
No new wall-clock edit/rebase command is added here; set local time before debugging.

Lifecycle checkpoints appear before Scene change/restart, dedicated root handlers,
menu component input, authored menu open/close, suspend/resume and host operations.
Scene activation/entry work is atomic within replacement. Unsupported destination
profiles reject the debug candidate before publication; committed source Scene remains.
This is not a promise that every future Scene can be debugged.

For scoped preview, negotiate scope_host during preview_reset as before. Supply the
current focus_generation for input and both focus_generation/held_sources for resume.
Use `command: host` with `host_operation` and `params`:

- input_snapshot: focus_generation, held_sources.
- audio_take: empty params; returned audio_commands appear only on commit.
- audio_stop_complete: audio_token, success (the real host result).
- menu_finish: menu_token, focus_generation, held_sources.
- menu_cancel: menu_token.

The existing strict host validation applies. Do not auto-acknowledge audio stops or
invent an empty held-input snapshot. Opening may settle into waiting_audio; this is
an owner wait, not a stalled debug iterator. Acknowledge the actual stop, then finish
with the real held-input snapshot. A debugger Continue cannot manufacture this receipt.
Explicit time advancement during a wait exercises the existing timeout/recovery path.

An audio_take committed before another command is an external submission and cannot
be undone by aborting later work. A stop acknowledgement remains committed when a
later menu_finish is aborted. The debugger does not replay stopped audio. A scoped
shell suspension retains menu depth/drafts; Resume returns to that menu. Failed
resume or missing receipts preserve the committed suspended/owner-wait state so the
host can supply the correct receipt and retry.

This increment changes host preview tooling only. Firmware, package format, source
semantics and device export restrictions are unchanged. Browser/Android runtime
qualification and Studio controls are separate; no browser bundle is rebuilt here.

API130 validation: 254 of 256 broad compatibility checks passed; the two failures
are the same pre-existing audio-error-precedence/menu-discovery expectations listed
above. Focused timer/lifecycle tests cover equal-deadline order, State Step between
timers, full debug-batch rollback and retry, Scene change/restart, hierarchy/drafts,
nested shell resume, explicit stop acknowledgements, early finish refusal, timeout,
held-focus generations, atomic menu-open breakpoints and one-time host effect output.
After the final lifecycle checkpoint refinement, all 86 focused debugger, map,
terminal-order, menu and execution-compatibility checks passed.

## Typed call inspection (API131)

Discovery sets bound_parameter_inspection=true, flow_inspection to
`typed_bindings_and_caller_outputs`, and parameter_values to `variable_and_literal`.
The debugger snapshot version is 3. Command names and the v1 command schema are
unchanged. No authored source fields, saved projects or device formats change.

Each `next.call_stack[]` and `executed[].call_stack[]` frame can include:

- `parameters[]`: declaration (parameter_id, type and declared access), resolved
  binding, value_available, and value only when available. Omitted declaration
  access means read, as in the typed-flow source contract.
- `continuations`: output identity to authored caller node identity.
- `authored_path`: resolved Scene/behavior call path. Library aliases still use
  their existing explicit definition links; this is not a project-library file path.

Bindings cover every admitted parameter type. Values are supplied for int32,
boolean and direction literals, and package/Scene variables. Objects, actors,
behavior properties, checked destinations and event recipients expose their bound
identity with value_available=false; do not display that as zero, null or an invalid
reference. Their richer value inspectors remain future work.

Values are captured once, immediately before each checkpoint executes. A call
entry therefore shows its initial variable value; a later decision in that call
can show the updated candidate value. History preserves those snapshots. Inspect
never executes a condition, performs a collision query, reruns an action or grants
new write permission. Candidate values do not prove transaction commit.

A helper `flow_return` includes `output_id` and `continuation_node_id`. The latter
is the caller's authored connection, which may itself be another call; it is not
a fabricated event destination or necessarily the next flattened execution node.
Show one call frame per nesting level, keep separate instances distinct, and reveal
the selected caller continuation on return. Do not turn parameters into extra
State machines or delivery arrows.

Metadata is collected during the existing preview source projection, retained only
in the in-memory preview package, and does not alter compiled response nodes or
write authored files. Ordinary preview keeps the same evaluator and ordering.

Validation: public command tests cover checkpoint value history, nested forwarding,
separate call sites and continuations, Scene/package variables, event references,
read-only inspection/abort, and independent map behavior instances. Compatibility
coverage includes debugger timers/lifecycle, typed calls, linked flow/behavior
libraries, terminal ordering, trigger precedence, startup and API120 baselines.
At API131 startup instruction stepping was pending; API132 adds the machine
Scene Activated profile below. Full raw operands and Draft Run remain unsupported. This increment has no firmware changes or new hardware qualification.

## Debug from startup and destination entry (API132)

Use `project.preview_reset` with the normal project_revision and scene_id plus
`debug_mode: "logic"` (or `"state"` / `"run"`). Include the existing scope_host
negotiation for scoped projects. Do not combine debug_mode with state_id.
This compiles/admit-checks the same Strict Run source, creates initialized machine
States/timers/objects, then starts a debugger transaction before Scene Activated
executes. It does not run entry first and replay it. Normal reset without debug_mode
is unchanged and still completes startup before returning.

The result includes debugger cursor/locations. Logic/State modes pause at
`kind: lifecycle, operation: scene_entry`; set breakpoints before Continue/Step.
Run mode completes startup immediately unless execution fails. Use debugger
commands from then on, not a second `start` or normal preview input/time commands.

`startup_complete: false` means the initialized committed snapshot is only the
pre-entry baseline, not a running game. Keep the emulator marked Starting/Paused.
Entry actions change private candidate values; the initial baseline framebuffer
stays visible until commit. The command that commits startup returns entry_events
once. Inspect never republishes these events. Scoped audio still requires its real
host submissions/stop acknowledgements; debugging does not synthesize them.

Abort or a failed startup leaves that baseline intact. `command: startup` with the
current debug_revision retries it; this is an explicit fresh transaction, not an
automatic retry. Ordinary input, time and host lifecycle work are refused until
startup completes. `stop` before completion discards the unfinished preview; reset
again before normal preview. After successful startup, startup is refused (use a
new debug reset to start over). Stale cursors and executable edits retain existing
protections. Save does not serialize the cursor or unfinished transaction.

Restart/Scene changes now pause at the departing lifecycle boundary and then at
the new Scene's scene_entry checkpoint, followed by its actual response operations.
The departure remains committed until the whole command succeeds. Aborting during
entry restores that departure, including package values and ownership state. A
failed destination does not publish its audio or framebuffer. Destination locations
refresh at scene_entry so Studio can set its response breakpoints before proceeding;
the active-Scene breakpoint profile is not a project-wide breakpoint registry.
State Step stops at entry handler boundaries, including Stay, before queued receivers.
Logic Step exposes the same actions/decisions/calls/terminals as ordinary input.

Coverage is terminal_order_v1 machine Scene Activated responses, including map and
shared-instance deliveries. Initial machine State allocation, timer arming, object
setup and menu owner operations remain atomic. Old non-machine entry_graphs and
unsupported legacy handlers are not silently converted: startup debugging refuses
those profiles, while normal preview retains its prior behavior. Scene activation
still cannot leave/suspend its destination. No waits or new authoring semantics
are added by the debugger.

API132 discovery introduced version 4 (API133 is version 5), startup_entry_stepping=true,
startup_profile=terminal_order_machine_scene_activated,
initial_machine_setup=atomic, legacy_entry_graph_stepping=false, and
startup_reset_option advertises debug_mode. The v1 debugger command schema adds
startup; the scoped host schema accepts the reset option. Source formats and device
export restrictions are unchanged. API133 adds the spatial/object subset below;
full raw operands and Draft Run remain separate milestones. No firmware or Android UI qualification is implied.

Validation includes first startup, no-handler startup, per-action/decision breaks,
State Step and queued ordering, abort/retry/discard, failed entry rollback, restart,
room changes, map/shared-instance entry, scoped input snapshot fencing, exactly-once
entry audio and normal-versus-stepped final state/framebuffer comparisons.


## Recorded spatial and object operands (API133)

`service.hello.preview_debugging` and debugger snapshots use version 5.
Discovery advertises `parameter_values=variable_literal_object_property`,
`spatial_operands=evaluated_world_predicates_and_destination_moves`,
`object_operands=stored_defaults_and_live_before_after`, and
`query_inspection=never_reexecute`. Full `raw_operands` remains false.
These are additive host inspection fields, not a new source format or export path.

Completed decision checkpoints can contain `world_operands`: each actually reached
world predicate records its operator, right operand, left value, result and
`evaluated` flag. Direct values include their bound world `reference`. Spatial
predicates include `query`: original actor coordinates, resolved destination in
pixels and cells, cell-grid dimensions, actor-occupancy inclusion, and the actual
`blocked` result with reason `clear`, `bounds`, `terrain` or `actor`. Actor blocks
include storage slot pairs and available bound `blocker_references`. These are
backend binding identities (which can contain generated object IDs), not actor
display names; keep the checkpoint condition as the author-facing source. Adjacency
records both positions and `adjacent`. These are evidence from the evaluator's
existing pass, including its short circuit and first blocker; they are not an
exhaustive list of all obstacles. Missing or partial evidence means not evaluated
or interrupted, never clear. Invalid queries still reject the transaction.

World action checkpoints contain `spatial_write` after execution is attempted:
`before` and successful `after` lists pair bound references with stored values;
`completed` is true only after success. Only affected/referenced bindings are
captured. Lowered single-axis moves therefore report that coordinate, not a whole
world dump. Query-based writes also retain their existing recheck evidence. No
extra recheck is performed for inspection, and checked-destination semantics do
not change.

Object actions expose `operands_before.object` and successful
`operands_after.object`, with object_ref, value_available, defaults and live stored
values. `representation=stored_not_rendered` is deliberate: these are NOT the final
State/animation/camera/parent-visibility-composed appearance. Typed object call
parameters use that representation too. Typed behavior-property parameters read
the correctly bound instance storage; unavailable operands retain
`value_available=false`. Actor/destination/event parameter values and universal
renderer/effect operand inspection remain unsupported.

Studio should put recorded values beside the selected action/check and its authored
condition, showing Pending until the enclosing transaction commits. Before a
check runs, show its source expression rather than claiming a result. Inspect is
read-only, returns retained checkpoint evidence, and never calls a spatial query,
replays an action, advances time or renders an object. An aborted/failed candidate
must not be presented as committed game state. Existing transaction rollback,
breakpoints, input ownership and exactly-once effects remain in force.

Validation covers clear/terrain/bounds/actor outcomes, adjacency and invalid grids,
query call counts across normal and debug execution, repeated Inspect, targeted
world writes, typed object snapshots and distinct behavior instance values.
Firmware, Android UI qualification, Draft Run and device export are unchanged.


## Decision operand evidence (API134)

Debugger discovery and snapshots use version 6. `decision_operands` advertises
variable, inventory, machine_state, time_available and time_of_day_range;
`operand_sampling=during_evaluation_reached_operands_only`. These fields extend the
existing response-graph debugger. They do not enable legacy-handler stepping,
Draft Run, new condition syntax or a new execution contract.

A decision checkpoint receives a `decision_operands` array while its existing
predicate evaluator runs. Each record includes `kind` and the actual leaf `result`:

| kind | Recorded fields |
| --- | --- |
| variable | variable_id, binding (scope identity when available), left, operator, right |
| inventory | item_ref, left (count), operator, right |
| machine_state | machine_ref, actual_state, expected_state |
| time_available | local_seconds (null when unavailable) |
| time_of_day_range | local_seconds, start_seconds, end_seconds |

These values describe the private candidate at evaluation time, including earlier
accepted writes and queued recipients. A State predicate sees the current State
at that point; terminal-order State changes still happen only at the terminal.
Local time uses the existing external-transaction snapshot, never the debugger's
wall clock. Range endpoints retain inclusive start, exclusive end and midnight
wrap; unavailable time is null, not zero/midnight.

The decision's top-level `result` and `selected_port` remain the final branch
outcome. Leaf results are not substitutes for the enclosing expression (for
example NOT inverts its leaf). Only reached operands are recorded, in existing
evaluation order. An absent/empty list is not a false result. Before stepping a
check, show its authored expression and mark it Not evaluated. Invalid references
still fail; they do not manufacture false operands. Spatial evidence remains in
the separate API133 world_operands field.

Studio should show these values beside the selected decision, preserving its
source identity and candidate/committed distinction. Inspect returns retained
records without evaluating guards, reading a new clock, advancing timers or
sending events. Abort discards candidate changes; evidence of evaluated work does
not prove a commit. Existing work budgets, short circuit and atomic publication
are preserved. Variable binding IDs can be compiler-derived; prefer the original
checkpoint condition for author-facing labels rather than exposing those IDs.

Validation includes public variable/State/time/inventory responses, prior writes,
pre-terminal State visibility, pending checks and abort, normal/debug equivalence,
Inspect without evaluation, invalid inventory references, compound short circuit
and unchanged predicate work charging. Full raw operands, atomic menu internals,
legacy entry graphs and Draft Run remain outside this profile. No firmware or
Android UI qualification is claimed.
