import assert from "node:assert/strict";
import { addTriggerSketch, triggerCommands } from "../src/triggerSketch";
import { parseStudioLayout } from "../electron/studioLayout";
import { machineMapEdges } from "../src/MachineMapView";
import type { SceneDocument } from "../src/types";
const scene = { scene_id: "main", states: [{ state_id: "start", display_name: "Start" }], input_actions: [], event_bindings: [],
  machine_logic: { machines: [{ machine_id: "m", display_name: "Test", states: ["start"], entry_state: "start", variable_writes: [], object_writes: [] }],
    events: [], routes: [], input_receivers: {}, timer_receivers: {} } } as unknown as SceneDocument;
for (const kind of ["event", "time.scene_elapsed", "time.state_entry_elapsed", "time.local_schedule"] as const) {
  const { id, layout } = addTriggerSketch({ nodes: {}, paths: {} }, kind, { x: 120, y: 240 });
  const draft = layout.triggers[id];
  assert.deepEqual(draft.configuration, {}); assert.equal(draft.machine, undefined); assert.equal(draft.name, "");
  assert.throws(() => triggerCommands(scene, id, draft), /Name/);
  assert.deepEqual(parseStudioLayout(JSON.parse(JSON.stringify({ version: 1, scenes: { main: layout } }))).scenes.main, layout);
  const named = { ...draft, name: "Test" };
  if (kind === "event") {
    const commands = triggerCommands(scene, id, named);
    assert.deepEqual((commands[0].machine_logic as any).routes, []);
  } else {
    assert.throws(() => triggerCommands(scene, id, named), /receiving machine/);
    assert.throws(() => triggerCommands(scene, id, { ...named, machine: "m" }), /recurrence/);
    const config = kind === "time.local_schedule" ? { mode: "daily", time_of_day_seconds: 36000 } : { mode: "one_shot", delay_ms: 500, start_policy: "scene_entry" };
    const commands = triggerCommands(scene, id, { ...named, machine: "m", configuration: config });
    assert.deepEqual((commands[1].machine_logic as any).routes, []);
    assert.equal((commands[1].machine_logic as any).timer_receivers[id], "m");
  }
}
const local = { ...scene, machine_logic: { ...scene.machine_logic!, routes: [{ route_id: "r", machine_ref: "m", event_ref: "e", from_states: ["start"], guards: [], actions: [] }] } };
const response = machineMapEdges(local, { kind: "scene" }, () => {}, false)[0];
assert.equal(response.target, "state:start");
assert.equal(response.data?.continuation, true, "empty authored response remains in its State without re-entry");
assert.equal(machineMapEdges({ ...local, machine_logic: { ...local.machine_logic, routes: [{ ...local.machine_logic.routes[0], target_state: "start" }] } }, { kind: "scene" }, () => {}, false)[0].target, "state:start");
console.log("Trigger palette drafts, roundtrip, explicit configuration and destination-only arrows passed");
