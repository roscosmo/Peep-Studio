# Shared joystick input contract

Status: API141 implements an opt-in neutral-gesture profile through public editing,
preview/debugger and installed State/machine/map decoding and consumption. Native
qualification is described below; four/eight-way HW6 fixtures passed on 2026-11-15 (see [[Joystick_Profile_Hardware_Qualification]]). A new browser artifact remains pending. Continuous analog gameplay operands, active ticks and fractional movement
are still planned. Earlier checkpoint sections retain their historical scope.

This implements the neutral-gesture slice of [[Input_Active_Gameplay_Plan]].
That plan also covers optional grid slides with one-shot walk animations, busy-input
admission and menu/shell suspension. Those transitions remain unimplemented; this
input contract does not enable them or alter current grid movement.

## Scope and compatibility

The existing [[Input_Focus_API_Contract]] remains authoritative for focus, system
precedence and legacy bindings. [[Joystick_Hall_Input_Contract]] owns calibration,
sampling, wake thresholds and peripheral access. No new Scene type is introduced.

Current implementation evidence:

- ps_input_joystick.h defines axis scale 1000 and normalized_x/normalized_y.
- PS_InputJoystick_Normalize in ps_input_joystick.c applies an independent deadzone
  and linear rescaling per axis; magnitude is max(abs(x), abs(y)).
- candidate_direction_mask can contain one horizontal and one vertical bit.
  direction_mask is the separately selected dominant axis; active follows that
  dominant-axis result, not simply whether the normalized vector is nonzero.
- project.py admits scene joystick_policy four_way/eight_way; diagonal bindings
  require eight_way. scene.set_joystick_policy is an existing public command.
- compiler.py encodes four_way=1/eight_way=2; egg_format.py defaults older graph
  versions to four_way. This is input encoding evidence, not proof of diagonal
  checked destinations, facing, targeting or Chapter 1 gameplay.
- Existing wake selection is cardinal-oriented and unchanged. The opt-in bridge
  below retains the coherent wake sample window separately; public consumption and
  hardware qualification remain pending.

Leave all of those legacy meanings, defaults, numeric IDs, normalization, release,
hold/repeat and focus behavior unchanged. In particular, do not replace the existing
magnitude or active probe fields with new radial/analog meanings. Existing projects
never acquire analog ticking, neutral-latched turns or new thresholds automatically.

The implementation must introduce an explicit versioned opt-in input profile and
capability checks. Its exact source/wire fields are to be added with implementation,
not inferred by Studio from these conceptual names. Unknown profiles fail readiness
with an authored-path diagnostic; no silent downgrade. Editing/saving unfinished
bindings remains permitted under the normal incremental authoring rules.

## Coherent normalized sample

One accepted sample contains the following semantic values from one acquisition:

| Value | Contract |
| --- | --- |
| Vector X/Y | Signed integers, scale 1000; +X right, +Y down; -Y up |
| Radial magnitude | Integer 0..1000, distinct from legacy max-axis magnitude |
| Analog active | Valid post-deadzone bounded vector is nonzero |
| Eight-way direction | None, Up, Down, Left, Right, UpLeft, UpRight, DownLeft, DownRight |
| Four-way direction | Existing dominant-axis selection, retained separately |
| Sample identity/time | Ordered sample sequence and monotonic acquisition time |
| Validity/freshness | Calibration/sample validity and age; stale is not neutral |
| Focus generation | Identifies the recipient generation eligible to consume it |

No raw sensor values, calibration matrix, physical register values or hardware
threshold controls are authored operands. Integer storage does not require authors
to remember direction codes: UI/logic use names and typed vector operands.

For the first extension, retain Platform's existing per-axis calibrated deadzone
and linear rescaling as the input to the Engine adapter. Do not apply the deadzone
a second time. The resulting response is axis-shaped, not claimed to be a perfect
radial physical-stick response. Alternative curves/radial deadzones require a later
explicit profile, not reinterpretation of saved projects.

Bound the vector's Euclidean length before gameplay consumption. For incoming
normalized integers x,y in [-1000,1000], let n=x*x+y*y. If n<=1000000, preserve x,y.
Otherwise let d=ceil(sqrt(n)) and calculate each output as trunc_toward_zero(axis *
1000 / d). Magnitude is floor(sqrt(out_x*out_x+out_y*out_y)). Use exact integer
operations and admitted intermediates; no host-dependent floating rounding.
This preserves all in-circle values and prevents diagonal speed above maximum.

