# Checked destination values: authoring model and implementation plan

Status: API165 public graph/flow lowering, preview and installed package export
are connected, 2026-11-30. The version-1 source opt-in remains explicit. New
programs use RSP1 v15; older sources retain their encoding and behavior.
Physical hardware qualification and publication of a committed browser artifact
remain pending. Earlier checkpoints below are implementation history.
The existing dungeon is unchanged.

Related: [[Studio_API164_Action_Placement_Audit]], [[Typed_Callable_Flows]],
[[Spatial_Query_Plan]], [[Animated_Move_Design]].

## Author intent and responsibility

Actions remain ordered operations on transition lines. Decisions and branches
belong to flows. Do not add Moved/Blocked exits to a Move action or make Studio
insert checks, reorder actions, generate scratch properties or emit relay events.

An input can call a handler flow containing its complete interaction logic.
For example, Left calls a movement handler, while A calls an interaction handler.
Reusable subflows can return named outputs and associated typed values. This is
composition of existing response semantics, not another execution engine.

The intended movement workflow is:

1. Check a destination for Player, such as one grid cell left.
2. The Clear branch provides a named **Checked destination** value.
3. Actions on that branch can Move to that value, set Facing, play SFX and send
   an enemy-turn event, in authored order.
4. The Blocked branch has its own authored continuation and no checked value.

Studio may display a contextual **Move to checked destination** action when a
compatible value is available. PeepOS must expose enough typed scope, ownership
and validity information for this presentation; the backend remains authoritative
even when a caller submits source without using Studio.

**Self-checking Move is deferred.** It is not part of this implementation plan.
There is no implicit blocked no-op followed by unconditional success actions.
Raw coordinate writes retain their existing semantics and are not substituted
for checked movement. Pathfinding, projectile changes and continuous movement
remain separate work.

## Current support versus the proposed extension

| Area | Current API164 / qualified worktree correction | Planned extension |
| --- | --- | --- |
| Destination reference | Named destination definition/query ID | Separate typed checked value captured by a successful query |
| Movement permission | Same-path clear proof; fixed-direction checks survive unrelated Facing writes in the correction | Explicit branch-scoped value with dependencies and consumption |
| Facing-relative query | Used Facing remains a dependency; changing it invalidates current proof | Capture the resolved cell at the check; subsequent Facing writes do not redirect it |
| Callable destination parameter | Binds an existing caller destination ID; not a returned captured value | Accept and return checked values through declared typed parameters/output bindings |
| Flow output | Named control continuation; existing received/reference forms remain as documented | Explicit checked-value binding on the successful output |
| Animated Move | Existing checked destination and lifecycle; callable-start exclusions remain | Consume the same checked value in ordinary and reusable callable contexts |

The existing generic `destination` parameter must not silently acquire the new
meaning. The version-1 fragments below define separate source names. Incremental
graphs explicitly opt in; callable parameter/output schemas admit the distinct
type without adding it to the list of executable callable parameter types.
The earlier action-order correction is independently qualified and can be
published without claiming this extension is present.

## Value identity, scope and authority

A checked destination represents a particular successful query execution. Its
conceptual identity includes Scene activation, response transaction, moving actor,
origin, resolved destination, collision policy and the dependencies used to prove
clearance. It is not merely a coordinate, Boolean flag or freely constructible
movement permission. No new general-purpose persistent variable is required.

- Only a successful clear outcome produces it, including the clear outcome of
  an equivalent inverted blocked decision. Failed/invalid queries do not.
- It is available only downstream of that outcome and through explicit typed
  call/output bindings in the same synchronous response invocation.
- It cannot be stored in a property, sent through an event, retained across a
  timer/State transition, or reused after Scene replacement or a later input.
- The captured moving actor is fixed. A Player check cannot authorize Enemy
  movement. Read access to a target or a checked value never grants write rights.
- All resolved move actions still require the existing position/visual ownership
  and resource admission. Reusable Self binds to the actual calling instance.
- A successful instant or Animated Move consumes the value. Aliasing or passing
  it through helpers cannot authorize a second move. A new check is required.

Runtime identities are transient; source declarations and bindings persist with
normal revisions, atomic transactions, Undo/Redo and explicit Save. Unfinished
or invalid bindings remain authorable with exact-path diagnostics; Strict Run
and device build reject executable gaps. Preview and export must agree.

