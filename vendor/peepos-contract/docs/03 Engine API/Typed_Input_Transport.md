# Installed typed recipient and argument transport

Status: 2026-11-10. Private transport, bounded native execution and rollback
and authored response-node lowering are connected. Public combat export and
hardware qualification remain unavailable.

This extends [[Response_Program_Transport]] for the source semantics in
[[Targeted_Inputs_Contract]]. Damage remains an authored receiver write. TIP1 does
not add a special health/damage operation, change event order or authorize writes.

## Connected in this increment

`typed_input_wire.compile_source` consumes validated participating source and exact
compiled machine, event, behavior and instance orders. It preserves separate
signature/send authored paths and canonical sorted argument names. It supports
ordinary-to-machine, ordinary-to-instance and shared-behavior-to-bound-Target
literal sends. Each sending instance has its own explicit Target machine/signature
binding; duplicating a behavior does not merge its recipients or state.

The compiler returns immutable bytes and association metadata without editing the
project. Missing recipients, arguments and Target bindings are diagnosed at the
authored send. Selected-target operand compilation is described below; installed
response lowering and typed callable nodes remain refused until their capture and
call-site associations are connected. This is a private helper;
public editing, discovery and export support do not change.

Native admission checks exact definition/instance membership, named input events,
signature ownership, argument types/counts, reserved fields and complete per-instance
Target bindings. It accepts only canonical booleans (0 or 1) and signed int32 values.
The resolver selects one admitted recipient/event/signature and borrows its immutable
literal bytes. It does not enqueue an event, select a handler or apply an argument.
Refused resolution/argument reads leave caller output unchanged. Admission clears
its output on refusal. Source bytes and exact tables must remain stationary and
outlive every borrowed view; callers provide disjoint output storage.

## Authored response lowering

The private `build_terminal_inspection_egg` path now preserves typed source through
participation and authoring projection, then associates each authored `send_input`
and `input.apply` node with the exact compiled route, signature and argument slot.
`installed_typed.py` emits RSP1 v4 plus TIP1 in the retained RSB1 v2 suffix. It never
adds payload-free forwarding events for typed delivery. Shared apply operands use
an owner-validated SET placeholder; the v4 node carries the actual set/add/subtract
operation. Ordinary apply operands retain the declared variable owner and range.

The Python mixed-event proof follows the real typed recipients, including each
instance's bound Target. Typed sends count toward the eight-action path limit even
though their legacy operand route is empty. Native admission independently checks
the same full-chain bound; its retained queue budget cannot be replaced by an
optimistic compiler claim. Missing node/payload associations fail at authored paths.

This is an installed qualification connection, not a public export grant. The
normal preview projection remains unchanged. Source and canonical dungeon files
are not rewritten, and untyped RSP1/RSB1 bytes retain the previous formats.

## TIP1 revision 1

All integers are little-endian. No pointers are serialized. Header size is 24 bytes:
magic `TIP1`, u16 revision=1, u16 header=24, u32 total bytes, u16 signature count,
u16 send count, u16 binding count, u16 reserved=0, u32 semantics=1.

Records follow in signature, send, binding order with no trailing bytes:

| Record | Layout | Bytes |
| --- | --- | --- |
| Signature | u16 domain, owner, event; u8 argument count, reserved; eight u8 types | 16 |
| Send | u16 sender domain, sender owner, recipient kind, recipient index, signature index, argument count; u32 reserved; eight i32 values | 48 |
| Target binding | u16 send index, sending instance, ordinary recipient machine, signature index | 8 |

Domain 0 means ordinary machine; 1 means shared behavior definition. Recipient kind
0 means ordinary machine, 1 means behavior instance, 2 means the sending instance's
bound Target. Kind 2 requires shared sender and 65535 in the send recipient/signature
fields; each binding supplies the actual ordinary recipient and signature. Fixed
sends currently require an ordinary sender. Signature event identities belong to
the corresponding compiled Scene or behavior event table.

Argument types: 1=int32, 2=boolean. Unused type/value slots and reserved fields are
zero. Limits: 1..128 signatures, at most 16 per owner, 0..128 sends, 0..256 bindings,
0..8 arguments per signature. Native membership checks additionally bound behavior
and instance tables to 128 and 256 respectively; existing graph admission may impose
stricter limits. These are format ceilings, not a claim that every maximum-sized
combination fits a device Scene or event budget.

Argument names are kept in compiler association metadata, not duplicated in each
wire send. All calls sharing a signature use its same canonical argument order.
Wrong types, missing/extra names and unsupported dynamic expressions are refused.

## TIP1 revision 2: selected-recipient operands

