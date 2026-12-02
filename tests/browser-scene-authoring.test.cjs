const {test}=require('node:test'),assert=require('node:assert/strict');
const a=require('../dist-test/browser-scene-model/sceneAuthoring.js');
const {EntryThumbnails}=require('../dist-test/browser-scene-model/entryThumbnails.js');
const {graphCrossings}=require('../dist-test/browser-scene-model/graphCrossings.js');
const {planSceneFlowRoutes}=require('../dist-test/browser-scene-model/sceneFlowRouting.js');
const {EditHistory,readLayout,pruneLayout}=require('../dist-test/browser-scene-model/layout.js');
const {authoringFeedback}=require('../dist-test/browser-scene-model/authoringFeedback.js');
const pending=require('../dist-test/browser-scene-model/pendingGoTo.js');
const frame={width:8,height:8,row_stride_bytes:1,data_base64:'AAAAAAAAAAA='};

test('unfinished Go to Scene wires preserve actions, persist, move between drafts and materialize only after an explicit destination',()=>{
 const route={route_id:'a',machine_ref:'main',event_ref:'input_a',from_states:['start'],response:{root:'action',nodes:[{node_id:'action',kind:'actions',actions:[{kind:'set_variable',variable_ref:'score',operation:'add',value:1}],next:'end'},{node_id:'end',kind:'return',target_state:'start'}]}};
 const scene={scene_id:'main',states:[{state_id:'start'}],objects:[],input_actions:[],scene_exits:[{scene_exit_id:'exit_1',display_name:'Leave',target_scene:'garden'}],machine_logic:{machines:[{machine_id:'main',states:['start']}],routes:[route]}};
 const wire={routeId:'a'},unfinished=pending.unfinishGoToSource(scene,wire)[0].route;assert.deepEqual(unfinished.response.nodes[0].actions,route.response.nodes[0].actions);assert.ok(!Object.hasOwn(unfinished.response.nodes[1],'target_state'));assert.ok(!unfinished.response.nodes.some(n=>n.scene_exit_ref));
 const staged={...scene,machine_logic:{...scene.machine_logic,routes:[unfinished]}};assert.ok(pending.pendingGoToActive(staged,wire));
 const layout={version:1,scenes:{main:{machines:{},states:{}}},goToDrafts:{main:{draft_a:{name:'Leave',position:{x:400,y:100}},draft_b:{name:'Other',position:{x:500,y:100}}}}};
 const connected=pending.connectPendingGoTo(layout,'main','draft_a',wire),moved=pending.connectPendingGoTo(connected,'main','draft_b',wire);assert.equal(connected.goToDrafts.main.draft_a.connections.length,1);assert.equal(moved.goToDrafts.main.draft_a.connections.length,0);assert.deepEqual(readLayout(JSON.parse(JSON.stringify(moved))).goToDrafts,moved.goToDrafts);
 const command=pending.finishPendingGoTo(staged,moved.goToDrafts.main.draft_b,'exit_1')[0],end=command.route.response.nodes.find(n=>n.node_id==='end');assert.equal(end.target_scene,'garden');assert.equal(end.scene_exit_ref,'exit_1');assert.deepEqual(command.route.response.nodes[0].actions,route.response.nodes[0].actions);
 const done={...staged,machine_logic:{...staged.machine_logic,routes:[command.route]}};assert.equal(pending.pendingGoToActive(done,wire),false);assert.equal(pruneLayout(moved,{document:{project:{},scenes:[done]}}).goToDrafts.main.draft_b.connections.length,0);
 assert.throws(()=>readLayout({...layout,goToDrafts:{main:{draft_a:{...layout.goToDrafts.main.draft_a,connections:[{routeId:'../invalid'}]}}}}));
});

test('pending callable Out and Blocked materialize together without one branch overwriting the other',()=>{
 const route={route_id:'response_1',machine_ref:'main',event_ref:'input_a',from_states:['start'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'helper',arguments:{},continuations:{out:'out_end',blocked:'blocked_end'}},{node_id:'out_end',kind:'return',target_state:null},{node_id:'blocked_end',kind:'return',target_state:null}]}};
 let scene={scene_id:'main',states:[{state_id:'start'}],objects:[],input_actions:[],scene_exits:[{scene_exit_id:'exit_1',display_name:'Leave',target_scene:'garden'}],machine_logic:{machines:[{machine_id:'main',states:['start']}],routes:[route]}};
 const connections=[{routeId:'response_1',flowId:'helper',output:'out'},{routeId:'response_1',flowId:'helper',output:'blocked'}];
 for(const wire of connections){const command=pending.unfinishGoToSource(scene,wire)[0];scene={...scene,machine_logic:{...scene.machine_logic,routes:[command.route]}};}
 assert.ok(connections.every(w=>pending.pendingGoToActive(scene,w)));
 const commands=pending.finishPendingGoTo(scene,{name:'Leave',position:{x:0,y:0},connections},'exit_1');assert.equal(commands.length,2);const response=commands[1].route.response,call=response.nodes.find(n=>n.kind==='call');for(const output of ['out','blocked']){const end=response.nodes.find(n=>n.node_id===call.continuations[output]);assert.equal(end.target_scene,'garden');assert.equal(end.scene_exit_ref,'exit_1');}
});

