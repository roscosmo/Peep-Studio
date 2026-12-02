import type { EditorNodePosition, InputAction, ProjectDocument, SceneCapabilities, SceneDocument, SceneMachineLogic, ServiceHello } from "./types";
import { newMachineTriggerCommands } from "./machineMap";
import { supportsObjectCommand } from "./sceneCapabilities";
import { STATE_GRAPH_ENTRY_PORTS } from "./stateGraph";
import type { SceneLayout, LayoutPath } from "../electron/studioLayout";
import { pathLayoutSignature } from "./machineMapLayout";
import { machineDecisionModel } from "./machineDecisions";

export const nextAuthoringId = (prefix: string, existing: string[]) => {
  let index = 1; while (existing.includes(`${prefix}_${index}`)) index++;
  return `${prefix}_${index}`;
};
const nameOf = (name: string) => {
  const value = name.trim(); if (!value || value.length > 96) throw new Error("Enter a name of 1–96 characters.");
  return value;
};
// No migration: only an untouched native starter can adopt the first machine.
export function isMachineStarter(scene: SceneDocument): boolean {
  return scene.schema_version === 2 && !scene.machine_logic && scene.states?.length === 1
    && !(scene.objects?.length || scene.routes?.length || scene.input_actions?.length || scene.event_bindings?.length
      || scene.event_handlers?.length || scene.scene_exits?.length || scene.variables?.length || scene.entry_graph)
    && Object.keys(scene.states[0]!).every(key => ["state_id", "display_name", "object_overrides"].includes(key))
    && !scene.states[0]!.object_overrides?.length;
}
export function canAuthorMachines(service: ServiceHello | null, cap: SceneCapabilities | undefined) {
  return service?.scene_machines?.host_editing === true && cap?.scene_machines?.host_editing === true
    && service.scene_machines.model === "scene_machines_v1" && cap.scene_machines.model === "scene_machines_v1"
    && service.scene_machines.commands.includes("scene.machines.set") && cap.scene_machines.commands.includes("scene.machines.set")
    && ["scene.machines.set", "state.add", "editor.state_graph.set_node_position"].every(command => supportsObjectCommand(service, cap, command));
}
export function canEnableMachineVariables(service: ServiceHello | null, document: ProjectDocument) {
  return document.project?.variable_model === "scoped_v1" || (service?.scoped_variables?.model === "scoped_v1"
    && service.scoped_variables.host_editing && service.scoped_variables.commands.includes("project.variables.enable"));
}
const positionCommand = (scene: SceneDocument, stateId: string, point: EditorNodePosition) => ({
  kind: "editor.state_graph.set_node_position", scene_id: scene.scene_id, node_id: stateId, x: Math.round(point.x), y: Math.round(point.y),
});
export function createMachineCommands(scene: SceneDocument, document: ProjectDocument, name: string, point: EditorNodePosition, executionScope?: "gameplay" | "menu") {
  if (document.project?.authoring_mode === "incremental_v1") {
    const machineId = nextAuthoringId("machine", (scene.machine_logic?.machines ?? []).map(machine => machine.machine_id));
    return { machineId, stateId: "", commands: [{ kind: "scene.machine.set", scene_id: scene.scene_id,
      machine: { machine_id: machineId, display_name: nameOf(name), states: [], entry_state: null, variable_writes: [], object_writes: [] } }] };
  }
  if (!scene.machine_logic && !isMachineStarter(scene)) throw new Error("Create a blank Scene first. Existing logic is not converted automatically.");
  const logic: SceneMachineLogic = scene.machine_logic ?? { model: "scene_machines_v1", seed: 1, machines: [], events: [], input_receivers: {}, timer_receivers: {}, routes: [] };
  const machineId = nextAuthoringId("machine", logic.machines.map(machine => machine.machine_id));
  if (logic.execution_scopes && !executionScope) throw new Error("Choose Gameplay or Menu for the new machine.");
  const stateId = scene.machine_logic ? nextAuthoringId("state", (scene.states ?? []).map(state => state.state_id)) : scene.states![0]!.state_id;
  const commands: Record<string, unknown>[] = [];
  if (document.project?.variable_model !== "scoped_v1") commands.push({ kind: "project.variables.enable" });
  if (scene.machine_logic) commands.push({ kind: "state.add", scene_id: scene.scene_id, state: { state_id: stateId, display_name: "Start", object_overrides: [] } });
  commands.push({ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic,
    ...(logic.execution_scopes && executionScope ? { execution_scopes: { ...logic.execution_scopes,
      [executionScope]: { ...logic.execution_scopes[executionScope], machines: [...logic.execution_scopes[executionScope].machines, machineId] } } } : {}),
    layout: { ...logic.layout, [machineId]: point },
    machines: [...logic.machines, { machine_id: machineId, display_name: nameOf(name), states: [stateId], entry_state: stateId, variable_writes: [], object_writes: [] }],
  } }, positionCommand(scene, stateId, { x: point.x + 40, y: point.y + 90 }));
  return { commands, machineId, stateId };
}
export function createMachineStateCommands(scene: SceneDocument, machineId: string, name: string, point: EditorNodePosition): { stateId: string; commands: Record<string, unknown>[] } {
  const logic = scene.machine_logic;
  if (!logic?.machines.some(machine => machine.machine_id === machineId)) throw new Error("Choose the machine that owns this State.");
  const stateId = nextAuthoringId("state", (scene.states ?? []).map(state => state.state_id));
  const checkOutcomes = machineDecisionModel(scene).foldedRoutes;
  return { stateId, commands: [
    { kind: "state.add", scene_id: scene.scene_id, state: { state_id: stateId, display_name: nameOf(name), object_overrides: [] } },
    { kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic,
      // Private, whole-machine check destinations remain whole-machine when a
      // State is added. Do not broaden unrelated or explicitly restricted routes.
      routes: logic.routes.map(route => route.machine_ref === machineId && checkOutcomes.has(route.route_id)
        ? { ...route, from_states: [...route.from_states, stateId] } : route),
      machines: logic.machines.map(machine => machine.machine_id === machineId
      ? { ...machine, states: [...machine.states, stateId] } : machine) } }, positionCommand(scene, stateId, point),
  ] };
}
export type MachineInputConnection = { sourceState: string; targetState: string; source: string;
  targetHandle?: LayoutPath["targetHandle"]; targetSide?: LayoutPath["targetSide"] };
