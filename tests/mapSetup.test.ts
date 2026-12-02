/// <reference path="../src/env.d.ts" />
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mapPoint, newPlayer, newMapObject, placedPlayer, worldSetupCommands, deletePlacedPlayerCommands, type WorldSetup } from "../src/mapSetup";
import { MapWorkspace } from "../src/MapWorkspace";
import { MapCreationPalette } from "../src/MapCreationPalette";
import { mapDragPoint } from "../src/mapInteraction";
import { parseStudioLayout } from "../electron/studioLayout";
import type { MapAsset } from "../src/worldAuthoring";
import type { ProjectDocument, SceneDocument, SceneMachineLogic } from "../src/types";

const map = { asset_id: "world", import_version: 1, source_path: "map.tmj", edits: [], snapshot: {
  width: 10, height: 8, tilewidth: 32, tileheight: 16, layers: [
    { id: 1, name: "Ground", type: "tilelayer", data: [] }, { id: 2, name: "Detail", type: "tilelayer", data: [] },
    { id: 3, name: "Collision", type: "tilelayer", data: [] },
    { id: 4, type: "objectgroup", objects: [{ id: 1, name: "Imported", x: 0, y: 0 }] },
  ],
} } as MapAsset;
assert.deepEqual(mapPoint({ x: -40, y: 50, zoom: 2 }, { x: 93, y: 117 }, map), { x: 64, y: 32 });
assert.equal(mapPoint({ x: 30, y: 20, zoom: .5 }, { x: 29, y: 40 }, map), null);
assert.equal(mapPoint({ x: 0, y: 0, zoom: 2 }, { x: 640, y: 0 }, map), null);
assert.deepEqual(mapPoint({ x: 0, y: 0, zoom: .25 }, { x: 79.9, y: 31.9 }, map), { x: 288, y: 112 });
const viewport = { x: -120, y: 54, zoom: 2 }, origin = { x: 64, y: 32 };
assert.equal(mapDragPoint(viewport, origin, { x: 2, y: 2 }, map), null, "selecting must not author a move");
assert.deepEqual(mapDragPoint(viewport, origin, { x: 65, y: 34 }, map), { x: 96, y: 48 }, "drag uses screen delta, zoom and the map grid");
assert.equal(mapDragPoint(viewport, origin, { x: -500, y: 0 }, map), null, "dropping beyond map bounds must not commit");
const palette = createElement(MapCreationPalette, { mapIcon: "/maps.png", disabled: false, canPlacePlayer: true, tool: "select",
  onTool: () => {} });
const emptyCanvas = renderToStaticMarkup(createElement(MapWorkspace, { document: {}, projectPath: "empty", palette }));
assert.match(emptyCanvas, /aria-label="Map authoring tools"/, "empty canvas must expose the palette before a map exists");
assert(!emptyCanvas.includes('aria-label="Attach map"'));
assert(!emptyCanvas.includes('aria-label="Map tiles / spritesheets"'));
assert.match(emptyCanvas, /aria-label="Paint tile"/);
assert.match(emptyCanvas, /aria-label="Select \/ move" class="active" aria-pressed="true"/);
assert.match(emptyCanvas, /aria-label="Objects palette tool"/);
assert.doesNotMatch(emptyCanvas, /map-object-chooser|aria-expanded/);
assert(!emptyCanvas.includes("Move on map"));
const blank: SceneDocument = { schema_version: 2, scene_id: "main", display_name: "Main", scene_type: "state_machine", entry_state: "start",
  states: [{ state_id: "start", display_name: "Start", object_overrides: [] }], objects: [] };
const document = { map_assets: [map], scenes: [blank], compiled_asset_frames: [{ frame_id: "art", width: 32, height: 32 }] } as ProjectDocument;
const value: WorldSetup = { map: { asset: "world", backgrounds: [1, 2], collision: 3, objects: 4 },
  player: { ...newPlayer(blank, map), owner: "new", x: 64, y: 32, artwork: "frame:art", follow: true } };
