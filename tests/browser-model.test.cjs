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

const visual = require("../dist-test/browser-model/visualAuthoring.js");
test("sheet slicing preserves margins, spacing, order and one shared source", () => {
  const slice = {width:16,height:12,marginX:2,marginY:3,spacingX:1,spacingY:2};
  const asset = visual.sheetAsset("tiles", "Tiles", "imports/tiles.png", 37, 32, slice);
  assert.equal(asset.frames.length, 4);
  assert.deepEqual(asset.frames.map(f=>f.source_rect), [
    {x:2,y:3,width:16,height:12}, {x:19,y:3,width:16,height:12},
    {x:2,y:17,width:16,height:12}, {x:19,y:17,width:16,height:12},
  ]);
  assert.equal(asset.source_path,"imports/tiles.png");
  assert.equal(new Set(asset.frames.map(f=>f.frame_id)).size,4);
  const before=JSON.stringify(asset);
  assert.deepEqual(visual.rectangularFrames(asset.frames, "tiles.frame_4", "tiles.frame_1"), asset.frames.map(f=>f.frame_id));
  assert.deepEqual(visual.rectangularFrames(asset.frames, "tiles.frame_1", "tiles.frame_3"), ["tiles.frame_1","tiles.frame_3"]);
  assert.equal(JSON.stringify(asset),before);
  assert.throws(()=>visual.sheetRects(32,32,{...slice,width:0}),/positive/);
  assert.throws(()=>visual.sheetRects(32,32,{...slice,marginX:40}),/No complete/);
  assert.throws(()=>visual.sheetRects(32,32,{...slice,spacingX:NaN}),/whole/);
  assert.equal(visual.sheetRects(64,32,{width:2,height:2,marginX:0,marginY:0,spacingX:0,spacingY:0}).length,512);
});
