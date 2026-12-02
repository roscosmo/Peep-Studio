# Shell and UI Navigation State Machine
This document defines explicit state machines for shell flow, focus/navigation behavior, and modal interaction.

Shell settings, first setup, calibration, and package-management ownership are defined in [[Shell_Settings_Calibration_Contract]].

---

## Scope

### Incompatible installed receipt (2026-11-29)

Boot and explicit Play show `REINSTALL REQUIRED` / `OS UPDATED` when the newest
committed installation has an incompatible receipt revision or target profile.
The package browser has no Play/Resume action in this state. B returns through
normal package navigation; Install validates the selected source egg and writes
a fresh receipt. Stored package bytes are preserved, no automatic revalidation
is attempted, and an older journal entry is never substituted. Receipt revision
26 invalidates the pre-prefab-timer retained layouts. Native coverage passes.
On 2026-11-29 the user confirmed the reinstall-required message, successful
reinstall and launch, short START shell entry, shell resume and return to STOP2.

### Landing / pause page (2026-11-23)

HOME is the shell-owned landing page, using the supplied landing reference.
A always opens the System grid. B resumes the retained paused game; its button
and Back label are absent when Resume is unavailable. Directional input has no
landing selection. Explicit runtime exit and shell entry without a paused game
use this page; eggless remains a separate existing route awaiting its own design.

The clock displays Power-supplied local 24-hour HH:mm, or --:-- when unavailable.
The battery number is percent from the published fuel SOC snapshot, admitted
only with a successful SOC register read, a present battery and value 0..100;
otherwise it shows --. No UI/display peripheral reads are introduced.
The colon uses Display's full-scene LPBAM waiting path during STOP2. Minute
refresh is a Power-owned shared RTC deadline, never a shell polling timer.
Fresh entry, return from System/time editing and restoration sample time before
publishing; late/hidden-session replies cannot repaint a later page.

Host compositor, complete-cycle admission, navigation and minute bridge checks
cover this implementation. Hardware acceptance, 2026-11-23: the user confirmed
landing entry with time/battery, paused-game Resume, System grid access, return
to STOP2, and waking to increment the displayed minute. The user reported all
requested checks pass. This is functional acceptance, not a current measurement.

### System grid (2026-11-23)

Time editor update (2026-11-24): the Time/date icon opens an hours/minutes-only
draft editor, initially selecting hours. HH:MM stays visible with a fixed
selection underline. Left/right or L/R switches fields; up/down adjusts;
A saves and B cancels. Date is retained internally, with no date controls;
explicit Save zeros seconds. Loading/saving, matching owner acknowledgements,
late-reply suppression and STOP2 eligibility retain the existing policy.
Historical year-first controls are superseded by this layout. See
[[HW6_System_Time_Bringup]] for the storage/retention audit and verification.

The System menu is a Platform-owned 3x2 icon grid: Joystick, Time/date,
Sound / USB Flash, Install, Shutdown. This replaces the scrolling SYSTEM list
described in historical bring-up notes below. Status is removed from normal
navigation; diagnostic infrastructure remains available.

Fresh entry selects Joystick. Subpage return restores its icon. Four-way
navigation stops at edges; L/R move through row-major order without wrapping.
A invokes the existing workflow; B returns to the shell entry screen. USB Flash
requests MSC. Install (including the entry-screen Packages shortcut) requests a
metadata-only list of staged eggs and preserves the paused package and Resume.
Up/down or L/R selects a filename; A opens REPLACE GAME confirmation. B returns
to the list, then to the grid, without changing the game. Only A on confirmation
retires the package, validates the selected file and starts installation. An
empty list has no install action. The first text-only browser displays one
selected filename with its position/count; visual redesign remains separate.
Sound currently
shows a static Volume/Coming Soon page. Volume is deferred.

Only the selected icon animates, restarting at frame one on selection. Other
icons hold frame one. There is no outline, inversion, or legacy blinking cursor.
Title, icons and selected-item label use firmware-owned artwork and layout;
package maps, scene loading and gameplay state are not dependencies.

Host tests cover grid navigation, Sound/Calibration return, USB/scan actions,
and complete LPBAM cycle admission. Physical navigation, sleep/wake animation
continuity and paused-game Resume require target verification.

Defines:
- shell page-flow state machine
- navigation/focus state machine
- modal dialog and input-entry state machine

Does not define:
- runtime host lifecycle handoff rules (see [[Runtime_Host_Contract]])

---

## 1) Shell Flow FSM

States:
- `SHELL_BOOTSTRAP`
- `SHELL_HOME`
- `SHELL_MENU`
- `SHELL_SETTINGS`
- `SHELL_TIME`
- `SHELL_DIAGNOSTICS`
- `SHELL_CALIBRATION`
- `SHELL_PACKAGE_BROWSER`
- `SHELL_RUNTIME_HANDOFF`
- `SHELL_ERROR`
- `SHELL_SHUTDOWN`

