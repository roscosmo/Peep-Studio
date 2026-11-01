import type { ExecutionScopes, SceneMachineRoute, SceneMachinesCapability } from "./types";

export function emptyMenuSetup(): ExecutionScopes {
  return { version: 1, gameplay: { machines: [], instances: [], objects: [] },
    menu: { machines: [], instances: [], objects: [], input_receivers: {} } };
}

export function menuActionKinds(capability: SceneMachinesCapability["execution_scopes"], route?: SceneMachineRoute, component = false): string[] {
  if (component || !capability?.host_editing || !capability.commands.includes("scene.machines.set")
    || capability.lifecycle_action_placement !== "sole_action_in_deterministic_ordinary_machine_route"
    || !route?.machine_ref || route.outcomes || route.target_scene || route.scene_exit_ref) return [];
  return (capability.lifecycle_actions ?? []).filter(kind => kind === "menu.open" || kind === "menu.close");
}
