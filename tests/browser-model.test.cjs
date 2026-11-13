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


test("sheet rows and columns synchronize source-pixel tile geometry and preview rectangles",()=>{
 const {sheetGrid,sliceFromCount,validateSheetGrid,sheetRects}=require('../dist-test/browser-model/visualAuthoring.js');
 const base={width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0};
 assert.deepEqual(sheetGrid(128,64,base),{columns:8,rows:4});
 const columns=sliceFromCount(128,64,base,'columns',4);
 const both=sliceFromCount(128,64,columns,'rows',2);
 assert.equal(both.width,32);assert.equal(both.height,32);
 assert.deepEqual(validateSheetGrid(128,64,both),{columns:4,rows:2});
 assert.equal(sheetRects(128,64,both).length,8);
 assert.deepEqual(sheetRects(128,64,both).at(-1),{x:96,y:32,width:32,height:32});
 const gaps={...base,marginX:1,marginY:1,spacingX:1};
 assert.equal(sliceFromCount(35,18,gaps,'columns',2).width,16);
 assert.deepEqual(validateSheetGrid(35,18,gaps),{columns:2,rows:1});
 assert.throws(()=>validateSheetGrid(128,64,sliceFromCount(128,64,base,'columns',3)),/whole pixels/);
 assert.throws(()=>validateSheetGrid(127,64,base),/unused pixels/);
});


test("invalid fractional and oversized import grids still expose preview cuts",()=>{
 const {sheetCutGuides,sliceFromCount,validateSheetGrid,sheetRects}=require('../dist-test/browser-model/visualAuthoring.js');
 const base={width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0};
 const fractional=sliceFromCount(224,288,base,'columns',13);
 fractional.height=288;
 assert.throws(()=>validateSheetGrid(224,288,fractional));
 const guides=sheetCutGuides(224,288,fractional);
 assert.ok(guides.vertical.some(x=>Math.abs(x-224/13)<1e-9));
 assert.ok(guides.horizontal.includes(288));
 assert.throws(()=>sheetRects(224,288,{...base,height:288}));
 assert.ok(sheetCutGuides(224,288,{...base,height:288}).vertical.length>1);
 const gaps=sheetCutGuides(35,18,{...base,marginX:1,marginY:1,spacingX:1});
 assert.deepEqual(gaps.vertical,[1,17,18,34]);
 assert.ok(sheetCutGuides(127,64,base).vertical.includes(112));
});


test("row/column spinner values never round-trip through fractional tile sizes",()=>{
 const {editSheetCount,sheetGrid}=require('../dist-test/browser-model/visualAuthoring.js');
 const base={width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0};
 let encounteredRounding=false;
 for(const axis of ['columns','rows']){
   let slice=base,text='1';
   for(const direction of [1,-1])for(let i=0;i<499;i++){
     const expected=Number(text)+direction;
     const edit=editSheetCount(224,288,slice,axis,String(expected));
     text=edit.text;slice=edit.slice;
     assert.equal(text,String(expected));assert.ok(edit.valid);
     if(!Number.isInteger(sheetGrid(224,288,slice)[axis]))encounteredRounding=true;
   }
   assert.equal(text,'1');
   const empty=editSheetCount(224,288,slice,axis,'');
   assert.equal(empty.text,'');assert.equal(empty.valid,false);assert.equal(empty.slice,slice);
 }
 assert.ok(encounteredRounding,'exercise the rounding that previously cleared the spinner');
});


test("missing artwork diagnostics identify the exact action and stale machine permission",()=>{
 const {missingObjectReferences,removeInvalidObjectPermission}=require('../dist-test/browser-model/authoringFeedback.js');
 const scene={scene_id:'main',display_name:'Main',objects:[{object_id:'keep'}],input_actions:[],states:[{state_id:'idle',display_name:'Idle'}],machine_logic:{events:[],machines:[{machine_id:'player',display_name:'Player movement',object_writes:[{object_ref:'deleted',properties:['x','y']},{object_ref:'keep',properties:['x']}]}],routes:[{route_id:'right',machine_ref:'player',event_ref:'right',from_states:['idle'],response:{nodes:[{node_id:'move',kind:'actions',actions:[{kind:'object.move_by',object_ref:'deleted'}]}]}}]}};
 const before=JSON.stringify(scene);
 const issues=missingObjectReferences({document:{scenes:[scene]}});
 assert.equal(issues.length,2);
 const action=issues.find(i=>!i.reference.ownership);
 assert.match(action.message,/Player movement \/ Idle/);
 assert.deepEqual(action.reference,{sceneId:'main',machineId:'player',routeId:'right',nodeId:'move',index:0,objectId:'deleted',ownership:false});
 const repair=removeInvalidObjectPermission(scene,'player','deleted');
 assert.deepEqual(repair.machine.object_writes,[{object_ref:'keep',properties:['x']}]);
 assert.equal(JSON.stringify(scene),before);
 assert.deepEqual(removeInvalidObjectPermission(scene,'player','keep').machine.object_writes,scene.machine_logic.machines[0].object_writes);
});


test("missing sprite errors select the object and consolidate the generic backend diagnostic",()=>{
 const {authoringFeedback,issueTarget}=require('../dist-test/browser-model/authoringFeedback.js');
 const scene={scene_id:'main',display_name:'Main',objects:[{object_id:'player_art',display_name:'Player',kind:'sprite',defaults:{visual_ref:'deleted.frame'}}],states:[],machine_logic:{machines:[],routes:[]},world:{entities:[{entity_id:'player',visual_ref:'player_art'}]}};
 const document={document:{assets:[],scenes:[scene]},execution_issues:[{code:'TERMINAL_ORDER_UNAVAILABLE',path:'scenes',message:'frame does not exist'}]};
 const errors=authoringFeedback(document).errors;
 assert.equal(errors.length,1);
 assert.equal(errors[0].message,'Player — missing sprite');
 assert.equal(errors[0].artwork.objectId,'player_art');
 assert.equal(errors[0].artwork.entityId,'player');
 assert.ok(errors[0].technical.some(t=>t.message==='frame does not exist'));
 assert.equal(issueTarget(document,{path:'scenes[main]',message:'frame does not exist'}),null);
 document.document.assets=[{frames:[{frame_id:'deleted.frame'}]}];
 document.execution_issues=[];
 assert.deepEqual(authoringFeedback(document).errors,[]);
 document.execution_issues=[{code:'OTHER',path:'scenes',message:'unrelated failure'}];
 assert.equal(authoringFeedback(document).errors[0].message,'unrelated failure');
});
