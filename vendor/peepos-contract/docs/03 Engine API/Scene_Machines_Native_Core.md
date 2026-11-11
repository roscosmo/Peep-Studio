# Scene Machines Native Transaction Core

Current public-export capacities (API 78): [[Studio_Machine_Capacities_API78]].
Original public-export integration: [[Scene_Machines_API58_Export_Handoff]].
The single-scene development subset is now exported through the normal public
builder and read by the strict model-3 parser. Historical false-capability
statements below describe earlier increments, not the current service.

Status: native-tested Engine and internal Platform host, not production-qualified
package support. API 55 machine runtime/export capabilities remain false. The shared
object snapshot resolver supports multiple active states; its existing single-state
API remains compatible. Sections below record successive increments; the final
section describes the current integration boundary. Installed activation and
the Runtime/STOP2 service loop select this host for model-3 packages. Internal
installer validation admits the single-scene subset; public export remains blocked.

## General Model

`ps_scene_machines.h/.c` accepts immutable numeric descriptors. There are no Input,
Hunger, Feed, or virtual-pet branches in the executor. Those are authored test data.
Machines have independent active states and state-activation counters. A named
event addresses a receiver; it never directly sets the receiver's state.

The core validates state partitions, variable writers, effect-reference owners,
route targets, guards, weights, timer recipients, and conservative send-graph
acyclicity. The first matching guarded route wins in descriptor order. Weighted
remainder consumes the event without re-entry; explicit self-transition re-enters.
Seeded xorshift32 and unbiased percentage mapping match API 55 preview.

## Transaction Boundary

### Current Installed Boundary (2026-09-23)

`PS_MachineDispatch_Step` now stages the entire bounded FIFO chain in its fixed
workspace bank. The low-level Stage/Commit APIs below still execute one receiver,
but those commits are private. Only the final display and accumulated ordered cues
are admitted and published. Later receiver failure discards all earlier private
work. This supersedes earlier per-receiver publication descriptions in this log.
The shared preview follows the same boundary and marks discarded trace records
`rolled_back`; capabilities advertise `transaction_boundary=external_event_chain`
and `maximum_chain_audio_cues=8`. Public runtime/export remain false.

The root/expired timer is consumed without implicit retry. Unhandled receivers
are not failures. Chain state, timers, variables, PRNG and objects roll back on
staging, schedule, effect-capacity or admission failure. Audio remains bounded by
the existing eight-cue batch; explicit render requests accumulate across receivers.
Final unchanged presentation still uses the retained-display path. The owner
performs at most 64 receiver steps per call; no new heap, peripheral access,
clock policy or worker is introduced. Timing under maximum fanout needs target
measurement; native execution is not evidence of physical latency or current.

Debug build RAM is 709200 bytes (77232 bytes free), SRAM4 remains 15480 bytes.
The private bank/effect accumulator adds 1696 linked bytes. Native tests exercise
one publication, read-after-write guards, ordered cross-receiver cues, late failure,
PRNG/timer/object rollback, effect overflow, consumed expiry and retained playback.
Selectors and the GUI-sprite pet fixture are separate work, not implemented here.

### Low-Level Receiver Primitive

The owning caller serializes access and keeps descriptors immutable and alive.
Post starts an external event chain only when the internal queue is empty. Stage
consumes one event and prepares candidate variables, states, timers, PRNG state,
queued sends, and ordered opaque effect references. Later receivers see committed
sender writes. They do not execute recursively inside a sender transaction.

The future adapter must admit composed presentation and effects before Commit.
Abort discards candidate changes, sends, and PRNG advancement without retrying the
consumed event. Previously committed queued messages remain. Effects are returned
only by successful Commit; their references are not proof of rendering or audio.
Revision and scene-activation checks reject stale candidates and timer tokens.
Callers must check return status before consuming an effects output.

Relative time advances explicitly. NextDeadline returns the nearest armed timer;
there is no polling thread or hardware timer in this core. Start preserves an
active deadline, Restart replaces its generation, and Cancel disarms it. Only the
transitioning machine's state timers rearm/cancel. Pause prevents relative time
advancement. A timer expiry is one-shot even if its receiver ignores or rejects it.
Calendar transport and shell-delivery deferral remain adapter responsibilities.

## Bounds and Storage

Current ARM measurements: [[Studio_Machine_Capacities_API78]].
RAM representation: [[Scene_Machines_RAM_Compaction]] (2026-09-25). Decoded routes borrow indexed
immutable package bytes; the older inline descriptor measurements below are history.

Current descriptor bounds, shared with the API 78 machine profile:

- 16 machines, 64 total states, 32 variables, 96 combined events, 16 combined timers.
- 128 routes; up to 8 guards, outcomes, or actions per corresponding list.
- 32 opaque effect catalog entries; up to 8 effects in one transaction.
- Queue capacity 32; at most 64 consumed/reserved events per settled chain.
- Relative timer delays 10 ms through 24 hours, matching the current authoring range.

Original inline storage: native x64 measurements were bank 824 bytes, stage 856 bytes,
descriptor 10,832 bytes. These are not MCU RAM or stack measurements. Keep large
descriptor/stage storage out of owner stacks; placement and target budget must be
established during integration. The descriptor has since been compacted without
changing execution semantics; use the linked current measurement note above.

## Verification and Remaining Work

`test_firmware_scene_machines.py` compiles the real C core with warnings as errors.
It exercises addressed events, independent states/timers, ordered writes, guards,
clamped arithmetic, reset, boolean restrictions, stale work, bounded fanout,
generation exhaustion, and admission rollback. A 209-step event/time replay is
compared exactly with the public preview, including seed, states, activations and
relative timer deadline across pause/resume. The replay now uses SMG1 bytes lowered
from the real source project, decoded by C, rather than a hand-built descriptor.
Both C modules compile independently for Cortex-M33 with warnings as errors.

## Internal SMG1 Payload

Revision update: API 69 adds revision 3 for explicit periodic relative timers.
Timer record sizes are unchanged; the final byte is start-on-entry bit 0 and
periodic bit 1, with other bits zero. Revision 3 requires a periodic timer and
allows zero to eight flowcharts. Old revision-1/2 interpretation and output
remain unchanged. See [[Studio_Periodic_Timers_API69]] for the current authoring
and export boundary; the original bring-up description below is historical.

`machine_wire.compile_machine_logic` lowers a validated source scene into a
compact logic payload. `PS_SceneMachines_Decode` reads it into unpublished,
caller-owned fixed storage and runs the same semantic validator as direct Init.
There are no casts from wire bytes to native structs, alignment assumptions,
heap allocations, or large automatic descriptor copies. Failure clears the
candidate; callers must never decode over an active descriptor.

This is NOT an installable egg or a new admitted state-graph chunk. Existing
compiler and firmware egg admission are unchanged. Public build and development
egg encoding still reject machine scenes. No service/API capability changes.

All fields are little-endian, with no native padding:

| Record | Layout |
|---|---|
| Header, 24 bytes | `SMG1`, u16 version=1, u16 header=24, u32 total bytes, u32 seed, seven u8 counts (machines/states/variables/events/timers/routes/effects), u8 zero |
| Index arrays | u8 initial states, state owners, event recipients, effect owners, each count-sized |
| Variable, 14 bytes | i32 initial/minimum/maximum, u8 writer, u8 boolean |
| Timer, 16 bytes | u32 delay ms, u64 eligible states, u8 machine/event/state-scoped/start-on-entry |
| Route, 16 bytes | u8 machine/event/guard-count/outcome-count/weighted, three zero bytes, u64 source states |
| Guard, 6 bytes | u8 variable/compare, i32 value |
| Outcome, 4 bytes | u8 weight/target-state/action-count, u8 zero |
| Action, 8 bytes | u8 operation/target/event, u8 zero, i32 value |

Routes contain their guards then outcomes; each outcome contains its actions.
NONE=255 and addressed named-event recipient=254 match the core. Numeric opcodes
are those in `ps_scene_machines.h`; non-SEND event operands and RESET-or-later
value operands must be zero. Exact length, reserved fields, counts, references,
ownership, weights and send cycles are validated before execution.

