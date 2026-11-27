# Authoring foundations: agreed contract and implementation sequence

Follow-on plan: [[Enemy_Groups_and_Combat_Plan]] applies these authoring foundations to ordered gameplay groups, transaction-local targets and probability decisions. Confirmed ordering/reset rules and incremental acceptance are documented there; no new executable capability is granted.

API134 adds actual variable, inventory-count, machine-State and local-time decision operands to the host debugger. Studio can explain the selected branch using recorded values without evaluating the condition again. Pending/short-circuited checks must not be shown as false. See [[Preview_Debugger_Foundation]]; source behavior, legacy execution and device export limits remain unchanged.

API133 adds recorded spatial predicate evidence, affected world-write values and stored object before/after values to the host preview debugger. Typed object and behavior-property parameters now expose checkpoint values. Inspect never reruns collision/adjacency queries or renders an object. See [[Preview_Debugger_Foundation]] for exact coverage and pending-versus-committed semantics. Existing source behavior and export support are unchanged.

API132 adds explicit startup debugging through project.preview_reset(debug_mode=logic/state/run). Machine initialization remains atomic; Scene Activated response actions, decisions, calls and queued recipients are stepable, including restart and room-entry paths. Entry effects remain private until settlement. See [[Preview_Debugger_Foundation]] for retry/discard, input ownership and legacy-entry limitations. Existing execution semantics and device exports are unchanged.

API131 added typed flow-call inspection to [[Preview_Debugger_Foundation]]: resolved parameter bindings/access, checkpoint values for variable/literal parameters, and selected output-to-caller continuations. This is inspection over the existing executor, not a source migration. At API131, startup stepping was pending; API132 adds it below the atomic initialization boundary. Full operand inspectors and Draft Run remain unavailable.

API130 checkpoint: [[Preview_Debugger_Foundation]] adds explicit time/timer advancement and atomic lifecycle checkpoints to API129 logic/State stepping. Scene change/restart, scoped menu navigation, host receipts and shell suspend/resume use the existing executor and ownership protocol. Startup instruction stepping, full operand inspectors and Draft Run remain unavailable. Existing source semantics and device export are unchanged.

API128 checkpoint: [[Project_Behavior_Library]] adds project-level v3 shared-behavior definitions, explicit Scene links and independent copies that include linked flow dependencies. Existing instance bindings and independent state are preserved. Host authoring/preview only; arbitrary ordinary-machine library bodies, migration, device export and Draft Run remain unavailable.

API127 checkpoint: [[Project_Flow_Library]] adds project-level typed definitions, explicit Scene/shared-behavior links and independent copies including nested dependencies. Host authoring and preview only; existing projects are unchanged. At that checkpoint behavior libraries were pending; API128 adds the v3 behavior library described above. Migration, device export and Draft Run remain pending.

API126 checkpoint: [[Typed_Callable_Flows]] adds opt-in typed literal/reference parameters, caller-connected outputs and bounded nested calls for terminal_order_v1 host preview. Legacy flows retain their writer/order semantics. At that checkpoint, runtime value expressions, project libraries, migration and device export remained pending; API127 adds the typed flow library described above.

API125 checkpoint: [[Shared_Trigger_Precedence]] implements explicit State/Selected/Any handler coverage for terminal_order_v1 host preview. State overrides suppress shared handlers completely; overlapping shared coverage is an execution error. Unannotated handlers and existing project contracts remain unchanged.

API124 checkpoint: [[Terminal_Order_Execution]] extends opt-in diagram-order responses and terminal State changes to shared behaviours, actor outputs and map host preview. New trigger precedence, typed/nested calls, device export and migration remain pending. Existing contracts retain their behaviour.

API122 checkpoint: [[Machine_Startup_and_Participation]] implements opt-in per-machine initial States and inactive disconnected machines for host preview. It retains legacy response ordering; full reachable-only Strict Run and device export for that contract remain pending.

