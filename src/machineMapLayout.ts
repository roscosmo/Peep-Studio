import type { Edge, Node, InternalNode } from "@xyflow/react";
import type { SceneLayout, LayoutPath } from "../electron/studioLayout";
import type { EditorNodePosition, SceneDocument, ProjectLoadResult, ProjectHistoryResult, ProjectSaveResult } from "./types";
import { arrangeMachineMap, machineMapGroupBounds, type CardPresentation, type MachineMapPositions } from "./machineMap";
import { STATE_GRAPH_ENTRY_PORTS, stateEntryPortId, buildStateTransitionRoute } from "./stateGraph";
import { handleBoundary } from "./graphArrowGeometry";
import { decisionNodeId } from "./machineDecisions";

export const EMPTY_MAP_LAYOUT: SceneLayout = { nodes: {}, paths: {} };

// ReactFlow drops socket bounds when a replacement node omits measured. Preserve
// them across data/selection refreshes so mounted edges keep their drag listeners.
// Real DOM size changes are still measured by ReactFlow's ResizeObserver.
export function refreshMapNodes<T extends Node>(current: T[], next: T[]): T[] {
  const previous = new Map(current.map(node => [node.id, node]));
  return next.map(node => {
    const old = previous.get(node.id);
    return old?.type === node.type && old?.measured && !node.measured
      ? { ...node, measured: old.measured } : node;
  });
}

export function arrangedMachineMapLayout(scene: SceneDocument, cards: Record<string, CardPresentation> = {}): SceneLayout {
  const positions = arrangeMachineMap(scene, cards);
  const nodes: SceneLayout["nodes"] = Object.fromEntries([
    ...Object.entries(positions.machines).map(([id, point]) => [`machine:${id}`, point]),
    ...Object.entries(positions.states).map(([id, point]) => [`state:${id}`, point]),
  ]);
  for (const machine of scene.machine_logic?.machines ?? []) {
    const origin = positions.machines[machine.machine_id]!;
    const bounds = machineMapGroupBounds(scene, machine.machine_id, positions, cards);
    for (const item of bounds.handlers) nodes[`handler:${item.route.route_id}`] = { x: origin.x + item.position.x, y: origin.y + item.position.y };
    for (const item of bounds.ends) nodes[`end:${item.path.id}`] = { x: origin.x + item.position.x, y: origin.y + item.position.y };
    for (const item of bounds.decisions) nodes[decisionNodeId(item.path.id)] = { x: origin.x + item.position.x, y: origin.y + item.position.y };
    for (const item of bounds.responses) nodes[`response:${item.route.route_id}`] = { x: origin.x + item.position.x, y: origin.y + item.position.y };
  }
  return { nodes, paths: {} };
}

// Called only for a newly created canonical working copy, never ordinary Open.
// Use the same arrangement as the button and save it with that disposable copy.
export async function initializeWorkingCopyLayout(initial: ProjectLoadResult,
  write: (params: { project_revision: number; layout_revision: number; scene_id: string; layout: SceneLayout }) => Promise<ProjectHistoryResult>,
  save: (revision: number) => Promise<ProjectSaveResult>,
  onResult: (result: ProjectLoadResult) => void = () => {}) {
  let result = initial, changed = false;
  if (!result.valid || !result.document) return result;
  for (const scene of result.document.scenes ?? []) {
    if (!scene.machine_logic || result.studio_layout?.scenes[scene.scene_id] !== undefined) continue;
    result = { ...result, ...await write({ project_revision: result.project_revision,
      layout_revision: result.studio_layout_revision ?? 0, scene_id: scene.scene_id, layout: arrangedMachineMapLayout(scene) }) };
    changed = true;
    onResult(result);
  }
  if (changed) { result = { ...result, ...await save(result.project_revision) }; onResult(result); }
  return result;
}

// These are measured card-local points, not graph nodes or State destinations.
export function machineLocalActionConnector(source: EditorNodePosition, tokens: EditorNodePosition[]): string {
  if (!tokens.length) return "";
  const first = tokens[0]!;
  const bendX = source.x + Math.min(16, Math.max(0, (first.x - source.x) / 2));
  return `M ${source.x} ${source.y} H ${bendX} V ${first.y}`
    + tokens.map(point => ` L ${point.x} ${point.y}`).join("");
}
export function mapLayoutPositions(base: MachineMapPositions, layout: SceneLayout): MachineMapPositions {
  return {
    machines: Object.fromEntries(Object.entries(base.machines).map(([id, point]) => [id, layout.nodes[`machine:${id}`] ?? point])),
    states: Object.fromEntries(Object.entries(base.states).map(([id, point]) => [id, layout.nodes[`state:${id}`] ?? point])),
  };
}
export function pathLayoutSignature(edge: Edge): string {
  return JSON.stringify([edge.source, edge.sourceHandle, edge.target, edge.data?.guards, edge.data?.actions]);
}
export function pathLayoutFor(edge: Edge, layout: SceneLayout): LayoutPath | undefined {
  const saved = layout.paths[edge.id];
  return saved?.signature === pathLayoutSignature(edge) ? saved : undefined;
}
export function applyMapPathLayout(edge: Edge, layout: SceneLayout): Edge {
  const saved = pathLayoutFor(edge, layout);
  const stateTarget = edge.target.startsWith("state:");
  const port = stateTarget && STATE_GRAPH_ENTRY_PORTS.find(port => port.handle === saved?.targetHandle && port.side === saved?.targetSide);
  // Keep ReactFlow's socket and the V2 renderer in agreement after save/undo/reopen.
  const { targetHandle: _handle, targetSide: _side, ...path } = saved ?? {};
  return { ...edge, targetHandle: port ? stateEntryPortId(port.handle, port.side) : edge.targetHandle,
    data: { ...edge.data, ...path, ...(port ? { targetHandle: port.handle, targetSide: port.side } : {}),
      sameStateEntryPorts: stateTarget } };
}