The lowering result also carries stable machine/state/event IDs, scope-qualified
variable IDs, and an ordered effect catalog for the forthcoming adapter. These
are not serialized by SMG1: the payload alone cannot preserve package variables,
render objects, dispatch audio, or map physical input. Source presentation remains
in the scene for later composition. Calendar bindings, scene exits and shell
actions are explicitly rejected by this internal lowerer until their lifecycle
adapters exist; they are never silently dropped or encoded as no-ops.

Automated coverage includes every truncated prefix with repaired length,
oversized counts, corrupted references, reserved bytes, trailing data, signed
variable bounds, action/guard lowering, opaque effect ordering, and explicit
rejection of unintegrated shell actions.

## Presentation Transaction Adapter

`ps_machine_presentation.h/.c` connects the machine core to the existing decoded
object bank. No game-specific states or inputs are built into it. Its immutable
descriptor supplies a primary machine, per-object X/Y/frame/visibility writers,
and an effect catalog referencing existing object operations or SFX cue IDs.
Every state override and referenced object operation must match its declared
property writer. Cue references must be within the caller's validated catalog.
The primary machine is only a compatibility state label, not execution priority.

`PS_SceneObjects_SnapshotStates` starts with the same defaults, live values and
scene animation phase as the existing resolver, then composes all selected state
overrides. Distinct properties of one object can have different machine owners.
Duplicate states or overlapping property masks fail without altering the output;
machine iteration order does not choose a winner. The legacy Snapshot function
calls this resolver with its single state. Existing object/state/animation limits
are unchanged: the adapter currently inherits the object bank's eight-state limit,
not the logic core's larger 64-state ceiling.

Init prepares an unpublished bank; initial combined presentation still requires
caller admission. Stage consumes one receiver event and stages object operations,
all active states, ordered SFX references and render requests. SnapshotStage lets
the integrating caller admit the resulting combined display. Commit runs both
existing logic and object commit checks against private caller-owned storage and
only then publishes the complete bank and effects. Abort, stale work and either
commit failure cannot publish half a transaction or release cues. A consumed
event is not automatically retried, consistent with the core contract.

Use the adapter's Advance/Pause functions to move both clocks atomically. Calling
the underlying core's time functions alone would desynchronize the banks and is
not supported. State transitions and persistent object edits do not restart
animation. Scene replacement, calendar time and package-value retention still
require the lifecycle adapter.

Native measurements: bank 1,072 bytes; transaction workspace 2,232 bytes. These
are host measurements, not target allocation commitments. The workspace must be
caller-owned, not placed on an owner stack. Cortex-M33 `-Os` compile reports a
largest direct adapter frame of 64 bytes and a 520-byte multi-state snapshot frame.
These are per-function compiler reports, not total stack high-water evidence.

`test_firmware_machine_presentation.py` exercises the real decoded object data,
machine core and object runtime together. Coverage includes independent overrides,
ordered persistent moves beneath overrides, animation phase through transitions
and pause/resume, ordered cues, writer conflicts, invalid cues, permutation
invariance, stale/double commit, admission rejection and either-bank exhaustion.
It proves effective snapshot values and released references, not pixels, audible
playback, display schedule admission or power consumption.

## Combined Scene Loading and Dispatch

`machine_scene.compile_machine_scene` now emits the SMG1 logic, MPR1 presentation
metadata, existing OBJ2/OCT2 object data and shared string/asset/animation sections
together. It reuses the real object compiler and preserves the object-only
subsequence of the ordered effect catalog. There are no synthetic preview timer
handlers in the native payload. Sprite and animation chunk indices are explicit
parent-container inputs; returned sprite bytes still need normal parent admission.

MPR1 is little-endian with a 24-byte header:

The list below describes revision 1. Revision 12 extends each object writer row
to five bytes (X/Y/frame/visibility/inversion), keeping revision 11's remaining
tables and 12-byte footer. It permits a zero high retention byte. Older revisions
decode the fifth writer as NONE. See [[Studio_Object_Inversion_API80]].

- Magic `MPR1`, u16 version=1, u16 header=24, u32 exact section size.
- Eight u8 fields: primary machine, object count, effect count, input count,
  variable count, package-variable count, zero, zero.
- u16 cue count and u16 zero.
- Four u8 property writers per object (X/Y/frame/visibility).
- One u16 kind/u16 reference per effect (object operation=1, SFX cue=2, render=3).
- Four u8 fields per input: logical source, event kind, machine, event index.
  Source/event codes reuse the existing graph input codes, not hardware GPIOs.
- One u8 scope/u8 zero/u16 package slot per variable. Scene scope=0 requires
  slot=65535; package scope=1 requires a unique contiguous package declaration slot.

`PS_MachineScene_Load` decodes these sections together, validates count agreement,
all writer/effect links, input recipients, timer/input exclusivity and scope slots.
Every non-named event must have an input or timer source. Duplicate physical-input
bindings are rejected, not dispatched according to accidental table order. The
caller supplies the cue count from its already validated shared audio catalog;
the MPR1 declaration must match it. Failed decoding clears unpublished storage.
Successful descriptors contain self-pointers and borrowed immutable spans: keep
them at stable addresses and retain the package bytes for their full lifetime.

`PS_MachineScene_Start` creates unpublished runtime banks. A fresh scene resets
scene values, machine states, animations and relative timers. A source from the
same package-session token may supply package values by slot, with identical
type/range/initial declarations. A different package token or reused source scene
activation is rejected. NULL source intentionally starts initial package values.
The parent must establish stable package-slot identities across scenes and issue
non-reused activation tokens; these identifiers are not inferred from RAM pointers.

`PS_MachineScene_Input` maps logical source/event kind to the compiled recipient
and posts one external event. The caller drains the bounded chain using the
presentation adapter, admits each combined candidate, then commits it. Relative
timers use the same core nearest-deadline/token APIs; no polling loop, new timer
thread, or hardware call is introduced by this loader.

`test_firmware_machine_scene.py` performs a 67-step public-preview comparison
through source compilation, binary decoding, logical input and timer dispatch,
and composed object snapshots. It compares random state, active states, position,
visibility and animation phase through pause/resume, including serialized object
operations. Additional native tests cover package retention between separately
loaded descriptors, scene reset, explicit package restart, stale timer/input tokens,
mismatched package declarations, malformed metadata and variable scopes. Cortex-M33
compilation passes with warnings as errors.

These scene sections alone are NOT an installable machine egg. The candidate
container path below now checks hashes and shared catalogs. Installation,
interaction/inactivity policy integration, owner dispatch, actual presentation
admission and target memory budgeting remain parent integration responsibilities.
The native replay uses virtual time and accepts candidates in its test harness;
it is not evidence of display schedule capacity, audible playback or STOP2.

## Combined Waiting Schedules

`PS_ObjectWaiting_BuildStates` accepts the complete active state set and composes
it at every step of the existing bounded animation schedule. The original
`PS_ObjectWaiting_Build` delegates with the single bank state, retaining existing
package behavior. No persistent buffers, schedule fields or hardware ownership
change. Runtime must rebuild on any machine state or object change and must still
obtain real display admission before committing a candidate.

Native tests compare scheduled render models against live multi-state snapshots
at partial intervals, frame boundaries and repeated wraps. They cover both staged
and committed transitions, independent position/visibility overrides, state-order
invariance, pause/resume phase preservation, duplicate/conflicting state rejection,
and another machine masking/hiding animations to produce a static HOLD schedule.
Compilation leaves the source bank unchanged. Existing schedule pixel comparisons
and capacity rejection tests also pass.

The combined targeted run passes 18 tests (machine presentation, scene loading,
object waiting and object runtime). Cortex-M33 compilation reports an 80-byte
direct BuildStates frame; its snapshot callee retains a 520-byte direct frame.
These are compiler reports, not measured full-call-chain stack high-water marks.
No hardware execution, current measurement or installable machine egg is claimed.

## Candidate Machine Containers

`machine_package.build_machine_test_egg` is an internal integration encoder, not
a service command or public export path. It emits a V2 container with SCN2 execution
model 3 and three existing chunk types per scene: graph (4), objects (13), controls
(14). All scenes must use machines; mixed models are rejected. One shared string
table and the existing sprite/animation/audio encoders cover the entire package.
Only continuous interaction is accepted by this encoder; unsupported inactivity
policies are rejected rather than dropped. Calendar, shell actions, scene exits
and conditional entry graphs retain the earlier machine-core restrictions.

