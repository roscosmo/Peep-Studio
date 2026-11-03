import type { EditorNodePosition, InputAction, PreviewSnapshot, ProjectEditorData, SceneDocument, SceneMachineRoute, StateAction } from "./types.js";
import { PHYSICAL_TRIGGER_EXITS, stateCardHeight, stateActionDescription, timerBindingDetail } from "./stateGraph.js";
import { machineDecisionModel, decisionNodeSize, type MachineDecision } from "./machineDecisions";
import { resolvedSendLabel } from "./eventRouting";
import { spatialDescription } from "./spatialAuthoring";
import { responseGeometry } from "./eventResponse";

export const CARD_WIDTH = 300;
export type CardPresentation = "basic" | "inputs";
export type MachineMapPositions = { machines: Record<string, EditorNodePosition>; states: Record<string, EditorNodePosition> };

export function machineInputLabel(source: string): string {
  return source.replace(/^(BUTTON_|JOY_|JOYSTICK_)/, "");
}

export function machineEventName(scene: SceneDocument, eventId: string): string {
  const input = scene.input_actions?.find(item => item.action_id === eventId);
  return scene.machine_logic?.events.find(item => item.event_id === eventId)?.display_name
    ?? (input ? `${machineInputLabel(input.logical_source)} · ${input.event_kind ?? "press"}` : undefined)
    ?? eventId;
}

export function stateMachineRoutes(scene: SceneDocument, stateId: string): SceneMachineRoute[] {
  const machine = scene.machine_logic?.machines.find(item => item.states.includes(stateId));
  return scene.machine_logic?.routes.filter(route => route.machine_ref === machine?.machine_id && route.from_states.includes(stateId)) ?? [];
}

// Response rows follow their exact State scope; definitions are separate.
export function isSharedMachineRoute(scene: SceneDocument, route: SceneMachineRoute): boolean {
  // Responses belong to each applicable State, even when one source record is shared.
  // Timer/event definitions remain separate from these response rows.
  return false;
}

export function machineSharedRoutes(scene: SceneDocument, machineId: string): SceneMachineRoute[] {
  return scene.machine_logic?.routes.filter(route => route.machine_ref === machineId && !machineDecisionModel(scene).foldedRoutes.has(route.route_id) && isSharedMachineRoute(scene, route)) ?? [];
}

export function stateCardRoutes(scene: SceneDocument, stateId: string): SceneMachineRoute[] {
  return stateMachineRoutes(scene, stateId).filter(route => !machineDecisionModel(scene).foldedRoutes.has(route.route_id) && !isSharedMachineRoute(scene, route));
}

export function machineHandlerPresentation(scene: SceneDocument, route: SceneMachineRoute) {
  const binding = scene.event_bindings?.find(item => item.binding_id === route.event_ref);
  const machine = scene.machine_logic?.machines.find(item => item.machine_id === route.machine_ref);
  const stateNames = route.from_states.map(id => scene.states?.find(state => state.state_id === id)?.display_name ?? id).join(", ");
  const all = !!machine && machine.states.every(id => route.from_states.includes(id));
  const kind = binding?.event_type === "time.local_schedule" ? "Schedule"
    : binding?.event_type === "time.scene_elapsed" ? "Scene timer"
    : binding?.event_type === "time.state_entry_elapsed" ? "State-entry timer"
    : binding ? "Platform event" : "Named event";
  const knownTimer = binding && ["time.local_schedule", "time.scene_elapsed", "time.state_entry_elapsed"].includes(binding.event_type);
  let detail = knownTimer ? timerBindingDetail(binding) : binding?.event_type ?? "On receipt";
  if (binding && ["time.scene_elapsed", "time.state_entry_elapsed"].includes(binding.event_type)) {
    if (binding.configuration.delay_max_ms !== undefined) detail = detail.replace(`${binding.configuration.delay_ms} ms`, `${binding.configuration.delay_ms}–${binding.configuration.delay_max_ms} ms`);
    detail += binding.configuration.mode === "periodic" ? " / periodic" : " / one-shot";
  }
  return { label: machineEventName(scene, route.event_ref), kind, detail,
    scope: all ? `All ${machine!.states.length} State${machine!.states.length === 1 ? "" : "s"}` : `Only: ${stateNames}`, stateNames,
    eventType: binding?.event_type ?? "named_event" };
}

