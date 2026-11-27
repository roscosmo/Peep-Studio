# Flowchart interaction and capability audit — 26 November 2026

This is an audit, not permission to implement new controls or behaviours. No
application code or author projects were changed for this audit. Existing test
results are evidence of their named cases, not proof of the whole editor.

## Conclusion and author direction

Studio does **not** currently expose all flowchart abilities in the published
API159 contract. The basic variable-check/action/join journey has automated
coverage. The rest is a mixture of partial editors, compatibility-only controls,
unexposed capabilities and target-unsupported semantics.

Variable, Cell clear and Property already use the same source `decision` node,
with `condition`, `when_true` and `when_false`. Their separate palette tools
do not reflect separate runtime entities. Follow the author's direction:
one Condition tool inside a flowchart, with the kind of check configured on
that node. This consolidation is **not implemented** by this audit.

Find object has two branches too, but also captures a selected object. It can
fit the same author-facing condition model only if that captured identity and
its dependent references remain explicit. It must not become a plain Boolean
test that discards the selected object. Probability and received-value checks
also have two branches, although their public source node kinds differ.
One editor model does not require pretending their API records are identical.

## Evidence and limits

Runtime/contracts pin: API159, `06d9e76c4ad443f53ec41a0f9171406a65380c45`.

Inspected evidence:

- `AGENTS.md`, `NEW_AGENT_ALIGNMENT.md`, `BROWSER_VISUAL_SYSTEM.md` and the
  author's latest corrections. Later explicit corrections take precedence
  over older handoffs and agent-written implementation summaries.
- The pinned typed-callable, API157 received-binding, API158 convergence,
  project-flow-library and terminal-order contracts and source schemas.
- API159 worker discovery in `dist-test/browser/hello.json` and
  `website-discovery.json`, produced by the existing browser acceptance runs.
  General host fields are not treated as HW6 creation permission.
- Current `App`, `LogicCanvas`, `FlowCanvas`, `FlowNodeProperties`,
  `FlowInspector`, `FlowActionFields`, graph traversal, staging, binding,
  routing and exit implementations.
- Existing model, worker and GUI test source/results. This audit did not rerun
  every test or freshly author every check type.

Status vocabulary:

- **Implemented**: a real editor path exists; its limitations still apply.
- **Automated-tested**: the named model/worker/GUI case has evidence. Worker
  construction does not qualify mouse authoring.
- **Author-verified**: a positive author result for that specific behaviour.
  There is no blanket author verification of flowcharts. The recent author
  screenshots are evidence of rejected interactions, not acceptance.
- **Missing**: no usable normal editor path, or an agreed interaction is absent.

## Current check inventory

| Ability | API/target position | Current Studio exposure and evidence |
| --- | --- | --- |
| Package Integer/Boolean comparison | Supported callable/terminal path | Implemented internal Condition, six Integer comparisons and Boolean equality/inequality; fresh-project GUI and worker branch execution tested. |
| Scene-variable comparison | Scoped reference supported | Missing from the internal Condition variable picker; it lists package variables only. |
| Checked cell clear/blocked | Supported destination condition family, with same-path collision proof | Separate Cell clear tool. Only clear and four cardinal adjacent directions can be configured here. Internal generic-flow lifecycle is not comprehensively GUI-qualified. False provides the inverse; it must not become a duplicate entity. |
| Other checked destinations | API includes explicit cells, actor-relative offsets, diagonal and Facing-relative destinations | Missing from this flow-node editor. Existing four-direction helper is narrower than the published capability. |
| Behaviour property comparison | Supported with correct property/caller bindings | Separate Property tool. Picker relies on a bound behaviour caller. Ordinary callers have no choices; disconnected configuration is incomplete. No complete fresh internal-flow authoring qualification. |
| World-coordinate, Facing, collision and distance comparison | Published condition family has target support; exact callable bindings/context still need qualification | Missing normal check configuration in the flow editor. Do not infer complete callable support solely from the broad family name. |
| Received typed-value comparison | API157 exposes `input.compare`, including callable parameters | Missing normal flow-node creation/configuration. API discovery/worker evidence exists; it is not an editor journey. |
| Find object / directional query | Callable query contexts are advertised, with captured identity | Separate Find object tool; actor, group, direction/range and terrain controls exist. Explicit origin/blocker-group coverage is incomplete. Full generic-flow staging, history and Build journey is not qualified. |
| Probability | Advertised for typed callable flows; literal percentage and context restrictions apply | Missing palette/editor. A loaded probability node is not given a proper dedicated configuration path by the generic inspector. |
| Group checks | Host advertises any/all/count; installed subset is narrower: all members in a named State | Missing flow authoring. Do not offer host-only any/count/property variants as normal HW6 controls. Callable admission of the selected installed subset needs an exact public test. |
| Machine-State / local-time / inventory checks | Legacy/host contracts contain facilities; current target discovery rejects ordinary machine-State/time and inventory predicates | Not normal HW6 additions. Keep compatibility inspection separate. Legacy time support is not permission to add time to the current typed-flow palette. |
| AND/OR/inversion | Connected decision paths compose checks; False is the opposite outcome | Supported through graph composition. No agreed need for separate AND/OR/NOT palette primitives. Legacy predicate grammar must remain distinct from typed-flow source. |

