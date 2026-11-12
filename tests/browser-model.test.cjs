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


test("action spacing saves and undoes as layout without backend history", () => {
  const {emptyLayout,setActionPositions,readLayout,EditHistory,actionFractions,clampActionFraction} = require("../dist-test/browser-model/layout.js");
  const history = new EditHistory(); history.reset(emptyLayout());
  const positions = [.15,.5,.85];
  history.record("layout",setActionPositions(history.layout,"main","route:r:start",positions));
  assert.equal(history.peek("undo").kind,"layout");
  assert.deepEqual(readLayout(JSON.parse(JSON.stringify(history.layout))),history.layout);
  history.finish("undo"); assert.deepEqual(history.layout,emptyLayout());
  history.finish("redo"); assert.deepEqual(history.layout.scenes.main.actionPositions["route:r:start"],positions);
  assert.equal(clampActionFraction(positions,1,1),.77);
  assert.ok(Math.abs(clampActionFraction(positions,1,0)-.23)<1e-10);
  assert.deepEqual(actionFractions(positions,2),[1/3,2/3]);
  assert.throws(()=>readLayout({version:1,scenes:{main:{machines:{},states:{},actionPositions:{"route:r:start":[.8,.2]}}}}));
});

test("action reorder crosses action blocks but preserves the check and destination", () => {
  const {reorderAction,moveActions} = require("../dist-test/browser-model/visualAuthoring.js");
  const route={route_id:"r",response:{root:"check",nodes:[
    {node_id:"check",kind:"call",flowchart_ref:"condition",continuations:{out:"one",blocked:"blocked"}},
    {node_id:"one",kind:"actions",actions:[{kind:"object.move_by",dx:1}],next:"two"},
    {node_id:"two",kind:"actions",actions:[{kind:"object.move_by",dx:2},{kind:"object.move_by",dx:3}],next:"end"},
    {node_id:"end",kind:"return",target_state:"idle"}, {node_id:"blocked",kind:"return"}
  ]}};
  const scene={scene_id:"main",machine_logic:{routes:[route]}};
  const before=JSON.stringify(scene);
  const result=reorderAction(scene,"r","one",0,1);
  const after=result.commands[0].route;
  assert.deepEqual(moveActions(after).map(a=>a.action.dx),[2,1,3]);
  assert.deepEqual(result.target.nodeId,"two"); assert.equal(result.target.index,0);
  assert.deepEqual(after.response.nodes[0],route.response.nodes[0]);
  assert.deepEqual(after.response.nodes.slice(3),route.response.nodes.slice(3));
  assert.equal(after.response.nodes[1].next,"two");
  assert.equal(JSON.stringify(scene),before);
  assert.throws(()=>reorderAction(scene,"r","one",0,-1));
});