## Capture and validity

Check against tentative world state at that point in diagram order. Capture the
resolved destination once. For example, Check ahead while facing Up, then Face
Left, then Move to the result still moves to the checked Up cell. Checking again
after Face Left produces a different destination. Moving never sets Facing.

The captured endpoint does not promise permanent clearance:

- SFX, unrelated Health changes and independent presentation writes preserve it.
- Changes to the moving origin, queried occupancy/solidity, relevant terrain or
  collision policy invalidate it. Another actor moving can invalidate an
  actor-aware check even when the moving actor itself did not change.
- Preserve existing endpoint-versus-path rules: a cell endpoint check is not
  swept clearance; adjacent diagonal movement includes the existing side-cell
  corner rules. Passing a value cannot widen the admitted movement range.
- Legacy/unknown-effect calls and synchronous group dispatch remain conservative
  barriers until a sound dependency summary proves preservation. Expanded typed
  calls are analyzed in execution order. Queued Send does not run the receiver
  before the sender terminal and does not itself change occupancy.
- Do not silently refresh, retarget or recheck a stale value and continue on the
  success path. Report its producer, invalidating operation and use at authored
  paths. If runtime detects an invalid/stale identity despite admission, fail
  with existing transaction rollback, not an invented blocked continuation.

Conservative invalidation is permitted but must be discoverable and diagnostic.
Do not restore validity simply because a later write restores the old number.
Installed execution must verify identity, ownership and freshness; static proof
alone must not permit unsafe movement. Any defensive runtime clearance check
must use the captured endpoint, never re-resolve it from a changed Facing.

## Passing through flows and joining branches

Support both a helper that checks and returns a value and a helper that accepts
an existing checked value and consumes it with a move. Support forwarding through
bounded nested calls, linked definitions and explicit independent copies.

The successful output declares the value's type and stable identity; each caller
explicitly binds it into its continuation. The blocked output supplies none.
Labels may change without changing identity. Returning a checked value promotes
its scope into that caller continuation while retaining transaction and actor
identity; returning from a helper does not reset its freshness.

At a branch join, a checked value is available only when every incoming path
supplies an explicitly compatible, valid, unconsumed binding. Paths may provide
different checked endpoints for the same permitted actor, selected by the path
actually taken. Do not pick an arbitrary producer, treat a missing value as null,
or confuse a shared label with a shared value. Unsupported/incompatible merges
must be diagnosed rather than flattened incorrectly.

Analyze helper effects on validity and consumption across every output. A helper
that consumes a value cannot return it as fresh. Passing the same value twice
does not duplicate permission. A helper that forwards without consuming it may
preserve it. Keep existing bounded nesting, no recursion, no waits, execution
order, queued events and terminal State changes. Do not add implicit suspension.

## Animated Move uses the same value

Animated Move consumes the captured destination and admits its presentation
resources as one transaction. It stages the logical endpoint immediately so
later actions see the tentative occupancy; successful root commit publishes the
position and starts the slide. Failure rolls back position, consumption and new
presentation together. This is not a second destination reservation mechanism.

Following actions continue in authored order; they do not wait for the slide.
The transition retains its admitted origin/endpoint and existing identity after
the short-lived checked value expires. The flow does not remain suspended.
Movement clip/Facing selection is a separate presentation input and cannot alter
the captured logical endpoint.

Preserve one in-flight move per actor, independent movement/completion across
actors, camera interpolation and animation cadence. Arrival remains a separate
exactly-once queued event after the final Display receipt. Pickups/enemy turns
can remain in that arrival response. No extra arrival event is introduced for
instant Move. Existing Busy admission, menu/shell pause/resume, input quarantine,
restart retirement and STOP2 ownership remain unchanged. Busy/admission failures
are not falsely reported as a blocked cell.

## Implementation sequence and completion gates

1. **Versioned contracts and compatibility fixtures (completed, contract-only).** Specify distinct source
   types, query output binding, call parameter/output binding, join rules and
   consumption diagnostics. Preserve old query-ID semantics. Publish context
   support separately for author/save, preview, export and hardware evidence.
2. **Public editing and data-flow validation (implemented; execution gated).** Connect ordinary/reusable/linked
   definitions, exact authored paths, revisions, Undo/Redo and unfinished reopen.
   Expose contextual value availability to clients. No GUI-only inference of
   validity and no hidden source rewriting.
