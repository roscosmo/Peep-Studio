import type { ProjectDocument, SceneDocument, ServiceHello, SceneCapabilities } from "./types";

export type ImportedProperty = { name: string; type: "bool" | "int" | "string"; value: boolean | number | string };
export type ImportedOwner = { id: number; name?: string; type?: string; x?: number; y?: number; properties?: ImportedProperty[]; objects?: ImportedOwner[] };
export type MapAsset = { asset_id: string; import_version: number; source_path: string; source_kind?: "native";
  base_colour?: "white" | "black";
  snapshot: { width: number; height: number; tilewidth: number; tileheight: number; properties?: ImportedProperty[]; layers: ImportedOwner[]; [key: string]: unknown };
  edits: Array<{ owner_id: string; property_id: string; value: boolean | number | string }> };
export type WorldPositionBinding = { object_ref: string; asset_id: string; entity_ref: string; offset_x: number; offset_y: number };
export type AuthoringCapability = { host_editing: boolean; host_preview: boolean; export: boolean; runtime: boolean; commands: string[]; status: string; [key: string]: unknown };
export type WorldCapability = AuthoringCapability & { position_bindings?: AuthoringCapability & { object_kind: string; field: string }; visual_selectors?: AuthoringCapability };
export type TiledCapability = { status: string; commands: string[]; preview: boolean; preview_requires?: string; runtime_encoded: boolean; persisted: boolean; undo_redo: boolean; source: string; properties: string[] };
export type WorldInventory = { status: string; resource_analysis: string; scenes: Array<{ scene_id: string; preview_ready: boolean; export_ready: boolean; blocking_code: string; message: string; [key: string]: unknown }> };

export function mapOwners(map: MapAsset): Array<{ id: string; name: string; properties: ImportedProperty[]; object?: ImportedOwner }> {
  return [{ id: "map", name: "Map", properties: map.snapshot.properties ?? [] }, ...map.snapshot.layers.flatMap(layer => [
    { id: `layer:${layer.id}`, name: layer.name || `Layer ${layer.id}`, properties: layer.properties ?? [] },
    ...(layer.objects ?? []).map(object => ({ id: `object:${object.id}`, name: object.name || `Object ${object.id}`, properties: object.properties ?? [], object })),
  ])];
}
export function mapCommandSupported(service: ServiceHello | null, command: string) {
  return service?.operations.includes("project.apply_commands") === true && (service.tiled_import?.commands.includes(command) === true
    || service.authoring_foundation?.commands.includes(command) === true);
}
export function canBindWorldPosition(service: ServiceHello | null, capability?: SceneCapabilities) {
  return service?.operations.includes("project.apply_commands") === true
    && [service.scene_machines?.world_properties?.position_bindings, capability?.world_properties?.position_bindings].every(cap =>
      cap?.host_editing === true && cap.commands.includes("scene.machines.set") && cap.field === "machine_logic.world_positions" && cap.object_kind === "sprite");
}
export function setWorldPosition(scene: SceneDocument, objectId: string, binding: WorldPositionBinding | null) {
  if (!scene.machine_logic) throw new Error("World positioning requires a machine Scene.");
  if (binding && binding.object_ref !== objectId) throw new Error("Position binding targets another object.");
  const positions = (scene.machine_logic.world_positions ?? []).filter(item => item.object_ref !== objectId);
  return { kind: "scene.machines.set", scene_id: scene.scene_id, machine_logic: { ...scene.machine_logic, world_positions: [...positions, ...(binding ? [binding] : [])] } };
}
export function worldReadiness(document: ProjectDocument | null | undefined, service: ServiceHello | null, operation: "preview" | "export") {
  const issues: string[] = [];
  if (operation === "preview" && document?.map_assets?.length && service?.tiled_import?.preview === true
    && service.tiled_import.preview_requires === "all_scenes_have_map_scene_bindings") {
    for (const scene of document.scenes ?? []) if (!scene.machine_logic?.map_scene)
      issues.push(`${scene.display_name}: MAP_PREVIEW_PROFILE — map preview requires map Scene bindings in every Scene.`);
  }
  if (document?.map_assets?.length && (operation === "preview" ? service?.tiled_import?.preview !== true : service?.tiled_import?.runtime_encoded !== true))
    issues.push("Imported maps are editable, but public map preview/export is not available.");
  for (const scene of document?.scenes ?? []) {
    const logic = scene.machine_logic;
    if (scene.menu_component && (operation === "preview" ? service?.menu_component?.preview_adapter?.host_preview !== true : service?.menu_component?.export !== true))
      issues.push(`${scene.display_name}: Menu component ${operation} is unavailable in this backend.`);
    if (logic?.execution_scopes && (operation === "preview"
      ? service?.scene_machines?.execution_scopes?.preview_adapter?.host_preview !== true
      : service?.scene_machines?.execution_scopes?.export !== true))
      issues.push(`${scene.display_name}: gameplay/menu ${operation} is unavailable in this backend.`);
    if (logic?.map_scene && (operation === "preview" ? service?.scene_machines?.map_scene?.host_preview !== true : service?.scene_machines?.map_scene?.export !== true))
      issues.push(`${scene.display_name}: map Scene ${operation} is unavailable.`);
    if ((logic?.world_references?.length || logic?.world_positions?.length) && (operation === "preview" ? service?.scene_machines?.world_properties?.host_preview !== true : service?.scene_machines?.world_properties?.export !== true))
      issues.push(`${scene.display_name}: world properties and positions are authoring-only.`);
    if (logic?.instance_behaviors && (operation === "preview" ? service?.scene_machines?.instance_behaviors?.host_preview !== true : service?.scene_machines?.instance_behaviors?.export !== true))
      issues.push(`${scene.display_name}: shared instance behaviors are authoring-only.`);
  }
  return issues;
}
