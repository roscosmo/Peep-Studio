import type { CallableFlowchart, FlowchartNode, SceneDocument } from "./types";
import { nodePosition } from "./flowchartModel";
import { flowchartActionPaths } from "./flowchartActionPaths";
import { flowPredicateLabel, roundedFlowPath } from "./flowchartPresentation";
import { describeWorldCheck } from "./logicDescriptions";

type Point = { x: number; y: number };
/** The same measurements drive cards, sockets, routing, arrangement and frame bounds. */
export function flowCard(node: FlowchartNode, scene: SceneDocument) {
  const width = node.kind === "decision" ? 440 : 200;
  let y = 48;
  const rows = node.kind === "decision" ? node.branches.map(branch => {
    const text = [flowPredicateLabel(scene, branch.when), ...(branch.world_guards ?? []).map(g => describeWorldCheck(g, scene) ?? JSON.stringify(g))].join("\nAND ");
    const lines = text.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 42)), 0);
    const height = Math.max(64, lines * 20 + 24);
    const row = { y, height, text }; y += height + 42; return row;
  }) : [];
  return { width, height: node.kind === "decision" ? Math.max(130, y + 4) : 44, rows };
}
export function flowGeometry(chart: CallableFlowchart, scene: SceneDocument, position = (node: FlowchartNode) => nodePosition(chart, node)) {
  const cards = new Map(chart.nodes.map(node => [node.node_id, { ...flowCard(node, scene), ...position(node) }]));
  const input = (node: FlowchartNode): Point => {
    const c = cards.get(node.node_id)!;
    return { x: c.x, y: c.y + (node.kind === "decision" ? 16 : c.height / 2) };
  };
  const output = (node: FlowchartNode, index: number): Point => {
    const c = cards.get(node.node_id)!, row = c.rows[index];
    return row ? { x: c.x + c.width, y: c.y + row.y + row.height / 2 } : { x: c.x + c.width / 2, y: c.y + c.height };
  };
  const raw = flowchartActionPaths(chart);
  // Entry is independent of the destination: moving Return must not move the chain.
  const entry = { x: 64, y: 100 };
  const paths = raw.map(path => {
    const source = chart.nodes.find(n => n.node_id === path.source);
    const targetNode = chart.nodes.find(n => n.node_id === path.target && n.kind !== "actions");
    const start = source ? output(source, path.index) : entry;
    const tokens = path.actions.flatMap(node => (node.actions.length ? node.actions : [{ kind: "studio.unconfigured" }]).map((action, index) => ({ node, action, index })).filter(t => t.action.kind !== "request_render"));
    const otherwise = source?.kind === "decision" && path.index === source.branches.length;
    const laneY = start.y + (otherwise ? 46 : 0);
    const left = otherwise ? cards.get(source!.node_id)!.x + cards.get(source!.node_id)!.width + 64 : start.x + 64;
    const right = left + Math.max(0, tokens.length - 1) * 240;
    const end = targetNode ? input(targetNode) : { x: right + 140, y: laneY };
    const turnX = Math.max(right + (tokens.length ? 140 : 0), end.x - 40);
    const point = (t: number) => ({ x: left - 120 + (right - left + 240) * t, y: laneY });
    const fractions = tokens.map((_, i) => (i + 0.5) / tokens.length);
    // A manually placed target may be behind the final action. Approach it from
    // above instead of doubling back through the diamonds and target card.
    const backtrack = targetNode && end.x <= right + 140;
    const approachY = backtrack ? Math.max(laneY + 100, end.y + cards.get(targetNode.node_id)!.height + 60) : end.y;
    const points = backtrack
      ? [start, { x: start.x, y: laneY }, { x: turnX, y: laneY }, { x: turnX, y: approachY }, { x: end.x - 32, y: approachY }, { x: end.x - 32, y: end.y }, end]
      : [start, { x: start.x, y: laneY }, { x: turnX, y: laneY }, { x: turnX, y: end.y }, end];
    return { ...path, targetNode, tokens, fractions, point, d: roundedFlowPath(points), turnX, laneY, approachY };
  });
  const width = Math.max(700, ...[...cards.values()].map(c => c.x + c.width + 48), ...paths.map(p => p.turnX + 100));
  const height = Math.max(240, ...[...cards.values()].map(c => c.y + c.height + 48), ...paths.map(p => Math.max(p.laneY, p.approachY) + 110));
  return { cards, input, output, entry, paths, width, height };
}
