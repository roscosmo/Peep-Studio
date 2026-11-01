import type { SceneDocument, StateAction } from "./types";

export function entityLabel(scene: SceneDocument, entity: string) {
  const binding = scene.machine_logic?.world_positions?.find(p => p.entity_ref === entity);
  return scene.objects?.find(o => o.object_id === binding?.object_ref)?.display_name || binding?.object_ref || entity || "Choose actor";
}
export function destinationLabel(scene: SceneDocument, id: string) {
  const d = scene.machine_logic?.destinations?.find(d => d.destination_id === id);
  if (!d) return id || "Choose destination";
  return `${entityLabel(scene, d.entity_ref)} · ${d.cell.kind === "cell" ? `cell (${d.cell.x}, ${d.cell.y})` : d.cell.direction === "facing" ? "one cell forward" : `one cell ${d.cell.direction}`}`;
}
export function spatialDescription(scene: SceneDocument, action: StateAction | Record<string, unknown>): string | null {
  if (action.kind === "facing.set") {
    if (action.property_ref) return `Face Self ${String(action.direction || "(choose direction)")}`;
    const ref = scene.machine_logic?.world_references?.find(r => r.reference_id === action.reference_ref);
    const target = ref?.target as { owner_id?: string } | undefined;
    return `Face ${entityLabel(scene, target?.owner_id ?? "")} ${String(action.direction || "(choose direction)")}`;
  }
  if (action.kind === "interact_ahead") return `Interact ahead of ${entityLabel(scene, String(action.entity_ref ?? ""))}`;
  if (String(action.kind).startsWith("destination.")) {
    const d = scene.machine_logic?.destinations?.find(d => d.destination_id === action.destination_ref);
    const actor = entityLabel(scene, d?.entity_ref ?? "");
    if (action.kind === "destination.move") return `Move ${actor} to the checked cell`;
    const cell = d?.cell.kind === "cell" ? `to cell (${d.cell.x}, ${d.cell.y})` : d?.cell.direction === "facing" ? "one cell forward" : `one cell ${d?.cell.direction ?? "(unset)"}`;
    return action.kind === "destination.clear" ? `Can ${actor} move ${cell}?` : `Is ${actor}'s destination blocked?`;
  }
  return null;
}
export const spatialActionNames: Record<string, string> = { "facing.set": "Set facing", "destination.move": "Move to checked cell", interact_ahead: "Interact ahead" };