The internal graph envelope MGS1 is little-endian:

- 24-byte header: magic, u16 version=1, u16 header size=24, u32 exact total size,
  u32 SMG1 length, u32 MPR1 length, u16 package-slot count, u16 reserved=0.
- One u16 shared-string index per package variable in stable slot order.
- Complete SMG1 bytes followed by complete MPR1 bytes, with no trailing data.

`PS_MachinePackage_Decode` validates every scene, then returns the selected scene
(zero selects package entry). It checks package slot names and initial/type/range
declarations across scenes; writer ownership may differ between scenes. The SCN2
entry state must match the primary machine's declared entry. It reuses one
unpublished caller-owned descriptor rather than allocating one per scene.

The low-level `PS_EggStateLoader_VisitMachineCandidate` reuses the existing
serialized validation context and container/header/chunk CRC, package digest,
sprite and audio admission checks. Its visitor must validate scene semantics;
the package adapter supplies that visitor. Fully resident bytes are required.
Neither API activates a package or publishes runtime catalogs. Failure clears
candidate outputs. Successful definitions contain self-pointers and borrowed
immutable spans; callers must retain their addresses and package lease.

`test_firmware_machine_package.py` covers one/two scenes, explicit/default scene
selection, unselected-scene corruption, mixed models, entry mismatch, package
identity/declaration mismatch, container/catalog corruption, audio and cue-count
validation, and active-package isolation. Hardware HASH is replaced by a Python
SHA-256 oracle in the native harness; this does not test the HASH peripheral.
The ordinary production V2 profile still rejects these candidate eggs.

Cortex-M33 compile reports direct frames of 304 bytes for the shared container
loader, 48 for its candidate visitor entry, and 40 each for package Decode/Visit.
No persistent firmware bank was added. The candidate descriptor and comparison
workspace remain caller-owned and must not be owner-thread stack locals. Full
firmware linking, runtime memory allocation and measured stack usage remain open.

## Bounded Receiver Dispatch

`PS_MachineDispatch_Step` consumes at most one queued receiver per call. It stages
logic/object changes, composes the combined waiting schedule, requests admission
for that schedule and the complete ordered cue list, then commits both banks.
Outgoing messages become eligible only after commit. No recursive recipient calls,
new root selection, clock advance, periodic polling or implicit retry occurs here.

The caller supplies synchronous prepare/complete callbacks. Prepare reserves all
resources without publishing; it must copy data needed across owner queues rather
than retaining transient pointers. Complete follows every prepare exactly once:
NULL means cancel all reservations (including partial failed preparation), while
non-NULL supplies the committed cues and authorizes already-reserved publication.
The platform adapter must guarantee publication into those reserved resources;
physical transfer faults remain separate owner responsibilities. Callbacks must
not mutate or re-enter the runtime; same-workspace re-entry returns BUSY.

Rejected admission, schedule overflow and failed/stale commit release no cues or
new messages and preserve committed state. The rejected receiver is consumed, not
retried. Earlier committed senders are not rolled back if a later receiver fails.
The schedule carries the post-commit object content revision. Failure invalidates
its step count so it cannot be mistaken for an admitted replacement.

The owner gets control back between receiver calls. New external roots must not
overtake the current FIFO. Existing core rules require the chain to settle before
time advance or pause; integration must explicitly handle pending system requests
and must not sleep with unfinished work. This module does not itself implement
owner arbitration, quiesce, calendar delivery or scene replacement.

Native coverage injects rejected reservations, stale commits, revision exhaustion,
schedule time overflow and callback re-entry. It verifies cleanup, FIFO ordering,
rejected-child isolation, timer restart only on acceptance, no retry of consumed
expiry, and staged PRNG behavior. The 67-step compiled-scene preview replay now
uses this dispatcher and checks committed snapshots against published schedule
bases. Callbacks in these tests substitute for real display/audio admission.

The targeted run passes 34 tests; Cortex-M33 reports a 64-byte direct Step frame.
The transaction/schedule workspace is caller-owned, not a thread-stack local.
No additional static firmware allocation, CMake activation or device capability
advertisement is introduced. This is not evidence of HW6 queue reservation,
audible playback, physical drawing or low-power residency.

## HW6 Compiled-Presentation Preflight

`PS_HW6_ObjectCandidate_CheckProgram` accepts an already validated resident
package's sprite catalog and a pointer-free compiled waiting program, including
combined machine states. It routes through the existing Display owner candidate
message and real raster/packing implementation. It does not decode the package
again, acquire/release Runtime's enclosing clock claim, or change live playback.

The existing fixed candidate storage holds private copies of the package bytes,
catalog and program. Catalog spans are bounds-checked before relocation into that
copy. No extra static buffer, heap, thread or queue is added. A timeout retains
the lease until the matching Display completion; stale replies and new requests
cannot reclaim it. Caller storage is no longer borrowed after this call returns.
The existing metadata/raster reuse cache is invalidated for this path.

Probe mode 4 identifies this internal compiled-program check. Profile, graph and
schedule statuses remain NOT_RUN because those steps were supplied by the caller;
Display completion reports the actual raster/packing result. Debugger candidate
modes remain 1/2. Public install/export admission is unchanged.

This is **preflight, not resource reservation**. Success does not retain the
packed output for guaranteed publication and does not reserve any SFX queue
capacity. It must not be used alone as the dispatcher's prepare callback. The
existing legacy SFX path sends individual messages after commit; machine runtime
integration still needs all-cue reservation and guaranteed presentation handoff.

The owner harness tests an internal machine egg through decode, combined-state
schedule and real raster/packing. Animated-program coverage additionally checks
private late-completion lifetime after caller data is erased, invalid catalog
spans, queue/raster rejection, stale tokens and live scene/framebuffer isolation.
Ten candidate-owner tests and eleven machine firmware tests pass. The full HW6
Debug build succeeds (two existing unused-function warnings in owner state
machines). No machine activation is wired yet; unused entry points may be removed
by linker section collection. This is not physical display, audio or STOP2 proof,
and requires no new manual button sequence.

## Remaining Integration

### Retained Display Preparation

`PS_HW6_ObjectCandidate_ReserveProgram` uses the same real owner check but retains
the successful private program, catalog, bytes and packing workspace. Its nonzero
token is released only by `PS_HW6_ObjectCandidate_ReleaseProgram` with that exact
token. The existing candidate busy flag prevents another candidate from replacing
the workspace and prevents sleep while Runtime holds it. Runtime must release on
every transaction abort; this API is serialized and has no automatic retry.

Internal probe mode 5 identifies this path; the existing probe ABI is unchanged.
Repeated runtime service/reap calls leave a completed reservation intact. Rejected
preparation returns token zero. Timeout also returns zero and retains only the
in-flight ownership lease: its eventual completion is released, never promoted
into an abandoned reservation. Stale tokens cannot release a newer reservation.

This reserves **candidate storage**, not active DMA buffers, audio queue capacity
or publication commands. Neither reserve nor release commits a machine state,
plays a cue, or presents pixels. The combined dispatch callback remains unwired.
Existing playback still uses its original preflight path.

Ten owner tests pass with added retained-lease coverage, including machine-package
preparation, repeated service, immediate reply, raster/send failure, late success,
stale/double release and conflicting candidate requests. HW6 Debug builds with
RAM/SRAM4 usage unchanged. No hardware test or capability change is requested.

### Reserved Audio Batch Delivery

`PS_HW6_AudioBatch_Reserve/Commit/Cancel` now provides one fixed batch slot for
at most `PS_SM_LIST_MAX` cue indices. Reserve validates every cue against the
active package catalog, copies the ordered list, and counts every request as
pending so existing package-audio lifetime accounting includes unpublished work.
Runtime must settle each successful token once. Zero/old tokens, busy storage,
invalid cues, blocked/faulted audio, pending stop, counter overflow and token
exhaustion are refused. No runtime/package activation uses this API yet.

