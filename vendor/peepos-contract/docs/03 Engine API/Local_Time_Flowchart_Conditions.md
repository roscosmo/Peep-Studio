# Local-Time Flowchart Conditions

Current shared contract: **API 73**, resident machine export profile revision 10.
Source editing, preview and development export are available; hardware validation
of time-aware public packages remains pending. Earlier increment sections below
describe their historical boundaries, not the current capability advertisement.

## Semantics

Local-time checks are read-only predicates evaluated only when an authored
flowchart is called. They do not schedule work, poll time or access the RTC.
Power owns the clock mapping and hardware; Runtime owns event transactions.

Every external event transaction receives one copied local-time snapshot.
All inline flowchart calls and addressed recipients in that chain use the same
snapshot, even if output admission takes time or the clock is edited meanwhile.
The next external transaction receives a fresh snapshot. Relative running time
must not be substituted for local civil time.

The initial predicate set is:

- **Time available:** true only when the supplied local-time sample is valid.
- **Time-of-day range:** start inclusive, end exclusive, in seconds after local
  midnight. Start < end is an ordinary interval; start > end wraps midnight.
  Equal endpoints are invalid, avoiding ambiguity between empty and all-day.
  Both endpoints are in 0..86399. Use Time available for an all-day valid test.

Unavailable time makes each time-of-day leaf false. Boolean operators retain
their normal meaning: NOT(range) is therefore true when time is unavailable.
Authors who require a valid outside-range check must combine Time available
with NOT(range); Studio should make the unavailable branch visible.

For the canonical pet, use a valid-time branch followed by [08:00,20:00).
Unavailable time explicitly falls back to Awake without forcing setup. This is
authored pet behavior, not an OS default for every package.

## Lifecycle Integration Contract

The eventual owner adapter must obtain a bounded, owner-routed sample before
admitting a time-dependent root transaction. It must not reuse the shell's last
debug/read snapshot, call Power's private clock from Runtime, or add a periodic
refresh loop. Transport failure is distinct from a completed unavailable-time
sample; do not turn a failed request into a successful Awake decision.

Scene activation, resume and changed clock mappings need explicit authored
reconciliation delivery. A clock edit does not replay skipped calendar actions.
While shell-paused, no package reconciliation runs; resume uses current time.
Ordering with deferred calendar delivery and changed-generation notifications
must be implemented and tested before public advertisement. Native lifecycle
arbitration and completed owner-side lifecycle wiring are described below.

## Native Core Increment

`ps_sm_local_time_t` carries validity, seconds after midnight and clock generation.
A valid sample requires a nonzero generation; unavailable is the all-zero value.
The core copies the sample at `PostWithLocalTime` / `PostTimerWithLocalTime`.
Legacy Post functions explicitly supply unavailable time, never reuse a previous
sample. Malformed samples or rejected posts leave the bank unchanged.

Native definitions opt in with `local_time_predicates=1`. Packed flowchart tokens
6 and 7 denote valid time and a time-of-day range respectively. Token 6 has zero
payload. Token 7 stores start in bytes 1..3 little-endian and end in bytes 4..7
little-endian. These remain bounded eight-byte tokens under existing work limits.

This is not a new SMG package revision: current decoders leave the opt-in zero
and reject these tokens. API 72, public source/preview/export, and installed-game
behavior are unchanged. A versioned encoding and owner/lifecycle integration
are required before Studio may expose these conditions.

Native tests must cover boundary seconds, midnight wrapping, unavailable input,
Boolean composition, immutable sampling across addressed recipients, malformed
definitions/samples, timer roots, pause rejection, stale roots and abort behavior.
Native tests are not RTC, physical wake or power evidence.

## HW6 Owner Transport Increment

`ps_hw6_machine_time` now provides a Runtime-only Request/Take/Cancel interface
and Power/Runtime message handlers wired into the existing owner queues.
The native dispatch adapter initiates requests only for opted-in definitions.
Existing packages do not perform extra clock reads; API 72 and package decoding
remain unchanged.

