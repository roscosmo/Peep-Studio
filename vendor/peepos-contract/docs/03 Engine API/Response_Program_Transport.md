# Ordered response program transport

Private RSP1 revisions 1, 2, 3 and 4, 2026-11-10. Encoding and native structural admission are
implemented, with explicit native execution and whole-chain event qualification.
Installed terrain-map envelopes, retained storage and inspection/receipt/runtime
preparation are connected for this subset. Public export is not connected.
See [[Combat_Device_Integration]]. Existing SMG1/SMW1 and dungeon output are unchanged.

## Purpose and binding

The compiler preserves action -> decision -> branch -> terminal order instead of
hoisting decisions ahead of actions. `terminal_order.lower_graph` supplies compiled
operand routes and source node identities. `response_program_wire.encode` consumes
that exact graph/order and its compiled State order, returning bytes plus program
and node source paths. It neither modifies the source nor runs gameplay.

Operands remain in the existing machine graph. Root routes are empty entry points;
node routes hold validated guards/actions/terminal destinations. Private operand
routes never become separately dispatched gameplay handlers when the admitted
response view is used. The executor and cost walker both exclude them.

`PS_ResponseProgram_Admit` borrows immutable bytes and an already core-validated,
stationary definition. Both must remain alive through retirement. The caller must
provide disjoint output storage. Failure clears the view; success does not set
terminal_order, initialize machines, execute logic or publish effects. No allocation,
IO, recursion, peripheral access or global scratch is used.

Counts and operand-role checks are structural binding, not package identity or
cryptographic integrity. The installed owner proves enclosing package/Scene identity and lifetime through
the existing verified source and Scene reservation before this view can be used.

## Binary layout

All fields are little-endian. No padding or trailing bytes are permitted.

Header (24 bytes):

| Offset | Field |
| --- | --- |
| 0 | Four bytes RSP1 |
| 4 | u16 revision = 1, 2, 3 or 4 |
| 6 | u16 header bytes = 24 |
| 8 | u32 exact total bytes |
| 12 | u16 program count |
| 14 | u16 total node count |
| 16 | u16 associated graph route count |
| 18 | u16 associated graph machine count |
| 20 | u32 semantics = 1 (ordered response) |

Immediately following are program records, then node records, each 16 bytes.
Program: u16 root route index, u16 first node index, u16 node count, followed by
one reserved u16 and two reserved u32 fields, all zero. The first node is the root.
Program spans partition the entire node table contiguously in record order.

Node: u8 kind, u8 reserved zero, u16 operand route index, u16 next/true index,
u16 false index, u16 terminal State index, then three u16 fields. These are
reserved zero except for revision-4 typed nodes described in [[Typed_Input_Transport]].
Kind 1=actions, 2=decision, 3=State/Stay terminal; revision 2 also admits kind 4,
a single terminal effect. Revision 3 also admits kind 5, guarded actions. Revision 4
adds kind 6 (typed send) and kind 7 (input.apply), each with one next edge.
Edge indexes are absolute node indexes;
65535 is the absent-edge sentinel. State 255 means Stay. Nonterminals require
State 255. Actions (including guarded actions) have only next; decisions have both branches; terminals have
no edges. Terminal State must match its compiled operand route.

## Admission and limits

- At most 128 programs and 128 total nodes, further bounded by the existing
  128-route graph: roots and all operand routes must be distinct.
- Each program contains 1..32 nodes. All must be reachable from its first node.
- Every edge moves forward inside its own program. This excludes cycles,
  cross-program jumps, fallthrough and paths without terminals.
- Longest paths may contain at most eight actions and eight decision nodes.
  Branch costs use the maximum, sequential costs sum. Limits are checked in
  Python and independently by the native reader.
- Every operand has the root's machine owner and exact source-State set, a single
  unweighted outcome and the correct guard/action/destination role.
- Root: no guards/actions/destination. Action: no guards/destination. Decision:
  guards and no actions/destination. State/Stay terminal: no guards/actions.
  Revision-2 effect terminal: exactly one effect, no guards or State destination. Existing core validation checks all operand references and write owners.
- Unknown revisions, kinds, semantics, reserved fields and unsupported forms fail
  closed. No fallback to legacy interpretation is permitted.

