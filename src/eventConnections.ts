import { sharedDefinitions } from "./sharedBehavior";
import type { SceneDocument, SceneMachineLogic } from "./types";
export type LogicAddress = { scope: string | null; kind: "machineRoute" | "flowchart"; id: string };
export type EventConnection = { source: LogicAddress; target: LogicAddress; label: string };
/** References only, not execution simulation. Array order remains source order. */
export function eventConnections(scene: SceneDocument): EventConnection[] {
  const result: EventConnection[] = [], sceneLogic = scene.machine_logic;
  if (!sceneLogic) return result;
  const definitions = sharedDefinitions(scene);
  const collect = (logic: SceneMachineLogic, scope: string | null) => {
    const visit = (value: unknown, source: LogicAddress) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) { value.forEach(item => visit(item, source)); return; }
      const row = value as Record<string, unknown>;
      if (row.kind === "run_flowchart") {
        if (logic.flowcharts?.some(f => f.flowchart_id === row.flowchart_ref)) result.push({ source, target: { scope, kind: "flowchart", id: String(row.flowchart_ref) }, label: `Call flowchart ${row.flowchart_ref}` });
      }
      if (row.kind === "send_event") {
        const name = logic.events.find(e => e.event_id === row.event_ref)?.display_name ?? String(row.event_ref);
        for (const route of logic.routes.filter(r => r.machine_ref === row.machine_ref && r.event_ref === row.event_ref)) result.push({ source,
          target: { scope, kind: "machineRoute", id: route.route_id }, label: `${row.machine_ref} / ${name} (${row.event_ref}) → ${route.route_id}` });
        if (scope === null) for (const bridge of sceneLogic.instance_behaviors?.bridges ?? []) {
          if (bridge.machine_ref !== row.machine_ref || bridge.event_ref !== row.event_ref) continue;
          const query = bridge.query as { eligible?: string[] } | undefined;
          const ids = bridge.instance_ref ? [String(bridge.instance_ref)] : query?.eligible ?? [];
          for (const instance of sceneLogic.instance_behaviors!.instances.filter(i => ids.includes(String(i.instance_id)))) {
            const def = definitions.find(d => d.behavior_id === instance.behavior_ref);
            for (const route of def?.machine_logic.routes.filter(r => r.event_ref === bridge.target_event_ref) ?? []) result.push({ source,
              target: { scope: def!.behavior_id, kind: "machineRoute", id: route.route_id },
              label: `${row.machine_ref} / ${row.event_ref} → ${instance.instance_id} / ${bridge.target_event_ref}${query ? " (facing query candidate)" : ""} → ${route.route_id}` });
          }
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