The bridge allows one outstanding request. Runtime assigns a non-reused token
and retains its scene activation, start tick and bounded timeout. The four-word
request contains magic, request kind, token and activation. The four-word reply
contains magic, packed source-status/time-of-day, token and clock generation.
No snapshot pointer, shared mutable payload, acknowledgement lease or new RTOS
object is needed. Each owner writes only its own bridge state.

- Power samples through the existing owner-checked `PS_HW6_Calendar_Read`.
- Duplicate or older request tokens do not resample time.
- Runtime accepts a matching reply only before its deadline. Late, duplicate,
  cancelled and previous-scene replies cannot populate a newer request.
- Request-send failure is immediate. Reply-send failure leads to the caller's
  bounded timeout. Neither path retries automatically or supplies valid time.
- Completed UNSET, SOURCE_LOST, RANGE and GENERATION_EXHAUSTED samples carry
  unavailable local time plus their original source status. Malformed samples,
  ARGUMENT and malformed replies return SOURCE_FAILED instead.
- Take leaves caller output unchanged on WAIT, rejection or failure. Success
  consumes the result once. Cancel also discards an already-arrived result.
- Remaining is a scheduling query, not a clock read. The dispatch adapter must
  include it in the Runtime owner's queue-wait deadline, rather than polling it.
  The timeout is passed in ThreadX ticks using the owning transaction's bounded
  budget; no separate tuning constant is introduced here.

Native queued-message tests cover immutable replies across clock edits,
unavailable statuses, no resampling of duplicates, cancellation before/after
reply, activation/token mismatch, deadline equality, tick wrap, both queue-send
failures, malformed packets and invalid arguments. Hardware build passes.

## Native Dispatch Integration

The Runtime inbox now pins the selected input, relative timer, scheduled calendar
root or transient-effect completion before requesting Power's sample. Later
inputs remain queued. No elapsed advance, timer consumption, effect-completion
consumption or root dispatch occurs during that wait. After success, playback
copies the result into the root; generated recipients use the same bank snapshot.
The next selected root requests a new sample. This is selection-time sampling,
not a reconstruction of civil time at the earlier physical button edge.

`InitWithTime` requires a complete Runtime-local adapter for opted-in native
definitions. The adapter uses the existing owner timeout, rounded up to ThreadX
ticks, and converts Remaining back to milliseconds for the normal queue wait.
It does not pass function pointers across owner queues. Missing adapters fail
admission; send/source/timeout errors fault dispatch without consuming the root
or substituting unavailable time. A completed unavailable sample is delivered
normally. Existing non-opted-in packages bypass the bridge entirely.

Pause retains the established drain-before-shell semantics: already accepted
input and due timer/effect work finish, including any bounded sample request.
An unexecuted calendar root is cancelled on pause, discarding a pending or
already-arrived sample. No package sample requests run after playback is paused.
Retirement and successful scene replacement cancel any remaining sample before
discarding the inbox. Late replies cannot populate a later request. This refines
the earlier shorthand "cancel on pause": it does not discard accepted input or
silently change the existing pause contract.

Native tests exercise real queued time transport and extracted production tick
adapters with input, timer, calendar and completion roots, immutable sampling
across a clock edit, queued input ordering, pause draining, calendar cancellation,
unavailable time, send failure, timeout and late replies. Legacy dispatch is
checked for zero additional requests. These are host tests, not hardware timing
or power evidence. HW6 Debug build: RAM 732,728 bytes (+80), ROM 692,408 bytes
(+1,640), SRAM4 unchanged at 15,480 bytes versus the transport-only increment.

## Native Lifecycle Arbitration

Scene activation and time reconciliation are distinct. An entry action may call
the authored time-check flowchart, but resume never replays scene activation.
`PS_MachineScene_ActivateWithLocalTime` supplies one explicit completed sample to
the unpublished activation chain. For a time-dependent definition, missing sample
storage is rejected without consuming the activation attempt; a completed all-zero
sample still represents unavailable time. The ordinary activation API cannot
silently substitute unavailable time for an omitted owner request. Once activation
has executed, later calls remain ignored, including after pause/resume.

