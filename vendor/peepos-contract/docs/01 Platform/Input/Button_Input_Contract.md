# Button Input Contract

This document defines active-target button ownership, electrical behavior, classification, and state machines. The retained HW6 button paths require HW6 revalidation.

Buttons are Platform input devices. Platform emits raw logical button events and chord masks. UI, Engine, and Reference Game code map those events contextually.

No button is a universal accept/back/action key at the Platform layer.

## Hardware Path

| Button | MCU Pin | CubeMX Signal | Electrical Behavior | Owner | Normal Game Input |
|---|---|---|---|---|---|
| `BTN_START` | `PA4` | `EXTI4` | pullup, button pulls down through BAT54 into ADP5360 `MR` path, active low | `thInput` / `thUI` / `thPower` policy | no; Platform-reserved |
| `BTN_A` | `PB5` | `EXTI5` | pulldown, 0.1 uF debounce cap, active high | `thInput` | yes |
| `BTN_B` | `PB6` | `EXTI6` | pulldown, 0.1 uF debounce cap, active high | `thInput` | yes |
| `BTN_L` | `PB7` | `EXTI7` | pulldown, 0.1 uF debounce cap, active high | `thInput` | yes |
| `BTN_R` | `PB8` | `EXTI8` | pulldown, 0.1 uF debounce cap, active high | `thInput` | yes |
| `BTN_BOOT` | `PH3-BOOT0` | `EXTI3` when application is running | BOOT0 pin, pulldown, active high; can force ROM bootloader before firmware runs | ROM bootloader before app, then `thInput` maintenance policy | no |

## Ownership

- `thInput` owns EXTI event capture, debounce, hold timing, repeat timing, and chord classification.
- `thPower` consumes explicit shell shutdown requests. START hold opens shell only; the independent ADP5360 hardware emergency hold remains enabled.
- `BTN_BOOT` is hardware `BOOT0`. If sampled high at reset, STM32 ROM bootloader may run before application firmware can classify it. If application firmware is running, `BTN_BOOT` is reserved for system maintenance/recovery behavior and must not be exposed as normal Engine/Game input.
- UI, Engine, and Reference Game code consume logical button events and chord masks only.

## HW6 FW0 Bring-Up Status

On HW6 unit 001, FW0 has proven the application-visible A/B/L/R/Start button
edge path and the first UI consumption path:

- raw EXTI/debounce probing recorded A/B/L/R and Start press/release events
  returning to inactive state
- `thInput` publishes generic button impulses, not universal accept/back actions
- `thInput` now has an explicit logical-event and delivery-policy scaffold: physical A/B/L/R accepted presses become generic logical press records, then policy forwards allowed records without assigning UI meaning; the first focus resolver keeps shell/installer/system overlays on `thUI` and routes package runtime classes to `thRuntime` input stubs
- `thUI` currently maps `BTN_A`, `BTN_B`, `BTN_L`, and `BTN_R` according to
  shell context for menu navigation and calibration screens
- A/B/L/R navigation was physically confirmed through the UI: L/R changed focus
  and A/B entered/exited pages
- A/B/L/R are validated STOP2 wake sources for the held-frame automatic idle
  baseline; a wake press is preserved as normal input and delivered after resume
- L/R are approved fallback navigation controls while joystick calibration is
  missing or invalid

FW0 A/B/L/R handling is now an EXTI-assisted, ThreadX-tick-owned physical FSM.
Each A/B/L/R EXTI edge is posted non-blockingly as a four-word ordered message
to `qInputRaw`; `thInput` consumes those timestamped messages in FIFO order and
owns debounce deadlines, accepted press impulses, release completion, and future
long/repeat/stuck classification. If an ISR queue send fails, the existing raw
mask remains a recovery source rather than silently losing the electrical state.
`HAL_GetTick()` must not be used as the authoritative timing source for A/B/L/R
classification. `thInput` waits only until its next physical-FSM deadline, so a
new edge wakes it immediately. Quick taps are explicitly supported: if a release
edge arrives while press debounce is still pending, the release is latched and
the tap emits exactly one generic press impulse when the debounce interval
expires, then returns to released.

