const test = require("node:test");
const assert = require("node:assert/strict");
const g = require("../dist-test/browser-model/stateConnections.js");
const {
  connectRoute,
  routeDestination,
} = require("../dist-test/browser-model/model.js");
const {
  emptyLayout,
  EditHistory,
  setConnectionPort,
  readLayout,
  pruneLayout,
} = require("../dist-test/browser-model/layout.js");
const {
  saveArchive,
  openArchive,
} = require("../dist-test/browser-model/projectArchive.js");
const scene = {
  scene_id: "main",
  states: [{ state_id: "idle" }, { state_id: "other" }],
  input_actions: [{ action_id: "a", logical_source: "BUTTON_A" }],
  machine_logic: {
    machines: [
      { machine_id: "m", states: ["idle"] },
      { machine_id: "foreign", states: ["other"] },
    ],
    routes: [
      {
        route_id: "press",
        machine_ref: "m",
        event_ref: "a",
        from_states: ["idle"],
        response: {
          root: "effect",
          nodes: [
            {
              node_id: "effect",
              kind: "actions",
              actions: [
                { kind: "object.move_by", object_ref: "player", dx: 8, dy: 0 },
              ],
              next: "end",
            },
            { node_id: "end", kind: "return" },
          ],
        },
      },
    ],
  },
};
test("a trigger can connect to its own State, preserving ordered actions and rejecting foreign-machine destinations", () => {
  const before = JSON.stringify(scene);
  assert.equal(g.canConnectState(scene, "s:idle", "press", "s:idle"), true);
  assert.equal(g.canConnectState(scene, "s:idle", "press", "s:other"), false);
  assert.equal(g.canConnectState(scene, "s:other", "press", "s:idle"), false);
  assert.equal(g.canConnectState(scene, "e:m", "entry", "s:idle"), true);
  const route = connectRoute(scene, "press", "idle").route;
  assert.equal(routeDestination(route), "idle");
  assert.deepEqual(
    route.response.nodes[0],
    scene.machine_logic.routes[0].response.nodes[0],
  );
  assert.equal(JSON.stringify(scene), before);
});
test("every physical output can loop to every corner without entering the State body, including tall cards", () => {
  for (const height of [260, 500]) {
    const box = { x: -240, y: 130, width: 300, height };
    const routes = g.controls.map((c, i) => ({
      id: "r" + i,
      source: c.source,
    }));
    for (const route of routes)
      for (const port of g.statePorts) {
        const source = g.outputPoint(route.id, routes, box),
          target = g.portPoint(port.id, box);
        const points = g.loopPoints(
          source,
          target,
          source.side,
          port.side,
          box,
        );
        assert.deepEqual(points[0], source);
        assert.deepEqual(points.at(-1), target);
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1],
            b = points[i];
          assert.ok(a.x === b.x || a.y === b.y, "All segments are orthogonal");
          const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          assert.ok(
            !(
              midpoint.x > box.x &&
              midpoint.x < box.x + box.width &&
              midpoint.y > box.y &&
              midpoint.y < box.y + box.height
            ),
            "A loop cannot cut through its State",
          );
        }
        assert.ok(!g.roundedPath(points).includes("NaN"));
      }
  }
});
test("entry corner changes round-trip through archive and local undo/redo without changing authored source", async () => {
  const original = JSON.stringify(scene),
    journal = new EditHistory();
  journal.reset(emptyLayout());
  const first = setConnectionPort(
    journal.layout,
    "main",
    "route:press:idle",
    "idle",
    "entry-bottom-right:right",
  );
  journal.record("layout", first);
  const second = setConnectionPort(
    journal.layout,
    "main",
    "route:press:idle",
    "idle",
    "entry-top-left:top",
  );
  journal.record("layout", second);
  assert.equal(journal.peek("undo").kind, "layout");
  journal.finish("undo");
  assert.deepEqual(journal.layout, first);
  journal.finish("redo");
  assert.deepEqual(journal.layout, second);
  const zip = new Uint8Array(22);
  new DataView(zip.buffer).setUint32(0, 0x06054b50, true);
  assert.deepEqual(
    (await openArchive(saveArchive(zip, second))).layout,
    second,
  );
  assert.equal(JSON.stringify(scene), original);
  const deleted = structuredClone(scene);
  deleted.machine_logic.routes = [];
  assert.deepEqual(
    pruneLayout(second, { document: { project: {}, scenes: [deleted] } }).scenes.main
      .connections,
    {},
  );
  const invalid = structuredClone(second);
  invalid.scenes.main.connections["route:press:idle"].port = "in";
  assert.throws(() => readLayout(invalid), /Invalid connection/);
});
test("physical press/release responses keep separate output handles, and unassigned controls add no routes", () => {
  const one = g.cardRoutes(scene, "idle");
  assert.equal(g.rowRoutes(one).length, 0);
  const two = [...one, { ...one[0], id: "release", event: "release" }];
  assert.equal(g.rowRoutes(two).length, 0);
  assert.notDeepEqual(
    g.outputPoint("press", two, {
      x: 0,
      y: 0,
      width: 300,
      height: g.cardHeight(two),
    }),
    g.outputPoint("release", two, {
      x: 0,
      y: 0,
      width: 300,
      height: g.cardHeight(two),
    }),
  );
  assert.equal(g.cardRoutes(scene, "other").length, 0);
});

