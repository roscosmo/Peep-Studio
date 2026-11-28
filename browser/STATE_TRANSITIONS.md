# Individual State transitions — 28 November 2026

The outer canvas previously selected a route ID for every line in a response.
Its inspector consequently offered Delete trigger, which removed all connected
branches. Connection selection now carries the specific edge identity to the
contextual inspector. It shows the source, branch and destination, with the same
Delete transition action as an internal flow. Whole-trigger deletion is hidden
for a selected connection. Canvas Delete/Backspace targets that connection too.
No new canvas controls, connector styles or inspector positioning forms are added.

Only the selected approach/ending is disconnected through existing public graph
operations. Other outputs and configured actions retain their identities. Paths
are inspected independently, so deleting the primary output does not hide or
remove other outputs. Shared endings keep their other incoming paths. A loaded
multi-State response can lose one source without deleting its shared response.

Removing the last State-to-flow input stages the complete response and flow in
the existing Logic workspace metadata. Explicitly wiring a State input back to
that staged flow restores its configuration and branches through one normal
transaction. Staged destination States can attach through a flow output; their
last link returns them to staging. Loaded zero-source compatibility responses
are preserved rather than migrated simply by opening or moving the diagram.

An unfinished Go to Scene connection removes only its own saved draft link,
with no public semantic work. Its trigger, draft name and destination settings
remain available. None of these gestures create handlers, replacement States,
relay events or implicit wiring. Save remains explicit; selection is view-only.

Implemented and automated-tested with the pinned API159 worker. Author acceptance
remains pending in FLOW_AUTHOR_CHECKLIST.md. This is not hardware, tablet or
long-session qualification.

Focused commands:

```powershell
npm run browser:build
npm run test:browser:conditions-model
node tests/run-browser-state-transitions-ui.cjs
node tests/run-browser-flow-overhaul-ui.cjs
```

The model suite checks independent primary/custom outputs, shared response ends,
retained action settings, multi-State sources, complete response staging and
reattachment, compatibility preservation and unfinished Go to Scene identity.
The dedicated GUI journey constructs its project from New through normal palette,
inspector and pointer interactions. It checks two outputs to the same State,
inspector and keyboard deletion, exact history, fresh archive reopen, response
reattachment, actual strict Run and entering a newly authored State, plus a plain
State transition and a pending Go to Scene link. Selection and pending-link
deletion assert zero semantic/Build/preview-reset/thumbnail work.

Captures and reports are in `dist-test/browser/state-transitions/`.

Passing final runs: production browser build, 43 model/SVG checks, eight dedicated
fresh-project State GUI checks and the existing 23-check flow/condition GUI
regression. The latter retains shared-action execution, staging, map Find Object,
data/line layout, themes and draggable label history/reopen coverage.
