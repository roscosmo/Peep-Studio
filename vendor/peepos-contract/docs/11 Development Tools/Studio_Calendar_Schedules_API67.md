# Studio Calendar Schedules API 67

Historical increment: API 68 supersedes the export restriction described below.
See `Studio_Machine_Calendar_Export_API68.md` for current runtime/export discovery.

## Integration Boundary

Machine scenes can author and preview expanded local calendar schedules. Public
machine calendar export remains disabled pending hardware validation. Do not use
the internal encoder from Studio or interpret host preview as hardware evidence.
No firmware changes or new hardware evidence accompany this API increment.

Discover `service.hello.scene_machines.calendar_schedules` and the active scene's
`scene_capabilities[scene_id].calendar_schedules`. These advertise host editing
and preview true, runtime/export false, and the mode/field bounds. Continue using
whole-project build issues and `export_ready`; calendar packages still report
`MACHINE_TIMER_UNSUPPORTED`. Existing supported machine packages export unchanged.

The older `service.hello.state_scene_graph.calendar_schedules` remains the legacy
non-machine contract: one calendar, daily/today_offset/next_occurrence only.
Do not use that record to override machine-scene discovery.

## Source And Commands

Use existing `event_binding.add` / `event_binding.update` with a complete
`event_binding` record. Connect its stable binding ID through `machine_logic`
`timer_receivers` and routes using existing `scene.machines.set`. Submit related
binding and graph changes in one `project.apply_commands` batch. Undo/redo and
save/reopen preserve the declarations; no new node type or editor workaround.

Example: next Sunday at 1 pm, once:

```json
{
  "kind": "event_binding.add",
  "scene_id": "pet",
  "event_binding": {
    "binding_id": "sunday_check",
    "event_type": "time.local_schedule",
    "configuration": {
      "mode": "next_weekday",
      "weekday": 7,
      "time_of_day_seconds": 46800
    }
  }
}
```

For every Sunday and Monday at 1 pm use:

```json
{"mode": "weekly", "weekdays": [7, 1], "time_of_day_seconds": 46800}
```

- `weekday`: integer 1..7, Monday=1, Sunday=7, next_weekday only.
- `weekdays`: 1..7 unique integer entries in that range, weekly only. List order
  does not change execution order. Empty/duplicate/out-of-range values reject.
- `time_of_day_seconds`: integer 0..86399 for every calendar mode.
- Existing daily, today_offset and next_occurrence retain their meanings.
- `day_offset`: integer 0..32767, nonzero only for today_offset.
- Eight combined authored relative/calendar bindings per machine scene.
- Calendar bindings are not targets of relative start/restart/cancel actions.

## Semantics

Schedules belong to the active scene's Logic workspace. Fresh entry registers
anew, including retained-state return. Leaving cancels pending work; inactive
scene logic never runs. No package schedule or last-processed-day bookkeeping.

Next weekday/time is strictly future: Sunday at exactly 1 pm resolves to next
Sunday. A one-shot chooses its deadline once, not again after clock edits.
Recurring selected weekdays choose the next future selected day. Clock edits skip
crossed occurrences; they do not replay historical events. Local years 2000..2099,
no timezone conversion or daylight saving rules. Literal date modes are deferred.

Shell suspension pauses relative timers but calendar time continues. Resume
delivers at most one pending occurrence per calendar binding, oldest first, then
binding order for ties. Recurrence then advances to the next future selected day.
False guards/unhandled events consume the occurrence. No implicit retry.

Preview uses `project.preview_set_local_time` and explicit advance calls, not the
computer clock. `local_time.calendar_deadline_ms` summarizes the earliest deadline;
`local_time.calendar_schedules` contains binding_id, deadline_ms and consumed for
each calendar. This does not imply a periodic device clock display or polling.

Fixed-cadence relative repeat remains a separate unfinished increment. It must
not be advertised as implemented by this calendar addition.