function machineSharedLane(scene: SceneDocument, machineId: string) {
  const routes = machineSharedRoutes(scene, machineId);
  const step = Math.max(700, ...routes.map(route => machineSharedCardSize(scene, route).width + 100));
  return { routes, step, width: Math.ceil(routes.length / 4) * step,
    rowStep: Math.max(340, ...routes.map(route => Math.max(160 + (route.outcomes?.length ?? 1) * 65, machineSharedCardSize(scene, route).height + 30))) };
}

// Derived editor geometry, not new package metadata. The lane follows its owning
// machine and sits beside saved States; it never repositions them implicitly.
export function machineMapGroupBounds(scene: SceneDocument, machineId: string, positions: MachineMapPositions,
  cards: Record<string, CardPresentation> = {}) {
  const machine = scene.machine_logic!.machines.find(item => item.machine_id === machineId)!;
  const origin = positions.machines[machineId]!;
  const paths = machineTransitionPaths(scene).filter(path => path.route.machine_ref === machineId);
  const ends: Array<{ path: MachineTransitionPath; position: EditorNodePosition }> = [];
  for (const state of machine.states) {
    paths.filter(path => path.source.state === state && path.targetScene).forEach((path, index) => ends.push({ path, position: {
      x: positions.states[state]!.x - origin.x + CARD_WIDTH + Math.max(160, path.actions.length * 52),
      y: positions.states[state]!.y - origin.y + 40 + index * 65,
    } }));
  }
  const stateRight = Math.max(320, ...machine.states.map(id => positions.states[id]!.x - origin.x + CARD_WIDTH), ...ends.map(end => end.position.x + 110));
  const stateBottom = Math.max(150, ...machine.states.map(id => positions.states[id]!.y - origin.y + stateMapHeight(scene, id, cards[id])), ...ends.map(end => end.position.y + 55));
  const shared = machineSharedLane(scene, machineId);
  const eventLaneCount = Math.max(0, ...paths.filter(p => p.source.state && !p.targetState && !p.targetScene && p.actions.length > 1 && p.actions.every(a => a.kind === "send_event" || a.kind === "emit_output")).map(p => p.actions.length));
  const stateLeft = Math.min(...machine.states.map(id => positions.states[id]!.x - origin.x));
  // Arranged maps reserve the left side. Old layouts with no such space keep
  // their derived cards on the right until the author explicitly arranges them.
  const laneX = stateLeft >= 30 + shared.width + 100 ? 30 : stateRight + 100;
  const sharedPaths = paths.filter(path => path.source.state === undefined);
  const laneStep = shared.step, rowStep = shared.rowStep;
  const handlers = shared.routes.map((route, index) => ({ route,
    position: { x: laneX + Math.floor(index / 4) * laneStep, y: 90 + (index % 4) * rowStep } }));
  for (const item of handlers) {
    sharedPaths.filter(path => path.route.route_id === item.route.route_id && !path.targetState).forEach((path, index) => {
      const point = { path, position: { x: item.position.x + laneStep - 140, y: item.position.y + 110 + index * 65 } };
      if (path.targetScene) ends.push(point);
    });
  }
  const decisionOffsets = new Map<string, number>();
  const decisions = paths.filter(path => path.decision).map(path => {
    const source = path.source.state ? { x: positions.states[path.source.state]!.x - origin.x, y: positions.states[path.source.state]!.y - origin.y }
      : handlers.find(item => item.route.route_id === path.route.route_id)!.position;
    const offset = decisionOffsets.get(path.source.node) ?? 40;
    decisionOffsets.set(path.source.node, offset + decisionNodeSize(path.decision!).height + 40);
    return { path, position: { x: source.x + CARD_WIDTH + 180, y: source.y + offset } };
  });
  let responseY = 80;
  const responses = scene.machine_logic!.routes.filter(route => route.machine_ref === machineId && route.response).map(route => {
    const geometry = responseGeometry(route.response!);
    const item = { route, position: { x: stateRight + 110, y: responseY }, width: geometry.width, height: geometry.height };
    responseY += geometry.height + 90;
    return item;
  });
  return { handlers, ends, decisions, responses, laneX,
    width: Math.max(stateRight + (eventLaneCount ? 440 : 30), ...responses.map(item => item.position.x + item.width + 30), ...handlers.map(item => item.position.x + laneStep - 40), ...ends.map(end => end.position.x + 140), ...decisions.map(item => item.position.x + 290)),
    height: Math.max(stateBottom + (eventLaneCount ? eventLaneCount * 70 + 90 : 30), ...responses.map(item => item.position.y + item.height + 30), ...handlers.map(item => item.position.y + machineSharedCardSize(scene, item.route).height + 30), ...ends.map(end => end.position.y + 70), ...decisions.map(item => item.position.y + decisionNodeSize(item.path.decision!).height + 30)) };
}

