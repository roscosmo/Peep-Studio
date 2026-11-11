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
test("creating a machine leaves GUI coordinates out of its definition", () => {
  const scene = {
    scene_id: "main",
    machine_logic: {
      machines: [],
      routes: [],
      events: [],
      shared_data: { keep: true },
    },
  };
  const result = model.createMachine(scene);
  assert.equal(result.commands[0].kind, "scene.machine.set");
  assert.equal("layout" in result.commands[0].machine, false);
  assert.deepEqual(scene.machine_logic.shared_data, { keep: true });
  assert.equal(scene.machine_logic.machines.length, 0);
  assert.equal(result.commands[0].machine.entry_state, null);
});
