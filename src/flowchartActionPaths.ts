import type { CallableFlowchart, FlowchartNode } from "./types";
import { flowchartId, nodeEdges } from "./flowchartModel";
import { connectFlowchart } from "./flowchartInteraction";
export const UNCONFIGURED_ACTION = "studio.unconfigured";
export type ActionPath = { source: string | null; index: number; actions: Extract<FlowchartNode, { kind: "actions" }>[]; target: string };
export function flowchartActionPaths(chart: CallableFlowchart): ActionPath[] {
  const byId = new Map(chart.nodes.map(node => [node.node_id, node]));
  const starts = [{ source: null as string | null, index: 0, target: chart.root }, ...chart.nodes.filter(node => node.kind !== "actions").flatMap(node => nodeEdges(node).map((edge, index) => ({ source: node.node_id, index, target: edge.target })))];
  return starts.map(start => {
    const actions: ActionPath["actions"] = [], seen = new Set<string>(); let target = start.target;
    while (target && !seen.has(target)) {
      seen.add(target); const node = byId.get(target); if (node?.kind !== "actions") break;
      actions.push(node); target = node.next;
    }
    return { source: start.source, index: start.index, actions, target };
  });
}
// Only an explicit drop onto a connection inserts execution records.
export function insertFlowchartAction(chart: CallableFlowchart, source: string | null, index: number, actionIndex?: number) {
  const node = chart.nodes.find(item => item.node_id === source);
  if (node?.kind === "actions" && actionIndex !== undefined) {
    if (!Number.isInteger(actionIndex) || actionIndex < 0 || actionIndex > node.actions.length) throw new Error("Invalid action position");
    const actions = [...node.actions]; actions.splice(actionIndex, 0, { kind: UNCONFIGURED_ACTION });
    return { id: node.node_id, chart: { ...chart, nodes: chart.nodes.map(item => item === node ? { ...node, actions } : item) } };
  }
  const target = source === null ? chart.root : node && nodeEdges(node)[index]?.target;
  if (target === undefined) throw new Error("Choose an existing transition output.");
  const id = flowchartId("action");
  const next = { ...chart, nodes: [...chart.nodes, { node_id: id, kind: "actions" as const, actions: [{ kind: UNCONFIGURED_ACTION }], next: target }] };
  const connected = connectFlowchart(next, { source, index }, id);
  if (!connected) throw new Error("This transition cannot accept an action.");
  return { id, chart: connected };
}
