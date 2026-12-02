const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.resolve('dist-test/api168/profile'));app.setPath('crashDumps',path.resolve('dist-test/api168/crashes'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server;try{const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/api168/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();const w=new BrowserWindow({show:false,webPreferences:{partition:'api168-test',backgroundThrottling:false}});w.webContents.setAudioMuted(true);await w.loadURL(server.resolvedUrls.local[0]);
w.webContents.on('console-message',event=>console.log(event.message));const result=await w.webContents.executeJavaScript("("+exercise.toString()+")("+JSON.stringify(path.resolve('.').replaceAll('\\','/'))+")");
fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/api168-appearance.peepproj.zip',Buffer.from(result.archive,'base64'));delete result.archive;fs.writeFileSync('dist-test/browser/api168-appearance.json',JSON.stringify(result,null,2));console.log(JSON.stringify({api:result.api,checks:result.checks,package_sha256:result.package?.sha256,buildError:result.buildError?.message,variants:result.variants,conflictIssues:result.conflictIssues}));w.destroy();await server.close();app.exit(0);
}catch(e){console.error(e);await server?.close();app.exit(1);}});

async function exercise(workspaceRoot){

const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};
const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),flows=await import('/src/flowAuthoring.ts');
console.log('probe: initializing worker');const behavior=await import('/src/behaviorAuthoring.ts'),maps=await import('/src/mapAuthoring.ts');const r=new BrowserRuntime();await r.initialize();console.log('probe: worker ready');const {root}=await r.transport('project.allocate');let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const drafts=await import('/src/actionDrafts.ts'),groups=await import('/src/gameplayGroups.ts');let layout={scenes:{}};const view=()=>drafts.withActionDrafts(behavior.behaviorScene(d.document.scenes[0]),layout);const apply=async commands=>{if(!commands.length)return d;const x=drafts.extractActionDrafts(d.document.scenes[0],commands,layout);layout=x.layout;d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.translateBehaviorCommands(d.document.scenes[0],x.commands)});return d;};
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy',display_name:'Enemy',position:{x:2,y:2}}]);
const model=await import('/src/model.ts');
await apply([{kind:'map.create',asset_id:'world',width:8,height:8,tile_width:16,tile_height:16}]);await apply([maps.attachMap(d.document.scenes[0],d.document.map_assets[0])]);const attached=behavior.attachBehavior(d.document.scenes[0],'enemy');await apply(attached.commands);const bid=attached.id;const state=model.createState(view(),behavior.behaviorKey(bid,'self'),{x:1000,y:300});await apply(state.commands);await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Take turn'));const trigger={id:behavior.behaviorKey(bid,behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic.routes[0].route_id)};
await apply([model.connectRoute(view(),trigger.id,state.id)]);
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
const check=(value,message)=>{if(!value)throw Error(message);};
const bv=await import('/src/behaviorVisuals.ts'),fa=await import('/src/flowActions.ts');
canvas.getContext('2d').clearRect(0,0,16,16);canvas.getContext('2d').fillRect(0,0,8,16);
const alternate=await vw.preparePNG(new File([await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))],'damaged.png'));
await r.transport('file.write',{root,path:'imports/damaged.png',data_base64:alternate.data_base64});
await apply([{kind:'asset.upsert',asset:visual.spriteAsset('damaged','Damaged','imports/damaged.png',16,16)}]);
const frame=d.document.compiled_asset_frames.find(f=>f.asset_id==='damaged')?.frame_id??d.document.compiled_asset_frames.at(-1).frame_id;
const base=d.document.scenes[0].objects.find(o=>o.object_id===pic.id).defaults.visual_ref;
await apply([{kind:'animation.upsert',animation:{animation_id:'damaged_loop',display_name:'Damaged loop',frame_refs:[frame,base],frame_duration_ms:[100,100],loop_policy:'loop'}}]);
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy_copy',display_name:'Enemy copy',position:{x:4,y:2}}]);
const second=visual.placeObject(d.document.scenes[0],{x:64,y:32},d.document.compiled_asset_frames[0]);await apply(second.commands);
await apply([{kind:'scene.entity.set',scene_id:'main',entity_id:'enemy_copy',changes:{visual_ref:second.id}}]);
await apply(behavior.attachBehavior(d.document.scenes[0],'enemy_copy',bid).commands);
const pair=behavior.behaviors(d.document.scenes[0]).instances;check(pair.length===2&&pair[0].behavior_ref===pair[1].behavior_ref,'Shared behaviour duplication');
for(const instance of pair)await apply(bv.setInstanceVisualBindings(d.document.scenes[0],instance.instance_id,[{binding_ref:'body',object_ref:bv.ownedVisuals(d.document.scenes[0],instance)[0]}]));
const bodyIds=pair.map(i=>bv.ownedVisuals(d.document.scenes[0],i)[0]);
const cases=[['BUTTON_A',{kind:'object.set_visibility',object_ref:'self',visible:false}],['BUTTON_B',{kind:'object.set_visibility',object_ref:'body',visible:true}],['BUTTON_L',{kind:'object.set_inversion',object_ref:'body',mode:'toggle'}],['BUTTON_R',{kind:'object.set_frame',object_ref:'body',frame_ref:frame}],['JOY_LEFT',{kind:'object.clear_frame',object_ref:'body'}],['JOY_RIGHT',{kind:'object.select_visual',object_ref:'body',animation_ref:'damaged_loop'}]];
const routes=[];
for(let index=0;index<cases.length;index++){
 const [button,value]=cases[index];
 if(index)await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Appearance '+index));
 const local=behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic.routes[index],rid=behavior.behaviorKey(bid,local.route_id);
 if(index)await apply([model.connectRoute(view(),rid,state.id)]);
 const action=visual.addMoveAction(view(),rid);await apply(action.commands);await apply(visual.updateMoveAction(view(),rid,action.id,0,value));routes.push({rid,actionId:action.id,event:local.event_ref});
 const input=model.addTrigger(d.document.scenes[0],'start',button,'press');await apply(input.commands);await apply([model.connectRoute(view(),input.id,'start')]);
 const send=visual.addMoveAction(view(),input.id);await apply(send.commands);await apply(visual.updateMoveAction(view(),input.id,send.id,0,{kind:'send_event',instance_ref:pair[0].instance_id,event_ref:local.event_ref}));
}
// Author a callable action through the same parameter generation as the inspector.
const def={flowchart_id:'appearance_flow',display_name:'Appearance flow',parameters:[],outputs:[{output_id:'out'}],root:'action',nodes:[{node_id:'action',kind:'actions',actions:[],next:'end'},{node_id:'end',kind:'return',output_ref:'out'}]};
const flowCommands=fa.setFlowAction(d,view(),def,'action',0,{kind:'object.select_visual',object_ref:'body',animation_ref:'damaged_loop'});
const generated=flowCommands.find(c=>c.kind==='project.flowchart.set').definition;
check(generated.parameters[0].type==='visual'&&generated.parameters[0].access==='write','Writable visual parameter generated');
await apply(flowCommands);
await apply(behavior.changeBehavior(d.document.scenes[0],bid,b=>{
 b.machine_logic.flowchart_links=[{flowchart_id:'appearance_flow',definition_ref:'appearance_flow'}];
 const route=b.machine_logic.routes.at(-1);route.response={root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'appearance_flow',arguments:generated.layout.actionBindings,continuations:{out:'end'}},{node_id:'end',kind:'return',target_state:behavior.behaviorSelection(d.document.scenes[0],state.id).id}]};
}));
check(!d.execution_issues?.length,'Execution admission: '+JSON.stringify(d.execution_issues));
const before=JSON.stringify(d.document.scenes[0].machine_logic);
d=await r.rpc('project.undo',{project_revision:d.project_revision});d=await r.rpc('project.redo',{project_revision:d.project_revision});check(JSON.stringify(d.document.scenes[0].machine_logic)===before,'Undo/redo preserves appearance and callable bindings');
let snap=await r.rpc('project.preview_reset',{project_revision:d.project_revision,scene_id:'main',scope_host:{version:1}});
const object=id=>snap.objects.find(o=>o.object_id===id);const untouched=JSON.stringify(object(bodyIds[1]));const samples=[];
for(const [button] of cases){snap=await r.rpc('project.preview_input',{project_revision:d.project_revision,preview_revision:snap.preview_revision,logical_source:button,event_kind:'press'});samples.push({button,object:structuredClone(object(bodyIds[0])),instance:structuredClone(snap.instances[0])});check(JSON.stringify(object(bodyIds[1]))===untouched,'Other instance unchanged after '+button);}
check(samples[0].object.effective.visible===false&&samples[1].object.effective.visible===true,'Hide/show isolated');check(samples[2].object.effective.inverted===true,'Inversion');check(samples[3].object.effective.visual_ref===frame,'Static override');check(samples[4].object.effective.visual_ref===base,'Clear restores base');
check(samples[5].object.effective.visual_ref===frame,'Callable selected animation first frame');
snap=await r.rpc('project.preview_advance',{project_revision:d.project_revision,preview_revision:snap.preview_revision,elapsed_ms:100});check(object(bodyIds[0]).effective.visual_ref===base,'Selected animation advances');
let built,buildError;try{built=await r.rpc('project.build_package',{project_revision:d.project_revision});}catch(e){buildError={message:e.message,code:e.code,details:e.details};}
await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});
const fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc('project.load',{path:imported.root});check(JSON.stringify(reopened.document.scenes[0].machine_logic)===before,'Save/reopen preserves graph');let rebuilt,reopenedBuildError;try{rebuilt=await fresh.rpc('project.build_package',{project_revision:reopened.project_revision});}catch(e){reopenedBuildError=e.message;}if(built)check(rebuilt?.package.sha256===built.package.sha256,'Reopened package matches');else check(reopenedBuildError===buildError.message,'Reopened build reproduces same error');fresh.close();

