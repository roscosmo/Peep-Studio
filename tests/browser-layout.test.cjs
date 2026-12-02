const test = require("node:test");
const assert = require("node:assert/strict");
const {
  emptyLayout,
  EditHistory,
  moveItem,
  machineFrame,
  statePositions,
  pruneLayout,
  initializeLayout,
} = require("../dist-test/browser-model/layout.js");
const {
  saveArchive,
  openArchive,
} = require("../dist-test/browser-model/projectArchive.js");
const scene = {
  scene_id: "main",
  states: [{ state_id: "start" }],
  machine_logic: {
    machines: [
      { machine_id: "main", states: ["start"] },
      { machine_id: "empty", states: [] },
    ],
    layout: { main: { x: 80, y: 80 }, empty: { x: 900, y: 100 } },
    routes: [],
  },
};
const document = { document: { project: {}, scenes: [scene] } };
test("empty and populated frames move independently without touching source", () => {
  const source = JSON.stringify(document),
    first = emptyLayout();
  const second = moveItem(first, document, scene, "machine", "empty", {
    x: 1000,
    y: 300,
  });
  assert.deepEqual(machineFrame(document, scene, second, "empty"), {
    x: 1000,
    y: 300,
    width: 610,
    height: 350,
  });
  const third = moveItem(second, document, scene, "machine", "main", {
    x: 500,
    y: 500,
  });
  assert.deepEqual(statePositions(document, scene, third).start, {
    x: 700,
    y: 600,
  });
  assert.equal(JSON.stringify(document), source);
  assert.deepEqual(first, emptyLayout());
});
test("mixed undo/redo preserves edit order, save checkpoint and branched history", () => {
  const journal = new EditHistory();
  journal.reset(emptyLayout());
  const a = moveItem(journal.layout, document, scene, "machine", "empty", {
    x: 1000,
    y: 300,
  });
  journal.record("layout", a);
  journal.markSaved();
  assert.equal(journal.dirty, false);
  journal.record("backend", a);
  journal.record(
    "layout",
    moveItem(a, document, scene, "machine", "main", { x: 500, y: 500 }),
  );
  assert.equal(journal.peek("undo").kind, "layout");
  journal.finish("undo");
  assert.equal(journal.dirty, false);
  assert.equal(journal.peek("undo").kind, "backend");
  journal.finish("undo");
  assert.equal(journal.peek("undo").kind, "layout");
  journal.finish("undo");
  assert.equal(journal.dirty, true);
  journal.finish("redo");
  assert.equal(journal.dirty, false);
  journal.record(
    "layout",
    moveItem(journal.layout, document, scene, "machine", "empty", {
      x: 50,
      y: 70,
    }),
  );
  assert.equal(journal.canRedo, false);
});
test("deleted machine metadata is pruned and restored by undo", () => {
  const journal = new EditHistory();
  const moved = moveItem(journal.layout, document, scene, "machine", "empty", {
    x: 50,
    y: 70,
  });
  journal.record("layout", moved);
  const deleted = structuredClone(document);
  deleted.document.scenes[0].machine_logic.machines.pop();
  journal.record("backend", pruneLayout(moved, deleted));
  assert.equal(journal.layout.scenes.main.machines.empty, undefined);
  journal.finish("undo");
  assert.deepEqual(journal.layout.scenes.main.machines.empty, { x: 50, y: 70 });
});
const blankZip = () => {
  const bytes = new Uint8Array(22);
  new DataView(bytes.buffer).setUint32(0, 0x06054b50, true);
  return bytes;
};
test("Studio sidecar round-trips, replaces and rejects damaged/future metadata", async () => {
  const layout = moveItem(emptyLayout(), document, scene, "machine", "empty", {
    x: 3,
    y: 4,
  });
  const written = saveArchive(blankZip(), layout),
    read = await openArchive(written);
  assert.deepEqual(read.layout, layout);
  assert.deepEqual((await openArchive(read.archive)).layout, emptyLayout());
  const replaced = await openArchive(saveArchive(written, emptyLayout()));
  assert.deepEqual(replaced.layout, emptyLayout());
  const damaged = written.slice();
  damaged[60] ^= 1;
  await assert.rejects(openArchive(damaged));
  assert.throws(
    () => saveArchive(blankZip(), { version: 2, scenes: {} }),
    /Unsupported/,
  );
  await assert.rejects(openArchive(new Uint8Array([1, 2, 3])), /Invalid/);
});

