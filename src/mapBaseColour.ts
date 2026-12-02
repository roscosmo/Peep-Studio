import type { ProjectDocument, SceneDocument, ValidationIssue } from "./types";
import type { MapAsset } from "./worldAuthoring";
export type MapColour = "white" | "black";
export type MapColourIssue = ValidationIssue & { asset_id?: string };
export function mapAttachment(scene?: SceneDocument): Record<string, any> | undefined {
  return (scene as any)?.world?.map ?? scene?.machine_logic?.map_scene;
}
export function effectiveMapColour(map: MapAsset, scene?: SceneDocument): { colour: MapColour; legacy: boolean } {
  const binding = mapAttachment(scene);
  const override = binding?.asset_ref === map.asset_id ? binding.base_colour : undefined;
  return { colour: override === "black" || override === "white" ? override : map.base_colour ?? "white", legacy: override === "white" || override === "black" };
}
export function mapColourAttachments(document: ProjectDocument, assetId: string) {
  return (document.scenes ?? []).flatMap(scene => [
    { binding: (scene as any).world?.map, path: `scenes[${scene.scene_id}].world.map.base_colour` },
    { binding: scene.machine_logic?.map_scene, path: `scenes[${scene.scene_id}].machine_logic.map_scene.base_colour` },
  ].filter(item => item.binding?.asset_ref === assetId).map(item => ({ name: scene.display_name, path: item.path,
    override: item.binding.base_colour as MapColour | undefined })));
}