Key events:
- `EV_BOOT_COMPLETE`
- `EV_NAV_HOME`
- `EV_NAV_MENU`
- `EV_NAV_SETTINGS`
- `EV_NAV_TIME`
- `EV_NAV_CALIBRATION`
- `EV_NAV_PACKAGES`
- `EV_LAUNCH_RUNTIME`
- `EV_RUNTIME_RETURNED`
- `EV_SHELL_FAULT`
- `EV_RECOVER_OK`

Rules:
- When a valid installed package is available, normal boot launches its declared
  entry scene. The PeepOS shell is not the default landing experience.
- Eggless boot, package-load failure, short START, and a compatibility-source
  package `exit_to_shell` action may enter the PeepOS shell. `exit_to_shell` is
  deprecated as a pause mechanism; authored pausing menus own that job.
  Low-battery recovery retries normal boot package arbitration.
- Shell navigation must not depend on a healthy package runtime. Visible HOME,
  MENU, SETTINGS, TIME, DIAGNOSTICS, CALIBRATION and PACKAGES pages own button and joystick input
  even when the runtime class is NONE or the package lifecycle is ERROR.
  Runtime-owned pages do not acquire shell focus merely because loading failed.
  Explicit operation locks, power/shutdown overlays and MSC ownership still win.
- A failed boot or PLAY clears the failed package's active context and restores
  `SHELL / REACTIVE / RUNNING`. `PACKAGE_LAUNCH_ERROR` shows the recoverable
  package error prompt, with no RESUME target. B returns to the package tools;
  START reaches the shell menu. Neither action retries or erases the bad egg.
  Terminal installer failures also return runtime ownership to the shell while
  retaining their failure event/status for diagnostics.
- Bad eggs are not fatal shell faults: they must not use the navigation-locked
  `SHELL_FAULT` page or the `RECOVER_OK` boot-retry path. A real platform fault or
  blocking power overlay must not be dismissed by a package failure notification.
- Runtime launch requests are legal from boot arbitration, the shell root, or
  `SHELL_PACKAGE_BROWSER`.
- Explicit runtime exit routes through `SHELL_RUNTIME_HANDOFF` before the shell
  root. It must not route through diagnostic HOME content.
- While a STATE package is active, `B` belongs to the package graph. An
  unhandled `B` press remains ignored; it does not implicitly exit runtime.
- SYSTEM includes SHUT DOWN after STATUS in the existing scrolling list. A
  submits one request; there is no countdown or release-to-cancel behavior.
  Display transfers POWERING OFF and acknowledges success before subsystem
  preparation starts. Power provides the display clock grant directly while
  waiting for Display, including during owner quiescence; Display must not wait
  for a queued clock request that the waiting Power thread cannot service.
  Queued ordinary menu renders cannot overwrite the shutdown presentation.
  After preparation, Display explicitly clears the panel and acknowledges the
  completed clear before Power requests shipment. No fade-out is used as proof
  of clearing. A failed message transfer, preparation, or clear prevents shipment.
  Preparation failure shows the shell fault page rather than resuming the game.
  Hardware check: user confirmed menu shutdown succeeds and the next boot
  restarts the installed egg. This does not establish a measured shipment current.
- A short `START` release enters PeepOS without resetting the package.
  `thRuntime` suspends the package state in RAM, then the system root exposes
  `RESUME`, system navigation, and package management. Short `START`, `B` at
  that root, and the explicit `RESUME` action all resume the suspended package.
  The existing system-menu hold threshold remains a fallback entry gesture.
- MSC entry and package installation discard a suspended package before storage
  may replace package bytes. Package scanning is non-destructive and may leave
  the resume action available.
- The internal machine host uses a retained UI/Runtime handoff rather than the
  generic blocking Runtime ACK. Shell entry first drains accepted work, then
  stops/discards package audio, then exposes RESUME. Resume transfers the UI page
  before publication, but input remains closed until the preserved scene is
  published. It does not re-enter states, reset relative timers or replay SFX.
  Power and shell requests serialize; failures retain machine storage. Installer
  entry and explicit package return may retire only a paused machine bank with
  no outstanding control handoff and positive stopped-owner evidence. Normal
  machine installation is still disabled pending the remaining host integration.
