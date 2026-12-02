# Checked movement integration — 2 December 2026

**Updated 2 December:** the earlier OS-blocker assessment below is superseded. Studio now adapts successful checked-Move receipts and source locations in its authoring debugger. `tests/browser-checked-movement.cjs` verifies visible movement at the action step before commit; `tests/run-debug-movement-adapter.cjs` covers collision-safe source mapping, failed/incomplete receipts, retained raw evidence and repeat rendering. No OS change is required for this fix. Historical notes below describe the original mismatch.


## Current status

Connected to Studio authoring and ready for normal-Play user testing. No commit has been made. The remaining confirmed external issue is the API168 debugger receipt described in CHECKED_MOVEMENT_OS_HANDOFF.md; do not claim precise checked-action stepping/highlighting is qualified.

Implemented:
- Direct successful cell checks capture the destination; supported reusable grid-check definitions return the captured value through public output bindings.
- Instant and animated movement consume the captured destination, preserving authored action order and endpoint across Facing changes.
- Existing inspector controls are a read-only editing projection of the native public graph. Saved sources contain public checked forms; load and Save do not silently publish a migration. An explicit authoring transaction publishes changes.
- Project-linked grid checks retain their definition/link identities. All affected callers are updated together; unrelated Scenes are untouched.
- The normal workspace/publishing pipeline uses the conversion. The old blanket Animated Move call prohibition is removed.
- The same inspector creates Moving/completion setup, reopens it from saved source and switches back to instant movement. Generated simple waiting-State wiring is bypassed when returning to instant Move. Custom completion logic is preserved and cannot be silently deleted by that shortcut.
- Binding-bearing connections survive graph rewiring, action insertion/removal, output traversal and staging.

Evidence:
`node tests/run-checked-movement.cjs` verifies pins, TypeScript, graph tests, shared-definition/caller round-trip, fresh-worker Facing-order movement and mounted inspector through the workspace pipeline. `npm run browser:build` passes (existing chunk-size warning).

Qualification bounds:
Tests cover direct checks and the editor's three-node reusable grid checks, including project links. Arbitrary imported checked-value joins, deeply nested forwarding and custom callable movement bodies are not claimed as fully editable by this increment; preserve their source and normal validation. No hardware qualification. Debugger successful receipt/source mapping requires OS correction.
