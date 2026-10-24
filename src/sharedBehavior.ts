import type { SceneDocument, SceneMachineLogic } from "./types";
export type SharedDefinition = { behavior_id: string; states: NonNullable<SceneDocument["states"]>; machine_logic: SceneMachineLogic; [key: string]: unknown };
export function sharedDefinitions(scene: SceneDocument): SharedDefinition[] {
  return (scene.machine_logic?.instance_behaviors?.behaviors ?? []) as SharedDefinition[];
}
export function sharedScene(scene: SceneDocument, definition: SharedDefinition): SceneDocument {
  return { ...scene, scene_id: `${scene.scene_id}:behavior:${definition.behavior_id}`, display_name: definition.behavior_id,
    states: definition.states, machine_logic: definition.machine_logic, objects: [], input_actions: [], event_bindings: [] };
}
export function replaceSharedDefinition(scene: SceneDocument, definition: SharedDefinition) {
  const logic = scene.machine_logic!;
  if (!logic.instance_behaviors?.behaviors.some(item => item.behavior_id === definition.behavior_id)) throw new Error("Shared definition no longer exists.");
  return { kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic,
    instance_behaviors: { ...logic.instance_behaviors, behaviors: logic.instance_behaviors.behaviors.map(item => item.behavior_id === definition.behavior_id ? definition : item) } } };
}
export function nextSharedId(prefix: string, ids: string[]) {
  let n = 1; while (ids.includes(`${prefix}_${n}`)) n++; return `${prefix}_${n}`;
}
export function addSharedState(definition: SharedDefinition, machineId: string): SharedDefinition {
  if (!definition.machine_logic.machines.some(m => m.machine_id === machineId)) throw new Error("Choose an existing machine.");
  const id = nextSharedId("state", definition.states.map(s => s.state_id));
  return { ...definition, states: [...definition.states, { state_id: id, display_name: "New State", object_overrides: [] }],
    machine_logic: { ...definition.machine_logic, machines: definition.machine_logic.machines.map(m => m.machine_id === machineId ? { ...m, states: [...m.states, id] } : m) } };
}
export function addSharedEvent(definition: SharedDefinition): SharedDefinition {
  const id = nextSharedId("event", definition.machine_logic.events.map(e => e.event_id));
  return { ...definition, machine_logic: { ...definition.machine_logic, events: [...definition.machine_logic.events, { event_id: id, display_name: "New event" }] } };
}
export function addSharedRoute(definition: SharedDefinition, state: string, event: string): SharedDefinition {
  const machine = definition.machine_logic.machines.find(m => m.states.includes(state));
  if (!machine || !definition.machine_logic.events.some(e => e.event_id === event)) throw new Error("Choose a State and declared event.");
  return { ...definition, machine_logic: { ...definition.machine_logic, routes: [...definition.machine_logic.routes,
    { route_id: nextSharedId("route", definition.machine_logic.routes.map(r => r.route_id)), machine_ref: machine.machine_id,
      event_ref: event, from_states: [state], guards: [], actions: [] }] } };
}