The first revision refuses CALL actions, guarded action nodes (including current
checked-move proof routes), Scene terminals, probability, group/aggregate, target,
typed input and other unsupported response nodes. Source errors retain authored
route/node paths. This is deliberately not advertised as combat export support.

Structural admission alone does not authorize execution. The separate event-budget
qualification below is also required. The installed map path also requires scope/lifecycle admission, world-query
readiness, enclosing package identity and Scene/display capacity. Independent
startup has a private qualification projection; unsupported source nodes and full
public export remain separate work. The shared
preparation connection and its storage layout are described below.

## Whole-chain event-budget qualification

`PS_ResponseProgram_Qualify` uses exclusive caller-owned
`ps_response_budget_scratch_t` for event topology and flow costs. The response
cost walker uses two bounded 32-byte local arrays so a called flow cannot overwrite
its successor costs. There is no heap allocation or recursive traversal.
It evaluates every valid machine/event recipient pair, including ordinary legacy
handlers, their existing inline flows and response programs. Each delivery costs
one even if it has no handler. Sequential SEND costs add the full descendant cost;
decision alternatives use their maximum, not their sum. State/guard values do not
prune the proof. Unresolved dependencies without progress reject cycles.

The retained view records `event_bound` and `queue_bound`. This first integration
conservatively uses all descendant deliveries as the queue bound (`event_bound - 1`),
not a simulated FIFO peak. Existing limits remain 64 events and 32 queued events;
this conservative proof therefore admits at most 33 deliveries including the root.
A longer linear chain may be refused even though its actual queue would stay small.
This restriction applies only to explicit response qualification; legacy admission
and execution remain unchanged. Do not describe this number as measured queue use.

Qualification failure clears both bounds. Scratch is disposable afterwards; the
validated graph and response bytes must remain immutable throughout execution.
Bounds cover one accepted root event and its queued descendants, not timer firings
or unrelated input merged into the same transaction. The existing runtime queue,
chain and work checks remain active. A future tighter queue proof can remove the
conservative restriction without changing authored semantics.

## Explicit execution and transaction boundary

`PS_SceneMachines_StageResponses` requires a qualified response view bound to the
exact bank definition. A missing proof or wrong definition is refused before the
queued event is consumed. Passing NULL uses the existing execution path; existing
Stage/StageWorld/StageWorldQueries callers do not implicitly opt in.

Action and decision nodes run in diagram order against the existing candidate.
Decisions see preceding writes. State changes and automatic State-timer handling
occur only at the terminal; Stay leaves the State activation unchanged. SEND appends
to the candidate queue. The receiver runs in a subsequent stage after the sender's
remaining actions, terminal and commit, so it sees the committed sender result.
Private compiled operand routes are never independently dispatched in this mode.

The ordinary candidate/commit contract is retained: a failed response discards its
candidate writes, sends and effects. The consumed root event is not requeued.
External world writes still require the caller's existing private world transaction;
this function does not independently roll them back. Likewise, rollback of an entire
multi-recipient root chain remains the surrounding transaction owner's responsibility.
Per-response Commit is not a substitute for whole-chain ownership. This increment
adds no display/audio publication, peripheral calls or separate gameplay executor.

## Shared instances and private Scene preparation

`PS_InstanceMetadata_VerifyResponseRouting` qualifies structurally admitted views
against the actual mixed Scene/instance topology. Supply an optional Scene view
and one optional view per shared behavior definition. Instances borrow their
shared program while retaining independent State and property bindings. Costs
follow each instance's actual output connections, including aliases and dynamic
recipient selection; sharing a definition does not collapse instance deliveries.
Legacy receivers remain supported. Cycles, inaccurate retained budget claims,
insufficient scratch and chains exceeding the existing limits are refused.

This mixed path uses the existing external FIFO, whose retained total capacity
covers `maximum_root * initial_roots` and must fit the 64-delivery chain limit.
Each receiver drains its local SEND batch into that FIFO before the next receiver
runs, so `queue_bound` here proves the maximum local batch against the 32-entry
core queue. It is not the external FIFO capacity. The standalone qualifier's
conservative 33-delivery restriction above remains unchanged.

