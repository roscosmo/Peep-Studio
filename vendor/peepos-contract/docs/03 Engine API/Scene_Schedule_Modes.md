# Scene Schedule Modes

Decision: 2026-09-29. Schedules and event connections belong in each scene's
Logic workspace. Authors do not maintain last-processed-date variables or add
entry reconciliation to compensate for scheduler implementation gaps.

## Lifetime

Scene entry registers its schedules; leaving cancels them and invalidates queued
deliveries. Inactive scene logic never runs. Returning creates fresh registrations,
even if machine state is retained. Copies in different scenes are independent,
not implicitly shared schedules. No package-session schedule is introduced here.
Scene flow remains a storyboard; it is not a second logic workspace.

Shell suspension is not scene exit. Relative time pauses; local calendar time
continues, with delivery deferred until Resume. Reset does not persist schedules.
Clock validity/setup remains platform-owned. An unset clock waits for a validity
notification, never polls. Shipment loses system time; powered warm reset may
retain it, but does not preserve game schedule registrations.

## Modes

- Elapsed one-shot: existing start/restart/cancel semantics remain unchanged.
- Elapsed periodic: first deadline one interval after arming; later deadlines
  remain on that cadence, independent of handler or display completion.
- Today plus nonnegative day offset, at a local time: resolve once on registration.
- Next local time: strictly future, one-shot.
- Daily local time: strictly future initial occurrence, recurring.
- Next weekday/local time: strictly future, one-shot.
- Selected weekdays/local time: recurring on a nonempty selection of weekdays.

Weekdays are Monday through Sunday; time is local, with no timezone or daylight
saving conversion. Literal date entry is deferred. Weekday selection is an
authoring value, not a requirement that authors calculate dates.

Late delivery coalesces to one pending occurrence, then recurring schedules move
to the next strictly future cadence point. No catch-up burst or rerunning random
checks once per missed interval. Manual clock edits skip crossed calendar events;
they do not shift relative timers. A selected one-shot date is not re-resolved on
clock edits. Scene departure drops pending work rather than running it elsewhere.

Events use the normal bounded machine transaction path. A false guard consumes
the occurrence; it does not stop recurrence or create an implicit retry. UI should
describe scene lifetime plainly, not suggest cross-scene execution or continuity.

## Implementation Status

### Fixed-Cadence Relative Core (2026-09-29)

The native machine core now supports an explicit `periodic_timers` bit per
relative timer. Zero preserves existing one-shot behavior. API 69 now adds source
authoring and matching preview, with internal SMG1 revision-3 package encoding.
Public periodic runtime/export discovery remains false pending hardware evidence.
Existing eggs are unchanged. See [[Studio_Periodic_Timers_API69]].

Consumed periodic occurrences retain their prior deadline and remain logically
active while their transaction drains. At output completion, Runtime coalesces
through sampled running time to the next strictly future point on that cadence.
This reconciliation does not advance presentation/input chronology, so queued
inputs keep their order without causing a backlog of missed timer deliveries.
The operation checks overflow before changing any timer or clock state.

Start while active preserves cadence, including during expiry handling. Restart
explicitly replaces it; Cancel removes pending recurrence. State exit cancels
state-scoped timers and re-entry arms afresh. False guards and unhandled events
consume one occurrence without stopping recurrence. Shell pause freezes relative
time; scene replacement/reset creates fresh timer state.

Native checks cover lateness, skipped periods, zero-elapsed settlement, stale
tokens, start/restart/cancel, pause, false guards, state lifetime and exhaustion.
The 35-test core/package/presentation/calendar-owner/schedule regression set and
Debug build pass. Static RAM remains 726872 bytes; ROM is 678192 bytes. There is
no periodic-mode hardware evidence yet. API 69 additionally tests versioned
encoding/decoding and delayed output acknowledgement through the real event
adapter. A readable hardware bench remains next.