assert.equal(newPlayer(blank, map).owner, "", "placing a Player never implicitly requests a machine");
assert.equal(value.player!.entityId, 2, "local IDs must avoid imported entities");
const before = structuredClone([document, value]);
const commands = worldSetupCommands(document, blank, value);
const created: SceneDocument = { ...blank, objects: [commands.find(c => c.kind === "object.add")!.object as NonNullable<SceneDocument["objects"]>[number]],
  machine_logic: commands.at(-1)!.machine_logic as SceneMachineLogic };
assert.deepEqual([document, value], before, "composition must not mutate accepted data or drafts");
assert.equal(created.machine_logic!.machines.length, 1);
assert.deepEqual(created.machine_logic!.routes, []); assert.deepEqual(created.machine_logic!.input_receivers, {});
assert.equal(created.objects![0].height, 32, "artwork keeps its native size, independently of grid height");
assert.equal(newPlayer(created, map).entityId, 3);
// Existing runtime logic and camera options must survive a placement edit.
const logic = created.machine_logic!;
logic.routes = [{ route_id: "kept", response: { entry: "stop", nodes: [{ node_id: "stop", kind: "return" }] } }] as unknown as SceneMachineLogic["routes"];
logic.map_scene!.camera = { mode: "follow", target_ref: "object:2", offset: { x: 9, y: -7 }, clamp: false };
logic.map_scene!.visibility = { world: true, layers: [] };
const existing = placedPlayer(created, value.player!.objectId)!;
const changed = worldSetupCommands(document, created, { map: value.map, player: { ...existing, x: 96, facing: 1 } });
assert.equal(changed.length, 1, "a move must not duplicate objects, refs or machines");
const moved = changed[0].machine_logic as SceneMachineLogic;
assert.deepEqual(moved.routes, logic.routes);
assert.deepEqual(moved.map_scene!.camera, logic.map_scene!.camera);
assert.deepEqual(moved.world_references, logic.world_references);
assert.deepEqual(moved.world_positions, logic.world_positions);
assert.deepEqual(moved.map_scene!.occupancy, logic.map_scene!.occupancy);
assert.equal((moved.map_scene!.local_entities as Array<{x: number}>)[0].x, 96);
assert.deepEqual(worldSetupCommands(document, blank, { map: value.map }), [], "terrain attachment must not invent a Player or a machine");
assert.throws(() => worldSetupCommands(document, blank, { ...value, player: { ...value.player!, artwork: "" } }), /artwork/);
assert.throws(() => worldSetupCommands(document, blank, { ...value, map: { ...value.map, collision: 1 } }), /different background/);
assert.throws(() => worldSetupCommands(document, blank, { ...value, player: { ...value.player!, entityId: 1 } }), /already in use/);
const html = renderToStaticMarkup(createElement(MapWorkspace, { document, scene: created, projectPath: "test", assetId: "world" }));
assert.match(html, /Player · object:2 · 64, 32/);
assert.match(html, /fill="transparent"/, "artwork needs a hit surface for selecting the Player");
assert.match(html, /width="32" height="32" pointer-events="none"/, "local actor artwork must use native object dimensions");
console.log("Map setup: transformed placement, boundaries, entity IDs, local actor rendering and source preservation passed.");
const preserved = structuredClone(created);
const deletion = deletePlacedPlayerCommands(created, value.player!.objectId);
assert.deepEqual(deletePlacedPlayerCommands(created, [value.player!.objectId, value.player!.objectId]), deletion, "group deletion is one transaction and deduplicates selected objects");
const deletedLogic = deletion[0].machine_logic as SceneMachineLogic;
assert.deepEqual(created, preserved, "deletion must not mutate source before backend acceptance");
assert.deepEqual(deletedLogic.machines, created.machine_logic!.machines);
assert.deepEqual(deletedLogic.routes, created.machine_logic!.routes);
assert.deepEqual(deletedLogic.world_positions, []);
assert.deepEqual(deletedLogic.world_references, []);
assert.deepEqual(deletedLogic.map_scene!.local_entities, []);
assert.deepEqual(deletedLogic.map_scene!.occupancy, []);
assert.deepEqual(deletedLogic.map_scene!.camera, { mode: "manual", position: { x: 64, y: 32 }, clamp: false });
const sharedEntity = structuredClone(created);
sharedEntity.machine_logic!.world_positions!.push({ ...sharedEntity.machine_logic!.world_positions![0], object_ref: "another_object" });
assert.throws(() => deletePlacedPlayerCommands(sharedEntity, value.player!.objectId), /Another object/);
console.log("Player deletion preserves other logic, prevents shared-entity removal and clears owned spatial bindings.");
const custom = { ...newMapObject(created, map, "custom"), x: 32, y: 32, artwork: "frame:art" };
assert.equal(custom.owner, "", "custom placement must not silently create a machine");
custom.owner = created.machine_logic!.machines[0].machine_id;
const customCommands = worldSetupCommands(document, created, { map: value.map, player: custom });
const customScene = { ...created, objects: [...created.objects!, customCommands.find(c => c.kind === "object.add")!.object],
  machine_logic: customCommands.at(-1)!.machine_logic } as SceneDocument;
