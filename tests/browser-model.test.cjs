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
  const connected = model.connectRoute(scene, "r", "b").route;
  assert.deepEqual(
    connected.response.nodes[0],
    scene.machine_logic.routes[0].response.nodes[0],
  );
  assert.equal(model.routeDestination(connected), "b");
  const disconnected = model.disconnectRoute(scene, "r").route;
  assert.deepEqual(
    disconnected.response.nodes[0].actions,
    connected.response.nodes[0].actions,
  );
  assert.equal(model.routeDestination(disconnected), undefined);
  const next = {
    ...scene,
    machine_logic: { ...scene.machine_logic, routes: [disconnected] },
  };
  assert.deepEqual(
    model.connectRoute(next, "r", "b").route.response,
    connected.response,
  );
  const branch = structuredClone(scene);
  branch.machine_logic.routes[0].response.nodes[0].kind = "decision";
  assert.throws(() => model.connectRoute(branch, "r", "b"), /preserved/);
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