Examples, after the existing Platform deadzone/rescaling:

| Input X,Y | Bounded X,Y | Radial magnitude | Analog active |
| --- | --- | --- | --- |
| 0,0 | 0,0 | 0 | false |
| 1,0 | 1,0 | 1 | true |
| 500,0 | 500,0 | 500 | true |
| 300,-400 | 300,-400 | 500 | true |
| 1000,0 | 1000,0 | 1000 | true |
| 1000,1000 | 706,706 | 998 | true |
| -1000,-1000 | -706,-706 | 998 | true |

Conservative integer rounding produces magnitude 998 at the full diagonal; do not renormalize it back
above the length bound. Physical deflection versus speed depends on calibration.
Movement integrates fractional displacement later; this contract does not yet
provide positions, velocity, collision or a gameplay clock.

## Direction and analog activity are different

Keep direction classification separate from radial speed limiting. Derive named
eight-way directions from Platform's canonical axis candidate bits before radial
clamping. Do not derive them from the dominant-axis result, and do not introduce a
second angle-sector algorithm in Studio. The existing per-axis direction threshold
means equal-angle sectors are NOT promised. Opposing bits or unknown bits are invalid.

Existing masks: None=0, Left=1, Right=2, Up=4, Down=8; UpLeft=5, UpRight=6,
DownLeft=9, DownRight=10. Existing logical source IDs remain JOY_LEFT=6,
JOY_RIGHT=7, JOY_UP=8, JOY_DOWN=9 and diagonals 10..13 in the order UpLeft,
UpRight, DownLeft, DownRight. A direction mask is not a logical source ID.

A gentle deflection can be analog-active while eight-way direction is None because
it has not crossed the digital direction threshold. Authors may use analog motion
without a cardinal PRESS. Facing policy remains authored; no direction means do
not automatically overwrite facing. The extension's valid neutral means the
post-deadzone vector is zero, not merely that a digital threshold is no longer met.
Legacy consumers retain their existing release/neutral semantics.

## Consumption policies

Do not overload four_way/eight_way to mean continuous/discrete. Direction selection
and consumption are separate choices, with the legacy path unchanged by omission.

1. Legacy events: existing press/release/hold/repeat dispatch and direction policy.
2. Neutral-latched direction gesture: first admitted non-None direction produces one
   gesture. Latch its direction. Holds and direction switches cannot produce another
   gesture until a valid neutral sample. Returning below the direction threshold
   without reaching neutral does not rearm. A gentle initial deflection may later
   cross the direction threshold and produce that gesture without first returning.
3. Continuous vector state: a current eligible sample remains readable while held.
   A steady nonzero vector is usable on every future gameplay tick without synthetic
   PRESS/repeat messages. A changed sample replaces the latest vector; it does not
   accumulate an unbounded queue of movement commands.

Policy 2 is the intended Chapter 1 movement basis; policy 3 is the input-active
basis. Neither automatically consumes a turn, updates an actor, activates enemies,
or starts a timer. Four-way legacy movement remains selectable.

One gameplay transaction latches one coherent sample; later acquisition does not
change its operands mid-response. Samples arriving while it executes become eligible
for the next transaction. Button and gesture edges retain bounded ordered delivery;
coalescing analog samples must not erase the neutral edge needed to rearm a gesture.
The adapter therefore records gesture state as samples are accepted, rather than
reconstructing it only from a latest-value snapshot at a slower gameplay tick.

## Wake, freshness and lifecycle

The hardware interrupt is a wake request, not direction/vector evidence. After wake,
obtain a coherent calibrated sample through the owning input path. Do not synthesize
a full-strength vector from a cardinal wake decision. Extend confirmation to retain
both axes; qualify latency, diagonal startup and release without changing old wake
consumers. Thresholds, acquisition periods and freshness limits remain admitted
Platform/profile values using knobs where firmware-tunable, not package I2C access.