assert.deepEqual(customScene.machine_logic!.routes, created.machine_logic!.routes);
assert.deepEqual(customScene.machine_logic!.map_scene!.occupancy, created.machine_logic!.map_scene!.occupancy);
const reopenedCustom = placedPlayer(JSON.parse(JSON.stringify(customScene)), custom.objectId)!;
assert.equal(reopenedCustom.objectType, "custom");
assert.equal(reopenedCustom.owner, custom.owner);
assert.equal(customScene.machine_logic!.world_references!.filter(r => (r.target as {owner_id?: string}).owner_id === `object:${custom.entityId}`).length, 2);
const movedCustom = worldSetupCommands(document, customScene, { map: value.map, player: { ...reopenedCustom, x: 96 } });
assert.equal(movedCustom.length, 1);
assert.deepEqual((movedCustom[0].machine_logic as SceneMachineLogic).world_references, customScene.machine_logic!.world_references);
assert.equal(deletePlacedPlayerCommands(customScene, custom.objectId).length, 2);
console.log("Custom objects preserve their type through source reload and move/delete without adding facing, occupancy or routes.");
const asPlayer = worldSetupCommands(document, customScene, { map: value.map, player: { ...reopenedCustom, objectType: "player" } });
const playerScene = { ...customScene, machine_logic: asPlayer.at(-1)!.machine_logic } as SceneDocument;
assert.equal(placedPlayer(playerScene, custom.objectId)!.objectType ?? "player", "player");
assert.equal(playerScene.machine_logic!.world_references!.length, customScene.machine_logic!.world_references!.length + 1);
const asCustom = worldSetupCommands(document, playerScene, { map: value.map, player: { ...placedPlayer(playerScene, custom.objectId)!, objectType: "custom" } });
const restoredCustom = { ...playerScene, machine_logic: asCustom.at(-1)!.machine_logic } as SceneDocument;
assert.equal(placedPlayer(restoredCustom, custom.objectId)!.objectType, "custom");
assert.deepEqual(restoredCustom.machine_logic!.map_scene!.occupancy, customScene.machine_logic!.map_scene!.occupancy);
const catalog = { types: { chest: { name: "Chest", artwork: "frame:art", base: "custom" } }, assignments: { object_1: "chest" } };
assert.deepEqual(parseStudioLayout(JSON.parse(JSON.stringify({ version: 1, scenes: { main: { nodes: {}, paths: {}, objectCatalog: catalog } } }))).scenes.main.objectCatalog, catalog);
