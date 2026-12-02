# Emulated PeepOS system time — 30 November 2026

Logic → Debug now includes a clock inspector. It shows returned committed local time, separately shows pending transaction time, and labels the clock Advancing/Frozen. Dates are civil local time without host timezone/DST conversion, within the device's 2000–2099 range.

The date/time field is a local Studio testing preference, independent of source, Save, history and Build. Use current time copies the computer's local date/time into that field once; Set time explicitly applies it. Time unavailable sends null. There is no host-clock polling or implicit clock initialization.

Clock editing requires an idle paused preview, with no pending response or held/queued input. The host stops the idle debugger, calls `project.preview_set_local_time` with fresh project/preview revisions, then reattaches inspection and restores mode/breakpoints. It never executes a pending response to allow editing. Existing Play/Pause/Pause Next time advancement remains authoritative; inspection time is not caught up later.

Setting across a scheduled occurrence skips it. To test expiry, set before the deadline and use Play or Pause Next. The field remains a draft through Stop/restart; it is not applied late after Scene entry.

## Confirmed startup dependency for OS

Runtime: API165/protocol 1, `e455c1dd078cadf64286905d5ba9a4101b6a712c`.
Setting time and then resetting preview loses the mapping (`local_time.valid: false`, `milliseconds_since_2000: null`, debugger `committed.local_ms: null`). The documented reset options have no initial-clock field. An explicit public probe confirms rejection:

Operation: `project.preview_reset`

```json
{"project_revision":10,"scene_id":"main","scope_host":{"version":1},"debug_mode":"logic","local_time":"2031-04-05T07:59:00"}
```

Error: `OPERATION_PARAMS_INVALID: operation parameters do not match the service API`

```json
{"missing":[],"unknown":["local_time"]}
```

Request to OS: expose an optional initial local-time mapping on reset (including unavailable/null), applied before Scene-entry evaluation and before the first debugger checkpoint. Preserve ordinary reset behavior when omitted. This lets Studio restart a test at an authored testing time without editing game source, replaying startup, or setting time inside a pending transaction.

Evidence: `dist-test/debugger/calendar-rejection-evidence.json` contains the exact public request/error, runtime identity, committed/pending times and calendar tests. The old filename now captures successful calendar admission. `clock-ui-tests.log` and `emulator-clock.png` cover the mounted inspector. No firmware, local OS source or user projects are modified.

Verification: actual-worker calendar deadline, pending-edit refusal, skipped occurrences and unavailable-time tests pass. The full mounted debugger suite passes, including setting a future date, frozen time, pending-startup disabled controls and preference persistence. Browser TypeScript and production build pass. Visual inspection of the inspector capture confirmed readable date/time controls; margins were tightened to match the surrounding inspector.
