import type { EditorRouteRail } from "./types";
export function eventLaneRails(x: number, y: number, targetY: number, count: number): EditorRouteRail[] {
  return [{ axis: "x", value: x + 90 }, { axis: "y", value: Math.max(y, targetY) + count * 70 + 40 }, { axis: "x", value: x + 390 }, { axis: "y", value: targetY }];
}
export function eventLaneFractions(points: Array<{ x: number; y: number }>, count: number) {
  const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
  return Array.from({ length: count }, (_, i) => (90 + 45 + i * 70) / length);
}
