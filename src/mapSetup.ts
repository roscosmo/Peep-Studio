import type { ProjectDocument, SceneDocument, SceneMachineLogic, SceneCapabilities, ServiceHello } from "./types";
import type { MapAsset } from "./worldAuthoring";
import type { MapLayer, MapViewport } from "./mapViewModel";
import { createMachineCommands, nextAuthoringId, isMachineStarter } from "./machineAuthoring";
import { supportsObjectCommand } from "./sceneCapabilities";

export type MapSetup = { asset: string; backgrounds: [number, number]; collision: number; objects: number };
export type PlayerSetup = { objectId: string; entityId: number; name: string; artwork: string; owner: string;
  x: number | null; y: number | null; facing: number; follow: boolean; objectType?: "player" | "custom"; typeRef?: string };
export type WorldSetup = { map: MapSetup; player?: PlayerSetup; objects?: Record<string, PlayerSetup>; deleted?: string[] };
/** Upgrade the old single-placement buffer without treating its implicit owner as author intent. */
export function mapObjectDrafts(value: WorldSetup): Record<string, PlayerSetup> {
  return { ...(value.player ? { [value.player.objectId]: { ...value.player, owner: value.player.owner === "new" ? "" : value.player.owner } } : {}), ...value.objects };
}
export type LocalEntity = { id: number; name: string; x: number; y: number; width: number; height: number;
  properties: Array<{ name: string; type: string; value: unknown }> };
export const localEntities = (scene?: SceneDocument) => (scene?.machine_logic?.map_scene?.local_entities ?? []) as LocalEntity[];
export function mapSetup(scene: SceneDocument): MapSetup {
  const map = scene.machine_logic?.map_scene;
  return { asset: String(map?.asset_ref ?? ""), backgrounds: (map?.background_layers ?? [0, 0]) as [number, number],
    collision: Number(map?.collision_layer ?? 0), objects: Number(map?.object_layer ?? 0) };
}
export function canSetUpMap(service: ServiceHello | null, cap?: SceneCapabilities) {
  return service?.scene_machines?.map_scene?.host_editing === true && cap?.scene_machines?.map_scene?.host_editing === true
    && supportsObjectCommand(service, cap, "scene.machines.set");
}
export function supportsWorldSetupCommand(service: ServiceHello | null, cap: SceneCapabilities | undefined, kind: string) {
  return kind === "project.variables.enable"
    ? service?.operations.includes("project.apply_commands") === true && service.scoped_variables?.host_editing === true && service.scoped_variables.commands.includes(kind)
    : supportsObjectCommand(service, cap, kind);
}
export function newPlayer(scene: SceneDocument, map: MapAsset): PlayerSetup {
  const ids = [...localEntities(scene).map(e => e.id), ...map.snapshot.layers.flatMap(l => l.objects?.map(o => o.id) ?? [])];
  let entityId = 1; while (ids.includes(entityId)) entityId++;
  return { objectId: nextAuthoringId("player", scene.objects?.map(o => o.object_id) ?? []), entityId,
    name: "Player", artwork: "", owner: "", x: null, y: null, facing: 3, follow: false };
}
export function newMapObject(scene: SceneDocument, map: MapAsset, type: "player" | "custom"): PlayerSetup {
  const placement = newPlayer(scene, map);
  return type === "player" ? placement : { ...placement, objectType: "custom", name: "New object", owner: "",
    objectId: nextAuthoringId("object", scene.objects?.map(o => o.object_id) ?? []) };
}
export function placedPlayer(scene: SceneDocument, id: string): PlayerSetup | undefined {
  const binding = scene.machine_logic?.world_positions?.find(b => b.object_ref === id);
  const entity = localEntities(scene).find(e => `object:${e.id}` === binding?.entity_ref);
  const object = scene.objects?.find(o => o.object_id === id && o.kind === "sprite");
  const ref = scene.machine_logic?.world_references?.find(r => (r.target as { owner_id?: string })?.owner_id === binding?.entity_ref && r.semantic === "facing");
  const positionRef = scene.machine_logic?.world_references?.find(r => (r.target as { owner_id?: string })?.owner_id === binding?.entity_ref && (r.target as { field?: string })?.field === "entity_x");
  if (!entity || !object || (!ref && !positionRef)) return;
  const camera = scene.machine_logic?.map_scene?.camera as { mode?: string; target_ref?: string } | undefined;
  return { objectId: id, entityId: entity.id, name: entity.name, artwork: object.animation_ref ? `animation:${object.animation_ref}` : `frame:${object.defaults.visual_ref ?? ""}`,
    ...(!ref ? { objectType: "custom" as const } : {}),
    owner: String(((ref ?? positionRef)!.writer as { id?: string })?.id ?? ""), x: entity.x, y: entity.y,
    facing: Number(entity.properties.find(p => p.name === (ref?.target as { property_id?: string } | undefined)?.property_id)?.value ?? 3),
    follow: camera?.mode === "follow" && camera.target_ref === binding?.entity_ref };
}