Commit publishes the stored batch and sends an Audio queue wake hint. Audio
checks that slot before its next queue receive and passes each cue through the
existing PLAY handler exactly once, without re-incrementing pending counts.
The batch, not the hint, owns the work: queue-full notification cannot lose it,
because the queued messages already wake the owner. No retry, polling timer,
additional thread, dynamic memory or individual post-commit cue send is added.
The retained `notify_status` records the actual queue result. Only serialized
Runtime calls may reserve/settle; only Audio may consume. Critical sections protect
phase changes and reservation accounting, not peripheral operations.

Shell/package stop blocks playback before cancelling unconsumed requests.
Power/ordinary owner quiesce also cancels unconsumed batch work. A stopped prepared
token remains recognizable until Runtime settles it; subsequent commit discards
it rather than replaying after resume. A consuming batch uses the existing PLAY
handler's blocked checks and stop barrier. Once handed off, each cue's ordinary
completion/voice-rejection path owns its pending-count decrement.

This reserves **delivery**, not simultaneous mixer voices or guaranteed audible
output. Existing priority/preemption and hardware-fault policy still applies.
Ordering is within a batch and successive machine batches; machine activation
must not introduce a second legacy cue producer with an independent ordering.
Installed machine catalog activation and combined display publication remain
unwired, so the dispatcher must not yet advertise a complete platform adapter.

The native harness runs the actual batch functions and existing PLAY/stop branches
with deterministic hardware/ThreadX stubs: 19 scenarios cover pre-commit silence,
ordered copied cues, queue-full and immediate wake handling, no replay, stale
tokens, abort, prepared/committed shutdown, stop during clock grant, fault
quarantine, invalid cues and exhausted counters. Source checks cover Audio service
placement and both quiesce hooks. Ten display-owner tests also pass. Full Debug
build succeeds with 32 additional ordinary-RAM bytes and unchanged SRAM4 use.
This is not audible or measured-low-power evidence; no manual fixture is needed.

### Combined Admission And Committed Publication

`PS_HW6_MachineAdmission_Init` binds the native dispatcher's prepare/complete
callbacks to the real audio batch and display reservation APIs. It reserves all
ordered cues first, then checks/retains display preparation. Rejection or stale
core commit cancels all successfully acquired tokens. Successful core commit
transfers display ownership and commits the copied audio batch. A no-cue
transaction does not reserve Audio. The adapter rejects cadence that cannot be
represented by the current display tick rate before committing state.

The Runtime host must call `PS_HW6_MachineAdmission_Ready` BEFORE consuming another
receiver. Occupied output slots mean yield to owners, not reject and consume an
otherwise valid queued child. Ready is a capacity query, not a physical-success
verdict: the host must handle publication/audio fault results before continuing.
The context is caller-owned fixed storage, initialized only when unused; package
catalogs and identities must remain stable until all published work drains.

`ReservePlayback` adds active-source, scene identity/activation, running lifecycle
and waiting-playback checks to the generic display reservation. `CommitProgram`
stores one publication request and queues a wake hint. Display inspects retained
work before its next queue receive; queue-full and duplicate hints do not lose or
replay it. It uses the existing object render and waiting-publication functions,
then publishes completion last. Runtime alone reaps the candidate lease. A
committed token cannot be released early by the abort API.

Display rechecks scene/source identity and shell/lifecycle before presenting;
stale work is discarded with a failed completion, not drawn over a new scene or
shell. `g_ps_object_publication_probe` separates request/complete, physical status
and wake-send status from the preparation probe. A failed physical transfer does
not retroactively undo committed logic or replay cues. The host must apply its
fault policy; mailbox acceptance does not prove pixels or audible output.

This is still an **active-playback adapter**, not installed machine activation.
The current render path depends on existing runtime activation and active catalog
accessors. Candidate machine eggs cannot bypass those checks. The host manager
still needs machine activation, lifecycle arbitration and package-lease draining.
Retained program data enters the existing renderer; direct reuse of preflight
packed LPBAM bytes is not implemented and is a separate optimization.

Native verification includes real machine staging/commit with combined callbacks
and substituted owner APIs, plus real display-owner queue/raster code with stubbed
panel calls. It covers partial reservation cleanup, stale core commit, ordered
post-commit publication, no-cue transactions, unsupported cadence, busy-slot
readiness, queue-full/immediate publication, shell/source staleness and panel
failure. Eleven machine tests, eleven candidate-owner tests and three audio tests
(including 19 audio scenarios) pass. Full Debug build succeeds: ordinary RAM
554512 bytes, SRAM4 15480 bytes. No hardware exercise or capability change yet.

### Playback Controller And Owner Receipts

`PS_HW6_MachinePlayback` now binds an initialized machine/object bank, a fixed
dispatcher workspace and the HW6 admission adapter. It first admits/publishes the
combined initial presentation without performing game actions. Each Service call
does one bounded unit: initial publication, consumption of an owner result, or
one queued receiver. It introduces no thread, polling timer, background loop,
heap, direct peripheral access or clock-policy change. Runtime owns the bank;
Display and Audio retain their existing hardware ownership.

The controller rejects new roots, time advancement and pause while a generated
event chain or its output is unfinished, without consuming the caller's input.
The host must retain that input and elapsed-time delta, service system requests,
and resume the chain through its owner event loop. Relative timer delivery uses
the existing exact scene/state activation and timer generation token. Pausing at
a drained boundary freezes both relative timers and animation; resuming neither
restarts those timers nor replays effects. Calendar time is not changed here.
The host still owns shell redraw, SFX discard and physical owner quiesce.

Admission now retains exact committed Display and Audio tokens until their
receipts have been consumed and both private slots are drained. Capacity alone
cannot authorize the next dispatch. Display failure, stale receipt or discarded/
failed audio batch stops further game dispatch. Failure does not undo committed
logic, replay the event or execute its queued children. A failed receiver before
commit is consumed without retry and faults this host controller; earlier
committed receivers remain committed. Diagnostics retain the bank and last
dispatch/core/adapter results. Even after failure, the host must drain outstanding
owners before releasing source storage and use the existing audio stop barrier
before changing a catalog still used by playing voices.

Audio retains a token-keyed delivery result until the next reservation. It
aggregates failures across the whole batch so a later successful cue cannot hide
an earlier failure. DELIVERED means Audio processed the commands under the
existing voice policy (including a busy/priority refusal), not that every cue was
audible or has finished playing. Stop/cancel records DISCARDED; other owner errors
record FAILED. Completion of a long sound is deliberately not a dispatch barrier.
Later playback hardware faults remain subject to the existing audio fault policy.

This follows the scene-machine execution, Runtime Logic State API, Audio and RTOS
ownership contracts. No active STATIC/REALTIME/STOP2/FLASHING mode behavior changes
are enabled by this controller. It is compiled by the normal firmware build but
is **not yet called by installed-package activation or the Runtime owner loop**.
Its binding requires the loader/render active-source contract already established;
it cannot make an unactivated model-3 candidate masquerade as a legacy graph.
Public export/device capabilities remain unchanged. Loader catalog publication,
fixed active machine storage, Runtime wake/deadline wiring and owner fault/timeout
policy integration must be completed before a hardware machine fixture is useful.

Automated coverage uses real core/dispatcher/controller/admission code with owner
substitutes, plus the separate real Audio and Display owner harnesses. The machine
container harness also decodes an actual internally built egg, starts its bank,
publishes its initial schedule and drives its authored input mappings and timer
chain through this controller, without altering the existing active legacy scene.
It covers single/multiple-scene selection, scoped variables and SFX catalogs.
Cases cover
initial publication, callback re-entry, output completion in either order, stale
receipts, a committed sender waiting before its child, no retry/rollback on failure,
timer generation rejection, pause/resume remaining time, ordered audio delivery,
discard and first-error retention. Eleven machine tests, eleven candidate-owner
tests and three audio tests (21 native audio scenarios) pass. Full Debug builds;
RAM remains 554512 bytes and SRAM4 15480 bytes in the current linked image. Unused
controller sections are linker-collected, so these totals do not include future
active machine allocations. ARM Service's own stack frame is 64 bytes, not a
worst-case call-chain high-water measurement. No on-device execution or physical
drawing/audio/low-power result is claimed and no manual timed test is requested.

Still required before advertising device support:

- Connect candidate machine containers to installed-package activation and
  catalog lifetime management; public machine export remains blocked.
