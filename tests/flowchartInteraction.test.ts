import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { addDisconnectedFlowNode, connectFlowchart, flowInputPoint, flowOutputPoint } from "../src/flowchartInteraction";
import { parseStudioLayout } from "../electron/studioLayout";
import { FlowchartCanvas, FlowchartInspector } from "../src/Flowcharts";
import { nodeEdges, nodeLabel, flowNodeHeight } from "../src/flowchartModel";
import type { CallableFlowchart, SceneDocument, ProjectDocument, FlowchartCapability } from "../src/types";
const chart: CallableFlowchart = { flowchart_id: "check", display_name: "Check", root: "condition", variable_writes: [], object_writes: [], nodes: [
  { node_id: "condition", kind: "decision", branches: [{ when: { machine_ref: "machine", state_ref: "a" }, next: "pass" }], default: "reject" },
  { node_id: "pass", kind: "return" }, { node_id: "reject", kind: "return" },
] };
const original = structuredClone(chart);
for (const kind of ["decision", "actions"] as const) {
  const added = addDisconnectedFlowNode(chart, kind, { x: 500, y: 400 });
  assert.equal(added.chart.root, chart.root, "placement never changes Entry");
  assert.deepEqual(added.chart.nodes.slice(0, chart.nodes.length), chart.nodes, "placement never rewires existing nodes");
  const node = added.chart.nodes.at(-1)!;
  if (node.kind === "decision") {
    assert.equal(node.branches.length, 1); assert.equal(node.branches[0].next, ""); assert.equal(node.default, "");
    assert.deepEqual(node.branches[0].when, { variable_scope: "scene", variable_ref: "", operator: "eq", value: 0 });
    assert.deepEqual(nodeEdges(node), [{ label: "True", target: "" }, { label: "False", target: "" }]);
    assert.equal(nodeLabel(added.chart, node), "Set condition…");
  }
  if (node.kind === "actions") assert.equal(node.next, "");
  const stored = { version: 1 as const, scenes: { main: { nodes: {}, paths: {}, checks: { check: { definitionOnly: true, chart: added.chart } } } } };
  assert.deepEqual(parseStudioLayout(JSON.parse(JSON.stringify(stored))), stored, "disconnected work remains saveable");
}
const changed = connectFlowchart(chart, { source: "condition", index: 0 }, "reject")!;
assert.equal(changed.nodes[0].kind === "decision" && changed.nodes[0].branches[0].next, "reject");
assert.equal(changed.nodes[0].kind === "decision" && changed.nodes[0].default, "reject");
const fallback = connectFlowchart(chart, { source: "condition", index: 1 }, "pass")!;
assert.equal(fallback.nodes[0].kind === "decision" && fallback.nodes[0].default, "pass");
assert.deepEqual(chart, original);
assert.equal(connectFlowchart(chart, { source: null, index: 0 }, "pass")!.root, "pass");
assert.equal(connectFlowchart(chart, { source: "condition", index: 0 }, "condition"), null);
assert.equal(connectFlowchart(chart, { source: "condition", index: 4 }, "pass"), null);
assert.equal(connectFlowchart(chart, { source: "pass", index: 0 }, "reject"), null);
assert.equal(connectFlowchart(chart, { source: null, index: 0 }, "foreign"), null);
assert.deepEqual(flowInputPoint({ x: 20, y: 30 }), { x: 120, y: 22 });
assert.notDeepEqual(flowOutputPoint({ x: 0, y: 0 }, 0, 2), flowOutputPoint({ x: 0, y: 0 }, 1, 2));
const empty = { ...chart, root: "pass", nodes: chart.nodes.slice(1) };
const html = renderToStaticMarkup(createElement(FlowchartCanvas, { chart: empty, scene: { scene_id: "main" } as SceneDocument,
  selection: { kind: "scene" }, preview: null, disabled: false, onSelect: () => {}, onMove: () => {}, onEdit: () => {} }));
assert.match(html, /Flowchart entry output/);
assert.match(html, /data-flow-input="pass"/);
assert.match(html, /data-flow-input="reject"/);
assert.match(html, /flowchart-socket input/);
assert(!html.includes('draggable="true"'), "wiring uses pointer sockets, not HTML drag/drop");
const actionChart: CallableFlowchart = { ...chart, root: "act", nodes: [{ node_id: "act", kind: "actions", actions: [{ kind: "request_render" }, { kind: "set_variable", variable_scope: "scene", variable_ref: "level", operation: "assign", value: 2 }], next: "pass" }, { node_id: "pass", kind: "return" }] };
const actionMarkup = renderToStaticMarkup(createElement(FlowchartCanvas, { chart: actionChart, scene: { scene_id: "main" } as SceneDocument,
  selection: { kind: "scene" }, preview: null, disabled: false, onSelect: () => {}, onMove: () => {}, onEdit: () => {} }));
assert.equal((actionMarkup.match(/class="state-transition-token nodrag"/g) ?? []).length, 1, "backend redraw actions stay hidden");
assert(!actionMarkup.includes('data-flow-input="act"'), "actions do not have input sockets");
assert.match(actionMarkup, /state-transition-token-count/);
assert.match(actionMarkup, /state-transition-xy-icon/);
assert.equal(flowNodeHeight(actionChart.nodes[0]), 96);
const blank = addDisconnectedFlowNode({ ...chart, nodes: [] }, "decision", { x: 100, y: 100 });
const inspectorScene = { scene_id: "main", variables: [], machine_logic: { machines: [], flowcharts: [blank.chart] } } as unknown as SceneDocument;
const inspector = renderToStaticMarkup(createElement(FlowchartInspector, { scene: inspectorScene,
  document: { project: {}, variables: [] } as unknown as ProjectDocument,
  capability: { maximum_predicate_depth: 8, maximum_branches_per_node: 8 } as FlowchartCapability,
  selection: { kind: "flowchart", id: blank.chart.flowchart_id, nodeId: blank.id }, disabled: false, saveContext: { revision: "1:1", ready: true }, onSelect: () => {}, onApply: async () => ({ ok: true as const, revision: "1:1" }) }));
assert.match(inspector, /Condition variable/);
assert.match(inspector, /Choose variable/);
assert.match(inspector, /Comparison/);
assert(!inspector.includes('aria-label="Flowchart name"'));
assert(!inspector.includes("Write ownership"));
assert(!inspector.includes("Add unconnected node"));
assert(!inspector.includes("Delete chart"));
console.log("Flowchart sockets: entry, branch/fallback rewiring, invalid endpoints, geometry and visible empty-draft inputs passed (headless)");