Implementation checkpoint: [[Execution_Semantics_Versioning]] (API121) delivers the first version boundary and API120 compatibility fixtures. At that checkpoint only api120_v1 was accepted; authoring_v2 remains planned, migration unavailable and Draft Run deferred. The design below is not thereby executable.

Status: agreed design, 2026-11-05. Only the explicitly linked implementation checkpoints above are delivered; the remaining design is not an implemented API extension.
Baseline reviewed: API120, repository commit
`7ccd9d75eba9ab67799cc8ccb4c6551f3566fa12`.

This record consolidates the author/OS/Studio decisions following the API120
compatibility review. It governs the new model when implemented. It does not
reinterpret existing projects, change API120 discovery, or establish device
qualification. Existing versioned contracts remain authoritative for existing
execution. No command spelling, new schema version, API number or numerical
capacity is allocated by this design.

## 1. Responsibilities and implementation boundaries

PeepOS owns source contracts, public transactions, validation, execution,
compilation, preview/debugging semantics, migration and capability discovery.
Studio owns authoring presentation, visual connections, graph breakpoints and
inspection controls. Game authors own rules, ordering and explicit bindings.
Studio must not manufacture relay events, handlers or private compiler records
to emulate missing facilities. Compiler lowering must retain authored identities
for diagnostics; generated plumbing must not become the saved authoring model.
Use the existing execution architecture, ownership and bounded transactions.
Host debugging does not imply firmware debugging or package-controlled power.

## 2. API120 support versus agreed changes

| Concern | Existing API120 authoring/save | Existing preview / device support | Agreed new model |
| --- | --- | --- | --- |
| Startup | Draft null entries and empty Scenes are saveable; machine and Scene entries exist | Executable validation requires Scene entry matching a machine entry; each configured machine initializes independently | Egg enters Scene; participating machines each have an editable initial State; no primary-machine dependency |
| Callable flows | Scene-local definitions with fixed references and declared writers; call names only a flow reference | Host preview and restricted device profiles; ordinary return resumes caller | Typed arguments, reference permissions, stable outcome identities and caller continuations |
| Response order | Existing response graph decisions precede effects; destination selected before actions | Existing executors retain that ordering | Execute diagram order; change State only at terminal |
| Trigger coverage | Explicit State lists; response graphs reject overlapping event/State coverage | Legacy guarded routes use first matching route, not specificity | State-specific handler fully overrides shared default; shared overlap is an error |
| Incomplete work | Structurally valid drafts can save with execution diagnostics | Fresh Run validates project readiness; no reachability pruning; device readiness remains required | Strict Run checks participating execution; disconnected machines inactive |
| Definition reuse | Scene-local flows/behaviours; project actor templates are specialized assemblies | No generic cross-Scene logic-library reference | Linked Scene-local/project definitions; explicit independent copies |
| Debugging | No executable stepping contract | Selected-path/node traces and committed snapshots; no action-completion proof or node stepping | Run, Logic step, State step, visual breakpoints, pending/committed inspection |
| Draft Run | Not available | `incomplete_preview: false` is accurate | Deferred explicit mode; rollback and highlight reached gaps |

The API120 `destination_before_actions: true` field is accurate for its model.
An `export: true` capability is not unrestricted grammar support: authored-map
support is conditioned by `hw6_authored_maps_v1`, subset restrictions and whole-
project readiness. Nested unsupported features remain unsupported. Existing
selected-response traces explicitly say `action_completion: false`.

Evidence paths under `tools/authoring/peepshow_authoring/`: `scene_machines.py`,
`machine_preview.py`, `flowcharts.py`, `behavior_response.py`,
`authoring_foundation.py`, `response_preview.py`, `map_export_discovery.py` and
`map_export.py`. These establish baseline behaviour, not implementation of this
record. Existing preview revision reuse is not partial execution of a new draft.

## 3. Startup and reversible construction

