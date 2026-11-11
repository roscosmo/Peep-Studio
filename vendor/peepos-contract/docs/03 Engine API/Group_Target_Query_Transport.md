# Moving-group target query operands

Status: 2026-11-10. Private installed selected-response qualification; full combat export
and hardware qualification remain pending. Related: [[Combat_Device_Integration]],
[[Typed_Input_Transport]], [[Response_Program_Transport]].

## Purpose and boundary

An authored ordinary response can query the cell ahead of an actor against an
explicit gameplay group. The result identifies one behavior instance, no instance,
or an ambiguous query which rejects the root transaction. Moving enemies and
Boolean eligibility are evaluated from the existing tentative world/instance
journals. Camera position, visibility and distance do not filter membership.

`group_target_wire.compile_source(scene, world, table)` compiles target nodes using
the exact admitted world bindings and instance order. It preserves source paths
and response-local target IDs alongside the bytes. It does not rewrite source,
create relay events, send damage, dispatch group turns or change public discovery.
The private terminal egg compiler now connects these operands to RSP1 v5
response nodes and an RSB1 v3 suffix. Public combat export remains disabled.

`PS_GroupTarget_Admit` validates the bytes against the enclosing admitted map,
world binding table, materialized instance table and world-grid dimensions.
`PS_GroupTarget_Select` adapts them to the existing journal-backed cell selector.
It returns an instance index or UINT32_MAX for no target. Its caller must capture
that identity in the current response and eventually enqueue it with typed input;
selection must not be repeated when that queued input is delivered.

The private TIP1 v2 compiler now accepts this exact query association and checks
source-level Found dominance. Native candidate-set association and captured
recipient/payload resolution are connected; the mixed-cost lookup evaluates every
possible recipient. See [[Typed_Input_Transport]] for the transport and limits.

Executable query nodes now capture one identity per response-local slot. Only a
Found-dominated selected SEND can enqueue it. The existing FIFO delivers that
identity after the sender finishes, without repeating the spatial query. Native
admission proves costs across every possible recipient before execution.

RSB1 v3 retains query bytes in the immutable Scene prefix. Shared inspection and
runtime preparation admit exact map/grid/binding/instance identities before
routing qualification. Scene controls retain the admitted view plus 128 bytes of
disposable selection scratch; the existing sizeof-based storage planner includes
these and the expanded response views. Encoded launch receipt reload recomputes
and checks the same budgets. No serialized pointers or heap allocation are added.
The active world-chain callback is borrowed only during synchronous staging and
cleared before returning, including output-pending and failure paths. Retirement
clears retained views. Captures themselves are local to one response invocation.

Ordered group turns, aggregation and remaining full combat connections are separate
work. No new firmware/egg hardware test is requested here.

## GQT1 revision 1

All integers are little endian. Input may be unaligned. Exact contiguous layout,
reserved zeros and complete consumption are required; trailing bytes are refused.

| Record | Layout |
| --- | --- |
| Header, 24 bytes | magic GQT1; uint16 version=1; uint16 header=24; uint32 total bytes, query count, member count, reserved=0 |
| Query, 32 bytes | eight uint32: actor X binding, actor Y binding, facing binding, cell width, cell height, first member, member count, reserved=0 |
| Member, 32 bytes | eight uint32: X binding, Y binding, instance, behavior, reserved=0, direction mask=15, eligibility binding or UINT32_MAX, expected Boolean |

The member policy stride deliberately matches the existing cell selector's
policy reader. The reserved input/event field remains zero: these queries select
identities and do not define interaction inputs or approach restrictions.

Bounds: at most 128 queries, at most eight members per query, at most 1024 total
member rows. Spans are contiguous in query order. Empty groups and an empty query
table are valid. IDs and coordinate bindings are uint32 below UINT32_MAX. Grid
spacing is positive int32. It is the authored world grid, not necessarily the
visual tile dimensions. The caller supplies that admitted grid to native admission.
Facing uses the existing named-cardinal representation (Left, Right, Up, Down);
a runtime value outside its four admitted values rejects evaluation.