test("exposing unused controls is saveable layout without executable responses", async () => {
  const source = JSON.stringify(scene),
    layout = emptyLayout();
  layout.scenes.main = {
    machines: {},
    states: {},
    exposed: { idle: ["BUTTON_B:press"] },
  };
  const journal = new EditHistory();
  journal.record("layout", layout);
  assert.equal(journal.peek("undo").kind, "layout");
  const zip = new Uint8Array(22);
  new DataView(zip.buffer).setUint32(0, 0x06054b50, true);
  assert.deepEqual(
    (await openArchive(saveArchive(zip, layout))).layout,
    layout,
  );
  journal.finish("undo");
  assert.deepEqual(journal.layout, emptyLayout());
  journal.finish("redo");
  assert.deepEqual(journal.layout, layout);
  assert.equal(JSON.stringify(scene), source);
  assert.equal(g.cardHeight([]), 130);
});

test("Inputs reveals every desktop control without adding authored responses", () => {
  const empty = [];
  assert.deepEqual(g.controllerRoutes(empty), []);
  const exposed = g.controllerRoutes(empty, ["BUTTON_A:press"]);
  assert.equal(exposed.length, 8);
  assert.deepEqual(
    exposed.map((r) => r.source),
    g.controls.filter(c=>c.source!=='BUTTON_START'&&!/JOY_(UP|DOWN)_(LEFT|RIGHT)/.test(c.source)).map((c) => c.source),
  );
  assert.ok(exposed.every((r) => r.id.startsWith("draft:") && !r.unfinished));
  assert.equal(g.rowRoutes(exposed).length, 0);
  assert.deepEqual(empty, []);
  const original = g.cardRoutes(scene, "idle");
  const saved = JSON.stringify(original);
  const mixed = g.controllerRoutes(
    original,
    g.controls.map((c) => `${c.source}:press`),
  );
  assert.equal(mixed.length, 8);
  assert.equal(mixed.filter((r) => !r.id.startsWith("draft:")).length, 1);
  assert.equal(g.rowRoutes(mixed).length, 0);
  assert.equal(JSON.stringify(original), saved);
  const legacy={id:'legacy-start',source:'BUTTON_START',label:'START',status:'',unfinished:false};
  assert.ok(g.controllerRoutes([legacy]).includes(legacy),'existing START source remains visible for repair');
  assert.equal(
    g
      .controllerRoutes([], ["BUTTON_A:release"])
      .find((r) => r.source === "BUTTON_A").id,
    "draft:BUTTON_A:release",
  );
});

test("entry corner colours follow actual destination sockets, including reconnect and removal", () => {
  const edges = [
    { target: "s:idle", targetHandle: "entry-top-left:top" },
    { target: "s:idle", targetHandle: "entry-bottom-right:right" },
    { target: "s:other", targetHandle: "entry-top-right:top" },
  ];
  assert.deepEqual(g.connectedEntryCorners("s:idle", edges), [
    "entry-top-left",
    "entry-bottom-right",
  ]);
  edges[1].targetHandle = "entry-bottom-left:bottom";
  assert.deepEqual(g.connectedEntryCorners("s:idle", edges), [
    "entry-top-left",
    "entry-bottom-left",
  ]);
  assert.deepEqual(g.connectedEntryCorners("s:idle", []), []);
});