FW0 button API version 14 emits validated A/B/L/R `PRESS`, `RELEASE`, one-shot `HOLD`, and bounded `REPEAT` records from the physical FSM. `thInput` drains those records in lifecycle order and applies focus policy. Shell, installer, system overlays, and a resumable system root remain press-only UI focus; non-press lifecycle records are consumed without becoming duplicate UI commands. An active package runtime receives all four event kinds and assigns meaning through declared STATE bindings. START remains separate and Platform-owned: a release-qualified short press enters or resumes the PeepOS shell, a two-second hold remains a shell-entry fallback, and the independent hardware emergency hold remains enabled. START never reaches package input and never repeats.

RTOS probe version 21 extends this policy with the first focus resolver. Shell and installer classes, system overlays such as shutdown and MSC transfer screens, and the resumable system root all target `thUI`. The resumable root is explicit: `resume_available=1` plus `SUSPENDED` lifecycle gives `thUI` focus while the retained package owns no input. Package runtime classes `LP_GRAPH`, `LP_MODULE`, and `RT_SCENE` target `thRuntime` through a stub input message that records the generic logical press without assigning game meaning. Unsupported classes, not-ready runtime state, locks, invalid buttons, unsupported events, and queue-send failures remain counted as policy suppressions. Shell-side validation on HW6 unit 001 showed normal menu navigation still delivered all 8 logical presses to `thUI` with `input policy api/event/deliv/supp/lock = 1 / 8 / 8 / 0 / 0`, `input policy ui/runtime/overlay = 8 / 0 / 0`, last target/reason/status `1 / 1 / 0x0`, and runtime input count/button `0 / 0`. Runtime-side validation then queued the reactive package stub, entered `LP_MODULE / REACTIVE / RUNNING` (`runtime class prev/current/return = 1 / 3 / 1`, `runtime exec/lifecycle = 1 / 2`), and a physical A press reported target/reason/status `2 / 8 / 0x0`, `input policy ui/runtime/overlay = 8 / 1 / 0`, `runtime input count/button = 1 / 1`, and last runtime input `event/button/mask/status = 1 / 1 / 0x1 / 0x0`.

RTOS probe version 22 adds the first system-action admission scaffold above the input focus split. Menu actions that enter MSC or package-install overlays now run through one admission point before they start. If a package runtime class is active, the admission point requests a bounded `thRuntime` suspend and waits for the runtime owner ACK before allowing the system action to proceed. If another system overlay is already active, new overlay-entry actions are denied while MSC exit remains allowed. This is OS routing policy only; A/B/L/R still remain generic button impulses and final package meaning is still owned by the active focus context. HW6 evidence `EV-HW6-20260814-P1-ADMISSION-053` validates the dry-run path: reactive package stub entered `LP_MODULE / REACTIVE / RUNNING`; MSC-enter admission reported action/result/reason/status `1 / 2 / 3 / 0x0`, counts `request/allow/deny/suspend = 1 / 1 / 0 / 1`, and `thRuntime` moved to `SUSPENDED` with suspend count `1` and zero runtime queue errors.

Validated HW6 unit 001 FW0 evidence for API version 8: after physical A/B/L/R
navigation, `__fw0_buttons_prints.gdb` reported `api/edges/presses/ignored =
8 / 18 / 7 / 3`, `counts deb p/r accept p/r long repeat stuck bounce = 7 / 0 /
7 / 7 / 0 / 0 / 0 / 0`, all A/B/L/R states returned to `RELEASED`, and the UI
reacted as expected. The non-zero ignored edge count is allowed for extra
release/bounce edges after a tap has already been latched and completed.