test('deleting a Scene prunes its owned editor metadata and undo restores it without touching independent assets',()=>{
 const source={scene_id:'main',display_name:'Main',states:[],objects:[],input_actions:[],scene_exits:[],machine_logic:{machines:[],routes:[]}},garden={...source,scene_id:'garden'};
 const before={document:{project:{entry_scene:'main'},scenes:[source,garden]}},after={document:{project:{entry_scene:'main'},scenes:[source]}};
 const layout={version:1,scenes:{garden:{machines:{main:{x:50,y:80}},states:{}}},sceneOverview:{positions:{'$entry':{x:0,y:0},main:{x:300,y:100},garden:{x:800,y:200}},ports:{'garden:entry':{x:0,y:.5}}},goToDrafts:{garden:{draft_goto_1:{name:'Unfinished exit',position:{x:200,y:300},machineId:'main'}}},objectNameModes:{garden:{visual:'manual'}},mapNames:{world:'Retained map'}};
 assert.deepEqual(a.deleteSceneCommand(before,'garden'),{kind:'scene.delete',scene_id:'garden'});assert.throws(()=>a.deleteSceneCommand(after,'garden'));
 const pruned=pruneLayout(layout,after,before);assert.ok(!pruned.scenes.garden&&!pruned.goToDrafts.garden&&!pruned.objectNameModes.garden);assert.ok(!pruned.sceneOverview.positions.garden&&!pruned.sceneOverview.ports['garden:entry']);assert.deepEqual(pruned.mapNames,layout.mapNames);assert.deepEqual(pruned.sceneOverview.positions.main,layout.sceneOverview.positions.main);
 const history=new EditHistory();history.reset(layout);history.record('backend',pruned,false,1,'garden');assert.equal(history.peek('undo').deletedScene,'garden');history.finish('undo');assert.deepEqual(history.layout,layout);history.finish('redo');assert.deepEqual(history.layout,pruned);
});