- Bind the combined admission adapter to installed machine runtime activation,
  consuming asynchronous owner results before further dispatch/catalog changes.
- Runtime-owner scheduling, external-event arbitration, bounded yielding and
  calendar/shell/scene-replacement integration.
- Target memory accounting, full firmware integration build, installed-package
  and low-power evidence. Standalone ARM compilation is not hardware execution.

No manual hardware test is requested for this standalone increment.

### Transactional Machine Catalog Activation

`PS_MachinePackage_Activate` now provides an internal Runtime-owned activation
boundary through `PS_EggStateLoader_ActivateMachineCandidate`. It validates the
resident container and every machine scene before calling mandatory synchronous
admission for the selected scene. The old loader catalog remains active during
admission. Only successful admission publishes the candidate loader context,
selected scene and resident sprite/audio catalogs. Invalid packages or rejected
admission preserve the active source and loader probe; failed wrapper outputs
are cleared. Nested activation/visitation is rejected while admission is running.

The caller must drain Display and stop package Audio before replacing catalogs,
retain immutable resident bytes, and discard any unpublished runtime initialized
by rejected admission. The callback must not publish gameplay or reenter the
loader. Catalog activation does not itself install a package, publish a scene
bank, or start Runtime scheduling. The machine decoder and scene sources now
participate in the normal firmware build; installed-package and public export
capabilities remain unchanged.

The package harness exercises the real container loader, selected-scene decoder,
private scene initialization and combined presentation admission. It verifies
rejection preserves the old catalog, successful activation exposes resident
sprites/cues, recursive admission is refused, and active-source release works.
Playback owner transports remain substitutes in that harness.

It additionally compiles the actual Audio batch reservation/cancellation code
against the real active loader. This exposed a reversed cue getter success check:
the loader returns one for a valid cue, not zero. The reservation check and old
audio-test stub are corrected. The regression failed before the fix and passes
afterward: valid cues reserve, invalid cues in any batch position reject without
consuming capacity or advancing the token, and cancellation releases capacity.
This proves admission behavior, not audible playback.

Verification: eleven machine tests, eleven display candidate-owner tests and
three audio tests pass. Full Debug build succeeds with RAM 554512 bytes, ROM
913560 bytes and SRAM4 15480 bytes. Unused internal activation sections may be
linker-collected; these figures are not the future installed machine memory
budget. No hardware test or new device capability is claimed.

### Runtime External-Event Arbitration

`PS_HW6_MachineEvents` wraps the playback controller with a fixed Runtime-owned
external-input inbox, separate from the core's generated-message FIFO. It uses
the decoded scene's input recipient map; no pet-specific events or states exist
in the host. Each service call performs at most one receiver or root delivery.
Input can be retained during initial publication, generated chains and owner
work. Capacity rejection is explicit and preserves all accepted input. Callers
must handle that rejection, never silently treat it as successful delivery.

Ordering is now concrete for this internal host:

- A committed receiver's generated chain settles, including exact output
  receipts, before another external root. System controls must be serviced
  between bounded calls; this is not an internal drain loop.
- Accepted inputs retain FIFO order and their receipt-time running timestamp.
- At a settled boundary, advance to the oldest input timestamp, or the current
  running-time sample when there is no retained input. Timers due at that cutoff
  precede that input; equal timer deadlines use authored declaration order.
- A delayed expiry occurs once at the cutoff, not once per missed interval.
  Explicit restart actions therefore schedule from that cutoff without an
  implicit catch-up loop. Random choices still occur only in the receiver.
- Generated receivers run at their root's logical time. Elapsed time accrued
  during their processing remains pending until a subsequent settled boundary.

The host accepts a monotonic, sleep-reconciled elapsed-millisecond source, not
editable local time. It retains elapsed time while output is busy. Backward time,
overflow, changed activation and playback failure stop game dispatch with a
retained reason. Large elapsed deltas are consumed in bounded uint32 chunks.
The caller supplies the existing Platform owner timeout; there is no independent
hardcoded scheduling period or new firmware tuning knob.

Pause immediately closes input admission and freezes running time at the request.
Previously accepted roots, generated work and due-at-cutoff timers settle before
the controller becomes paused. Repeated pause requests do not extend the cutoff.
The Platform must then perform SFX discard and owner quiesce. Resume excludes
paused elapsed time and requests a presentation-only republish of the current
bank. It does not re-enter states, restart relative timers or replay effects.
Calendar delivery and emergency power suspension remain separate host work.

`Next` distinguishes one runnable turn, an owner receipt wait with timeout, an
awake/RTC timer deadline, idle, paused and fault. Owner notifications must wake
Runtime; the timeout is a failure boundary, not a polling interval. A timeout or
output failure does not release Display/Audio leases, clear retained input,
retry effects, or make package bytes reusable. The caller must still drain and
quiesce owners before releasing storage, and must keep system controls available
after a game fault.

The real-container harness now runs this arbiter after transactional catalog
activation. Automated scenarios cover retained input during output, FIFO wrap
and exhaustion, timer/input ties and earlier input, long elapsed intervals without
catch-up, pause during pending work, repeated pause, resume repaint without SFX,
owner failure/timeout, reentrant calls, clock reversal and stale activation. The
loader, scene/core, dispatcher, playback controller and arbiter are real code;
owner transport/completion is substituted. These tests do not prove physical
audio, drawing, button latency or low-power residency.

Verification: 31 targeted machine/core, audio and display-owner tests pass; ARM
compilation and full Debug build pass. The arbiter Service's ARM frame is 56 bytes,
not a call-chain high-water measurement. Linked RAM/ROM/SRAM4 remain unchanged
because the installed host does not reference this new arbiter yet.

Remaining integration is **not enabled** by this increment: fixed active machine
storage and scene/render accessors, installed activation selection, actual Runtime
queue/receipt notification wiring, STOP2 deadline/time reconciliation, shell/power
control completion and safe catalog retirement. In particular, the existing
single-graph object accessors cannot be reused by merely changing probe fields.
Public export and device capability advertisements remain unchanged. No manual
hardware exercise is requested for this increment.

### Explicit Scene-Runtime Binding and Combined Presentation

`ps_scene_runtime_machine.h` now provides an internal bridge from an admitted,
caller-owned machine bank to the real scene-runtime presentation accessors.
It does not select machine packages during normal installation or advertise
device support. The caller must retire the previous scene and drain/stop its
owners, initialize fixed storage using `NextSceneActivation`, admit the combined
initial presentation, and activate the loader catalog before binding. Scene
definitions, runtime storage and immutable source bytes remain live until all
owners are drained and `ExitStateScene` detaches the bank.

Binding checks a fresh, unpaused bank, matching presentation/logic identities,
valid active states and the next scene activation. The loader identity query
checks the selected scene's actual object/control and shared animation spans in
the active catalog. It does not rehash or reload the package on each projection.

Rendering and waiting-program construction compose every machine's active state,
not only the primary machine. Execution-model and primary-state compatibility
accessors read the bound bank; those primary-state values do not represent the
identities of every machine. Existing probe state fields are binding-time
snapshots, not continuously updated all-machine diagnostics.

The legacy graph pointer is absent while a machine scene is bound. Legacy input,
event, timer and graph-render paths reject rather than dispatch against the old
graph. Legacy presentation-only time advancement also rejects: machine elapsed
time must advance through the arbiter so logic, timers and visuals stay together.
Paused snapshots remain readable, but a new waiting program cannot be built from
a suspended bank. Explicit exit detaches the bank and permits legacy activation
again; it does not itself establish that physical owners have stopped.

Automated real-container tests cover source/span and activation rejection,
secondary-machine visual overrides, input/timer updates, pause/resume projection,
legacy dispatch exclusion, stale catalog rejection and return to legacy playback.
The real loader, scene runtime, machine bank and presentation builders run in the
harness; owner transports and completion remain simulated. No physical drawing,
audio, latency or sleep-current result is claimed.

Verification: 113 targeted tests pass (7 machine package, 96 object, 6 V2,
3 package workflow and 1 scene timer). Wider regression builds required repairing
test-only missing machine linkage and obsolete/missing owner stubs. ARM compile
checks and the full Debug build pass. Linked RAM is 554528 bytes, ROM 914968 bytes,
SRAM4 15480 bytes. Active machine storage is not yet allocated by the installed
host, so this is not its final RAM budget.