// Exercise the actual inspector fields with fresh worker discovery.
await (await import('/@fs/'+workspaceRoot+'/tests/api168-inspector.tsx')).checkInspector(d,view(),bid,bodyIds,cases,base);
if(buildError)check(buildError.message==='PACKAGE_NOT_READY: SMG1: behavior select_visual references unknown animation','Unexpected export failure: '+buildError.message);
// Public diagnostics must retain conflicting source for repair.
await apply([{kind:'scene.presentation_selectors.set',scene_id:'main',selectors:[{selector_id:'conflict',object_ref:bodyIds[0],rules:[{visual_ref:base}]}]}]);
check(d.execution_issues?.length>0,'Selector/base writer conflict diagnosed');const conflictIssues=d.execution_issues;
d=await r.rpc('project.undo',{project_revision:d.project_revision});check(!d.execution_issues?.length,'Undo removes selector conflict');

const variants=[];
const buildVariant=async name=>{try{const value=await r.rpc('project.build_package',{project_revision:d.project_revision});variants.push({name,sha256:value.package.sha256});return true;}catch(e){variants.push({name,error:e.message});return false;}};
await apply(behavior.changeBehavior(d.document.scenes[0],bid,b=>{b.machine_logic.routes.at(-1).response={root:'a',nodes:[{node_id:'a',kind:'actions',actions:[{kind:'object.select_visual',object_ref:'body',animation_ref:'damaged_loop'}],next:'end'},{node_id:'end',kind:'return'}]};}));
await buildVariant('direct animation');
await apply(behavior.changeBehavior(d.document.scenes[0],bid,b=>{b.machine_logic.routes.at(-1).response.nodes[0].actions=[{kind:'object.select_visual',object_ref:'body',visual_ref:frame}];}));
check(await buildVariant('direct persistent frame'),'Visibility/inversion/static-frame package builds');
await r.rpc('project.save',{project_revision:d.project_revision});const validArchive=await r.transport('project.export',{root});
const verify=new BrowserRuntime();await verify.initialize();const vroot=await verify.transport('project.import',{data_base64:validArchive.data_base64});const vd=await verify.rpc('project.load',{path:vroot.root});const vb=await verify.rpc('project.build_package',{project_revision:vd.project_revision});check(vb.package.sha256===variants.at(-1).sha256,'Persistent frame package stable after archive reopen');verify.close();
// The other new actions also work through the generated writable visual slot.
const originalGraph=JSON.parse(before),originalCall=originalGraph.instance_behaviors.behaviors[0].machine_logic.routes.at(-1).response;
await apply(behavior.changeBehavior(d.document.scenes[0],bid,b=>{b.machine_logic.routes.at(-1).response=originalCall;}));
for(const action of [cases[0][1],cases[2][1],cases[3][1],cases[4][1],{kind:'object.select_visual',object_ref:'body',visual_ref:frame}]){
 const copy=structuredClone(generated);copy.nodes[0].actions=[{...action,object_ref:{parameter_ref:copy.parameters[0].parameter_id}}];
 await apply([{kind:'project.flowchart.set',definition:copy}]);check(await buildVariant('callable '+action.kind),'Callable appearance package builds: '+action.kind);
}
await apply([{kind:'project.flowchart.set',definition:generated}]);
// This is a separate, explicitly authored control fixture, not an editor workaround.
await apply([{kind:'object.bind_animation',scene_id:'main',object_id:bodyIds[1],animation_ref:'damaged_loop'}]);
await apply(behavior.changeBehavior(d.document.scenes[0],bid,b=>{b.machine_logic.routes.at(-1).response=originalCall;}));
await buildVariant('callable animation also bound as another object default');
r.close();return {api:168,samples,variants,conflictIssues,archive:archive.data_base64,buildError,package:built?.package,checks:['two linked instances','Self and named bindings','hide/show','inversion','static frame and restore','writable callable animation','animation advances','undo/redo','save/reopen','matching build result','mounted inspector','selector conflict diagnostics']};
}