`PS_InstanceScene_BindResponses` is an explicit preparation interface for fresh,
unpublished controls. It qualifies routing before binding borrowed views into the
existing receiver tables. Refusing live controls leaves their existing proof
unchanged; qualification failure clears the supplied views' bounds. Source bytes,
definitions and views must remain stationary and immutable while borrowed, and
must not be requalified through another control. Temporary routing scratch is
caller-owned. Existing `sizeof`-based Scene planning includes the added receiver
and control pointers. The installed layout below adds retained views/bytes.
Retirement clears borrowed receiver/control references before their owner releases
storage. Existing Bind callers leave response pointers NULL.

Mixed delivery uses `PS_MachinePresentation_StageResponses` and
`PS_MachineInstances_DeliverResponses` inside the existing dispatch transaction.
Scene changes, instance changes and external-world writes remain private until
normal output Resolve commits them together. A late receiver failure or rejected
output discards the whole chain, including earlier receivers' changes. Queued
receivers see the sender's candidate terminal State and writes in FIFO order;
none of that private progress is live publication. No second executor is added.

The installed loader now carries, admits and retains the views, then calls this
interface. Independent startup has a private qualification projection; unsupported
combat operands and complete terminal-source export remain separate work. Public export stays disabled; no hardware qualification is claimed.

## Revision 2: flow calls and Scene terminals

The default encoder remains revision 1, byte-for-byte compatible. Explicit
`encode(..., revision=2)` admits existing, non-nested `run_flowchart` actions.
The existing flow decoder, writer declarations, candidate transaction and queued
SEND handling are reused. A called flow sees the sender's current candidate State;
only the response terminal changes that State. Calls never synchronously dispatch
queued receivers. Shared behavior definitions still have their existing restriction
against native CALL; this extension does not relax that separate graph contract.

Admission charges CALL itself plus every action and condition branch in its called
flow. This is deliberately conservative across mutually exclusive flow branches;
it does not enlarge the eight-action/eight-check response limit. Both encoders and
native admission enforce the bound. Whole-chain event costing uses the called
flow's branch maximum plus the response continuation, with separate scratch so
flow analysis cannot overwrite response successor costs. Cyclic event chains and
queue overflow remain refusals.

Revision 2 kind 4 ends the response by staging exactly one existing owned EFFECT,
without changing the local State. It has no outgoing edges and State 255. The
source encoder emits it only for a resolved `target_scene` / `scene_exit_ref`
terminal; the normal operand compiler supplies the `scene.replace` effect and the
enclosing presentation/catalog admission checks its destination. The core reader
validates the single-effect role; it does not interpret the presentation catalog.
Existing output and Scene retirement owners still perform the replacement after
transaction admission. This is not an immediate reload inside the response walker.

Revision 1 rejects CALL and kind 4 even if its graph contains otherwise valid
operands. RSB1 retains revision 1 and can carry either RSP1 revision. The retained
native view size, receipt encoding and MGW1 envelope do not change for this step.
Checked-destination action guards, typed combat operations and generic nested
runtime calls remain unsupported by this transport.

## Installed map envelope and retained storage

MGW1 revision 5 explicitly extends the terrain-instance envelope. Revisions 1..4
keep their exact interpretation and select legacy execution. Revision 5 has a
64-byte header: offsets 0..55 retain the revision 3/4 fields; u32 at 56 is the
response-bundle byte count; u32 at 60 is the base semantics revision, exactly 3
(unscoped) or 4 (execution scopes). Scoped presentation must agree with that field.
The bundle follows the terrain actor bytes; all section lengths must account for
the exact graph size. Unknown revisions, incompatible scope modes and trailing or
missing bytes are rejected; there is no fallback to an older interpretation.

The appended RSB1 revision 1 bundle is little-endian:

| Offset | Field |
| --- | --- |
| 0 | Four bytes RSB1 |
| 4 | u16 revision = 1 |
| 6 | u16 header bytes = 24 |
| 8 | u32 exact bundle size |
| 12 | u32 behavior count, equal to ISM1 |
| 16 | u32 Scene RSP1 length, zero for legacy Scene execution |
| 20 | u32 reserved = 0 |
| 24 | u32 length for each behavior, in exact ISM1 definition order |

The lengths are followed by Scene RSP1 bytes, then each behavior's RSP1 bytes,
without padding. Zero-length records preserve legacy behavior; at least one record
must be nonempty. Each program is admitted against its exact materialized definition.
Sharing a behavior shares its immutable program; instances retain independent state.