test('missing Scene diagnostics name the authored exit and preserve both declaration and response paths',()=>{
 const exit={scene_exit_id:'door',display_name:'Go to Scene',target_scene:'deleted'},route={route_id:'response_1',machine_ref:'main',event_ref:'a',from_states:['start'],response:{root:'end',nodes:[{node_id:'end',kind:'return',scene_exit_ref:'door',target_scene:'deleted'}]}};
 const scene={scene_id:'main',display_name:'Main',states:[],objects:[],input_actions:[],scene_exits:[exit],machine_logic:{machines:[],routes:[route]}},paths=['scenes[main].scene_exits[0].target_scene','scenes[main].machine_logic.routes[0].response.nodes[0].target_scene'];
 const doc={document:{project:{entry_scene:'main'},scenes:[scene]},execution_issues:paths.map(path=>({code:'AUTHORING_REFERENCE_UNRESOLVED',path,message:"Scene 'deleted' does not exist"}))};
 const feedback=authoringFeedback(doc,{'main:door':'Visit garden'});assert.equal(feedback.errors.length,0);assert.equal(feedback.unfinished.length,1);assert.equal(feedback.unfinished[0].location,'Main / Visit garden');assert.equal(feedback.unfinished[0].sceneExitId,'door');assert.deepEqual(feedback.unfinished[0].technical.map(i=>i.path),paths);
 const empty=authoringFeedback({document:{project:{entry_scene:null},scenes:[]},execution_issues:[{code:'AUTHORING_REFERENCE_UNRESOLVED',path:'project.entry_scene',message:'Entry missing'}]}).errors[0];assert.match(empty.guidance,/Place a Scene/);assert.equal(empty.packageEntry,true);
});
test('Scene creation requests only an empty V2 Scene; view fallback never mutates source',()=>{
 assert.deepEqual(a.newSceneCommand(),{kind:'scene.add',display_name:'New Scene',scene_schema_version:2});
 const s={scene_id:'returned_identity',display_name:'Garden',objects:[],states:[],input_actions:[]},before=JSON.stringify(s);
 assert.equal(a.sceneEditingView(s).machine_logic.machines.length,0);assert.equal(JSON.stringify(s),before);
 const d={document:{project:{entry_scene:'main'},scenes:[s]}};
 assert.deepEqual(a.renameScene(s,' Lawn '),{kind:'scene.rename',scene_id:s.scene_id,display_name:'Lawn'});
 assert.throws(()=>a.renameScene(s,' '));assert.throws(()=>a.setPackageEntry(d,'missing'));
 assert.equal(a.setPackageEntry(d,s.scene_id).scene_id,s.scene_id);
 assert.equal(a.addedScene({document:{scenes:[]}},d).scene_id,s.scene_id);
});
test('Scene layout and socket geometry survive history and reopening without creating runtime source',()=>{
 const doc={document:{project:{},scenes:[{scene_id:'main',display_name:'Main',objects:[],states:[],input_actions:[]}]}};
 const source=JSON.stringify(doc),layout={version:1,scenes:{},sceneOverview:{positions:{main:{x:120,y:340}},ports:{'main:entry':{x:.4,y:0}}}};
 const history=new EditHistory();history.reset(layout);history.record('layout',{...layout,sceneOverview:{...layout.sceneOverview,positions:{main:{x:400,y:500}}}});
 history.finish('undo');assert.equal(history.layout.sceneOverview.positions.main.x,120);history.finish('redo');
 assert.deepEqual(readLayout(JSON.parse(JSON.stringify(history.layout))).sceneOverview,history.layout.sceneOverview);
 assert.deepEqual(pruneLayout(layout,doc).sceneOverview,layout.sceneOverview);assert.equal(JSON.stringify(doc),source);
 assert.throws(()=>a.readSceneOverview({positions:{},ports:{bad:{x:.5,y:.5}}}));
});
test('thumbnail work is explicit; rename/layout/entry changes retain cached frames and affected edits invalidate selectively',()=>{
 const cache=new EntryThumbnails(),ids=['main','garden'];cache.accept(cache.capture(ids),ids.map(scene_id=>({scene_id,framebuffer:frame})));
 cache.changed(ids,[a.renameScene({scene_id:'main'},'Title'),{kind:'project.set_entry_scene',scene_id:'garden'},{kind:'scene.add'}]);
 assert.equal(cache.get('main').stale,false);assert.equal(cache.get('garden').stale,false);
 const ticket=cache.capture(ids);cache.changed(ids,[{kind:'object.set_defaults',scene_id:'garden'}]);cache.accept(ticket,ids.map(scene_id=>({scene_id,framebuffer:{...frame}})));
 assert.equal(cache.get('main').stale,false);assert.equal(cache.get('garden').stale,true);
 cache.changed(ids,[{kind:'asset.upsert'}]);assert.equal(cache.get('main').stale,true);
 const old=cache.capture(ids);cache.reset();cache.accept(old,[{scene_id:'main',framebuffer:frame}]);assert.equal(cache.get('main'),undefined);
 const many=Array.from({length:50},(_,i)=>'scene_'+i);cache.accept(cache.capture(many),many.map(scene_id=>({scene_id,framebuffer:frame})));assert.equal(many.filter(id=>cache.get(id)).length,32);
});
test('jump bridges belong to a stable edge and never indicate a shared endpoint',()=>{
 const h=[{x:0,y:50},{x:100,y:50}],v=[{x:50,y:0},{x:50,y:100}];
 assert.deepEqual(graphCrossings('b',h,[{id:'a',points:v}]),[{point:{x:50,y:50},horizontal:true}]);
 assert.deepEqual(graphCrossings('a',v,[{id:'b',points:h}]),[]);
 assert.deepEqual(graphCrossings('b',[{x:50,y:50},{x:100,y:50}],[{id:'a',points:v}]),[]);
});
test('a package entry approaching the top of a Scene routes around an unrelated Scene card',()=>{
 const obstacles=[{id:'entry',x:0,y:195,width:150,height:50},{id:'main',x:320,y:80,width:300,height:290},{id:'garden',x:600,y:600,width:300,height:290}];
 const route=planSceneFlowRoutes([{id:'entry-link',sourceNode:'entry',targetNode:'garden',source:{x:150,y:220},target:{x:750,y:600},sourceSide:'right',targetSide:'top'}],obstacles)['entry-link'].route;
 for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i];if(a.y===b.y)assert.ok(a.y<62||a.y>388||Math.max(a.x,b.x)<=302||Math.min(a.x,b.x)>=638,'Horizontal segment crosses Main');else assert.ok(a.x<302||a.x>638||Math.max(a.y,b.y)<=62||Math.min(a.y,b.y)>=388,'Vertical segment crosses Main');}
});

test('boundary dragging maps zoomed client coordinates to all four sides without mutating source',()=>{
 const {boundaryPointer,boundaryStep}=require('../dist-test/browser-scene-model/boundaryLayout.js');
 for(const scale of [.5,.75,1,1.5,2]){
  const rect={left:100,top:80,width:300*scale,height:290*scale};
  for(const p of [{x:0,y:.5},{x:.5,y:0},{x:1,y:.5},{x:.5,y:1}])assert.deepEqual(boundaryPointer({x:rect.left+p.x*rect.width,y:rect.top+p.y*rect.height},rect),p);
  assert.deepEqual(boundaryPointer({x:rect.left-200,y:rect.top-200},rect),{x:0,y:.08});
 }
 let p={x:0,y:.5};for(let i=0;i<100;i++)p=boundaryStep(p,1);
 assert.ok(Math.abs(p.x)<1e-10&&Math.abs(p.y-.5)<1e-10,'Keyboard navigation completes the boundary');
});

