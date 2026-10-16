import assert from "node:assert/strict";
import { Position, type Edge, type InternalNode } from "@xyflow/react";
import { machineMapZoomStyle, applyMachineMapZoom } from "../src/machineMapZoom.js";
import { stateTransitionPeerGeometry } from "../src/SceneInspection.js";

const far = machineMapZoomStyle(0.1), near = machineMapZoomStyle(1);
assert.equal(far["--map-detail-opacity"], "0");
assert.equal(far["--map-detail-visibility"], "hidden", "fully faded controls are not interactive");
assert.equal(near["--map-detail-opacity"], "1");
assert.equal(near["--map-action-visibility"], "visible");
let previous = machineMapZoomStyle(0.1);
for (let step = 101; step <= 1000; step++) {
  const next = machineMapZoomStyle(step / 1000);
  for (const key of ["--map-detail-opacity", "--map-action-opacity"] as const) {
    assert(Number(next[key]) >= Number(previous[key]), "fade is monotonic");
    assert(Number(next[key]) - Number(previous[key]) < 0.004, "no hard jump, including the old 0.55 threshold");
    assert(Number(next[key]) <= 1);
  }
  previous = next;
}
const writes = new Map<string, string>();
const style = { setProperty: (name: string, value: string | null) => { writes.set(name, value!); } };
for (const zoom of [0.2, 0.55, 0.9, 0.4]) {
  applyMachineMapZoom(style, zoom);
  assert.deepEqual(Object.fromEntries(writes), machineMapZoomStyle(zoom));
}
assert.deepEqual([...writes.keys()].sort(), ["--map-action-opacity", "--map-action-visibility", "--map-detail-opacity", "--map-detail-visibility"],
  "zoom writes only paint properties, never dimensions, transforms or graph data");

function node(id: string, x: number, y: number): InternalNode {
  return {
    id, position: { x, y }, data: {}, measured: { width: 300, height: 200 },
    internals: { positionAbsolute: { x, y }, z: 0, userNode: { id, position: { x, y }, data: {} },
      handleBounds: {
        source: [{ id: "out", nodeId: id, type: "source", position: Position.Right, x: 295, y: 100, width: 10, height: 10 }],
        target: [{ id: "in", nodeId: id, type: "target", position: Position.Left, x: -5, y: 20, width: 10, height: 10 }],
      } },
  };
}
const nodes = new Map([["a", node("a", 0, 0)], ["b", node("b", 600, 300)]]);
const edges: Edge[] = [{ id: "ab", source: "a", target: "b", sourceHandle: "out", targetHandle: "in", type: "stateTransition" }];
const first = stateTransitionPeerGeometry(edges, nodes);
assert(first.segments.get("ab")!.length > 0);
for (let i = 0; i < 1000; i++) {
  applyMachineMapZoom(style, 0.1 + i / 1000);
  assert.equal(stateTransitionPeerGeometry(edges, nodes), first,
    "progressive zoom retains cached peer geometry throughout the entire fade range");
}
nodes.get("b")!.selected = true;
assert.equal(stateTransitionPeerGeometry(edges, nodes), first, "selection is not geometry");
nodes.get("b")!.internals.positionAbsolute.x += 75;
const moved = stateTransitionPeerGeometry(edges, nodes);
assert.notEqual(moved, first, "in-place node movement invalidates geometry");
assert.notDeepEqual(moved.segments, first.segments);
nodes.get("b")!.internals.handleBounds!.target![0].y += 45;
const resized = stateTransitionPeerGeometry(edges, nodes);
assert.notEqual(resized, moved, "detail-mode socket remeasurement invalidates geometry");
assert.notDeepEqual(resized.segments, moved.segments);
nodes.get("b")!.internals.handleBounds = { source: [], target: [] };
assert.equal(stateTransitionPeerGeometry(edges, nodes).segments.size, 0, "missing sockets do not retain stale paths");
nodes.set("b", node("b", 600, 300));
const restored = stateTransitionPeerGeometry(edges, nodes);
assert.deepEqual(restored.segments, first.segments, "restoring sockets restores geometry");
const rerouted = [{ ...edges[0], data: { rails: [{ axis: "x", value: 420 }] } }];
assert.notEqual(stateTransitionPeerGeometry(rerouted, nodes), restored, "new authored edge data has its own cache");
assert.notDeepEqual(stateTransitionPeerGeometry(rerouted, nodes).segments, restored.segments, "changed rails change the path");
assert.equal(stateTransitionPeerGeometry(edges, nodes), restored, "graphs do not evict one another");
console.log("Machine map performance: continuous paint-only zoom, shared geometry reuse, movement/resize invalidation passed");