`response_bundle_wire` and the explicit `compile_graph(response_bundle=...)` option
are private transport tools. They do not enable a public authoring/export capability.

Source bytes remain in the existing immutable selected-Scene metadata prefix.
`PS_InstanceSceneMemory_PlanTerrain` reserves one aligned native response view for
the Scene and each behavior, after materialized instance data and before controls.
Routing scratch is separately budgeted per actual instance; it does not overlap
retained views. No heap, copied program payload, flash reader or separate executor
is introduced. Definitions, bytes and views remain stationary until consumers retire.

Inspection and runtime use `PS_TerrainScene_Prepare`'s common preparation path:
split the exact envelope, load definitions, plan storage, materialize programs,
qualify mixed routing, and validate terrain/query coverage. Initialization binds
programs only to fresh unpublished controls. Failed preparation cannot publish a
partly qualified Scene.

Existing receipt records already carry exact Scene bytes, peak and alignment.
Their encoding is unchanged: sizing now includes bundle bytes in the metadata
prefix, retained views and response routing scratch. A saved receipt remains bound
to the verified package identity; runtime recomputes and compares preparation
budgets before publication. A receipt is not permission to skip response binding
or semantic checks. Existing metadata and Scene capacity limits still apply.

## Verification

`test_response_program_wire.py` compiles Python output with actual native graph
and response readers. Tests cover deterministic encoding and source preservation,
source paths, multiple machine programs, wrong-owner operands, reused operands,
branch/terminal corruption, orphan nodes, all truncated prefixes, reserved fields,
unknown formats and eight-versus-nine action path limits. Execution tests cover
write-before-check, true/false branches, terminal destination/Stay, deferred receivers,
actions after SEND, private-operand suppression, invalid proof binding and terminal
failure rollback. Qualification tests cover cycles, branch maxima, mixed legacy
routes/flows and the 33/34-delivery conservative queue boundary. ARM compilation checks
the small response translation units and the changed response helpers against
a 256-byte per-function stack limit; this is not a total call-chain bound. Existing core/wire and terminal-order
regressions run alongside it. No target hardware claim is made.

`MachinePresentationTests.test_response_receiver_dispatch` exercises two instances
sharing one admitted program with separate bindings, independent State, queued
Scene receivers, local-write query visibility and whole-chain rollback on late
query/terminal failure or output refusal. It also checks cyclic routing, false
capacity claims, multiple initial roots, insufficient scratch, definition mismatch,
live rebind refusal and retirement. Scene memory/layout, existing mixed routing,
output lifetime, menu-owner and inventory-commit regressions pass alongside ARM
compilation and targeted stack checks. These are software checks, not hardware
qualification or a usable combat egg.

Installed qualification uses `response_map_fixture.py` to compile selected routes
through the production lowering and operand encoders. The unscoped fixture exercises
Scene and shared-instance programs through the real package inspector and loader,
movement/collision, retirement, and encoded receipt reload. A wrong receipt budget
fails before publication. Scoped revision-5 inspection and legacy revision-3/4
packages are checked separately; this is not a scoped-menu hardware test.

Malformed revision, header, section size, base-scope mode, bundle count/reserved
fields and RSP graph association are rejected with valid container CRC/SHA. Bundle
unit checks cover truncation, alignment and exact/short capacity. ARM checks cover
the program reader, bundle reader and map splitter. These checks do not enable
combat export or establish hardware timing.

Revision-2 regressions cover calls before terminals, current-State observations
inside flows, queued receivers, continuation costs, hidden event cycles, conservative
flow-work overflow, v1 refusal and terminal Scene effects. Installed v2 loading /
receipt reload and scoped inspection of a retained CALL are separate tests: the
legacy collision fixture does not supply a flow-aware presentation builder. Native
response tests execute calls directly; scoped inspection proves package admission,
not gameplay execution. Scoped startup-plus-response inspection removes an unfinished
disconnected machine without editing the dungeon source. See
[[Machine_Startup_and_Participation]] for the private presentation anchor boundary.

## Terminal source and checked movement (2026-11-10)

`map_qualification.build_terminal_inspection_egg` is a private qualification entry
for actual terminal-order project source. It uses the existing startup projection,
retains ordinary and shared response node identities through world/property operand
compilation, and emits RSB1 records in the exact installed definition order. It does
not patch a completed egg or rewrite the saved project. Empty ordinary/behavior
records remain valid when only the other domain has response programs.

