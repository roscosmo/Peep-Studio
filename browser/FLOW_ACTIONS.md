# Actions inside local flowcharts

Place an Action on an internal wire with the existing context palette. Select the
diamond to choose its action and properties in the inspector. Placement and order
remain part of the flow; changing the action preserves its incoming/outgoing wire.

The picker uses the caller context:

- Ordinary machines: variable changes; screen-object position, visibility, sprite,
  inversion, clips and effects; SFX; events; checked-cell movement; world-position
  operations; interaction ahead; camera operations; map visibility; existing
  timers and presentation groups; redraw.
- Reusable behaviours: own properties and Facing; checked-cell movement; SFX;
  local events and declared outputs.
- Found-object sends retain their typed value fields.

Targets such as timers, clips and presentation groups must already be authored.
This change does not generate their definitions or additional logic. Normal Run
and Build diagnostics still apply, including export restrictions for camera and
visibility operations and clear-cell proof requirements for movement.

Unfinished actions are red diamonds. Their settings persist in public flow layout
metadata and are omitted from execution until complete. Actual broken references
remain executable references and are reported normally, rather than silently
being skipped. Typed write bindings use public callable parameters and ordinary
ownership declarations; reuse of the same target shares a slot. Unrelated actions,
outputs and parameter bindings are preserved. Deleting an action reconnects its
line and removes only its unused editor-generated binding slots.

API152 exclusions: received-value input.apply, menu lifecycle, group dispatch,
Animated Move starts and projectile launches cannot be authored inside these
called graphs. Ordinary Facing and reusable visual feedback have binding gaps
recorded in OS_REQUESTS.md. No relay logic or hidden scratch values are generated.

Verification: browser-flow-actions.test.cjs covers incomplete edits, binding reuse,
retargeting isolation, deletion and broken-reference preservation.
browser-internal-flow.cjs exercises the real selected-action inspector, unfinished
save/reopen, Health changes, branch execution, undo/redo and package Build.
browser-flow-actions.cjs checks action families against the actual packaged worker.
These tests create disposable projects; they do not inspect or alter user projects.

Save and refresh Studio to load the new controls. The backend bundle is unchanged.

Disconnected internal branches finish without changing State. Studio encodes that
using a dedicated callable output and an empty caller return, tracked in the
flow's layout metadata; the editor still shows the port as unwired. This finish
must never reuse the success continuation. Reconnecting removes unused generated
endpoints. Missing authored references and disconnected authored nodes remain
preserved, rather than being silently deleted.

Opening older archives performs the same cleanup as normal edits in one undoable,
unsaved transaction. `browser-flow-endpoint-project.cjs <archive>` verifies the
supplied archive read-only in a disposable worker, checks authored-source
preservation, Build, undo/redo, save/reopen and identical rebuilt package hashes.
