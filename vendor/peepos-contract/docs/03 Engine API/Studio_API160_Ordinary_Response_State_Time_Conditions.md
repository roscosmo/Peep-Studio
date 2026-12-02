# Studio API160: ordinary response State and local-time conditions

> Historical boundary: API161 subsequently added the non-map installed
> terminal-response package path and a new current canonical pet authored from
> empty. The API160 statement below that the modern non-map pet was not
> device-exportable remains true for API160 only. See
> `Studio_API161_Current_Canonical_Pet.md` for the current contract.

API160 closes the device-export gap for machine-State and local-time decision
nodes in ordinary `terminal_order_v1` responses. The authored graph is unchanged:
the condition remains at its diagram position and may appear before or after
ordinary actions and callable flows.

Supported ordinary response conditions are:

```json
{"machine_ref":"needs","state_ref":"hungry"}
```

```json
{"time_available":true}
```

```json
{"time_of_day_range":{"start_seconds":72000,"end_seconds":28800}}
```

Time-range starts are inclusive and ends are exclusive. A start later than the
end crosses midnight. An unavailable local-time snapshot makes a range false;
`time_available` reports whether that snapshot exists.

## Execution contract

- Decisions execute in authored diagram order.
- A machine-State condition observes the candidate transaction after earlier
  actions and settled queued recipients, but before the response terminal.
- Every local-time decision in one external event chain observes one copied
  local-time snapshot. It does not read Power or the RTC while executing.
- The existing whole-root transaction rollback applies when a later action,
  recipient or terminal fails.
- State changes still commit at the response terminal.
- Strict Run and build continue to reject unfinished references.

The installed map path uses RSP1 revision 13. Its predicate token is bounded
and admitted with the existing response program; it creates no hidden variable,
relay event, machine or polling loop.

This increment covers ordinary machine responses only. Reusable-behaviour
responses still do not expose another machine's State or the Scene local-time
snapshot. Existing callable-flow restrictions are unchanged.

## Discovery and qualification

Studio should read:

- `service.hello.scene_machines.event_responses.state_time_conditions` for the
  fields, sampling rules, installed contexts and response-program revision;
- `service.hello.target_authoring.conditions.machine_state_and_local_time_in_ordinary_responses`
  for target author/save, strict-preview, build and installed-runtime status.

Host and native tests cover authored ordering, one-snapshot semantics, queued
recipients, rollback, malformed RSP1 admission and public map package export.
The API160 packaged-worker qualifier covers public editing, preview, undo/redo,
ZIP save/reopen and browser/native egg equality. Physical HW6 behavior remains
hardware-pending until a dedicated fixture is run.

The legacy flashable canonical pet remains preserved. API160 removes one of its
known migration blockers, but does not claim that the modern non-map pet source
is device-exportable; non-map terminal response packaging remains separate work.