The ordinary new-game starter contains Egg -> Scene 1 -> Machine 1 -> State 1.
The actual relationships are Egg -> entry Scene and machine -> initial State.
There is no additional author-required Scene -> State connection.
Adding a map is independent; non-map projects retain the same logic model.

Every participating machine begins at its own initial State on normal fresh
Scene activation, subject to explicitly supported retained-state behaviour.
The starter machine/State has no privileged identity. Authors may change any
machine's initial State, replace/delete the starter machine, and change the
Egg's starting Scene. Selecting one machine's initial State does not disable
other participating machines.

Disconnecting a machine's initial connection makes that machine inactive, while
preserving its States and logic. A dangling non-null connection is an error, not
an instruction to choose a replacement. Empty/draft projects and asset-only
workflows remain saveable; a runnable starter does not remove those operations.
Deletion must preserve unrelated maps, objects, assets and logic and expose
remaining references as diagnostics. All edits use revisions, atomic commands,
undo/redo and explicit Save, including unfinished intermediate steps.

Scene identity and Scene time belong to the Scene. Machine State and State time
belong to the machine. Remove dependence on the old primary-machine projection
for the new model; preserve explicit legacy compatibility (section 10).

## 4. Parameterized callable flows and outcomes

A flow is a bounded synchronous helper with no independent active State or
lifetime. It declares named, typed parameters, and each call binds them:

- Values: supported literals/expressions such as integers, booleans and cardinal
  directions; evaluated once on entry and read-only within that invocation.
- References: objects/actors and variables, with explicit read-only or writable
  access. Reads observe current transaction values, including earlier writes.
- Event destinations: typed actual recipient/input bindings; sends remain queued.

A call cannot acquire write rights by receiving a reference. Validation checks
resolved bindings against the existing single-writer policy, including instance
bindings, nested calls and aliases. Failures identify the caller, parameter and
referenced owner. Existing fixed-reference flow writer declarations retain their
legacy meaning until migration; do not silently treat them as caller ownership.
Exact type records and ownership representation require schemas during delivery.

Each invocation returns exactly one stable output identity. Display labels are
optional metadata; renaming a label does not break connections. Each call site
connects outputs to its own continuations. Outputs are control flow, not events.
Only the caller chooses a State destination or ends its response. A helper must
not secretly terminate or change its caller's State. Explicit End response - stay
is successful completion and preserves actions already performed in that response.

Example: Try move(Actor, Direction, Distance=1) returns Moved or Blocked.
Player binds Player and chooses bump feedback on Blocked; a patrol binds its own
actor and chooses a direction reversal. Neither requires copied flow logic or
forwarding handlers. Destination checks/moves retain their existing transaction
consistency guarantees.

Flows may call flows. Reject direct and indirect recursion, graph cycles and
unbounded work. Admit maximum nesting, path work, queue usage and parameter storage
before execution; publish actual target limits. No waits/delays/suspension inside
flows. Starting a sound/effect is an action; waiting for completion belongs in a
State and later event. An unconnected output can save but blocks Strict Run/build
when its call is reachable. Connect intentionally unused outcomes to an explicit
successful terminal instead of silently dropping them.

## 5. Diagram-order execution and event transactions

For the new model, execute checks, actions and calls in authored order. Decisions
may follow actions. A decision observes preceding tentative writes. The caller's
State remains unchanged until its State terminal executes. Stay retains it.
A terminal State change is visible to later queued recipients in the transaction,
but is not externally committed until the root transaction settles successfully.
No implicit second handler or State-entry behaviour is introduced by a terminal.

An event send queues the actual recipient/input and returns immediately to the
sender's remaining operations. Receivers execute in bounded FIFO delivery order
after that response finishes. A receiver's sends append to the queue. Preserve
existing explicit Scene-exit, ownership and lifecycle guarantees; they must be
qualified against the new order rather than guessed from the diagram.

