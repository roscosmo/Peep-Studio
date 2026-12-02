const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.resolve('dist-test/checked-movement/profile'));app.setPath('crashDumps',path.resolve('dist-test/checked-movement/crashes'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server;try{const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/checked-movement/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();const w=new BrowserWindow({show:false,webPreferences:{partition:'checked-movement-test',backgroundThrottling:false}});w.webContents.setAudioMuted(true);await w.loadURL(server.resolvedUrls.local[0]);
w.webContents.on('console-message',e=>console.log(e.message));const result=await w.webContents.executeJavaScript("("+exercise.toString()+")("+JSON.stringify(path.resolve('.').replaceAll('\\','/'))+")");
fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/checked-movement.json',JSON.stringify(result,null,2));console.log(JSON.stringify({checks:result.checks,sha256:result.package.sha256}));w.destroy();await server.close();app.exit(0);
}catch(e){console.error(e);await server?.close();app.exit(1);}});

async function exercise(workspaceRoot){

const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};
const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),flows=await import('/src/flowAuthoring.ts');
console.log('probe: initializing worker');const behavior=await import('/src/behaviorAuthoring.ts'),maps=await import('/src/mapAuthoring.ts');const r=new BrowserRuntime();await r.initialize();console.log('probe: worker ready');const {root}=await r.transport('project.allocate');let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const drafts=await import('/src/actionDrafts.ts'),groups=await import('/src/gameplayGroups.ts');let layout={scenes:{}};const view=()=>drafts.withActionDrafts(behavior.behaviorScene(d.document.scenes[0]),layout);const apply=async commands=>{if(!commands.length)return d;const x=drafts.extractActionDrafts(d.document.scenes[0],commands,layout);layout=x.layout;d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.translateBehaviorCommands(d.document.scenes[0],x.commands)});return d;};
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy',display_name:'Enemy',position:{x:2,y:2}}]);
const model=await import('/src/model.ts');
await apply([{kind:'map.create',asset_id:'world',width:8,height:8,tile_width:16,tile_height:16}]);await apply([maps.attachMap(d.document.scenes[0],d.document.map_assets[0])]);const attached=behavior.attachBehavior(d.document.scenes[0],'enemy');await apply(attached.commands);const bid=attached.id;const state=model.createState(view(),behavior.behaviorKey(bid,'self'),{x:1000,y:300});await apply(state.commands);await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Take turn'));const trigger={id:behavior.behaviorKey(bid,behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic.routes[0].route_id)};
await apply([model.connectRoute(view(),trigger.id,state.id)]);await apply(behavior.addBehaviorCheck(view(),bid,behavior.behaviorSelection(d.document.scenes[0],trigger.id).id));await apply(behavior.connectBehaviorBranch(view(),bid,behavior.behaviorSelection(d.document.scenes[0],trigger.id).id,'when_true',behavior.behaviorSelection(d.document.scenes[0],state.id).id));await apply(behavior.connectBehaviorBranch(view(),bid,behavior.behaviorSelection(d.document.scenes[0],trigger.id).id,'when_false',behavior.behaviorSelection(d.document.scenes[0],state.id).id));
const visual=await import('/src/visualAuthoring.ts'),grid=await import('/src/gridAuthoring.ts'),vw=await import('/src/VisualWorkspace.tsx'),mw=await import('/src/MapWorkspace.tsx');
const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;canvas.getContext('2d').fillRect(0,0,16,16);
const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),png=await vw.preparePNG(new File([blob],'tile.png'));
await r.transport('file.write',{root,path:'imports/tile.png',data_base64:png.data_base64});
await apply([{kind:'asset.upsert',asset:visual.spriteAsset('tile','Tile','imports/tile.png',16,16)}]);
const packed=await mw.prepareTileSheet(d,d.document.map_assets[0],d.document.assets[0]);
await r.transport('file.write',{root,path:'imports/tiles.png',data_base64:packed});
await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[maps.addMapSheet(d.document.map_assets[0],d.document.assets[0],'imports/tiles.png',await maps.mapArtworkKey(d.document.assets[0],d.document.compiled_asset_frames))]}]);
await apply([1,2,3].flatMap(layer=>maps.paintCommands('world',layer,[{x:6,y:6,tile:layer===3?1:d.document.map_assets[0].snapshot.tilesets[0].firstgid}])));
await apply([{kind:'scene.map.attach',scene_id:'main',map:{...maps.mapBinding(d.document.scenes[0]),occupancy:[{entity_ref:'enemy'}]}}]);
const pic=visual.placeObject(d.document.scenes[0],{x:32,y:32},d.document.compiled_asset_frames[0]);await apply(pic.commands);
await apply([{kind:'scene.entity.set',scene_id:'main',entity_id:'enemy',changes:{visual_ref:pic.id}}]);
await apply([{kind:'scene.machine.set_entry',scene_id:'main',machine_id:behavior.behaviorKey(bid,'self'),state_id:state.id}]);
const action=visual.addMoveAction(view(),trigger.id,0,'after');await apply(action.commands);
await apply(visual.updateMoveAction(view(),trigger.id,action.id,0,{kind:'destination.move',destination_ref:'cell_response_1'}));
const moves=await import('/src/animatedMoveAuthoring.ts');
const check=(v,m)=>{if(!v)throw Error(m);};
const before=JSON.stringify(d.document.scenes[0]);
await apply(await (await import('/@fs/'+workspaceRoot+'/tests/animated-move-inspector.tsx')).authorMove(d,view(),view().machine_logic.routes.find(r=>r.route_id===trigger.id),action.id));
const all=behavior.behaviors(d.document.scenes[0]),b=all.behaviors[0];check(b.animated_moves.moves[0].duration_ms===400,'Descriptor');check(b.states.some(s=>s.display_name==='Moving'),'Moving State');check(b.machine_logic.routes.some(r=>r.event_ref===b.animated_moves.moves[0].completion.event_ref),'Completion trigger');
const after=JSON.stringify(d.document.scenes[0]);d=await r.rpc('project.undo',{project_revision:d.project_revision});check(JSON.stringify(d.document.scenes[0])===before,'Atomic undo');d=await r.rpc('project.redo',{project_revision:d.project_revision});check(JSON.stringify(d.document.scenes[0])===after,'Atomic redo');
const input=model.addTrigger(d.document.scenes[0],'start','BUTTON_A','press');await apply(input.commands);await apply([model.connectRoute(view(),input.id,'start')]);const send=visual.addMoveAction(view(),input.id);await apply(send.commands);await apply(visual.updateMoveAction(view(),input.id,send.id,0,{kind:'send_event',instance_ref:all.instances[0].instance_id,event_ref:b.interface.inputs[0]}));
const callableGraph=structuredClone(d.document.scenes[0].machine_logic);
for(const behavior of callableGraph.instance_behaviors.behaviors){for(const route of behavior.machine_logic.routes){const n=route.response?.nodes.find(n=>n.kind==='decision'&&n.condition?.kind==='destination.clear');if(!n)continue;
 const flow=flows.gridCheckFlow(flows.blankFlow('checked_probe'));behavior.machine_logic.flowcharts=[...(behavior.machine_logic.flowcharts??[]),flow];
 const call={node_id:n.node_id,kind:'call',flowchart_ref:'checked_probe',arguments:{cell:n.condition.destination_ref},continuations:{out:n.when_true.next,blocked:n.when_false.next}};route.response.nodes[route.response.nodes.indexOf(n)]=call;
}}
const capture=(await import('/src/checkedMovement.ts')).captureMovementGraph;
const captured=capture(callableGraph);check(JSON.stringify(capture(captured))===JSON.stringify(captured),'Capture conversion idempotent');
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:captured}]);
check(!d.execution_issues.length,'Execution issues '+JSON.stringify(d.execution_issues));
const {PreviewHost}=await import('/src/preview.ts');const host=new PreviewHost(r);await host.unlock();await host.start(d,'main');const start=structuredClone(host.snapshot);await host.input('BUTTON_A',true);await host.input('BUTTON_A',false);const accepted=structuredClone(host.snapshot);await host.advance(200);const midpoint=structuredClone(host.snapshot);await host.advance(200);const arrival=structuredClone(host.snapshot);
check(midpoint.objects[0].effective.x===40,'Halfway frame');
check(accepted.instances[0].state_id!==start.instances[0].state_id,'Entered Moving');check(arrival.instances[0].state_id===start.instances[0].state_id,'Arrival returns');
await host.stop();
// Ordinary controller: same single-inspector command builder and direct check.
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'ordinary_actor',display_name:'Ordinary actor',position:{x:4,y:2}}]);
const ordinaryVisual=visual.placeObject(d.document.scenes[0],{x:64,y:32},d.document.compiled_asset_frames[0]);await apply(ordinaryVisual.commands);await apply([{kind:'scene.entity.set',scene_id:'main',entity_id:'ordinary_actor',changes:{visual_ref:ordinaryVisual.id,position_writer:'main'}}]);
await apply([{kind:'scene.map.attach',scene_id:'main',map:{...maps.mapBinding(d.document.scenes[0]),occupancy:[...maps.mapBinding(d.document.scenes[0]).occupancy,{entity_ref:'ordinary_actor'}]}}]);
const ordinary=model.addTrigger(d.document.scenes[0],'start','BUTTON_B','press');await apply(ordinary.commands);
const facing=await import('/src/facingAuthoring.ts');await apply(facing.facingCommands(d.document.scenes[0],'ordinary_actor','down','main'));
const ordinaryScene=d.document.scenes[0],g=structuredClone(ordinaryScene.machine_logic);
g.destinations=[...(g.destinations??[]),{destination_id:'ordinary_cell',entity_ref:'ordinary_actor',cell:{kind:'adjacent',direction:'facing',facing_ref:facing.objectFacing(ordinaryScene,'ordinary_actor').reference_id},include_actors:true}];
const ordinaryRoute=g.routes.find(r=>r.route_id===ordinary.id);ordinaryRoute.response={root:'check',nodes:[{node_id:'check',kind:'decision',label:'Cell clear',condition:{kind:'destination.clear',destination_ref:'ordinary_cell'},when_true:{label:'Clear',next:'move'},when_false:{label:'Blocked',next:'end'}},{node_id:'move',kind:'actions',actions:[{kind:'facing.set',reference_ref:facing.objectFacing(ordinaryScene,'ordinary_actor').reference_id,direction:'left'},{kind:'destination.move',destination_ref:'ordinary_cell'}],next:'end'},{node_id:'end',kind:'return',target_state:'start'}]};
// Exercise the same captured cell with instant movement before configuring the slide.
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:capture(g)}]);
check(!d.execution_issues.length,'Captured instant movement admission');
await host.start(d,'main');await host.input('BUTTON_B',true);await host.input('BUTTON_B',false);
check(host.snapshot.objects.find(o=>o.object_id===ordinaryVisual.id).effective.x===64&&host.snapshot.objects.find(o=>o.object_id===ordinaryVisual.id).effective.y===48,'Instant move retains checked endpoint after Facing write');
await host.stop();
await host.start(d,'main');await host.pauseForDebug();await host.debugInput('BUTTON_B',true,undefined);
const debugSteps=[];let actionStepShown=false;const debugVisual=await import('/src/debugVisual.ts');
for(let i=0;host.snapshot.debugger?.next&&i<60;i++){
 await host.stepDebug('logic');debugSteps.push(structuredClone(host.snapshot.debugger));
 const last=host.snapshot.debugger.executed.at(-1);
 if(last?.studio_movement_adapted&&last.completed===true&&last.action?.kind==='destination.move'&&host.snapshot.debugger.outcome==='pending'){
  const displayed=debugVisual.debugVisualObjects(d,host.snapshot);check(displayed?.objects.get(ordinaryVisual.id)?.x===64&&displayed.objects.get(ordinaryVisual.id).y===48,'Recorded Move appears at its action step before commit');
  check(last.node_id==='move'&&last.action_index===1,'Checked move maps to original action after Facing');actionStepShown=true;
 }
}
check(actionStepShown,'Movement action-step display was exercised');
check(debugSteps.some(s=>s.executed.some(e=>e.checked_destination&&e.kind==='action'&&e.completed===true&&e.destination?.[1]===48)),'OS reports successful captured movement receipt');
await host.stop();
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:g}]);
await apply(moves.configureAnimatedMove(view(),ordinary.id,'move',1,{destination:'ordinary_cell',duration:400,moving:'@new',stateName:'Moving',eventName:'Move finished',returnTo:'start',animation:'',visual:''}));
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:capture(d.document.scenes[0].machine_logic)}]);
check(!d.execution_issues.length,'Ordinary controller admission '+JSON.stringify(d.execution_issues));
await host.start(d,'main');await host.input('BUTTON_B',true);await host.input('BUTTON_B',false);check(host.snapshot.machines.find(m=>m.machine_id==='main').state_id!=='start','Ordinary enters Moving');await host.advance(400);check(host.snapshot.machines.find(m=>m.machine_id==='main').state_id==='start','Ordinary arrival returns');check(host.snapshot.objects.find(o=>o.object_id===ordinaryVisual.id).effective.x===64&&host.snapshot.objects.find(o=>o.object_id===ordinaryVisual.id).effective.y===48,'Facing change preserves captured Down endpoint');
await host.stop();const built=await r.rpc('project.build_package',{project_revision:d.project_revision});await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});const fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc('project.load',{path:imported.root});const rebuilt=await fresh.rpc('project.build_package',{project_revision:reopened.project_revision});check(rebuilt.package.sha256===built.package.sha256,'Reopen matches build');fresh.close();r.close();return {checks:['authoring debugger displays Move before commit with original action location','instant move preserves captured endpoint','Facing change preserves captured endpoint','captured callable behavior movement','captured ordinary movement','conversion idempotence','atomic configure','Moving and finished trigger','undo/redo','preview arrival','build','save/reopen'],debugSteps,start,accepted,midpoint,arrival,package:built.package};
}
