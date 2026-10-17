import type { CallableFlowchart, FlowchartPredicate, SceneCapabilities, SceneDocument, SceneMachineRoute, ServiceHello } from "./types";
import { canEditFlowcharts } from "./flowchartModel";
import { nextAuthoringId } from "./machineAuthoring";
import { supportsObjectCommand } from "./sceneCapabilities";
import { machineDecisionModel } from "./machineDecisions";
import { decisionNodeId } from "./machineDecisions";
import { machineTransitionPaths } from "./machineMap";
import { STATE_GRAPH_ENTRY_PORTS } from "./stateGraph";
import type { SceneLayout } from "../electron/studioLayout";
import { pathLayoutSignature } from "./machineMapLayout";

export type CheckDraft = { name: string; condition: FlowchartPredicate; whenTrue: string; otherwise: string; actionIndex?: number };

export function canInsertCheck(scene: SceneDocument, route: SceneMachineRoute) {
  return !!route.machine_ref && route.from_states.length === 1 && !!route.target_state
    && !route.target_scene && !route.scene_exit_ref && !route.outcomes
    && !route.actions?.some(action => !["set_variable", "request_render"].includes(action.kind))
    && !!scene.input_actions?.some(input => input.action_id === route.event_ref);
}
export function canAuthorChecks(service: ServiceHello | null, cap: SceneCapabilities | undefined, scene: SceneDocument) {
  const logic = scene.machine_logic;
  return !!logic && canEditFlowcharts(service, cap) && supportsObjectCommand(service, cap, "scene.machines.set")
    && [service?.scene_machines, cap?.scene_machines].every(machine => machine?.host_editing && machine.model === "scene_machines_v1"
      && machine.commands.includes("scene.machines.set") && machine.action_kinds.includes("run_flowchart")
      && logic.events.length + 2 <= machine.maximum_events && logic.routes.length + 2 <= machine.maximum_routes)
    && [service?.scene_machines?.flowcharts, cap?.flowcharts].every(chart => chart?.action_kinds.includes("send_event")
      && ["decision", "actions", "return"].every(kind => chart.node_kinds.includes(kind))
      && chart.maximum_branches_per_node >= 1 && chart.maximum_actions_per_node >= 1
      && (logic.flowcharts?.length ?? 0) < chart.maximum_flowcharts
      && (logic.flowcharts ?? []).reduce((sum, item) => sum + item.nodes.length, 0) + 4 <= chart.maximum_total_nodes);
}
export function insertMachineCheck(scene: SceneDocument, routeId: string, draft: CheckDraft) {
  const logic = scene.machine_logic!;
  const route = logic.routes.find(item => item.route_id === routeId);
  if (!route || !canInsertCheck(scene, route)) throw new Error("Choose an input transition with no actions, or only variable/render actions. Complex action chains are preserved.");
  const machine = logic.machines.find(item => item.machine_id === route.machine_ref)!;
  if (!machine.states.includes(draft.whenTrue) || (draft.otherwise && !machine.states.includes(draft.otherwise))) throw new Error("Choose both destinations in this machine, or No transition for Otherwise.");
  const actionIndex = draft.actionIndex ?? 0;
  const actions = route.actions ?? [];
  if (!Number.isInteger(actionIndex) || actionIndex < 0 || actionIndex > actions.length) throw new Error("Choose a valid position in the action sequence.");
  const name = draft.name.trim();
  if (!name || name.length > 96) throw new Error("Enter a check name of 1–96 characters.");
  const chartId = nextAuthoringId("check", (logic.flowcharts ?? []).map(item => item.flowchart_id));
  const eventIds = [...logic.events.map(item => item.event_id), ...(scene.input_actions ?? []).map(item => item.action_id), ...(scene.event_bindings ?? []).map(item => item.binding_id)];
  const routeIds = logic.routes.map(item => item.route_id);
  const destinations = [draft.whenTrue, draft.otherwise].filter(Boolean).map((target, index) => {
    const eventId = nextAuthoringId("check_outcome", eventIds); eventIds.push(eventId);
    const id = nextAuthoringId("check_route", routeIds); routeIds.push(id);
    return { event: { event_id: eventId, display_name: `${name}: ${index ? "Otherwise" : "True"}` },
      route: { route_id: id, machine_ref: machine.machine_id, event_ref: eventId, from_states: [...machine.states], guards: [], actions: actions.slice(actionIndex), target_state: target } };
  });
  const chart: CallableFlowchart = { flowchart_id: chartId, display_name: name, root: "check", variable_writes: [], object_writes: [], nodes: [
    { node_id: "check", kind: "decision", branches: [{ when: draft.condition, next: "yes" }], default: draft.otherwise ? "otherwise" : "return" },
    ...destinations.map((item, index) => ({ node_id: index ? "otherwise" : "yes", kind: "actions" as const,
      actions: [{ kind: "send_event", machine_ref: machine.machine_id, event_ref: item.event.event_id }], next: "return" })),
    { node_id: "return", kind: "return" },
  ] };
  // Remove the original unconditional destination. The check runs in the source
  // State; only its selected queued outcome chooses the destination.
  const { target_state: _target, ...source } = route;
  return { chartId, commands: [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic,
    flowcharts: [...(logic.flowcharts ?? []), chart], events: [...logic.events, ...destinations.map(item => item.event)],
    routes: [...logic.routes.map(item => item.route_id === routeId ? { ...source, actions: [...actions.slice(0, actionIndex), { kind: "run_flowchart", flowchart_ref: chartId }] } : item), ...destinations.map(item => item.route)],
  } }] };
}