Remaining work: fixed active host storage and installed activation selection,
Runtime input/receipt service wiring, STOP2 deadlines and elapsed reconciliation,
shell/power completion and safe catalog retirement. Export and GUI capability
advertisements remain unchanged. No manual hardware exercise is needed here.

### Fixed Session Host and Retirement

`ps_hw6_machine_host.h/.c` now owns one fixed Runtime session: decoded scene,
mutable bank, package decode scratch, dispatch/waiting workspace, catalog,
playback controller and external-event arbiter. Definitions never move after
publication. There are no pet-specific branches, allocations or new threads.

Preparation and start are separate:

- `Prepare` requires the previous scene to be exited and Display/Audio stopped.
  It validates the resident machine container, initializes fresh package/scene
  values, builds and preflights combined presentation through the existing
  candidate owner, publishes the catalog, and binds the real scene runtime.
- A failed decode/preflight does not publish a bank or catalog. Late preflight
  work owns a private candidate copy; another preparation is refused until that
  owner slot drains. Reentrant calls cannot replace preparation storage.
- `Start` follows the caller's UI/lifecycle/audio setup and uses a fresh monotonic
  time sample. Preparation time is not gameplay time. Initial publication has no
  effects, and its completion remains separate from successful preparation.
- Service, addressed input, pause/resume and deadline queries use the existing
  arbiter. Each service performs one bounded turn. A paused bank is not proof that
  Audio or Display has stopped. Prepared/retiring sessions cannot report gameplay
  idle as permission to sleep.

`Retire` closes dispatch immediately, including accepted/generated game work.
The caller then performs the existing owner barriers. `FinishRetire` refuses
while a candidate/display lease, autonomous display transfer, audio command,
voice or audio clock remains outstanding. It requires a completed successful
package-audio stop, not merely an empty cue batch. Only then does it detach the
scene/catalog and clear session storage. Faults retain that storage until the same
retirement checks succeed. The generic Platform fallback remains responsible for
unresponsive owners; this host does not retry or force-release them.

The owner-stopped query lives in `ps_hw6_rtos_probe.c` and reads existing owner
records without peripheral access. The native harness compiles this actual query
and tests each exclusion independently, including incomplete and failed stop
acknowledgements. Owner transport, preflight completion and physical voices are
simulated; the query tests do not prove hardware shutdown or measured current.

This API starts and retires a **package session**. It does not implement
package-variable-preserving scene replacement. New successful sessions have a
new non-wrapping package token and fresh initial values; pause/resume preserves
the same bank. Tokens are not durable saved-game storage.

Automated scenarios exercise invalid source, rejected/late preflight, reentry,
initial publication, stale input activation, input and timer delivery, frozen
pause/resume, retirement during pending output, active audio, owner timeout,
restart initial values, and cancellation before playback starts. The real
loader, runtime binding, host, arbiter and dispatch code run together.

Verification: 35 targeted machine, candidate-owner, audio and package-workflow
tests pass, as do ARM compile checks, full Debug build and diff checks. ARM
object symbols show 17200 bytes for the host plus 4 bytes for its session counter.
Prepare's isolated ARM stack frame is 48 bytes, not a call-chain high-water mark.
The host remains unreferenced by normal activation and is linker-collected:
linked RAM/ROM/SRAM4 remain 554528/914968/15480 bytes. Its 17204-byte storage cost
must be included when enabling the installed host.

Remaining: route installed activation and Runtime commands into this host, wire
owner-completion notifications and bounded receive deadlines, reconcile STOP2
elapsed time, and complete shell/power control handoffs. Do not enable normal
machine installation before those paths are integrated. No new GUI capability
or hardware test is advertised by this increment.

### Runtime Scheduling and Shared Sleep Deadlines

The Runtime owner loop now routes a bound machine session's addressed input,
retained output receipts and one bounded arbiter turn through the fixed host.
It bypasses legacy graph timers, calendar service and presentation-only elapsed
advancement while that binding is active. Display publication and Audio batch
completion send nonblocking Runtime hints after retaining their results. A full
queue does not discard the result or start a retry loop: queued work already
makes Runtime runnable. The hint alone is not proof of rendering or audio.

`ps_hw6_machine_schedule.h/.c` supplies allocation-free clock/deadline arithmetic.
Runtime combines wrapping kernel ticks with the existing RTC-derived missing
sleep milliseconds, preserving fractional ticks. Backward samples, identity
mismatch and arithmetic overflow fail closed. It does not read peripherals or
introduce another RTC source. Owner timeouts continue to use the existing bounded
ACK interval; no new polling timer is added.

Runtime publishes a small, interrupt-protected sleep snapshot. Power never
queries the mutable machine bank. Queued work, owner waits, faults, expired
deadlines and stale sleep reconciliation cannot authorize normal STOP2. A valid
machine deadline competes with battery/calendar/interaction deadlines through
the existing shared RTC selection; `MACHINE=5` is the new source identifier.
After RTC reconciliation the snapshot is invalidated and Runtime is notified
before another ordinary sleep can be admitted. Candidate publication records its
actual result before the completion hint.

This is scheduling integration, **not installed machine support**. Preparation
is not selected by normal installation. Legacy suspend, resume, return and
replacement commands are refused for a bound machine session rather than
reporting a false pause or freeing live storage. The asynchronous shell/power
control handoff, shutdown/fault handling and installed activation must be
completed before enabling that path. Machine calendar scheduling and
package-variable-preserving scene replacement remain separate work.

Verification: 128 targeted automated tests pass: 12 machine package/scene/
presentation, 96 object, and 20 scheduling/core/audio/battery/package-workflow.
New checks execute real scheduling arithmetic and the extracted nonblocking
completion hint, including tick wrap, fractional ticks, sleep reconciliation,
overflow, stale/expired snapshots and queue-full behavior. The shared RTC harness
executes the production selector with simulated deadlines and verifies machine
wake routing, earlier battery precedence and unready-snapshot refusal. Structural
checks cover hook placement; they are not an end-to-end RTOS scheduling proof.
The existing host harness still supplies simulated owners.

The full Debug build passes. Linking the host now costs 17272 additional RAM
bytes (17204 host/session plus 68 scheduling state): linked RAM/ROM/SRAM4 are
571800/930848/15480 bytes. No physical machine playback, input latency, current
or shutdown claim is made. No hardware exercise or GUI capability change is
requested for this increment.

### Nonblocking Power Admission

The machine-bound Power admission callback now submits a retained request and
returns `HAL_BUSY`, rather than waiting on Runtime's generic ACK. Runtime owns
pause/drain/resume; Power consumes the retained completion before calling the
existing hardware quiesce barrier. Clock requests can therefore run while the
machine transaction finishes. No new thread, clock policy, hardware driver,
dynamic allocation or periodic peripheral polling was introduced.

`ps_power_runtime_handoff.h/.c` defines the small serialized mailbox contract:
non-wrapping token, scene activation, reason, bounded deadline, claim, cancellation,
completion and one-time delivery. IRQ-protected callers serialize shared updates.
The existing owner-ACK timeout supplies the budget. An expired request stays
leased until Runtime acknowledges it; stale/duplicate replies cannot release or
complete another request. Runtime faults retain the bank/catalog and still require
safe retirement. Completion queue messages are hints, not the result itself.

Battery preparation distinguishes pending admission from failed quiesce. A
completion continues the same counted attempt; normal battery monitoring cannot
repeatedly spend the retry budget while waiting. The battery shutdown probe is
API 3 with `admission_pending` (0 none, 1 waiting, 2 completion being consumed).
Recovery clears the pending continuation. Start shutdown retains an imminent
intent until admission/quiesce succeeds; release cancels it, and an old successful
quiesce cannot authorize a new failed attempt. Warnings are not allowed to replace
the game display while its final accepted presentation is still settling.

Cancellation resumes the same bank after its pause boundary. Resumption waits
for the Runtime UI handoff before republishing presentation, and does not replay
effects. A pre-existing shell pause is not owned by Power and is not implicitly
resumed. Physical audio stop remains the subsequent Power owner barrier's job.

