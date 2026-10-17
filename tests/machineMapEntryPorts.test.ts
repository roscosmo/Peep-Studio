import assert from "node:assert/strict";
import { Position, type Edge, type InternalNode, type Node } from "@xyflow/react";
import { adoptUserNodes, getEdgePosition, ConnectionMode } from "@xyflow/system";
import { measuredStateEntryPorts, closestStateEntryPort } from "../src/SceneInspection.js";
import { STATE_GRAPH_ENTRY_PORTS, stateEntryPortId, buildStateTransitionRoute } from "../src/stateGraph.js";
import { handleBoundary } from "../src/graphArrowGeometry.js";
import { applyMapPathLayout, pathLayoutSignature, moveMapElement, refreshMapNodes, routeMovedState } from "../src/machineMapLayout.js";
import { parseStudioLayout, type SceneLayout } from "../electron/studioLayout.js";

const node: InternalNode = {
  id: "state:b", type: "stateCard", position: { x: 30, y: 60 }, data: {},
  measured: { width: 320, height: 500 },
  internals: { positionAbsolute: { x: 1030, y: 2060 }, z: 0, userNode: {} as InternalNode,
    handleBounds: { source: [], target: STATE_GRAPH_ENTRY_PORTS.map(port => ({
      id: stateEntryPortId(port.handle, port.side), nodeId: "state:b", type: "target" as const,
      position: port.side === "left" ? Position.Left : port.side === "right" ? Position.Right : port.side === "top" ? Position.Top : Position.Bottom,
      x: (port.handle.endsWith("left") ? 0 : 300) + (port.side === "left" ? -10 : port.side === "right" ? 10 : 0),
      y: (port.handle.startsWith("entry-top") ? 0 : 480) + (port.side === "top" ? -10 : port.side === "bottom" ? 10 : 0),
      width: 10, height: 10,
    })) } },
};
const before = structuredClone(node);
const ports = measuredStateEntryPorts(node);
assert.equal(ports.length, 8, "both arrival directions of all four V2 corners");
for (const port of ports) {
  assert.equal(port.stateId, "state:b", "never offer a different State");
  const handle = node.internals.handleBounds!.target!.find(handle => handle.id === stateEntryPortId(port.handle, port.side))!;
  assert.deepEqual(port.point, { x: 1030 + handle.x + 5, y: 2060 + handle.y + 5 }, "use measured absolute sockets, including machine offset");
  const closest = closestStateEntryPort(ports, port.point)!;
  assert.equal(closest.handle, port.handle); assert.equal(closest.side, port.side);
  assert.equal(closest.stateId, "state:b");
}
assert.equal(closestStateEntryPort(ports, { x: -1000, y: -1000 }), null, "drop away from this State cancels");
assert.equal(closestStateEntryPort(ports, { x: 1180, y: 2300 }), null, "State body is not a destination socket");
assert.deepEqual(measuredStateEntryPorts(undefined), []);
assert.deepEqual(measuredStateEntryPorts({ ...node, type: "sceneDestination" }), [], "Scene endpoints are excluded");
assert.deepEqual(measuredStateEntryPorts({ ...node, internals: { ...node.internals, handleBounds: undefined } }), []);
assert.deepEqual(node, before);
node.internals.positionAbsolute.x += 200;
node.internals.handleBounds!.target![0].y += 40;
assert.deepEqual(measuredStateEntryPorts(node)[0].point, { x: ports[0].point.x + 200, y: ports[0].point.y + 40 }, "movement and socket remeasurement are reflected");

const edge: Edge = { id: "route", source: "state:a", sourceHandle: "A", target: "state:b", targetHandle: "entry-top-left:left",
  data: { route_id: "route", targetHandle: "entry-top-left", targetSide: "left", guards: [], actions: [{ kind: "run_flowchart", flowchart_ref: "check" }] } };