A native scene may enable a separate addressed reconciliation binding using
`time_reconcile_enabled`, `time_reconcile_machine`, `time_reconcile_event`. The
recipient must exist, the event must be named, and local-time predicates must be
enabled. Disabled bindings require zero address fields. Existing decoded packages
initialize all three fields to zero; no public source or wire extension is implied.

Runtime's `MachineEvents_TimeChanged` accepts a scene activation and a nonzero,
monotonically increasing notification sequence. This is an owner notification
identity, not a sampled clock generation. Duplicate notices are ignored, older
ones and old activations are rejected. It queues no snapshot and performs no
clock read. Notices before selection coalesce into one pending reconciliation.
A notice during an already selected request/chain schedules one subsequent fresh
reconciliation; it never changes the in-flight chain's immutable sample.

Successful resume marks reconciliation pending even without a clock-change notice:
civil time can cross bedtime while shell is open. Paused playback does not execute
that work. At a settled output boundary, reconciliation takes priority over queued
input, timers and deferred calendar delivery. Already selected roots and generated
chains finish first. Reconciliation uses the same bounded owner-sample request as
other roots. It does not advance paused relative time, reset state, rerun entry
actions or replay missed calendar occurrences. Authored actions decide the result.

Entering shell cancels an unposted reconciliation sample, retaining one pending
reconciliation for resume. A reconciliation already posted drains under the
existing pause contract. The `reconciliation_delivered` counter means a root was
posted, not that its actions, rendering or peripheral effects completed.

Host tests cover explicit sampled activation and once-only entry, invalid bindings,
old/duplicate notifications, pause coalescing, fresh resume sampling, calendar
ordering, a later change requiring another sample, cancellation and late replies.
HW6 Debug build: RAM 732,760 bytes (+32), ROM 692,784 bytes (+376), SRAM4 unchanged
at 15,480 bytes versus dispatch integration. No hardware result is claimed.

## Owner Lifecycle Integration

Private host preparation now requests Power's sample before executing scene entry.
`PrepareWithTime` returns READY while waiting, retaining the package-source lease
without publishing a scene or running entry actions. `ContinuePrepare` consumes
the completed sample, revalidates the immutable package and admits entry once.
The existing Runtime queue wait includes this bounded continuation, including
before any machine scene is active. Non-time packages still prepare synchronously.
Offline package preflight uses explicit unavailable time; it neither reads RTC
nor proves that every possible time-dependent branch can be admitted.

Replacement retains the private destination and outgoing effects while awaiting
its own sample. The source remains published until destination entry and output
admission succeed. Timeout/send failure faults the host rather than inventing an
unavailable result. Retirement cancels the request; late replies cannot activate
the retired destination. Exit and destination-entry cues are committed once.

Power sends sequenced notifications on mapping generation/status changes from
system-time requests and calendar clock reads. Runtime consumes copies on the
existing queue; a revision query reads no clock and adds no periodic polling.
Duplicate/older notices do not resample. Lost/malformed notices or sequence
exhaustion latch a fault rather than silently missing reconciliation or retrying
indefinitely. This latch lasts until reset. Entry remembers the revision from
request selection so notices during preparation are not swallowed by inbox init.
Such notices schedule subsequent reconciliation without modifying the immutable
entry sample; initial activation is not a promise against later clock edits.

For reconciliation-enabled scenes, Resume holds presentation until the authored
reconciliation chain has consumed a fresh sample. Changed or unchanged commits
restore the game output; an ignored reconciliation still republishes the game
instead of leaving shell pixels. Effect-frame service cannot bypass this wait.
Entry actions are not rerun. This is software ordering, not hardware pixel proof.

Native tests cover queued notices alongside pending samples, duplicate notices,
notice-send failure, private preparation and timeout/late reply, installed launch
continuation, private replacement and once-only cues, and resume output blocking.
Tests inject native definitions after the normal decoder only inside the host
harness; the public encoder/wire contract remains unchanged.