- Reader-backed Resume must rebind any stopped clip/effect producer through
  `PS_HW6_EffectPlayer_BindInstalled`, retaining the same verified reader and
  frame attachment. A resident blob/catalog is deliberately absent. The resident
  binding is only for resident playback; Resume must not manufacture a RAM copy
  or re-enter the Scene to recover the presentation.
  Regression recorded 2026-10-13: both the canonical pet and Scene Exits fixture
  showed PKG ERROR after shell Resume on two units. The captured 3,424-byte
  fixture had Resume token/reason/status `2/7/1`, claimed/completed/delivered,
  no expiry/cancellation, followed by successful recovery/retirement and an
  empty host. Empty playback probes were cleanup results, not the initiating
  error. Native reader-only reproduction fails at Host Resume with the old
  unconditional resident binding. The corrected path is covered for an idle
  bound player and a paused finite clip, including retained source/attachment,
  unchanged Scene activation and completion after only the remaining duration.
  Hardware follow-up, 2026-10-13: after the updated FW0 build and requested
  shell/Resume, mid-meal continuation and normal-animation/STOP2 checks, the
  user reported "yes fixed, no other issues seen". This records functional
  acceptance of the correction, not measured latency or current. Five focused
  native tests pass; FW0 builds with unchanged RAM/SRAM4 usage.
- HW6 TIME is an optional draft editor under SYSTEM. It replaces the current
  SETTINGS placeholder row, not calibration/package access. Entry reads once;
  only explicit Save writes through thPower. Cancel abandons a draft without
  writing, except it is unavailable after Save has already been submitted.
  Completion is session-scoped and cannot reopen a closed page. Power overlays
  still take precedence. See [[HW6_System_Time_Bringup]] for controls and evidence.
- HW6 SYSTEM adds STATUS after TIME, CALIB and PACKAGES. The three-row viewport
  scrolls to the fourth item; existing package access is preserved. STATUS has
  Power, Boot and Fault views, selected with L/R or joystick up/down. B returns
  to the STATUS menu item. A redraws the latest owner-published snapshots without
  requesting peripheral work. The page adds no polling or cursor animation and
  remains eligible for the existing held-display sleep path. Power overlays and
  operation locks still take precedence. See [[HW6_Field_Diagnostics]].

---

## 2) Navigation and Focus FSM

States:
- `NAV_IDLE`
- `NAV_FOCUS_ACTIVE`
- `NAV_MODAL_ACTIVE`
- `NAV_TEXT_INPUT`
- `NAV_NUMERIC_INPUT`
- `NAV_TRANSITION_LOCK`

Key events:
- `EV_INPUT_ACTION`
- `EV_FOCUS_MOVED`
- `EV_OPEN_MODAL`
- `EV_CLOSE_MODAL`
- `EV_OPEN_TEXT_INPUT`
- `EV_OPEN_NUMERIC_INPUT`
- `EV_SUBMIT_INPUT`
- `EV_CANCEL_INPUT`
- `EV_PAGE_TRANSITION_BEGIN`
- `EV_PAGE_TRANSITION_END`

Rules:
- Focus moves are blocked in `NAV_TRANSITION_LOCK`.
- Page navigation events are blocked while in text/numeric entry states unless explicitly allowed.

---

## 3) Modal and Confirmation FSM

States:
- `MODAL_NONE`
- `MODAL_CONFIRM`
- `MODAL_ALERT`
- `MODAL_ERROR`
- `MODAL_DISMISSING`

Key events:
- `EV_MODAL_SHOW_CONFIRM`
- `EV_MODAL_SHOW_ALERT`
- `EV_MODAL_SHOW_ERROR`
- `EV_MODAL_ACCEPT`
- `EV_MODAL_CANCEL`
- `EV_MODAL_TIMEOUT`
- `EV_MODAL_DISMISSED`

Rules:
- Modal states preempt normal page focus handling.
- Dismiss completion must be explicit (`EV_MODAL_DISMISSED`) before input routing returns to page context.

---

## Required Integration

- `thUI` owns transitions for these FSMs.
- `thInput` supplies actions only; it does not decide page semantics.
- Transition logging must include state and triggering action/event.

---

## HW6 FW0 Router Bring-Up Status

On HW6 unit 001, FW0 has a first shell router integrated with `thUI`,
`thInput`, and `thDisplay`:

- `thUI` owns page transitions for BOOT, HOME, MENU, SETTINGS, CALIBRATION,
  PACKAGES, RUNTIME, ERROR, and SHUTDOWN pages
- `thInput` supplies generic button events (`BTN_A`, `BTN_B`, `BTN_L`,
  `BTN_R`); it does not publish universal enter/back actions
- `thUI` maps those generic events contextually: A selects/advances, B backs
  out, and L/R move focus when joystick navigation is unavailable
- awake joystick messages preserve the canonical eight-way candidate alongside
  one deterministic four-way shell action. Diagonals retain the previous valid
  axis, then use normalized magnitude, then a fixed horizontal tie-break.