The Python mixed-routing cost walker follows each complete response path, including
SEND actions in separate nodes and their descendants. Private operand routes are
excluded as independent handlers. Branch alternatives use their maximum; sequential
sends accumulate. Native admission independently recomputes whole-chain costs.

RSP1 revision 3 kind 5 supports the local proof guards generated for checked moves.
It requires nonempty guards and actions, one forward `next` edge and no State
terminal. Source encoding accepts only the matching `destination.clear` guards
for its `destination.move` actions. Source proof validation still requires a
preceding clear decision and rejects intervening writes that invalidate that proof.
The existing terrain/query and single-writer checks remain authoritative.

At execution, the local guard is evaluated against the same candidate world before
its actions. False or invalid results reject the entire candidate: no move, queued
send, earlier write or success terminal is committed. A normal blocked destination
uses the authored decision's blocked branch; it is not a transaction error.
Guarded actions charge their action count plus one decision in path admission.
Revisions 1 and 2 refuse kind 5; their existing behavior is unchanged.

`terminal_source_fixture.py` builds fresh projects through public authoring commands,
adds a map, entity bindings and a visible primitive, and compiles them through this
entry. Installed tests exercise ordinary clear/terrain-blocked/bounds decisions,
two instances with independent checked destinations and actor occupancy, retirement,
encoded receipt reload and wrong-budget refusal. Core tests additionally exercise
failed local rechecks and whole-candidate rollback. Source tests cover deterministic
save/reopen, unchanged authored bytes, complete SEND budgets and stale proof refusal.

This is not a public readiness grant or the complete combat export. Group/typed-target
execution, remaining response primitives and menu integration still need their
installed connections. Unconverted legacy action-plus-State routes in terminal
source receive a source-path diagnostic rather than legacy execution. At this
historical qualification point the installed object format still required at
least one visual object. API154 supersedes that restriction for map Scenes by
encoding canonical empty object, metadata and terrain-actor sections; legacy
non-map State-scene export retains its render-model rule. Existing public export
paths and the canonical dungeon are unchanged. No firmware flashing or hardware
qualification is claimed by these native tests.

## Typed transport extension (2026-11-10)

[[Typed_Input_Transport]] specifies TIP1 and RSB1 revision 2, including literal
arguments, fixed recipients and per-instance bound Targets. Untyped bundles retain
revision 1 byte-for-byte. The new suffix is structurally admitted and retained in
the graph prefix. RSP1 v4 now associates exact send/apply nodes, carries literal
payload identities through the bounded mixed FIFO, checks receiver write permissions
and uses whole-chain rollback. Native retained-bundle execution is qualified; full
combat source lowering and public export remain incomplete. See
[[Typed_Input_Transport]] for v4 node fields, strict writes and remaining boundaries.
Do not interpret structural admission as public export/readiness or hardware support.

## Authored typed response connection (2026-11-10)

Private terminal-source compilation now associates authored fixed-recipient and
bound-Target `send_input` nodes, plus ordinary/shared `input.apply`, with the RSP1 v4
and TIP1 tables described in [[Typed_Input_Transport]]. Event-cost analysis follows
actual typed recipients and preserves repeated sends; typed sends count as actions
although their legacy operand routes are empty. Native installed inspection and
receipt reload independently admit these claims before runtime execution.

Public-command source-to-egg-to-runtime tests verify ownership, terminal/FIFO ordering,
Health and Boolean writes, late receiver rollback and retirement. Legacy terminal
checked-movement and canonical dungeon regressions retain their prior behavior.
The following v5 increment connects ordinary selected Target operands; specialized
typed calls, ordered group operations and other combat facilities remain unsupported. Public readiness/export support is unchanged.

## Selected target execution: RSP1 v5 / RSB1 v3 (2026-11-10)

RSP1 v5 retains the existing 24-byte header and 16-byte rows. The two new node
kinds are ordinary-response-only; old revisions refuse them.

| Kind | Operand | next/true at +4 | false at +6 | u16 at +10 | u16 at +12 | u16 at +14 |
| --- | --- | --- | --- | --- | --- | --- |
| 8: select target | decision placeholder | Found | No target | GQT1 query index | capture slot | zero |
| 9: selected typed send | empty action placeholder | continuation | UINT16_MAX | TIP1 send index | capture slot | zero |

