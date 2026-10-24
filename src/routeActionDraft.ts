import type { SceneLayout } from "../electron/studioLayout";
import type { SceneDocument, StateAction } from "./types";
import { UNCONFIGURED_ACTION } from "./flowchartActionPaths";
import { actionDraftIssue } from "./actionDraft";
import { automaticVariableOwnership } from "./automaticVariableOwnership";
export function addRouteActionDraft(scene: SceneDocument, layout: SceneLayout, routeId: string, index: number) {
  const route = scene.machine_logic?.routes.find(item => item.route_id === routeId);
  if (!route || route.outcomes) throw new Error("Choose a non-weighted transition.");
  const id = `route-actions:${routeId}`, previous = layout.checks?.[id];
  const actions = [...(previous?.chart.nodes[0].actions ?? route.actions ?? [])];
  if (!Number.isInteger(index) || index < 0 || index > actions.length) throw new Error("Invalid action position");
  actions.splice(index, 0, { kind: UNCONFIGURED_ACTION });
  const chart = { flowchart_id: id, display_name: "Transition actions", root: "actions", variable_writes: [], object_writes: [], nodes: [{ node_id: "actions", kind: "actions", actions, next: "" }] };
  return { id, layout: { ...layout, checks: { ...layout.checks, [id]: { routeId, chart } } } };
}
export function applyRouteActionDraft(scene: SceneDocument, layout: SceneLayout, id: string) {
  const draft = layout.checks?.[id], logic = scene.machine_logic;
  if (!draft?.routeId || !logic?.routes.some(route => route.route_id === draft.routeId)) throw new Error("The draft's transition no longer exists.");
  const actions: StateAction[] = draft.chart.nodes[0].actions;
  if (actions.some(action => action.kind === UNCONFIGURED_ACTION)) throw new Error("Choose a type for every ? action before applying this transition.");
  const missing = actions.map(actionDraftIssue).find(Boolean);
  if (missing) throw new Error(missing);
  const owned = automaticVariableOwnership(scene, logic.routes.find(route => route.route_id === draft.routeId)!.machine_ref!, actions).machine_logic!;
  return [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...owned,
    routes: logic.routes.map(route => route.route_id === draft.routeId ? { ...route, actions } : route) } }];
}
