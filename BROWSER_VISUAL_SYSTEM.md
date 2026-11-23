# Browser Studio visual and interaction system — design brief

Updated 23 November 2026. **This is a design constraint for the next planning pass, not a completed component library.** Audit the desktop reference and current browser implementation, agree a token/component system, then implement it. The author has repeatedly had to correct default graph styling; that must not recur.

## One grammar across Logic

| Meaning | Required treatment |
| --- | --- |
| State | Existing PeepShow State card language: clear border, entry sockets, trigger controls exposed only when relevant, active-State indication. |
| Machine | Container that holds States and local routing; resizable and movable, with children and local route layout retained. |
| Flowchart | Logic component on a machine route; compact at overview scale, readable editable internal graph at close zoom. Same visual family as machines and States. |
| Condition | Distinct decision shape/colour; concise expression such as `Health ≤ 0` or `if movement_enabled`. The check occurs inside/before its branches. |
| Action | Diamond on a route or internal flow edge, icon matched to action, ordered, movable, selectable. Label on hover/selection or where necessary for comprehension. An unfinished action is visibly red and skipped; a genuinely broken configured action remains reported. |
| Local State/flow connection | One consistent line/arrow/port vocabulary, reused by both outer and inner graphs. No browser defaults or arbitrary colours. Flow internals can use direct, clean splines; outer routes may use controlled bends. Neither may fold over itself or cross node text. |
| Event delivery | Visually distinct from local State transitions. Show selected sender/receiver route, with one destination card per instance and alternative responses inside it. Hide unrelated delivery links. |
| Unwired branch | Visible port/unfinished connection where it matters. A failed check that simply ends leaves the State unchanged; no invented loopback and no “false blocked return” prose. |

## Geometry and zoom

- Keep text, border, arrow and socket proportions legible at all supported zoom levels. Never scale text differently from its node or make ports tiny at low zoom.
- A graph container may be resized only while keeping all authored contents reachable inside it. Dragging a machine carries its local flows/actions/routes. A flow can shrink to a useful overview size; title dominates when internal detail is too small to read. Zooming must not cause layout jumps.
- Keep ports movable around a node or flow border where supported. Click to select; drag intentionally to move; starting a wire must not trap the user. Panning uses the background; touch targets need tablet-sized hit areas without huge visual dots.
- Lines have visible direction and enough separation to follow multiple paths. Arrowheads must not pile up on one socket. Bend/edit controls appear only in the relevant editing context and cannot cover the line.
- No redundant text such as both “True” and “Pass” for one outcome. No explanatory paragraphs on the canvas for obvious operations. Properties belong in the contextual inspector.

## Interaction rules

- Place once, then return to Select unless the tool is explicitly a continuous paint tool. Click an existing item to select/move it, including after creation. Moving an item must never create wiring.
- Drag output to input to connect. Click an action path to insert at that point. Reorder actions with a visible threshold/preview without pushing unrelated diamonds around. Deleting an action rejoins its path.
- Palette offers creation tools; inspector edits the selected thing. The same action must not appear in an unexplained popup or a second unrelated palette. A context switch changes the existing palette.
- Pointer, touch and keyboard workflows must produce the same authored result. Hover-only information needs a selectable/touch equivalent. Esc cancels the current wire or drag without silently deselecting the Map paint tool.
- During an edit, no global grey flash or preview restart for pure layout changes. Errors point to the actual item on canvas and use author-facing language.

## Implementation audit targets, not permission to copy defects

- Browser graph: `browser/src/LogicCanvas.tsx`, `browser/src/FlowCanvas.tsx`, `browser/src/StateCard.css`, `browser/src/styles.css`, and graph layout modules.
- Desktop reference: `src/MachineMapView.tsx`, `src/machineMap.css` and related route/action components. Inspect actual behavior and styling before reproducing it; desktop is a design reference, not proof that every behavior should be copied.
- Current browser outer routes use React Flow `smoothstep` with blue dashed edges in several branches; internal flows use `.flow-inner-wire` SVG paths. This split is exactly why a consolidated connector specification is needed. Specify semantic tokens, path shape, marker, selected/hover/active states, hit area, socket geometry and zoom behavior in one place.
- Reuse one implementation or shared tokens where feasible. If different geometry is required for inner flow versus machine route, document the reason and keep their colour, arrow and selection semantics aligned.

## Review gate for every new visual primitive

Before implementation, show a small mockup or in-app prototype beside existing State/machine/flow visuals. Check normal and dark themes at overview, 100%, 150% and high zoom, with selected, hovered, active and unconnected states. Test drag, wire, resize, pan and touch. Verify route readability on a multi-branch flow and on a machine with several inputs. The author reviews the grammar once; future components follow it instead of reintroducing browser defaults.
