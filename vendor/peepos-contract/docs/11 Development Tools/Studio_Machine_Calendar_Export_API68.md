# Studio Machine Calendar Export API 68

API 68 enables normal public machine-calendar package export. Machine target
profile `hw6_machines_resident_v1` revision 6 remains development-restricted.
Firmware behavior and package encoding are unchanged from the API 67 bench.

## Current combination limits and browser evidence (2026-11-29)

The actual API164 worktree browser worker accepts public `time.local_schedule`
bindings, builds an ordinary terminal-order Scene, and pauses at a timer
breakpoint before the calendar response. The locally packaged committed API161
baseline behaves the same. This disproves a blanket claim that those targets
reject every RTC/calendar schedule. The API164 worker also builds and starts a
map Scene with a calendar and no Menu.

Adding a V2 pause Menu to that map Scene leaves the source editable but rejects:

- Preview: `PREVIEW_START_FAILED`, containing
  `MENU_COMPONENT_PREVIEW_UNAVAILABLE: calendar reconciliation is not connected to component pause`.
- Build: `PACKAGE_NOT_READY`, with `SMG1: MENU_LIST_DEVICE_UNAVAILABLE` at
  `scenes[main].menu_component` and the same calendar-reconciliation reason.

Switching only the calendar binding to a relative timer makes that map/Menu
combination build and pass timer Pause next. Menu presence is relevant even when
the menu is closed. Negotiating `scope_host` without an authored menu is allowed.
Non-map Menu export also has a separate admission restriction; do not infer
general non-map Menu support from this map-based positive control.

These refusals have explicit implementation gates in `menu_component.preview_reason`,
`execution_scope_source.readiness_issues` and `execution_scope_wire.compile_execution_scopes`.
Calendar-aware scope reconciliation must be connected through preview, export
and installed execution before removing them. Relative timers freeze with their
gameplay scope; calendar deadlines follow local clock time and must be reconciled
according to the calendar contract. Debugger Pause everything freezes simulated
time instead. Do not bypass readiness, substitute a relative timer, or add relay
logic as an automatic conversion of an authored calendar.

GUI subsequently supplied its exact API159 rejection at source revision
`06d9e76c4ad443f53ec41a0f9171406a65380c45`: an ordinary `terminal_order_v1`
Scene without a Menu rejects `event_binding.add` for daily `rtc_wait` at 43201
seconds with `AUTHORING_STRUCTURE_INVALID`. This is a separate, older schema
defect, not the Menu limitation. At that revision, `state-scene-v2.schema.json`
delegates event bindings to the V1 schema, whose event-type enum contains only
`time.state_entry_elapsed` and `time.scene_elapsed`.

API161 commit `bb276f87e66660cb6ad272ce00e95c51692078dd` replaced that inherited
binding schema with V2 definitions admitting `time.local_schedule`. The tested
API161 baseline and API164 candidate include this correction. GUI needs a
qualified newer browser artifact and matching contracts; changing only a local
Python checkout or GUI validation does not update its bundled worker. No Studio
checkout was inspected; diagnosis used the pasted request/error and OS history.

Broad `calendar_schedules.supported` flags describe a feature family, not every
combination; current discovery does not clearly expose the Menu exclusion.

See [[Preview_Debugger_Foundation]] for the tested Pause next sequence, clock-edit
policy, hashes and qualification limits. Relative trap hardware evidence is in
[[Prefab_Timer_Trap_Hardware_Fixture]]; it does not qualify calendar schedules.

## Discovery And Commands

- `service.hello.scene_machines.calendar_schedules`: runtime/export true.
- `scene_capabilities[scene_id].calendar_schedules`: per-scene discovery.
- `service.hello.package_export.machine_profile.calendar_schedules`: true.
- Use existing `event_binding.add/update` and `scene.machines.set` commands.
- Check whole-project build issues and readiness before `project.build_package`.
- No frontend encoder, scheduler or budget workaround is required.

## Supported Contract

`time.local_schedule` supports `daily`, `today_offset`, `next_occurrence`,
`next_weekday` and `weekly`. API 67 configuration fields remain unchanged:
seconds of day 0..86399, day offset 0..32767, weekdays Monday=1 through Sunday=7.
Weekly selections are a nonempty list of unique weekdays.

Each scene has at most eight combined relative and calendar schedules. Calendar
events have explicit machine recipients. They are scene-owned, not package-wide.
Scene exit cancels them; re-entry registers afresh, including retained machines.
Shell suspension preserves calendar deadlines and coalesces each schedule to one
pending occurrence for resume. Clock edits skip crossed occurrences. Unset time
does not invent a clock. Calendar bindings do not support relative timer actions.
Fixed-cadence relative repeat timers are not part of this increment.

The legacy non-machine V2 calendar capability remains unchanged.

## Evidence And GUI Handoff

The internal 2428-byte calendar bench has hardware-confirmed autonomous visible
delivery, shell-deferred delivery and scene-exit cancellation. See
`HW6_Machine_Calendar_Bench.md` for scope and counters. This is not hardware
coverage of every mode or a current measurement.

Public export is checked against that exact artifact:
`b4ccecf9dd454181ff2361472fcbf017b1ebdd1eb5db0c400d26426f98ec08bf`.
GUI may now integrate authoring and normal export, preserving capability-based
controls. A Studio-produced artifact still needs its integration hardware check;
public-artifact hardware validation remains pending.
