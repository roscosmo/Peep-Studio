import assert from "node:assert/strict";
import { deleteMachineEdit } from "../src/deleteMachine";
import { mapAttachmentPending } from "../electron/mapAttachmentStatus";
import type { SceneDocument } from "../src/types";

const scene = { scene_id: "main", entry_state: "start", objects: [{ object_id: "player" }], states: [{ state_id: "start" }, { state_id: "idle" }],
  machine_logic: { model: "scene_machines_v1", seed: 1, machines: [
    { machine_id: "player", states: ["start"] }, { machine_id: "spare", states: ["idle"] }],
    routes: [{ route_id: "keep", machine_ref: "player" }, { route_id: "remove", machine_ref: "spare" }], events: [],
    input_receivers: { a: "player", b: "spare" }, timer_receivers: {},
    map_scene: { asset_ref: "map", background_layers: [1, 2], collision_layer: 3, object_layer: 4 },
    flowcharts: [{ flowchart_id: "keep" }], world_positions: [{ object_ref: "player" }] } } as unknown as SceneDocument;
const before = structuredClone(scene);
const edit = deleteMachineEdit(scene, { nodes: {}, paths: {} }, "spare");
const logic = (edit.commands[0] as { machine_logic: NonNullable<SceneDocument["machine_logic"]> }).machine_logic;
assert.deepEqual(scene, before);
assert.deepEqual(logic.map_scene, scene.machine_logic!.map_scene);
assert.deepEqual(logic.flowcharts, scene.machine_logic!.flowcharts);
assert.deepEqual(logic.world_positions, scene.machine_logic!.world_positions);
assert.deepEqual(logic.machines.map(m => m.machine_id), ["player"]);
assert.deepEqual(edit.commands.map(c => c.kind), ["scene.machines.set", "state.delete"]);
assert(!mapAttachmentPending(edit.layout.mapAttachment, logic.map_scene));
assert(mapAttachmentPending(edit.layout.mapAttachment, undefined));
assert.throws(() => deleteMachineEdit({ ...scene, machine_logic: logic }, edit.layout, "player"), /last machine|at least one machine/);
assert.throws(() => deleteMachineEdit(scene, edit.layout, "player"), /entry State/);
const withOwner = structuredClone(scene);
withOwner.machine_logic!.world_references = [{ reference_id: "object_x", writer: { kind: "machine", id: "spare" } }] as any;
assert.throws(() => deleteMachineEdit(withOwner, edit.layout, "spare"), /still controls object_x/);
const otherMap: NonNullable<typeof edit.layout.mapAttachment> = { asset: "unfinished_map", backgrounds: [1, 2], collision: 3, objects: 4 };
assert.deepEqual(deleteMachineEdit(scene, { ...edit.layout, mapAttachment: otherMap }, "spare").layout.mapAttachment, otherMap,
  "deleting a machine must not replace the author's pending map selection");
console.log("Selected machine deletion preserves map, objects, unrelated flows and source; unsafe last-machine deletion never clears the Scene.");
