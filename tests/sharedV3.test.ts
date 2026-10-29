import assert from "node:assert/strict";
import { eventConnections } from "../src/eventConnections";
import { sharedV3Editing } from "../src/SharedInstanceFields";
import { describeWorldCheck } from "../src/logicDescriptions";
import type { SceneDocument } from "../src/types";
import type { AuthoringCapability } from "../src/worldAuthoring";
const definition = { behavior_id: "patrol", machine_logic: { events: [{ event_id: "caught", display_name: "Caught" }], routes: [
  { route_id: "report", machine_ref: "self", event_ref: "check", actions: [{ kind: "send_event", machine_ref: "self", event_ref: "caught" }] }
] } };
const scene = { machine_logic: { machines: [{ machine_id: "round", display_name: "Round" }], events: [{ event_id: "caught", display_name: "Caught" }], routes: [
  { route_id: "loss", machine_ref: "round", event_ref: "caught", actions: [] }
], instance_behaviors: { version: 3, behaviors: [definition], bridges: [], instances: [{ instance_id: "a", behavior_ref: "patrol" }, { instance_id: "b", behavior_ref: "patrol" }, { instance_id: "unwired", behavior_ref: "patrol" }], outgoing: [
  { instance_ref: "a", event_ref: "caught", machine_ref: "round", target_event_ref: "caught" },
  { instance_ref: "b", event_ref: "caught", machine_ref: "round", target_event_ref: "caught" }
] } } } as unknown as SceneDocument;
const before = structuredClone(scene), links = eventConnections(scene);
assert.equal(links.length, 2); assert.deepEqual(links.map(l => l.source.instanceId), ["a", "b"]);
assert(links.every(l => l.target.scope === null && l.target.id === "loss"));
assert.equal(links[1].label, "b / Caught → Round / Caught"); assert.deepEqual(scene, before);
assert(!sharedV3Editing());
assert(!sharedV3Editing({ host_editing: true, commands: ["scene.machines.set"], source_versions: [1,2] } as unknown as AuthoringCapability));
assert(sharedV3Editing({ host_editing: true, commands: ["scene.machines.set"], source_versions: [1,2,3] } as unknown as AuthoringCapability));
assert.equal(describeWorldCheck({ kind: "adjacency.compare", query_ref: "near", operator: "ne", value: false }), "Self beside Target (near): yes");
console.log("Shared v3: explicit per-instance outgoing links, no broadcast, discovery gate and adjacency labels passed.");