First core increment adds `PS_CalendarTimer_ResolveWeekday` and
`PS_CalendarTimer_ConfigureWeekly` to the existing single-owner, peripheral-free
calendar arithmetic. Weekly records reuse generation, coalescing and delivery
history semantics. Selection examines at most eight calendar days, regardless of
missed weeks. Invalid definitions preserve the prior record. Date range remains
2000..2099; no wrapping past the supported range.

The next internal increment adds `ps_machine_calendar`: a caller-owned fixed
bank bounded by `PS_SM_TIMER_MAX`, with addressed machine/event metadata, earliest
deadline selection and one pending occurrence per registration. Take claims an
occurrence; it does not mark it applied. Complete advances recurrence using a
fresh time snapshot, so suspension or long handler completion cannot produce a
burst. Pause revokes unexecuted grants; resume claims receive a new serial. Scene
exit clears slots without resetting serial history. Clock edits invalidate
pending/granted work. Serial exhaustion refuses new registration/claims rather
than wrapping; the eventual adapter must report this failure, not spin or silently
retry. Adapters must validate recipient counts against the active definition and
serialize lifecycle changes with actual execution. This bank has no HAL calls,
cross-thread shared access. The HW6 bridge below now owns one global instance.

The runtime inbox now accepts one addressed scheduled root through
`PS_HW6_MachineHost_Schedule`, using activation plus a monotonically increasing
nonzero token. It uses ordinary machine dispatch/admission, not synthetic input.
Its receipt distinguishes queued, running, applied, ignored, failed and cancelled.
Applied/ignored is published only after dispatch and output acknowledgement settle;
it does not mean audio has finished playing or prove physical pixels/current.
Equal timestamps preserve relative timer priority, then input, then scheduled
roots. Pause cancels unexecuted scheduled work; already executing work drains.
An owner adapter must retain/reclaim deferred occurrences and cancel queued work
on clock invalidation, using this API from Runtime only. Cancellation cannot undo
an executing handler. Scene activation changes reject old receipt queries.

`ps_hw6_machine_calendar` now connects this bank to HW6 Power and Runtime through
four-word MCA1 messages on the existing owner queues. Runtime copies up to eight
definitions into an immutable registration lease, retained until Power replies.
Power resolves dates, owns the bank and publishes one immutable delivery lease
at a time, retained until Runtime acknowledges a terminal result. Combined relative
and calendar definitions may not exceed the existing eight-timer bound. Recipient
indices and fixed/named event addressing are validated against the active scene.

Machine scene metadata now carries calendar definitions through MPR1 version 7.
Runtime automatically registers the active scene's definitions, once per scene
activation. Replacement cancels the outgoing registration before registering the
destination, including fresh registrations on retained-state return. A pending
registration reply keeps its immutable storage leased; a replacement waits for
that reply before reusing it. Late outgoing delivery is acknowledged without
executing against the destination. Shell pause/resume does not register again.
Existing eggs have no calendar definitions and retain their original bytes.

The MPR1 v7 body preserves writers, effects, inputs, variable slots, visuals and
selectors in their existing order, then transient records, then 16-byte calendar
records. Each calendar record is little-endian `u32 mode, u32 seconds-of-day,
u32 argument, u8 machine, u8 event, u16 reserved=0`. Modes are daily=1,
today-offset=2, next-local-time=3, next-weekday=4 and selected-weekdays=5.
Argument is zero for daily/next-local-time, day offset 0..32767 for today-offset,
weekday 1..7 for next-weekday, or nonempty Monday-bit-zero mask 1..127 for weekly.
The eight-byte footer is calendar count, three reserved zeros, transient count,
retain mask, activation machine and activation event. Absent activation uses
255/255. Calendar count must be positive, with relative plus calendar count <=8.
Recipients must be actual machines matching the dedicated event recipient;
calendar events may not duplicate input or relative/calendar bindings. The pure
native decoder and inspection reader reject invalid fields and counts before
publication. Each resident candidate adds 128 bytes for the bounded definitions;
the Debug image adds 256 bytes total RAM for its two scene banks.

