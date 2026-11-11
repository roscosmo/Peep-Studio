# Studio Machine Calendar Export API 68

API 68 enables normal public machine-calendar package export. Machine target
profile `hw6_machines_resident_v1` revision 6 remains development-restricted.
Firmware behavior and package encoding are unchanged from the API 67 bench.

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