export function retargetCheckOutcome(scene: SceneDocument, routeId: string, targetState: string) {
  const logic = scene.machine_logic!;
  const route = logic.routes.find(item => item.route_id === routeId);
  if (!machineDecisionModel(scene).foldedRoutes.has(routeId) || !route
    || !logic.machines.find(item => item.machine_id === route.machine_ref)?.states.includes(targetState)) throw new Error("Connect a check outcome to a State in its own machine.");
  return [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic,
    routes: logic.routes.map(item => item.route_id === routeId ? { ...item, target_state: targetState } : item) } }];
}

export function checkOutcomeConnection(scene: SceneDocument, connection: { source?: string | null; sourceHandle?: string | null; target?: string | null; targetHandle?: string | null }) {
  const path = machineTransitionPaths(scene).find(item => item.decision && decisionNodeId(item.id) === connection.source);
  const index = path?.decision?.outcomes.findIndex((_, i) => `outcome:${i}` === connection.sourceHandle) ?? -1;
  const outcome = path?.decision?.outcomes[index];
  const port = STATE_GRAPH_ENTRY_PORTS.find(item => `${item.handle}:${item.side}` === connection.targetHandle);
  const target = connection.target?.startsWith("state:") ? connection.target.slice(6) : "";
  if (!path || !outcome || !port || !scene.machine_logic?.machines.find(item => item.machine_id === outcome.route.machine_ref)?.states.includes(target)) return null;
  return { routeId: outcome.route.route_id, actions: outcome.route.actions ?? [], targetState: target, source: decisionNodeId(path.id), sourceHandle: `outcome:${index}`,
    id: `${path.id}:outcome:${index}`, targetHandle: port.handle, targetSide: port.side };
}
export type CheckConnection = NonNullable<ReturnType<typeof checkOutcomeConnection>>;
export function connectedCheckLayout(layout: SceneLayout, connection: CheckConnection): SceneLayout {
  return { ...layout, paths: { ...layout.paths, [connection.id]: {
    signature: pathLayoutSignature({ ...connection, target: `state:${connection.targetState}`, data: { guards: [], actions: connection.actions } }),
    rails: [], targetHandle: connection.targetHandle, targetSide: connection.targetSide,
  } } };
}
