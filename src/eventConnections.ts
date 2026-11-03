import { sharedDefinitions } from "./sharedBehavior";
import type { SceneDocument, SceneMachineLogic, StateAction } from "./types";
import { resolveEvent, type EventDestination } from "./eventRouting";
import { flowPredicateLabel } from "./flowchartPresentation";
import { describeWorldCheck } from "./logicDescriptions";
import { responseCauses } from "./eventResponse";
import type { SceneSelection } from "./SceneInspection";
export type LogicAddress = { scope: string | null; kind: "machineRoute" | "flowchart"; id: string; instanceId?: string; nodeId?: string; actionIndex?: number };
export type EventConnection = { source: LogicAddress; target: LogicAddress; label: string; delivery?: boolean; destination?: EventDestination; identity?: string; sourceName?: string; checks?: string[]; menuReceiver?: "entry_receiver" | "confirm_receiver" };
/** A delivery has several possible handlers, not several deliveries. */
export function groupEventDeliveries(links: EventConnection[], incoming: boolean) {
  const groups = new Map<string, { key: string; link: EventConnection; alternatives: EventConnection[] }>();
  for (const link of links) {
    const key = JSON.stringify([link.source.scope, link.source.instanceId, link.source.kind, link.source.id, link.source.nodeId, link.source.actionIndex,
      link.target.scope, link.target.instanceId, link.destination?.machine, link.destination?.event ?? (incoming ? "" : link.target.id)]);
    const group = groups.get(key);
    if (group) group.alternatives.push(link); else groups.set(key, { key, link, alternatives: [link] });
  }
  return [...groups.values()];
}
export function selectedEventConnections(scene: SceneDocument, scope: string | null, selection: SceneSelection, instanceId?: string) {
  if (selection.kind !== "machineRoute" && selection.kind !== "flowchart") return [];
  const route = selection.kind === "flowchart" && selection.id.startsWith("route-actions:") ? selection.id.slice(14) : null;
  const matches = (a: LogicAddress) => a.scope === scope && (!instanceId || !a.instanceId || a.instanceId === instanceId)
    && a.kind === (route ? "machineRoute" : selection.kind) && a.id === (route ?? selection.id)
    && (selection.actionIndex === undefined || selection.actionIndex === a.actionIndex)
    && (!selection.nodeId || a.nodeId === selection.nodeId);
  const receivingTrigger = selection.kind === "machineRoute" && !selection.nodeId && selection.actionIndex === undefined;
  return eventConnections(scene).filter(l => l.delivery && (receivingTrigger ? matches(l.target) : matches(l.source)));
}
/** References only, not execution simulation. Array order remains source order. */
export function eventConnections(scene: SceneDocument): EventConnection[] {
  const result: EventConnection[] = [], sceneLogic = scene.machine_logic;
  if (!sceneLogic) return result;
  const definitions = sharedDefinitions(scene);
  const collect = (logic: SceneMachineLogic, scope: string | null) => {
    const visit = (value: unknown, source: LogicAddress) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) { value.forEach((item, actionIndex) => visit(item, { ...source, actionIndex })); return; }
      const row = value as Record<string, unknown>;
      if (typeof row.node_id === "string") source = { ...source, nodeId: row.node_id, actionIndex: undefined };
      const first = result.length;
      if (scope === null && (row.kind === "menu.open" || (row.kind === "menu.close" && row.disposition === "confirm"))) {
        const menuReceiver = row.kind === "menu.open" ? "entry_receiver" : "confirm_receiver";
        const address = sceneLogic.execution_scopes?.menu[menuReceiver];
        if (address) for (const route of sceneLogic.routes.filter(r => r.machine_ref === address.machine_ref && r.event_ref === address.event_ref)) {
          const label = `${sceneLogic.machines.find(m => m.machine_id === address.machine_ref)?.display_name ?? address.machine_ref} → ${sceneLogic.events.find(e => e.event_id === address.event_ref)?.display_name ?? address.event_ref}`;
          result.push({ source, target: { scope: null, kind: "machineRoute", id: route.route_id }, delivery: true, menuReceiver,
            label, sourceName: row.kind === "menu.open" ? "Open menu" : "Confirm selection", identity: `${address.machine_ref} / ${address.event_ref}`,
            destination: { scope: null, machine: address.machine_ref, event: address.event_ref, label, candidate: false } });
        }
      }
      if (row.kind === "run_flowchart") {
        if (logic.flowcharts?.some(f => f.flowchart_id === row.flowchart_ref)) result.push({ source, target: { scope, kind: "flowchart", id: String(row.flowchart_ref) }, label: `Call flowchart ${row.flowchart_ref}` });
      }
      if ((row.kind === "send_event" && row.instance_ref) || row.kind === "emit_output" || row.kind === "interact_ahead") {
        const sources = scope === null ? [source] : (sceneLogic.instance_behaviors?.instances ?? [])
          .filter(i => i.behavior_ref === scope).map(i => ({ ...source, instanceId: String(i.instance_id) }));
        for (const origin of sources) for (const destination of resolveEvent(scene, row as StateAction, scope, origin.instanceId)) {
          const receiving = destination.scope === null ? sceneLogic : definitions.find(d => d.behavior_id === destination.scope)?.machine_logic;
          for (const route of receiving?.routes.filter(r => r.event_ref === destination.event && (destination.scope !== null || r.machine_ref === destination.machine)) ?? []) {
            result.push({ source: origin, target: { scope: destination.scope, instanceId: destination.instanceId, kind: "machineRoute", id: route.route_id }, label: destination.label, destination });
          }
        }
      }
      if (row.kind === "send_event" && !row.instance_ref && !(scope && definitions.find(d => d.behavior_id === scope)?.interface?.outputs.includes(String(row.event_ref)))) {
        const name = logic.events.find(e => e.event_id === row.event_ref)?.display_name ?? String(row.event_ref);
        if (scope !== null && row.machine_ref === "self") for (const binding of sceneLogic.instance_behaviors?.outgoing ?? []) {
          const instance = sceneLogic.instance_behaviors?.instances.find(i => i.instance_id === binding.instance_ref && i.behavior_ref === scope);
          if (!instance || binding.event_ref !== row.event_ref) continue;
          for (const route of sceneLogic.routes.filter(r => r.machine_ref === binding.machine_ref && r.event_ref === binding.target_event_ref)) {
            const machine = sceneLogic.machines.find(m => m.machine_id === binding.machine_ref)?.display_name ?? binding.machine_ref;
            const event = sceneLogic.events.find(e => e.event_id === binding.target_event_ref)?.display_name ?? binding.target_event_ref;
            result.push({ source: { ...source, instanceId: binding.instance_ref }, target: { scope: null, kind: "machineRoute", id: route.route_id },
              label: `${binding.instance_ref} / ${name} → ${machine} / ${event}` });
          }
        }
        for (const route of logic.routes.filter(r => r.machine_ref === row.machine_ref && r.event_ref === row.event_ref)) result.push({ source,
          target: { scope, kind: "machineRoute", id: route.route_id }, label: `${row.machine_ref} / ${name} (${row.event_ref}) → ${route.route_id}` });
        if (scope === null) for (const bridge of sceneLogic.instance_behaviors?.bridges ?? []) {
          if (bridge.machine_ref !== row.machine_ref || bridge.event_ref !== row.event_ref) continue;
          const query = bridge.query as { eligible?: string[] } | undefined;
          const ids = bridge.instance_ref ? [String(bridge.instance_ref)] : query?.eligible ?? [];
          for (const instance of sceneLogic.instance_behaviors!.instances.filter(i => ids.includes(String(i.instance_id)))) {
            const def = definitions.find(d => d.behavior_id === instance.behavior_ref);
            for (const route of def?.machine_logic.routes.filter(r => r.event_ref === bridge.target_event_ref) ?? []) result.push({ source,
              target: { scope: def!.behavior_id, kind: "machineRoute", id: route.route_id, instanceId: String(instance.instance_id) },
              label: `${row.machine_ref} / ${row.event_ref} → ${instance.instance_id} / ${bridge.target_event_ref}${query ? " (facing query candidate)" : ""} → ${route.route_id}` });
          }
        }
      }
      if (["send_event", "emit_output", "interact_ahead"].includes(String(row.kind))) for (const link of result.slice(first)) {
        const destinations = resolveEvent(scene, row as StateAction, scope, link.source.instanceId);
        const targetLogic = link.target.scope === null ? sceneLogic : definitions.find(d => d.behavior_id === link.target.scope)?.machine_logic;
        const targetRoute = targetLogic?.routes.find(r => r.route_id === link.target.id);
        link.destination = destinations.find(d => d.scope === link.target.scope && d.instanceId === link.target.instanceId && d.event === targetRoute?.event_ref && (d.scope !== null || d.machine === targetRoute?.machine_ref) && (d.binding?.kind !== "outgoing" || sceneLogic.instance_behaviors?.outgoing?.[d.binding.index].instance_ref === link.source.instanceId));
        link.delivery = true; link.identity = `${row.instance_ref ?? row.machine_ref ?? "output"} / ${row.event_ref}`;
        const chart = logic.flowcharts?.find(f => source.kind === "flowchart" && f.flowchart_id === source.id);
        link.sourceName = chart?.display_name ?? `${logic.machines?.find(m => m.machine_id === logic.routes.find(r => r.route_id === source.id)?.machine_ref)?.display_name ?? "Machine"} · ${logic.events.find(e => e.event_id === logic.routes.find(r => r.route_id === source.id)?.event_ref)?.display_name ?? source.id}`;
        link.checks = chart?.nodes.flatMap(n => n.kind === "decision" ? n.branches.filter(b => b.next === source.nodeId).map(b => [flowPredicateLabel(scene, b.when), ...(b.world_guards ?? []).map(g => describeWorldCheck(g, scene) ?? JSON.stringify(g))].join(" AND ")) : []) ?? [];
        const response = source.kind === "machineRoute" ? logic.routes.find(r => r.route_id === source.id)?.response : undefined;
        if (response && source.nodeId) link.checks = responseCauses(scene, response, source.nodeId);
        if (row.kind === "interact_ahead") {
          const target = sceneLogic.interactables?.find(t => t.instance_ref === link.target.instanceId);
          link.identity = `Interact ahead · ${row.entity_ref} · facing ${row.facing_ref}`;
          link.checks.push(`Target must be ahead and eligible; approach from ${target?.approach_sides.join(" / ") ?? "an allowed side"}${target?.enabled_when ? `; ${target.enabled_when.reference_ref} equals ${target.enabled_when.equals}` : ""}`);
        }
      }
      Object.values(row).forEach(item => visit(item, source));
    };
    logic.routes.forEach(route => visit(route, { scope, kind: "machineRoute", id: route.route_id }));
    logic.flowcharts?.forEach(chart => visit(chart.nodes, { scope, kind: "flowchart", id: chart.flowchart_id }));
  };
  collect(sceneLogic, null); definitions.forEach(d => collect(d.machine_logic, d.behavior_id));
  return result;
}