Expired, unavailable or invalid samples cannot move actors or rearm a latch. They
must report unavailable/stale status and invoke the defined owner recovery path,
not reuse an old nonzero vector indefinitely or pretend a release occurred. The
implementation must specify a finite freshness limit and bounded recovery before
continuous execution is advertised. No game-defined retry loop or hidden timeout
turns a sensor fault into neutral. Valid long holds are not sensor faults.

Focus loss cancels recipient eligibility and pending gestures under existing rules.
On menu/shell/Scene handoff, held input is quarantined for the new generation until
valid neutral; old-generation samples/events cannot leak through. Temporary STOP2
wake does not by itself create a new focus generation or reset the gesture latch.
An input arriving during sleep preparation invalidates/reconciles that preparation
through existing owners. Sensor/Input own acquisition/routing; Runtime consumes
normalized data; Power alone admits STOP2.

A nonzero eligible vector requests future active simulation even when movement is
blocked. Neutral stops that input reason only. Authored airborne/knockback activity,
independent timers and presentation completion are separate later facilities.
Do not equate analog active, Scene activity and a permission to keep the MCU awake.

## Preview, debugging and authoring

Browser pointer/gamepad adapters supply normalized samples with the same units and
coordinate convention. They do not run separate direction or movement rules. A
keyboard adapter can supply full-strength cardinal/diagonal vectors but cannot
qualify proportional input. Missing device, blur and focus transfer use explicit
lifecycle status; no silent retained vector. Hardware calibration is not simulated
by treating browser input as raw TMAG counts.

Logic debugging shows eligible sample, age, focus generation, vector, both direction
interpretations and gesture latch. Stepping freezes automatic gameplay time, not
invented sample history; explicit input injection is deterministic. Resuming does
not replay all input received during a pause as movement. Define live adapter pause
and reacquisition policy with the debugger integration before advertising it.

Studio exposes named direction policy, gesture/continuous selection and typed vector
operands. Do not require user-maintained numeric directions, scratch coordinates or
relay events. A reusable movement machine can consume the primitives later. Existing
public scene.set_joystick_policy only changes its existing direction policy; it does
not opt into this proposed analog sample contract.

## Implementation and qualification checklist

1. Add an isolated deterministic adapter with versioned sample/profile definitions,
   boundary fixtures and native tests. Preserve Platform legacy output unchanged.
2. Connect Sensor/Input publication, confirmation, focus, neutral edge retention and
   bounded freshness/recovery. Measure actual HW6 diagonal and partial deflections.
3. Add public versioned authoring/discovery and typed operands, preview/debugger,
   export transport, installed storage/admission and recipient consumption together.
4. Construct and save/reopen an unfinished input-inspection project from public
   operations; undo/redo policy/binding edits. Build and test that same source on
   hardware. Include cardinal legacy and pet/dungeon regression sources.
5. Extend checked grid destinations/facing/targeting for Chapter 1 as a separate
   executable milestone, then add active ticks and fractional continuous movement.

Required cases: all nine directions; all invalid masks; radial bound/rounding/sign;
small vector below direction threshold; valid neutral versus stale/invalid zero;
held steady input; direction switch without neutral; neutral between coalesced
samples; old focus generation; menu/shell/resume; wake confirmation and pending sleep
handoff; no analog backlog; legacy default/source IDs and encoded project behavior.

Acceptance is separate for source/save, preview, export and hardware. Service API140
remains unchanged by this contract. Existing eight_way discovery is input-binding
support only; it must not be interpreted as completed eight-direction map gameplay
or continuous analog simulation. The first implementation handoff must publish exact
new fields/commands and capability boundaries rather than let GUI infer them here.

## Isolated adapter implementation checkpoint (2026-11-14, before owner integration)

Core/Inc/ps_joystick_adapter.h and Core/Src/ps_joystick_adapter.c implement
version 1 of the deterministic C utility. At this isolated checkpoint it was
included in the firmware source list without a live caller. Existing normalizer, gestures, owners and public
service API140 remain unchanged. This is not installed analog input support.

The single owner initializes a focus generation and an admitted maximum sample age
in the owner's unsigned monotonic tick domain. Initial binding and rebinding require
a valid neutral sample before new input is eligible. Initialization is not a wake
operation: callers must not reinitialize on an ordinary STOP2 wake. A valid nonzero
sample while quarantined returns BUSY and emits no gesture. Invalid samples and
staleness never release quarantine or the gesture latch.