test("machine entry movement is local, follows its machine and persists through undo and archive reopen", async () => {
  const source = JSON.stringify(document);
  const journal = new EditHistory();
  const moved = moveItem(journal.layout, document, scene, "entry", "main", {
    x: 40,
    y: 220,
  });
  journal.record("layout", moved);
  assert.equal(journal.peek("undo").kind, "layout");
  assert.deepEqual(moved.scenes.main.entries.main, { x: 40, y: 220 });
  const frame = machineFrame(document, scene, moved, "main");
  assert.ok(frame.x <= 40 && frame.y <= 220);
  const groupMove = moveItem(moved, document, scene, "machine", "main", {
    x: frame.x + 100,
    y: frame.y + 80,
  });
  assert.deepEqual(groupMove.scenes.main.entries.main, { x: 140, y: 300 });
  journal.finish("undo");
  assert.deepEqual(journal.layout, emptyLayout());
  journal.finish("redo");
  assert.deepEqual(journal.layout, moved);
  const zip = new Uint8Array(22);
  new DataView(zip.buffer).setUint32(0, 0x06054b50, true);
  assert.deepEqual((await openArchive(saveArchive(zip, moved))).layout, moved);
  const deleted = structuredClone(document);
  deleted.document.scenes[0].machine_logic.machines = [];
  assert.deepEqual(pruneLayout(moved, deleted).scenes.main.entries, {});
  assert.equal(JSON.stringify(document), source);
});

test("machine frame includes measured local paths and labels; resizing is layout-only and saveable", async () => {
  const {
    resizeMachine,
    readLayout,
  } = require("../dist-test/browser-model/layout.js");
  const {
    containsMachineContent,
  } = require("../dist-test/browser-model/machineBounds.js");
  const source = JSON.stringify(document);
  const content = { x: -100, y: -50, width: 1200, height: 800 };
  const frame = machineFrame(document, scene, emptyLayout(), "main", content);
  assert.ok(containsMachineContent(frame, content));
  assert.equal(
    containsMachineContent({ ...frame, width: 400 }, content),
    false,
  );
  const originalPositions = statePositions(document, scene, emptyLayout());
  const resized = resizeMachine(emptyLayout(), document, scene, "main", {
    x: -150,
    y: -100,
    width: 1400,
    height: 1000,
  });
  assert.deepEqual(statePositions(document, scene, resized), originalPositions);
  assert.deepEqual(machineFrame(document, scene, resized, "main"), {
    x: -150,
    y: -100,
    width: 1400,
    height: 1000,
  });
  const history = new EditHistory();
  history.record("layout", resized);
  assert.equal(history.peek("undo").kind, "layout");
  history.finish("undo");
  assert.deepEqual(history.layout, emptyLayout());
  history.finish("redo");
  assert.deepEqual(history.layout, resized);
  const zip = new Uint8Array(22);
  new DataView(zip.buffer).setUint32(0, 0x06054b50, true);
  assert.deepEqual(
    (await openArchive(saveArchive(zip, resized))).layout,
    resized,
  );
  const invalid = structuredClone(resized);
  invalid.scenes.main.machineSizes.main.width = -1;
  assert.throws(() => readLayout(invalid), /Invalid machine size/);
  const moved = moveItem(
    resized,
    document,
    scene,
    "machine",
    "main",
    { x: 0, y: 0 },
    { x: -150, y: -100 },
  );
  assert.deepEqual(
    moved.scenes.main.machineSizes.main,
    resized.scenes.main.machineSizes.main,
  );
  assert.equal(JSON.stringify(document), source);
});