Two specific source-confirmed issues in the existing check editor:

1. Property Boolean comparison/value widgets consult the package-variable type
   lookup, rather than the selected property's type. They can therefore expose
   numeric values and ordering comparisons for a Boolean property. This needs a
   targeted GUI reproduction and correction, not a claim of Boolean parity.
2. Configuring a loose Cell clear check writes its destination declaration into
   the Scene graph through `setGridDestination`; that declaration is not staged
   alongside the loose internal node. Property binding can also change graph
   declarations. The zero-runtime-work evidence for variable drafts must not be
   generalized to these configuration paths.

## Other flowchart abilities

| Ability | Current exposure | Evidence / missing work |
| --- | --- | --- |
| Place/configure a local chart before attachment | Implemented | Fresh-project GUI, history and unfinished Save/reopen tested. |
| Conditions after actions; genuine shared tails | Implemented for the current graph subset | GUI joins and once-per-selected-path worker execution tested. No cloned tail or relay. |
| Ordinary variable/object/SFX/effect actions | Implemented action picker and generated typed bindings | Staged-action GUI and worker cases tested. This is not complete action-family coverage. |
| Behaviour Self visual/Facing bindings | Public callable support exists | Current catalogue makes visual actions Scene-only and has narrower Facing handling. Missing full authoring exposure/qualification. |
| Typed input application/forwarding | Public received `int32`/Boolean facilities exist | Missing normal generic-flow controls. Typed Send actions are separately disabled by current target-authoring policy; do not equate received values with permission to send dynamic payloads. |
| Parameters and per-call arguments | API supports typed values/references, read/write access and received values | Auto-generated reference slots and legacy preset arguments exist. A general parameter/signature editor and per-call argument authoring path are missing. Internal labels/configuration commonly use the first caller, so multiple call sites with differing bindings are not fully represented. |
| Nested calls | Bounded typed nesting, at most four invocations, is published | Missing creation/configuration. `flowPorts` ignores `call.continuations`, so current traversal/rendering is not complete for loaded nested-call graphs. This must be fixed before treating such graphs as editable with full staging safety. |
| Named exits / caller continuations | Implemented boundary creation, direct retarget, move, remove and rename | Eight-check fresh blank-chart GUI covers creation/history/reopen. General downstream branching/calls are broader than the current outer-graph renderer. |
| Authored branch labels | API edges carry labels; current graph renders them | Normal condition creation fixes True/False or Found/Nothing found; the generic condition inspector has no branch-label editing path. This is a coverage gap, not permission to add another control now. |
| Shared project definitions / independent copies | Public link, unlink, remove and make-independent operations exist | Partial legacy/preset source picker exists. Generic charts return to a different inspector early, so this is not a complete normal reuse workflow. Internal draft staging is not generalized to project-linked definitions. |
| Duplicate/copy a chart or selected group | API library copying is available for defined reuse cases | Missing general chart/group GUI workflow; do not invent copy semantics during condition consolidation. |
| Local limits and errors | Local cycle/node/path/action checks plus authoritative backend readiness | Current local check undercounts probability/group checks and does not account for call continuations/expansion. Do not claim a general DAG validator; backend validation remains required. |
| Tracing/debugger | Public nested call paths and input-driven debugger facilities exist | Generic flow internals do not expose full path highlighting, per-node breakpoint/step and committed-action evidence. Diagnostics infrastructure is not that debugger. |
| Waits, recursion, unbounded loops or direct Scene/State changes inside helpers | Not callable abilities | Must not be added. Calls return through named caller continuations; State/Scene changes belong to caller terminals. |

Current callable bounds include eight parameters, eight outputs, four nested
invocations and 32 expanded response nodes, plus path/action/decision/event-chain
limits. The older fixed-flow discovery fields describe a different contract.
Current typed discovery lists `int32`, `boolean`, `direction`, `variable`,
`object`, `visual`, `actor`, `property`, `facing`, `destination`, `event`,
`selected_target` and `gameplay_group`; declaration availability does not remove
the restrictions on the operations that consume them. Ordered group dispatch
is not a general callable-body feature: the pinned validator restricts that
dispatch node to ordinary response bodies.
HW6 terminal-order Build still requires explicitly map-backed Scenes; a client
must not generate maps or other content to satisfy that readiness requirement.

