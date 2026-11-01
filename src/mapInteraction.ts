import type { MapViewport } from "./mapViewModel";
import type { MapAsset } from "./worldAuthoring";
import { mapPoint } from "./mapSetup";

export type MapTool = "select" | "player" | "paint" | "fill" | "erase";

// The pointer delta is in screen pixels; only a completed drag authors a move.
export function mapDragPoint(view: MapViewport, origin: { x: number; y: number }, delta: { x: number; y: number }, map: MapAsset) {
  if (Math.hypot(delta.x, delta.y) < 4) return null;
  return mapPoint({ x: 0, y: 0, zoom: 1 }, { x: origin.x + delta.x / view.zoom, y: origin.y + delta.y / view.zoom }, map);
}