test("colour originals survive the actual open initialization, logic cleanup, undo/redo and resave path",async()=>{
 const {defaultConversion}=require("../dist-test/browser-model/artworkConversion.js");
 const initial=emptyLayout();initial.artworkSources={sprite:{source_base64:"iVBORw0KGgo=",settings:{...defaultConversion(),colourTones:{"081b20":2}},slice:{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0}}};
 const opened=await openArchive(saveArchive(blankZip(),initial));
 const initialized=initializeLayout(opened.layout,document);
 assert.deepEqual(initialized.artworkSources,initial.artworkSources);
 const changed=structuredClone(document);changed.document.scenes[0].machine_logic.machines.pop();
 const cleaned=pruneLayout(initialized,changed);
 assert.deepEqual(cleaned.artworkSources,initial.artworkSources);
 // Cleanup must not share mutable source recipes with prior history entries.
 cleaned.artworkSources.sprite.settings.colourTones["081b20"]=4;
 assert.equal(initialized.artworkSources.sprite.settings.colourTones["081b20"],2);
 const history=new EditHistory();history.reset(initialized);history.record("backend",cleaned);
 history.finish("undo");assert.deepEqual(history.layout.artworkSources,initial.artworkSources);
 history.finish("redo");assert.equal(history.layout.artworkSources.sprite.settings.colourTones["081b20"],4);
 const reopened=await openArchive(saveArchive(opened.archive,history.layout));
 const final=initializeLayout(reopened.layout,changed);
 assert.deepEqual(final.artworkSources,cleaned.artworkSources);
});


test("machine rebuilds keep React Flow dimensions through containment and resize", async()=>{
 const {machineNodeDimensions,expandMachineFrame}=require('../dist-test/browser-model/machineBounds.js');
 const {adoptUserNodes,nodeHasDimensions}=await import('@xyflow/system');
 const lookup=new Map(),parents=new Map();
 let frame={x:80,y:80,width:610,height:350};
 for(let i=0;i<60;i++){
  if(i===20)frame=expandMachineFrame(frame,{x:60,y:60,width:800,height:500});
  if(i===40)frame={...frame,width:1000,height:700};
  const node={id:'m:main',type:'machine',position:{x:frame.x,y:frame.y},data:{},...machineNodeDimensions(frame)};
  adoptUserNodes([node],lookup,parents);
  assert.ok(nodeHasDimensions(lookup.get(node.id)));
  assert.deepEqual(lookup.get(node.id).measured,{width:frame.width,height:frame.height});
 }
});


test("transition sections stay orthogonal, persist and undo as layout only",()=>{
 const {routePoints,moveSection,insertBend,removeBend,compactPoints}=require('../dist-test/browser-model/transitionRouting.js');
 const {setWireRoute,readLayout}=require('../dist-test/browser-model/layout.js');
 const source={x:20,y:30},target={x:300,y:160};
 const orthogonal=points=>{for(let i=1;i<points.length;i++)assert.ok(points[i].x===points[i-1].x||points[i].y===points[i-1].y);};
 for(const from of ['left','right','top','bottom'])for(const to of ['left','right','top','bottom']){
  const initial=routePoints(source,target,from,to);orthogonal(initial);
  const bent=insertBend(initial,0,from,to);orthogonal(bent);
  const moved=moveSection(bent,Math.min(1,bent.length-2),{x:123,y:234},from,to);orthogonal(moved);
  orthogonal(removeBend(bent,Math.min(1,bent.length-2),from,to));
  const saved={source,points:compactPoints(moved.slice(1,-1))};
  orthogonal(routePoints({x:40,y:50},{x:320,y:180},from,to,saved));
 }
 const route={source,points:[{x:80,y:30},{x:80,y:160}]};
 const original=JSON.stringify(document);
 const layout=setWireRoute(emptyLayout(),'main','entry:main',route);
 assert.deepEqual(readLayout(JSON.parse(JSON.stringify(layout))).scenes.main.wireRoutes['entry:main'],route);
 assert.deepEqual(pruneLayout(layout,document).scenes.main.wireRoutes['entry:main'],route);
 assert.equal(JSON.stringify(document),original);
 const history=new EditHistory();history.reset(emptyLayout());history.record('layout',layout);
 assert.equal(history.peek('undo').kind,'layout');history.finish('undo');assert.deepEqual(history.layout,emptyLayout());history.finish('redo');assert.deepEqual(history.layout,layout);
 assert.deepEqual(setWireRoute(layout,'main','entry:main',null).scenes.main.wireRoutes,{});
 assert.throws(()=>readLayout({version:1,scenes:{main:{machines:{},states:{},wireRoutes:{'entry:main':{source,points:[{x:NaN,y:0}]}}}}}));
});
test("desktop arrow fan gives each incoming wire a distinct tip and hit polygon",()=>{
 const {incomingArrow}=require('../dist-test/browser-model/graphArrowGeometry.js');
 const socket={center:{x:100,y:100},width:20,height:29,rotation:Math.PI/6};
 const ids=['a','b','c','d'];
 const arrows=ids.map(id=>incomingArrow(socket,'left',ids,id));
 assert.equal(new Set(arrows.map(a=>JSON.stringify(a.tip))).size,4);
 assert.ok(arrows.every(a=>a.hitPolygon.length>=3&&a.arrowPath.endsWith('Z')));
});

