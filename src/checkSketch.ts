import type { CheckSketch, SceneLayout } from "../electron/studioLayout";
import type { SceneDocument, CallableFlowchart } from "./types";
import { newFlowchart } from "./flowchartModel";
import { connectMachineInputCommands, nextAuthoringId } from "./machineAuthoring";
import { STATE_GRAPH_ENTRY_PORTS } from "./stateGraph";
import { automaticVariableOwnership } from "./automaticVariableOwnership";

export function addCheckSketch(layout: SceneLayout, point: { x: number; y: number }) {
  const chart: CallableFlowchart = { ...newFlowchart(), display_name: "New check", root: "",
    nodes: [{ node_id: "pass", kind: "return" }, { node_id: "reject", kind: "return" }] };
  return { id: chart.flowchart_id, layout: { ...layout, checks: { ...layout.checks, [chart.flowchart_id]: { chart } },
    nodes: { ...layout.nodes, [`sketch:${chart.flowchart_id}`]: point } } };
}
export function sketchConnection(scene: SceneDocument, layout: SceneLayout, connection: { source?: string | null; target?: string | null; sourceHandle?: string | null; targetHandle?: string | null }) {
  if (connection.target?.startsWith("sketch:") && connection.targetHandle === "in" && connection.source?.startsWith("state:") && connection.sourceHandle?.startsWith("new-physical-trigger:")) {
    const id = connection.target.slice(7), check = layout.checks?.[id], state = connection.source.slice(6);
    const machine = scene.machine_logic?.machines.find(item => item.states.includes(state));
    if (!check || !machine || (check.target && !machine.states.includes(check.target.state))) return null;
    return { ...layout, checks: { ...layout.checks, [id]: { ...check, source: { state, input: connection.sourceHandle.slice(21) } } } };
  }
  if (connection.source?.startsWith("sketch:") && connection.sourceHandle === "out" && connection.target?.startsWith("state:")
    && STATE_GRAPH_ENTRY_PORTS.some(port => `${port.handle}:${port.side}` === connection.targetHandle)) {
    const id = connection.source.slice(7), check = layout.checks?.[id], state = connection.target.slice(6);
    const machine = scene.machine_logic?.machines.find(item => item.states.includes(state));
    if (!check || !machine || (check.source && !machine.states.includes(check.source.state))) return null;
    return { ...layout, checks: { ...layout.checks, [id]: { ...check, target: { state, handle: connection.targetHandle! } } } };
  }
  return null;
}
export function sketchScene(scene: SceneDocument, layout: SceneLayout): SceneDocument {
  return { ...scene, machine_logic: { ...scene.machine_logic!, flowcharts: [...(scene.machine_logic?.flowcharts ?? []).filter(chart => !layout.checks?.[chart.flowchart_id]), ...Object.values(layout.checks ?? {}).filter(check => !check.routeId).map(check => check.chart)] } };
}
// Compose existing authoring records. PeepOS validates and executes the graph.
// A rejected leaf emits nothing; only Pass queues the explicit destination.
export function applyCheckSketch(scene: SceneDocument, check: CheckSketch, assignInput = true) {
  if (!check.source || !check.target) throw new Error("Connect the check's input and output first.");
  if (!check.chart.nodes.some(node => node.kind === "decision")) throw new Error("Add a condition in Flowcharts first. An empty draft is not executable.");
  if (check.chart.nodes.some(node => node.kind === "return" && !["pass", "reject"].includes(node.node_id))) throw new Error("This check supports Pass and Reject leaves. Additional outcomes need explicit destination wiring.");
  const connected = connectMachineInputCommands(scene, { sourceState: check.source.state, targetState: check.target.state, source: check.source.input }, "press", assignInput);
  const command = connected.commands.find(item => item.kind === "scene.machines.set")!;
  const logic = command.machine_logic as NonNullable<SceneDocument["machine_logic"]>;
  const route = logic.routes.find(item => item.route_id === connected.routeId)!;
  const eventId = nextAuthoringId("check_outcome", [...logic.events.map(item => item.event_id), ...(scene.input_actions ?? []).map(item => item.action_id)]);
  const outcomeId = nextAuthoringId("check_route", logic.routes.map(item => item.route_id));
  const ownedChart = automaticVariableOwnership(scene, check.chart.flowchart_id,
    check.chart.nodes.flatMap(node => node.kind === "actions" ? node.actions : []), check.chart as CallableFlowchart)
    .machine_logic!.flowcharts!.find(item => item.flowchart_id === check.chart.flowchart_id)!;
  const chart = { ...ownedChart, nodes: ownedChart.nodes.map(node => node.node_id === "pass" && node.kind === "return"
    ? { node_id: "pass", kind: "actions" as const, actions: [{ kind: "send_event", machine_ref: route.machine_ref, event_ref: eventId }], next: "reject" } : node) };
  const { target_state: _target, ...source } = route;
  command.machine_logic = { ...logic, flowcharts: [...(logic.flowcharts ?? []), chart], events: [...logic.events, { event_id: eventId, display_name: `${chart.display_name}: Pass` }],
    routes: [...logic.routes.map(item => item.route_id === route.route_id ? { ...source, actions: [{ kind: "run_flowchart", flowchart_ref: chart.flowchart_id }] } : item),
      { route_id: outcomeId, machine_ref: route.machine_ref, event_ref: eventId, from_states: [...logic.machines.find(item => item.machine_id === route.machine_ref)!.states], guards: [], actions: [], target_state: check.target.state }] };
  return connected;
}
