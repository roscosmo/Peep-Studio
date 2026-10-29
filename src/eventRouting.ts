import type { SceneDocument, StateAction } from "./types";
export type EventDestination = { scope: string | null; instanceId?: string; machine: string; event: string; label: string; candidate: boolean; binding?: { kind: "bridges" | "outgoing"; index: number } };
const contexts = new WeakMap<SceneDocument, { scene: SceneDocument; scope: string; instanceId?: string }>();
export function bindEventContext(projected: SceneDocument, scene: SceneDocument, scope: string, instanceId?: string) {
  contexts.set(projected, { scene, scope, instanceId }); return projected;
}
export function instanceLabel(scene: SceneDocument, id: string): string {
  const instances = scene.machine_logic?.instance_behaviors?.instances ?? [];
  const instance = instances.find(i => i.instance_id === id);
  if (typeof instance?.display_name === "string") return instance.display_name;
  const peers = instances.filter(i => i.behavior_ref === instance?.behavior_ref);
  const title = String(instance?.behavior_ref ?? id).replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
  return peers.length > 1 ? `${title} ${String.fromCharCode(65 + peers.indexOf(instance!))}` : title;
}
export function resolveEvent(scene: SceneDocument, action: StateAction, scope: string | null = null, instanceId?: string): EventDestination[] {
  if (action.kind !== "send_event" || !scene.machine_logic) return [];
  const logic = scene.machine_logic, shared = logic.instance_behaviors;
  const destinations: EventDestination[] = [];
  const sceneDestination = (machine: string, event: string, binding?: EventDestination["binding"]): EventDestination => ({ scope: null, machine, event, binding, candidate: false,
    label: `${logic.machines.find(m => m.machine_id === machine)?.display_name ?? machine} → ${logic.events.find(e => e.event_id === event)?.display_name ?? event}` });
  if (scope === null) {
    shared?.bridges.forEach((b, index) => {
      if (b.machine_ref !== action.machine_ref || b.event_ref !== action.event_ref) return;
      const query = b.query as { eligible?: string[] } | undefined;
      const ids = b.instance_ref ? [String(b.instance_ref)] : query?.eligible ?? [];
      ids.forEach(id => {
        const instance = shared.instances.find(i => i.instance_id === id);
        const definition = shared.behaviors.find(d => d.behavior_id === instance?.behavior_ref);
        const local = definition?.machine_logic as SceneDocument["machine_logic"];
        const eventName = local?.events.find(e => e.event_id === b.target_event_ref)?.display_name ?? String(b.target_event_ref);
        // Author-approved presentation wording; the stored event remains untouched.
        const caption = eventName === "Player completed a turn" ? "Take turn" : eventName;
        destinations.push({ scope: String(instance?.behavior_ref ?? ""), instanceId: id, machine: "self", event: String(b.target_event_ref),
          label: `${instanceLabel(scene, id)} → ${caption}`, candidate: !!query, binding: { kind: "bridges", index } });
      });
    });
    if (!destinations.length || logic.routes.some(r => r.machine_ref === action.machine_ref && r.event_ref === action.event_ref))
      destinations.push(sceneDestination(String(action.machine_ref), String(action.event_ref)));
  } else {
    shared?.outgoing?.forEach((b, index) => {
      if (action.machine_ref !== "self" || b.event_ref !== action.event_ref || (instanceId && b.instance_ref !== instanceId)) return;
      if (!shared.instances.some(i => i.instance_id === b.instance_ref && i.behavior_ref === scope)) return;
      destinations.push({ ...sceneDestination(b.machine_ref, b.target_event_ref, { kind: "outgoing", index }), instanceId: undefined });
    });
  }
  return destinations;
}
export function resolvedSendLabel(scene: SceneDocument, action: StateAction): string {
  const context = contexts.get(scene);
  return [...new Set(resolveEvent(context?.scene ?? scene, action, context?.scope ?? null, context?.instanceId).map(d => `${d.label}${d.candidate ? " (candidate)" : ""}`))].join("; ");
}
