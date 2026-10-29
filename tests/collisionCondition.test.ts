import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { CollisionCondition, canEditCollision, collisionQueryLabel } from "../src/CollisionCondition";
import { sharedPreview, sharedScene, type SharedDefinition } from "../src/sharedBehavior";
import { activeMachineStates } from "../src/machineMap";
import type { PreviewSnapshot, SceneDocument } from "../src/types";
const capability = { host_editing: true, commands: ["scene.flowcharts.set"], guard_kind: "collision.compare", comparisons: ["eq", "ne"] };
assert(canEditCollision(capability)); assert(!canEditCollision()); assert(!canEditCollision({ ...capability, host_editing: false }));
const scene = { scene_id: "room", objects: [{ object_id: "object:2", display_name: "Player" }], machine_logic: {
  collision_queries: [{ query_id: "right", entity_ref: "object:2", direction: "right", include_actors: true }],
  instance_behaviors: { instances: [{ instance_id: "a", behavior_ref: "patrol" }, { instance_id: "b", behavior_ref: "patrol" }] }
} } as unknown as SceneDocument;
assert.equal(collisionQueryLabel(scene, "right"), "Player · right · Include actors: Yes");
const value = { kind: "collision.compare", query_ref: "right", operator: "ne", value: false };
const html = renderToStaticMarkup(createElement(CollisionCondition, { scene, value, disabled: false, onChange: () => {}, onRemove: () => {} }));
assert.match(html, /selected="" value="true"|value="true" selected=""/);
assert.equal(value.operator, "ne"); // Rendering must not normalize authored comparisons.
const definition = { behavior_id: "patrol", machine_logic: { machines: [{ machine_id: "self", states: ["left", "right"] }] } } as SharedDefinition;
const preview = { scene: { scene_id: "room" }, instances: [{ instance_id: "a", behavior_id: "patrol", state_id: "left" }, { instance_id: "b", behavior_id: "patrol", state_id: "right" }] } as PreviewSnapshot;
const original = structuredClone(preview);
assert.deepEqual(activeMachineStates(sharedScene(scene, definition), sharedPreview(scene, definition, preview, "a")), { self: "left" });
assert.deepEqual(activeMachineStates(sharedScene(scene, definition), sharedPreview(scene, definition, preview, "b")), { self: "right" });
assert.equal(sharedPreview(scene, definition, preview), null);
assert.equal(sharedPreview(scene, definition, preview, "missing"), null);
assert.equal(sharedPreview({ ...scene, scene_id: "other" }, definition, preview, "a"), null);
assert.deepEqual(preview, original);
console.log("Collision editor and independent instance highlights passed.");
