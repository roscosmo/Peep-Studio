import type { SceneDocument, StateAction } from "./types";
export type EventDestination = { scope: string | null; instanceId?: string; machine: string; event: string; label: string; candidate: boolean; binding?: { kind: "bridges" | "outgoing"; index: number } };
const contexts = new WeakMap<SceneDocument, { scene: SceneDocument; scope: string; instanceId?: string }>();
export const eventContext = (scene: SceneDocument) => contexts.get(scene);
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
  if (action.kind === "interact_ahead" && scope === null) return (scene.machine_logic?.interactables ?? []).flatMap(t => resolveEvent(scene, { kind: "send_event", instance_ref: t.instance_ref, event_ref: t.input_event_ref }).map(d => ({ ...d, candidate: true })));
  if (!["send_event", "emit_output"].includes(action.kind) || !scene.machine_logic) return [];
  const logic = scene.machine_logic, shared = logic.instance_behaviors;
  const destinations: EventDestination[] = [];
  const sceneDestination = (machine: string, event: string, binding?: EventDestination["binding"]): EventDestination => ({ scope: null, machine, event, binding, candidate: false,
    label: `${logic.machines.find(m => m.machine_id === machine)?.display_name ?? machine} → ${logic.events.find(e => e.event_id === event)?.display_name ?? event}` });
  if (scope === null) {
    if (action.kind === "emit_output") return [];
    if (action.instance_ref) {
      if (action.machine_ref) return [];
      const instance = shared?.instances.find(i => i.instance_id === action.instance_ref);
      const definition = shared?.behaviors.find(d => d.behavior_id === instance?.behavior_ref);
      if (!instance || !definition || !action.event_ref) return [];
      const local = definition.machine_logic as SceneDocument["machine_logic"];
      const name = local?.events.find(e => e.event_id === action.event_ref)?.display_name ?? action.event_ref;
      return [{ scope: String(instance.behavior_ref), instanceId: action.instance_ref, machine: "self", event: action.event_ref,
        label: `${instanceLabel(scene, action.instance_ref)} → ${name === "Player completed a turn" ? "Take turn" : name}`, candidate: false }];
    }
    if (!action.machine_ref || !action.event_ref) return [];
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
    const contract = shared?.behaviors.find(d => d.behavior_id === scope)?.interface as { outputs: string[] } | undefined;
    if (action.kind === "emit_output" ? !contract?.outputs.includes(action.event_ref ?? "") : !!contract) return [];
    shared?.outgoing?.forEach((b, index) => {
      if ((action.kind !== "emit_output" && action.machine_ref !== "self") || b.event_ref !== action.event_ref || (instanceId && b.instance_ref !== instanceId)) return;
      if (!shared.instances.some(i => i.instance_id === b.instance_ref && i.behavior_ref === scope)) return;
      destinations.push({ ...sceneDestination(b.machine_ref, b.target_event_ref, { kind: "outgoing", index }), instanceId: undefined });
    });
  }
  return destinations;
}
export function resolvedSendLabel(scene: SceneDocument, action: StateAction): string {
  const context = contexts.get(scene);
  const label = [...new Set(resolveEvent(context?.scene ?? scene, action, context?.scope ?? null, context?.instanceId).map(d => `${d.label}${d.candidate ? " (candidate)" : ""}`))].join("; ");
  return label || (action.kind === "emit_output" ? `Emit ${scene.machine_logic?.events.find(e => e.event_id === action.event_ref)?.display_name ?? action.event_ref ?? "output"} · unconnected` : "Choose recipient and event");
}

/** The recipient owns the input namespace; output bindings are not inputs. */
export function instanceInputs(scene: SceneDocument, id: string) {
  const shared = scene.machine_logic?.instance_behaviors;
  const instance = shared?.instances.find(i => i.instance_id === id);
  const definition = shared?.behaviors.find(d => d.behavior_id === instance?.behavior_ref);
  const contract = definition?.interface as { inputs: string[] } | undefined;
  const local = definition?.machine_logic as SceneDocument["machine_logic"];
  const outputs = shared?.outgoing?.filter(b => b.instance_ref === id).map(b => b.event_ref) ?? [];
  return (local?.events ?? []).filter(e => contract ? contract.inputs.includes(e.event_id) : !outputs.includes(e.event_id));
}
export function changeEventRecipient(action: StateAction, address: string): StateAction {
  const { machine_ref, instance_ref, ...rest } = action;
  const separator = address.indexOf(":");
  return { ...rest, [address.slice(0, separator) === "instance" ? "instance_ref" : "machine_ref"]: address.slice(separator + 1), event_ref: "" };
}