Example: A in Idle writes count=1, queues Work to B, writes count=2, then reaches
State Busy. B receives Work afterwards and sees Busy/count=2. Inline checks before
A's terminal instead see Idle. No intermediate framebuffer or audio is published.
If the root event chain fails, tentative writes, State changes, queued work and
buffered effects from that transaction roll back together. Earlier committed
transactions are unaffected. Ending successfully with Stay is not rollback.

Response and callable graphs are bounded directed acyclic graphs, not trees.
Two or more branch edges may target the same later node to share a common tail.
Only the selected branch is traversed and the shared tail executes once before
the terminal. Convergence does not merge transactions, start another handler or
alter event ordering. Cycles remain invalid, all nodes must be reachable, and
existing node, path, action, decision, queue and whole-chain budgets still apply.

## 6. Shared triggers and precedence

For an event, first select the current State's explicit handler. If absent, select
the shared handler covering that State. A selected State-specific handler fully
suppresses the shared one, regardless of its decision results. A no-op/Stay branch
does not fall through to the shared handler. Conditions belong in the selected
graph; they are not a hidden second handler-selection mechanism.

Shared coverage can be Any State (including subsequently added States) or an
explicit Selected States set. These have equal precedence: overlapping shared
handlers for the same event are errors. Duplicate State-specific handlers are
also errors. Keep conflicts editable/saveable with authored diagnostics; block
participating execution/build. Do not resolve by array order or specificity.

Studio shows inherited handlers as inherited and offers explicit inspection or
override. It must not clone their graphs into every State. Example: shared B opens
Pause; Caught's B restarts. Only the selected response runs.

## 7. Strict Run and unfinished work

Implement Strict Run first. Saving preserves structurally valid unfinished intent;
missing connections/bindings and semantic conflicts are execution diagnostics,
not reasons to erase authored work. Reject malformed records and unsafe bounds.

Preview starts from an explicit root, normally the Egg entry Scene. Determine
participating execution from valid machine entries and supported references,
including Scene transitions, inputs, timers, shared instances and callable flows.
Unreachable Scenes, States and unused definitions may remain unfinished without
blocking that run. A valid-entry machine is not inactive merely because it has no
visible incoming event wire. A reachable send to an inactive machine is diagnosed.
Do not guess reachability from canvas placement or assume data-dependent branches
will never occur; conservatively validate potentially executable paths.

Strict Run blocks on reachable unfinished paths before execution. It does not
silently stop a response at a missing edge. Device builds remain strict; a scoped
preview passing is not permission to export an invalid project. Export profiles
must explicitly describe compiled roots and admission, preserving current whole-
project requirements until a separately implemented export policy changes them.

## 8. Linked reuse across Scenes

Support Scene-local and project-level generic flow/behaviour definitions. Scenes
reference project definitions; reusable definitions access Scene-specific content
through explicit parameters/instance bindings, not hard-coded foreign Scene paths.
Shared behaviour instances retain independent State and local properties.

Edits to a linked definition affect its uses. Make independent copy explicitly
creates detached identity without silently detaching other callers. Promotion of
local logic to a project definition preserves uses and identifies captures that
must become parameters. Incomplete promotion bindings can save with diagnostics.
Use atomic, undoable public operations for promotion, copying and reference edits.
Actor prefabs remain assemblies of assets/properties/behaviour bindings; they may
reference generic definitions but are not the generic library themselves.

## 9. Preview debugger (new host capability)

The preview is an authoring/debugging tool. Enter a stepping mode BEFORE applying
an input. Do not require catching a running game at the right moment.

| Mode | Execution |
| --- | --- |
| Run | Normal execution until pause, breakpoint or failure |
| Logic step | One authored action, decision, call entry/return or terminal per Step |
| State step | Complete the current event-handler response through its terminal; stop before the next queued delivery |

Logic step follows nested calls automatically; separate Step Into/Out controls are
not required. State step also stops after Stay. It never means run indefinitely
until some State changes. This is the next steady handler boundary, not necessarily
a committed transaction. Queued recipients run on subsequent steps. Final successful
settlement commits normally without an artificial additional gameplay event.