// Delete the placed actor and its own spatial bindings in one public transaction.
// Machines and gameplay definitions remain authored; the backend diagnoses remaining
// references rather than Studio silently removing the logic that uses this actor.
export function deletePlacedPlayerCommands(scene: SceneDocument, objectId: string | string[]): Record<string, unknown>[] {
  if (Array.isArray(objectId)) {
    let working = structuredClone(scene);
    const deletions: Record<string, unknown>[] = [];
    for (const id of new Set(objectId)) {
      const commands = deletePlacedPlayerCommands(working, id);
      working = { ...working, machine_logic: commands[0].machine_logic as SceneDocument["machine_logic"], objects: working.objects?.filter(o => o.object_id !== id) };
      deletions.push(commands[1]);
    }
    return deletions.length ? [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: working.machine_logic }, ...deletions] : [];
  }
  const player = placedPlayer(scene, objectId);
  if (!player || !scene.machine_logic?.map_scene) throw new Error("Select a locally placed object to delete.");
  const logic = structuredClone(scene.machine_logic), map = logic.map_scene!;
  const entityRef = `object:${player.entityId}`, assetId = map.asset_ref;
  if (logic.world_positions?.some(b => b.asset_id === assetId && b.entity_ref === entityRef && b.object_ref !== objectId))
    throw new Error("Another object uses this object's map entity. Remove that binding before deleting the object.");
  map.local_entities = localEntities(scene).filter(e => e.id !== player.entityId);
  map.occupancy = (map.occupancy as Array<{ entity_ref: string }> ?? []).filter(entry => entry.entity_ref !== entityRef);
  logic.world_positions = (logic.world_positions ?? []).filter(binding => binding.object_ref !== objectId);
  logic.world_references = (logic.world_references ?? []).filter(reference => {
    const target = reference.target as { asset_id?: string; owner_id?: string } | undefined;
    return target?.asset_id !== assetId || target?.owner_id !== entityRef;
  });
  const camera = map.camera as { mode?: string; target_ref?: string; clamp?: boolean } | undefined;
  if (camera?.mode === "follow" && camera.target_ref === entityRef)
    map.camera = { mode: "manual", position: { x: player.x, y: player.y }, clamp: camera.clamp ?? true };
  for (const scope of Object.values(logic.execution_scopes ?? {})) {
    if (scope && typeof scope === "object" && "objects" in scope && Array.isArray(scope.objects))
      scope.objects = scope.objects.filter((id: string) => id !== objectId);
  }
  return [{ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: logic },
    { kind: "object.delete", scene_id: scene.scene_id, object_id: objectId }];
}
export function mapPoint(view: MapViewport, point: { x: number; y: number }, map: MapAsset) {
  const x = (point.x - view.x) / view.zoom, y = (point.y - view.y) / view.zoom;
  if (x < 0 || y < 0 || x >= map.snapshot.width * map.snapshot.tilewidth || y >= map.snapshot.height * map.snapshot.tileheight) return null;
  return { x: Math.floor(x / map.snapshot.tilewidth) * map.snapshot.tilewidth, y: Math.floor(y / map.snapshot.tileheight) * map.snapshot.tileheight };
}

