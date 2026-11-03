import type { PreviewSnapshot, SceneDocument, SceneMachineRoute, StateAction } from "./types";
import { describeWorldCheck } from "./logicDescriptions";
import { flowPredicateLabel } from "./flowchartPresentation";
import { eventContext } from "./eventRouting";

export type ResponsePort = { label: string; next: string };
export type ResponseNode =
  | { node_id: string; kind: "decision"; label: string; condition: Record<string, unknown>; when_true: ResponsePort; when_false: ResponsePort }
  | { node_id: string; kind: "actions"; actions: StateAction[]; next: string }
  | { node_id: string; kind: "return"; target_state?: string; target_scene?: string; scene_exit_ref?: string };
export type EventResponse = { root: string; nodes: ResponseNode[] };
export type ResponsePoint = { x: number; y: number };
export type ResponseCard = ResponsePoint & { node: ResponseNode; width: number; height: number };
export type ResponseLink = { source: string; target: string; port: "next" | "when_true" | "when_false"; label: string };

export function responseLinks(response: EventResponse): ResponseLink[] {
  return response.nodes.flatMap((node): ResponseLink[] => node.kind === "decision"
    ? (["when_true", "when_false"] as const).map(port => ({ source: node.node_id, target: node[port].next, port, label: node[port].label }))
    : node.kind === "actions" ? [{ source: node.node_id, target: node.next, port: "next", label: "" }] : []);
}

/** Layout the saved DAG itself. Never lower branches into extra event handlers. */
export function responseGeometry(response: EventResponse) {
  const links = responseLinks(response), nodes = new Map(response.nodes.map(node => [node.node_id, node]));
  const incoming = new Map(response.nodes.map(node => [node.node_id, links.filter(link => link.target === node.node_id)]));
  const remaining = new Map([...incoming].map(([id, edges]) => [id, edges.length]));
  const queue = response.nodes.filter(node => !remaining.get(node.node_id)).map(node => node.node_id);
  const levels = new Map<string, number>(), ordered: string[] = [];
  for (let index = 0; index < queue.length; index++) {
    const id = queue[index]!; ordered.push(id);
    for (const link of links.filter(link => link.source === id && nodes.has(link.target))) {
      levels.set(link.target, Math.max(levels.get(link.target) ?? 0, (levels.get(id) ?? 0) + 1));
      remaining.set(link.target, remaining.get(link.target)! - 1);
      if (remaining.get(link.target) === 0) queue.push(link.target);
    }
  }
  // Keep incomplete/unknown source inspectable without hanging on a cycle.
  for (const node of response.nodes) if (!ordered.includes(node.node_id)) ordered.push(node.node_id);
  const columns: string[][] = [];
  for (const id of ordered) (columns[levels.get(id) ?? 0] ??= []).push(id);
  const cards = new Map<string, ResponseCard>();
  let x = 36, bottom = 0;
  for (const ids of columns) {
    if (!ids) continue;
    let y = 42, columnWidth = 0;
    for (const id of ids) {
      const node = nodes.get(id)!;
      const width = node.kind === "actions" ? Math.max(180, node.actions.length * 190) : node.kind === "decision" ? 310 : 190;
      const height = node.kind === "decision" ? 190 : node.kind === "actions" ? 115 : 66;
      const parents = incoming.get(id)?.map(link => cards.get(link.source)).filter((p): p is ResponseCard => !!p) ?? [];
      if (parents.length) y = Math.max(y, parents.reduce((sum, p) => sum + p.y, 0) / parents.length);
      cards.set(id, { node, x, y, width, height });
      y += height + 90; columnWidth = Math.max(columnWidth, width); bottom = Math.max(bottom, y);
    }
    x += columnWidth + 100;
  }
  const input = (id: string): ResponsePoint => { const c = cards.get(id); return c ? { x: c.x, y: c.y + 32 } : { x: 16, y: 74 }; };
  const output = (link: ResponseLink): ResponsePoint => {
    const c = cards.get(link.source)!;
    return link.port === "when_false" ? { x: c.x + c.width / 2, y: c.y + c.height }
      : { x: c.x + c.width, y: c.y + (c.node.kind === "decision" ? 102 : 32) };
  };
  return { cards, links, input, output, width: Math.max(300, x - 60), height: Math.max(150, bottom - 40),
    problems: [...(!nodes.has(response.root) ? ["Entry is not connected."] : []),
      ...(ordered.length !== queue.length ? ["The response contains a cycle."] : []),
      ...links.filter(link => !nodes.has(link.target)).map(link => `Unconnected ${link.label || "next"} path from ${link.source}.`)] };
}