test("rendered SVG never skips a duplicated corner into a diagonal",()=>{
 const {routePoints,renderedRoute}=require('../dist-test/browser-model/transitionRouting.js');
 function verify(path){
  let previous;
  for(const match of path.matchAll(/([MLQ]) ([^MLQ]+)/g)){
   const nums=match[2].trim().split(/\s+/).map(Number),end={x:nums.at(-2),y:nums.at(-1)};
   if(match[1]==='L')assert.ok(Math.abs(previous.x-end.x)<1e-7||Math.abs(previous.y-end.y)<1e-7,`Diagonal in ${path}`);
   if(match[1]==='Q'){
    const control={x:nums[0],y:nums[1]};
    assert.ok(Math.abs(previous.x-control.x)<1e-7||Math.abs(previous.y-control.y)<1e-7);
    assert.ok(Math.abs(end.x-control.x)<1e-7||Math.abs(end.y-control.y)<1e-7);
   }
   previous=end;
  }
 }
 const bad=[{x:400,y:300},{x:430,y:300},{x:510,y:300},{x:510,y:130},{x:510,y:130},{x:480,y:130}];
 verify(renderedRoute(bad,'right').path);
 const saved={source:bad[0],points:bad.slice(1,-1)};
 for(const source of [{x:400,y:300},{x:390,y:630}])for(const target of [{x:480,y:130},{x:480.25,y:160.75}])for(const from of ['left','right','top','bottom'])for(const to of ['left','right','top','bottom']){
  for(const wire of [undefined,saved]){
   const route=renderedRoute(routePoints(source,target,from,to,wire),to);
   verify(route.path);
   for(let i=1;i<route.points.length-1;i++){
    const a=route.points[i-1],b=route.points[i],c=route.points[i+1];
    assert.ok(!((a.x===b.x&&b.x===c.x)||(a.y===b.y&&b.y===c.y)), 'Redundant/reversing segment');
   }
  }
 }
});

test("machine moves carry wired flows; rectangle overlap never attaches an unwired flow",()=>{
 const s=structuredClone(scene);
 s.machine_logic.flowchart_links=[{flowchart_id:'wired'},{flowchart_id:'loose'},{flowchart_id:'outside'}];
 s.machine_logic.routes=[{route_id:'r',machine_ref:'main',from_states:[],response:{nodes:[{kind:'call',flowchart_ref:'wired'}]}}];
 const doc={document:{project:{},scenes:[s]}};
 const layout=initializeLayout(emptyLayout(),doc),frame=machineFrame(doc,s,layout,'main');
 layout.scenes.main.flows={wired:{x:frame.x+120,y:frame.y+100},loose:{x:frame.x+180,y:frame.y+120},outside:{x:5000,y:5000}};
 const before=JSON.stringify(doc);
 const moved=moveItem(layout,doc,s,'machine','main',{x:frame.x+100,y:frame.y+80},{x:frame.x,y:frame.y});
 assert.deepEqual(moved.scenes.main.flows.wired,{x:layout.scenes.main.flows.wired.x+100,y:layout.scenes.main.flows.wired.y+80});
 assert.deepEqual(moved.scenes.main.flows.loose,layout.scenes.main.flows.loose);
 assert.deepEqual(moved.scenes.main.flows.outside,layout.scenes.main.flows.outside);
 assert.equal(JSON.stringify(doc),before);
 const h=new EditHistory();h.reset(layout);h.record('layout',moved);h.finish('undo');assert.deepEqual(h.layout,layout);h.finish('redo');assert.deepEqual(h.layout,moved);
});
test("arrow placement and order persist as a single undoable layout edit",()=>{
 const {setArrowPlacement,readLayout}=require('../dist-test/browser-model/layout.js');
 const key='start:entry-top-left:left',order=['route:b:start','route:a:start'];
 const layout=setArrowPlacement(emptyLayout(),'main','route:a:start','start','entry-top-left:left',order);
 assert.deepEqual(readLayout(JSON.parse(JSON.stringify(layout))).scenes.main.arrowOrders[key],order);
 assert.deepEqual(pruneLayout(layout,document).scenes.main.arrowOrders[key],order);
 const h=new EditHistory();h.reset(emptyLayout());h.record('layout',layout);h.finish('undo');assert.deepEqual(h.layout,emptyLayout());h.finish('redo');assert.deepEqual(h.layout,layout);
});