Private `typed_input_wire.compile_source(..., targets=compiled_gqt)` now associates
ordinary response target/send nodes with the exact GQT1 query paths and candidate
instance/behavior order. It checks that every selected send is dominated by Found
on every incoming path. Missing, reordered or mismatched query associations and
unknown target identities fail at authored node paths. No source is rewritten.

TIP1 v2 retains the v1 header and record sizes. New recipient kind 3 uses the send's
recipient field for a GQT1 query index (0..127) and signature=65535. Its binding
records mean `(send, candidate instance, candidate behavior, signature)`. There
must be 1..8 distinct candidates; each signature belongs to that exact behavior,
and all candidates accept the same positional primitive types/count. Numeric event
IDs may differ between behavior definitions. Literals remain immutable and typed.
Bindings are alternatives, never broadcast recipients or priority order.

Only envelopes containing kind 3 use revision 2; old sources remain byte-identical
revision 1. Native admission rejects v1 selected records, v2 without selected
records, duplicate candidates, invalid identities/signatures and noncanonical
payloads. This operand increment refuses a selected SEND whose group is empty:
the query itself still supports an empty group/No target, but no receiver signature
can be established for that send. This private restriction is reported explicitly;
it does not remove the authoring/preview ability to save an empty group.

`PS_GroupTarget_AssociateSend` requires both views to have been admitted against
the same materialized instance table and checks exact membership, including
currently ineligible and offscreen members. No initial-position pruning is allowed.
`PS_TypedInputs_Alternatives` / `Alternative` enumerate possible recipients for
admission; the production mixed-cost lookup takes their maximum descendant cost,
not their sum, and refuses an unresolved candidate. Repeated authored sends still
retain their multiplicity through the existing response cost calculation.

`PS_TypedInputs_Resolve` refuses selected sends. `ResolveSelected` accepts an
explicit captured instance and checks that it is a candidate of this send and that
the sender is the declared ordinary owner. It does not reread position, facing or
eligibility. No target, foreign candidates and wrong owners leave output unchanged.
It returns the concrete instance/event/signature plus immutable literal references;
`Receive` can expose those arguments through the existing receiver input view.
None of these calls enqueues, writes a bank or creates a special damage operation.

**Execution boundary:** RSP1 v4 still rejects selected sends. RSP1 v5 now supplies
executable query/capture/send nodes, Found dominance, selected FIFO delivery and
whole-root rollback. RSB1 v3 carries GQT1 through retained Scene preparation and
encoded receipt reload. See [[Response_Program_Transport]] and
[[Group_Target_Query_Transport]]. The full combat compiler, public readiness and
hardware qualification remain separate milestones. A candidate list alone never
authorizes choosing an arbitrary recipient.

Qualification: public-source save/reopen and preview selection; malformed v2
records and candidate types; exact GQT1 association; native staged selection,
movement after capture and payload/receiver-view identity; production mixed-cost
maximum and unresolved-candidate refusal. The existing installed typed FIFO/owner/
rollback harness also explicitly refuses a structurally valid selected TIP whose
RSP has no capture connection. Previous fixed/bound Target execution, installed
receipts and canonical dungeon inspection remain regression tests.

Target-only compilation passes for the three edited native units with warnings as
errors. At Cortex-M33 Debug settings the routing verifier's individual frame remains
320 bytes; its mixed-cost lookup changes from 80 to 104 bytes. This is not a complete
thread-stack or hardware timing measurement. That earlier operand milestone did not change retained storage. The v5 execution
connection now includes query views/scratch in the Scene planner and receipts.

## Response bundle and retained storage

RSB1 revision 1 remains byte-identical for untyped programs. Revision 2 uses a
32-byte header: its original fields retain their meaning, offset 24 contains the
u32 TIP1 byte count and offset 28 is reserved zero. Behavior length entries begin
at offset 32; Scene/behavior RSP1 records follow, then exactly one TIP1 suffix.
An envelope still requires at least one nonempty response program.

`PS_ResponseBundle_Plan` includes the existing Scene/behavior response views.
The typed bytes are part of the already-retained graph prefix; loading borrows that
suffix through `ps_im_responses_t.typed`, without a second payload allocation.
Materialization validates it against exact materialized recipient tables. Bad typed
identity data clears allocated views and output. Exact/short capacity and alignment
rules are unchanged. There is no separate typed receipt authorization yet.

`PS_InstanceMetadata_VerifyResponseRouting` now associates each RSP1 v4 typed
node with its exact TIP1 sender or receiver signature. It proves descendants through
each instance's actual bound Target, including ordinary receivers, before setting
execution bounds. Typed cycles, insufficient queue/work claims, wrong sender/input
identities, missing response views and legacy payload-free sends/bridges into typed
inputs are refused. Structural bundle admission alone remains insufficient.