Validated HW6 unit 001 FW0 evidence for API version 9: after physical A/B/L/R navigation, `__fw0_buttons_prints.gdb` reported `api/edges/presses/ignored = 9 / 20 / 7 / 3`, `logical counts event/p/r/l/rep/ch/stuck = 7 / 7 / 0 / 0 / 0 / 0 / 0`, and `input policy api/event/deliv/supp/lock = 1 / 7 / 7 / 0 / 0`. The last policy record was a generic UI-focused press with `target/reason/status = 1 / 1 / 0x0`; all A/B/L/R physical FSM states returned to `RELEASED`; and no policy suppression occurred during normal shell navigation. This validates the current scaffold: physical accepted presses are converted into generic logical press records, then forwarded through the delivery policy without assigning platform-level button meaning.

This is not the complete button contract. Chord publication, stuck-event
publication, non-START wake-source current measurement, and `BTN_BOOT` remain
open. A/B/L/R hold/repeat publication is implemented but requires the current
STATE lifecycle target proof before it becomes measured HW6 evidence. START shipping-prep/warning/imminent timing has an FW0 scaffold validated
on HW6 unit 001, but final product behavior is still governed by
[[PMIC_and_Power_Contract]].

Validated HW6 unit 001 FW0 evidence `EV-HW6-20260816-P1-BUTTONWAKE-LIST-069` proves A/B/L/R can wake from automatic held-frame STOP2 without swallowing the wake press. The target reported owner STOP2 count `9`, latest wake source/primary `0x2/2` (`BUTTON`), wake counts `start/button/... = 0/9/...`, button edges `22 -> 23`, last button `4` with press event `1`, and input logical/policy counts caught up at `12/12`. Visual testing confirmed brief L/R presses woke the MCU, moved menu focus, and then the system returned to STOP2 on allowed shell pages. Calibration page `4` intentionally remained a UI blocker for auto-idle in this evidence.

Validated HW6 unit 001 FW0 evidence `EV-HW6-20260820-P1-REACTIVELPBAM-075` proves the ordered A/B/L/R path through repeated LPBAM STOP2 cycles. Probe APIs `49/10` reported raw ISR send/process/drop `32/32/0`, raw queue enqueue/dequeue/drop `32/32/0`, and all four physical FSMs returned to `RELEASED`. Sixteen accepted logical presses produced `16` policy deliveries, zero suppressions, and `16` UI button actions. The final pre-WFI input check ran three times with zero vetoes and status `0x0`; its successful snapshot found enqueue/dequeue `4/4` and queue depth `0`. This validates no-loss ordered wake/input delivery for the tested button sequence. Long press, repeat, chords, stuck handling, and their STOP2 races remain open until separately implemented and tested.

## Start Button / ADP5360 Shipping Mode

### Pending START edge recovery

An EXTI START press is not yet an accepted, timed gesture. If `thInput` finds
that press still pending, with no release edge, but the live pin is released and
the configured stable-sample count confirms release, it retires the pending
press without publishing a short-START lifecycle request, shell request, or
shipping intent.
The existing synthetic-release counter records this recovery. An explicitly
edge-paired quick tap retains its existing short-press behavior; an accepted
press still uses normal release and hold classification.

This closes a zero-wait loop found during the four-machine pet bench: pending
START made `NextWaitTicks()` return zero while `PollStart()` could not clear it.
The higher-priority Input thread could then starve owner wake recovery and fill
the runtime input queue. The observed pin was stably released; the cause of the
missing release notification was not established. No priority, queue-capacity,
clock or STOP2 policy changes are part of the fix.

`tools/authoring/tests/test_firmware_start_recovery.py` executes the real button
FSM with fake GPIO/ticks. It covers stale pending-press recovery, stable-sample
qualification, paired quick taps, normal short presses, missed releases after
accepted presses, shell/shipping hold thresholds, subsequent care input and
interrupt-mask preservation. Native regression passes; post-fix HW6 wake/input
confirmation remains pending.

