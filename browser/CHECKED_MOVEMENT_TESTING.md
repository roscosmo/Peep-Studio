# Checked movement testing

**Updated 2 December:** the earlier OS-blocker assessment below is superseded. Studio now adapts successful checked-Move receipts and source locations in its authoring debugger. `tests/browser-checked-movement.cjs` verifies visible movement at the action step before commit; `tests/run-debug-movement-adapter.cjs` covers collision-safe source mapping, failed/incomplete receipts, retained raw evidence and repeat rendering. No OS change is required for this fix. Historical notes below describe the original mismatch.


The normal Studio authoring path is connected. Use normal Play for acceptance while OS corrects the debugger receipt described in CHECKED_MOVEMENT_OS_HANDOFF.md.

1. Save existing work before reloading Studio.
2. On a successful cell-check output, place Set Facing before Move. Apply that edit. Run: movement should use the cell checked before Facing changed.
3. Select the Move action, choose Animated Move, set duration, Moving State and return State in the same inspector, then Apply. No other workspace or pre-created completion event is required.
4. Run: movement slides to the captured cell, enters Moving, then follows Move finished when it arrives.
5. Save/reopen and select the movement action again. Its settings remain editable. Use instant Move to reverse a generated simple wait/return setup. Existing custom completion logic is preserved; that shortcut refuses to discard it.

Automated suite:
```powershell
node tests/run-checked-movement.cjs
```

The runner checks runtime/contracts, browser types, connection edits, conversion and shared-definition round-trip, then launches hidden muted fresh-worker fixtures. Profiles and artifacts stay inside Studio. No author project is loaded or altered.

Evidence:
- `dist-test/browser/checked-movement.json`: instant/animated captured endpoint after Facing write, behaviour callable movement, midpoint/arrival, build and matching Save/reopen build; debugger evidence.
- `dist-test/browser/movement-editor.json`: mounted inspector, production workspace planning/publishing, project-linked reusable check, atomic configuration/history, switch back to instant, archive-reopened inspector, preview/build.
- `tests/run-movement-editing.cjs`: one shared definition and two callers updated together; identities, editor round-trip and unrelated Scene preserved.
- `tests/run-output-actions.cjs`: six output names with and without bindings.

Known qualification boundary: arbitrary imported joins/nested checked-value forwarding and custom callable movement bodies are not covered by these editor fixtures. Precise checked-move debugger highlighting/display is blocked by the runtime's inconsistent receipt. No firmware/hardware changes or new hardware qualification.

## Active-scene display regression corrected

The App previously built displayDoc with shared definitions but rebuilt the active Scene independently without those definitions. Project-linked captured moves therefore executed correctly while appearing as Choose object / unsupported actions. The active canvas and inspector now select their Scene from displayDoc; hierarchy uses the same view, and drag/layout helper paths receive the project definitions. No authored source migration is required for this display correction.

`tests/browser-movement-editor.cjs` now also imports its archive through the real App file input, selects the linked movement node on the actual Logic canvas, checks the movement inspector, switches to instant Move, checks its label/fields, undoes, and leaves/re-enters the Logic workspace. These checks and the production build pass. This corrects a gap in the earlier isolated-inspector test, which had supplied a correctly projected Scene directly.