- the FW0 input focus resolver keeps shell-page buttons and joystick directions
  on `thUI` independently of package health; shutdown and MSC retain overlay
  handling, and running package pages receive logical events through `thRuntime`
- display presentation is routed through `thDisplay`; the UI does not touch the
  display peripheral directly
- product HOME is the installed package entry scene; boot keeps the bootstrap
  presentation until that scene is active, and enters the shell only when the
  package is unavailable
- bounded shell/router work publishes `REACTIVE_TRANSACTION_ACTIVE` through
  `thPower` and releases it after the UI transaction returns

The measured UI router prints showed the earlier diagnostic HOME reached from
BOOT, display render requests completed, and later button navigation reached the calibration page
with nonzero generic button counts. The user also physically confirmed A/B/L/R
navigation on the display. FW0 evidence `EV-HW6-20260813-P1-UICLOCK-046`
adds target validation that HOME dispatch and a helper-queued `NAV_MENU`
transaction both requested and released UI reactive clock intent through
`thPower`, then settled with requester cap `UI=0x0` and `STOP2 ready=1`.

This is an FW0 shell scaffold, not the final renderer or final menu system. The PACKAGE menu currently has two explicit items: `USB FLASH` and `PACKAGE INSTALL`. `USB FLASH` requests the normal MSC enter/exit service through `thUI` -> `thStorage`; when MSC exits, the user returns to the PACKAGE menu. `PACKAGE INSTALL` explicitly asks `thStorage` to scan the reclaimed staging volume. A on a valid package prompt installs the staged `.egg` into the persistent A/B store. A on an installed prompt launches the installed STATE scene. Reclaim itself must not scan, install, launch, or prompt just because files were copied. This is a caller of the storage service, not a second USB ownership path. FW0 runtime evidence `EV-HW6-20260813-P1-RUNTIME-044` records the earlier package-transfer flow as an `INSTALLER` runtime overlay that returns to `SHELL`; product behavior now keeps MSC transport, package scan, package install, and package launch as separate user decisions.
The former router `HOME` page is a 3x3 joystick diagnostic retained only for
explicit bring-up. It is not product HOME and is not part of normal boot.
Product HOME is always the active package's declared entry scene.
FW0 now has the first input focus split for that handoff: generic A/B/L/R logical presses remain UI-owned while `SHELL` or `INSTALLER` is current, and while a system overlay such as shutdown or MSC is active. `LP_GRAPH`, `LP_MODULE`, and `RT_SCENE` route to a `thRuntime` input stub so package code can later interpret the same generic events contextually. HW6 validation confirmed normal menu navigation still targets `thUI`, and a reactive package stub press targets `thRuntime` without driving shell navigation.

When no validated `.egg` package is installed or selected, the Platform-owned
default package view is the `eggless` state. `eggless` is shell content, not a
package scene type and not a synthetic package. Installing or selecting an
`.egg` replaces that empty-package view through the normal package activation
path.

FW0 probe version 22 adds a matching system-action admission layer for shell actions that start system overlays. `thUI` still owns the page action, but before MSC enter or package-install-stub actions are queued, the admission layer checks whether another system overlay is active and whether a package runtime must be suspended first. Active package runtime classes are suspended through `thRuntime` with a bounded owner ACK before the action is allowed. MSC exit stays allowed while the MSC overlay is active so the user always has a local escape path. HW6 evidence `EV-HW6-20260814-P1-ADMISSION-053` validates the dry-run path: reactive package stub entered `LP_MODULE / REACTIVE / RUNNING`; MSC-enter admission reported action/result/reason/status `1 / 2 / 3 / 0x0`, counts `request/allow/deny/suspend = 1 / 1 / 0 / 1`, and `thRuntime` moved to `SUSPENDED` with suspend count `1` and zero runtime queue errors.

The joystick calibration page now provides the guided neutral, cardinal, sweep,
review, and protected persistent-save flow. Final product artwork and tuning
remain separate from the validated control path.

The earlier START prep/warning/imminent/cancel scaffold is retired. Its historical
hardware checks do not validate the replacement SYSTEM / SHUT DOWN transaction.
START is Platform-owned. Short release enters or resumes the shell, the retained
hold threshold remains a shell-entry fallback, and the PMIC's independent
emergency hold remains. No START lifecycle event is delivered to a package.

## Validation Cases

1. page stack and back behavior remains deterministic
2. modal preemption blocks unintended page actions
3. text/numeric entry does not leak navigation actions
4. runtime handoff/return restores shell state cleanly
5. invalid transitions are rejected and logged
6. Menu shutdown blocks normal page navigation while POWERING OFF is displayed
7. POWERING OFF completes before preparation; clear completes before shipment;
   any failed stage shows a fault without requesting shipment
