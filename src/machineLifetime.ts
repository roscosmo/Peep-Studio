import type { SceneCapabilities, SceneMachineLogic, SceneMachineRoute, ServiceHello } from "./types";
import { flowchartId } from "./flowchartModel";

export function machineLifetimeControls(service: ServiceHello | null, scene?: SceneCapabilities) {
  const machines = service?.scene_machines;
  const canEdit = machines?.host_editing === true && scene?.scene_machines?.host_editing === true
    && machines.commands.includes("scene.machines.set") && scene.scene_machines.commands.includes("scene.machines.set");
  const replacement = machines?.scene_replacement;
  const local = scene?.machine_scene_replacement;
  return {
    retainState: canEdit && machines?.retain_state?.host_editing === true && scene?.retain_state?.host_editing === true,
    sceneActivated: canEdit && machines?.scene_activated?.host_editing === true && scene?.scene_activated?.host_editing === true,
    sceneExits: !!(canEdit && replacement?.runtime && replacement.export && local?.runtime && local.export
      && replacement.triggers.includes("direct_input") && local.triggers.includes("direct_input")),
    exitActionKinds: replacement?.action_kinds.filter(kind => local?.action_kinds.includes(kind)) ?? [],
    exitActionLimit: Math.min(replacement?.maximum_actions ?? 0, local?.maximum_actions ?? 0),
  };
}
export type MachineLifetimeControls = ReturnType<typeof machineLifetimeControls>;

export function addSceneActivation(logic: SceneMachineLogic): SceneMachineLogic {
  const machine = logic.machines[0];
  if (!machine || logic.scene_activated) return logic;
  const eventId = flowchartId("event");
  return { ...logic, events: [...logic.events, { event_id: eventId, display_name: "Scene Activated" }],
    scene_activated: { machine_ref: machine.machine_id, event_ref: eventId },
    routes: [...logic.routes, { route_id: flowchartId("route"), machine_ref: machine.machine_id,
      event_ref: eventId, from_states: [...machine.states], guards: [], actions: [] }] };
}

export function isDirectMachineInput(logic: SceneMachineLogic, route: SceneMachineRoute) {
  return route.machine_ref !== null && logic.input_receivers[route.event_ref] === route.machine_ref;
}