const original = structuredClone(edge);
for (const port of STATE_GRAPH_ENTRY_PORTS) {
  const layout: SceneLayout = { nodes: {}, paths: { route: { signature: pathLayoutSignature(edge), rails: [{ axis: "x", value: 900 }],
    targetHandle: port.handle, targetSide: port.side, tokenPositions: { actions: [0.4] } } } };
  const reopened = parseStudioLayout(JSON.parse(JSON.stringify({ version: 1, scenes: { scene: layout } }))).scenes.scene;
  const arranged = applyMapPathLayout(edge, reopened);
  assert.equal(arranged.targetHandle, stateEntryPortId(port.handle, port.side));
  assert.equal(arranged.data!.targetHandle, port.handle); assert.equal(arranged.data!.targetSide, port.side);
  assert.equal(arranged.data!.sameStateEntryPorts, true);
  assert.equal(arranged.data!.onSetEntryTarget, undefined, "no runtime-retarget callback");
  assert.equal(arranged.target, edge.target); assert.equal(arranged.source, edge.source);
  assert.equal(pathLayoutSignature(arranged), pathLayoutSignature(edge), "layout cannot change route identity, targets or actions");
  assert.deepEqual(arranged.data!.tokenPositions, { actions: [0.4] });
  const reset = applyMapPathLayout(edge, { nodes: {}, paths: {} });
  assert.equal(reset.targetHandle, edge.targetHandle, "undo restores the original socket");
  assert.equal(applyMapPathLayout({ ...edge, target: "state:c" }, reopened).targetHandle, edge.targetHandle, "a semantic target change invalidates old corner layout");
  const nodes = [{ id: "machine:m", type: "machineGroup", position: { x: 0, y: 0 }, data: {} },
    { ...node, parentId: "machine:m" }, { id: "state:a", parentId: "machine:m", position: { x: 0, y: 80 }, data: {} }];
  const moved = moveMapElement(nodes, [arranged], reopened, { ...nodes[0], position: { x: 40, y: 50 } });
  assert.equal(applyMapPathLayout(edge, moved).targetHandle, arranged.targetHandle, "moving a machine retains chosen corner");
  assert.deepEqual(moved.paths.route.rails, [{ axis: "x", value: 940 }]);
}
assert.deepEqual(edge, original, "source edge is never mutated");
const self = applyMapPathLayout({ ...edge, target: edge.source }, { nodes: {}, paths: {} });
assert.equal(self.data!.sameStateEntryPorts, true, "visual self-returns support corner placement too");
const scene = applyMapPathLayout({ ...edge, target: "end:route", targetHandle: "response-in" }, { nodes: {}, paths: {} });
assert.equal(scene.targetHandle, "response-in"); assert.equal(scene.data!.sameStateEntryPorts, false);
console.log("Machine-map same-State corner placement passed");

// Reproduce the selection refresh against the installed ReactFlow implementation,
// not just our geometry helper. Missing geometry makes EdgeWrapper unmount the
// edge and run its drag-listener cleanup, even if sockets return a frame later.
const measured: Node[] = [
  { id: "state:a", type: "stateCard", position: { x: 0, y: 0 }, data: {}, measured: { width: 320, height: 500 } },
  { id: "state:b", type: "stateCard", position: { x: 600, y: 0 }, data: {}, measured: { width: 320, height: 500 } },
];
const lookup = new Map<string, InternalNode>(), parents = new Map<string, Map<string, InternalNode>>();
function seedMeasuredMap() {
  adoptUserNodes(measured, lookup, parents);
  lookup.get("state:a")!.internals.handleBounds = { source: [
    { id: "A", nodeId: "state:a", type: "source", position: Position.Right, x: 316, y: 100, width: 8, height: 8 },
  ], target: [] };
  lookup.get("state:b")!.internals.handleBounds = structuredClone(before.internals.handleBounds);
}
const edgeGeometry = () => getEdgePosition({ id: "route", sourceNode: lookup.get("state:a")!, targetNode: lookup.get("state:b")!,
  sourceHandle: "A", targetHandle: "entry-top-left:left", connectionMode: ConnectionMode.Strict });
seedMeasuredMap();
assert(edgeGeometry());
const selectionRefresh = measured.map(({ measured: _dimensions, ...n }) => ({ ...n, data: { selection: "route" } }));
adoptUserNodes(selectionRefresh, lookup, parents);
assert.equal(edgeGeometry(), null, "old replacement loses geometry and interrupts the mounted arrow gesture");
seedMeasuredMap();
const expectedGeometry = edgeGeometry();
let current = measured;
for (let tick = 0; tick < 5; tick++) {
  current = refreshMapNodes(current, selectionRefresh.map(n => ({ ...n, data: { selection: "route", active: tick % 2 === 0 } })));
  adoptUserNodes(current, lookup, parents);
  assert.deepEqual(edgeGeometry(), expectedGeometry, "selection/preview refresh never removes the active edge");
  assert.equal(measuredStateEntryPorts(lookup.get("state:b")).length, 8, "drag destinations remain measured");
}
assert.deepEqual(current[0].data, { selection: "route", active: true }, "fresh selection/preview data still arrives");
const movedNodes = refreshMapNodes(current, selectionRefresh.map(n => ({ ...n, position: { x: n.position.x + 20, y: 30 } })));
adoptUserNodes(movedNodes, lookup, parents);
assert.equal(edgeGeometry()!.targetX, expectedGeometry!.targetX + 20);
assert.equal(edgeGeometry()!.targetY, expectedGeometry!.targetY + 30);
const resized = refreshMapNodes(current, [{ ...current[0], measured: { width: 400, height: 600 } }]);
assert.deepEqual(resized[0].measured, { width: 400, height: 600 }, "new measurements must not be overwritten");
assert.equal(refreshMapNodes(current, [{ ...selectionRefresh[0], type: "sceneDestination" }])[0].measured, undefined,
  "replacement node types get fresh measurements");
assert.equal(refreshMapNodes(current, [{ ...selectionRefresh[0], id: "state:new" }])[0].measured, undefined);
assert.equal(refreshMapNodes(current, []).length, 0, "removed nodes are not resurrected");
console.log("Machine-map drag regression: ReactFlow keeps socket geometry through selection and preview refreshes");

