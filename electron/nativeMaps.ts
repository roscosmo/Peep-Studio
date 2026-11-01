import path from "node:path";
import { mkdir, readFile, realpath, rename, stat, writeFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { deflateSync } from "node:zlib";
import { projectMapSource } from "./mapSource.js";
import { spriteSheetGrid, assetSheetName, type SpriteSheetAsset } from "./mapSpriteSheet.js";

export type NativeMapChange = { kind: "stroke"; layer: number; tile: number; cells: Array<{ x: number; y: number; tile?: number }> }
  | { kind: "resize"; width: number; height: number; tileSize: number };
export type MapSheetImage = { png: Uint8Array; width: number; height: number; name: string };
type Snapshot = { type: string; width: number; height: number; tilewidth: number; tileheight: number;
  tilesets: any[]; layers: any[]; [key: string]: any };
const sourcePath = (id: string) => `assets/studio-maps/${id}/map.json`;
export const isNativeMap = (map: any) => !!map && /^[a-z][a-z0-9_]{0,63}$/.test(map.asset_id) && map.source_path === sourcePath(map.asset_id);
export async function useNativeMapSprite(root: string, map: any, asset: SpriteSheetAsset) {
  if (!isNativeMap(map)) throw new Error("Select a map created in Studio.");
  const grid = spriteSheetGrid(asset, map.snapshot.tilewidth, map.snapshot.tileheight);
  const source = await projectMapSource(root, path.resolve(root, asset.source_path!));
  const filename = path.resolve(root, source);
  if ((await stat(filename)).size > 16 * 1024 * 1024) throw new Error("Spritesheet exceeds 16 MiB.");
  const bytes = await readFile(filename);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    || bytes.readUInt32BE(16) !== grid.imagewidth || bytes.readUInt32BE(20) !== grid.imageheight)
    throw new Error("The spritesheet's saved PNG dimensions do not match its frame grid.");
  const name = assetSheetName(asset.asset_id);
  const existing = map.snapshot.tilesets.find((t: any) => t.name === name);
  if (existing && (existing.tilecount !== grid.tilecount || existing.columns !== grid.columns))
    throw new Error("This spritesheet's frame grid changed after painting. Its existing tile references have been preserved.");
  if (!existing && map.snapshot.tilesets.length >= 128) throw new Error("This map already has the maximum 128 tilesets.");
  const image = await storeMapSheetImage(root, map.asset_id, bytes);
  if (existing?.image === image) return map;
  const snapshot = structuredClone(map.snapshot);
  const tileset = { ...grid, name, image, firstgid: existing?.firstgid ?? Math.max(...snapshot.tilesets.map((t: any) => t.firstgid + t.tilecount)) };
  if (existing) snapshot.tilesets = snapshot.tilesets.map((t: any) => t.name === name ? tileset : t);
  else snapshot.tilesets.push(tileset);
  return { ...map, snapshot };
}
async function storeMapSheetImage(root: string, id: string, bytes: Buffer) {
  const image = `sheet-${createHash("sha256").update(bytes).digest("hex")}.png`;
  const filename = path.join(await managedDirectory(root, id), image);
  try { await writeFile(filename, bytes, { flag: "wx" }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    if (!(await readFile(filename)).equals(bytes)) throw new Error("Stored spritesheet differs from its source identity.");
  }
  return image;
}
const integer = (value: unknown, lo: number, hi: number) => typeof value === "number" && Number.isInteger(value) && value >= lo && value <= hi;

export function blankNativeMap(width = 16, height = 12, tileSize = 32): Snapshot {
  if (!integer(width, 1, 128) || !integer(height, 1, 128) || !integer(tileSize, 1, 256)) throw new Error("Use 1–128 columns/rows and a tile size of 1–256 pixels.");
  return { type: "map", orientation: "orthogonal", renderorder: "right-down", infinite: false, width, height, tilewidth: tileSize, tileheight: tileSize,
    tilesets: [{ firstgid: 1, tilewidth: tileSize, tileheight: tileSize, tilecount: 2, columns: 2, image: `tiles-${tileSize}.png`, imagewidth: tileSize * 2, imageheight: tileSize }],
    layers: [
      ...["Background 1", "Background 2", "Collision"].map((name, index) => ({ id: index + 1, name, type: "tilelayer", visible: true, width, height, data: Array(width * height).fill(0) })),
      { id: 4, name: "Actors", type: "objectgroup", visible: true, objects: [] },
    ] };
}
export function editNativeMap(source: Snapshot, change: NativeMapChange): Snapshot {
  const next = structuredClone(source);
  if (change.kind === "stroke") {
    const layer = next.layers.find(l => l.id === change.layer && l.type === "tilelayer");
    const validTile = integer(change.tile, 0, 0x0fffffff) && (change.tile === 0
      || next.tilesets.some(t => change.tile >= t.firstgid && change.tile < t.firstgid + t.tilecount));
    if (!layer || ![1, 2, 3].includes(change.layer) || !validTile
      || (change.layer === 3 && ![0, 2].includes(change.tile)) || !Array.isArray(change.cells) || change.cells.length > 16384)
      throw new Error("Choose a paintable map layer and a valid brush.");
    for (const cell of change.cells) {
      if (!integer(cell.x, 0, source.width - 1) || !integer(cell.y, 0, source.height - 1)) throw new Error("Paint cells must be inside the map.");
      const tile = cell.tile ?? change.tile;
      if (!integer(tile, 0, 0x0fffffff) || (tile !== 0 && !next.tilesets.some(t => tile >= t.firstgid && tile < t.firstgid + t.tilecount))
        || (change.layer === 3 && ![0, 2].includes(tile))) throw new Error("The stamp contains a tile that is not valid for this layer.");
      layer.data[cell.y * source.width + cell.x] = tile;
    }
  } else if (change.kind === "resize") {
    const resized = blankNativeMap(change.width, change.height, change.tileSize);
    if (change.tileSize !== source.tilewidth && source.tilesets.length > 1)
      throw new Error("This map's spritesheets use its current cell size. Columns and rows can change without changing the tile grid.");
    for (const layer of next.layers.filter(l => l.type === "tilelayer")) {
      if (layer.data.some((tile: number, index: number) => tile && (index % source.width >= change.width || Math.floor(index / source.width) >= change.height)))
        throw new Error("That size would remove painted cells. Erase those cells first.");
      const data = Array(change.width * change.height).fill(0);
      for (let y = 0; y < Math.min(source.height, change.height); y++) for (let x = 0; x < Math.min(source.width, change.width); x++) data[y * change.width + x] = layer.data[y * source.width + x];
      Object.assign(layer, { width: change.width, height: change.height, data });
    }
    Object.assign(next, { width: change.width, height: change.height, tilewidth: change.tileSize, tileheight: change.tileSize,
      tilesets: change.tileSize === source.tilewidth ? next.tilesets : resized.tilesets });
  } else throw new Error("Unknown native map edit.");
  return next;
}

// Immutable project-local source images keep undo/redo valid even after another
// sheet is imported. Only the map's public source references enter the history.
export async function addNativeMapSheet(root: string, map: any, image: MapSheetImage) {
  if (!isNativeMap(map)) throw new Error("Select a map created in Studio.");
  const bytes = Buffer.from(image.png), width = image.width, height = image.height;
  if (bytes.length < 33 || bytes.length > 16 * 1024 * 1024
    || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    || !integer(width, 1, 4096) || !integer(height, 1, 4096)
    || bytes.readUInt32BE(16) !== width || bytes.readUInt32BE(20) !== height)
    throw new Error("Choose a PNG spritesheet up to 4096 × 4096 pixels and 16 MiB.");
  const snapshot: Snapshot = structuredClone(map.snapshot);
  const tw = snapshot.tilewidth, th = snapshot.tileheight;
  if (width % tw || height % th) throw new Error(`The spritesheet must contain whole ${tw} × ${th} pixel tiles, with no margins or spacing.`);
  const imageName = `sheet-${createHash("sha256").update(bytes).digest("hex")}.png`;
  if (snapshot.tilesets.some(t => t.image === imageName)) return map;
  if (snapshot.tilesets.length >= 128) throw new Error("This map already has the maximum 128 tilesets.");
  const firstgid = Math.max(...snapshot.tilesets.map(t => t.firstgid + t.tilecount));
  snapshot.tilesets.push({ name: String(image.name).slice(0, 256), firstgid, tilewidth: tw, tileheight: th,
    tilecount: width / tw * (height / th), columns: width / tw, image: imageName, imagewidth: width, imageheight: height });
  const directory = await managedDirectory(root, map.asset_id);
  const filename = path.join(directory, imageName);
  try { await writeFile(filename, bytes, { flag: "wx" }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    if (!(await readFile(filename)).equals(bytes)) throw new Error("Stored spritesheet differs from its source identity.");
  }
  return { ...map, snapshot };
}

// Two ordinary 1-bit-style paint tiles. PNG is source artwork, not a game engine.
function chunk(kind: string, bytes: Buffer) {
  const data = Buffer.concat([Buffer.from(kind), bytes]); let crc = 0xffffffff;
  for (const byte of data) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); }
  const size = Buffer.alloc(4), tail = Buffer.alloc(4); size.writeUInt32BE(bytes.length); tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, data, tail]);
}
export function nativeTilesPng(size: number) {
  if (!integer(size, 1, 256)) throw new Error("Invalid tile size.");
  const width = size * 2, header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 6;
  const pixels = Buffer.alloc((width * 4 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < width; x++) { const at = y * (width * 4 + 1) + 1 + x * 4; pixels[at] = pixels[at + 1] = pixels[at + 2] = x < size ? 255 : 0; pixels[at + 3] = 255; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(pixels)), chunk("IEND", Buffer.alloc(0))]);
}
async function managedDirectory(root: string, id: string) {
  if (!/^[a-z][a-z0-9_]{0,63}$/.test(id)) throw new Error("Invalid native map identity.");
  const base = await realpath(root);
  let directory = base;
  for (const part of ["assets", "studio-maps", id]) {
    directory = path.join(directory, part); await mkdir(directory, { recursive: true });
    const resolved = await realpath(directory), relative = path.relative(base, resolved);
    if (path.isAbsolute(relative) || relative === ".." || relative.startsWith(`..${path.sep}`)) throw new Error("Native map directory is outside the project.");
  }
  return directory;
}
export async function writeNativeMap(root: string, map: any) {
  if (!isNativeMap(map)) throw new Error("Only Studio-created map sources can be edited here.");
  const directory = await managedDirectory(root, map.asset_id);
  const size = map.snapshot.tilewidth;
  const image = path.join(directory, `tiles-${size}.png`);
  try { await writeFile(image, nativeTilesPng(size), { flag: "wx" }); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
  const filename = path.join(directory, "map.json"), text = JSON.stringify(map.snapshot);
  try { if (await readFile(filename, "utf8") === text) return; } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  const temporary = path.join(directory, `${randomUUID()}.tmp`);
  await writeFile(temporary, text, { flag: "wx" }); await rename(temporary, filename);
}
export async function prepareNativeMap(root: string, document: any) {
  const ids = new Set([...(document.map_assets ?? []), ...(document.assets ?? []), ...(document.audio_assets ?? [])].map(a => a.asset_id));
  for (let i = 1; i <= 1000; i++) {
    const id = `map_${i}`;
    if (ids.has(id)) continue;
    try { await stat(path.join(root, sourcePath(id))); continue; } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    const map = { asset_id: id, import_version: 1, source_path: sourcePath(id), snapshot: blankNativeMap(), edits: [] };
    await writeNativeMap(root, map); return map;
  }
  throw new Error("No available native map identity.");
}
export async function syncNativeMaps(root: string, document: any) {
  for (const map of document?.map_assets ?? []) if (isNativeMap(map)) await writeNativeMap(root, map);
}
