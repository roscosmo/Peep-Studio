// Shared by the inspector and native-map transactions; no file or runtime access.
export type SpriteSheetAsset = { asset_id: string; display_name?: string; source_path?: string; source_format: string; scale?: number;
  frames: Array<{ source_rect?: { x: number; y: number; width: number; height: number } }> };
// Tileset names are ordinary source metadata, not runtime instructions.
export const assetSheetName = (id: string) => `studio.asset:${id}`;
export function spriteSheetGrid(asset: SpriteSheetAsset, tilewidth: number, tileheight: number) {
  if (asset.source_format !== "png" || !asset.source_path) throw new Error("Requires PNG source artwork");
  if (asset.scale !== undefined && asset.scale !== 1) throw new Error("Requires unscaled source frames");
  const rects = asset.frames.map(f => f.source_rect);
  if (!rects.length || rects.some(r => !r)) throw new Error("Requires a regular frame grid");
  const cells = new Set<string>(); let width = 0, height = 0;
  for (const r of rects) {
    if (!r || r.width !== tilewidth || r.height !== tileheight) throw new Error(`${r?.width ?? "?"} × ${r?.height ?? "?"} frames; map cells are ${tilewidth} × ${tileheight}`);
    if (![r.x, r.y, r.width, r.height].every(Number.isSafeInteger) || r.x < 0 || r.y < 0 || r.x % tilewidth || r.y % tileheight)
      throw new Error("Requires a regular frame grid without spacing");
    cells.add(`${r.x}:${r.y}`); width = Math.max(width, r.x + r.width); height = Math.max(height, r.y + r.height);
  }
  if (cells.size !== rects.length || cells.size !== width / tilewidth * (height / tileheight)) throw new Error("Requires a complete frame grid");
  return { tilewidth, tileheight, columns: width / tilewidth, tilecount: cells.size, imagewidth: width, imageheight: height };
}
