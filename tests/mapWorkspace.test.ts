/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapWorkspace, MapLayersInspector } from "../src/MapWorkspace";
import { fitMapViewport, mapActorAnimation, mapActorArtwork, mapTilesets, tileSource, zoomMapAt, mapWheelPixels, type MapLayer } from "../src/mapViewModel";
import { MapActorPreview } from "../src/MapActorPreview";
import type { CompiledAssetFrame } from "../src/types";
import type { ProjectDocument, SceneDocument } from "../src/types";
import type { MapAsset } from "../src/worldAuthoring";
const map = { asset_id: "world", source_path: "map.tmj", edits: [], snapshot: { width: 2, height: 2, tilewidth: 32, tileheight: 32,
  tilesets: [{ firstgid: 1, image: "tiles.png", imagewidth: 64, imageheight: 64, tilewidth: 32, tileheight: 32, columns: 2, tilecount: 4 }],
  layers: [{ id: 1, type: "tilelayer", name: "Background", width: 2, data: [1, 2, 0, 4] },
    { id: 2, type: "objectgroup", name: "Actors", objects: [{ id: 2, name: "Player", x: 32, y: 32 }] },
    { id: 3, type: "tilelayer", name: "Collision", width: 2, data: [1, 0, 0, 0] }] } } as unknown as MapAsset;
