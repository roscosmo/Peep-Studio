import type { ProjectDocument, SceneDocument, SceneCapabilities, ServiceHello, SceneMachineRoute, StateAction } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import { supportsObjectCommand } from "./sceneCapabilities";
import { machineDecisionModel } from "./machineDecisions";

export type VariableActionDraft = { scope: "scene" | "package"; variable: string; operation: "assign" | "add"; value: number | boolean; index: number; assignWriter: boolean };
export function canAuthorVariableActions(service: ServiceHello | null, cap: SceneCapabilities | undefined) {
  return supportsObjectCommand(service, cap, "scene.machines.set")
    && [service?.scoped_variables, cap?.scoped_variables].every(variables => variables?.host_editing && variables.model === "scoped_v1"
      && ["assign", "add"].every(operation => variables.operations.includes(operation as "assign" | "add"))
      && variables.scopes.includes("scene") && variables.scopes.includes("package")
      && variables.value_types.includes("int32") && variables.value_types.includes("bool"))
    && [service?.scene_machines, cap?.scene_machines].every(machine =>
    machine?.host_editing && machine.model === "scene_machines_v1" && machine.commands.includes("scene.machines.set") && machine.action_kinds.includes("set_variable"));
}
export function variableActionSlots(scene: SceneDocument, route: SceneMachineRoute): number | null {
  if (!route.machine_ref || route.outcomes || route.target_scene || route.scene_exit_ref) return null;
  const actions = route.actions ?? [];
  const prefix = machineDecisionModel(scene).calls.has(route.route_id);
  const visible = prefix ? actions.slice(0, -1) : actions;
  return visible.every(action => ["set_variable", "request_render"].includes(action.kind)) ? visible.length : null;
}
export function variableWriter(scene: SceneDocument, scope: string, variable: string) {
  return [...(scene.machine_logic?.machines ?? []).map(item => ({ kind: "machine", id: item.machine_id, name: item.display_name, writes: item.variable_writes })),
    ...(scene.machine_logic?.flowcharts ?? []).map(item => ({ kind: "flowchart", id: item.flowchart_id, name: item.display_name, writes: item.variable_writes }))]
    .find(owner => owner.writes.some(write => write.scope === scope && write.variable_ref === variable));
}
export function insertVariableAction(scene: SceneDocument, document: ProjectDocument, routeId: string, draft: VariableActionDraft) {
  const logic = scene.machine_logic!;
  const route = logic.routes.find(item => item.route_id === routeId);
  const slots = route && variableActionSlots(scene, route);
  if (!route || slots == null || !Number.isInteger(draft.index) || draft.index < 0 || draft.index > slots) throw new Error("Choose a supported position on this transition path.");
  const variable = (draft.scope === "scene" ? scene.variables : document.project?.package_variables)?.find(item => item.variable_id === draft.variable);
  if (!variable) throw new Error("Choose an existing variable in the selected scope.");
  const bool = variable.value_type === "bool";
  if (!["assign", "add"].includes(draft.operation) || (bool && draft.operation !== "assign")
    || (bool ? typeof draft.value !== "boolean" : typeof draft.value !== "number" || !Number.isInteger(draft.value) || draft.value < -2147483648 || draft.value > 2147483647)) throw new Error("Use Set for a Boolean, or a signed 32-bit integer for a numeric action.");
  const writer = variableWriter(scene, draft.scope, draft.variable);
  if (writer && (writer.kind !== "machine" || writer.id !== route.machine_ref)) throw new Error(`This variable is written by ${writer.name}; ownership will not be reassigned.`);
  if (!writer && !draft.assignWriter) throw new Error("Confirm assigning variable write ownership to this machine.");
  const action: StateAction = { kind: "set_variable", variable_scope: draft.scope, variable_ref: draft.variable, operation: draft.operation, value: draft.value };
  const actions = [...(route.actions ?? [])]; actions.splice(draft.index, 0, action);
  return [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic,
    machines: logic.machines.map(machine => machine.machine_id === route.machine_ref && !writer ? { ...machine,
      variable_writes: [...machine.variable_writes, { scope: draft.scope, variable_ref: draft.variable }] } : machine),
    routes: logic.routes.map(item => item.route_id === routeId ? { ...item, actions } : item),
  } }];
}

// Keep matching bends/corners while the action list changes. Existing action
// fractions remain ordered; the new diamond fits between its neighbours.
export function variableActionLayout(layout: SceneLayout, scene: SceneDocument, routeId: string, draft: VariableActionDraft): SceneLayout {
  const route = scene.machine_logic!.routes.find(item => item.route_id === routeId)!;
  const prefix = machineDecisionModel(scene).calls.has(routeId);
  const oldActions = prefix ? (route.actions ?? []).slice(0, -1) : route.actions ?? [];
  const action: StateAction = { kind: "set_variable", variable_scope: draft.scope, variable_ref: draft.variable, operation: draft.operation, value: draft.value };
  const paths = { ...layout.paths };
  for (const [id, stored] of Object.entries(paths)) {
    let signature: unknown;
    try { signature = JSON.parse(stored.signature); } catch { continue; }
    if (!Array.isArray(signature) || signature.length !== 5 || JSON.stringify(signature[4]) !== JSON.stringify(oldActions)) continue;
    // Direct/prefix paths identify their route at the output socket; outcome
    // paths are checked against the projected chart's receiver route.
    const direct = signature[1] === routeId;
    const outcome = [...machineDecisionModel(scene).calls.entries()].some(([caller, decision]) => decision.outcomes.some((item, i) =>
      item.route.route_id === routeId && id.startsWith(`${caller}:`) && id.endsWith(`:outcome:${i}`)));
    if (!direct && !outcome) continue;
    const actions = [...oldActions]; actions.splice(draft.index, 0, action);
    const fractions = stored.tokenPositions?.actions;
    const nextFractions = fractions?.length === oldActions.length ? [...fractions] : undefined;
    if (nextFractions) nextFractions.splice(draft.index, 0, ((nextFractions[draft.index - 1] ?? 0.02) + (nextFractions[draft.index] ?? 0.98)) / 2);
    const { actions: _old, ...tokens } = stored.tokenPositions ?? {};
    paths[id] = { ...stored, signature: JSON.stringify([...signature.slice(0, 4), actions]),
      tokenPositions: { ...tokens, ...(nextFractions ? { actions: nextFractions } : {}) } };
  }
  return { ...layout, paths };
}