// Compose public records only. Validation/execution remain in PeepOS. Incomplete
// values are retained in Studio's draft; no artwork, target or route is invented.
export function validateMapAttachment(document: ProjectDocument, scene: SceneDocument, value: MapSetup) {
  const map = document.map_assets?.find(m => m.asset_id === value.asset);
  if (!map) throw new Error("Choose the map to attach to this Scene.");
  const layers = map.snapshot.layers as MapLayer[];
  const { backgrounds, collision, objects } = value;
  if (new Set([...backgrounds, collision, objects]).size !== 4
    || ![...backgrounds, collision].every(id => layers.some(l => l.id === id && l.type === "tilelayer"))
    || !layers.some(l => l.id === objects && l.type === "objectgroup"))
    throw new Error("Choose two different background layers, a collision layer and an object layer.");
  const previous = scene.machine_logic?.map_scene;
  if (previous?.asset_ref && previous.asset_ref !== map.asset_id && ((previous.occupancy as unknown[])?.length || scene.machine_logic?.world_positions?.length))
    throw new Error("This Scene already has objects bound to its map. Keep that map or use a new Scene; object bindings have been preserved.");
  return map;
}

export function worldSetupCommands(document: ProjectDocument, scene: SceneDocument, value: WorldSetup) {
  const map = validateMapAttachment(document, scene, value.map);
  const { backgrounds, collision, objects } = value.map;
  const previous = scene.machine_logic?.map_scene;
  let logic = structuredClone(scene.machine_logic);
  const commands: Record<string, unknown>[] = [];
  const player = value.player;
  let owner = player?.owner;
  if (player && owner === "new" && scene.objects?.some(o => o.object_id === player.objectId)) owner = placedPlayer(scene, player.objectId)?.owner;
  if (!logic && !player) return [];
  if (player && owner === "new") {
    const created = createMachineCommands(scene, document, player.name.trim() || "Player", { x: 40, y: 40 }, scene.machine_logic?.execution_scopes ? "gameplay" : undefined);
    commands.push(...created.commands);
    logic = structuredClone(created.commands.find(c => c.kind === "scene.machines.set")!.machine_logic as SceneMachineLogic);
    owner = created.machineId;
  }
  if (!logic) throw new Error(isMachineStarter(scene) ? "Choose a controlling machine." : "Add this map to a new Scene; existing non-machine logic is preserved.");
  logic.map_scene = { ...previous, version: 1, asset_ref: map.asset_id, background_layers: backgrounds,
    collision_layer: collision, object_layer: objects, cell_width: map.snapshot.tilewidth, cell_height: map.snapshot.tileheight,
    occupancy: previous?.occupancy ?? [], ...(!previous?.camera && !previous?.initial_camera ? { camera: { mode: "manual", position: { x: 0, y: 0 }, clamp: true } } : {}) };
  if (player) {
    const { objectId, entityId, name, x, y, facing } = player;
    if (!name.trim()) throw new Error("Give the object a name.");
    if (x === null || y === null || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0
      || x >= map.snapshot.width * map.snapshot.tilewidth || y >= map.snapshot.height * map.snapshot.tileheight)
      throw new Error("Click a cell on the map to place the object, or enter a position inside the map.");
    if (!logic.machines.some(m => m.machine_id === owner)) throw new Error("Choose the machine that controls the object.");
    const existing = scene.objects?.find(o => o.object_id === objectId);
    const entityRef = `object:${entityId}`;
    const entities = structuredClone(localEntities(scene));
    const entity = entities.find(e => e.id === entityId);
    if (existing && !placedPlayer(scene, objectId)) throw new Error("This object is not a locally placed object. Its existing bindings have been preserved.");
    if (!existing && (entity || map.snapshot.layers.some(l => l.objects?.some(o => o.id === entityId)))) throw new Error("That map object ID is already in use. Start a new object placement.");
    const clip = player.artwork.startsWith("animation:") ? document.animations?.find(a => a.animation_id === player.artwork.slice(10)) : undefined;
    const frame = document.compiled_asset_frames?.find(f => f.frame_id === (clip?.frame_refs[0] ?? (player.artwork.startsWith("frame:") ? player.artwork.slice(6) : "")));
    if (!frame && !existing) throw new Error("Choose object artwork. Import a sprite or animation in Assets if needed.");
    if (!existing) commands.push({ kind: "object.add", scene_id: scene.scene_id, object: { object_id: objectId, display_name: name.trim(), kind: "sprite",
      width: frame!.width, height: frame!.height, layer: "SCENE", z_order: 0, defaults: { x: 0, y: 0, visible: true, visual_ref: frame!.frame_id },
      ...(clip ? { animation_ref: clip.animation_id } : {}) } });
    const refs = logic.world_references ?? [];
    const oldFacing = refs.find(r => (r.target as { owner_id?: string })?.owner_id === entityRef && r.semantic === "facing");
    if (existing && player.objectType === "custom" && oldFacing) {
      logic.world_references = refs.filter(r => r !== oldFacing);
      logic.map_scene.occupancy = (logic.map_scene.occupancy as Array<{ entity_ref: string }>).filter(o => o.entity_ref !== entityRef);
    } else if (existing && player.objectType !== "custom" && !oldFacing) {
      const xRef = refs.find(r => (r.target as { owner_id?: string; field?: string }).owner_id === entityRef && (r.target as {field?: string}).field === "entity_x");
      const yRef = refs.find(r => (r.target as { owner_id?: string; field?: string }).owner_id === entityRef && (r.target as {field?: string}).field === "entity_y");
      if (!xRef || !yRef) throw new Error("This object's position bindings need attention before changing its type.");
      logic.world_references = [...refs, { reference_id: nextAuthoringId(`${objectId}_facing`, refs.map(r => String(r.reference_id))),
        target: { asset_id: map.asset_id, owner_id: entityRef, field: "property", property_id: "Facing", value_type: "int32" }, writer: { kind: "machine", id: owner }, semantic: "facing" }];
      logic.map_scene.occupancy = [...(logic.map_scene.occupancy as Array<{ entity_ref: string }>).filter(o => o.entity_ref !== entityRef), { entity_ref: entityRef, x_ref: xRef.reference_id, y_ref: yRef.reference_id }];
    }
    const facingProperty = String((oldFacing?.target as { property_id?: string } | undefined)?.property_id ?? "Facing");
    const updated = { ...(entity ?? { id: entityId, width: map.snapshot.tilewidth, height: map.snapshot.tileheight, properties: [] }), name: name.trim(), x, y,
      properties: player.objectType === "custom" ? entity?.properties ?? [] : [...(entity?.properties ?? []).filter(p => p.name !== facingProperty), { name: facingProperty, type: "int", value: facing }] };
    logic.map_scene.local_entities = entity ? entities.map(e => e.id === entityId ? updated : e) : [...entities, updated];
    if (!existing) {
      const makeRef = (suffix: string, field: string) => {
        const reference_id = nextAuthoringId(`${objectId}_${suffix}`, refs.map(r => String(r.reference_id)));
        refs.push({ reference_id, target: { asset_id: map.asset_id, owner_id: entityRef, field, value_type: "int32", ...(suffix === "facing" ? { property_id: facingProperty } : {}) },
          writer: { kind: "machine", id: owner }, ...(suffix === "facing" ? { semantic: "facing" } : {}) });
        return reference_id;
      };
      const x_ref = makeRef("x", "entity_x"), y_ref = makeRef("y", "entity_y");
      if (player.objectType !== "custom") makeRef("facing", "property");
      logic.world_references = refs;
      logic.world_positions = [...(logic.world_positions ?? []), { object_ref: objectId, asset_id: map.asset_id, entity_ref: entityRef, offset_x: 0, offset_y: 0 }];
      if (player.objectType !== "custom") logic.map_scene.occupancy = [...(logic.map_scene.occupancy as unknown[]), { entity_ref: entityRef, x_ref, y_ref }];
      if (logic.execution_scopes) logic.execution_scopes.gameplay.objects.push(objectId);
    }
    const camera = logic.map_scene.camera as { mode?: string; target_ref?: string; offset?: unknown } | undefined;
    if (player.follow) {
      delete logic.map_scene.initial_camera;
      logic.map_scene.camera = camera?.mode === "follow" && camera.target_ref === entityRef ? camera
        : { mode: "follow", target_ref: entityRef, offset: { x: 0, y: 0 }, clamp: true };
    } else if (camera?.mode === "follow" && camera.target_ref === entityRef) {
      logic.map_scene.camera = { mode: "manual", position: { x, y }, clamp: true };
    }
  }
  commands.push({ kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: logic });
  return commands;
}
