import type { MapLayer } from "./mapViewModel";
import type { MapAsset, WorldPositionBinding } from "./worldAuthoring";
import type { SceneDocument, SceneObject } from "./types";
import { localEntities } from "./mapSetup";

export type MapActor = {
  id: number; assetId: string; entityRef: string; label: string; layerId: number; local: boolean;
  x: number; y: number; width: number; height: number; visible: boolean;
  bindings: Array<{ binding: WorldPositionBinding; object: SceneObject | undefined }>;
};

/** Inspection covers every map entity, independently of placement/editing support. */
export function mapActors(map: MapAsset, scene?: SceneDocument): MapActor[] {
  const bound = scene?.machine_logic?.map_scene;
  const attached = bound?.asset_ref === map.asset_id;
  return (map.snapshot.layers as MapLayer[]).filter(layer => layer.type === "objectgroup").flatMap(layer => {
    const imported = (layer.objects ?? []).map(entity => ({ entity, local: false }));
    const local = attached && bound.object_layer === layer.id
      ? localEntities(scene).map(entity => ({ entity: entity as NonNullable<MapLayer["objects"]>[number], local: true })) : [];
    return [...imported, ...local].map(({ entity, local }): MapActor => {
      const entityRef = `object:${entity.id}`;
      const bindings = (scene?.machine_logic?.world_positions ?? [])
        .filter(binding => binding.asset_id === map.asset_id && binding.entity_ref === entityRef)
        .map(binding => ({ binding, object: scene?.objects?.find(object => object.object_id === binding.object_ref) }));
      const label = bindings.map(({ binding, object }) => object?.display_name || binding.object_ref).join(", ")
        || entity.name || `Object ${entity.id}`;
      return { id: entity.id, assetId: map.asset_id, entityRef, label, layerId: layer.id, local, bindings,
        x: entity.x + (local ? 0 : (layer.x ?? 0) * map.snapshot.tilewidth + (layer.offsetx ?? 0)),
        y: entity.y + (local ? 0 : (layer.y ?? 0) * map.snapshot.tileheight + (layer.offsety ?? 0)),
        width: entity.width || map.snapshot.tilewidth, height: entity.height || map.snapshot.tileheight,
        visible: entity.visible !== false };
    });
  });
}