export function responseConditionLabel(scene: SceneDocument, condition: Record<string, unknown>): string {
  if (Array.isArray(condition.all)) return condition.all.map(c => responseConditionLabel(scene, c)).join(" AND ");
  if (Array.isArray(condition.any)) return condition.any.map(c => responseConditionLabel(scene, c)).join(" OR ");
  if (condition.not && typeof condition.not === "object") return `Not (${responseConditionLabel(scene, condition.not as Record<string, unknown>)})`;
  const world = describeWorldCheck(condition, scene); if (world) return world;
  if (condition.kind === "inventory.compare") return `${condition.item_ref ?? "Item"} count ${condition.operator ?? "="} ${condition.value ?? "?"}`;
  if (condition.machine_ref || condition.variable_ref || condition.time_available || condition.time_of_day_range)
    return flowPredicateLabel(scene, condition as Parameters<typeof flowPredicateLabel>[1]);
  return Object.entries(condition).map(([key, value]) => `${key.replaceAll("_", " ")}: ${typeof value === "object" ? JSON.stringify(value) : value}`).join(" · ");
}

export function responseEndingLabel(scene: SceneDocument, node: Extract<ResponseNode, { kind: "return" }>) {
  if (node.target_scene) return node.target_scene === (eventContext(scene)?.scene.scene_id ?? scene.scene_id) ? "Restart Scene" : `Go to Scene: ${node.target_scene}`;
  if (node.target_state) return `Enter ${scene.states?.find(s => s.state_id === node.target_state)?.display_name ?? node.target_state}`;
  return "Stay in current State";
}

export function responseNodeSummary(scene: SceneDocument, node: ResponseNode): string {
  return node.kind === "decision" ? node.label || responseConditionLabel(scene, node.condition)
    : node.kind === "return" ? responseEndingLabel(scene, node) : `${node.actions.length} ordered action${node.actions.length === 1 ? "" : "s"}`;
}

export type ObservedResponse = { scene_id: string; route_id: string; machine_ref: string; event_ref: string; from_state: string;
  behavior_ref?: string; instance_ref?: string; node_path: string[]; decisions: Array<{ node_id: string; port: "when_true" | "when_false" }> };
export function observedResponse(scene: SceneDocument, route: SceneMachineRoute, preview: PreviewSnapshot | null): ObservedResponse | undefined {
  const context = eventContext(scene), sceneId = context?.scene.scene_id ?? scene.scene_id;
  if (!preview || (preview.scene.scene_id !== scene.scene_id && preview.scene.scene_id !== sceneId)) return;
  // A definition alone has no live instance. Never borrow a peer's observation.
  if (context && !context.instanceId) return;
  const trace = preview.machine_execution?.trace as Array<{ result: string; selected_response?: ObservedResponse }> | undefined;
  const record = trace?.filter(t => t.selected_response?.scene_id === sceneId && t.selected_response.route_id === route.route_id
    && t.selected_response.machine_ref === route.machine_ref && t.selected_response.event_ref === route.event_ref
    && (context ? t.selected_response.behavior_ref === context.scope && t.selected_response.instance_ref === context.instanceId : !t.selected_response.behavior_ref)).at(-1);
  return record?.result === "applied" ? record.selected_response : undefined;
}

/** Conditions leading to a selected saved node, for selection-only send tracing. */
export function responseCauses(scene: SceneDocument, response: EventResponse, target: string): string[] {
  const queue = [{ id: response.root, checks: [] as string[], seen: new Set<string>() }], result: string[] = [];
  for (let i = 0; i < queue.length && i < 1024; i++) {
    const item = queue[i]!; if (item.seen.has(item.id)) continue;
    if (item.id === target) { if (item.checks.length) result.push(item.checks.join(" AND ")); continue; }
    const node = response.nodes.find(n => n.node_id === item.id); if (!node) continue;
    const seen = new Set([...item.seen, item.id]);
    if (node.kind === "actions") queue.push({ ...item, id: node.next, seen });
    if (node.kind === "decision") for (const port of ["when_true", "when_false"] as const)
      queue.push({ id: node[port].next, checks: [...item.checks, `${node.label || responseConditionLabel(scene, node.condition)}: ${node[port].label}`], seen });
  }
  return [...new Set(result)];
}