`BTN_START` is electrically tied into the ADP5360 `MR` path.

Hardware behavior:

- short and normal long presses are firmware-observable button input
- holding Start for the ADP5360 shipping threshold enters shipping mode
- in shipping mode, pressing Start for the required wake duration exits shipping mode

Contract:

- Firmware may detect Start hold duration and present countdown/warning UX.
- Firmware should begin save/quiesce preparation before the shipping threshold, not only near the final threshold.
- Firmware must not assume it can prevent shipping mode once the hardware threshold is reached.
- Game/save systems must treat Start shipping intent as a serious power-loss-adjacent event.

Timing details:

- ADP5360 shipping-mode threshold: approximately 12 s by hardware design.
- ADP5360 shipping-mode exit press: approximately 200 ms by hardware design.
- Firmware warning/quiesce lead time is policy-defined and must be controlled by Platform knobs.

## Required Knobs

| Knob | Purpose |
|---|---|
| `KNOB_INPUT_BTN_DEBOUNCE_PRESS_MS` | debounce interval after active edge |
| `KNOB_INPUT_BTN_DEBOUNCE_RELEASE_MS` | debounce interval after release edge |
| `KNOB_INPUT_BTN_LONG_PRESS_MS` | normal long-press threshold |
| `KNOB_INPUT_BTN_REPEAT_START_MS` | hold duration before repeat events begin |
| `KNOB_INPUT_BTN_REPEAT_PERIOD_MS` | repeat event cadence |
| `KNOB_INPUT_BTN_STUCK_MS` | stuck-button fault threshold |
| `KNOB_INPUT_CHORD_WINDOW_MS` | window for combining button presses into a chord |
| `KNOB_INPUT_START_SYSTEM_MENU_HOLD_MS` | Start-hold duration for the retained shell-entry fallback; short START is already Platform-owned |
| `KNOB_INPUT_START_STABLE_SAMPLES` | consecutive PA4 live-level samples required before START level is treated as stable |
| `KNOB_INPUT_START_SHIP_PREP_MS` | Start-hold duration where save/quiesce preparation begins |
| `KNOB_INPUT_START_SHIP_DISPLAY_CLEAR_MS` | Start-hold duration where `thPower` asks `thDisplay` to clear before hardware shipping |
| `KNOB_INPUT_START_SHIP_WARN_MS` | Start-hold duration where visible warning/countdown begins |
| `KNOB_INPUT_START_SHIP_IMMINENT_MS` | Start-hold duration where shipping-mode entry is considered imminent |

The ship-prep, warning, and imminent thresholds must be below the hardware shipping-mode threshold.

## Per-Button Physical State Machine

Each physical button has an independent FSM.

| State | Meaning |
|---|---|
| `BTN_DISABLED` | button ignored by policy, except hardware wake if explicitly armed |
| `BTN_RELEASED` | stable inactive state |
| `BTN_DEBOUNCE_PRESS` | active edge received; waiting for debounce confirmation |
| `BTN_PRESSED` | stable active press confirmed |
| `BTN_HELD` | press duration exceeded long-press threshold |
| `BTN_REPEAT` | repeat events active while held, if enabled by policy |
| `BTN_DEBOUNCE_RELEASE` | release edge received; waiting for debounce confirmation |
| `BTN_STUCK` | button active longer than stuck threshold |
| `BTN_ERROR` | impossible transition, GPIO fault, or classifier inconsistency |

## Per-Button Events

