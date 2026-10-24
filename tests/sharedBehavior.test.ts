import assert from "node:assert/strict";
import { addSharedState, addSharedEvent, addSharedRoute, replaceSharedDefinition, sharedScene, type SharedDefinition } from "../src/sharedBehavior";
import { eventConnections } from "../src/eventConnections";
import type { SceneDocument } from "../src/types";
const definition = { behavior_id: "actor", future: { keep: true }, states: [{ state_id: "ready", display_name: "Ready", object_overrides: [] }],
  machine_logic: { model: "scene_machines_v1", seed: 1, machines: [{ machine_id: "self", display_name: "Actor", states: ["ready"], entry_state: "ready", variable_writes: [], object_writes: [] }],
    events: [{ event_id: "move", display_name: "Move" }], input_receivers: {}, timer_receivers: {}, routes: [{ route_id: "step", machine_ref: "self", event_ref: "move", from_states: ["ready"], guards: [], actions: [] }] } } as SharedDefinition;
const scene = { scene_id: "room", machine_logic: { ...definition.machine_logic, routes: [{ route_id: "input", machine_ref: "self", event_ref: "A", from_states: ["ready"], guards: [], actions: [{ kind: "send_event", machine_ref: "bridge", event_ref: "step" }] }],
  map_scene: { retained: true }, instance_behaviors: { version: 2, behaviors: [definition], instances: [{ instance_id: "one", behavior_ref: "actor" }], bridges: [{ machine_ref: "bridge", event_ref: "step", target_event_ref: "move", instance_ref: "one" }] } } } as unknown as SceneDocument;
const original = structuredClone(scene);
const withState = addSharedState(definition, "self");
assert.equal(withState.machine_logic.machines[0].entry_state, "ready"); assert.equal(withState.machine_logic.routes.length, 1);
const withEvent = addSharedEvent(withState);
assert.equal(withEvent.machine_logic.routes.length, 1);
const next = addSharedRoute(withEvent, "state_1", "event_1");
assert.equal(next.machine_logic.routes[1].target_state, undefined); assert.deepEqual(next.machine_logic.routes[1].actions, []);
const command = replaceSharedDefinition(scene, next);
assert.deepEqual(command.machine_logic.map_scene, scene.machine_logic!.map_scene);
assert.deepEqual(command.machine_logic.instance_behaviors!.instances, scene.machine_logic!.instance_behaviors!.instances);
assert.deepEqual(command.machine_logic.instance_behaviors!.bridges, scene.machine_logic!.instance_behaviors!.bridges);
assert.deepEqual(scene, original); assert.deepEqual(next.future, { keep: true });
assert.equal(sharedScene(scene, definition).scene_id, "room:behavior:actor");
const links = eventConnections(scene);
assert.equal(links.length, 1); assert.equal(links[0].target.scope, "actor"); assert.equal(links[0].target.id, "step");
assert.match(links[0].label, /bridge \/ step → one \/ move/);
console.log("Shared States: incremental states/events/empty routes, complete graph preservation and explicit bridge tracing passed.");