export type MachineTransitionPath = {
  id: string; route: SceneMachineRoute; source: ReturnType<typeof machineRouteSources>[number];
  actions: StateAction[]; targetState?: string; targetScene?: string; weight?: number;
  decision?: MachineDecision;
};

// A visual continuation is not a runtime State transition or re-entry.
export function machinePathReturnStates(path: MachineTransitionPath): string[] {
  return path.source.state && !path.targetState && !path.targetScene && !path.decision ? [path.source.state] : [];
}

// Preserve branch order and action order. An absent destination is an action-only
// response, not a self-transition, a stopped timer, or an implicit restart.
export function machineTransitionPaths(scene: SceneDocument): MachineTransitionPath[] {
  return (scene.machine_logic?.routes ?? []).filter(route => route.machine_ref !== null && !machineDecisionModel(scene).foldedRoutes.has(route.route_id)).flatMap(route => machineRoutePaths(scene, route));
}

export function machineRoutePaths(scene: SceneDocument, route: SceneMachineRoute): MachineTransitionPath[] {
  if (route.response) return []; // Render the saved response DAG, never an invented empty legacy path.
  return machineRouteSources(scene, route).flatMap(source => (route.outcomes
      ? route.outcomes.map(outcome => ({ actions: outcome.actions, targetState: outcome.target_state, weight: outcome.weight }))
      : [{ actions: route.actions ?? [], targetState: route.target_state,
        targetScene: route.target_scene ?? scene.scene_exits?.find(exit => exit.scene_exit_id === route.scene_exit_ref)?.target_scene }])
      .map((branch, index) => ({ id: `${route.route_id}:${source.node}:${index}`, route, source, ...branch, decision: machineDecisionModel(scene).calls.get(route.route_id) })));
}

export function isMachineLocalActionPath(path: MachineTransitionPath): boolean {
  return !path.decision && path.source.state === undefined && !path.targetState && !path.targetScene;
}

// Include the card-attached diamonds in Fit visible and the machine boundary.
export function machineSharedCardSize(scene: SceneDocument, route: SceneMachineRoute) {
  const decision = machineDecisionModel(scene).calls.get(route.route_id);
  if (decision) return { width: 780, height: Math.max(310, decisionNodeSize(decision).height + 70) };
  const local = machineRoutePaths(scene, route).filter(isMachineLocalActionPath);
  return {
    width: Math.max(300, ...local.map(path => 328 + (path.actions.length + ((route.guards ?? []).length ? 1 : 0)) * 52 + (path.weight === undefined ? 0 : 100))),
    height: Math.max(310, 80 + local.length * 65),
  };
}