3. **Bounded execution and device encoding.** Implement captures, aliases,
   freshness, output transfer and consumption in preview and installed execution.
   Determine whether existing encoding can represent captured endpoints or needs
   a versioned extension; do not claim old relative operands already do this.
   Admit bounded per-response storage, terrain needs, rollback and stack/Scene
   budgets before exposing executable support. No heap or per-frame query IO.
4. **Instant and Animated Move consumers together.** Connect ordinary and
   reusable callable starts, writer/visual bindings, completion budgets, retained
   Scene preparation/receipts and lifecycle handling. Do not release callable
   authoring as supported while the corresponding device build is unavailable.
5. **Qualification and publication.** Run public workflows in the actual packaged
   worker, native installed tests and a playable hardware fixture. Preserve the
   dungeon regression reference. Publish a pinned artifact and matching contracts
   before GUI enables the new capabilities; retain explicit pending hardware or
   browser-platform limits.

## Acceptance workflow

- From an empty project, create a playable input-handler flow with a clear and
  blocked branch. Clear passes a checked value to line actions; blocked bumps
  or returns. Verify actions stay in order and ordinary Send stays queued.
- Check ahead, change Facing, and consume the result: move to the captured cell.
  Check after the Facing change: move to the newly checked cell. Cover all eight
  named directions, corners, map bounds, terrain-only and actor-aware policies.
- Preserve the value across SFX/unrelated writes; reject origin/occupancy changes,
  wrong actor, stale invocation and double use. Verify later failure rolls back
  earlier actions and creates no displayed move, audio or extra turn.
- Return values through nested/linked helpers, forward caller values, and test
  valid and invalid joins. Duplicate a reusable enemy: each invocation/instance
  has independent captures, occupancy and completion despite shared definitions.
- Exercise instant Move and Animated Move in ordinary and reusable handler flows.
  For sliding, camera follows presentation, later logic sees the endpoint, and
  arrival waits for the final receipt. Test overlapping different actors,
  delayed Display, Busy refusal, menu/shell interruption and Scene retirement.
- Delete/reconnect output bindings, Undo/Redo and Save/reopen unfinished graphs.
  Exact diagnostics must name the producer/use/call path. No silent rewiring.
- Qualify accepted and refused cases through preview and device build in the
  actual worker, compare native/browser packages, then play the fixture on HW6:
  clearly marked obstacles, visible independent Facing and optional slides,
  audible arrival/turn feedback, menu/shell resume and return to STOP2. Avoid
  pixel-counting or debugger-only user acceptance.

## Version-1 source fragments and compatibility boundary

Schema: `schemas/authoring/checked-destination-v1.schema.json`. Its root describes
the owning graph opt-in `machine_logic.checked_destinations: {version: 1}`.
For reusable behaviors this is their own `machine_logic`. A linked definition
using these forms requires an opted-in calling graph; importing it cannot silently
upgrade a caller. Missing opt-in preserves current query-ID semantics; unknown
versions are rejected without fallback. The existing execution contract remains
`terminal_order_v1`; this is a separately versioned source facility.

The schema's `$defs` validate fragments independently. Incremental responses use
`schemas/authoring/incremental-checked-response-v1.schema.json` so missing links
and incomplete nodes remain saveable. Source analysis separately follows branches,
calls and joins and reports ownership, scope, invalidation and consumption errors.
Neither structural nor semantic validation mutates source, inserts defaults or
fetches schemas over the network.

| Fragment | Source form | Meaning |
| --- | --- | --- |
| Check node | `kind: destination.check`, `destination_ref`, `when_clear`, `when_blocked` | A decision node, not an action. Uses an existing destination definition or a typed `destination` parameter |
| Clear edge | `next`, `value_id`, optional label | Introduces a fresh checked value on that edge only |
| Checked reference | `{checked_destination_ref: local_id}` or `{parameter_ref: parameter_id}` | A source reference to an existing value; never literal runtime coordinates |
| Instant action | `kind: destination.move_checked`, `checked_destination` | Consumes the value; no alternate actor, raw destination or outcome exits |
| Animated action | `kind: movement.start_checked`, `checked_destination`, `duration_ms`, `completion`, optional `clip` | Consumes the value with inline presentation settings; no second destination resolver |
| Parameter | `parameter_id`, `type: checked_destination`, explicit `access: read` or `write` | Read borrows/forwards; write permits consumption subject to caller ownership |
| Output | Existing `output_id`/label plus optional `values: [{value_id, type: checked_destination}]` | Declares which values accompany that control output |
| Return | Existing `output_ref` plus `values: {output_value_id: reference}` | Transfers valid unconsumed values to the chosen output |
| Call continuation | `{next, bindings: {output_value_id: caller_local_id}}` | Explicit fresh caller names for returned values; a string continuation remains valid for an output without values |
| Join | `kind: value_join`, `inputs: [{value_id, type: checked_destination}]`, `next` | Explicit merge of values supplied by the selected incoming edge; not an action with branches |