| Event | Source | Meaning |
|---|---|---|
| `EV_BTN_EDGE_ACTIVE` | EXTI / input scan | electrical active edge observed |
| `EV_BTN_EDGE_INACTIVE` | EXTI / input scan | electrical release edge observed |
| `EV_BTN_DEBOUNCE_DONE` | `thInput` timer | debounce interval elapsed |
| `EV_BTN_LONG_THRESHOLD` | `thInput` timer | normal long-press threshold reached |
| `EV_BTN_REPEAT_THRESHOLD` | `thInput` timer | repeat may begin |
| `EV_BTN_REPEAT_TICK` | `thInput` timer | repeat event due |
| `EV_BTN_STUCK_THRESHOLD` | `thInput` timer | held too long for normal behavior |
| `EV_BTN_DISABLE_REQ` | input/power policy | disable button events |
| `EV_BTN_ENABLE_REQ` | input/power policy | enable button events |
| `EV_BTN_FAULT` | `thInput` | GPIO/classifier fault |
| `EV_RECOVER_OK` | `thInput` | recovery completed |

## Physical Transition Rules

| Current | Event | Next | Required Action |
|---|---|---|---|
| `BTN_RELEASED` | `EV_BTN_EDGE_ACTIVE` | `BTN_DEBOUNCE_PRESS` | latch active edge and start press debounce timer in `thInput` tick domain |
| `BTN_DEBOUNCE_PRESS` | `EV_BTN_EDGE_INACTIVE` | `BTN_DEBOUNCE_PRESS` | latch quick-tap release; do not cancel the pending press |
| `BTN_DEBOUNCE_PRESS` | `EV_BTN_DEBOUNCE_DONE` and active | `BTN_PRESSED` | emit down/press candidate to classifier |
| `BTN_DEBOUNCE_PRESS` | `EV_BTN_DEBOUNCE_DONE` and release latched | `BTN_RELEASED` | emit one press candidate plus release completion for a quick tap |
| `BTN_DEBOUNCE_PRESS` | `EV_BTN_DEBOUNCE_DONE` and inactive with no latched release | `BTN_RELEASED` | reject bounce |
| `BTN_PRESSED` | `EV_BTN_LONG_THRESHOLD` | `BTN_HELD` | emit long-press candidate if policy allows |
| `BTN_HELD` | `EV_BTN_REPEAT_THRESHOLD` | `BTN_REPEAT` | start repeat cadence if repeat enabled |
| `BTN_REPEAT` | `EV_BTN_REPEAT_TICK` | `BTN_REPEAT` | emit repeat candidate if focus accepts repeats |
| `BTN_PRESSED` / `BTN_HELD` / `BTN_REPEAT` | `EV_BTN_EDGE_INACTIVE` | `BTN_DEBOUNCE_RELEASE` | start release debounce timer |
| `BTN_DEBOUNCE_RELEASE` | `EV_BTN_DEBOUNCE_DONE` and inactive | `BTN_RELEASED` | emit release and final duration |
| `BTN_DEBOUNCE_RELEASE` | `EV_BTN_DEBOUNCE_DONE` and active | previous active state | reject release bounce |
| any active state | `EV_BTN_STUCK_THRESHOLD` | `BTN_STUCK` | emit stuck fault, suppress normal repeats |
| any state | `EV_BTN_DISABLE_REQ` | `BTN_DISABLED` | suppress logical events |
| `BTN_DISABLED` | `EV_BTN_ENABLE_REQ` | `BTN_RELEASED` | re-sample inactive/active level |
| any state | `EV_BTN_FAULT` | `BTN_ERROR` | publish input fault |
| `BTN_ERROR` | `EV_RECOVER_OK` | `BTN_RELEASED` | clear only after GPIO validation |

Invalid transitions must be rejected and logged.

## Button Classifier State Machine

The classifier turns physical button events into logical events and chord masks.

| State | Meaning |
|---|---|
| `BTN_CLASSIFIER_IDLE` | no pending button classification |
| `BTN_CLASSIFIER_SINGLE_PENDING` | one press is pending chord-window expiry |
| `BTN_CLASSIFIER_CHORD_PENDING` | multiple buttons observed inside chord window |
| `BTN_CLASSIFIER_CHORD_ACTIVE` | chord event emitted, waiting for release |
| `BTN_CLASSIFIER_REPEAT_ACTIVE` | repeat events active for one or more held buttons |
| `BTN_CLASSIFIER_LOCKED` | classifier suppressed by modal/power/maintenance policy |

