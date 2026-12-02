import type { SceneDocument, StateAction } from "./types";
import { eventContext, instanceLabel } from "./eventRouting";

function spatialDestination(scene: SceneDocument, id: unknown) {
  const context = eventContext(scene);
  const definition = context?.scene.machine_logic?.instance_behaviors?.behaviors.find(d => d.behavior_id === context.scope);
  const local = definition?.destinations as NonNullable<SceneDocument["machine_logic"]>["destinations"];
  return scene.machine_logic?.destinations?.find(d => d.destination_id === id) ?? local?.find(d => d.destination_id === id);
}
function spatialActor(scene: SceneDocument, entity?: string) {
  const context = eventContext(scene);
  return context ? context.instanceId ? instanceLabel(context.scene, context.instanceId) : "Self" : entityLabel(scene, entity ?? "");
}

export function entityLabel(scene: SceneDocument, entity: string) {
  const binding = scene.machine_logic?.world_positions?.find(p => p.entity_ref === entity);
  return scene.objects?.find(o => o.object_id === binding?.object_ref)?.display_name || binding?.object_ref || entity || "Choose object";
}
export function destinationLabel(scene: SceneDocument, id: string) {
  const d = spatialDestination(scene, id);
  if (!d) return id || "Choose destination";
  return `${spatialActor(scene, d.entity_ref)} · ${d.cell.kind === "cell" ? `cell (${d.cell.x}, ${d.cell.y})` : d.cell.direction === "facing" ? "one cell forward" : `one cell ${d.cell.direction}`}`;
}
export function spatialDescription(scene: SceneDocument, action: StateAction | Record<string, unknown>): string | null {
  if (action.kind === "facing.set") {
    if (action.property_ref) return `Face ${eventContext(scene) ? spatialActor(scene) : "Self"} ${String(action.direction || "(choose direction)")}`;
    const ref = scene.machine_logic?.world_references?.find(r => r.reference_id === action.reference_ref);
    const target = ref?.target as { owner_id?: string } | undefined;
    return `Face ${entityLabel(scene, target?.owner_id ?? "")} ${String(action.direction || "(choose direction)")}`;
  }
  if (action.kind === "interact_ahead") return `Interact ahead of ${entityLabel(scene, String(action.entity_ref ?? ""))}`;
  if (String(action.kind).startsWith("destination.")) {
    const d = spatialDestination(scene, action.destination_ref);
    const actor = spatialActor(scene, d?.entity_ref);
    if (action.kind === "destination.move") return `Move ${actor} to the checked cell`;
    const cell = d?.cell.kind === "cell" ? `to cell (${d.cell.x}, ${d.cell.y})` : d?.cell.direction === "facing" ? "one cell forward" : `one cell ${d?.cell.direction ?? "(unset)"}`;
    return action.kind === "destination.clear" ? `Can ${actor} move ${cell}?` : `Is ${actor}'s destination blocked?`;
  }
  return null;
}
export const spatialActionNames: Record<string, string> = { "facing.set": "Set facing", "destination.move": "Move to checked cell", interact_ahead: "Interact ahead" };