test('boundary gesture previews without commits, commits once on release, and cancels without history',()=>{
 const {BoundaryDrag}=require('../dist-test/browser-scene-model/boundaryLayout.js');
 const g=new BoundaryDrag(),previews=[],commits=[],rect={left:0,top:0,width:300,height:290};
 const begin=()=>g.begin(1,{x:18,y:145},{x:0,y:.5},rect,p=>previews.push(p),p=>commits.push(p));
 begin();g.move(2,{x:150,y:0});assert.equal(previews.length,0,'Other pointers cannot move this endpoint');
 g.move(1,{x:19,y:146});assert.equal(previews.length,0,'A click does not reposition');
 for(let x=40;x<=150;x+=10)g.move(1,{x,y:0});
 assert.equal(commits.length,0,'Preview makes no history entries');g.finish(2);assert.equal(commits.length,0);
 g.finish(1);g.finish(1);assert.deepEqual(commits,[{x:.5,y:0}]);assert.equal(previews.at(-1),null);
 begin();g.move(1,{x:300,y:145});g.cancel();g.finish(1);assert.equal(commits.length,1,'Escape/cancel/lost capture does not commit');assert.equal(previews.at(-1),null);
 begin();g.finish(1);assert.equal(commits.length,1,'Click does not commit');
});

test('Scene exits create explicit destinations and restart; binding retains actions and stable endpoint identity',()=>{
 const exits=require('../dist-test/browser-scene-model/sceneExits.js'),model=require('../dist-test/browser-scene-model/model.js');
 const route={route_id:'a',machine_ref:'main',event_ref:'a',from_states:['start'],response:{root:'work',nodes:[{node_id:'work',kind:'actions',actions:[{kind:'variable.set',variable_ref:'score',value:4}],next:'unconnected'},{node_id:'end',kind:'return'}]}};
 const scene={scene_id:'main',display_name:'Main',scene_exits:[{scene_exit_id:'door',display_name:'Door',target_scene:'garden'}],input_actions:[],states:[{state_id:'start'}],machine_logic:{machines:[{machine_id:'main',states:['start']}],routes:[route]}};
 const doc={document:{scenes:[scene,{scene_id:'garden'}]}};const before=JSON.stringify(scene);
 assert.deepEqual(exits.createSceneExit(doc,'main','garden'),{kind:'scene_exit.add',scene_id:'main',target_scene:'garden',display_name:'New exit'});
 assert.deepEqual(exits.createSceneExit(doc,'main','main'),{kind:'scene.restart.add',scene_id:'main',display_name:'New exit'});
 assert.throws(()=>exits.createSceneExit(doc,'main','missing'));
 const bound=exits.bindSceneExit(scene,'a','door');assert.equal(bound.route.response.nodes[0].next,'end');assert.deepEqual(bound.route.response.nodes[0].actions,route.response.nodes[0].actions);
 assert.equal(bound.route.response.nodes[1].scene_exit_ref,'door');assert.equal(model.routeDestination(bound.route),'exit:door');assert.equal(JSON.stringify(scene),before);
 const next={...scene,machine_logic:{...scene.machine_logic,routes:[bound.route]}};
 assert.equal(exits.exitUses(next,'door')[0].nodeId,'end');assert.throws(()=>exits.deleteSceneExit(next,'door'),/Disconnect/);
 const disconnected=exits.disconnectSceneEnding(next,'a','end');assert.equal(disconnected.route.response.nodes[0].next,'unconnected');assert.equal(disconnected.route.response.nodes[1].scene_exit_ref,undefined);assert.deepEqual(disconnected.route.response.nodes[0].actions,route.response.nodes[0].actions);
 const state=model.connectRoute(next,'a','start');assert.equal(state.route.response.nodes[1].scene_exit_ref,undefined);assert.equal(state.route.response.nodes[1].target_scene,undefined);assert.equal(state.route.response.nodes[1].target_state,'start');
 const d=model.disconnectRoute(next,'a');assert.equal(d.route.response.nodes[1].scene_exit_ref,undefined);
 assert.throws(()=>exits.retargetSceneExit(doc,'main','door','main'),/Restart/);
 assert.deepEqual(exits.retargetSceneExit(doc,'main','door','garden'),{kind:'scene_exit.set_target',scene_id:'main',scene_exit_id:'door',target_scene:'garden'});
});

test('Scene-ending edits preserve independent branches and reject shared behaviour ownership',()=>{
 const exits=require('../dist-test/browser-scene-model/sceneExits.js');
 const route={route_id:'branch',machine_ref:'main',response:{root:'check',nodes:[{node_id:'check',kind:'decision',condition:{kind:'literal',value:true},when_true:{next:'yes'},when_false:{next:'no'}},{node_id:'yes',kind:'return',target_state:'win'},{node_id:'no',kind:'return'}]}};
 const scene={scene_id:'main',scene_exits:[{scene_exit_id:'door',target_scene:'garden'}],machine_logic:{routes:[route]}};
 const command=exits.bindSceneExit(scene,'branch','door','yes');assert.deepEqual(command.route.response.nodes[2],route.response.nodes[2]);assert.equal(command.route.response.nodes[1].target_state,undefined);
 const source={...scene,machine_logic:{routes:[command.route]}};const removed=exits.disconnectSceneEnding(source,'branch','yes');assert.equal(removed.route.response.nodes[0].when_true.next,'unconnected');assert.equal(removed.route.response.nodes[0].when_false.next,'no');
 assert.throws(()=>exits.bindSceneExit({...scene,machine_logic:{routes:[{...route,machine_ref:'behavior.shared'}]}},'branch','door','yes'),/Shared behaviour/);
});

