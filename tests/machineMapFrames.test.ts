import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Node } from "@xyflow/react";
import { FRAME_EDGES, frameRect, frameContents, resizedFrame, resizeFrameNodes, resizeFrameLayout, isMapPanButton, draggedMapViewport, containMachineFrames, machineAtPoint } from "../src/machineMapFrames.js";
import { captureMapLayout, moveMapElement } from "../src/machineMapLayout.js";
import { MachineGroupNode } from "../src/MachineMapView.js";
import { parseStudioLayout } from "../electron/studioLayout.js";

const nodes: Node[] = [
  { id: "machine:m", type: "machineGroup", position: { x: 100, y: 200 }, style: { width: 1000, height: 800 }, data: {} },
  { id: "state:a", parentId: "machine:m", position: { x: 100, y: 150 }, style: { width: 300, height: 200 }, data: {} },
  { id: "handler:timer", parentId: "machine:m", position: { x: 500, y: 450 }, style: { width: 400, height: 250 }, data: {} },
  { id: "machine:other", type: "machineGroup", position: { x: 150, y: 250 }, style: { width: 500, height: 500 }, data: {} },
];
const layout = captureMapLayout(nodes, { nodes: {}, paths: { route: { signature: "original", rails: [{ axis: "x", value: 900 }] } } });
assert.deepEqual(layout.frames, { "machine:m": { width: 1000, height: 800 }, "machine:other": { width: 500, height: 500 } });
const start = frameRect(nodes[0]!);
const content = frameContents(nodes, "machine:m");
assert.deepEqual(content, { x: 200, y: 350, width: 800, height: 550 });
for (const edge of FRAME_EDGES) {
  const dx = edge.includes("left") ? -80 : 80, dy = edge.includes("top") ? -90 : 90;
  const rect = resizedFrame(start, edge, dx, dy, content);
  const nextNodes = resizeFrameNodes(nodes, "machine:m", rect);
  const liveLayout = captureMapLayout(nextNodes, layout);
  const savedLayout = resizeFrameLayout(nodes, layout, "machine:m", rect);
  assert.deepEqual(liveLayout, savedLayout, `${edge}: saved rectangle matches live geometry`);
  for (const id of ["state:a", "handler:timer", "machine:other"]) assert.deepEqual(savedLayout.nodes[id], layout.nodes[id], `${edge}: contents and neighbouring machines do not move`);
  assert.deepEqual(savedLayout.paths, layout.paths, `${edge}: connection bends stay fixed`);
  assert.deepEqual(savedLayout.frames?.["machine:m"], { width: rect.width, height: rect.height });
  assert.deepEqual(parseStudioLayout({ version: 1, scenes: { scene: savedLayout } }).scenes.scene, savedLayout);
}
assert.deepEqual(resizedFrame(start, "top-left", 0, 0, content), start);
const limited = resizedFrame(start, "bottom-right", -9999, -9999, content);
assert(limited.x + limited.width >= content!.x + content!.width);
assert(limited.y + limited.height >= content!.y + content!.height);
const emptyMinimum = resizedFrame(start, "top-left", 9999, 9999);
assert.equal(emptyMinimum.width, 320); assert.equal(emptyMinimum.height, 120);
const moved = moveMapElement(nodes, [], layout, { ...nodes[0]!, position: { x: 400, y: 500 } });
assert.deepEqual(moved.frames, layout.frames, "moving a box preserves its size");
assert.deepEqual(moved.nodes["state:a"], { x: 500, y: 650 }, "moving the box carries its contents");
assert.deepEqual(moved.nodes["machine:other"], layout.nodes["machine:other"], "overlap does not displace a neighbour");
assert.deepEqual(parseStudioLayout({ version: 1, scenes: { scene: { nodes: {}, paths: {} } } }).scenes.scene, { nodes: {}, paths: {} }, "old layout files remain readable");
assert.throws(() => parseStudioLayout({ version: 1, scenes: { scene: { nodes: {}, paths: {}, frames: { "machine:m": { width: 0, height: 200 } } } } }), /size/);
assert.throws(() => parseStudioLayout({ version: 1, scenes: { scene: { nodes: {}, paths: {}, frames: { "state:a": { width: 300, height: 200 } } } } }), /identifier/);
assert.deepEqual([0, 1, 2].map(isMapPanButton), [false, true, false], "only the middle pan button bypasses card controls");
for (const zoom of [0.1, 0.7, 2]) assert.deepEqual(draggedMapViewport({ x: 4, y: -5, zoom }, 100, -50), { x: 104, y: -55, zoom }, "pan uses screen pixels, not zoom-scaled layout units");
const html = renderToStaticMarkup(createElement(MachineGroupNode, { id: "machine:m", data: { name: "Hunger", count: 3, editable: true, onResize() {} } }));
assert.equal((html.match(/class="machine-frame-resize nodrag nopan"/g) ?? []).length, 8);
for (const edge of FRAME_EDGES) assert(html.includes(`data-edge="${edge}"`));
assert.doesNotMatch(html, /Timers|schedules|lane-title/);
assert.match(html, /Middle-drag anywhere to pan/);
console.log("Machine frames: eight resize directions, fixed contents, movable boxes, saved sizes, overlap isolation and pan-button geometry passed (headless)");
for (const position of [{ x: -240, y: -180 }, { x: 1400, y: 1200 }, { x: -100, y: 1300 }, { x: 1500, y: -100 }]) {
  const displaced = nodes.map(node => node.id === "state:a" ? { ...node, position } : node);
  const before = captureMapLayout(displaced, layout);
  const expanded = containMachineFrames(displaced);
  const box = frameRect(expanded[0]!);
  const contents = frameContents(expanded, "machine:m")!;
  assert(box.x <= contents.x - 24 && box.y <= contents.y - 60);
  assert(box.x + box.width >= contents.x + contents.width + 24);
  assert(box.y + box.height >= contents.y + contents.height + 24);
  const after = captureMapLayout(expanded, layout);
  for (const id of ["state:a", "handler:timer", "machine:other"]) assert.deepEqual(after.nodes[id], before.nodes[id]);
  assert.deepEqual(after.paths, before.paths);
  assert.equal(containMachineFrames(expanded), expanded, "stable containment must not repeatedly resize");
  assert.deepEqual(parseStudioLayout({ version: 1, scenes: { scene: after } }).scenes.scene, after);
}
assert.equal(machineAtPoint(nodes, { x: 120, y: 220 }), "m");
assert.equal(machineAtPoint(nodes, { x: -20, y: -20 }), undefined);
assert.equal(machineAtPoint(nodes.map(node => node.id === "machine:other" ? { ...node, zIndex: 10 } : node), { x: 180, y: 280 }), "other");
assert.equal(machineAtPoint(nodes.map(node => ({ ...node, hidden: true })), { x: 180, y: 280 }), undefined);
console.log("Containment: growth in every direction, fixed absolute positions, persistent bounds and placement hit testing passed.");