## Identity and execution rules

- Actor X/Y must belong to the same map entity; facing is an integer property of
  that entity. Member X/Y must match that member's materialized instance entity
  and behavior. Duplicate instance/entity membership is refused.
- Eligibility, when present, is a Boolean Self property bound into the member's
  behavior. Both true and false expectations are supported. Missing eligibility
  is encoded with UINT32_MAX and expected zero. No new write permission is granted.
- Moving and initially overlapping members are permitted. If two eligible members
  match the queried cell at execution, the transaction fails. Ordering never picks
  an arbitrary winner. Members outside the viewport are still considered.
- Reads observe earlier candidate position, facing and eligibility changes. They
  do not publish them. Invalid facing, coordinate overflow, failed reads, changed
  activation, stale journals or mismatched table identity refuse the query.
- Failure preserves the result output and poisons owned world/instance journals.
  The existing transaction owner must abort the complete root; no earlier writes,
  States or effects may be published. A successful no-target result is distinct
  from failure and follows the authored No target branch.
- The caller owns 128 bytes of disposable selection scratch (eight decoded rows).
  It must be disjoint from immutable source, output and journals. There is no heap,
  peripheral access, flash read, event queue change or retained scratch pointer.
  Source, tables and bindings remain immutable through all borrowers.

This leaves the old stationary interaction admission unchanged. Combat queries do
not weaken approach-side, interaction eligibility or existing package validation.

## Qualification

`test_group_target_wire.py` starts with public-command map/entity/behavior source,
compiles world/instance identities, then emits GQT1 without editing the source.
Tests cover save/reopen, undo/redo, an unfinished missing-group reference that can
still be saved, precise source diagnostics, world-grid versus visual tile spacing,
canonical wire round trips and malformed/truncated/oversized records.

The C harness consumes the source compiler's map, binding and query data. Its
instance-table boundary stands in for a previously materialized table; it is not
an installed Scene load. It runs the actual world/instance journals and existing
selector, including prior staged movement/eligibility, false eligibility, offscreen
selection, no target, empty groups, ambiguity, captured identity, invalid facing,
overflow, stale activation/revisions, wrong identity and abort without live writes.
The byte buffer is deliberately unaligned. Preview selection agrees for the source
fixture. The extended harness additionally resolves a captured recipient after
moving it out of the query cell, then reads its typed payload through the native
receiver input view. It checks missing candidates, wrong query/sender/table identity
and preserves output on resolution refusal. These focused operand checks are supplemented by the installed tests below.

Previous installed typed-response/receipt and canonical dungeon regressions pass.
Cortex-M33 Debug compilation of the new adapter passes with warnings as errors.
Its own reported stack frames are 200 bytes for admission and 128 for selection;
these are individual function frames, not a whole-thread peak or stack proof.
No hardware timing, animation, STOP2 or full combat package claim follows.

## Installed selected-response qualification

`selected_source_fixture.py` constructs the source through public operations,
saves/reopens it and compiles through the private terminal entry without binary
assembly or modifying the canonical dungeon. `test_firmware_map_inspection.py`
loads these eggs through inspection, runtime preparation and encoded receipts.
It exercises Found, No target, a target moving after capture but before queued
delivery, repeated fresh captures, ambiguity and a late typed arithmetic failure.
The latter failures discard earlier world writes, State changes and receiver work.
Mismatched receipt budgets and repaired-integrity malformed RSP/GQT/TIP associations
are refused before publication. Earlier fixed/bound typed and legacy dungeon
inspection paths remain regression coverage.

RSP1 v5 admits at most eight capture slots per response, uniquely declared and
Found-dominated on every path reaching a selected send. Shared-definition queries
and typed selected sends into empty groups remain unsupported by this private
source path. A standalone empty GQT query is still valid at the operand level.
Native host ports replace hardware Storage/Display; these tests establish neither
optical timing nor STOP2. Public readiness/export is unchanged.
