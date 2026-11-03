import type { CallableFlowchart, FlowchartPredicate, SceneDocument, SceneMachineRoute, StateAction } from "./types";
import { stateGuardDescription } from "./stateGraph";

export type DecisionOutcome = { label: string; route: SceneMachineRoute; nodeId: string };
export type MachineDecision = { chart: CallableFlowchart; outcomes: DecisionOutcome[]; rejected?: string[] };
export type MachineDecisionModel = { calls: Map<string, MachineDecision>; foldedRoutes: Set<string> };
const cache = new WeakMap<SceneDocument, MachineDecisionModel>();

// Text only: never evaluate a predicate or predict a live State.
export function decisionConditionLabel(value: FlowchartPredicate): string {
  if ("variable_ref" in value) return `${value.variable_scope ?? "scene"}: ${stateGuardDescription(value)}`;
  if ("machine_ref" in value) return `${value.machine_ref} is ${value.state_ref}`;
  if ("all" in value) return value.all.map(decisionConditionLabel).join(" and ");
  if ("any" in value) return `(${value.any.map(decisionConditionLabel).join(" or ")})`;
  if ("not" in value) return `not (${decisionConditionLabel(value.not)})`;
  if ("time_available" in value) return "Local time available";
  if ("time_of_day_range" in value) return `Local time ${value.time_of_day_range.start_seconds}–${value.time_of_day_range.end_seconds}s`;
  return "Condition (open flowchart)";
}

// A conservative, lossless reference projection, not an event-chain interpreter.
// Only fold a decision whose leaves are single sends to unconditional, actionless
// State destinations. Any additional caller/sender or unsupported shape stays raw.
export function machineDecisionModel(scene: SceneDocument): MachineDecisionModel {
  const cached = cache.get(scene); if (cached) return cached;
  const model: MachineDecisionModel = { calls: new Map(), foldedRoutes: new Set() };
  cache.set(scene, model);
  const logic = scene.machine_logic;
  if (!logic) return model;
  const actions: StateAction[] = [];
  const visit = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach(visit); return; }
    const record = value as Record<string, unknown>;
    if (record.kind === "send_event" || record.kind === "run_flowchart") actions.push(record as StateAction);
    Object.values(record).forEach(visit);
  };
  visit(scene);
  for (const chart of logic.flowcharts ?? []) {
    const root = chart.nodes.find(node => node.node_id === chart.root);
    if (root?.kind !== "decision" || !root.branches.length
      || Object.keys(root).some(key => !["node_id", "kind", "branches", "default"].includes(key))
      || root.branches.some(branch => Object.keys(branch).some(key => !["when", "next"].includes(key)))) continue;
    const choices = [...root.branches.map((branch, i) => ({ nodeId: branch.next,
      label: `${i ? "Else if" : "If"} ${decisionConditionLabel(branch.when)}` })), { nodeId: root.default, label: "Otherwise" }];
    const sends: StateAction[] = [], outcomes: DecisionOutcome[] = [], rejected: string[] = [];
    for (const choice of choices) {
      const leaf = chart.nodes.find(node => node.node_id === choice.nodeId);
      if (leaf?.kind === "return" && Object.keys(leaf).every(key => ["node_id", "kind"].includes(key))) {
        rejected.push(choice.label); continue;
      }
      if (leaf?.kind !== "actions" || leaf.actions.length !== 1
        || Object.keys(leaf).some(key => !["node_id", "kind", "actions", "next"].includes(key))) break;
      const end = chart.nodes.find(node => node.node_id === leaf.next);
      if (end?.kind !== "return" || Object.keys(end).some(key => !["node_id", "kind"].includes(key))) break;
      const send = leaf.actions[0];
      if (send.kind !== "send_event" || !send.machine_ref || !send.event_ref
        || Object.keys(send).some(key => !["kind", "machine_ref", "event_ref"].includes(key))) break;
      const routes = logic.routes.filter(route => route.machine_ref === send.machine_ref && route.event_ref === send.event_ref);
      const receiver = routes[0], machine = logic.machines.find(item => item.machine_id === send.machine_ref);
      if (routes.length !== 1 || !receiver || !machine || !receiver.target_state || !machine.states.includes(receiver.target_state)
        || receiver.target_scene || receiver.scene_exit_ref || receiver.outcomes || (receiver.guards ?? []).length
        || receiver.actions?.some(action => !["set_variable", "request_render"].includes(action.kind))
        || receiver.from_states.length !== machine.states.length || !machine.states.every(id => receiver.from_states.includes(id))
        || Object.keys(receiver).some(key => !["route_id", "machine_ref", "event_ref", "from_states", "guards", "actions", "target_state"].includes(key))
        || scene.event_bindings?.some(binding => binding.binding_id === send.event_ref)
        || scene.input_actions?.some(input => input.action_id === send.event_ref)
        || [logic.scene_activated, logic.time_reconcile].some(entry => entry?.machine_ref === send.machine_ref && entry?.event_ref === send.event_ref)) break;
      sends.push(send); outcomes.push({ ...choice, route: receiver });
    }
    if (outcomes.length + rejected.length !== choices.length || !outcomes.length || new Set(outcomes.map(item => item.route.machine_ref)).size !== 1) continue;
    const callers = logic.routes.filter(route => route.machine_ref === outcomes[0].route.machine_ref && !route.outcomes
      && !route.target_state && !route.target_scene && !route.scene_exit_ref
      && route.actions?.at(-1)?.kind === "run_flowchart" && route.actions.at(-1)?.flowchart_ref === chart.flowchart_id);
    const calls = callers.map(route => route.actions!.at(-1)!);
    if (!calls.length || actions.some(action => action.kind === "run_flowchart" && action.flowchart_ref === chart.flowchart_id && !calls.includes(action))) continue;
    if (actions.some(action => action.kind === "send_event" && sends.some(send => send.machine_ref === action.machine_ref && send.event_ref === action.event_ref) && !sends.includes(action))) continue;
    const decision = { chart, outcomes, rejected };
    callers.forEach(route => model.calls.set(route.route_id, decision));
    outcomes.forEach(outcome => model.foldedRoutes.add(outcome.route.route_id));
  }
  return model;
}

export const decisionNodeId = (pathId: string) => `decision:${pathId}`;
export const decisionNodeSize = (decision: MachineDecision) => ({ width: 160, height: Math.max(92, 44 + (decision.outcomes.length + (decision.rejected?.length ?? 0)) * 24) });