test("clicked action insertion preserves existing diamonds and one history step",()=>{
 const {actionInsertion,placeInsertedAction,readLayout}=require('../dist-test/browser-model/layout.js');
 const original=[.2,.5,.8];
 for(const click of [.1,.35,.65,.9,.5]){
  const inserted=actionInsertion(original,3,click);
  assert.deepEqual(inserted.positions.filter((_,i)=>i!==inserted.index),original);
  assert.ok(inserted.positions.every((p,i)=>i===0||p>inserted.positions[i-1]));
  if(click!==.5)assert.equal(inserted.positions[inserted.index],click);
 }
 const s=structuredClone(scene);s.machine_logic.routes=[{route_id:'r',from_states:['start','other']}];
 const layout=emptyLayout();layout.scenes.main={machines:{},states:{},actionPositions:{'route:r:start':[.2,.8],'route:r:other':[.3,.7]}};
 const next=placeInsertedAction(layout,s,'r','route:r:start',1,[.2,.6,.8],2);
 assert.deepEqual(next.scenes.main.actionPositions['route:r:other'],[.3,.5,.7]);
 assert.deepEqual(readLayout(JSON.parse(JSON.stringify(next))),next);
 const h=new EditHistory();h.reset(layout);h.record('backend',next);
 assert.equal(h.peek('undo').kind,'backend');h.finish('undo');assert.deepEqual(h.layout,layout);assert.equal(h.canUndo,false);h.finish('redo');assert.deepEqual(h.layout,next);
});

test("before-check placement stays independent from after-check diamonds",()=>{
 const {placeInsertedAction,readLayout}=require('../dist-test/browser-model/layout.js');
 const s=structuredClone(scene);s.machine_logic.routes=[{route_id:'r',from_states:['start','other']}];
 const layout=emptyLayout();layout.scenes.main={machines:{},states:{},actionPositions:{'route:r:start':[.7],'flow-in:r:start':[.2],'flow-in:r:other':[.3]}};
 const next=placeInsertedAction(layout,s,'r','flow-in:r:start',1,[.2,.6],1);
 assert.deepEqual(next.scenes.main.actionPositions['route:r:start'],[.7]);
 assert.deepEqual(next.scenes.main.actionPositions['flow-in:r:start'],[.2,.6]);
 assert.deepEqual(readLayout(JSON.parse(JSON.stringify(next))),next);
 const h=new EditHistory();h.reset(layout);h.record('backend',next);h.finish('undo');assert.deepEqual(h.layout,layout);h.finish('redo');assert.deepEqual(h.layout,next);
});

test("action positions on every branch survive layout serialization and history", () => {
  const {readLayout,setActionPositions,actionInsertion}=require("../dist-test/browser-model/layout.js");
  let layout=emptyLayout();
  for(const prefix of ["route","flow-in","blocked","check","when_true","when_false"]){
    const key=prefix+":behavior.patrol.turn:behavior.patrol.left";
    const inserted=actionInsertion([.2,.8],2,.6);
    assert.deepEqual(inserted.positions,[.2,.6,.8]);
    layout=setActionPositions(layout,"main",key,inserted.positions);
  }
  assert.deepEqual(readLayout(JSON.parse(JSON.stringify(layout))),layout);
  const history=new EditHistory();history.reset(emptyLayout());history.record("backend",layout);
  history.finish("undo");assert.deepEqual(history.layout,emptyLayout());
  history.finish("redo");assert.deepEqual(history.layout,layout);
});