An edge can carry `values: {join_input_id: reference}` when its target is a join.
The planned extended graph syntax allows the object edge form where a plain
successor string formerly sufficed; unchanged edges retain their string form.
A call continuation may additionally carry `values` to feed a join after binding
the callee's returns. On a Clear edge, its new value is available for those edge
bindings. The Blocked edge can only pass already-available values, never produce
the failed query's value. A join's inputs become local values after the merge.

IDs are 1..64 characters matching the schema's identifier rule. Labels are
optional and are not reference identities. A boundary carries at most eight
values, consistent with existing eight-parameter/eight-output limits. Existing
32-expanded-node and four-call-depth limits still apply; capture/alias storage
must be separately admitted before runtime support is advertised. Duplicate
declarations, missing/extra output bindings, colliding local IDs, read-to-write
escalation and incompatible joins require authored-path semantic diagnostics.
Effective access follows a borrowed value through returns and joins; declaring
a writable receiving parameter cannot upgrade it. Forwarding retains alias
identity and consumption state, rather than manufacturing a fresh permission.
These source checks do not admit runtime storage or prove device execution.

Animated presentation fields reuse the existing clip/repetition and completion
shapes. Ordinary completion names a machine/event; behavior completion names a
local input. Context validation must enforce the right form. The captured actor
and calling owner supply movement identity; the action cannot override either.
Inline settings avoid binding to an old descriptor that would recompute a second
destination. Existing `movement.start` and its descriptors are not reinterpreted.
The duration syntax keeps the existing positive signed-32-bit bound; this is not
a promise that every duration fits a device presentation/receipt budget.

Example composition (editable source; not runnable yet):

```text
Left handler calls Check ahead(destination definition = Player ahead)
  Clear output returns step = clear_cell
  Caller binds step -> player_step
  Line: Face left; Move checked(player_step); SFX; Send enemy turn
  Blocked output -> authored bump/return

Animated variant:
  Line: Start checked slide(player_step, duration, clip, arrival recipient)
  Arrival event -> pickups; Send enemy turn
```

The fixture at `tools/authoring/tests/fixtures/checked_destination_v1.json`
includes ordinary/Self completion, parameter forwarding, returning a capture,
caller bindings and two inputs into a join. Separate public-editing tests now
exercise those bindings and diagnostics; they do not execute new movement.

Discovery path:
`service.hello.execution_semantics.contracts.terminal_order_v1.checked_destination_values`.
API165 reports `status: implemented`, true `authoring_save`, `host_preview`,
`device_export` and `installed_runtime`, and `hardware_validation: not_tested`.
The executable callable type list includes `checked_destination`. API164's
intermediate authoring-only status is superseded; this is not a retroactive claim
about previously published workers.

Public editing uses `scene.machines.set` to opt in/configure an ordinary or
reusable graph, `scene.response.set`/`scene.response.remove` for a single handler
(with `behavior_ref` for reusable logic), and `scene.flowcharts.set` for local
ordinary definitions. Reusable definitions remain editable through the containing
machine graph. Project flow set/remove, link/unlink and explicit independent-copy
operations preserve the new parameter/output identities. No new command or
implicit migration is needed. Normal revisions, atomic command batches, Undo/Redo
and explicit Save apply. Removing the opt-in while new callable values remain
produces an explicit opt-in diagnostic, not a legacy interpretation.