Push consumes ordered, coherent samples before any latest-value coalescing. It
returns at most one neutral-latched direction gesture to the caller. Read returns a
private current snapshot without repeating that gesture. A production caller must
handle bounded queue admission/failure before processing the next sample; this
utility neither queues gestures nor implements delivery rollback. That integration,
including recovery, remains pending. Snapshot acquisition requires synchronization
by the owning path; the utility is not a cross-thread atomic publication mechanism.

Axis/sign/mask validation precedes arithmetic. The integer square-root routine has
eleven fixed bisections for the admitted input range. No dynamic allocation,
peripheral access, clock calls, polling, callbacks or retries occur. Constants encode
format units and numeric bounds, not tunable gameplay/scheduling values. The eventual
owner's age policy must come from its admitted configuration/knob; no new default
freshness timeout is introduced here.

Sequence and timestamp differences use unsigned half-range ordering; caller
observations must be less than 2^31 ticks/sequence increments apart. Equal timestamps
with newer sequence are legal. Duplicate/backward sequences and foreign generations
cannot replace the current snapshot. A malformed current-generation observation
makes the snapshot unavailable while preserving the latch. Invalid acquisitions
consume their accepted identity so replay cannot manufacture neutral. Future or
backward acquisition timestamps are rejected without poisoning the last accepted
timestamp. Read rechecks age; invalid/stale reads clear the output and return error.
Historical snapshot fields in adapter storage are diagnostics, not eligible input;
consumers must use Read and honor its result.

Qualification: native_joystick_adapter.c executes production adapter and legacy
normalizer together. It covers seven numerical examples, 40,401 signed vectors with
an independent root oracle, all 8-bit candidate masks, out-of-range values,
hysteresis-compatible dominant direction, small analog-only deflection, held and
switched gestures, neutral before snapshot coalescing, focus changes, stale/invalid
samples, sequence/time wrap and malformed/future observations. The existing gesture,
polling and sleep-order tests also pass. Cortex-M33 compilation passes. No full
firmware link, flashed-unit behavior, browser adapter or export qualification is
claimed by these tests.

The owner integration below supersedes the isolated checkpoint. Public editing,
preview and installed transport are still pending. Do not enable discovery based
solely on this utility. Eight-direction map destinations and continuous ticks remain
later milestones in the agreed plan.

## Owner, wake and focus integration checkpoint (2026-11-14)

`ps_hw6_joystick_stream.h` and the RTOS bridge's `ps_hw6_joystick_stream.inc`
provide a private, fixed-storage connection to the adapter. It is disabled at boot
and no existing project enables it. Service API140, package encoding, polling
periods, legacy cardinal decisions and STOP2 policy remain unchanged.

Runtime must explicitly enable after an acknowledged scope focus commit, supplying
an admitted maximum age. Sensor captures an acquisition epoch before blocking IO.
Normal successful polling publishes its calibrated sample. Wake confirmation retains
each successful calibrated sample in the existing knob-bounded window, including
original ticks, both axes and full candidate masks. The window publishes atomically
only after the owner operation succeeds. It performs no extra sensor reads and
preserves the old dominant-cardinal early termination and fallback result.

The new adapter processes wake samples in acquisition order before coalescing the
continuous snapshot. A gesture first observed in that window uses its last nonzero
candidate before neutral/end, retaining that candidate's coherent vector and tick;
it cannot retarget a gesture already pending before the window.
A neutral -> diagonal -> neutral window retains one diagonal
gesture and ends with a neutral continuous vector. It does not manufacture a held
vector from the legacy cardinal fallback. The private wake stability counter tracks
consecutive full masks; cardinal stability does not prove diagonal stability. A
window can terminate before full-mask stability under the legacy read policy. This
checkpoint does not claim independent hardware-qualified eight-direction debounce.

One pending gesture stores its original coherent snapshot. Read returns that gesture
with its own vector/tick once; the following read returns the latest continuous
snapshot. If a second gesture arrives before consumption, the stream invalidates
with BUSY rather than overwriting the first silently. Failed/invalid/stale evidence
invalidates eligibility, and explicit reenable requires a real neutral again. There
is no automatic retry, synthetic neutral or unbounded input backlog.