test('Logic layers preserve wiring, shared positions, history and archive metadata',async()=>{
 const {moveTriggerLayer,removeLogicLayer,routeLayer}=require('../dist-test/browser-model/logicLayers.js');
 const {readLayout}=require('../dist-test/browser-model/layout.js');
 const doc=structuredClone(document),s=doc.document.scenes[0];
 s.machine_logic.routes=[{route_id:'short',machine_ref:'main',from_states:['start'],response:{root:'action',nodes:[{node_id:'action',kind:'actions',actions:[{kind:'sfx.play',sfx_ref:'sound'}],next:'end'},{node_id:'end',kind:'return',target_state:'start'}]}},{route_id:'long',machine_ref:'main',from_states:['start']}];
 const source=JSON.stringify(doc),initial={...emptyLayout(),logicLayers:{main:{layers:[{id:'base',name:'Main'},{id:'layer_1',name:'Long and diagonals'}],routes:{}}}};
 const journal=new EditHistory();journal.reset(initial);
 const moved=moveTriggerLayer(initial,'main','short','layer_1');journal.record('layout',moved);
 assert.equal(routeLayer(initial,'main','short'),'base');assert.equal(routeLayer(moved,'main','short'),'layer_1');assert.equal(routeLayer(moved,'main','long'),'base');
 assert.deepEqual(statePositions(doc,s,moved),statePositions(doc,s,initial));
 assert.equal(journal.peek('undo').kind,'layout');journal.finish('undo');assert.deepEqual(journal.layout,initial);journal.finish('redo');assert.deepEqual(journal.layout,moved);
 assert.deepEqual(pruneLayout(moved,doc).logicLayers,moved.logicLayers);
 const written=saveArchive(blankZip(),moved),reopened=await openArchive(written);assert.deepEqual(reopened.layout,moved);
 assert.deepEqual((await openArchive(reopened.archive)).layout,emptyLayout(),'Studio sidecar is removed from the runtime import');
 const together=moveTriggerLayer(moved,'main','long','layer_1');assert.equal(routeLayer(together,'main','long'),'layer_1');
 const removed=removeLogicLayer(together.logicLayers.main,'layer_1');assert.deepEqual(removed.routes,{short:'base',long:'base'});assert.equal(removed.layers.length,1);
 assert.equal(JSON.stringify(doc),source,'Layer operations preserve authored action order and connections byte-for-byte');
 assert.throws(()=>readLayout({...initial,logicLayers:{main:{layers:[{id:'base',name:'Main'}],routes:{short:'missing'}}}}),/Invalid trigger layer/);
});


test('unused diagonal layer assignments round-trip without creating source responses',async()=>{
 const {moveControlLayer,controlLayer,removeLogicLayer}=require('../dist-test/browser-model/logicLayers.js');
 const {readLayout}=require('../dist-test/browser-model/layout.js');
 const initial={...emptyLayout(),logicLayers:{main:{layers:[{id:'base',name:'Main'},{id:'layer_1',name:'Diagonals'}],routes:{}}}};
 let moved=initial;
 for(const source of ['UP_LEFT','UP_RIGHT','DOWN_LEFT','DOWN_RIGHT'])moved=moveControlLayer(moved,'main','start','draft:JOY_'+source+':press','layer_1');
 assert.equal(controlLayer(moved,'main','start','draft:JOY_UP_LEFT:press'),'layer_1');
 assert.equal(controlLayer(moved,'main','other','draft:JOY_UP_LEFT:press'),'base','Controls are scoped to each State');
 assert.deepEqual(pruneLayout(moved,document).logicLayers,moved.logicLayers);
 assert.deepEqual((await openArchive(saveArchive(blankZip(),moved))).layout,moved);
 const removed=removeLogicLayer(moved.logicLayers.main,'layer_1');assert.ok(Object.values(removed.controls.start).every(layer=>layer==='base'));
 const exposed={...moved,scenes:{main:{machines:{},states:{},exposed:{start:['JOY_UP_LEFT:press','JOY_DOWN_RIGHT:press']}}}};
 assert.deepEqual(readLayout(exposed),exposed,'Diagonal controller exposure can be saved');
 assert.throws(()=>readLayout({...initial,logicLayers:{main:{...initial.logicLayers.main,controls:{start:{'draft:JOY_UP_LEFT:press':'missing'}}}}}),/Invalid control layer/);
 assert.deepEqual(initial.logicLayers.main.routes,{});
});