Neither changes State. State destinations still belong to terminal nodes. Existing
forward-edge, reachability, per-path work and bounded FIFO admission apply. Query
slots are unique within a response, range 0..7, and reset for every invocation.
Native admission intersects capture availability at joins: every incoming path to
a selected send must have taken that capture's Found edge. The TIP query identity,
ordinary sender and complete candidate signature set must match the admitted GQT.
Kind 6 continues to refuse selected sends; a v5 envelope alone cannot bypass this.

Execution reads the current tentative world and instance journals, captures one
instance, then carries it with the immutable typed-send identity into the existing
FIFO. Sender actions and terminal finish before queued recipients execute. A target
that subsequently moves still receives the captured message. Missing is an authored
branch; invalid or ambiguous selection fails the whole transaction. Late receiver
failure rolls back the entire root, including earlier writes and State changes.
The temporary pending event uses its timer byte for the capture; FIFO resolution
consumes and clears it before ordinary receiver execution. The event size is unchanged.

RSB1 v3 uses a 40-byte header: +24 typed-suffix bytes, +28 query-suffix bytes,
+32/+36 reserved zero. After the unchanged behavior length table and response
records come TIP1 then GQT1. A nonempty ordinary response and nonempty GQT query
table are required. Unused trailing bytes, wrong lengths/versions/reserved values
are rejected. GQT semantic admission occurs against actual map/grid/instance data
in the shared terrain preparation path, before whole-chain qualification. Views,
controls and scratch participate in normal Scene planning and receipt revalidation.
RSB1 v1/v2 encoding and older package behavior are preserved.

Installed source/inspection/runtime/encoded-receipt tests cover delivery ordering,
No target, late failure rollback, malformed associations and wrong retained budgets.
See [[Group_Target_Query_Transport]] for exact qualification and remaining limits.
This is a private installed subset, not full combat public export or hardware proof.


## Ordered group source connection: RSP1 v6 / RSB1 v4 (2026-11-10)

The private installed compiler now preserves the exact group forms used by combat:
ordinary `group` followed immediately by an effect-free Stay terminal, and
`group.aggregate` with `mode: all`, `predicate.kind: state`, `operator: eq`.
Other continuations/aggregate forms fail at the authored response node. Shared
and callable-flow groups remain refused. Public export/discovery are not promoted.

RSP1 keeps the 24-byte header and 16-byte nodes:

| Kind | Operand | next/true +4 | false +6 | u16 +10 | +12/+14 |
| --- | --- | --- | --- | --- | --- |
| 10: ordered group | empty action placeholder | effect-free Stay terminal | UINT16_MAX | GGP1 group index | zero |
| 11: all-State aggregate | empty decision placeholder | true continuation | false continuation | GGA1 record index | zero |

The group counts as one action; aggregation counts as one decision. Native admission
checks exact operand roles and the Stay continuation. All existing graph bounds,
reachability and event-cost proofs still apply. No arbitrary continuation is dropped.

At the group node, preceding sender changes remain tentative. The existing mixed
FIFO inserts its member barrier ahead of pending siblings, executes each member
and its causal descendants, then tests the next member's current eligibility.
The sender's remaining Stay terminal has no effect. A member output can therefore
change that sender's tentative State without it being restored afterwards. The
whole root still publishes or rolls back together. Group cursors clear on return,
including rejection. Aggregation reads all member States from that same journal,
including offscreen/ineligible members; the empty-group result is true.

RSB1 v4 has a 48-byte header: +24 TIP1 size, +28 GQT1 size, +32 GGP1 size,
+36 GGA1 size, +40/+44 reserved zero. The unchanged behavior length table and
response records precede those four suffixes, in that order. TIP1/GQT1 may be
absent; GGP1 is required, GGA1 optional. Earlier bundles keep their prior encoding.

GGP1 remains v1 as documented in [[Combat_Device_Integration]]. Internal endpoint
identities are compiler-only; a normal send cannot invoke an installed group.
GGA1 v1 uses a 24-byte header: magic, u16 version/header bytes, u32 total bytes,
record count, two reserved zeros. Each 36-byte record contains a u32 group index
and eight u32 expected local State indexes in member order. Unused slots must be
UINT32_MAX. Indexes are validated against each actual member definition.

