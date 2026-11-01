import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { paintPreferenceKey } from "../src/mapPaintPreferences";

const storage = new Map<string, string>();
function freshSession() {
  const exports: any = {};
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, "../src/mapPaintPreferences.js"), "utf8"), {
    exports, localStorage: { getItem: (key: string) => storage.get(key), setItem: (key: string, value: string) => storage.set(key, value) },
  });
  return exports;
}
const key = paintPreferenceKey("C:\\Projects\\Dungeon", "map_1");
assert.equal(key, paintPreferenceKey("c:/projects/dungeon", "map_1"));
const brush = { tile: 4, sheet: "asset:terrain", stamp: { width: 2, height: 2, tiles: [4, 5, 8, 9] } };
freshSession().writePaintPreference(key, brush);
assert.deepEqual(JSON.parse(JSON.stringify(freshSession().readPaintPreference(key))), brush, "sheet and group survive a fresh renderer session");
assert.equal(freshSession().readPaintPreference(paintPreferenceKey("other", "map_1")).tile, 2);
assert.equal(freshSession().readPaintPreference(paintPreferenceKey("c:/projects/dungeon", "map_2")).tile, 2);
storage.set(key, "broken JSON"); assert.equal(freshSession().readPaintPreference(key).tile, 2);
storage.set(key, JSON.stringify({ ...brush, stamp: { width: 2, height: 2, tiles: [4] } }));
assert.equal(freshSession().readPaintPreference(key).stamp, undefined);
console.log("Map paint preferences: project/map isolation, reopen, group restoration and corrupt preference recovery passed.");