seedMeasuredMap();
const untouched: Edge = { ...edge, id: "untouched", source: "state:c", target: "state:d" };
const selfEdge: Edge = { ...edge, id: "self", target: edge.source };
const sceneEdge: Edge = { ...edge, id: "scene-exit", target: "end:route" };
const stored: SceneLayout = { nodes: {}, paths: { untouched: { signature: pathLayoutSignature(untouched), rails: [] } } };
const routeEdges = [edge, untouched, selfEdge, sceneEdge];
const getNode = (id: string) => lookup.get(id);
function routeLength(source: InternalNode, target: InternalNode, portId: string, rails: NonNullable<SceneLayout["paths"][string]>["rails"]) {
  const start = handleBoundary(source.internals.positionAbsolute, source.internals.handleBounds!.source![0]);
  const socket = target.internals.handleBounds!.target!.find(handle => handle.id === portId)!;
  const end = handleBoundary(target.internals.positionAbsolute, socket);
  const route = buildStateTransitionRoute({ sourceX: start.x, sourceY: start.y, targetX: end.x, targetY: end.y,
    sourceSide: Position.Right, targetSide: socket.position, rails });
  return route.points.slice(1).reduce((sum, point, i) => sum + Math.abs(point.x - route.points[i].x) + Math.abs(point.y - route.points[i].y), 0);
}
for (const movedId of ["state:a", "state:b"]) {
  for (const position of [{ x: 700, y: 700 }, { x: -700, y: -700 }, { x: -700, y: 700 }, { x: 700, y: -700 }]) {
    for (const rails of [[], [{ axis: "x" as const, value: 400 }, { axis: "y" as const, value: -250 }]]) {
      seedMeasuredMap();
      const initial: SceneLayout = { ...stored, paths: { ...stored.paths, route: {
        signature: pathLayoutSignature(edge), rails, targetHandle: "entry-top-right", targetSide: "right", tokenPositions: { actions: [0.6] },
      } } };
      const snapshot = structuredClone(initial);
      const moved = { ...measured.find(n => n.id === movedId)!, position };
      const next = routeMovedState(routeEdges, initial, moved, getNode);
      const source = structuredClone(lookup.get(edge.source)!);
      const target = structuredClone(lookup.get(edge.target)!);
      (movedId === edge.source ? source : target).internals.positionAbsolute = position;
      const choice = applyMapPathLayout(edge, next);
      const bestLength = Math.min(...STATE_GRAPH_ENTRY_PORTS.map(port => routeLength(source, target, stateEntryPortId(port.handle, port.side), rails)));
      assert(Math.abs(routeLength(source, target, choice.targetHandle!, rails) - bestLength) < 0.01,
        "moving either endpoint selects the shortest of the eight existing entry approaches");
      assert.equal(choice.source, edge.source); assert.equal(choice.sourceHandle, edge.sourceHandle); assert.equal(choice.target, edge.target);
      assert.deepEqual(choice.data!.actions, edge.data!.actions);
      assert.deepEqual(next.paths.route.rails, rails, "manual bends survive automatic corner choice");
      assert.deepEqual(next.paths.route.tokenPositions, { actions: [0.6] });
      assert.deepEqual(next.paths.untouched, stored.paths.untouched);
      assert.equal(next.paths.self, undefined, "moving a self-loop as a whole does not rearrange its corner");
      assert.equal(next.paths["scene-exit"], undefined, "Scene exits are not State entry sockets");
      assert.deepEqual(initial, snapshot);
      const stable = routeMovedState(routeEdges, next, moved, getNode);
      assert.deepEqual(stable.paths, next.paths, "ties keep the current port without oscillation");
    }
  }
}
seedMeasuredMap();
const parent: InternalNode = { id: "machine:m", type: "machineGroup", position: { x: 1000, y: 2000 }, data: {}, measured: {},
  internals: { positionAbsolute: { x: 1000, y: 2000 }, z: 0, userNode: { id: "machine:m", position: { x: 1000, y: 2000 }, data: {} } } };
lookup.set(parent.id, parent);
const relative = { ...measured[1], parentId: parent.id, position: { x: -300, y: -1300 } };
assert.deepEqual(routeMovedState([edge], stored, relative, getNode),
  routeMovedState([edge], stored, { ...measured[1], position: { x: 700, y: 700 } }, getNode), "nested State positions use the machine's absolute origin");
assert.equal(routeMovedState(routeEdges, stored, parent, getNode), stored, "whole-machine movement leaves internal corners alone");
lookup.get("state:b")!.internals.handleBounds = undefined;
assert.deepEqual(routeMovedState([edge], stored, measured[1], getNode), stored, "unmeasured sockets never invent corner geometry");
console.log("Machine-map automatic corners: incoming/outgoing State moves, measured sockets, shortest routes, manual bends and stable ties passed");