export function machineActionDescription(scene: SceneDocument, action: StateAction): string {
  const spatial = spatialDescription(scene, action); if (spatial) return spatial;
  if (action.kind === "run_flowchart") return `Call ${scene.machine_logic?.flowcharts?.find(chart => chart.flowchart_id === action.flowchart_ref)?.display_name ?? action.flowchart_ref}`;
  if (action.kind === "send_event" || action.kind === "emit_output") return resolvedSendLabel(scene, action);
  const verb = { start_timer: "Start", restart_timer: "Restart", cancel_timer: "Cancel" }[action.kind];
  if (verb) return `${verb} timer ${action.timer_ref}`;
  const description = stateActionDescription(action);
  return description === "Advanced effect" ? `Action: ${action.kind} (inspect details)` : description ?? "Request render";
}

export function formatTimerDuration(value: unknown): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return "Not set";
  const milliseconds = Math.floor(value);
  const seconds = Math.floor(milliseconds / 1000);
  const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
  return clock + (milliseconds % 1000 ? `.${String(milliseconds % 1000).padStart(3, "0")}` : "");
}

function stateMapHeight(scene: SceneDocument, stateId: string, choice?: CardPresentation) {
  const paths = machineTransitionPaths(scene).filter(path => path.source.state === stateId);
  const ends = paths.filter(path => !path.targetState && !path.decision).length;
  const decisions = paths.filter(path => path.decision);
  const decisionHeight = decisions.reduce((height, path) => height + decisionNodeSize(path.decision!).height + 40, 0);
  return Math.max(cardHeight(scene, stateId, machineCardPresentation(scene, stateId, choice)), ends ? 95 + (ends - 1) * 65 : 0, decisionHeight);
}

export function machineRouteSources(scene: SceneDocument, route: SceneMachineRoute) {
  return isSharedMachineRoute(scene, route)
    ? [{ node: `handler:${route.route_id}`, handle: "timer-out", state: undefined }]
    : route.from_states.map(state => ({ node: `state:${state}`, handle: route.route_id, state }));
}

export function machineCardPresentation(scene: SceneDocument, stateId: string, choice?: CardPresentation): CardPresentation {
  if (choice !== undefined) return choice;
  const inputIds = new Set((scene.input_actions ?? []).map(input => input.action_id));
  return stateMachineRoutes(scene, stateId).some(route => inputIds.has(route.event_ref)) ? "inputs" : "basic";
}

export function cardHeight(scene: SceneDocument, stateId: string, presentation: CardPresentation): number {
  const rows = stateCardRoutes(scene, stateId).filter(route => presentation !== "inputs"
    || !PHYSICAL_TRIGGER_EXITS[scene.input_actions?.find(input => input.action_id === route.event_ref)?.logical_source ?? ""]);
  // Bounds estimate only. The shared State card's existing CSS determines its actual size.
  return stateCardHeight(rows.length) - (presentation === "inputs" ? 0 : 154);
}