export function machineInputConnection(scene: SceneDocument, connection: { source?: string | null; target?: string | null; sourceHandle?: string | null; targetHandle?: string | null }): MachineInputConnection | null {
  if (!connection.source?.startsWith("state:") || !connection.target?.startsWith("state:")
    || !connection.sourceHandle?.startsWith("new-physical-trigger:")
    || !STATE_GRAPH_ENTRY_PORTS.some(port => `${port.handle}:${port.side}` === connection.targetHandle)) return null;
  const sourceState = connection.source.slice(6), targetState = connection.target.slice(6);
  const machine = scene.machine_logic?.machines.find(item => item.states.includes(sourceState));
  if (!machine?.states.includes(targetState)) return null;
  const port = STATE_GRAPH_ENTRY_PORTS.find(port => `${port.handle}:${port.side}` === connection.targetHandle)!;
  return { sourceState, targetState, source: connection.sourceHandle.slice("new-physical-trigger:".length), targetHandle: port.handle, targetSide: port.side };
}
export function connectedInputLayout(layout: SceneLayout, connection: MachineInputConnection, routeId: string): SceneLayout {
  const source = `state:${connection.sourceState}`, target = `state:${connection.targetState}`, id = `${routeId}:${source}:0`;
  return { ...layout, paths: { ...layout.paths, [id]: { signature: pathLayoutSignature({ id, source, target, sourceHandle: routeId, data: { guards: [], actions: [] } }),
    rails: [], ...(connection.targetHandle ? { targetHandle: connection.targetHandle } : {}), ...(connection.targetSide ? { targetSide: connection.targetSide } : {}) } } };
}
export function connectMachineInputCommands(scene: SceneDocument, connection: MachineInputConnection,
  eventKind: NonNullable<InputAction["event_kind"]>, assignReceiver: boolean) {
  const machine = scene.machine_logic?.machines.find(item => item.states.includes(connection.sourceState));
  if (!machine?.states.includes(connection.targetState)) throw new Error("Connect States within the same machine. Cross-machine signals are a later step.");
  const result = newMachineTriggerCommands(scene, connection.sourceState, { source: connection.source, eventKind }, assignReceiver);
  const command = result.commands.find(item => item.kind === "scene.machines.set")!;
  const logic = command.machine_logic as SceneMachineLogic;
  command.machine_logic = { ...logic, routes: logic.routes.map(route => route.route_id === result.routeId ? { ...route, target_state: connection.targetState } : route) };
  return result;
}
