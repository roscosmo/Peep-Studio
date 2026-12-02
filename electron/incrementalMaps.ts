import path from "node:path";
import { readFile, stat } from "node:fs/promises";
import { projectMapSource } from "./mapSource.js";
import { spriteSheetGrid, assetSheetName } from "./mapSpriteSheet.js";

export type MapDimensions = { width: number; height: number; tileWidth: number; tileHeight: number; baseColour?: "white" | "black" };

// Only compose public asset commands. No Scene, layout draft, or source-file writes.
export async function incrementalMapCommands(root: string, document: any, operation: string, params: any, update?: any) {
  if (operation === "studio.map.create") {
    const size: MapDimensions = params.dimensions ?? { width: 32, height: 24, tileWidth: 16, tileHeight: 16 };
    const ids = new Set([...(document.map_assets ?? []), ...(document.assets ?? [])].map((m: any) => m.asset_id));
    let n = 1; while (ids.has(`map_${n}`)) n++;
    return [{ kind: "map.create", asset_id: `map_${n}`, width: size.width, height: size.height,
      tile_width: size.tileWidth, tile_height: size.tileHeight, ...(size.baseColour ? { base_colour: size.baseColour } : {}) }];
  }
  const map = document.map_assets?.find((m: any) => m.asset_id === params.asset_id);
  if (!map) throw new Error("Choose a map asset.");
  if (operation === "studio.map.edit") {
    const change = params.change;
    if (change?.kind === "resize") {
      if (update?.command !== "map.update") throw new Error("Map resizing requires API115. Restart the updated backend.");
      if (map.source_kind !== "native") throw new Error("Only native map assets can be resized.");
      const { width, height } = change, source = map.snapshot;
      if (change.tileSize !== source.tilewidth) throw new Error("Tile pixel dimensions cannot be changed.");
      if (![width, height].every(n => Number.isInteger(n) && n >= update.dimensions_min && n <= update.dimensions_max))
        throw new Error(`Columns and rows must be between ${update.dimensions_min} and ${update.dimensions_max}.`);
      const tileLayers = source.layers.filter((l: any) => l.type === "tilelayer");
      if (width * height * tileLayers.length > update.max_combined_cells) throw new Error("This size exceeds the map's combined tile-layer cell limit.");
      const layers = tileLayers.map((layer: any) => {
        if (layer.data.some((tile: number, i: number) => tile !== 0 && (i % source.width >= width || Math.floor(i / source.width) >= height)))
          throw new Error("Cannot shrink across painted artwork or collision cells. Erase those cells first.");
        const data = Array(width * height).fill(0);
        for (let y = 0; y < Math.min(height, source.height); y++)
          for (let x = 0; x < Math.min(width, source.width); x++) data[y * width + x] = layer.data[y * source.width + x];
        return { layer_id: layer.id, data };
      });
      const commands = [{ kind: "map.update", asset_id: map.asset_id, width, height, layers }];
      // Reserve space for the sidecar protocol, operation and request-id envelope.
      if (Buffer.byteLength(JSON.stringify({ project_revision: params.project_revision, commands }), "utf8") + 256 > update.max_request_bytes)
        throw new Error("This resize exceeds the backend's request-size limit. Choose smaller dimensions.");
      return commands;
    }
    if (change?.kind !== "stroke") throw new Error("The backend does not yet expose map resizing. Choose dimensions when creating a map.");
    return [{ kind: "map.paint", asset_id: map.asset_id, layer_id: change.layer,
      cells: change.cells.map((cell: any) => ({ x: cell.x, y: cell.y, tile: cell.tile ?? change.tile })) }];
  }
  if (operation !== "studio.map.use_asset") throw new Error("Choose an imported spritesheet from Assets.");
  const sprite = document.assets?.find((a: any) => a.asset_id === params.sprite_asset_id);
  if (!sprite) throw new Error("Choose a spritesheet from this project's Assets.");
  const grid = spriteSheetGrid(sprite, map.snapshot.tilewidth, map.snapshot.tileheight);
  const source = await projectMapSource(root, path.resolve(root, sprite.source_path));
  const filename = path.resolve(root, source);
  if ((await stat(filename)).size > 16 * 1024 * 1024) throw new Error("Spritesheet exceeds 16 MiB.");
  const bytes = await readFile(filename);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    || bytes.readUInt32BE(16) !== grid.imagewidth || bytes.readUInt32BE(20) !== grid.imageheight)
    throw new Error("The spritesheet's PNG dimensions do not match its frame grid.");
  const tilesets = structuredClone(map.snapshot.tilesets);
  const name = assetSheetName(sprite.asset_id), existing = tilesets.find((t: any) => t.name === name);
  if (existing && (existing.tilecount !== grid.tilecount || existing.columns !== grid.columns))
    throw new Error("The spritesheet grid changed. Existing painted references have been preserved.");
  const image = path.relative(path.resolve(root, path.dirname(map.source_path)), filename).split(path.sep).join("/");
  const sheet = { ...grid, name, image, firstgid: existing?.firstgid ?? Math.max(1, ...tilesets.map((t: any) => t.firstgid + t.tilecount)) };
  return [{ kind: "map.tilesets.set", asset_id: map.asset_id,
    tilesets: existing ? tilesets.map((t: any) => t.name === name ? sheet : t) : [...tilesets, sheet] }];
}
