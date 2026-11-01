/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import { spriteSheetGrid, assetSheetName } from "../electron/mapSpriteSheet";
import { mapSpriteOptions } from "../src/MapTilePicker";
import type { AssetRecord } from "../src/types";
import type { MapAsset } from "../src/worldAuthoring";

const asset: AssetRecord = { asset_id: "dungeon", display_name: "Dungeon tiles", source_format: "png", source_path: "assets/dungeon.png", asset_type: "masked_1bpp",
  frames: Array.from({ length: 176 }, (_, i) => ({ frame_id: `tile_${i}`, pivot_x: 0, pivot_y: 0, source_rect: { x: i % 11 * 32, y: Math.floor(i / 11) * 32, width: 32, height: 32 } })) };
const map = { asset_id: "map_1", source_path: "assets/studio-maps/map_1/map.json", snapshot: { tilewidth: 32, tileheight: 32, tilesets: [
  { firstgid: 1, tilewidth: 32, tileheight: 32, tilecount: 2, columns: 2, image: "tiles-32.png", imagewidth: 64, imageheight: 32 },
] } } as unknown as MapAsset;
const original = structuredClone(asset);
assert.equal(spriteSheetGrid(asset, 32, 32).tilecount, 176);
const choices = mapSpriteOptions(map, [asset]);
assert.equal(choices[0].label, "Dungeon tiles"); assert.equal(choices[0].reason, undefined);
assert.equal(choices[0].assetId, "dungeon"); assert.equal(choices[0].sheet, undefined, "Assets must be offered before they have been used in this map");
const mismatch = mapSpriteOptions({ ...map, snapshot: { ...map.snapshot, tilewidth: 16, tileheight: 16 } }, [asset]);
assert.match(mismatch[0].reason!, /32 × 32 frames; map cells are 16 × 16/);
const linked = { ...spriteSheetGrid(asset, 32, 32), firstgid: 3, image: "sheet-derived.png", name: assetSheetName(asset.asset_id) };
const after = mapSpriteOptions({ ...map, snapshot: { ...map.snapshot, tilesets: [...map.snapshot.tilesets as any[], linked] } }, [asset]);
assert.equal(after.length, 2, "linked Assets sheet must not appear twice");
assert.equal(after[0].sheet?.firstgid, 3);
assert.throws(() => spriteSheetGrid({ ...asset, frames: [asset.frames[0], asset.frames[0]] }, 32, 32), /complete frame grid/);
assert.deepEqual(asset, original, "selection must preserve Assets conversion and frame records");
console.log("Assets spritesheets: all 176 frames offered, explicit size mismatch, link resolution, no duplicate entries and source preservation passed.");
