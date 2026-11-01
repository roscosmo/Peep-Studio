import assert from "node:assert/strict";
import { detachDeletedMaps, detachMissingMaps } from "../electron/mapLayoutLifecycle";
import { parseStudioLayout, type StudioLayout } from "../electron/studioLayout";

const attachment = { asset: "map_1", backgrounds: [1, 2] as [number, number], collision: 3, objects: 4 };
const player = { objectId: "player_1", name: "Player", x: 32, y: 128, artwork: "", facing: 3, follow: false };
const layout: StudioLayout = { version: 1, scenes: {
  first: { nodes: { state: { x: 80, y: 90 } }, paths: {}, mapAttachment: attachment, worldDraft: { value: { map: attachment, player }, problem: "Choose Player artwork." } },
  second: { nodes: {}, paths: {}, mapAttachment: attachment, worldDraft: { value: { map: attachment } } },
  other: { nodes: {}, paths: {}, mapAttachment: { ...attachment, asset: "other_map" } },
} };
const before = structuredClone(layout);
const detached = detachDeletedMaps(layout, new Set(["map_1"]));
assert.deepEqual(layout, before, "history's before state must remain unchanged");
assert(!detached.scenes.first.mapAttachment);
assert.deepEqual(detached.scenes.first.worldDraft!.value.player, player);
assert.deepEqual(detached.scenes.first.worldDraft!.value.map, { asset: "", backgrounds: [0, 0], collision: 0, objects: 0 });
assert.deepEqual(detached.scenes.first.nodes, before.scenes.first.nodes);
assert(!detached.scenes.second.worldDraft && !detached.scenes.second.mapAttachment);
assert.equal(detached.scenes.other, layout.scenes.other, "unrelated scenes retain their attachments");
assert.deepEqual(parseStudioLayout(detached), detached, "detached Player remains saveable");
assert.equal(detachDeletedMaps(layout, new Set()), layout);
assert.equal(detachDeletedMaps(layout, new Set(["not_present"])), layout);
assert.equal(detachMissingMaps(layout, new Set(["map_1", "other_map"])), layout);
assert.deepEqual(detachMissingMaps(layout, new Set(["other_map"])), detached);
assert.deepEqual(layout, before, "load recovery must leave the disk baseline intact until Save");
console.log("Map deletion layout: all affected scenes detached, Player draft retained, unrelated data and undo snapshot preserved.");