// Layout only: direct State destinations establish proximity, never runtime execution order.
// Breadth-first layers terminate on cycles. Unreachable States remain visible in a final layer.
export function arrangeMachineMap(scene: SceneDocument, cards: Record<string, CardPresentation> = {}): MachineMapPositions {
  const logic = scene.machine_logic;
  const result: MachineMapPositions = { machines: {}, states: {} };
  if (!logic) return result;
  const columnGap = Math.max(180, ...machineTransitionPaths(scene).filter(path => path.source.state && !path.targetState)
    .map(path => path.decision ? 180 + decisionNodeSize(path.decision).width + 100 : Math.max(160, path.actions.length * 52) + 180));
  const rowGap = 130;
  const groupGap = 180;
  const groups = logic.machines.map(machine => {
    const sharedWidth = machineSharedLane(scene, machine.machine_id).width;
    const stateLeft = sharedWidth ? 30 + sharedWidth + 100 : 30;
    const ids = new Set(machine.states);
    const neighbours = new Map(machine.states.map(id => [id, new Set<string>()]));
    for (const route of logic.routes.filter(route => route.machine_ref === machine.machine_id)) {
      for (const source of route.from_states) for (const target of machineTransitionTargets(route)) {
        if (source !== target.state && ids.has(target.state)) neighbours.get(source)?.add(target.state);
      }
    }
    const depth = new Map<string, number>();
    const queue: string[] = [];
    if (ids.has(machine.entry_state)) { depth.set(machine.entry_state, 0); queue.push(machine.entry_state); }
    for (let index = 0; index < queue.length; index++) {
      const source = queue[index]!;
      for (const target of neighbours.get(source) ?? []) {
        if (depth.has(target)) continue;
        depth.set(target, depth.get(source)! + 1); queue.push(target);
      }
    }
    const lastLayer = Math.max(-1, ...depth.values()) + 1;
    for (const id of machine.states) if (!depth.has(id)) depth.set(id, lastLayer);
    const layers: string[][] = [];
    for (const id of machine.states) (layers[depth.get(id)!] ??= []).push(id);
    // Fold very long chains/fan-outs into bounded columns rather than creating another strip.
    const columns: string[][] = [];
    for (const layer of layers) for (let start = 0; start < layer.length; start += 4) columns.push(layer.slice(start, start + 4));
    const heights = columns.map(column => column.reduce((sum, id) => sum + stateMapHeight(scene, id, cards[id]), 0) + Math.max(0, column.length - 1) * rowGap);
    const maxColumns = 4;
    const local: Record<string, EditorNodePosition> = {};
    let bandTop = 90;
    for (let start = 0; start < columns.length; start += maxColumns) {
      const bandHeight = Math.max(...heights.slice(start, start + maxColumns));
      columns.slice(start, start + maxColumns).forEach((column, columnIndex) => {
        let y = bandTop + Math.round((bandHeight - heights[start + columnIndex]!) / 2);
        for (const id of column) {
          local[id] = { x: stateLeft + columnIndex * (CARD_WIDTH + columnGap), y };
          y += stateMapHeight(scene, id, cards[id]) + rowGap;
        }
      });
      bandTop += bandHeight + rowGap;
    }
    const bounds = machineMapGroupBounds(scene, machine.machine_id,
      { machines: { [machine.machine_id]: { x: 0, y: 0 } }, states: local }, cards);
    return { machine, local, width: Math.max(360, bounds.width), height: Math.max(180, bounds.height) };
  });
  const desiredWidth = Math.max(1, ...groups.map(group => group.width), Math.sqrt(groups.reduce((area, group) => area + (group.width + groupGap) * (group.height + groupGap), 0) * 1.6));
  let x = 0; let y = 0; let shelfHeight = 0;
  for (const group of groups) {
    if (x > 0 && x + group.width > desiredWidth) { x = 0; y += shelfHeight + groupGap; shelfHeight = 0; }
    result.machines[group.machine.machine_id] = { x, y };
    for (const [id, point] of Object.entries(group.local)) result.states[id] = { x: x + point.x, y: y + point.y };
    shelfHeight = Math.max(shelfHeight, group.height);
    x += group.width + groupGap;
  }
  return result;
}

export function machineMapArrangeCommands(scene: SceneDocument, positions: MachineMapPositions): Record<string, unknown>[] {
  const logic = scene.machine_logic;
  if (!logic || !logic.machines.length) return [];
  const point = (value: EditorNodePosition | undefined) => {
    if (!value || ![value.x, value.y].every(n => Number.isInteger(n) && Math.abs(n) <= 100000)) throw new Error("Map arrangement exceeds the backend's layout coordinate range.");
    return value;
  };
  const layout = { ...logic.layout };
  for (const machine of logic.machines) layout[machine.machine_id] = point(positions.machines[machine.machine_id]);
  return [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic, layout } },
    ...logic.machines.flatMap(machine => machine.states.map(id => ({ kind: "editor.state_graph.set_node_position", scene_id: scene.scene_id, node_id: id, ...point(positions.states[id]) })))];
}

