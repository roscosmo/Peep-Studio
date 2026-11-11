const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../dist-test/browser-model/model.js");
test("connecting a simple response cannot discard authored decisions or actions", () => {
  const scene = {
    scene_id: "main",
    machine_logic: {
      machines: [{ machine_id: "m", states: ["a", "b"] }],
      routes: [
        {
          route_id: "r",
          machine_ref: "m",
          response: {
            root: "effect",
            nodes: [
              {
                node_id: "effect",
                kind: "actions",
                actions: [{ kind: "send_event" }],
                next: "end",
              },
              { node_id: "end", kind: "return" },
            ],
          },
        },
      ],
    },
  };
  const before = JSON.stringify(scene);
  assert.throws(() => model.connectRoute(scene, "r", "b"), /preserved/);
  assert.throws(() => model.disconnectRoute(scene, "r"), /preserved/);
  assert.equal(JSON.stringify(scene), before);
});
test("moving a machine preserves unrelated authored content and rounds stored positions", () => {
  const scene = {
    scene_id: "main",
    machine_logic: {
      machines: [],
      routes: [],
      events: [],
      shared_data: { keep: true },
    },
  };
  const result = model.createMachine(scene, { x: 10.125, y: -20.75 });
  const graph = result.commands[0].machine_logic;
  assert.deepEqual(graph.layout[result.id], { x: 10, y: -21 });
  assert.deepEqual(graph.shared_data, { keep: true });
  assert.equal(scene.machine_logic.machines.length, 0);
  assert.equal(graph.machines[0].entry_state, null);
});
