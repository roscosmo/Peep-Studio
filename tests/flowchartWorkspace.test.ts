import assert from "node:assert/strict";
import { displayedFlowchart, flowchartGroupId, flowchartNodeLayoutId, movedFlowchartLayout } from "../src/flowchartWorkspaceLayout";
import { parseStudioLayout } from "../electron/studioLayout";
import type { CallableFlowchart } from "../src/types";
const chart: CallableFlowchart = { flowchart_id: "check", display_name: "Check", root: "end", variable_writes: [], object_writes: [],
  nodes: [{ node_id: "end", kind: "return" }], layout: { end: { x: 20, y: 70 } } };
const original = structuredClone(chart);
const layout = { nodes: { "state:a": { x: 10, y: 10 }, [flowchartGroupId(chart.flowchart_id)]: { x: 300, y: 500 },
  [flowchartNodeLayoutId("check", "end")]: { x: 200, y: 100 } }, paths: {} };
const display = displayedFlowchart(chart, layout);
assert.deepEqual(display.layout!.end, { x: 200, y: 100 });
assert.equal(display.nodes, chart.nodes, "display overlay does not replace executable nodes");
const moved = movedFlowchartLayout(layout, { ...display, layout: { ...display.layout, end: { x: 350, y: 200 } } });
assert.deepEqual(moved.nodes[flowchartNodeLayoutId("check", "end")], { x: 350, y: 200 });
assert.deepEqual(moved.nodes[flowchartGroupId("check")], layout.nodes[flowchartGroupId("check")]);
assert.deepEqual(moved.nodes["state:a"], layout.nodes["state:a"]);
assert.deepEqual(parseStudioLayout({ version: 1, scenes: { main: moved } }).scenes.main, moved);
assert.deepEqual(chart, original, "arrangement never changes the backend flowchart document");
console.log("Flowcharts workspace: independent group/node layout, existing-layout fallback and portable metadata passed");
