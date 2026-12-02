import type { ProjectDocument, SceneDocument } from "./types";
import { localEntities, type WorldSetup } from "./mapSetup";

/** Design-time projection only. Never submit this Scene to the backend. */
export function mapObjectPresentation(scene: SceneDocument, document: ProjectDocument, value: WorldSetup): SceneDocument {
  const result = structuredClone(scene);
  const logic = result.machine_logic ??= { model: "scene_machines_v1", seed: 1, machines: [], events: [], routes: [], input_receivers: {}, timer_receivers: {} };
  logic.map_scene = { ...logic.map_scene, asset_ref: value.map.asset, collision_layer: value.map.collision, object_layer: value.map.objects };
  const deleted = new Set(value.deleted ?? []);
  const removedEntities = new Set((logic.world_positions ?? []).filter(b => deleted.has(b.object_ref)).map(b => b.entity_ref));
  result.objects = result.objects?.filter(o => !deleted.has(o.object_id));
  logic.map_scene.local_entities = localEntities(result).filter(e => !removedEntities.has(`object:${e.id}`));
  logic.world_positions = logic.world_positions?.filter(b => !deleted.has(b.object_ref));
  for (const item of Object.values(value.objects ?? {})) {
    if (item.x === null || item.y === null) continue;
    const animation = item.artwork.startsWith("animation:") ? document.animations?.find(a => a.animation_id === item.artwork.slice(10)) : undefined;
    const frameId = animation?.frame_refs[0] ?? item.artwork.replace(/^frame:/, "");
    const frame = document.compiled_asset_frames?.find(f => f.frame_id === frameId);
    const map = document.map_assets?.find(m => m.asset_id === value.map.asset);
    const entityRef = `object:${item.entityId}`;
    const entities = localEntities(result).filter(e => e.id !== item.entityId);
    logic.map_scene.local_entities = [...entities, { id: item.entityId, name: item.name, x: item.x, y: item.y,
      width: frame?.width ?? map?.snapshot.tilewidth ?? 32, height: frame?.height ?? map?.snapshot.tileheight ?? 32, properties: [] }];
    result.objects = [...(result.objects ?? []).filter(o => o.object_id !== item.objectId), { object_id: item.objectId, display_name: item.name, kind: "sprite", layer: "SCENE", z_order: 0,
      width: frame?.width ?? 32, height: frame?.height ?? 32, defaults: { x: 0, y: 0, visible: true, visual_ref: frameId }, ...(animation ? { animation_ref: animation.animation_id } : {}) }];
    logic.world_positions = [...(logic.world_positions ?? []).filter(b => b.object_ref !== item.objectId), { object_ref: item.objectId, asset_id: value.map.asset, entity_ref: entityRef, offset_x: 0, offset_y: 0 }];
  }
  return result;
}