const original = structuredClone(map), tilesets = mapTilesets(map);
assert.equal(tileSource(0, tilesets), null);
assert.equal(tileSource(99, tilesets), null);
assert.equal(tileSource(4, tilesets)?.x, 32); assert.equal(tileSource(4, tilesets)?.y, 32);
assert.match(tileSource(0x80000001, tilesets)!.transform, /scale\(-1 1\)/);
assert.match(tileSource(0x20000001, tilesets)!.transform, /matrix\(0 1 1 0/);
const document = { map_assets: [map] } as ProjectDocument;
const scene = { machine_logic: { map_scene: { asset_ref: "world", collision_layer: 3 } } } as unknown as SceneDocument;
const html = renderToStaticMarkup(createElement(MapWorkspace, { document, scene, projectPath: "test.peepproj" }));
for (const name of ["Background", "Actors", "Player", "Blocked cell", "Map zoom", "Grid", "Middle-drag to pan"]) assert(html.includes(name), name);
assert(!html.includes('aria-label="Map layers"')); // No duplicate sidebar on the canvas.
const remembered = { [JSON.stringify(["test.peepproj", "world"])]: { x: -80, y: 150, zoom: 2 } };
const reopen = () => renderToStaticMarkup(createElement(MapWorkspace, { document, scene, projectPath: "test.peepproj", views: remembered }));
assert.match(reopen(), /translate\(-80px, 150px\) scale\(2\)/);
assert.equal(reopen(), reopen()); // A fresh mount restores the same external viewport.
const otherProject = renderToStaticMarkup(createElement(MapWorkspace, { document, scene, projectPath: "other.peepproj", views: remembered }));
assert.match(otherProject, /translate\(24px, 24px\) scale\(1\)/);
const inspector = renderToStaticMarkup(createElement(MapLayersInspector, { layers: map.snapshot.layers as MapLayer[], collisionId: 3, hidden: { 1: true }, onVisibility: () => {} }));
assert(inspector.includes("Collision overlay")); assert(inspector.includes('aria-label="Map layers"'));
const view = { x: -45, y: 70, zoom: 2 }, anchor = { x: 300, y: 210 };
for (const requested of [0.001, 0.5, 4, 100]) {
  const next = zoomMapAt(view, anchor, requested);
  assert(next.zoom >= 0.125 && next.zoom <= 8);
  assert.equal((anchor.x - next.x) / next.zoom, (anchor.x - view.x) / view.zoom);
  assert.equal((anchor.y - next.y) / next.zoom, (anchor.y - view.y) / view.zoom);
}
assert.equal(mapWheelPixels(2, 0, 500), 2);
assert.equal(mapWheelPixels(2, 1, 500), 32);
assert.equal(mapWheelPixels(2, 2, 500), 1000);
for (const [cw, ch, mw, mh] of [[1000, 700, 512, 384], [350, 900, 512, 384], [50, 30, 512, 384], [600, 400, 10000, 10000]]) {
  const fitted = fitMapViewport(cw, ch, mw, mh)!;
  assert(fitted.zoom > 0);
  assert(Math.abs(fitted.x * 2 + mw * fitted.zoom - cw) < 0.00001);
  assert(Math.abs(fitted.y * 2 + mh * fitted.zoom - ch) < 0.00001);
  assert(fitted.x >= Math.min(24, cw / 4, ch / 4) - 0.00001);
  assert(fitted.y >= Math.min(24, cw / 4, ch / 4) - 0.00001);
}
assert.equal(fitMapViewport(0, 500, 512, 384), null);
assert.equal(fitMapViewport(500, 500, 0, 384), null);
const actorDocument = { animations: [{ animation_id: "walk", frame_refs: ["first"] }], compiled_asset_frames: [{ frame_id: "default" }, { frame_id: "first" }] } as ProjectDocument;
const actorScene = { objects: [
  { object_id: "sprite", kind: "sprite", z_order: 2, defaults: { visual_ref: "default" }, animation_ref: "walk" },
  { object_id: "clip", kind: "sprite", z_order: 1, defaults: {}, animation_ref: "walk" },
], machine_logic: { world_positions: [
  { asset_id: "world", entity_ref: "object:2", object_ref: "sprite", offset_x: 3, offset_y: -4 },
  { asset_id: "world", entity_ref: "object:2", object_ref: "clip", offset_x: 0, offset_y: 0 },
] } } as unknown as SceneDocument;
const actorBefore = structuredClone(actorScene);
const artwork = mapActorArtwork(actorDocument, actorScene, "world", 2);
assert.deepEqual(artwork.map(a => a.frame.frame_id), ["first", "default"]);
assert.equal(artwork[1].offsetX, 3); assert.equal(artwork[1].offsetY, -4);
assert.deepEqual(mapActorArtwork(actorDocument, actorScene, "other", 2), []);
assert.deepEqual(mapActorArtwork(actorDocument, actorScene, "world", 3), []);
assert.deepEqual(mapActorArtwork({}, actorScene, "world", 2), []);
assert.deepEqual(actorScene, actorBefore);
const animatedDocument = { ...actorDocument, animations: [{ animation_id: "walk", frame_refs: ["first", "default"], frame_duration_ms: [120, 380], loop_policy: "loop" }] };
const animation = mapActorAnimation(animatedDocument, "walk");
assert.deepEqual(animation?.durations, [120, 380]);
assert.deepEqual(animation?.frames.map(f => f.frame_id), ["first", "default"]);
assert.equal(mapActorAnimation(animatedDocument, "unknown"), null);
assert.equal(mapActorAnimation({ ...animatedDocument, compiled_asset_frames: [] }, "walk"), null);
assert.equal(mapActorAnimation({ ...animatedDocument, animations: [{ ...animatedDocument.animations[0], frame_duration_ms: [0, 380] }] }, "walk"), null);
const spriteHtml = renderToStaticMarkup(createElement(MapActorPreview, { frame: { frame_id: "static" } as CompiledAssetFrame, animation: null }));
assert.match(spriteHtml, /max-width:none/); assert.match(spriteHtml, /max-height:none/);
assert.match(spriteHtml, /width:100%/); assert.match(spriteHtml, /height:100%/);
const actorInspector = renderToStaticMarkup(createElement(MapLayersInspector, { layers: map.snapshot.layers as MapLayer[], collisionId: 3, hidden: {}, onVisibility: () => {}, showArtwork: true, onArtwork: () => {} }));
assert.match(actorInspector, /Show referenced actor artwork/);
assert.deepEqual(map, original);
const missing = renderToStaticMarkup(createElement(MapWorkspace, { document, scene: { machine_logic: { map_scene: { asset_ref: "missing" } } } as unknown as SceneDocument, projectPath: "test.peepproj" }));
assert.match(missing, /Bound map missing is missing/);
console.log("Map workspace: layers, actor markers, collision overlay, atlas offsets/flags and source preservation passed.");
