# Button gesture lifecycle

Status: API166 worktree implementation; hardware accepted on 2026-12-01;
publication pending.
API165 does not expose `short_press` or a timed preview button-edge adapter.

## Authoring meaning

For A/B/L/R, `press` is the existing immediate accepted-down event. `short_press`
is emitted on accepted release only when the long threshold was not reached.
`hold` is the existing one-shot long-press event (Studio label: Long Press).
Short Press and Long Press are mutually exclusive. Press is independent: a
binding to Press can execute before either gesture outcome. Release follows
either outcome. A short gesture emits Short Press before Release.

The long threshold is 1000 ms from accepted button-down, controlled by the
existing Platform knob. Equality belongs to Long Press. A delayed service must
classify from the captured edge/deadline ordering, not turn a long gesture into
a short gesture or a short gesture into a long one because release debounce
finished later. A quick tap accepted after release still produces one Press,
Short Press and Release. Duplicate edges and switch bounce must not duplicate
actions. Deadline arithmetic must tolerate tick wrap.

Existing event identities remain unchanged: Press=1, Release=2, Hold=3,
Repeat=4. Platform Chord=5 and Stuck=6 remain reserved; Short Press uses 7.
Packages without Short Press bindings retain their existing behavior.

Repeat retains its existing Hold gate for compatibility. Its configured start
is 500 ms and interval 150 ms, but the gate prevents repeats before Hold.
No missed-repeat catch-up burst is permitted. Timing values are Platform
policy, not editable per input binding.

## Focus and ownership

START remains exclusively PeepOS-owned. Joystick legacy events and the
neutral_gesture_v1 profile are unchanged; Short Press initially applies only to
A/B/L/R. A Scene or Menu focus transfer, shell suspension or input cancellation
invalidates the old gesture's eligibility. A held button cannot generate Short
Press in the new recipient. A valid release rearms it without inventing gameplay
events. State changes within the same focus do not cancel the physical gesture;
each event resolves against the State current when delivered.

Input owns hardware debounce and gesture classification. Runtime consumes
bounded ordered logical events. The change grants no new peripheral access,
clock policy, wake policy, heap allocation or background polling.

## Browser and debugger

The PeepOS browser backend must own timed button lifecycle classification.
Studio submits A/B/L/R down/up edges and current focus identity, not its own
short/long classifier. Preview time advancement services gesture deadlines.
Pause Everything freezes this clock; Pause Next can stop before a generated
gesture handler just as it does for ordinary input. Explicit logical-event
injection remains available separately for debugging and is not evidence of
physical gesture classification parity.

Hardware and preview must share the documented state transitions and common
conformance vectors. Browser debounce is not a simulation of electrical bounce;
the boundary between browser edges and hardware accepted edges must be explicit.
Policy discovery must publish threshold, repeat gate and interval, supported
sources, event identities and the distinction between edge submission and
logical-event injection.

## Acceptance

Qualify all four buttons with quick tap, below/equal/above threshold, delayed
servicing, bounce/duplicate edges, repeat, focus transfer, cancellation, time
wrap, and unbound Press followed by bound Short Press or Hold. Preserve existing
Press-only projects. Test public editing, undo/redo, save/reopen, package build,
installed execution and the actual packaged browser worker.

Provide a standalone public-authored fixture with a visible row for each of
A/B/L/R. Each row shows SHORT or LONG and independent counts. The long indicator
must appear while held, and releasing it must not increment SHORT. Ordinary
Press/Release/Repeat counts may be secondary diagnostics. START opens/resumes
shell. Test held-button quarantine and STOP2 after release. Preserve the dungeon.

## Public transport and compatibility

`project.preview_button_edge` takes the usual project/preview revisions plus
`logical_source`, `edge: down | up`, and `focus_generation`. Its boundary is an
accepted edge: electrical debounce is firmware-only. Snapshots expose
`button_input.version=1`, `focus_generation`, and `held_sources`. Send duplicate
down/up safely; submit a current held-input snapshot where focus requires it.
`project.preview_debug` accepts `command: button_edge` with the same fields and
`debug_revision`. Existing `advance` services deadlines and existing handler
breakpoints stop before generated Short/Long actions commit. A large advance
coalesces missed repeats instead of replaying them as a burst.

Bindings use ordinary `input_action.add/update`, `event_kind: short_press`.
Editing, undo/redo and explicit Save retain the binding. The existing byte-wide
input-event field carries 7 in State and machine records; no field layout or
receipt allocation changes. Earlier firmware rejects event 7 during admission;
use matching API166 firmware. Old packages retain their event IDs and behavior.
The platform-only enum IDs 5 and 6 are not newly admitted package inputs.

Fixture recipe: `tools/authoring/author_button_gestures.py`. The fixture uses
public authoring transactions and checks undo/redo and save/reopen before build.
Hardware acceptance passed: each A/B/L/R row displays independent S (short)
and L (long) counts. Tap increments S on release; holding one second increments
L while held; release must not increment S. START still enters/resumes shell.

Edge responses return ordered `input_events` (including audio/system results).
Debugger edge transactions expose them only when committed. Events generated
by `preview_advance` retain its existing `timer_events` collection; inspect each
record's logical source/event kind rather than assuming every record is a timer.
The existing audio-consumer acknowledgements and focus handshake are unchanged.
`next_update_ms` includes pending button deadlines; the host need not guess when
a hold is due. No time advance means no timed gesture progress.

## Qualification (2026-12-01)

- Real firmware button FSM: all four buttons; quick, short, threshold equality,
  hold/repeat, delayed release and uint32 tick wrap passed.
- Real firmware focus gate: Short Press follows an accepted gesture and is
  suppressed after focus handoff or release; START toggle regression passed.
- Native installed Scene: Short Press response dispatch and legacy Press passed.
- Public authoring fixture: undo/redo, explicit Save/reopen and export passed.
- Actual local API166 browser worker: four-button short/long timing, no Short
  after Long, debugger Pause Next before Hold, START refusal, history/reopen and
  byte-identical browser/native egg passed. No Android qualification yet.
- One older `test_transfer_inside_dispatch_is_rejected` test fails identically
  at committed API165 HEAD; it is not represented as a new regression pass.
- User accepted the physical four-button fixture on 2026-12-01 and confirmed
  keeping the one-second threshold. This is separate from automated timing
  conformance and does not claim precise physical threshold measurements.
