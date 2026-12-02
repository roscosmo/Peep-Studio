import type { SceneDocument } from "./types";
import type { MapAsset } from "./worldAuthoring";
export type SceneMapBinding = {
  asset_ref: string; background_layers: number[]; collision_layer: number;
  cell_width: number; cell_height: number; occupancy: unknown[];
  camera: Record<string, unknown>; base_colour?: "white" | "black";
  [key: string]: unknown;
};
export type MapLayerRoles = { background: number; details: number; collision: number };
export function attachMapCommand(scene: SceneDocument, map: MapAsset, roles: MapLayerRoles): { kind: "scene.map.attach"; scene_id: string; map: SceneMapBinding } {
  const ids = [roles.background, roles.details, roles.collision];
  if (new Set(ids).size !== 3 || ids.some(id => !map.snapshot.layers.some(layer => layer.id === id && layer.type === "tilelayer")))
    throw new Error("Choose three different tile layers for Background, Details and Collision.");
  return { kind: "scene.map.attach", scene_id: scene.scene_id, map: {
    ...(scene.world?.map ?? { occupancy: [], camera: { mode: "manual", position: { x: 0, y: 0 }, clamp: true } }),
    asset_ref: map.asset_id, background_layers: [roles.background, roles.details], collision_layer: roles.collision,
    cell_width: map.snapshot.tilewidth, cell_height: map.snapshot.tileheight,
  } };
}