Visual breakpoints stop before the selected handler entry, decision, action, call
or terminal. They can interrupt Run or State step and can filter shared definitions
by instance. Separate highlighting for next operation and already executed path.
Expose call stack, bound parameters, operands/results, selected branch, pending
writes/States, event queue with actual recipients and transaction outcome.

Keep the last committed game framebuffer while stepping. Inspectors show committed
and pending values distinctly. Audio/external effects remain buffered until commit.
Abort transaction discards pending changes and returns to the last committed state;
Restart preview is separate. Existing path-selection traces are insufficient to
claim action completion; implement resumable execution and truthful observations.

Stepping freezes preview time. Accept one deliberate emulator/test input only when
no transaction is pending; block further inputs rather than queue them invisibly.
No automatic held-input repeats. Explicit Advance time can generate timer and
completion work to be traced using the same stepping modes. Admit bounded batches
and preserve their ordering. Ordinary pause discards incidental input, stops host
audio without automatically replaying it on Resume, and never treats inspection
time as elapsed gameplay time. Require release of held controls before Run resumes.

Executable edits during a pending transaction require abort before the changed
revision executes. Layout-only edits and inspection do not. Bind debugger evidence
to source revision and stable authored identities; never continue a stale call
stack against edited code. Debug controls are host-only until separately advertised.

## 10. Versioning and migration

Introduce explicit source/execution semantics identification. Reading, saving or
upgrading the service must not automatically switch old projects to terminal-time
State changes, new trigger precedence, new inactive-machine rules or new writers.
Keep old preview/export paths available under their existing restrictions.

Migration is a public, explicit, atomic, undoable operation with a reviewable report.
Preserve original source/identity mappings and provide a durable old-version copy
or equivalent explicit recovery path for reversibility after save/reopen. Do not
promise in-session Undo alone survives reopening.

Inspect and report legacy Scene entry/primary-State/time reads, destination-sensitive
inline flow conditions, State-time/reset dependencies, ordered guarded overlaps,
flow-owned writes and cross-definition captures. Transform only where equivalence
can be established; ambiguous cases require author resolution. Do not insert hidden
relay logic to claim equivalence. Preserve stable authored references or report
intentional replacements. Existing pet/dungeon are compatibility fixtures, not
permission to silently regenerate them under new semantics.

Discovery must distinguish save/edit, Strict Run, Draft Run, debugging and device
export by semantics version and target subset. Advertise command/schema details,
limits, output/parameter kinds, precedence, nesting and trace evidence when delivered.
Publish new terminal ordering separately; do not flip legacy ordering globally.
No generic export=true or runtime=true claim before that path is implemented and
qualified. Mark design-only and deferred facilities explicitly unsupported.

## 11. Future Draft Run (deferred, not part of first Strict Run delivery)

Draft Run is explicit opt-in, never a hidden relaxation of Strict Run or export.
It may start with admitted unfinished branches. If execution reaches an unwired
exit/missing binding, roll back the entire current root-event transaction and pause
at the gap. Highlight definition, instance/call site, source revision and traversed
path; keep last committed game state and discard pending events/effects.

Preserve read-only failure evidence separately from live rolled-back state so the
author can inspect what led to the gap. End response - stay is successful and must
not be confused with a missing edge. Draft Run requires a separate definition of
which incomplete records are safely admissible; malformed/unsafe data remains
rejected. Until delivered, discovery keeps incomplete preview unsupported.

## 12. Implementation sequence and exit criteria

Each increment delivers matching public schemas/commands, revisions, undo/redo,
Save/reopen, diagnostics, discovery and tests. Proposed names here are concepts,
not commands for Studio to invoke. Keep device support separately gated.

1. **Versioned contracts and baseline fixtures.** Define executable semantics and
   migrations; retain pet/dungeon baseline source, preview and supported egg tests.
   Add discovery that separates existing support from planned facilities.