`execution_issues` contains `CHECKED_DESTINATION_*` diagnostics with authored
Scene/route/node/action paths; a call path also identifies its local or project
definition. Stale/consumed errors identify the producing check and intervening
write/use. API165 removes the blanket `CHECKED_DESTINATION_EXECUTION_UNAVAILABLE`
gate. Semantic, target, capacity and installed-program checks still block Run/build
for unsafe or unfinished execution while allowing editing and Save.
Scope/ownership analysis is invocation-specific, so unused library definitions
are not claimed to have passed concrete actor/binding checks until called.
`project.validate.checked_destination_analysis` also returns versioned graph
reports and per-node/per-action `available_values` with reference expressions,
actor, effective access and producing-check paths. At a converged location this
is the intersection across incoming analyzed paths, not the last visited branch.
`complete: false` means the graph has semantic errors and the scope list is only
partial diagnostic information. Matching local names from different producers
do not create an implicit join; an explicit join or output binding is required.
Scope reports are source analysis only and confer no runtime authority. They are
cached for the exact bundle only within the current public request, so validation
and build-readiness reporting do not repeat the same analysis unnecessarily.
Invalid opt-in versions fail structural validation atomically; unfinished
connections and semantic errors can save. The source analyzer is bounded to
32 nodes per body, four call levels, 32 simultaneous/result paths and 1024
analysis visits per route. Final expanded-program/resource limits remain required
at lowering. Unsupported transfer nodes fail closed; groups, unknown-effect
actions and receiver application invalidate live values conservatively.

Compatibility fixtures verify structural round trips, unknown-version/field
rejection, no literal forging or action exits, and non-mutating validation.
Public-service coverage rejects unknown opt-in versions atomically and checks
old movement through Undo/Redo, Save/fresh reopen, preview and identical egg hashes.
New forms cover missing/blocked paths, dependent position/occupancy aliases,
Facing independence, single-use aliases, read-only forwarding, joins, linked
copies, shared instance contexts and existing Animated Move artwork/ownership
requirements. Draft save/reopen and revision conflicts preserve source exactly.
An older flow-library test still expected all linked-flow package builds to fail;
its assertion now checks the already-supported materialize-before-encoding path.
No production export restriction was relaxed for that test.
Existing callable and Animated Move regressions remain the behavioral baseline.
No new browser worker or physical hardware qualification is claimed for this
contract-only increment. The existing dungeon is unchanged.

### Runtime and device encoding increment (2026-11-30)

Private RSP1 v15 now represents clear-branch capture, aliases/output transfer,
instant consumption and Animated Move consumption. The native executor and terrain
adapter retain an exact endpoint, observe dependency writes, enforce single use
and check live ownership. Instant movement uses the world journal; Animated Move
uses the existing per-actor transaction, timeline and arrival path. See
[[Response_Program_Transport]] for wire fields, bounds and receipt compatibility.

Capture storage is optional Scene-arena memory shared by sequential receivers,
not a fixed array on the Runtime stack or an allocation per enemy. Existing
versions keep their behavior. Native regressions exercise both consumers and
whole-response failure against real resident terrain; no example is rewritten.

The public graph/flow and preview connection described below completes this
runtime checkpoint. Previously published API164 workers remain authoring-only
for these new forms; Studio must consume the qualified API165 artifact.
Hardware qualification remains pending. Self-checking Move remains on hold.

Verification for this increment: 65 focused wire/terrain/contract/authoring tests
passed, followed by the installed v15 cold-inspection and receipt test. The final
firmware build and scoped Runtime stack check passed. The terrain suite includes
41 scenarios covering captured endpoints, dependency invalidation, ownership and
rollback for both instant and Animated Move consumers. Dungeon sources remain
unchanged.

The broader installed regression run passed 70 of 74 tests. Four failures also
reproduced when this increment's seven firmware source files and four modified
headers were replaced in a disposable build with their HEAD versions, keeping
the same current authoring inputs and test fixtures. Those failures are the
authored Animated Move acceptance marker, typed-response mode 123, journey
restart/two-Scene loop, and supplied animated-dungeon media-ownership assertion.
This establishes that this increment did not introduce those failures; it does
not establish their root causes or qualify the entire suite as passing. Their
investigation remains separate from public checked-destination enablement.

### API165 public execution and browser connection (2026-11-30)

