import type { MenuComponent, MenuObjectBinding } from "./menuComponent";
import { menuId, menuEditCommands } from "./menuComponent";
import type { SceneDocument, SceneMachineRoute, SceneObject } from "./types";

/** Make the existing visible-world default explicit for the public pause host. */
export function menuPageSetupCommands(scene: SceneDocument): Record<string, unknown>[] {
  const logic = scene.machine_logic;
  return logic?.map_scene && !logic.map_scene.visibility ? [{ kind: "scene.machines.set", scene_id: scene.scene_id,
    machine_logic: { ...logic, map_scene: { ...logic.map_scene, visibility: { world: true, layers: [] } } } }] : [];
}

export function bindMenuGraphic(menu: MenuComponent, binding: MenuObjectBinding): MenuComponent {
  if (menu.version !== 2 || menu.presentation.kind !== "objects") throw new Error("This operation needs an object Menu. Legacy menus are not converted automatically.");
  return { ...menu, scope: { machines: menu.scope?.machines ?? [], objects: [...new Set([...(menu.scope?.objects ?? []), binding.object_ref])] },
    presentation: { ...menu.presentation, bindings: [...menu.presentation.bindings.filter(b => b.object_ref !== binding.object_ref), binding] } };
}
/** A placement and its page ownership are one undoable transaction, even in a draft. */
export function menuGraphicCreation(scene: SceneDocument, menu: MenuComponent, commands: Record<string, unknown>[], binding: MenuObjectBinding) {
  const next = bindMenuGraphic(menu, binding);
  return JSON.stringify(scene.menu_component) === JSON.stringify(menu)
    ? { commands: [...commands, ...menuEditCommands(scene.scene_id, scene.menu_component, next)], menuDraft: undefined }
    : { commands, menuDraft: next };
}
export function menuPageHierarchy(menu: MenuComponent) {
  const result: Array<{ page: MenuComponent["pages"][number]; depth: number; unlinked: boolean }> = [];
  const seen = new Set<string>(), pending = [{ id: menu.root_page, depth: 0, unlinked: false }];
  while (pending.length || seen.size < menu.pages.length) {
    if (!pending.length) { const page = menu.pages.find(p => !seen.has(p.page_id)); if (!page) break; pending.push({ id: page.page_id, depth: 0, unlinked: true }); }
    const current = pending.shift()!; if (seen.has(current.id)) continue;
    const page = menu.pages.find(p => p.page_id === current.id); if (!page) continue;
    seen.add(current.id); result.push({ page, depth: current.depth, unlinked: current.unlinked });
    pending.unshift(...page.entries.flatMap(e => e.kind === "submenu" ? [{ id: e.page_ref, depth: current.depth + 1, unlinked: false }] : []));
  }
  return result;
}
export function menuOpeningHandlers(scene: SceneDocument, menuId: string) {
  return (scene.machine_logic?.routes ?? []).flatMap(route => {
    const actions = route.response ? route.response.nodes.flatMap(n => n.kind === "actions" ? n.actions.map(action => ({ action, nodeId: n.node_id })) : [])
      : (route.actions ?? []).map(action => ({ action, nodeId: undefined }));
    return actions.filter(({ action }) => action.kind === "menu.open" && action.menu_ref === menuId).map(({ nodeId }) => ({ route, nodeId }));
  });
}
export function canSetMenuOpening(scene: SceneDocument, route: SceneMachineRoute) {
  if (!route.machine_ref || !scene.input_actions?.some(i => i.action_id === route.event_ref) || route.target_state || route.target_scene || route.scene_exit_ref || route.outcomes) return false;
  if (!route.response) return (route.actions ?? []).every(a => ["menu.open", "studio.unconfigured"].includes(a.kind)) && (route.actions?.length ?? 0) <= 1;
  const nodes = route.response.nodes, root = nodes.find(n => n.node_id === route.response!.root);
  const end = root?.kind === "actions" ? nodes.find(n => n.node_id === root.next) : root;
  return !!end && end.kind === "return" && !end.target_state && !end.target_scene && !end.scene_exit_ref
    && (root?.kind === "return" ? nodes.length === 1 : root?.kind === "actions" && nodes.length === 2
      && root.actions.length <= 1 && root.actions.every(a => ["menu.open", "studio.unconfigured"].includes(a.kind)));
}
export function withMenuOpening(scene: SceneDocument, route: SceneMachineRoute, menu: string): SceneMachineRoute {
  if (!canSetMenuOpening(scene, route)) throw new Error("Open Menu must be the sole action on a physical-input response that stays in its State. Existing actions are preserved.");
  if (!route.response) return { ...route, actions: [{ kind: "menu.open", menu_ref: menu }] };
  const root = route.response.nodes.find(n => n.node_id === route.response!.root)!;
  if (root.kind === "actions") return { ...route, response: { ...route.response, nodes: route.response.nodes.map(n => n.node_id === root.node_id ? { ...root, actions: [{ kind: "menu.open", menu_ref: menu }] } : n) } };
  const id = menuId("open_menu", route.response.nodes.map(n => n.node_id));
  return { ...route, response: { ...route.response, root: id, nodes: [
    { node_id: id, kind: "actions", actions: [{ kind: "menu.open", menu_ref: menu }], next: root.node_id }, ...route.response.nodes,
  ] } };
}
export function createMenuOpening(scene: SceneDocument, menu: string, machineId: string, stateId: string, inputId: string) {
  const logic = scene.machine_logic, machine = logic?.machines.find(m => m.machine_id === machineId);
  if (!logic || !machine?.states.includes(stateId)) throw new Error("Choose a gameplay machine and one of its States.");
  if (scene.menu_component?.scope?.machines.includes(machineId)) throw new Error("Opening belongs to gameplay, not a Menu-owned machine.");
  if (!scene.input_actions?.some(i => i.action_id === inputId)) throw new Error("Choose an existing physical input.");
  if (logic.input_receivers[inputId] && logic.input_receivers[inputId] !== machineId) throw new Error("This input already belongs to another machine. Change its receiver explicitly in States.");
  if (logic.routes.some(r => r.machine_ref === machineId && r.event_ref === inputId && r.from_states.includes(stateId))) throw new Error("This State already handles that input. Choose its existing handler instead.");
  const route: SceneMachineRoute = { route_id: menuId("open_menu", logic.routes.map(r => r.route_id)), machine_ref: machineId, event_ref: inputId, from_states: [stateId],
    response: { root: "open_menu", nodes: [{ node_id: "open_menu", kind: "actions", actions: [{ kind: "menu.open", menu_ref: menu }], next: "stay" }, { node_id: "stay", kind: "return" }] } };
  return { route, commands: [
    ...(logic.input_receivers[inputId] ? [] : [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic, input_receivers: { ...logic.input_receivers, [inputId]: machineId } } }]),
    { kind: "scene.response.set", scene_id: scene.scene_id, route },
  ] };
}
/** An author-selected appearance audition, never an evaluation of gameplay. */
export function menuGraphicAppearance(object: SceneObject, binding: MenuObjectBinding, appearance: "normal" | "focused" | "chosen" | "disabled") {
  return { ...object.defaults, ...(appearance === "normal" ? {} : binding[appearance === "focused" ? "when_selected" : appearance === "chosen" ? "when_chosen" : "when_disabled"] ?? {}) };
}