Decoded group/member arrays are sized from the authored counts in the shared
`PS_ResponseBundle_Plan` layout. Aggregate bytes remain in the immutable Scene
prefix. Inspection and runtime preparation use the same layout; existing receipt
byte/peak/alignment comparisons include it. The per-receiver execution view and
typed input use the existing caller-owned dispatcher workspace and are cleared
before dispatch returns; they do not remain on the thread stack. No global group
arena, heap or extra runtime IO is introduced. The mixed event proof charges all members and descendants
without eligibility pruning, includes the barrier, and rejects nested/cyclic
execution. Target queries, typed payloads and groups may coexist in one v4 bundle.

Qualification uses public-command projects through save/reopen, production encoding,
native cold inspection, encoded receipt reload, runtime execution and retirement.
Cases cover member output ordering, changing next-member eligibility, all-State
aggregation, empty groups, captured damage followed by group turns, and late-member
arithmetic failure with complete rollback. Repaired-integrity malformed group and
aggregate associations and altered receipt budgets are refused. ARM stack limits
and existing typed/target/checked-movement/dungeon regressions remain in force.
These are software tests, not complete combat export or hardware qualification.


## Authored probability: RSP1 v7 (2026-11-10)

The private installed compiler now accepts literal `probability` nodes in ordinary
and shared behavior responses. It selects v7 only for a program containing those
nodes. Earlier response and bundle encodings remain unchanged. RSB1 v1-v4 may
carry v7 programs; no probability suffix or extra package chunk is introduced.
Callable-flow probability is not added by this connection.

Kind 12 has an empty, unguarded operand with no State destination. In the existing
16-byte node, +4/+6 are the true/false forward destinations, +10 is a u16 percent
in 0..100, and +12/+14 must be zero. The usual reserved fields and unique operand
claims apply. It counts as one decision and one executed node. Admission checks
both branches, including at 0% and 100%, and keeps the existing eight-decision,
action, node, work and complete causal-event limits. Capture dominance passes
through both branches; probability never establishes a collision/target proof.

`RunResponse` invokes the existing bounded `Sample` routine: one accepted sample
per visited node, including endpoints, at most 16 xorshift steps per sample.
Success means sample 0..99 is below the authored percent. Unvisited nodes consume
nothing. Sampling updates only tentative state; later action, terminal, receiver
or output-admission failure must not publish the advanced stream.

Ordinary responses use their existing Scene RNG. Shared instance state now retains
one u32 RNG alongside State/generation, initialized from the behavior's authored
seed on Scene entry. Instances with the same seed begin with the same sequence,
but advance independently. The instance before/after journal includes this value;
a draw without a State transition does not re-enter that State or increment its
generation. The public instance count and RNG algorithm are unchanged.

This adds four retained bytes per instance and eight bytes per journal entry,
plus a caller-owned current-State snapshot in the existing shared receiver
workspace. All arrays/workspace use normal sizeof-based Scene planning: inspection,
encoded receipts and runtime loading agree on the expanded layout and reject old
or altered byte budgets. There is no heap, per-instance full machine bank, global
RNG, runtime asset read or new tuning value.

Qualification builds temporary projects through public editing and save/reopen,
then compares native installed execution with public preview: target capture,
75% player hit, 50% shared turns, independent extra enemy turns, repeated/multiple
samples, 0/100 endpoints, a sampler rejection step, missing targets and late-member
overflow rollback. Cold inspection and encoded-receipt loading use identical
expectations. Native tests also cover rejected final publication, RNG-only Stay,
suspension/resume and Scene re-materialization. Repaired-integrity corrupt percent,
version, reserved fields and branch destinations refuse during inspection.

ARM release and exact Debug stack checks retain their existing ceilings. These
checks do not establish a full-thread peak or hardware timing. The unchanged combat
source encodes all three probability nodes. The subsequent installed-list connection
now produces the complete private combat egg and passes native inspection/retained
loading. Public terminal export/discovery remain closed pending full-game
qualification; no combat hardware result is claimed. See [[Combat_Hardware_Readiness_Audit]].

## Ordered group continuations: RSP1 v10 (API152)

The v6 tail-Stay restriction above remains the rule for older wire revisions.
Revision 10 keeps the same header and node layout. Kind 10's true/next edge may
now name any supported forward successor, including another sequential group,
actions, decisions and explicit State terminals. All ordinary structural,
ownership, path-cost and whole-chain event limits still apply.