Classifier rules:

- Chords are emitted as raw button masks.
- Chords must not be mapped to actions in Platform.
- Repeat events are generated by Platform but may be ignored by focus/context policy.
- `BTN_BOOT` may participate only in application-visible system maintenance/recovery classification, not Engine/Game input. Firmware cannot classify the early ROM bootloader path.

## Start Shipping Overlay

`BTN_START` has an additional policy overlay because it shares intent with ADP5360 `MR` behavior.

While package interaction is `ACTIVE`, START is duration-arbitrated by `thInput`:

- release before `KNOB_INPUT_START_SYSTEM_MENU_HOLD_MS` publishes exactly one PeepOS short-START lifecycle request; `thUI` enters the shell and `thRuntime` preserves the package
- reaching `KNOB_INPUT_START_SYSTEM_MENU_HOLD_MS` publishes no package press and requests the PeepOS system menu; the package is suspended in RAM only after `thRuntime` acknowledges the bounded suspend request
- continued hold advances through shipping preparation, warning, imminent, panel-clear, and hardware-shipping thresholds without requiring a release after the menu opens
- START never generates repeat events

While interaction is `INACTIVE`, a short START release remains the temporary
Platform-owned activation gesture. It restores interaction with the retained
package and never becomes a package input event.

| Overlay State | Meaning |
|---|---|
| `START_IDLE` | Start not pressed |
| `START_NORMAL_PRESS` | Short press window |
| `START_SYSTEM_MENU` | One system-menu request published |
| `START_RELEASED` | Released; no shutdown cancellation or automatic resume |

START uses existing EXTI-assisted debounce and ThreadX ticks. At the configured
system-menu threshold (currently 2000 ms), publish one menu request and disarm
further hold checkpoints. Continued hold never initiates software shutdown.
Release after a menu hold does not publish a short press. Short presses retain
their system lifecycle routing. At a resumable shell root, a short START asks
`thUI` to resume through the existing bounded Runtime handoff. At an eggless or
non-resumable shell page it is consumed without creating a package event.

Normal shutdown is SYSTEM / SHUT DOWN, confirmed with A. One request to thPower
admits/stops runtime work, quiesces owners with bounded acknowledgements, clears
the display, and requests software shipment. Failure prevents shipment and does
not automatically resume runtime. Low-battery policy remains independent.

The ADP5360's existing 12-second MR emergency shipment behavior is unchanged.
Firmware does not promise preparation before that hardware override. The former
5/9/11/11.9-second software phases and their knobs are removed. Historical START
phase captures are not acceptance evidence for this new path.

## Logical Event Model

Platform may publish:

- `INPUT_BUTTON_DOWN`
- `INPUT_BUTTON_UP`
- `INPUT_BUTTON_PRESS`
- `INPUT_BUTTON_LONG_PRESS`
- `INPUT_BUTTON_REPEAT`
- `INPUT_BUTTON_CHORD`
- `INPUT_BUTTON_STUCK`
- `INPUT_BUTTON_MAINTENANCE`


Payload should include:

- button ID
- active level
- duration in ms
- repeat count
- chord mask
- timestamp
- source, such as normal, wake, maintenance, or power intent

Exact payload shape belongs in [[Interface_Control_Document]].

## Wake Policy

| Button | Wake Policy |
|---|---|
| `BTN_START` | Platform-owned shell enter/resume while active; Platform-owned package activation while inactive; never package input |
| `BTN_A` / `BTN_B` / `BTN_L` / `BTN_R` | normal declared package wake/input sources while `ACTIVE`; target policy may classify a supported button or chord as the system activation gesture while `INACTIVE` |
| `BTN_BOOT` | ROM bootloader before app if sampled high at reset; otherwise application-visible maintenance/recovery only, not normal input |

