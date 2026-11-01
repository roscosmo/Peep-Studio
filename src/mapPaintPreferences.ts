import type { TileStamp } from "./nativeMapTools";

export type PaintPreference = { tile: number; sheet?: string; stamp?: TileStamp };
const session = new Map<string, PaintPreference>();
export const paintPreferenceKey = (project: string, map: string) =>
  `peep-studio.map-paint.v1:${JSON.stringify([project.replaceAll("\\", "/").toLowerCase(), map])}`;

export function readPaintPreference(key: string): PaintPreference {
  if (session.has(key)) return session.get(key)!;
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!value || !Number.isInteger(value.tile) || value.tile < 1) return { tile: 2 };
    const s = value.stamp;
    const stamp = s && Number.isInteger(s.width) && Number.isInteger(s.height) && s.width > 0 && s.height > 0 &&
      Array.isArray(s.tiles) && s.tiles.length === s.width * s.height && s.tiles.length <= 16384 &&
      s.tiles[0] === value.tile && s.tiles.every((n: unknown) => Number.isInteger(n) && Number(n) >= 0) ? s : undefined;
    return { tile: value.tile, sheet: typeof value.sheet === "string" ? value.sheet : undefined, stamp };
  } catch { return { tile: 2 }; }
}

export function writePaintPreference(key: string, value: PaintPreference) {
  session.set(key, value);
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Retain it for this session if storage is unavailable. */ }
}