The mixed dispatcher retains the caller's root, successor and eight target
capture slots in one bounded workspace record. The original event, including its
typed payload identity, travels with the group barrier. Each member and its
causal descendants run before that barrier selects the next member. After the
last member, the dispatcher resumes the saved response without replaying its
prefix, reselecting its handler, or charging an additional external delivery.
Nested group execution remains rejected. A sequential group replaces the saved
continuation only after the prior one has resumed.

The caller's final destination observes all settled tentative changes and retains
explicit self-transition behavior. No group boundary publishes changes. Whole-root
abort discards both the member work and the resumed caller work. Checked-cell
proofs are not retained as permission to move after a group; recheck the destination.

The continuation record is 48 bytes of fixed dispatch workspace, not an allocation
per actor or per frame. Each retained response-program view also gains a pointer
and resume flag (8 bytes on Cortex-M33); existing sizeof-based Scene plans account
for this. No heap, thread, peripheral or power-policy change is added.

## Checked destinations: RSP1 v15 (2026-11-30)

API165 connects public checked-value source lowering, preview and package export
to this transport. See [[Checked_Destination_Values_Plan]] for source semantics,
worker qualification and remaining hardware/publication limits. Existing RSP1
revisions retain their semantics and encoding. RSB1 envelopes are unchanged.

All four new kinds use an empty, unguarded, same-owner operand, State=255,
flags=0 and reserved +14=0. Slots are 0..7 and are response-local.

| Kind | Operation | +4 / +6 | +10 | +12 |
| --- | --- | --- | --- | --- |
| 19 | Check and capture | Clear / blocked successors | Terrain predicate index | Destination slot |
| 20 | Instant consume | Next / NONE | Zero | Source slot |
| 21 | Animated Move consume | Next / NONE | AMV1 descriptor index | Source slot |
| 22 | Alias/flow-output transfer | Next / NONE | Source slot | Destination slot |

Native admission proves that the clear branch dominates every alias and consumer,
that no executed path defines a slot twice, and that a move cannot consume a
permission twice. Mutually exclusive predecessors may bind one join slot. Alias
operations share the original identity; they do not create another permission.
Consumption invalidates all outstanding checked destinations conservatively.
Group continuations and input.apply do not carry checked permission onward.
Capture costs one decision; either movement costs one action. Existing node,
action, decision and whole-chain limits remain mandatory.

Capture records the activation, terrain-turn token, predicate, resolved actor,
origin and exact cell. Facing is resolved once. A later Facing change does not
redirect consumption. Dependency-bearing world writes invalidate the capture,
including a write that restores the old value. Actor-aware checks depend on actor
positions and solidity; terrain-only checks do not acquire unrelated actor
dependencies. Defensive consumption validates origin, identity, resident terrain,
occupancy/corners and current writer permission without resolving Facing again.
No new flash read is submitted by capture or consumption.

Instant movement writes through the existing prospective world journal. Animated
consumption enters the existing movement transaction with the captured endpoint:
logical destination reservation, per-actor Busy state, visual timeline and final
Display receipt/arrival semantics remain unchanged. A failed action or terminal
cannot publish the staged coordinates or new flight. Shared-instance execution
uses the actual instance's query mapping and owner; AMV1 references retain their
installed per-instance association.

One optional `ps_response_captures_t` workspace is allocated in the Scene arena
when its bundle contains v15: 284 bytes on Cortex-M33, shared by sequential
receivers. It is reset for each response/continuation; no capture survives an
event, wait or group boundary. Each response view gains two pointers (8 bytes on
Cortex-M33). The common bundle planner accounts for both changes in inspection,
runtime loading and receipts. Receipt compatibility is revision 27; incompatible
installed receipts require explicit reinstall, with no automatic revalidation.

Regression coverage includes real RSP1 admission/execution against resident
terrain and the world journal: check-facing/turn/instant move, the same sequence
with Animated Move, aliases, blocked branches, write-and-restore invalidation,
other-actor invalidation, absent writer permission, and terminal failure after
either movement. Encoder tests cover both consumers and malformed bindings;
bundle tests cover optional shared storage and exact capacity boundaries.
This is native software qualification; browser qualification is recorded in the
checked-destination plan. Physical hardware qualification remains pending.
