import type { ProjectDocument, SceneDocument } from "./types";
import type { MapAsset } from "./worldAuthoring";
import type { MapLayer } from "./mapViewModel";

export type PlacedObject = {
  entity_id: string; local_id: number; display_name: string; position: { x: number; y: number };
  visual_ref: string | null; position_writer: string | null; properties: unknown[];
  visual_bindings?: Array<{ object_ref: string; offset_x: number; offset_y: number }>;
};
// A view layer, never written into the shared map asset. Negative handles avoid imported object IDs.
export const SCENE_OBJECT_LAYER = -1;
export const placedObjects = (scene?: SceneDocument | null): PlacedObject[] => (scene?.world?.entities ?? []) as PlacedObject[];
export const objectHandle = (object: PlacedObject) => -object.local_id;
export function objectVisuals(object: PlacedObject) {
  return [...(object.visual_ref ? [{ object_ref: object.visual_ref, offset_x: 0, offset_y: 0 }] : []), ...(object.visual_bindings ?? [])];
}
export function sceneObjectLayer(map: MapAsset, scene?: SceneDocument): MapLayer | null {
  if (scene?.world?.map?.asset_ref !== map.asset_id) return null;
  return { id: SCENE_OBJECT_LAYER, type: "objectgroup", name: "Objects", objects: placedObjects(scene).map(object => {
    const visual = scene.objects?.find(v => v.object_id === object.visual_ref);
    return { id: objectHandle(object), name: object.display_name, x: object.position.x * map.snapshot.tilewidth,
      y: object.position.y * map.snapshot.tileheight, width: visual?.width ?? map.snapshot.tilewidth, height: visual?.height ?? map.snapshot.tileheight };
  }) };
}
function nextId(stem: string, ids: string[]) { let n = 1; while (ids.includes(`${stem}_${n}`)) n++; return `${stem}_${n}`; }
export function placeObjectCommand(scene: SceneDocument, map: MapAsset, pixel: { x: number; y: number }) {
  if (scene.world?.map?.asset_ref !== map.asset_id) throw new Error("Select this map beneath its Scene before placing objects.");
  const position = { x: Math.floor(pixel.x / map.snapshot.tilewidth), y: Math.floor(pixel.y / map.snapshot.tileheight) };
  if (position.x < 0 || position.y < 0 || position.x >= map.snapshot.width || position.y >= map.snapshot.height) throw new Error("Place the object inside the map.");
  const entity_id = nextId("object", placedObjects(scene).map(o => o.entity_id));
  return { kind: "scene.entity.add", scene_id: scene.scene_id, entity_id, display_name: `Object ${entity_id.slice(7)}`, position };
}
export function editObjectCommand(scene: SceneDocument, id: string, changes: Record<string, unknown>) {
  if (!placedObjects(scene).some(o => o.entity_id === id)) throw new Error("This object no longer exists.");
  return { kind: "scene.entity.set", scene_id: scene.scene_id, entity_id: id, changes };
}
export function objectControllerCommand(scene: SceneDocument, id: string, machineId: string) {
  if (machineId && !scene.machine_logic?.machines.some(machine => machine.machine_id === machineId))
    throw new Error("Choose an existing machine in this Scene.");
  return editObjectCommand(scene, id, { position_writer: machineId || null });
}
export function moveObjectCommands(scene: SceneDocument, map: MapAsset, moves: Array<{ id: number; x: number; y: number }>) {
  return moves.map(move => {
    const object = placedObjects(scene).find(o => objectHandle(o) === move.id);
    if (!object) throw new Error("This object no longer exists.");
    return editObjectCommand(scene, object.entity_id, { position: { x: Math.round(move.x / map.snapshot.tilewidth), y: Math.round(move.y / map.snapshot.tileheight) } });
  });
}
export function removeObjectCommands(scene: SceneDocument, ids: number[]) {
  return ids.map(id => {
    const object = placedObjects(scene).find(o => objectHandle(o) === id);
    if (!object) throw new Error("This object no longer exists.");
    return { kind: "scene.entity.remove", scene_id: scene.scene_id, entity_id: object.entity_id };
  });
}
export function objectArtworkCommands(document: ProjectDocument, scene: SceneDocument, object: PlacedObject, artwork: string): Record<string, unknown>[] {
  if (object.visual_bindings?.length) throw new Error("This object has multiple graphics. Edit those bindings through its Scene presentation tools.");
  if (!artwork) return [editObjectCommand(scene, object.entity_id, { visual_ref: null })];
  if (artwork.startsWith("object:")) {
    const id = artwork.slice(7);
    if (!scene.objects?.some(o => o.object_id === id && o.kind === "sprite")) throw new Error("Choose an existing Scene sprite.");
    return [editObjectCommand(scene, object.entity_id, { visual_ref: id })];
  }
  const animation = artwork.startsWith("animation:") ? document.animations?.find(a => a.animation_id === artwork.slice(10)) : undefined;
  const frame = document.compiled_asset_frames?.find(f => f.frame_id === (animation?.frame_refs[0] ?? (artwork.startsWith("frame:") ? artwork.slice(6) : "")));
  if (!frame) throw new Error("Choose imported artwork from Assets.");
  const visual = scene.objects?.find(o => o.object_id === object.visual_ref);
  if (visual && (visual.width !== frame.width || visual.height !== frame.height)) throw new Error("This sprite has a different size. Choose or create a separate Scene sprite and bind it here.");
  const id = visual?.object_id ?? nextId("object_art", (scene.objects ?? []).map(o => o.object_id));
  const common = { scene_id: scene.scene_id, object_id: id };
  const commands: Record<string, unknown>[] = visual ? [{ kind: "object.set_defaults", ...common, properties: { visual_ref: frame.frame_id } }]
    : [{ kind: "object.add", scene_id: scene.scene_id, object: { object_id: id, display_name: `${object.display_name} artwork`, kind: "sprite",
      width: frame.width, height: frame.height, layer: "SCENE", z_order: 0, defaults: { x: 0, y: 0, visible: true, visual_ref: frame.frame_id } } }];
  if (animation) commands.push({ kind: "object.bind_animation", ...common, animation_ref: animation.animation_id });
  else if (visual?.animation_ref) commands.push({ kind: "object.clear_animation", ...common });
  commands.push(editObjectCommand(scene, object.entity_id, { visual_ref: id }));
  return commands;
}
