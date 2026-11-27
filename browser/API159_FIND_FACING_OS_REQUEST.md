# API159: callable Find object cannot use current facing

Confirmed against the packaged browser worker at pinned PeepOS revision
`06d9e76c4ad443f53ec41a0f9171406a65380c45`. An author running Find object
inside a flowchart hit this execution blocker.

## Reproduce

```powershell
node tests/run-browser-api157-check.cjs --find-facing-defect
```

The test authors a new project through the public worker: map, occupancy,
origin actor with a named Facing reference, populated group with a valid
behaviour instance, callable Find node and its caller. It records source,
public commands, required file-write payloads and exact diagnostics in
`dist-test/browser/find-facing-defect.json`.

1. Literal callable `facing_ref: "facing_1"` fails strict preview with
   `FLOW_CALL_INVALID`: `facing_ref requires a typed Facing parameter`.
2. Declaring `{"parameter_id":"query_facing","type":"facing","access":"read"}`,
   using node `facing_ref: {"parameter_ref":"query_facing"}` and passing caller
   argument `query_facing: "facing_1"` gets past callable binding. Strict preview
   then fails with `TARGETED_INPUT_INVALID`:
   `Facing must be a named facing reference owned by the queried actor`.
3. Build of the typed source fails with `PACKAGE_NOT_READY` / `SMG1` and the
   same target-query diagnostic.
4. Changing the query to fixed right and removing its unused Facing parameter
   lets strict preview execute Found against the same member. This controls
   for missing actor/group/occupancy setup. Fixed-direction Build of this larger
   fixture separately reaches the response transport limit; no fixed-direction
   Build success is claimed by this probe.

Exact typed failure path:

```text
scenes[main].machine_logic.routes[response_1].response.nodes[flow_call_1/flow_1/condition].facing_ref
```

The reference exists, has `semantic: "facing"`, and its owner is `probe_player`,
matching the query actor. Search direction is `facing`, range is 1, and
stop-on-terrain is enabled. Both actors have explicit occupancy.

## Confirmed pinned-contract mismatch

The vendored callable resolver expands every `facing_ref` to ordinary
`reference_ref` or behaviour `property_ref`. Target-query admission still
reads `facing_ref`. The correctly typed expression therefore loses the field
required by its execution context.

Please make typed Facing expansion context-correct for target queries while
preserving other Facing reads/writes. Qualify ordinary and reusable callable
contexts through strict preview and Build, including turns during execution,
Save/reopen and history. Correct discovery if a context is unsupported.

The user's UI operation was also labelled `AUDIO_AUDITION_FAILED` despite
having no audio operation. Please return the appropriate authoring/preview
diagnostic and preserve the authored path.

## Studio status

Studio's existing literal encoding also needs conversion to a typed Facing
parameter/caller argument after the backend correction is available. The
conversion attempted during diagnosis was removed because it still cannot
run. Inspector/history checks must not qualify this feature. Do not silently
substitute fixed directions. No backend source or external project was changed.