Public graph lowering retains authored action order through ordinary responses,
reusable behaviors, local/project-linked callable parameters and outputs, nested
calls and explicit value joins. Compiler-generated capture/alias operands carry
identity; they do not add authored relay events, scratch properties or action exits.
`destination.move_checked` and `movement.start_checked` consume the same typed
value. Animated Move derives its actor from the captured destination and uses
its existing duration, optional clip/repeat and completion fields. Legacy and new
Animated Move actions retain distinct indices in one descriptor table.

Preview captures a resolved endpoint and dependency write generations inside the
existing candidate transaction. Facing changes preserve the endpoint. Dependent
writes, wrong owners, used aliases and stale collision evidence are refused.
Blocked checks produce no value. Failed later work rolls back movement and any
new timeline; successful Animated Move reserves immediately and delivers arrival
through the existing per-actor timeline. No separate preview engine is introduced.

Bounds: eight capture/alias slots per expanded response, including call outputs
and explicit joins; 32 expanded response nodes; existing bounded call depth,
action/decision budgets, ownership, terrain and whole-chain admission remain.
Multiple input paths to a value join must each provide a valid compatible value.
Values cannot be persisted or sent in events and do not survive group boundaries.
Animated Move remains adjacent-cell-only; instant explicit/actor-relative movement
retains its existing endpoint collision semantics. Self-checking Move stays deferred.

Public-service/native tests cover captured Facing, clear/blocked branches,
consumption inside writable flows, returned values, joins, linked nested calls,
independent shared instances, rollback, mixed legacy/new animation descriptors,
and arrival ordering. Publicly compiled instant and callable packages also pass
native installed execution, inspection/retained receipts and mismatched-receipt
refusal. The earlier native terrain tests cover both consumers and rollback.

The release workflow now requires an archive-matched checked-destination worker
report for API165+. Qualification uses public RPC and transport only, checks the
served files against the ZIP/hash manifest, and blocks external dependency requests.
It covers undo/redo, fresh-worker save/reopen, unfinished and consumed-value
refusals, preview execution and byte-identical desktop/browser package builds.
The local worktree bundle is a qualification candidate, not a published commit.
Android and physical HW6 testing of this new source path remain unverified.

Qualification evidence for this worktree candidate:

- API165 / protocol 1 actual Edge worker: 13/13 cases passed, including direct and
  typed-flow consumption, returned captures, joins, Facing independence, nested
  project links, blocked paths, failed-action rollback, mixed legacy/checked
  Animated Move, shared instances, arrival, consumed/unfinished refusals and
  history/persistence. No external runtime requests were made.
- Candidate: `build/browser-checked-api165-qualified.zip`; SHA-256
  `ef49ef94b75469601669dcacad7bbb6add653687f74da31b4417ce1563339fe1`.
  Exact report: `build/browser-checked-api165-qualified.checked-destinations.json`.
  The manifest explicitly has no committed backend/contract revision because it
  contains pending worktree changes; base HEAD is `30c6e40` only.
- Focused host coverage passed (64-test baseline run, then 79 authoring/callable/
  behavior/checked cases including the added execution cases). Release gating
  passed 25 tests separately. Public package installed/receipt coverage passed.
- These results do not resolve the four separately reproduced native baseline
  failures recorded above, replace physical HW6 testing, or qualify Android.

### Playable fixture checkpoint (2026-11-30)

See [[Checked_Destination_Hardware_Test]] for the new public-authored Step/Slide
adventure, evidence and operator checks. The existing preview Menu/reusable-move
deadline bug is corrected: private behavior evaluators now contribute authored
timer bindings only, while the Scene retains presentation completion ownership.
All eight focused movement regressions and 33 timer tests pass. The rebuilt API165
worker passes 14 cases, including simultaneous Enemy slides interrupted by Menu
and nested shell suspension, individual arrivals, fresh reopen and matching egg
bytes. The initial 13-case worker qualification did not cover this scenario.
The fresh fixture fits the unchanged ARM Scene arena with 2,848 bytes remaining.
Physical testing then found a firmware Menu-close failure during a Player slide:
initial/resume preparation marked an ordinary multi-frame waiting program as
live work. The correction builds a single live picture from the captured world
before interpolating the slide, preserving ownership and timing. The installed
regression reproduced the original admission failure. The user subsequently
confirmed movement resume after Menu/shell and return to STOP2 on hardware;
release publication remains pending. See the hardware test document for evidence and the
matching rebuilt ELF. This is not completion of the separate RAM-efficiency plan.