// Only fill missing positions. Changes to selection, preview or card presentation never rearrange saved nodes.
export function machineMapPositions(scene: SceneDocument, editor?: ProjectEditorData,
  cards: Record<string, CardPresentation> = {}): MachineMapPositions {
  const machines: MachineMapPositions["machines"] = {};
  const states: MachineMapPositions["states"] = {};
  const saved = editor?.state_graph?.scenes?.[scene.scene_id]?.nodes;
  // Existing documents retain their previous positions until Arrange map is explicitly chosen.
  // Fresh maps without authored layout can start spatially without overwriting user metadata.
  if (!Object.keys(scene.machine_logic?.layout ?? {}).length && !Object.keys(saved ?? {}).length) return arrangeMachineMap(scene);
  scene.machine_logic?.machines.forEach((machine, index) => {
    const origin = scene.machine_logic!.layout?.[machine.machine_id] ?? { x: index * 360, y: 0 };
    machines[machine.machine_id] = origin;
    let y = origin.y + 90;
    for (const stateId of machine.states) {
      states[stateId] = saved?.[stateId] ?? { x: origin.x + 20, y };
      // Reserve controller space even on basic cards; changing presentation is never a layout operation.
      y += cardHeight(scene, stateId, "inputs") + 90;
    }
  });
  return { machines, states };
}

export function activeMachineStates(scene: SceneDocument, preview: PreviewSnapshot | null): Record<string, string> {
  return Object.fromEntries((preview?.scene.scene_id === scene.scene_id ? preview.machines ?? [] : [])
    .map(machine => [machine.machine_id, machine.state_id]));
}

export function machineTransitionTargets(route: SceneMachineRoute): Array<{ state: string; label: string }> {
  if (route.outcomes) return route.outcomes.flatMap(outcome => outcome.target_state
    ? [{ state: outcome.target_state, label: `${outcome.weight}%` }] : []);
  return route.target_state ? [{ state: route.target_state, label: "" }] : [];
}

export function machineRouteReferences(scene: SceneDocument, route: SceneMachineRoute) {
  const actions = route.outcomes ? route.outcomes.flatMap(outcome => outcome.actions.map(action => ({ action, prefix: `${outcome.weight}% branch: ` })))
    : (route.actions ?? []).map(action => ({ action, prefix: "" }));
  return actions.flatMap<{ kind: "call" | "send"; id: string; label: string }>(({ action, prefix }) => {
    if (action.kind === "run_flowchart" && action.flowchart_ref) return [{ kind: "call" as const, id: action.flowchart_ref,
      label: `${prefix}Call ${scene.machine_logic?.flowcharts?.find(chart => chart.flowchart_id === action.flowchart_ref)?.display_name ?? action.flowchart_ref}` }];
    if (action.kind === "send_event" && action.machine_ref) return [{ kind: "send" as const, id: action.machine_ref,
      label: `${prefix}Send ${machineEventName(scene, action.event_ref ?? "")} → ${scene.machine_logic?.machines.find(machine => machine.machine_id === action.machine_ref)?.display_name ?? action.machine_ref}` }];
    return [];
  });
}

