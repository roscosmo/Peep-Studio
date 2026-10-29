import type { CallableFlowchart, FlowchartNode, SceneCapabilities, ServiceHello } from "./types";

export function canEditFlowcharts(service: ServiceHello | null, scene: SceneCapabilities | null | undefined): boolean {
  return service?.scene_machines?.flowcharts?.host_editing === true
    && scene?.flowcharts?.host_editing === true
    && ["scene.flowcharts.set", "scene.flowcharts.clear"].every(command =>
      service.scene_machines!.flowcharts!.commands.includes(command) && scene.flowcharts!.commands.includes(command));
}
export const flowchartId = (prefix: string) => `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
export function newFlowchart(): CallableFlowchart {
  const root = flowchartId("node");
  return { flowchart_id: flowchartId("chart"), display_name: "New flowchart", root,
    variable_writes: [], object_writes: [], nodes: [{ node_id: root, kind: "return" }] };
}
export function nodeLabel(chart: CallableFlowchart, node: FlowchartNode): string {
  if (node.kind === "decision" && node.branches.length === 1) {
    const condition = node.branches[0].when;
    if ("variable_ref" in condition) return condition.variable_ref ? `${condition.variable_ref} ${{ eq: "=", ne: "≠", lt: "<", le: "≤", gt: ">", ge: "≥" }[condition.operator] ?? condition.operator} ${condition.value}` : "Set condition…";
  }
  if (node.kind === "return" && node.node_id === "pass") return "Pass (output)";
  if (node.kind === "return" && node.node_id === "reject") return "Reject (no transition)";
  if (node.kind === "return") return "Return";
  return `${node.kind === "decision" ? "Decision" : node.kind === "actions" ? "Actions" : "Return"} ${chart.nodes.indexOf(node) + 1}`;
}
export function nodeEdges(node: FlowchartNode): Array<{ label: string; target: string }> {
  return node.kind === "return" ? [] : node.kind === "actions" ? [{ label: "Next", target: node.next }]
    : [...node.branches.map((branch, index) => ({ label: node.branches.length === 1 ? "True" : `When ${index + 1}`, target: branch.next })), { label: node.branches.length === 1 ? "False" : "Otherwise", target: node.default }];
}
export const flowNodeHeight = (node: FlowchartNode) => node.kind === "actions" ? Math.max(1, node.actions.length) * 48 : node.kind === "return" ? 44 : 74;
export function nodePosition(chart: CallableFlowchart, node: FlowchartNode) {
  const stored = chart.layout?.[node.node_id];
  if (stored) return stored;
  // Longest-path ranks keep merged paths below all their predecessors.
  const ranks = new Map(chart.nodes.map(item => [item.node_id, 0]));
  for (let pass = 0; pass < chart.nodes.length; pass += 1) {
    let changed = false;
    for (const item of chart.nodes) for (const edge of nodeEdges(item)) {
      const rank = (ranks.get(item.node_id) ?? 0) + 1;
      if (ranks.has(edge.target) && rank > ranks.get(edge.target)!) { ranks.set(edge.target, rank); changed = true; }
    }
    if (!changed) break;
  }
  const rank = ranks.get(node.node_id) ?? 0;
  const peers = chart.nodes.filter(item => ranks.get(item.node_id) === rank);
  const widest = Math.max(1, ...chart.nodes.map(item => chart.nodes.filter(other => ranks.get(other.node_id) === ranks.get(item.node_id)).length));
  return { x: 28 + (widest - peers.length) * 119 + peers.indexOf(node) * 238, y: 64 + rank * 164 };
}
