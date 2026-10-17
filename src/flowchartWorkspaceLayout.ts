import type { CallableFlowchart } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
export const flowchartGroupId = (id: string) => `flowchart:${id}`;
export const flowchartNodeLayoutId = (chart: string, node: string) => `flowchart-node:${chart}:${node}`;
export function displayedFlowchart(chart: CallableFlowchart, layout: SceneLayout): CallableFlowchart {
  return { ...chart, layout: { ...chart.layout, ...Object.fromEntries(chart.nodes.flatMap(node => {
    const point = layout.nodes[flowchartNodeLayoutId(chart.flowchart_id, node.node_id)];
    return point ? [[node.node_id, point]] : [];
  })) } };
}
export function movedFlowchartLayout(layout: SceneLayout, chart: CallableFlowchart): SceneLayout {
  return { ...layout, nodes: { ...layout.nodes, ...Object.fromEntries(Object.entries(chart.layout ?? {}).map(([id, point]) => [flowchartNodeLayoutId(chart.flowchart_id, id), point])) } };
}
