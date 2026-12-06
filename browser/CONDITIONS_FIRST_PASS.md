# Condition authoring: first pass

Approved 6 December 2026. Flows are one-off editor groupings of the enclosing
response. A Flow does not acquire callable-function restrictions simply because
Studio draws a box around it. Existing explicitly shared definitions remain
preserved. Use only the pinned public API and current target discovery.

## Scope

| Check | First-pass authoring |
| --- | --- |
| Variable | Existing declared Scene/package value compared with a literal |
| Property | Existing typed object/Self property compared with a literal |
| Cell clear / blocked | Explicit predicate; adjacent eight-direction/facing, absolute cell, or object-relative cell offset; include objects toggle |
| Facing | Existing named Facing compared with one of eight directions; equals/not equals |
| Distance | Two distinct Scene objects; inclusive radius in cells; cardinal, eight-direction or straight-line metric; within/outside |
| Probability | Literal integer percentage 0–100; True/False branches |
| Machine State | Ordinary Scene machine and one of its States; True/False branches |
| Group in range | Preserve the existing directional group query |

Ordinary Scene checks publish ordinary response nodes. Probability also works
inside existing object behaviours; Facing and Cell checks may use existing Self
bindings. Do not introduce new passed Target/payload semantics to offer Distance
inside a behaviour. Machine State is ordinary-response-only. Legacy callable
contexts must respect their published support; changing a type must preserve
existing branch destinations and connection metadata.

Deferred: received-input values, damage payloads, animation/movement completion,
movement-busy authoring, group aggregation, time/clock authoring, behaviour-only
adjacency and inventory. No event triggers, callbacks, automatic timers or new
sharing operations are added by this pass.

## Inspector and canvas

Check type always uses the generic Condition icon. A blank check reads
Unconfigured. Below it, each field uses the established 44 px icon beside its
label and control: Variables, Property, Object, Facing, cardinal/diagonal direction,
Comparison, Value, Machine, State, Range and Groups. Keep normal control sizes.
Use small inline checkboxes for optional toggles. “Choose…” is reserved for
required unresolved references; show existing missing references explicitly.

Canvas checks use an icon at left, type beside it and the actual check below.
Use semantic names and friendly comparison/metric labels, never raw API IDs when
an editor name is available. Preserve entry/exit styling, positions and wiring.
Probability and Machine State must open their own inspector fields, never Action.

Explain only material authoring distinctions: Distance ignores walls; absolute
and relative Cell checks inspect the endpoint, not clearance along a travel path.
Do not add a generic wall of help text to every check.

## Persistence and validation

Keep declarations for unfinished Cell/Distance checks in editor metadata. Publish
their destinations/queries only when their nodes are connected, with complete
bindings. Save and reopen preserve staged checks and selections. Never fabricate
object bindings, State entries, wiring or successful results for readiness.
Edits of existing declarations preserve identity, unknown fields and branch data.

Acceptance: model branch preservation and staging roundtrip; real inspector
selection/editing and icons; public-worker Run outcomes for each new check;
ordinary local publication; undo/redo and archive roundtrip; build validation.
No backend repository changes or implicit Save.

## Artwork inventory

Available: Condition, Variables, Property, Check cell, Find object, Facing and all
eight directions, Object, Groups, Comparison, Value, Range, Machine, State,
Select cell and Probability. The author approved Range as the permanent icon
for Distance too, since both use the same units. Probability uses its supplied
artwork in the canvas node and Chance field; Check type keeps the generic
Condition icon. No first-pass condition artwork remains missing.

## Qualification result and exceptions

Implemented the scope above with consistent inspector/canvas icons. Fresh-project
public execution found two API-owner dependencies: Machine State can take True
for a false predicate, and the incremental ordinary schema rejects object-relative
Cell offsets. Those new choices remain unavailable in the affected contexts.
Existing checks remain saved/inspectable; unreliable Machine State preview is
blocked with its source location. See CONDITIONS_FIRST_PASS_RUNTIME_HANDOFF.md
for exact reproductions and the conditions for enabling those choices.

Checks: `node tests/run-browser-condition-tests.cjs`, Electron
`tests/browser-inspector-housekeeping.cjs`, Electron
`tests/browser-first-pass-conditions.cjs`, and `npm run browser:build`.
