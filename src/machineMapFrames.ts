import type { Node } from "@xyflow/react";
import type { SceneLayout } from "../electron/studioLayout";
import { captureMapLayout } from "./machineMapLayout";

export const FRAME_EDGES = ["top", "right", "bottom", "left", "top-left", "top-right", "bottom-left", "bottom-right"] as const;
export type FrameEdge = typeof FRAME_EDGES[number];
export type FrameRect = { x: number; y: number; width: number; height: number };

export function frameRect(node: Node): FrameRect {
  return { ...node.position, width: Number(node.measured?.width ?? node.width ?? node.style?.width ?? 340),
    height: Number(node.measured?.height ?? node.height ?? node.style?.height ?? 120) };
}

export function frameContents(nodes: Node[], id: string): FrameRect | undefined {
  const parent = nodes.find(node => node.id === id);
  const children = nodes.filter(node => node.parentId === id);
  if (!parent || !children.length) return undefined;
  const boxes = children.map(node => ({ ...frameRect(node), x: parent.position.x + node.position.x, y: parent.position.y + node.position.y }));
  const x = Math.min(...boxes.map(box => box.x)), y = Math.min(...boxes.map(box => box.y));
  return { x, y, width: Math.max(...boxes.map(box => box.x + box.width)) - x,
    height: Math.max(...boxes.map(box => box.y + box.height)) - y };
}

export function resizedFrame(start: FrameRect, edge: FrameEdge, dx: number, dy: number, content?: FrameRect): FrameRect {
  let left = start.x, top = start.y, right = start.x + start.width, bottom = start.y + start.height;
  // Keep cards visible, but do not snap an already-outside card back into the box.
  const maxLeft = content ? Math.max(start.x, content.x - 24) : Infinity;
  const maxTop = content ? Math.max(start.y, content.y - 60) : Infinity;
  const minRight = content ? Math.min(right, content.x + content.width + 24) : -Infinity;
  const minBottom = content ? Math.min(bottom, content.y + content.height + 24) : -Infinity;
  if (edge.includes("left")) left = Math.min(start.x + dx, right - 320, maxLeft);
  if (edge.includes("right")) right = Math.max(right + dx, left + 320, minRight);
  if (edge.includes("top")) top = Math.min(start.y + dy, bottom - 120, maxTop);
  if (edge.includes("bottom")) bottom = Math.max(bottom + dy, top + 120, minBottom);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function resizeFrameNodes<T extends Node>(nodes: T[], id: string, rect: FrameRect): T[] {
  const previous = nodes.find(node => node.id === id);
  if (!previous) return nodes;
  const dx = rect.x - previous.position.x, dy = rect.y - previous.position.y;
  return nodes.map(node => node.id === id ? { ...node, position: { x: rect.x, y: rect.y },
    width: rect.width, height: rect.height, measured: { ...node.measured, width: rect.width, height: rect.height },
    style: { ...node.style, width: rect.width, height: rect.height } }
    : node.parentId === id ? { ...node, position: { x: node.position.x - dx, y: node.position.y - dy } } : node);
}

export function resizeFrameLayout(nodes: Node[], stored: SceneLayout, id: string, rect: FrameRect): SceneLayout {
  // Members stay at the same absolute positions; only the frame origin and size change.
  const next = captureMapLayout(nodes, stored);
  next.nodes[id] = { x: rect.x, y: rect.y };
  next.frames = { ...next.frames, [id]: { width: rect.width, height: rect.height } };
  return next;
}

export const isMapPanButton = (button: number) => button === 1;
// Frame growth preserves every child's absolute canvas position.
export function containMachineFrames<T extends Node>(nodes: T[]): T[] {
  let result = nodes;
  for (const frame of nodes.filter(node => node.type === "machineGroup")) {
    const content = frameContents(result, frame.id);
    if (!content) continue;
    const old = frameRect(frame);
    const x = Math.min(old.x, content.x - 24), y = Math.min(old.y, content.y - 60);
    const width = Math.max(old.x + old.width, content.x + content.width + 24) - x;
    const height = Math.max(old.y + old.height, content.y + content.height + 24) - y;
    if (x !== old.x || y !== old.y || width !== old.width || height !== old.height)
      result = resizeFrameNodes(result, frame.id, { x, y, width, height });
  }
  return result;
}

export function machineAtPoint(nodes: Node[], point: { x: number; y: number }): string | undefined {
  return nodes.filter(node => node.type === "machineGroup" && !node.hidden)
    .sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))
    .find(node => { const box = frameRect(node); return point.x >= box.x && point.x <= box.x + box.width
      && point.y >= box.y && point.y <= box.y + box.height; })?.id.slice(8);
}
export function draggedMapViewport(start: { x: number; y: number; zoom: number }, dx: number, dy: number) {
  return { x: start.x + dx, y: start.y + dy, zoom: start.zoom };
}
