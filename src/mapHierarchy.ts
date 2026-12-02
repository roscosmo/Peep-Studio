import type { ProjectDocument } from "./types";
import { mapAttachment } from "./mapBaseColour";
import { mapDisplayName } from "./mapDisplayName";
import { attachMapCommand, type MapLayerRoles } from "./sceneMapAttachment";

export const HIERARCHY_MAP_DRAG = "application/x-peep-hierarchy-map";
export function mapSceneIds(document: ProjectDocument, assetId: string): string[] {
  return (document.scenes ?? []).filter(scene => mapAttachment(scene)?.asset_ref === assetId).map(scene => scene.scene_id);
}
export function unattachedMaps(document: ProjectDocument) {
  return (document.map_assets ?? []).filter(map => !mapSceneIds(document, map.asset_id).length);
}
export function readHierarchyMapDrag(text: string, projectPath: string, document: ProjectDocument): string | null {
  try {
    const value = JSON.parse(text);
    return value.project === projectPath && typeof value.asset === "string" && document.map_assets?.some(map => map.asset_id === value.asset) ? value.asset : null;
  } catch { return null; }
}
export function hierarchyMapAttachment(document: ProjectDocument, sceneId: string, assetId: string, roles: MapLayerRoles,
  names: Record<string, string> | undefined, confirm: (message: string) => boolean) {
  const scene = document.scenes?.find(scene => scene.scene_id === sceneId);
  const map = document.map_assets?.find(map => map.asset_id === assetId);
  if (!scene || !map) throw new Error("The Scene or map no longer exists.");
  if (document.project?.authoring_mode !== "incremental_v1" || scene.schema_version !== 2) throw new Error("This Scene uses an older map attachment format.");
  const current = mapAttachment(scene)?.asset_ref;
  if (current === assetId) return null;
  const command = attachMapCommand(scene, map, roles);
  if (current && !confirm(`Replace ${scene.display_name}’s map “${mapDisplayName(current, names)}” with “${mapDisplayName(assetId, names)}”? Both map assets and the Scene’s objects will be kept.`)) return null;
  return command;
}