test('mixed trigger batches move as one layout history step and keep State-scoped controls distinct',async()=>{
 const {toggleTriggerPick,moveTriggerSelection}=require('../dist-test/browser-model/triggerSelection.js');
 const base={...emptyLayout(),logicLayers:{main:{layers:[{id:'base',name:'Main'},{id:'layer_1',name:'Inputs'}],routes:{}}}};
 const authored={stateId:'start',routeId:'response_1'},a={stateId:'start',routeId:'draft:JOY_UP_LEFT:press'},b={stateId:'other',routeId:a.routeId};
 let picks=toggleTriggerPick([],authored);picks=toggleTriggerPick(picks,a);picks=toggleTriggerPick(picks,b);assert.equal(picks.length,3);
 assert.equal(toggleTriggerPick(picks,{...authored,stateId:'other'}).length,2,'One response identity is never duplicated across States');
 const before=JSON.stringify(base),moved=moveTriggerSelection(base,'main',picks,'layer_1');
 const history=new EditHistory();history.reset(base);history.record('layout',moved);
 assert.equal(moved.logicLayers.main.routes.response_1,'layer_1');
 assert.equal(moved.logicLayers.main.controls.start[a.routeId],'layer_1');assert.equal(moved.logicLayers.main.controls.other[b.routeId],'layer_1');
 history.finish('undo');assert.deepEqual(history.layout,base);assert.equal(history.canUndo,false,'The entire move has one undo step');
 history.finish('redo');assert.deepEqual(history.layout,moved);
 assert.deepEqual((await openArchive(saveArchive(blankZip(),moved))).layout,moved);
 assert.equal(JSON.stringify(base),before);
});


test('input visibility preserves source, legacy layers and shared wiring through archive reopen',async()=>{
 const {inputLayers,toggleInputLayer,inputRouteVisible}=require('../dist-test/browser-model/inputVisibility.js');
 const {readLayout}=require('../dist-test/browser-model/layout.js');
 const s={...structuredClone(scene),objects:[],joystick_policy:'four_way',joystick_profile:'neutral_gesture_v1',input_actions:[{action_id:'a',logical_source:'BUTTON_A',event_kind:'short_press'}]};
 s.machine_logic.routes=[{route_id:'short',event_ref:'a',from_states:['start'],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:'start'}]}}];
 const before=JSON.stringify(s),base={...emptyLayout(),logicLayers:{main:{layers:[{id:'base',name:'Main'},{id:'layer_1',name:'Other'}],routes:{short:'layer_1'}}}};
 assert.deepEqual(inputLayers(s,base,'start','BUTTON_A:short_press'),['layer_1']);
 const both=toggleInputLayer(s,base,'start','BUTTON_A:short_press','base');
 assert.deepEqual(inputLayers(s,both,'start','BUTTON_A:short_press'),['layer_1','base']);
 const hidden=toggleInputLayer(s,both,'start','BUTTON_A:short_press','layer_1');
 assert.equal(inputRouteVisible(s,hidden,'start','short','layer_1'),false);assert.equal(inputRouteVisible(s,hidden,'start','short','base'),true);
 const long=toggleInputLayer(s,hidden,'start','BUTTON_A:hold','layer_1');
 assert.deepEqual(inputLayers(s,long,'start','BUTTON_A:hold'),['layer_1']);
 const reopened=(await openArchive(saveArchive(blankZip(),long))).layout;assert.deepEqual(reopened,long);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>readLayout({...base,logicLayers:{main:{...base.logicLayers.main,inputs:{start:{'BUTTON_A:press':['unknown']}}}}}),/Invalid input visibility/);
});