Automated checks execute the real Runtime handoff turn with the real decoded
machine host and simulated owner completions: pending presentation, deferred
pause, same-bank resume, UI readiness, cancellation and timeout retention. Native
mailbox tests cover tick wrap, deadline expiry, stale/duplicate completions,
unconsumed results and token exhaustion. Extracted production Start handlers test
pending imminent, cancellation, failed admission and failed quiesce. Battery tests
verify one attempt while pending and single completion consumption. These are
not physical current, shutdown or scheduler-contention measurements.

Normal machine installation remains disabled. The non-machine power path is
preserved; shell pause/audio discard and package-retirement call-site integration
are still outstanding. No new GUI advertisement or manual fixture is needed yet.

Verification: 127 targeted tests pass (31 machine/handoff/battery/audio/workflow
and 96 object tests), along with the full Debug build and diff checks. Linked
RAM/ROM/SRAM4 are 571864/933504/15480 bytes. The build reports two existing unused
function warnings in owner state machines; these unrelated helpers were not changed.

### Shell Handoff and Stopped Retirement

The bound machine path now handles SYSTEM_MENU_ENTER and RUNTIME_RESUME through
a second fixed retained mailbox, using the existing token/activation/timeout
contract. UI submits intent without waiting on Runtime's generic ACK. Runtime
closes new input, drains accepted machine/output work, freezes relative time and
calls the existing bounded Audio stop only after the logical pause boundary.
Power remains available for Audio clock release. The shell page is committed
only after that stop succeeds. A completion hint does not substitute for the
retained result or for successful owner work.

Resume moves the UI to its Runtime handoff page before publication. The bank is
resumed and republished without entry actions or SFX; new input stays closed
until publication completes. State identities, values, relative deadlines and
animation time survive. UI consumes each completion once. Failed stop, stale
activation or timeout do not release the host, catalog or source bytes. An
expired request remains leased until Runtime acknowledges it.

Runtime finishes an accepted UI handoff before consuming a subsequent Power
request. New UI requests are refused while Power owns a request. Neither wait
blocks Power's owner loop, and the original Power timeout still applies. Power
records whether the session was already suspended; cancellation does not resume
a shell-owned pause. UI completion consumption is itself excluded from bank
control, including while UI requests its render clock.

Installer entry and explicit package return now use the host retirement path
for a bound machine session. They refuse running sessions, pending control
requests and unstopped owners before touching legacy stop/release code. Only a
paused (or already retiring) bank with stopped-owner and drained-output evidence
can detach. This does not add automatic retirement of an active/faulted session,
or enable replacement/installation of machine packages.

Native tests execute the real decoded host, UI router and extracted production
UI/Runtime control functions with simulated physical owners. They check pending
presentation, duplicate requests, audio discard, preserved values/states/timers/
animation time, silent resume, Power overlap/cancellation, failed stop, timeout
retention and retirement refusal until Display stops. Structural checks cover
owner-loop hooks and ordering before legacy release calls. Existing Audio tests
continue to exercise the actual stop implementation separately. These tests do
not prove physical sound, pixels, scheduler contention or low current.

No new GUI capability or manual fixture is advertised. Normal machine activation
and full replacement/fault recovery remain the next integration work.

Verification: 127 targeted tests pass (31 machine/handoff/battery/audio/workflow
and 96 object tests), including the production receive-wait calculation with
Power queued behind a UI owner wait. Full Debug build and diff checks pass.
Linked RAM/ROM/SRAM4 are 571928/935800/15480 bytes; fixed RAM grew by 64 bytes.
No hardware was flashed or controlled during this work.

### Resident Source Lease

The machine host now pins the package-source resident buffer before preparation.
The lease survives pause, faults and incomplete retirement. Failed preparation
releases it; successful retirement releases it only after owners stop, output
drains and the active scene detaches. Release refusal preserves the host and its
token for explicit cleanup. Immutable external fixtures retain caller-owned
lifetimes and receive no resident token.

Source API 5 serializes lease/writer metadata and rejects beginning, committing
or aborting a write while the resident source is pinned. Tokens do not wrap and
stale releases cannot unlock a newer lease. Persistent loading reserves a write
before clearing the existing reader; early BUSY leaves source/reader contents
intact. Failed hardware preparation also aborts the reserved write.

Native source tests execute the production source implementation for pinned
writes, unchanged bytes/metadata, stale and duplicate release, overlapping write
attempts, abort, invalid commits, partial residency, contention and token
exhaustion. The real machine-host harness uses a checked lease substitute to
verify release on preparation failure and retention until retirement; separate
structural checks verify Storage's reservation precedes reader clearing. These
are not physical flash-I/O or concurrent RTOS execution tests.

The Debug build passes; source atomics emit no external runtime/library calls
in the ARM object. Linked RAM/ROM/SRAM4 are 571952/936440/15480 bytes. The fixed
host is now 17200 bytes plus its 4-byte session counter (the lease uses existing
alignment space). Normal machine installation remains disabled; this closes the
source-lifetime prerequisite before activation/replacement integration continues.

Verification: 129 targeted tests pass (33 machine/handoff/battery/audio/package
and 96 object tests), along with the Debug build and diff checks. Two existing
unused owner-state-machine helper warnings remain. No hardware was flashed.

### Installed Launch Handoff

Installed activation now routes model-3 packages to the fixed machine host.
The loader's bounded `HasMachineModel` inspection is only a routing hint: it
does not verify integrity, publish a catalog or admit execution. Full host
preparation still validates the package and preflights its initial presentation.
Mixed models remain invalid. Ordinary model-1/model-2 activation keeps its
existing path. Machine launch requires a fully resident installed source.

A nonempty host blocks another activation before Storage can load new bytes.
Replacement of a machine session is accepted only after its existing paused,
stopped-owner retirement succeeds. Running sessions are not forcibly replaced.
The previous source lease is released before loading the next installed source.

Launch has a retained activation identity and uses the existing owner-ACK timeout.
Runtime requests the UI handoff, starts the host, and waits for the first actual
presentation completion before unlocking input or completing a launch workflow.
UI does not send a competing legacy render for the machine runtime page. Pending
launch prevents sleep, shell pause and input dispatch. Power admission remains
retained until this bounded launch finishes; it does not spin Runtime while the
first presentation is awaiting its owner.

A launch timeout or output failure closes forward progress and retains the host,
source and any outstanding Display ownership. A failed in-flight launch does not
claim workflow success or draw an error page over that transaction. Automatic
fault retirement/recovery is NOT implemented in this increment: the failed
workflow remains retained, and recovery to shell still needs a bounded owner-stop
controller. This is an internal integration step, not production readiness.
Normal machine install validation/export remains disabled; no GUI capability or
hardware test egg is promoted by this change.

Native tests execute the production launch helper, Runtime service and fault
handler with the real decoded machine host and simulated owner completions.
They cover partial-resident refusal, UI handoff wait, exactly-once launch success,
preflight rejection, timeout before UI handoff, pending Power work, and timeout
while Display retains its source. Routing tests cover truncated metadata and an
out-of-range chunk pointer. Structural checks cover the enclosing activation,
replacement and UI-render call-site ordering. These are not full RTOS scheduling,
physical display/audio or current measurements.

Verification: 130 targeted tests (34 machine/handoff/battery/audio/package and
96 object tests), Debug build, and diff checks pass. Linked RAM/ROM/SRAM4 are
571968/947416/15480 bytes. No hardware was flashed or controlled.

### Bounded Fault Retirement

Machine launch/runtime faults now enter a Runtime-owned retirement controller.
Input and further machine work close immediately. Accepted UI/Power requests
finish as failures; their consumers must finish before retirement proceeds.
Audio uses its existing bounded package-stop path. Runtime waits for candidate
and presentation ownership to drain before publishing a retained, token-matched
Display stop request. Display stops autonomous playback without drawing a stale
shell cursor, then releases its clock request and reports the actual result.

Only successful Audio/Display results, the existing stopped-owner predicate,
Runtime clock release and successful host/source retirement permit return to
shell. Failed launch workflows finish as failures, never launch successes.
This also handles preparation failures that retain a source lease before a
machine scene is bound. The retained stop request and its phase are published
together under the existing IRQ serialization; queue messages are wake hints,
not proof that Display stopped.

