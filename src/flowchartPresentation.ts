/** Leave extra space between authored action groups without changing their order. */
export function actionFractions(groupIds: string[]): number[] {
  let slot = 0;
  const positions = groupIds.map((id, index) => {
    slot += index && id !== groupIds[index - 1] ? 2 : 1;
    return slot;
  });
  return positions.map(position => position / (slot + 1));
}
export function actionGroupLabel(id: string): string {
  return id.replaceAll("_", " ").replaceAll("-", " ");
}
import type { CallableFlowchart, FlowchartPredicate, SceneDocument } from "./types";
import { nodePosition } from "./flowchartModel";
import { describeWorldCheck } from "./logicDescriptions";
import { flowCard, flowGeometry } from "./flowchartGeometry";
export function arrangeFlowchart(chart: CallableFlowchart, scene = {} as SceneDocument): CallableFlowchart {
  const fresh = { ...chart, layout: {} };
  const ranks = chart.nodes.map(node => ({ node, point: nodePosition(fresh, node) }));
  const rows = [...new Set(ranks.map(r => r.point.y))].sort((a,b) => a-b);
  const rowX = new Map<number, number>(); let x = 180;
  for (const row of rows) {
    rowX.set(row, x);
    x += Math.max(...ranks.filter(r => r.point.y === row).map(r => r.node.kind === "actions" ? Math.max(1, r.node.actions.length) * 240 : flowCard(r.node, scene).width + 100));
  }
  const layout: NonNullable<CallableFlowchart["layout"]> = {};
  for (const row of rows) {
    let y = 80;
    for (const { node } of ranks.filter(r => r.point.y === row)) {
      layout[node.node_id] = { x: rowX.get(row)!, y };
      y += flowCard(node, scene).height + 100;
    }
  }
  // Collapsed action paths, not only source-node ranks, determine the room a
  // connection needs. Reserve space for all visible diamonds before its target.
  for (let pass = 0; pass < chart.nodes.length; pass++) {
    let changed = false;
    for (const path of flowGeometry({ ...chart, layout }, scene).paths) {
      if (!path.targetNode || path.source === path.target) continue;
      const target = layout[path.target];
      const last = path.tokens.length ? path.point(path.fractions.at(-1)!).x + 180 : 0;
      if (target.x < last) { target.x = last; changed = true; }
    }
    if (!changed) break;
  }
  return { ...chart, layout };
}
export function flowchartDisplayWidth(chart: CallableFlowchart): number {
  return Math.max(700, ...chart.nodes.map(node => nodePosition(chart, node).x + 470));
}
export function commonFlowCondition(scene: SceneDocument, chart: CallableFlowchart, source: string): string {
  const node = chart.nodes.find(n => n.node_id === source);
  if (node?.kind !== "decision" || node.branches.length < 2) return "";
  return node.branches.every(b => JSON.stringify(b.when) === JSON.stringify(node.branches[0].when)) ? flowPredicateLabel(scene, node.branches[0].when) : "";
}
export function roundedFlowPath(points: Array<{ x: number; y: number }>): string {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1];
    const before = Math.hypot(b.x-a.x,b.y-a.y), after = Math.hypot(c.x-b.x,c.y-b.y);
    if (!before || !after) { d += ` L ${b.x} ${b.y}`; continue; }
    const r = Math.min(10,before/2,after/2);
    d += ` L ${b.x+(a.x-b.x)*r/before} ${b.y+(a.y-b.y)*r/before} Q ${b.x} ${b.y} ${b.x+(c.x-b.x)*r/after} ${b.y+(c.y-b.y)*r/after}`;
  }
  return d + ` L ${points.at(-1)!.x} ${points.at(-1)!.y}`;
}
export function flowPredicateLabel(scene: SceneDocument, p: FlowchartPredicate): string {
  if ("machine_ref" in p) return `${scene.machine_logic?.machines.find(m => m.machine_id === p.machine_ref)?.display_name ?? p.machine_ref}: ${scene.states?.find(s => s.state_id === p.state_ref)?.display_name ?? p.state_ref}`;
  if ("variable_ref" in p) return `${p.variable_ref || "Choose variable"} ${p.operator} ${p.value}`;
  if ("all" in p) return p.all.map(v => flowPredicateLabel(scene, v)).join(" AND ");
  if ("any" in p) return p.any.map(v => flowPredicateLabel(scene, v)).join(" OR ");
  if ("not" in p) return `NOT (${flowPredicateLabel(scene, p.not)})`;
  return JSON.stringify(p);
}
export function flowBranchLabel(scene: SceneDocument, chart: CallableFlowchart, source: string | null, index: number): string {
  const node = chart.nodes.find(n => n.node_id === source);
  if (node?.kind !== "decision") return "";
  const branch = node.branches[index];
  return branch ? [...(commonFlowCondition(scene, chart, source!) ? [] : [flowPredicateLabel(scene, branch.when)]), ...(branch.world_guards ?? []).map(g => describeWorldCheck(g, scene) ?? JSON.stringify(g))].join("\n") || "Match" : "Otherwise";
}
