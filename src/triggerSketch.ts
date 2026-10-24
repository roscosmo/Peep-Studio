import type { SceneLayout, TriggerSketch, LayoutPoint } from "../electron/studioLayout";
import type { SceneDocument } from "./types";

export const triggerNames = { event: "Event", "time.scene_elapsed": "Scene timer", "time.state_entry_elapsed": "State-entry timer", "time.local_schedule": "Calendar" };
export function currentTrigger(scene: SceneDocument, id: string, draft: TriggerSketch): TriggerSketch {
  if (draft.pending) return draft;
  const event = scene.machine_logic?.events.find(event => event.event_id === id);
  const binding = scene.event_bindings?.find(binding => binding.binding_id === id);
  return draft.kind === "event" ? { ...draft, name: event?.display_name ?? draft.name }
    : { ...draft, configuration: binding?.configuration ?? draft.configuration, machine: scene.machine_logic?.timer_receivers[id] ?? undefined };
}
export function addTriggerSketch(layout: SceneLayout, kind: TriggerSketch["kind"], point: LayoutPoint) {
  const id = `trigger_${crypto.randomUUID().replaceAll("-", "")}`;
  return { id, layout: { ...layout, nodes: { ...layout.nodes, [`trigger:${id}`]: point }, triggers: {
    ...layout.triggers, [id]: { kind, name: "", configuration: {}, pending: true } as TriggerSketch,
  } } };
}
export function triggerCommands(scene: SceneDocument, id: string, draft: TriggerSketch): Record<string, unknown>[] {
  const logic = scene.machine_logic;
  if (!logic) throw new Error("Create a machine first.");
  if (!draft.name.trim()) throw new Error(`Name this ${triggerNames[draft.kind].toLowerCase()}.`);
  if (draft.kind === "event") return [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: {
    ...logic, events: [...logic.events.filter(event => event.event_id !== id), { event_id: id, display_name: draft.name.trim() }],
  } }];
  if (!logic.machines.some(machine => machine.machine_id === draft.machine)) throw new Error("Choose the receiving machine.");
  const config = draft.configuration;
  if (!config.mode) throw new Error("Choose the schedule or recurrence.");
  const field = draft.kind === "time.local_schedule" ? "time_of_day_seconds" : "delay_ms";
  if (typeof config[field] !== "number" || !Number.isFinite(config[field])) throw new Error(draft.kind === "time.local_schedule" ? "Set the local time." : "Set the timer duration.");
  if (draft.kind === "time.scene_elapsed" && !config.start_policy) throw new Error("Choose when the timer starts.");
  return [{ kind: scene.event_bindings?.some(binding => binding.binding_id === id) ? "event_binding.update" : "event_binding.add", scene_id: scene.scene_id,
    event_binding: { binding_id: id, event_type: draft.kind, configuration: config } },
    { kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...logic, timer_receivers: { ...logic.timer_receivers, [id]: draft.machine } } }];
}