## Interaction audit against the agreement

| Agreed interaction | Finding |
| --- | --- |
| Conditions live inside a flowchart; no outer Condition shortcut | Corrected. Separate internal Condition/Cell clear/Property tools remain the consolidation issue identified above. |
| Placement does not invent wiring | Current `blankFlow` creates an Entry-to-Out pass-through automatically. That is an implementation template default, not an explicit author-approved exception like the Scene's initial machine/State foundation. It conflicts with the general no-implicit-connections rule and needs correction/review. |
| Unconnected ports have sockets, without persistent arrow stubs | Corrected; GUI checks assert absence and start wires from sockets. |
| Drag real arrows to retarget/detach; no contextual Disconnect button | Implemented and GUI-tested for the current subset. |
| Drag to boundary to create exit; move/remove directly | Implemented with one-step creation and layout-only border movement; GUI-tested. |
| First/last connection controls staging; configuration and internal wires survive | Automated-tested for ordinary embedded variable/action graphs. Not fully qualified for all check bindings, reusable contexts or shared/nested definitions. |
| Deletion, undo/redo, explicit Save/reopen | Named simple/variable/join cases tested. Still missing a complete lifecycle matrix for every exposed type and shared/callable context. |
| Move/resize/zoom changes layout only | Tested simple node/socket movement and detail threshold. Remaining broader-size, crowded-route and long-session qualification is separate. |
| One shared visual system, thin internal linework, bridges distinct from joins | Shared line painter and local scaling implemented. Internal actions still draw their own SVG diamond instead of reusing ActionDiamond; sockets/condition faces retain inline styling. Flow container remains a CSS-bordered face. Visual-system consolidation is incomplete. |
| Meaningful movable labelled sockets | Four-sided positions exist. Input uses a grip; output core behaviour follows the latest direct-drag correction. Visible labels are incomplete: generic boundary names currently rely on titles/inspector rather than consistently following the endpoint inside the chart. |
| Endpoint movement previews and rejects overlaps | Border projection exists, but there is no general output-overlap rejection in the boundary creation/movement path. Crowded endpoints are not qualified by the simple movement tests. |
| Keyboard/touch parity; Escape cancellation | Pointer cancellation/history have desktop GUI evidence. Keyboard socket movement and full tablet equivalence are missing/unqualified. |
| No new editor behaviour inferred from an API capability | The rejected outer shortcut and stubs were violations, now removed. No new controls are introduced by this audit. |

## One unresolved execution rule

The visual agreement explicitly says an unwired failure branch finishes without
a State change. `finishFlowEnds` currently turns **every** reachable unwired
port into an implicit Finish return, including True/success. The public callable
contract otherwise treats incomplete edges as readiness issues. The author has
been asked whether success should remain unfinished. No behaviour is changed
while that decision is pending. The approved failure rule must not be silently
broadened or silently removed.

## Proposed next increment, within the author's direction

1. Resolve the automatic pass-through default and the unwired-success rule
   against the author's agreed connection/readiness model before extending it.
2. Consolidate only the existing variable, Cell clear and Property checks into
   one internal Condition node with a check-type property. Retain node identity,
   authored branches, layout and history when changing type. No new palette
   entities, inspector position controls, default wiring or generated content.
3. Correct typed value fields and configure-before-connect for those three
   existing kinds, including their reference declarations and full lifecycle.
4. Test each kind from New: unconfigured/staged, configured, connected, both
   outcomes, first/last disconnection, deletion, undo/redo and Save/reopen.
   Include one mixed-check shared-tail game, explicit Build where admitted,
   inline path diagnostics and zero runtime work for staging/layout.
5. Review the captured-object handling before consolidating Find object. Then
   admit missing capabilities in separately tested slices, using exact target
   contexts. Parameters/nested calls/library reuse need their own reviewed
   interaction model; their existence in the API is not an instruction to invent
   controls during this consolidation.

The inventory is the completion checklist. Counts of passing tests must never
be substituted for capability coverage or author acceptance.


## Implementation follow-through — 26 November 2026

The approved consolidation, configuration-before-connect repairs, empty new-chart default, data-availability cues and shared light/dark theme are implemented for review. The earlier inventory above is historical implementation status. See FLOW_OVERHAUL.md for current evidence and explicit remaining gaps. No new nested-call/signature palettes were added. Existing unwired-branch execution policy is retained while the success-branch question remains unanswered. Automated coverage does not substitute for author acceptance.
