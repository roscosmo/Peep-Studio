# Actions belong to lines — 27 November 2026

The author reported that internal actions had become independently wired
input/output nodes. That presentation was wrong. Actions now appear as diamonds
on the transition path, with no action sockets or separate action arrows.

The renderer groups each action sequence onto one routed line. It emits one
final direction arrow and draws the existing action records in execution order
along that line. Moving or bending the line carries its diamonds. Shared tails
have one junction and one action sequence, rather than repeated diamonds on
each incoming branch. A shared junction does not move when its action slides.

Drag an action along the same execution slot to adjust its layout without any
semantic edit, writer claim, Build, preview reset or thumbnail request. Drag
past another action to reorder; drag to another line to transfer. Drop on blank
workspace, including blank space inside the flowchart, to stage it with its
configuration preserved. Removal rejoins the previous path. Reconnection uses
the line's final arrow and retains its action sequence; disconnecting the line
preserves detached work. Genuine joins can target an existing line rather than
an action socket.

This is editor ownership and presentation. The public API still receives its
existing action records and next references. No runtime semantics, API fields,
shared-tail duplication, implicit wiring or generated State is introduced.
Existing callable/reusable source is preserved.

Tests cover action centres on actual rendered paths, no action port controls,
insertion/staging, layout-only sliding with stable identity, ordering, deletion,
history, Save/reopen, shared-tail execution, line routing/data colour and final
arrow interaction. Fresh projects and objects are created through normal GUI
controls. Captures/reports: `dist-test/browser/staged-actions/` and
`dist-test/browser/condition-joins/`. Author acceptance and tablet/long-session
qualification remain pending.

Passing runs: 30 model/SVG checks, 18 fresh-project flow GUI checks, 12 staged-
action GUI checks and the aggregate browser regression suite. The GUI includes
two actions on one line with one terminal arrow, drag reordering, same-slot
movement with zero runtime work, deletion and history. Production build passes.

## Flow action scale correction

Flow-origin staged actions now keep the flow drawing scale, including when
placed through the Flow palette on blank workspace and when undocked or reopened.
Their existing saved context carries this ownership. Drop centres account for
the smaller face so undocking does not jump by the State-sized offset.
The insertion preview uses the target flow diamond's dimensions, with explicit
SVG width/height, and scales with the canvas. State faces, State preview sizing
and State placement behaviour are unchanged.

The GUI test measures actual docked/undocked/preview bounds at the same zoom,
checks the original State face dimensions and verifies the flow-to-State size
ratio after fresh Save/reopen. Inspected captures:
`staged-actions/08-flow-sized-preview.png` and
`staged-actions/05-internal-action-staged-again.png` under `dist-test/browser/`.
The extended 13-check GUI journey passes, including physical size comparisons
and fresh reopen. The 30 model/SVG checks and production build also pass.


## Undocked action reinsertion — 27 November 2026

Reinsertion incorrectly checked every flow against typed-callable admission,
although ordinary responses admit actions such as Send event and Send to found
object. Palette availability and reinsertion now share the actual destination
context: ordinary response, shared behaviour, or explicit callable flow. This
retains target validation. A flow draft's saved drawing context describes editor
provenance; it does not force callable execution semantics. Its inspector also
uses the ordinary response adapter.

Flow-origin staged actions render above flow panels. After an accepted or
rejected drop, the drawing resynchronizes with the latest saved editor state.
Rejected edits preserve configuration and restore the staged action's position;
no node is hidden behind the chart. State action sizing and placement are unchanged.

Verification: 31 model/SVG checks, 14 fresh-project staged-action GUI checks,
and 48 actual packaged-worker checks pass. GUI coverage includes repeated
undocking/reinsertion, undo/redo, Save/reopen, topmost hit testing inside the flow
panel, and an injected backend rejection followed by a successful retry.
Inspected captures are `staged-actions/09-staged-above-flow-panel.png` and
`staged-actions/10-rejected-drop-recovered.png` under `dist-test/browser/`.
Worker tests execute both an ordinary Send event receiver and a captured-object
Send input with a typed Amount payload, before and after detach/save/reinsert.
The current ordinary Find/join/send fixture also builds. This supersedes its
previous recorded transport-limit result for this fixture; it does not qualify
all projects or installed hardware. Author acceptance remains pending in
FLOW_AUTHOR_CHECKLIST.md.
