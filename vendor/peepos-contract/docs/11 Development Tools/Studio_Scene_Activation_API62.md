# Studio Scene Activation API 62

API 62 adds optional scene startup authoring through the existing
`scene.machines.set` command. Contract: [[Scene_Activation_Event_Contract]].

- `machine_logic.scene_activated` contains `machine_ref` and `event_ref`.
- Both reference existing declarations; the event is a named event.
- One explicit recipient; ordinary routes implement the handler.
- The handler can explicitly call a flowchart after all machine states exist.
- Shell Resume does not fire Scene Activated.
- Omit the field to retain existing behavior.

Discovery: `service.hello.scene_machines.scene_activated` and per-scene
`scene_activated`. Host editing/preview are true. Runtime/export advertisement
remains false, with `MACHINE_ACTIVATION_UNSUPPORTED` in whole-project readiness.
The native internal startup path is implemented and automatically tested, but
there is no new hardware validation or public export permission yet.

Retain State and multi-scene machine packages were not implemented in API 62.
API 63 adds retained-state authoring/preview and private native preparation;
see [[Studio_Machine_Retention_API63]]. Device support remains disabled.
Existing API 61 exports remain available and
byte-identical. No changes are needed to the existing pet source unless explicitly
adding a startup handler for preview work.