Internal `_calendars=True` lowering accepts all five calendar source modes.
API 67 adds `next_weekday` with `weekday` 1..7 (Monday=1), and `weekly` with a
nonempty unique `weekdays` list, to machine-scene authoring and preview. The shared
encoder converts weekday lists to wire masks; authors never calculate masks.
Calendar start/restart/cancel actions
are not relative-timer commands. API 68 enables public machine calendar export
through the shared encoder, with runtime/export true under the development-restricted
profile. The combined relative/calendar limit remains eight per scene. See
[[Studio_Calendar_Schedules_API67]] and [[Studio_Machine_Calendar_Export_API68]].

Power supplies the earliest calendar deadline to the existing shared RTC arbiter,
alongside the legacy calendar, relative timers and battery deadlines. Pending
delivery prevents sleep until Runtime has processed or deferred its notice.
Suspended pending work has no repeated wake deadline. RTC sampling occurs on
registration, due checks, completion, clock notifications and existing sleep/wake
boundaries, not every owner turn. Long tick horizons retain the legacy one-day
arithmetic cap. Calendar wake-source counters remain shared with legacy calendar
work; the new probe counts delivery/result work separately, not measured current.

Clock edits revoke queued work; already executing machine transactions settle
before acknowledgement and are not rolled back. Scene changes discard old work.
Queue-send failure latches a bridge fault, preserves leased payload storage and
stops its schedules; Runtime enters existing machine recovery. There is no hidden
send/action retry. This internal fault requires reset before new registration.
Serial exhaustion also fails closed. No new thread, queue, heap or clock policy
is introduced. Host owner-ack timeouts still govern executing machine output.

This is not public machine-calendar runtime/export support yet. Hardware
verification remains. Fixed-cadence elapsed mode also remains to
be implemented. Existing runtime/export restrictions stay in place; no GUI
workaround or author bookkeeping should bridge those missing pieces.

Native tests cover Sunday equality, multiple weekdays, late/coalesced wakes,
clock edits and stale generations, unset recovery, leap day, range exhaustion,
invalid definitions and cancellation. Hardware evidence is still required after
the complete path is integrated; there is no new hardware test for this core step.
Bank tests also cover multiple due registrations, authored-slot tie order,
paused delivery, grant invalidation, completion coalescing, scene exit and serial
exhaustion. Existing calendar owner/runtime/delivery/transport suites still pass.
Machine package/scheduling tests cover addressed enqueue, no early success while
owner output is outstanding, cancellation, pause/resume, stale/duplicate tokens,
input ordering and failed playback. Two-owner tests cover immutable registration,
asynchronous completion, multiple pending occurrences, pause/resume, clock changes,
scene cancellation, unset-time recovery, no owner-turn time polling, shared timer
capacity and send failure. The native package harness additionally routes a real
calendar occurrence through the real machine host and output admission before
acknowledgement. Shared-RTC tests verify calendar deadline selection and the pending
delivery sleep veto. Package tests now load real encoded schedules, defer while
shell-paused, deliver through actual host dispatch/output admission on Resume,
and register afresh across two scene replacements. Tests also cover late old
delivery, replacement during setup, five wire modes, corrupt fields/counts,
combined transient/calendar metadata and unchanged old package bytes. Hardware
remains untested for this bridge; these tests do not prove RTC wake or pixels.

Host preview now maintains an independent record per calendar binding. It samples
only explicit preview clock/advance calls; no wall-clock polling is introduced.
Suspended occurrences coalesce independently, with oldest deadline then binding
order; relative timers precede calendar work at a tie. Existing single-calendar
`calendar_deadline_ms` is an earliest-deadline summary; per-binding records are
also exposed in `local_time.calendar_schedules`. Preview tests cover public edits,
undo/redo, save/reopen, Sunday equality, one-shot fixed resolution, multiple
simultaneous schedules, long suspension, clock edits, fresh entry, invalid fields,
combined capacity, leap day and end-of-range. Legacy non-machine calendar source
and export retain their existing three-mode, one-calendar limit.
