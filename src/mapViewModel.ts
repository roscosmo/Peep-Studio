import type { MapAsset } from "./worldAuthoring";
import type { CompiledAssetFrame, ProjectDocument, SceneDocument } from "./types";
import { objectHandle, objectVisuals, placedObjects } from "./independentObjects";
export function mapActorAnimation(document: ProjectDocument, animationId?: string) {
  const clip = document.animations?.find(a => a.animation_id === animationId);
  if (!clip || clip.frame_refs.length < 2 || clip.frame_duration_ms?.length !== clip.frame_refs.length) return null;
  const frames = clip.frame_refs.map(id => document.compiled_asset_frames?.find(f => f.frame_id === id));
  if (frames.some(f => !f) || clip.frame_duration_ms.some(ms => !Number.isFinite(ms) || ms <= 0)) return null;
  return { frames: frames as CompiledAssetFrame[], durations: clip.frame_duration_ms };
}
/** Authored appearance only. Do not evaluate runtime presentation selectors here. */
export function mapActorArtwork(document: ProjectDocument, scene: SceneDocument | undefined, assetId: string, entityId: number) {
  const entity = scene?.world?.map?.asset_ref === assetId ? placedObjects(scene).find(o => objectHandle(o) === entityId) : undefined;
  const bindings = entity ? objectVisuals(entity).map(b => ({ ...b, asset_id: assetId, entity_ref: `object:${entityId}` })) : scene?.machine_logic?.world_positions ?? [];
  return bindings
    .filter(binding => binding.asset_id === assetId && binding.entity_ref === `object:${entityId}`)
    .flatMap(binding => {
      const object = scene?.objects?.find(o => o.object_id === binding.object_ref);
      if (!object || object.kind !== "sprite") return [];
      const frameId = object.defaults.visual_ref ?? document.animations?.find(a => a.animation_id === object.animation_ref)?.frame_refs[0];
      const frame = document.compiled_asset_frames?.find(f => f.frame_id === frameId);
      return frame ? [{ object, frame, offsetX: binding.offset_x, offsetY: binding.offset_y }] : [];
    }).sort((a, b) => a.object.z_order - b.object.z_order);
}
export type MapViewport = { x: number; y: number; zoom: number };
export function fitMapViewport(canvasWidth: number, canvasHeight: number, mapWidth: number, mapHeight: number): MapViewport | null {
  if (![canvasWidth, canvasHeight, mapWidth, mapHeight].every(n => Number.isFinite(n) && n > 0)) return null;
  const margin = Math.min(24, canvasWidth / 4, canvasHeight / 4);
  const zoom = Math.min(8, (canvasWidth - margin * 2) / mapWidth, (canvasHeight - margin * 2) / mapHeight);
  return { x: (canvasWidth - mapWidth * zoom) / 2, y: (canvasHeight - mapHeight * zoom) / 2, zoom };
}
export function zoomMapAt(view: MapViewport, point: { x: number; y: number }, zoom: number): MapViewport {
  const next = Math.min(8, Math.max(0.125, zoom));
  return { x: point.x - (point.x - view.x) * next / view.zoom, y: point.y - (point.y - view.y) * next / view.zoom, zoom: next };
}
export function mapWheelPixels(delta: number, mode: number, height: number) {
  return delta * (mode === 1 ? 16 : mode === 2 ? height : 1);
}
/** Filter reductions/fitted fractional scales; preserve pixels at integer magnification. */
export function mapImageRendering(zoom: number): "pixelated" | "auto" {
  return zoom >= 1 && Number.isInteger(zoom) ? "pixelated" : "auto";
}
/** Positive step magnifies. Small trackpad deltas may not yet constitute a step. */
export function mapWheelZoom(zoom: number, delta: number, step: number): number {
  if (!delta) return zoom;
  if (zoom > 1 || (zoom === 1 && delta < 0)) {
    if (!step) return zoom;
    return Math.max(1, Math.min(8, step > 0 ? Math.floor(zoom) + 1 : Math.ceil(zoom) - 1));
  }
  return Math.max(0.125, Math.min(1, zoom * Math.exp(-delta * 0.0015)));
}
export type MapLayer = { id: number; name?: string; type: string; visible?: boolean; opacity?: number; width?: number; height?: number; x?: number; y?: number; offsetx?: number; offsety?: number; data?: number[]; objects?: Array<{ id: number; name?: string; x: number; y: number; width?: number; height?: number; visible?: boolean }> };
export type MapTileset = { name?: string; firstgid: number; image: string; imagewidth: number; imageheight: number; columns: number; tilecount: number; tilewidth: number; tileheight: number; margin?: number; spacing?: number };
export function mapTilesets(map: MapAsset): MapTileset[] {
  return (Array.isArray(map.snapshot.tilesets) ? map.snapshot.tilesets : []).filter((t): t is MapTileset =>
    !!t && typeof t.image === "string" && t.columns > 0 && t.tilewidth > 0 && t.tileheight > 0).sort((a, b) => a.firstgid - b.firstgid);
}
export function tileSource(raw: number, tilesets: MapTileset[]) {
  const gid = (raw >>> 0) & 0x0fffffff;
  if (!gid) return null;
  const tileset = [...tilesets].reverse().find(t => gid >= t.firstgid && gid < t.firstgid + t.tilecount);
  if (!tileset) return null;
  const index = gid - tileset.firstgid, spacing = tileset.spacing ?? 0, margin = tileset.margin ?? 0;
  // Tiled orthogonal flags: diagonal swap first, then horizontal/vertical flips.
  const h = !!(raw & 0x80000000), v = !!(raw & 0x40000000), d = !!(raw & 0x20000000);
  const transform = `translate(${h ? 1 : 0} ${v ? 1 : 0}) scale(${h ? -1 : 1} ${v ? -1 : 1})${d ? " matrix(0 1 1 0 0 0)" : ""}`;
  const sx = h ? -1 : 1, sy = v ? -1 : 1;
  const matrix = [d ? 0 : sx, d ? sy : 0, d ? sx : 0, d ? 0 : sy, h ? 1 : 0, v ? 1 : 0] as const;
  return { tileset, x: margin + index % tileset.columns * (tileset.tilewidth + spacing), y: margin + Math.floor(index / tileset.columns) * (tileset.tileheight + spacing), transform, matrix };
}