test('local Scene exit positions survive layout read and prune independently of source',()=>{
 const {readLayout,pruneLayout}=require('../dist-test/browser-scene-model/layout.js');
 const doc={document:{project:{},scenes:[{scene_id:'main',objects:[],states:[],scene_exits:[{scene_exit_id:'door',target_scene:'garden'}],machine_logic:{machines:[],routes:[]}}]}};
 const l={version:1,scenes:{main:{machines:{},states:{},exitNodes:{door:{x:900,y:150},removed:{x:500,y:500}}}}};
 assert.deepEqual(readLayout(l).scenes.main.exitNodes,l.scenes.main.exitNodes);assert.deepEqual(pruneLayout(l,doc).scenes.main.exitNodes,{door:{x:900,y:150}});
});


test('flow Scene endings wire the chosen output while preserving sibling outputs and actions',()=>{
 const {bindFlowSceneExit,defaultSceneExitPoint,freeSceneExitPoint}=require('../dist-test/browser-scene-model/sceneExits.js');
 const route={route_id:'r',machine_ref:'main',response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',continuations:{out:'action',blocked:'unconnected',bonus:'stay'}},{node_id:'action',kind:'actions',actions:[{kind:'play_sfx',cue_ref:'sound'}],next:'unconnected'},{node_id:'stay',kind:'return'}]}};
 const scene={scene_id:'main',scene_exits:[{scene_exit_id:'door',target_scene:'garden'}],machine_logic:{routes:[route]}};
 const command=bindFlowSceneExit(scene,'r','flow','blocked','door');assert.equal(command.route.response.nodes[0].continuations.out,'action');assert.equal(command.route.response.nodes[0].continuations.bonus,'stay');assert.equal(command.route.response.nodes.at(-1).scene_exit_ref,'door');assert.deepEqual(command.route.response.nodes[1],route.response.nodes[1]);
 const out=bindFlowSceneExit(scene,'r','flow','out','door');assert.equal(out.route.response.nodes[0].continuations.blocked,'unconnected');assert.equal(out.route.response.nodes[1].next,out.route.response.nodes.at(-1).node_id);assert.deepEqual(out.route.response.nodes[1].actions,route.response.nodes[1].actions);
 assert.throws(()=>bindFlowSceneExit(scene,'r','flow','missing','door'));
 const positions=Array.from({length:32},(_,i)=>defaultSceneExitPoint(i));assert.equal(new Set(positions.map(p=>JSON.stringify(p))).size,32);assert.ok(positions.every(p=>p.x===0||p.x===1||p.y===0||p.y===1));
 assert.ok(freeSceneExitPoint([...positions,{x:0,y:.5}]));const free=freeSceneExitPoint([{x:.6,y:1},{x:0,y:.5}]);assert.ok(free);assert.ok(Math.hypot((free.x-.6)*270,(free.y-1)*190)>=40);assert.deepEqual(defaultSceneExitPoint(0),{x:.25,y:1});
});

test('adding and deleting neighbouring Scene exits preserves existing socket positions and removes stale metadata',()=>{
 const scene=exits=>({scene_id:'main',input_actions:[],objects:[],states:[],scene_exits:exits.map(id=>({scene_exit_id:id,display_name:id,target_scene:'garden'})),machine_logic:{machines:[],routes:[]}});
 const doc=exits=>({document:{project:{},scenes:[scene(exits),{...scene([]),scene_id:'garden'}]}});
 const before=doc(['first','second']),after=doc(['second','third']),layout={version:1,scenes:{},sceneOverview:{positions:{main:{x:320,y:80}},ports:{}}};
 const next=pruneLayout(layout,after,before);assert.deepEqual(next.sceneOverview.ports['main:exit:main:second'],{x:.75,y:1});assert.equal(next.sceneOverview.ports['main:exit:main:first'],undefined);assert.notDeepEqual(next.sceneOverview.ports['main:exit:main:second'],next.sceneOverview.ports['main:exit:main:third']);
 assert.deepEqual(layout.sceneOverview.ports,{});
});

test('unfinished primary flow reuses its return placeholder; disconnecting a sibling leaves no orphan terminal',()=>{
 const {bindFlowSceneExit,disconnectSceneEnding}=require('../dist-test/browser-scene-model/sceneExits.js'),{linearResponse}=require('../dist-test/browser-scene-model/model.js');
 const route={route_id:'r',machine_ref:'main',event_ref:'a',from_states:['start'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',continuations:{out:'unconnected',blocked:'unconnected'}},{node_id:'destination',kind:'return'}]}};
 const scene={scene_id:'main',scene_exits:[{scene_exit_id:'door',target_scene:'garden'}],machine_logic:{machines:[{machine_id:'main',states:['start']}],routes:[route]}};
 const main=bindFlowSceneExit(scene,'r','flow','out','door');assert.equal(main.route.response.nodes.length,2);assert.equal(linearResponse(main.route).terminal.node_id,'destination');
 let staged={...scene,machine_logic:{...scene.machine_logic,routes:[main.route]}};
 const blocked=bindFlowSceneExit(staged,'r','flow','blocked','door');const nodeId=linearResponse(blocked.route).blockedTerminal.node_id;staged={...scene,machine_logic:{...scene.machine_logic,routes:[blocked.route]}};
 const removed=disconnectSceneEnding(staged,'r',nodeId);assert.ok(linearResponse(removed.route));assert.equal(removed.route.response.nodes.length,2);assert.equal(linearResponse(removed.route).blockedConnected,false);assert.equal(linearResponse(removed.route).terminal.scene_exit_ref,'door');
});

test('flow Scene endings can be retargeted to local States without mixing terminal kinds',()=>{
 const {connectFlowOutput,connectBlockedOutput}=require('../dist-test/browser-scene-model/flowAuthoring.js');
 const route={route_id:'r',machine_ref:'main',response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',continuations:{out:'yes',blocked:'no'}},{node_id:'yes',kind:'return',scene_exit_ref:'door',target_scene:'garden'},{node_id:'no',kind:'return',scene_exit_ref:'door',target_scene:'garden'}]}};
 const scene={scene_id:'main',states:[{state_id:'start'}],machine_logic:{machines:[{machine_id:'main',states:['start']}],routes:[route]}};
 for(const [output,fn] of [['out',()=>connectFlowOutput(scene,'flow','out','start')],['blocked',()=>connectBlockedOutput(scene,'flow','start')]]){const command=fn()[0],node=command.route.response.nodes.find(n=>n.node_id===(output==='out'?'yes':'no'));assert.equal(node.target_state,'start');assert.equal(node.target_scene,undefined);assert.equal(node.scene_exit_ref,undefined);}
 const compatibility=structuredClone(scene);delete compatibility.machine_logic.routes[0].response.nodes[1].scene_exit_ref;assert.throws(()=>connectFlowOutput(compatibility,'flow','out','start'),/preserved/);
});

test('the actual edit cleanup preserves a disconnected primary flow ending as editable unfinished source',()=>{
 const {disconnectSceneEnding}=require('../dist-test/browser-scene-model/sceneExits.js'),{linearResponse}=require('../dist-test/browser-scene-model/model.js'),{cleanFlowEndpointCommands}=require('../dist-test/browser-scene-model/flowEndpoints.js');
 const route={route_id:'r',machine_ref:'main',response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',continuations:{out:'destination',blocked:'blocked'}},{node_id:'destination',kind:'return',scene_exit_ref:'door',target_scene:'garden'},{node_id:'blocked',kind:'return'}]}};
 const scene={scene_id:'main',machine_logic:{routes:[route]}};const commands=cleanFlowEndpointCommands([disconnectSceneEnding(scene,'r','destination')]);const path=linearResponse(commands[0].route);assert.ok(path);assert.equal(path.connected,false);assert.equal(path.terminal.scene_exit_ref,undefined);assert.equal(path.blockedConnected,true);
});


test('exit names preserve stable source identity, stay independent of destinations and round-trip local history',()=>{
 const {namedExit,exitName,createSceneExit}=require('../dist-test/browser-scene-model/sceneExits.js');
 const scene={scene_id:'main',scene_exits:[{scene_exit_id:'door',display_name:'Old name',target_scene:'garden'}],states:[],objects:[],machine_logic:{machines:[],routes:[]}},doc={document:{project:{},scenes:[scene,{scene_id:'garden',states:[],objects:[]}]}};
 const before=JSON.stringify(doc),names=namedExit({},'main','door',' Start game ');assert.equal(exitName(scene,scene.scene_exits[0],names),'Start game');
 const layout={version:1,scenes:{},sceneExitNames:names},history=new EditHistory();history.reset({version:1,scenes:{}});history.record('layout',layout);assert.deepEqual(readLayout(layout).sceneExitNames,names);assert.deepEqual(pruneLayout(layout,doc).sceneExitNames,names);history.finish('undo');assert.equal(history.layout.sceneExitNames,undefined);history.finish('redo');assert.deepEqual(history.layout.sceneExitNames,names);assert.equal(JSON.stringify(doc),before);
 assert.equal(createSceneExit(doc,'main','garden','Start game').display_name,'Start game');assert.throws(()=>namedExit({},'main','door',' '));assert.throws(()=>readLayout({...layout,sceneExitNames:{'__proto__':'bad','main:door':''}}));
});

test('all exit origins retain machine, State, trigger, branch and exact terminal identity',()=>{
 const {exitUses}=require('../dist-test/browser-scene-model/sceneExits.js');
 const route={route_id:'score',machine_ref:'rules',event_ref:'a',from_states:['playing'],response:{root:'check',nodes:[{node_id:'check',kind:'decision',label:'Score reached',when_true:{label:'Won',next:'win'},when_false:{label:'Continue',next:'stay'}},{node_id:'win',kind:'return',scene_exit_ref:'results',target_scene:'results'},{node_id:'stay',kind:'return'}]}};
 const scene={scene_id:'game',display_name:'Game',states:[{state_id:'playing',display_name:'Playing'}],input_actions:[{action_id:'a',logical_source:'BUTTON_A'}],machine_logic:{machines:[{machine_id:'rules',display_name:'Round rules'},{machine_id:'health',display_name:'Health'}],routes:[route,{...route,route_id:'loss',machine_ref:'health',event_ref:'b',response:{root:'lose',nodes:[{node_id:'lose',kind:'return',scene_exit_ref:'results',target_scene:'results'}]}}],events:[{event_id:'b',display_name:'Player defeated'}]}};
 const before=JSON.stringify(scene),uses=exitUses(scene,'results');assert.equal(uses.length,2);assert.equal(uses[0].origin,'Round rules / Playing / A pressed');assert.deepEqual(uses[0].branches,['Score reached · Won']);assert.equal(uses[1].origin,'Health / Playing / Player defeated');assert.equal(uses[0].nodeId,'win');assert.match(uses[0].path,/routes\[score\].response.nodes\[win\]/);assert.equal(JSON.stringify(scene),before);
});


test('Scene routes leave the source and approach the target without crossing either card interior',()=>{
 const obstacles=[{id:'source',x:0,y:0,width:320,height:240},{id:'target',x:600,y:470,width:320,height:240}];
 for(const source of [{x:80,y:240},{x:240,y:240}]){
  const route=planSceneFlowRoutes([{id:'exit',sourceNode:'source',targetNode:'target',source,sourceSide:'bottom',target:{x:588,y:590},targetSide:'left'}],obstacles).exit.route;
  for(let i=1;i<route.controlPoints.length;i++){
   const a=route.controlPoints[i-1],b=route.controlPoints[i];
   for(let n=1;n<100;n++){const p={x:a.x+(b.x-a.x)*n/100,y:a.y+(b.y-a.y)*n/100};for(const o of obstacles)assert.ok(!(p.x>o.x+2&&p.x<o.x+o.width-2&&p.y>o.y+2&&p.y<o.y+o.height-2),'Route crossed '+o.id);}
  }
 }
});


test('unconfigured Go to Scene drafts preserve name, placement and machine ownership through read and prune without runtime source',()=>{
 const layout={version:1,scenes:{main:{machines:{},states:{}}},goToDrafts:{main:{draft_goto_1:{name:'Leave room',position:{x:550,y:300},machineId:'main'}}},goToOwners:{main:{exit_1:'main'}},sceneOverview:{positions:{},ports:{'main:exit:main:draft_goto_1':{x:.5,y:0}}}};
 const scene={scene_id:'main',display_name:'Main',scene_exits:[{scene_exit_id:'exit_1'}],states:[],objects:[],machine_logic:{machines:[{machine_id:'main',states:[]}],routes:[]}},doc={document:{scenes:[scene],project:{}}},before=JSON.stringify(doc);
 const loaded=readLayout(JSON.parse(JSON.stringify(layout)));assert.deepEqual(loaded.goToDrafts,layout.goToDrafts);const pruned=pruneLayout(loaded,doc,doc);assert.deepEqual(pruned.goToDrafts,layout.goToDrafts);assert.deepEqual(pruned.goToOwners,layout.goToOwners);assert.deepEqual(pruned.sceneOverview.ports['main:exit:main:draft_goto_1'],{x:.5,y:0});assert.equal(JSON.stringify(doc),before);
 assert.throws(()=>readLayout({...layout,goToDrafts:{main:{draft_goto_1:{name:'',position:{x:0,y:0}}}}}));
});


test('Scene creation history groups the public Scene and machine operations without grouping later edits',()=>{
 const history=new EditHistory();history.reset({version:1,scenes:{}});
 const created={version:1,scenes:{garden:{machines:{},states:{}}}};
 history.record('backend',created,false,2);
 assert.equal(history.peek('undo').backendSteps,2);history.finish('undo');assert.deepEqual(history.layout.scenes,{});
 assert.equal(history.peek('redo').backendSteps,2);history.finish('redo');assert.deepEqual(history.layout,created);
 history.record('backend',created);assert.equal(history.peek('undo').backendSteps,1);
});


test('new Scene default is one machine with its initial State, no gameplay or source mutation',()=>{
 const scene={scene_id:'garden',states:[],objects:[]},original=JSON.stringify(scene);
 const commands=a.newSceneFoundation(scene),state=commands.find(c=>c.kind==='state.add').state,machine=commands.find(c=>c.kind==='scene.machine.set').machine;
 assert.equal(commands.length,2);assert.equal(state.display_name,'Start');assert.deepEqual(machine.states,[state.state_id]);assert.equal(machine.entry_state,state.state_id);assert.deepEqual(machine.variable_writes,[]);assert.deepEqual(machine.object_writes,[]);assert.equal(JSON.stringify(scene),original);
 assert.throws(()=>a.newSceneFoundation({...scene,states:[state]}));
 assert.throws(()=>a.newSceneFoundation({...scene,machine_logic:{machines:[machine]}}));
});


test('editor focus resolves a deleted or cleared selection to the visible Scene without changing package entry',()=>{
 const doc={document:{project:{entry_scene:null},scenes:[{scene_id:'main'},{scene_id:'garden'}]}},before=JSON.stringify(doc);
 assert.equal(a.editingSceneId(doc,'garden'),'garden');assert.equal(a.editingSceneId(doc,'deleted'),'main');assert.equal(a.editingSceneId(doc,''),'main');assert.equal(JSON.stringify(doc),before);
 assert.equal(a.editingSceneId({document:{project:{entry_scene:null},scenes:[]}},'deleted'),'');assert.equal(a.editingSceneId(null,'main'),'');
});

const backgrounds=require('../dist-test/browser-scene-model/sceneBackground.js');
test('Scene backgrounds use discovery and preserve explicit unfinished source without generating content',()=>{
 const plain={scene_id:'main'},mapped={...plain,world:{map:{asset_ref:'world'}}};
 assert.equal(backgrounds.sceneBackground(plain),'white');assert.equal(backgrounds.sceneBackground(mapped),'map');
 assert.equal(backgrounds.sceneBackground({...mapped,background:{mode:'black'}}),'black');
 assert.deepEqual(backgrounds.setSceneBackground(plain,'black'),{kind:'scene.background.set',scene_id:'main',mode:'black'});
 assert.match(backgrounds.backgroundGuidance({...plain,background:{mode:'map'}}),/Attach a map/);
 assert.match(backgrounds.backgroundGuidance({...mapped,background:{mode:'white'}}),/Game background to Map/);
 assert.equal(backgrounds.backgroundAuthoringAllowed({authoring_foundation:{scene_background:{command:'scene.background.set',modes:['white','black','map']}}}),true);
 assert.equal(backgrounds.backgroundAuthoringAllowed({service_api_version:159}),false);
 assert.equal(backgrounds.backgroundAuthoringAllowed({authoring_foundation:{scene_background:{command:'scene.background.set',modes:['white','black']}}}),false);
 assert.deepEqual(plain,{scene_id:'main'});
});
test('background, camera and map-colour cache invalidation follows Scene dependencies and rejects stale results',()=>{
 const cache=new EntryThumbnails(),ids=['title','play','other'],document={project:{},scenes:[{scene_id:'title',scene_exits:[{target_scene:'play'}]},{scene_id:'play',world:{map:{asset_ref:'world'}}},{scene_id:'other'}]};
 const prime=()=>cache.accept(cache.capture(ids),ids.map(scene_id=>({scene_id,framebuffer:frame})));prime();
 let ticket=cache.capture(ids);cache.changed(ids,[{kind:'scene.background.set',scene_id:'play',mode:'black'}],document);
 assert.equal(cache.get('title').stale,true);assert.equal(cache.get('play').stale,true);assert.equal(cache.get('other').stale,false);
 cache.accept(ticket,ids.map(scene_id=>({scene_id,framebuffer:frame})));assert.equal(cache.get('play').stale,true);
 prime();cache.changed(ids,[{kind:'map.base_colour.set',asset_id:'world',base_colour:'black'}],document);assert.equal(cache.get('title').stale,true);assert.equal(cache.get('play').stale,true);assert.equal(cache.get('other').stale,false);
 prime();cache.changed(ids,[{kind:'scene.map.attach',scene_id:'play',map:{camera:{mode:'manual',position:{x:20,y:20}}}}],document);assert.equal(cache.get('title').stale,true);assert.equal(cache.get('other').stale,false);
 prime();cache.changed(ids,[{kind:'map.base_colour.set',asset_id:'unused'}],document);assert.ok(ids.every(id=>!cache.get(id).stale));
 const black=structuredClone(document);black.scenes[1].background={mode:'black'};cache.changed(ids,undefined,document,black);assert.equal(cache.get('play').stale,true);assert.equal(cache.get('title').stale,true);assert.equal(cache.get('other').stale,false);
 prime();const blackMap={...document,map_assets:[{asset_id:'world',base_colour:'black'}]},whiteMap={...document,map_assets:[{asset_id:'world',base_colour:'white'}]};cache.changed(ids,undefined,whiteMap,blackMap);assert.equal(cache.get('play').stale,true);assert.equal(cache.get('title').stale,true);assert.equal(cache.get('other').stale,false);
 prime();cache.changed(ids,undefined,{...document,project:{entry_scene:'play'}},{...document,project:{entry_scene:'title'}});assert.ok(ids.every(id=>!cache.get(id).stale));
});