Scope Begin invalidates the acquisition epoch before changing focus. Accepted
system-shell handoffs also invalidate it. Read/publication/acquisition recheck
Runtime eligibility, scope generation and Scene activation, so delayed owner
replies cannot cross menu, shell or Scene replacement. Rebinding after an error or
handoff requires neutral. Ordinary STOP2 alone does not invalidate the epoch or
reset the gesture latch. No sample means no valid zero/neutral observation.

Short bounded interrupt-masked sections protect fixed records; there are no waits,
queue sends or peripheral calls inside them. The wake window uses the existing
`KNOB_INPUT_JOYSTICK_WAKE_CONFIRM_SAMPLES` bound. Native tests execute the real
adapter/bridge, the real scope handoff and extracted production owner sampling with
stubbed hardware. They cover wake ordering, original timestamps, full-mask changes,
late replies, held focus entry, stale/failure/overflow handling and legacy polling.
Cortex-M33 compilation is checked separately from host execution.

At that historical checkpoint, still pending: public source/profile selection, preview transport/debug operands,
installed event/continuous consumers and their admission/recovery policy, plus
hardware timing, diagonal/partial-deflection and power qualification. This private
bridge must not be advertised as completed analog gameplay or eight-direction map
movement. The existing dungeon and pet remain the compatibility references.

## API141 public neutral-gesture connection (2026-11-14)

Scene `joystick_profile` is optional: omission or `legacy_events` preserves existing
behavior and package bytes. `neutral_gesture_v1` opts gameplay into exactly one press
per fresh-neutral-to-direction gesture. Direction switches, holding, hold/repeat and
release do not deliver additional gameplay events. Button input is unchanged.
`joystick_policy` independently selects `four_way` (existing dominant axis) or
`eight_way` (named diagonal bindings). This does not implement diagonal collision,
facing or checked grid movement.

Public transaction:

```json
{"kind":"scene.set_joystick_profile","scene_id":"main","joystick_profile":"neutral_gesture_v1"}
```

Use null to remove the override. Normal revision checks, atomic edits, undo/redo and
explicit Save apply. The command schema is
`schemas/authoring/joystick-profile-command-v1.schema.json`. Both incremental and V2
Scene schemas include the field. Unknown profiles are rejected; no implicit migration.
The existing dungeon, combat and pet source projects are not edited.

Discovery: `service.hello.capabilities.joystick_profiles` describes the default,
supported profiles, command/schema, preview operation, debugger command, press-only
semantics and unqualified hardware status. Existing project export readiness still
applies: selecting a profile does not make an otherwise unsupported project exportable.

### Preview and debugger transport

`project.preview_joystick_sample` takes normal project/preview revisions plus all six
fields: `x`, `y`, `direction`, `dominant`, `sequence`, `focus_generation`.
X/Y are calibrated, deadzone-applied signed integers -1000..1000. +Y is down. Values
outside the unit disk are radially bounded with integer rounding. Do not deadzone a
second time. Direction names: `none`, `left`, `right`, `up`, `down`, `up_left`,
`up_right`, `down_left`, `down_right`. Dominant is `none` or one cardinal name. Direction
signs must agree with the vector. Sequence is uint32, strictly advances modulo wrap
within a half-range. The service stamps acquisition time from the preview clock.
Malformed requests and old sequence/focus are rejected without establishing neutral.

Snapshots expose `joystick_input`: profile, focus generation, neutral-required state
and latest normalized sample with magnitude, active, age and freshness. Obtain the
current generation there; do not infer it. Scene entry and focus/shell changes require
fresh valid zero before a new gesture. No sample means no movement. An idle snapshot
aging during sleep does not create input or disable future fresh acquisition.

For this profile, direct `project.preview_input` joystick events are rejected in
gameplay, preventing bypass of the latch. Menu navigation retains existing logical
input and scope-host acknowledgement protocols. Samples are accepted only with
acknowledged gameplay focus. Buttons remain ordinary preview input.

During debugging use `project.preview_debug` with `command: joystick_sample`, the
same six sample fields and debug revision. Logic/state stepping and Continue use the
existing candidate transaction; Abort discards it. Live automatic sampling must stop
while stepping. Do not buffer a backlog; after returning to live operation re-establish
focus/neutral. This is explicit sample injection, not an analog simulation tick.

### Device transport and ownership

