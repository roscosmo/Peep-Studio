import type { CallableFlowchart } from "./types";
import { nodeEdges } from "./flowchartModel";
import { flowchartId, nodePosition } from "./flowchartModel";
export function addDisconnectedFlowNode(chart: CallableFlowchart, kind: "decision" | "actions", point: { x: number; y: number }) {
  const id = flowchartId("node");
  const node = kind === "decision" ? { node_id: id, kind: "decision" as const, branches: [{ when: { variable_scope: "scene" as const, variable_ref: "", operator: "eq", value: 0 }, next: "" }], default: "" }
    : { node_id: id, kind: "actions" as const, actions: [], next: "" };
  return { id, chart: { ...chart, nodes: [...chart.nodes, node], layout: { ...Object.fromEntries(chart.nodes.map(item => [item.node_id, nodePosition(chart, item)])), ...chart.layout, [id]: point } } };
}
export type FlowchartWire = { source: string | null; index: number };
export const flowInputPoint = (point: { x: number; y: number }) => ({ x: point.x + 100, y: point.y - 8 });
export const flowOutputPoint = (point: { x: number; y: number }, index: number, count: number) => ({ x: point.x + 200 * (index + 1) / (count + 1), y: point.y + 88 });
export function connectFlowchart(chart: CallableFlowchart, wire: FlowchartWire, target: string): CallableFlowchart | null {
  if (!chart.nodes.some(node => node.node_id === target)) return null;
  if (wire.source === null) return { ...chart, root: target };
  const source = chart.nodes.find(node => node.node_id === wire.source);
  if (!source || source.node_id === target || !Number.isInteger(wire.index) || wire.index < 0 || wire.index >= nodeEdges(source).length) return null;
  return { ...chart, nodes: chart.nodes.map(node => node !== source ? node : node.kind === "actions" ? { ...node, next: target }
    : node.kind === "decision" ? { ...node, ...(wire.index === node.branches.length ? { default: target }
      : { branches: node.branches.map((branch, index) => index === wire.index ? { ...branch, next: target } : branch) }) } : node) };
}
