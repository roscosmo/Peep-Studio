# Authoring diagnostics overhaul

Approved 6 December 2026. Studio owns understandable, traceable feedback for
unfinished projects. Invalid or incomplete work remains editable and saveable.
Never invent connections, discard work, or substitute stale executable logic.

## Presentation and classification

- **Needs attention:** ordinary unfinished authoring, such as an unconfigured
  action, missing connection or detached dependency.
- **Blocks Run / Blocks Export:** identify the operation and affected execution
  scope; do not imply that every incomplete item blocks every operation.
- **Operation failed:** keep worker, transport and import failures separate from
  problems in the author's game.

Each issue should explain what is unresolved, what it affects, and where to
repair it. Use editor names and authoring language. Keep the original code,
path and message in collapsed technical details. Do not infer a specific cause
from a broad diagnostic.

## Location and lifecycle

Resolve source IDs through recorded publication mappings and current definitions
to Scene, machine, layer, flowchart, node and property. Navigation must reveal,
centre and select the actual editable item and open its inspector. Never guess
an inner condition or object when the report identifies only a flowchart call.
If exact resolution fails, explicitly say so and retain the available context.
Navigation and filtering must not mutate the document or mark it dirty.

Group downstream symptoms under confirmed root causes while retaining links to
each affected reference. Use stable issue identities across edits; remove issues
when fresh validation confirms resolution. These are follow-up stages, not claims
that the first slice replaces the entire diagnostics system.

## First slice: checked destination result connections

For CHECKED_DESTINATION_BINDING / “Bind each returned value exactly once to a
distinct caller identity”, resolve the reported call to its placed flowchart,
using the same definition lookup and display name as the canvas. A placement ID
and its shared definition ID are different; navigation uses the placement ID.

Explain that every returned result needs a separate result in the following
logic, with every result connected once and different results kept separate.
Do not call it a missing map, automatically rewire it, or claim a particular
assignment is missing/duplicated without evidence. Show a named repair button
that selects and centres the flowchart on its calling route's layer. Replace
the misleading route-only repair button for resolved cases.

Acceptance: named embedded and linked definitions, renames, numeric paths,
unresolved/stale reports, no document mutation, and real UI navigation from the
problem to the selected flowchart and inspector. Preserve raw technical details.

Implemented first-slice checks: `node tests/run-browser-diagnostic-context.cjs`
and Electron `tests/browser-checked-destination-navigation.cjs`. The UI test
supplies the reported diagnostic at the API response boundary against the real
Dungeon fixture; it verifies navigation, not reproduction of the runtime error.

## Subsequent slices

Apply the same contract to detached maps and missing objects, unconfigured
actions and missing entry connections. Then implement shared classification,
stable identity and root-cause grouping across validation, Run and export panels.