`PS_InstanceScene_BindResponses` retains a small borrowed typed view in its normal
controls. The existing sizeof-based Scene planner includes that control and the
expanded response views; no extra argument pool is allocated. Retirement clears
all borrowed controls. Queue records carry a send-index marker and the resolved
recipient, not pointers to temporary arguments. Literal bytes remain in the immutable
Scene prefix through the entire transaction. The core event record stays 16 bytes
on Cortex-M33: the marker occupies its previously unused padding byte.

## RSP1 revision 4 execution

The 24-byte header, program rows and 16-byte node rows retain their layout. New
node kinds use the last three u16 fields, which remain reserved zero for old kinds:

| Kind | Operand | offset 10 | offset 12 | offset 14 |
| --- | --- | --- | --- | --- |
| 6: typed send | Empty route belonging to the sender | TIP1 send index | 0 | 0 |
| 7: input.apply | One owner-validated ASSIGN or world SET operand | TIP1 receiver signature | argument slot | 1=set, 2=add, 3=subtract |

Both have one forward next edge, no false edge or State destination, and count as
one action. The terminal still controls State changes. The private
`response_program_wire.bind_typed` helper associates already lowered nodes and
preserves their authored paths; native admission independently validates the role,
type, owner, signature and limits. The installed source adapter calls this helper;
public export remains disabled until the remaining combat facilities are connected.
Revisions 1..3 reject both new kinds; standalone qualification refuses revision 4
because it lacks the typed recipient tables needed to prove the chain.

The mixed FIFO resolves a send to one recipient, then runs it after the sender's
remaining actions and terminal. Two sending instances may share a definition but
resolve different bound Targets. A receiver gets a temporary input view; the shared
response definition is never modified. No synchronous delivery or nested dispatch
is introduced. Untyped external inputs cannot impersonate typed deliveries.

`input.apply` writes only through the receiving machine's existing variable or
world-property permissions. Boolean arguments permit set only. Integer set/add/
subtract reject overflow and values outside the destination range; they do not
silently clamp. A mismatched type, signature, argument, owner, stale activation or
suspended recipient rejects execution. Health/damage still has no special API.

Ordinary variables/States, independent instance States, world writes and pending
effects remain private to the existing whole-chain owner. A later receiver failure,
queue exhaustion, stale publication or refused output discards the entire candidate.
Nothing is published merely because an earlier receiver finished successfully.

## Remaining execution connections

Before enabling the full installed combat package:

1. Connect ordered group execution and callable argument specialization; the
   connected subset carries immutable literals, explicit bound Targets and
   ordinary response-local selected recipients.
2. Complete other combat response primitives and list-menu presentation.
3. Qualify the complete combat package, then public readiness/export and hardware.
   Inspection, encoded receipt reload and runtime preparation now pass for the
   authored fixed-recipient, bound-Target and selected-recipient subsets.

No sends are lowered to legacy untyped events as a fallback. Existing packages and
the canonical dungeon retain their prior behavior.

## Verification boundary

`typed_source_fixture.py` constructs sources through public commands from an empty
project, saves/reopens them, and compiles complete eggs without patching binary
tables. Native installed tests use actual inspection, retained Scene preparation,
encoded receipt reload and the host input/dispatch path. They verify ordinary and
instance sends, per-instance Target replies, Boolean properties, Health subtraction,
terminal-before-recipient ordering, late variable range/arithmetic overflow rollback,
receipt-budget refusal and retirement. Display/Storage are host test ports; this
is not device timing or hardware qualification.

Additional focused tests construct ordinary/shared sources through public authoring operations,
check save/reopen and unchanged source bytes, then compare private encoding with
native admission/resolution. Native tests cover separate Target bindings, integer
extremes, boolean validation, unaligned bytes, malformed/truncated records, missing
and duplicate bindings, failed output preservation and retained bundle budgets.
Native execution tests load retained RSB1 views, bind two independent instances,
and dispatch their typed sends to an ordinary health owner. They cover boolean
world writes, integer set/add/subtract, strict range/overflow, sender/receiver
association, missing payloads/views, ownership, suspended recipients, typed cycles,
queue limits, late-receiver failure, stale/cancelled publication and complete-chain
rollback. Borrowed source bytes remain unchanged and retirement clears the views.
Existing installed response/receipt, checked movement, camera, restart and room-loop
regressions remain green. Cortex-M33 compilation and the exact Debug stack regression
pass. These are software checks, not physical display timing, STOP2 evidence or a
flashable combat egg.

`selected_source_fixture.py` extends installed coverage to response-local target
capture, exact selected recipient delivery after queued movement, No target,
ambiguity and late receiver failure with whole-chain rollback. Native inspection
also rejects malformed capture/query/signature associations with valid container
integrity. Receipt reload retains the same admitted bytes and storage budget.