Ordinary STG1 profiles use joystick policy 17/18 for neutral four/eight-way; legacy
1/2 are unchanged. Machine/map exports use one MPR1 v16 envelope: little-endian
`<4sHHII>` = magic MPR1, version16, header16, total length, policy17/18, followed by
one existing MPR1 v1..15 body. Nested envelopes and unknown policy values are refused.
Legacy machine metadata remains byte-identical. This intentionally requires updated
firmware for opt-in eggs; old firmware rejects unknown metadata.

The existing retained metadata image and receipt calculations include the envelope.
Scene admission records the policy. Input consumes owner-published coherent samples
and sends the resulting press through the existing bounded Runtime FIFO, stamped with
the acquisition focus. A focus change cannot restamp old movement for a new recipient.
Menu and shell retain existing controls; returning to gameplay requires neutral.

Sensor remains the peripheral owner. No new polling cadence, queue, dynamic allocation,
Scene type or power policy is introduced. Freshness is the Platform knob
`input_joystick_sample_max_age_ms` (default250), not a package setting. A stale pending
gesture, acquisition failure or queue failure fails closed without hidden retries;
a lifecycle rebind resets the stream. The Input consumer does not read an idle stale
snapshot as pending work. Physical wake and low-current STOP2 still require HW6 tests.

### Qualification and limits

Tests cover public profile editing, undo/redo and save/reopen; neutral/hold/switch,
diagonals, radial bounds, invalid sequence/focus; debugger stepping and shell rearm;
real native adapter/owner bridge/consumer and acquisition-focus queue stamping;
ordinary installed metadata loading and map inspection/receipts/retained loading.
Legacy source and package bytes remain unchanged. This is not a new released browser
artifact and HW6 fixture acceptance is recorded in [[Joystick_Profile_Hardware_Qualification]].

Not yet available: continuous vector operands in authored responses, input-active
game ticks, fractional movement, diagonal checked-destination/facing/targeting rules.
The vector snapshot is transport/inspection evidence, not an authored gameplay operand.

### HW6 eight-way gesture settling

Only opt-in `neutral_gesture_v1` eight-way device acquisition uses the Platform
`input_joystick_eight_way_settle_ms` knob (initially 100 ms). The first qualifying
sample starts a fixed window. Subsequent qualifying samples replace its candidate;
they never extend the deadline. The first valid sample at/after the deadline commits
one gesture. Neutral before the deadline commits the last qualifying sample as a
short tap. Actual dispatch includes existing 50 ms sampling and scheduling latency.
Four-way selection, legacy input, menu controls and shell controls are unchanged.

Wake confirmation and awake sampling share this window. Once committed, further
motion cannot retarget it or emit another gesture until neutral. Focus/Scene changes,
acquisition errors and stale-input errors discard pending selection. No timer, new
polling cadence, blocking delay or package power policy is added. Sample freshness
and focus checks still apply. The bridge's `settling` and `settle_started` fields are
diagnostic only. Preview's explicit sample injection remains immediate: it does not
simulate this hardware acquisition window or its response latency.

### Angular selection for opt-in eight-way hardware gestures

The existing nonzero candidate mask still gates activation. Once admitted, only
`neutral_gesture_v1` eight-way device input classifies the calibrated X/Y vector
by angle, rather than requiring both axes to cross separate activation thresholds.
The minor/major axis boundary is the Platform knob
`input_joystick_eight_way_sector_ratio_per_mille` (414 by default, approximating
tan(22.5 degrees)). Below that ratio the major-axis cardinal wins; otherwise the
result is diagonal. Boundary ties select diagonal. Integer products are bounded
by the validated -1000..1000 vector; no floating-point or trigonometric runtime
work is needed. Classification uses the validated acquisition vector before radial
rounding, so direction does not depend on rounding at the unit-disk boundary.

Four-way and legacy candidates/dominant selection, calibrated activation and
neutral requirements, focus quarantine and the fixed settling window are unchanged.
Both wake and awake stream publication use the angular classification. Preview's
explicit direction injection remains unchanged; this is device acquisition policy,
not a change to package input identities or authored gameplay logic.
HW6 fixture acceptance was reported on 2026-11-15; native regressions cover the reported vectors
(-675,-441) and (-680,-450), all eight sectors and boundary ties.