The existing owner-ACK timeout bounds the recovery episode. There are no hidden
retries or forced releases. Timeout, failed owner work, clock-release failure or
source-release refusal leaves a FAILED record and retains the bank/source.
Late replies cannot reopen retirement. A broken owner is not made safe merely
by this controller: automatic return to shell and low-power residency are not
guaranteed on that failed path. Existing battery safety remains separate.

`g_ps_machine_recovery_probe` records sequence, activation, phase, start/end
ticks and Audio/Display/clock/retirement results. Phases are IDLE=0, BEGIN=1,
DRAIN=2, DISPLAY=3, FINISH=4, COMPLETE=5 and FAILED=6. NOT_RUN stage results are
not successful work. COMPLETE describes software retirement, not observed
screen pixels, silence or measured current.

Native tests execute the production controller and Display stop service with
the real decoded host and simulated hardware owners. Coverage includes pending
presentation and UI/Power consumers, full wake queues, duplicate hints, failed
Audio/Display stops, drain/Display timeouts, late replies, clock failures,
source-release refusal, pre-bind faults and tick wrap. Existing object tests
continue to cover the unchanged rendering path. No new GUI capability, public
machine export support or manual test egg is advertised in this increment.

Verification: 131 targeted tests pass (35 machine/handoff/battery/audio/package
and 96 object tests), together with the Debug build and diff checks. Linked
RAM/ROM/SRAM4 are 572064/948896/15480 bytes. No hardware was flashed or controlled;
physical fault recovery remains unvalidated.

### Single-Scene Installer Admission

Runtime's installer validation now routes model-3 candidates to
`PS_HW6_MachineHost_CheckPackage` before the legacy V2 object profile. The model
inspection is only routing: the complete container, integrity, catalogs, logic,
presentation ownership and controls are still validated by the machine decoder.
Only one machine scene is admitted. Multi-scene machine containers remain useful
decoder tests but cannot be installed until scene replacement is integrated.
Mixed models, partial residency and packages larger than the resident budget
remain rejected. Public build/export and API 55 capability flags are unchanged.

The check borrows the empty host's fixed storage while Runtime owns validation.
It requires stopped-owner evidence, refuses a live or retiring machine host,
and never acquires a package-source lease, advances a live session/activation,
binds a scene or publishes a catalog. Storage must keep its candidate immutable
until the existing validation reservation completes, including after a caller
timeout. Existing active legacy descriptors/catalogs remain untouched.

The private initial machine states are composed into a waiting program and sent
through the actual Display preflight path. This checks raster/packing capacity
without presenting pixels, starting timers or emitting SFX. Subsequent state
changes still require their ordinary transactional presentation admission.
Display copies its input before owner work; a timed-out preflight may retain that
private copy, not the host scratch. Host scratch is cleared on return and another
attempt is refused until owner work drains. Preflight failure/refusal is reported
with NOT_RUN reason rather than inventing a content-error diagnosis; the candidate
probe retains detailed rendering/transport results. Loader failures retain their
actual validation reason.

Native coverage checks accepted single scenes, rejected multi-scene/malformed
containers, busy/active hosts, recursive admission refusal, preserved active
catalog/runtime/activation and unchanged source leases. The production installer
dispatch and host checker also execute with real decoding, scene composition,
rasterization and packing in the owner-queue harness. Clock failure, missing
sprite data, timeout, late completion and retry-after-drain are exercised without
physical hardware. No automatic retry is added to firmware.

Verification: 132 targeted tests pass (36 machine/handoff/battery/audio/package
and 96 object tests), along with the full Debug build and diff checks. Linked
RAM/ROM/SRAM4 are 572064/949824/15480 bytes: no added static RAM. Hardware install,
launch and low-power behavior of this subset still require the pet bench fixture.
No hardware was flashed or controlled during this change.

### Ordinary Scene query dispatch (2026-10-25)

Projection/lifecycle follow-up: `PS_WorldPosition_DispatchReceiversQueries`
forwards an explicitly admitted Scene query access through the existing world
journal attachment, candidate projection, schedule construction and Resolve.
`PS_InstanceScene_DispatchQueries` and `PS_InstanceScene_ActivateQueries` carry
that access through the mixed receiver coordinator. Existing entry points pass
NULL. Scene and receiver-local query namespaces are independent. The access
is not retained in pending output and adds no Scene control storage.

The instance coordinator checks the exact definition, count and read callback
before reserving instance state or consuming activation. Invalid query access
leaves the caller's world reservation and root intact. Once evaluation starts,
existing failure and retirement rules apply: failed reads, cancelled output or
stale world revision publish neither state nor movement. Successful projection
is still not physical display completion. Targeted tests exercise projected
ordinary and mixed dispatch (empty receiver bank), live output, activation,
read failure and cancellation; Cortex-M33 compilation checks these adapters.
Terrain Scene preparation now decodes revision-2/3 Scene operands, reserves
descriptor storage before position bindings and an explicit identity binding
map before instance-query storage, and checks each descriptor against admitted
actors. Revision-1 Scenes keep their existing path. Terrain sessions attach
ordinary query access only after working-set readiness and clear it on end,
close and release; instance-local query access remains separate.

The native storage fixture covers ordinary and instance queries in the same
Scene, preserved input bytes, disjoint storage, an out-of-bounds blocked result,
refusal before residency, actor-grid mismatch refusal, empty-FIFO dispatch and
context cleanup. It seeds completed residency: this is not a physical flash
or hardware test. The preparation function's Cortex-M33 O0 local frame is
216 bytes against its 256-byte regression ceiling, not total thread-stack use.
Preparation/session control structures now retain query metadata/access;
the earlier adapter-only no-storage statement does not describe these owners.

The native presentation/dispatch layer now carries an explicitly supplied
`ps_sm_query_access_t` into ordinary Scene evaluation, including each Scene
recipient in the mixed Scene/instance FIFO. `BeginWorldQueries` builds the
ordinary schedule; `StageWorldQueries` and `StageReceiversQueries` defer it for
the existing prospective-world projection path. Old entry points supply no
query context. This adds no heap, retained buffer, peripheral access or policy.

The context must identify the exact Scene definition and its complete query
count before root consumption. Instance-local query contexts remain separate.
The preparing owner must admit descriptors, mappings and resident terrain;
dispatch does not perform storage reads or turn a failed query into false.
Evaluation sees preceding staged world writes. State, world writes and effects
remain private until the existing attachment, projection and Resolve sequence.
The query descriptor/context is borrowed during evaluation only, not stored in
the pending transaction. Failed reads reject the chain, including earlier work.

Targeted native coverage checks clear/blocked alternatives, a second ordinary
machine observing a preceding write, missing/mismatched contexts, first/later
read failure, cancellation, stale world state, missing attachment, deferred
projection refusal and the mixed FIFO with an empty instance bank. Real terrain
turn tests separately cover resident predicates and query decision trees.
These targeted tests and Cortex-M33 compilation pass. The broader presentation
harness still fails at `native_effect_player_media_cases.inc:277`, waiting for
a scripted read; the same failure was reproduced with committed dispatch,
presentation and harness sources from `f4fc5e8`. It is not fixed by this change.

This is not yet a completed device authoring capability. Public source lowering
and preview exist, and native preparation/session binding is connected; the
qualification exporter now preserves them in an ordinary-only Scene with empty
instance tables. Shared binding admission accepts the typed operand versions
without weakening its writer checks. Inspection's playback-budget replan and
live preparation share the checked Scene query-binding-map sizing helper, so
receipts include the table rather than under-reserving the installed Scene.
Generated eggs pass full inspection and receipt-based launch; native input
dispatch checks clear movement, walls, bounds and actor occupancy using actual
package terrain reads through simulated IO. Public device discovery stays
disabled pending hardware acceptance. The canonical Player now uses ordinary
cardinal routes and one movement decision flow with four Scene queries. Native
full/receipt launches check successful movement, one patrol turn, blocked movement
without a patrol turn, camera ordering and released world reservations. Preview
also checks the full gameplay journey. Chest, Door and Patrol remain shared
instances; facing-target interaction remains instance-routed. No hardware
validation of this conversion is claimed, and discovery remains unchanged.