`BTN_START` does not publish software shipping intent; shell shutdown is an explicit UI action.

## PeepOS Interaction State Overlay

PeepOS always owns an interaction state that is independent of whether the CPU is awake or in STOP. While `INACTIVE`:

- only target-qualified system activation gestures are admitted for normal interaction
- HW6 initially uses `BTN_START`, while target policy may later admit another button or a classified chord such as `BTN_L + BTN_R`
- buttons, encoder, and joystick activity not belonging to the admitted activation gesture are not delivered as package input
- the physical activation gesture is consumed by the system overlay
- normal package focus is restored only after wake/resume and activation routing complete
- Engine receives symbolic `DEVICE_INACTIVE` and `DEVICE_ACTIVE` lifecycle events rather than the consumed physical gesture
- Start long-hold/shipping behavior remains Platform-owned and takes precedence over package bindings

The package chooses a declared inactive route and may style the inactive presentation. It cannot disable system inactivity handling or select the timeout or physical activation gesture. The Platform owns the timer, wake mask, gesture classification, suppression, debounce, and activation ordering.

## Mode Behavior

| Context | Button Policy |
|---|---|
| `SHELL` | normal Start/A/B/L/R input; maintenance handling for application-visible `BTN_BOOT` |
| `STATE_SCENE` | declared focus/wake set, including release-qualified short `START`, is admitted while `ACTIVE`; bounded input work settles and yields again |
| `SEQUENCE_SCENE` | focus-controlled button set; declared repeats/chords are allowed only when they fit the realtime timeline budget |
| `PROGRAM_SCENE` | focus-controlled button set; declared repeats/chords are allowed only when they fit the realtime frame budget |
| `INSTALLER` | local navigation subset only; Start power intent remains active |
| `INACTIVE` overlay | only target-qualified system activation gestures are admitted; all other normal package interaction is suppressed |

## Validation Cases

1. active-high buttons debounce correctly, survive quick taps, and emit press/release duration
2. active-low Start debounce correctly emits normal press/long press
3. repeat generation can be enabled and ignored by focus policy
4. chord window emits raw chord masks without Platform action mapping
5. `BTN_BOOT` is excluded from Engine/Game input and early BOOT0 ROM entry is not claimed as firmware-handled
6. START hold opens shell once; longer holds do not publish software shutdown phases
7. START release after menu entry neither cancels shutdown nor resumes the package
8. stuck button suppresses repeat spam and emits fault
9. wake from Start works from supported low-power modes
10. optional wake buttons obey Platform policy
11. `INACTIVE` admits only the target-owned activation gesture for normal interaction wake; HW6 initially uses Start
12. the physical activation gesture is consumed and does not leak into the package action stream

Related:

- [[Input_Index]]
- [[Subsystem_State_Machines]]
- [[HW6_Pin_Ownership_Matrix]]
- [[HW6_Wake_Sources]]
- [[Power_and_Sleep_Policy]]

### API164 compatibility clarification (2026-11-29)

Short START shell enter/resume is firmware policy, not a package API opt-in. It
also applies to compatible older eggs; the user confirmed it after reinstalling
an older egg on current firmware. An incompatible installation receipt requires
reinstalling the egg and does not change button semantics. Inactive interaction
still consumes the first START for focus restoration. Authored pause screens
use Menu components, not `exit_to_shell`; that legacy action remains preserved
but is deprecated for pause and not supported by installed machine export.

## Short/long authoring extension (API166 worktree)

See [[Button_Gesture_Lifecycle_Contract]]. A/B/L/R additionally publish event 7,
Short Press, before Release for a gesture shorter than the long threshold.
Existing Press/Hold/Repeat identities and START ownership remain unchanged.
Native regression coverage includes all four buttons, threshold equality,
delayed release servicing, quick taps, wrap and focus quarantine. Hardware
qualification of this extension remains pending.