HW6 Debug build: RAM 732,864 bytes (+104), ROM 695,480 bytes (+2,696),
SRAM4 unchanged at 15,480 bytes versus native lifecycle arbitration.

Public source/preview/versioned export and hardware qualification remain next.
API 72 is unchanged; no new test egg or hardware result is supplied here.

## API 73 Authoring and Export

Flowchart decision predicates accept these leaves inside existing `all`, `any`
and `not` expressions:

```json
{"time_available": true}
```

```json
{"time_of_day_range": {"start_seconds": 28800, "end_seconds": 72000}}
```

`time_available` accepts only literal true; use `not` to invert it. Range values
must be integers, not booleans, in 0..86399 with distinct endpoints. The example
is 08:00 inclusive through 20:00 exclusive. A 20:00-to-08:00 range wraps midnight.
No new timer is created and merely advancing preview time does not run the check.
Use existing schedules to send events at the desired boundaries.

The optional scene `machine_logic.time_reconcile` field addresses a named event:

```json
{"machine_ref": "sleep", "event_ref": "check_daytime"}
```

It requires at least one local-time predicate in that scene. Both references must
exist; input/timer bindings are not named events and cannot be substituted. The
event uses ordinary authored routes and `run_flowchart` actions. It is delivered
on clock mapping changes while running, or once with fresh time after shell
resume. Multiple edits while paused do not run game logic. Resume does not replay
entry. For fresh entry, separately bind the appropriate event through the existing
`scene_activated` field. No automatic day/night state names or pet rules are built
into the engine.

Existing `scene.machines.set` edits the complete machine graph, including this
binding. Existing `scene.flowcharts.set` edits predicates. Validation, undo/redo
and source save/load use the same shared backend; Studio needs no executor or
encoder. `project.preview_set_local_time` edits the simulation clock explicitly.
Each event chain copies one time-of-day value; all inline calls and addressed
recipients read it. Replacement supplies the current clock before destination
entry. Preview starts with unavailable time unless supplied by its session.

Discovery: `service.hello.scene_machines.local_time_conditions`, the nested
`flowcharts.local_time_conditions`, and per-scene `local_time_conditions` advertise
the same contract. Non-machine scenes report null. Export profile revision 10
advertises `local_time_conditions` and `time_reconciliation`; hardware validation
is `pending`, and export remains `development_restricted`.

### Versioned Encoding

- SMG1 revision 5 opts into native local-time predicates, requires flowcharts,
  and uses the revision-4 timer layout (including a maximum-delay word for every
  timer, zero when no random range exists). Tokens 6/7 use the native layout above.
- MPR1 revision 9 requires SMG1 time opt-in and retains the revision-8 layout and
  total size. In its eight-byte footer, bytes 1..3 formerly reserved now contain
  reconciliation enabled/machine/event. Disabled means all three are zero;
  enabled is exactly 1 with a valid named address. Calendar count remains byte 0;
  transient count, retain mask and entry address remain bytes 4..7.
- Earlier metadata revisions reject those reserved fields and cannot accompany
  time-opted-in logic. Earlier logic revisions reject time tokens. Both native
  and independent host decoders enforce the pairing and predicate bounds.
- Scenes without time predicates retain their previous encoding and byte output.
  No editor layout/name metadata is added to eggs.

Tests cover source validation/persistence/discovery, preview day/night boundaries,
midnight wrap, unavailable Boolean composition, explicit-only checks, coalesced
paused edits, once-only resume reconciliation, destination entry time, immutable
inline-call sampling, native decoded execution, malformed metadata/tokens, public
export and real owner preparation/timeout with its output. Existing fixture byte
comparisons remain unchanged. These are automated host tests, not hardware evidence.

HW6 Debug build: RAM 732,864 bytes (unchanged), ROM 695,648 bytes (+168), SRAM4
15,480 bytes (unchanged). Next use this contract in the canonical pet and verify
the public artifact on hardware; no second Studio-authored pet is required.
