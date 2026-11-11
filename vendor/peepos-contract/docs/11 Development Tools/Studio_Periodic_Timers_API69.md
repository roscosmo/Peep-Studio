# Studio Periodic Timers API 69

Historical introduction: API 70 supersedes the export restriction after HW6
validation. See `Studio_Periodic_Timers_API70.md`; semantics remain unchanged.

API 69 adds explicit periodic mode to machine-scene relative timers. Source
editing and preview are available. Periodic runtime/export discovery remains
false pending a readable hardware bench; normal package export reports
`MACHINE_PERIODIC_EXPORT_UNSUPPORTED`. Existing one-shot and calendar exports
remain enabled under their existing profile.

## Source And Discovery

Use existing `event_binding.add/update` commands, not a new node type or scheduler.
For `time.scene_elapsed` or `time.state_entry_elapsed`, configuration accepts
optional `mode`: `one_shot` (default) or `periodic`. Delay remains `delay_ms`,
within existing 10..86400000 ms native bounds. Only scene timers accept
`start_policy`: `scene_entry` (default) or `action`. This extension requires scene
machines; legacy scene timers do not accept the new field.

Example scene timer configuration:

```json
{"delay_ms": 60000, "start_policy": "scene_entry", "mode": "periodic"}
```

Discover `service.hello.scene_machines.relative_timers` and
`scene_capabilities[scene_id].relative_timers`. The nested `periodic` capability
reports runtime/export false and `pending_hardware_validation`. Combined relative
and calendar capacity remains eight per scene. GUI must use whole-project build
issues and readiness; no private encoder workaround is permitted.

## Behavior

- First occurrence is one interval after arming. Subsequent deadlines stay on
  the original cadence, independent of handler/display completion.
- Late service delivers one occurrence and skips missed intervals to the next
  strictly future cadence point. False guards do not cancel recurrence.
- Start on an active timer preserves cadence. Restart deliberately replaces it
  from current running time. Cancel stops recurrence. An automatic periodic
  handler therefore does not need an authored Restart action.
- State-scoped timers cancel/rearm with their receiving state lifetime. Scene
  timers survive local state changes. Scene exit cancels all timers.
- Shell pause freezes relative time; Resume preserves remaining duration.
- Preview advances virtual time chronologically, with synchronous transactions.
  A large ordinary advance can contain several legitimate occurrences; a late
  service sample coalesces missed ones. No real-time background polling is added.

## Native Encoding And Evidence

Internal `_periodic=True` lowering emits SMG1 revision 3 only when needed. Record
sizes are unchanged. The final timer byte becomes flags: bit 0 start-on-entry,
bit 1 periodic, all other bits zero. Revision 3 requires at least one periodic
timer and permits zero to eight flowcharts. Revisions 1/2 retain their old meaning
and byte output. MGS1/MPR1 presentation formats are unchanged.

Native and Python readers reject unknown flags, empty periodic revision-3
payloads and attempts to put periodic flags into older revisions. Old firmware
rejects revision 3, rather than silently interpreting periodic as one-shot.

Tests cover public source edit/save/reopen/undo/redo, readiness restrictions,
preview/native replay, malformed wire data, and an encoded package with delayed
display acknowledgement, queued input and pause/resume. No new hardware result
is claimed. The next step is the readable hardware bench before public export.

Verification: 96 targeted authoring, preview, wire, native package, effects and
calendar regression tests pass. Debug build passes with RAM 726872 bytes
(unchanged), ROM 678288 bytes and SRAM4 15480 bytes. Existing public pet, effects
and calendar fixture bytes remain unchanged.
