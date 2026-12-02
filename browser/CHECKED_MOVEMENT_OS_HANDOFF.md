# Checked movement debugger handoff to OS

**Updated 2 December:** the earlier OS-blocker assessment below is superseded. Studio now adapts successful checked-Move receipts and source locations in its authoring debugger. `tests/browser-checked-movement.cjs` verifies visible movement at the action step before commit; `tests/run-debug-movement-adapter.cjs` covers collision-safe source mapping, failed/incomplete receipts, retained raw evidence and repeat rendering. No OS change is required for this fix. Historical notes below describe the original mismatch.


Studio runtime and contracts: API168, protocol 1, revision 241ebccbcfecda8f619ed4b5004edffac37967ab.

Normal preview/build works for destination.check -> facing.set Left -> destination.move_checked. Check starts at (64,32) facing Down and captures (64,48). Instant and animated movement both retain that endpoint. Shared checked-flow return bindings and behaviour animated movement also pass.

A fresh-worker debugger regression exposes this public step for the instant checked move:

```json
{"kind":"action","scene_id":"main","route_id":"response_2","node_id":"move.checked.0","checked_destination":{"kind":20,"slot":0},"completed":true,"origin":[64,32],"destination":[64,48],"call_stack":[],"completion":"failed"}
```

The authored source node is `move`, action index 1, after Facing at index 0. The source action is destination.move_checked. The receipt has no `action`, `action_index`, `result: executed_pending` or ordinary spatial-write mapping, and completion is `failed` despite `completed: true`. Studio cannot reliably identify/render/highlight this as the authored move using the same public trace fields as other actions. Please expose the original source location and successful action receipt consistently for checked instant/animated movement, or identify the documented public mapping Studio should use.

Reproduction: run `node tests/run-checked-movement.cjs` in Studio. `tests/browser-checked-movement.cjs` starts a fresh packaged worker, authors the fixture through public RPC, pauses, injects BUTTON_B through PreviewHost.debugInput and steps it. Full per-step evidence: `dist-test/browser/checked-movement.json` -> debugSteps. No local OS source access or changes; all audio muted.

Studio does not parse synthetic `.checked.0` identifiers as a private mapping or invent success/failure semantics. Normal Play is qualified by these tests; exact action-step highlighting/display remains pending this public debugger contract issue.