const bounded = (n: number) => Math.max(-100000, Math.min(100000, Math.round(n)));
export function machineMapMoveCommands(scene: SceneDocument, positions: MachineMapPositions,
  kind: "machine" | "state", id: string, point: EditorNodePosition): Record<string, unknown>[] {
  const logic = scene.machine_logic;
  if (!logic) return [];
  const position = { x: bounded(point.x), y: bounded(point.y) };
  const command = (stateId: string, xy: EditorNodePosition) => ({ kind: "editor.state_graph.set_node_position",
    scene_id: scene.scene_id, node_id: stateId, x: bounded(xy.x), y: bounded(xy.y) });
  if (kind === "state") return positions.states[id] ? [command(id, position)] : [];
  const machine = logic.machines.find(item => item.machine_id === id);
  const origin = positions.machines[id];
  if (!machine || !origin) return [];
  // Store children and group in one transaction; moving a group must not leave saved States behind.
  return [{ kind: "scene.machines.set", scene_id: scene.scene_id,
    machine_logic: { ...logic, layout: { ...logic.layout, [id]: position } } },
    ...machine.states.map(stateId => command(stateId, {
      x: positions.states[stateId]!.x + position.x - origin.x,
      y: positions.states[stateId]!.y + position.y - origin.y,
    }))];
}

function unusedId(prefix: string, ids: string[]): string {
  let i = 1;
  while (ids.includes(`${prefix}_${i}`)) i++;
  return `${prefix}_${i}`;
}

export type NewMachineTrigger = { eventId: string } | { source: string; eventKind: NonNullable<InputAction["event_kind"]> };
export function newMachineTriggerCommands(scene: SceneDocument, stateId: string, trigger: NewMachineTrigger,
  assignReceiver = false): { commands: Record<string, unknown>[]; routeId: string } {
  const logic = scene.machine_logic;
  const machine = logic?.machines.find(item => item.states.includes(stateId));
  if (!logic || !machine) throw new Error("Select a State belonging to a machine.");
  const commands: Record<string, unknown>[] = [];
  let eventId: string;
  let inputs = logic.input_receivers;
  let timers = logic.timer_receivers;
  if ("source" in trigger) {
    const existing = scene.input_actions?.find(action => action.logical_source === trigger.source && (action.event_kind ?? "press") === trigger.eventKind);
    eventId = existing?.action_id ?? unusedId("input", [...(scene.input_actions ?? []).map(a => a.action_id), ...logic.events.map(e => e.event_id), ...(scene.event_bindings ?? []).map(b => b.binding_id)]);
    if (existing && inputs[eventId] && inputs[eventId] !== machine.machine_id) throw new Error("This input belongs to another machine. Change its receiver explicitly in the Scene inspector first.");
    if (existing && !inputs[eventId]) {
      if (!assignReceiver) throw new Error("Confirm input ownership before adding this input.");
      inputs = { ...inputs, [eventId]: machine.machine_id };
    }
    if (!existing) {
      if (!assignReceiver) throw new Error("Confirm input ownership before adding this input.");
      commands.push({ kind: "input_action.add", scene_id: scene.scene_id,
        input_action: { action_id: eventId, logical_source: trigger.source, event_kind: trigger.eventKind } });
      inputs = { ...inputs, [eventId]: machine.machine_id };
    }
  } else {
    eventId = trigger.eventId;
    const input = scene.input_actions?.find(action => action.action_id === eventId);
    const timer = scene.event_bindings?.find(binding => binding.binding_id === eventId);
    if (input && inputs[eventId] !== machine.machine_id) throw new Error("This input belongs to another machine.");
    if (timer && timers[eventId] !== machine.machine_id) throw new Error("This timer is not addressed to this machine.");
    if (!input && !timer && !logic.events.some(event => event.event_id === eventId)) throw new Error("Choose an existing event.");
  }
  if (logic.routes.some(route => route.machine_ref === machine.machine_id && route.event_ref === eventId && route.from_states.includes(stateId))) {
    throw new Error("This State already handles this event. Edit its existing trigger.");
  }
  const routeId = unusedId("route", logic.routes.map(route => route.route_id));
  commands.push({ kind: "scene.machines.set", scene_id: scene.scene_id,
    machine_logic: { ...logic, input_receivers: inputs, timer_receivers: timers,
      routes: [...logic.routes, { route_id: routeId, machine_ref: machine.machine_id, event_ref: eventId, from_states: [stateId], guards: [], actions: [] }] } });
  return { commands, routeId };
}
