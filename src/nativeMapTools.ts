import type { MapAsset } from "./worldAuthoring";
import type { MapTileset } from "./mapViewModel";
export const editableNativeMap = (map: MapAsset | undefined) => !!map && map.source_path === `assets/studio-maps/${map.asset_id}/map.json`;
export type Cell = { x: number; y: number };
export type PaintCell = Cell & { tile?: number };
export type TileStamp = { width: number; height: number; tiles: number[] };

/** Four-connected fill, evaluated against the original layer. One result is one edit. */
export function fillCells(data: number[], width: number, height: number, at: Cell, tile: number, stamp?: TileStamp): PaintCell[] {
  if (at.x < 0 || at.y < 0 || at.x >= width || at.y >= height || data.length !== width * height) return [];
  const start = at.y * width + at.x, target = data[start];
  if (!stamp && target === tile) return [];
  const visited = new Uint8Array(data.length), queue = [start], result: PaintCell[] = [];
  visited[start] = 1;
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head], x = index % width, y = Math.floor(index / width);
    const replacement = stamp ? stamp.tiles[((y - at.y) % stamp.height + stamp.height) % stamp.height * stamp.width +
      ((x - at.x) % stamp.width + stamp.width) % stamp.width] : tile;
    if ((!stamp || replacement !== 0) && replacement !== target) result.push({ x, y, tile: replacement });
    const visit = (next: number) => { if (!visited[next] && data[next] === target) { visited[next] = 1; queue.push(next); } };
    if (x > 0) visit(index - 1);
    if (x + 1 < width) visit(index + 1);
    if (y > 0) visit(index - width);
    if (y + 1 < height) visit(index + width);
  }
  return result;
}

export function selectTileStamp(sheet: MapTileset, start: number, end: number): TileStamp {
  const a = start - sheet.firstgid, b = end - sheet.firstgid;
  const left = Math.min(a % sheet.columns, b % sheet.columns), right = Math.max(a % sheet.columns, b % sheet.columns);
  const top = Math.min(Math.floor(a / sheet.columns), Math.floor(b / sheet.columns)), bottom = Math.max(Math.floor(a / sheet.columns), Math.floor(b / sheet.columns));
  const width = right - left + 1, height = bottom - top + 1;
  return { width, height, tiles: Array.from({ length: width * height }, (_, n) => {
    const index = (top + Math.floor(n / width)) * sheet.columns + left + n % width;
    return index < sheet.tilecount ? sheet.firstgid + index : 0;
  }) };
}

export function stampCells(stamp: TileStamp, at: Cell, width: number, height: number): PaintCell[] {
  return stamp.tiles.flatMap((tile, n) => {
    const x = at.x + n % stamp.width, y = at.y + Math.floor(n / stamp.width);
    return tile && x >= 0 && y >= 0 && x < width && y < height ? [{ x, y, tile }] : [];
  });
}

/** Repeat whole stamps on a grid anchored to the first press, without overlap. */
export function stampGridCell(cell: Cell, origin: Cell, stamp: TileStamp): Cell {
  return { x: Math.floor((cell.x - origin.x) / stamp.width), y: Math.floor((cell.y - origin.y) / stamp.height) };
}
// Fill gaps between pointer samples, so a quick stroke is still continuous.
export function cellsBetween(a: Cell, b: Cell): Cell[] {
  const count = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  return Array.from({ length: count + 1 }, (_, n) => ({ x: Math.round(a.x + (b.x - a.x) * (count ? n / count : 0)), y: Math.round(a.y + (b.y - a.y) * (count ? n / count : 0)) }));
}