// Reconsider only connections attached to the State being moved. The destination
// ID and source socket never change; candidate endpoints are its existing ports.
export function routeMovedState(edges: Edge[], layout: SceneLayout, moved: Node,
  getNode: (id: string) => InternalNode | undefined): SceneLayout {
  if (moved.type !== "stateCard") return layout;
  const parent = moved.parentId ? getNode(moved.parentId)?.internals.positionAbsolute : undefined;
  const movedOrigin = { x: moved.position.x + (parent?.x ?? 0), y: moved.position.y + (parent?.y ?? 0) };
  const origin = (node: InternalNode) => node.id === moved.id ? movedOrigin : node.internals.positionAbsolute;
  const paths = { ...layout.paths };
  for (const edge of edges) {
    if (edge.source === edge.target || (edge.source !== moved.id && edge.target !== moved.id)) continue;
    const source = getNode(edge.source), target = getNode(edge.target);
    if (!source || target?.type !== "stateCard") continue;
    const output = source.internals.handleBounds?.source?.find(handle => handle.id === edge.sourceHandle);
    if (!output) continue;
    const start = handleBoundary(origin(source), output);
    const saved = pathLayoutFor(edge, layout);
    const current = applyMapPathLayout(edge, layout).targetHandle;
    // Prefer the current corner on ties, avoiding arbitrary flips while dragging.
    const ports = [...STATE_GRAPH_ENTRY_PORTS].sort((a, b) =>
      Number(stateEntryPortId(b.handle, b.side) === current) - Number(stateEntryPortId(a.handle, a.side) === current));
    let best: { port: typeof ports[number]; length: number } | undefined;
    for (const port of ports) {
      const socket = target.internals.handleBounds?.target?.find(handle => handle.id === stateEntryPortId(port.handle, port.side));
      if (!socket) continue;
      const end = handleBoundary(origin(target), socket);
      const route = buildStateTransitionRoute({ sourceX: start.x, sourceY: start.y, targetX: end.x, targetY: end.y,
        sourceSide: output.position, targetSide: port.side, rails: saved?.rails });
      const length = route.points.slice(1).reduce((sum, point, i) =>
        sum + Math.abs(point.x - route.points[i].x) + Math.abs(point.y - route.points[i].y), 0);
      if (!best || length < best.length - 0.01) best = { port, length };
    }
    if (best && stateEntryPortId(best.port.handle, best.port.side) !== current) paths[edge.id] = {
      ...saved, signature: pathLayoutSignature(edge), rails: saved?.rails ?? [],
      targetHandle: best.port.handle, targetSide: best.port.side,
    };
  }
  return { ...layout, paths };
}
// Capture all currently displayed defaults on first edit so moving one card cannot
// cause the still-derived timer/event lane to rearrange its neighbours.
export function captureMapLayout(nodes: Node[], stored: SceneLayout): SceneLayout {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const frames = { ...stored.frames };
  for (const node of nodes.filter(node => node.type === "machineGroup")) {
    const width = node.measured?.width ?? node.width ?? node.style?.width;
    const height = node.measured?.height ?? node.height ?? node.style?.height;
    if (typeof width === "number" && typeof height === "number" && width > 0 && height > 0) frames[node.id] = { width, height };
  }
  return { ...stored, ...(Object.keys(frames).length ? { frames } : {}), nodes: { ...stored.nodes, ...Object.fromEntries(nodes.map(node => {
    const parent = node.parentId ? byId.get(node.parentId)?.position : undefined;
    return [node.id, { x: node.position.x + (parent?.x ?? 0), y: node.position.y + (parent?.y ?? 0) }];
  })) }, paths: { ...stored.paths } };
}
export function moveMapElement(nodes: Node[], edges: Edge[], stored: SceneLayout, moved: Node): SceneLayout {
  const previous = nodes.find(node => node.id === moved.id);
  const next = captureMapLayout(nodes.map(node => node.id === moved.id ? moved : node), stored);
  if (moved.type === "machineGroup" && previous) {
    const dx = moved.position.x - previous.position.x, dy = moved.position.y - previous.position.y;
    const children = new Set(nodes.filter(node => node.parentId === moved.id).map(node => node.id));
    for (const edge of edges) {
      const saved = pathLayoutFor(edge, next);
      if (!saved || !children.has(edge.source) || !children.has(edge.target)) continue;
      next.paths[edge.id] = { ...saved, rails: saved.rails.map(rail => ({ ...rail, value: rail.value + (rail.axis === "x" ? dx : dy) })) };
    }
  }
  return next;
}
export function relativeMapPoint(id: string, fallback: EditorNodePosition, origin: EditorNodePosition, layout: SceneLayout) {
  const saved = layout.nodes[id];
  return saved ? { x: saved.x - origin.x, y: saved.y - origin.y } : fallback;
}