2. **Startup and participation.** Public runnable starter; editable machine entries;
   remove new-model primary-State dependency; implement inactive machines and
   conservative root reachability. Test deletion/disconnection without content loss.
3. **Response executor and precedence.** Implement diagram-order operations and
   terminal State changes with atomic queued delivery; shared-handler selection and
   overlap diagnostics. Use one semantics implementation for browser/desktop preview.
4. **Typed calls and outcomes.** Implement parameter/access validation, caller-bound
   continuations, nested calls and admitted limits. Test rollback and permissions
   through multiple nested/aliased bindings, including instances.
5. **Project definitions and migration.** Linked references, promotion, independent
   copies and explicit compatibility migration/reporting. Preserve baseline examples;
   construct new-model acceptance projects through public authoring commands.
6. **Strict Run qualification.** Complete participating-path diagnostics, inactive
   sends and safe bounded admission. Exercise unfinished Save/reopen between every
   authoring step. No implicit partial project execution of a stale revision.
7. **Resumable debugger.** Add modes, deliberate input/time submission, breakpoints,
   transaction abort, stable source locations and pending/committed inspection.
   Verify Run and both step modes produce identical committed results.
8. **Device lowering and qualification.** Reuse bounded runtime facilities, implement
   necessary new semantics with explicit target admission, compare preview/device
   behaviour, then hardware-test pet and dungeon, input, menu/shell and STOP2.
   Host debugging and draft execution do not imply device debugger support.
9. **Draft Run later.** Define admitted gaps and add rollback/failure inspection using
   the established debugger. Advertise only after separate acceptance.

Steps 3-5 may require coordinated schema design, but should ship as coherent tested
increments. Do not hand GUI isolated capability flags without an authorable public
path. Studio usability review should accompany each stable contract, without asking
GUI to reverse-engineer lowered fixtures.

## 13. Acceptance coverage

- From ordinary Create project: one Scene/machine/State, runnable. Change initial
  State; replace/delete the starter machine; disconnect/reconnect; undo/redo and
  save/reopen without changing map/object/assets. Two connected machines initialize
  independently; null-entry machine remains inactive; reachable send to it diagnoses.
- Both non-map pet-like and map dungeon-like public workflows. Unreachable unfinished
  content saves; connecting it produces exact readiness paths; disconnecting restores
  Strict Run eligibility without deleting content.
- Reuse one parameterized flow at multiple callers and across Scenes; nested calls,
  typed event destinations, read/write permissions, alias conflicts, missing outputs,
  renamed output labels, depth/work overflow and direct/indirect recursion rejection.
- Actions then decisions see pending values; preterminal checks see original State;
  receivers see sender final State/writes; queued chains commit atomically and failures
  roll back. State-specific no-op never falls through. Any State covers newly added
  States; shared overlaps and duplicate local handlers diagnose without deleting data.
- Linked edits propagate; independent copies stop propagating; promotion preserves
  references or reports unbound captures. Migration checks legacy destination reads,
  primary-machine dependencies and guarded-route ordering rather than guessing.
- Apply an input in either step mode before execution. Verify single operations,
  complete-response boundaries including Stay, nested calls, visual breakpoints,
  instance filters, queued receivers, pending/committed values, abort, frozen timers,
  explicit time advance, input fences and executable edits during pending work.
- API120 traces never labelled completed-action evidence. New evidence distinguishes
  selected, executed-pending, committed and rolled-back work. Browser and desktop
  Run/step results agree; breakpoint pacing does not change game outcomes.
- Device export refuses unsupported new semantics with source paths. Only advertise
  target support after compilation/native checks and representative hardware tests;
  preserve bounded memory, ownership, responsiveness and Platform-controlled sleep.

Related: [[Incremental_Authoring_Foundation]], [[Callable_Flowcharts_Contract]],
[[Composable_Logic_and_Menu_Design]], [[Peep_Studio_Current_Backend_Handoff]] and
[[Dungeon_Bottom_Up_Authoring]].
