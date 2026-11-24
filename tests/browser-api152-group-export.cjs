const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.resolve('dist-test/api152/profile'));app.setPath('crashDumps',path.resolve('dist-test/api152/crashes'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server;try{const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/api152/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();const w=new BrowserWindow({show:false,webPreferences:{partition:'api152-test',backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
const result=await w.webContents.executeJavaScript("("+exercise.toString()+")()");
fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/api152-group-export.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));w.destroy();await server.close();app.exit(0);
}catch(e){console.error(e);await server?.close();app.exit(1);}});

async function exercise(){

const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};
const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),flows=await import('/src/flowAuthoring.ts');
console.log('probe: initializing worker');const behavior=await import('/src/behaviorAuthoring.ts'),maps=await import('/src/mapAuthoring.ts');const r=new BrowserRuntime();await r.initialize();console.log('probe: worker ready');const {root}=await r.transport('project.allocate');let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const drafts=await import('/src/actionDrafts.ts'),groups=await import('/src/gameplayGroups.ts');let layout={scenes:{}};const view=()=>drafts.withActionDrafts(behavior.behaviorScene(d.document.scenes[0]),layout);const apply=async commands=>{if(!commands.length)return d;const x=drafts.extractActionDrafts(d.document.scenes[0],commands,layout);layout=x.layout;d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.translateBehaviorCommands(d.document.scenes[0],x.commands)});return d;};
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy',display_name:'Enemy',position:{x:2,y:2}}]);
const model=await import('/src/model.ts');
await apply([{kind:'map.create',asset_id:'world',width:8,height:8,tile_width:16,tile_height:16}]);await apply([maps.attachMap(d.document.scenes[0],d.document.map_assets[0])]);const attached=behavior.attachBehavior(d.document.scenes[0],'enemy');await apply(attached.commands);const bid=attached.id;const state=model.createState(view(),behavior.behaviorKey(bid,'self'),{x:1000,y:300});await apply(state.commands);await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Take turn'));const trigger={id:behavior.behaviorKey(bid,behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic.routes[0].route_id)};
await apply([model.connectRoute(view(),trigger.id,state.id)]);const placed=flows.placeFlow(d,d.document.scenes[0]);await apply(placed.commands);const def=flows.gridCheckFlow(placed.definition);def.display_name='Unwired probe';await apply([{kind:'project.flowchart.set',definition:def}]);await apply(flows.attachFlow(view(),placed.id,def,trigger.id,{entityId:'enemy',direction:'left',includeObjects:true}));await apply(flows.connectBlockedOutput(view(),placed.id,state.id));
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
await apply(visual.updateMoveAction(view(),trigger.id,action.id,0,{kind:'destination.move',destination_ref:'cell_1'}));
const input=model.addTrigger(d.document.scenes[0],d.document.scenes[0].states[0].state_id,'BUTTON_A','press');await apply(input.commands);
await apply([model.connectRoute(d.document.scenes[0],input.id,d.document.scenes[0].states[0].state_id)]);
const send=visual.addMoveAction(view(),input.id);await apply(send.commands);

const instance=behavior.behaviors(d.document.scenes[0]).instances[0];
await apply([groups.setGroup(d.document.scenes[0],{group_id:'enemies',display_name:'Enemies',input_ref:'input_1',members:[{entity_ref:'enemy',instance_ref:instance.instance_id}]})]);
await apply(groups.duplicateEnemy(d.document.scenes[0],'enemy',{x:3,y:2}));
const pair=behavior.behaviors(d.document.scenes[0]).instances;
if(pair.length!==2||pair[0].behavior_ref!==pair[1].behavior_ref)throw Error('Complete duplication did not share behaviour');
await apply(groups.groupMemberChange(d.document.scenes[0],'enemies',grid.gridEntities(d.document.scenes[0]).find(e=>e.entity_id!=='enemy').entity_id));
await apply(visual.updateMoveAction(view(),input.id,send.id,0,{kind:'studio.group',group_ref:'enemies'}));
if(!d.document.scenes[0].machine_logic.routes.find(x=>x.route_id===input.id).response.nodes.some(n=>n.kind==='group'))throw Error('No public group node');
await r.rpc('project.undo',{project_revision:d.project_revision}).then(x=>d=x);
await r.rpc('project.redo',{project_revision:d.project_revision}).then(x=>d=x);
await r.rpc('project.save',{project_revision:d.project_revision});d=await r.rpc('project.load',{path:root});
if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));
let snap=await r.rpc('project.preview_reset',{project_revision:d.project_revision,scene_id:'main',scope_host:{version:1}});
const entities=grid.gridEntities(d.document.scenes[0]);const ids=entities.map(e=>e.visual_ref??e.visual_bindings?.[0]?.object_ref);
const positions=()=>ids.map(id=>snap.objects.find(o=>o.object_id===id).effective.x);
const before=positions();snap=await r.rpc('project.preview_input',{project_revision:d.project_revision,preview_revision:snap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
const after=positions();if(after[0]!==before[0]-16||after[1]!==before[1]-16)throw Error('Both enemies did not move '+JSON.stringify({before,after}));


const route=d.document.scenes[0].machine_logic.routes.find(x=>x.route_id===input.id);
const beforeGraph=JSON.stringify(route.response);
if(!route.response.nodes.some(n=>n.kind==='return'&&n.target_state===d.document.scenes[0].states[0].state_id))throw Error('Explicit self destination missing');
const built=await r.rpc('project.build_package',{project_revision:d.project_revision});
if(JSON.stringify(d.document.scenes[0].machine_logic.routes.find(x=>x.route_id===input.id).response)!==beforeGraph)throw Error('Build changed response');
await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});
const fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc('project.load',{path:imported.root});
if(JSON.stringify(reopened.document.scenes[0].machine_logic.routes.find(x=>x.route_id===input.id).response)!==beforeGraph)throw Error('Reopen changed response');
const rebuilt=await fresh.rpc('project.build_package',{project_revision:reopened.project_revision});
if(rebuilt.package.sha256!==built.package.sha256)throw Error('Reopen build differs');
fresh.close();
const {deleteMapObjects}=await import('/src/mapObjects.ts');
const copy=grid.gridEntities(d.document.scenes[0]).find(e=>e.entity_id!=='enemy');
const removedInstance=behavior.objectBehavior(d.document.scenes[0],copy.entity_id).instance_id;
const visualIds=[copy.visual_ref,...(copy.visual_bindings??[]).map(b=>b.object_ref)].filter(Boolean);
const shared=JSON.stringify(behavior.behaviors(d.document.scenes[0]).behaviors);
const assets=JSON.stringify(d.document.assets),sourceMap=JSON.stringify(d.document.map_assets);
const originalGroup=groups.gameplayGroups(d.document.scenes[0])[0];
await apply([groups.setGroup(d.document.scenes[0],{...originalGroup,group_id:'second',members:[...originalGroup.members].reverse()})]);
const fullBeforeDelete=JSON.stringify(d.document);
const expectedGroups=groups.gameplayGroups(d.document.scenes[0]).map(g=>({...g,members:g.members.filter(m=>m.entity_ref!==copy.entity_id)}));
await apply(deleteMapObjects(d.document.scenes[0],[copy.entity_id]));
const checkDeleted=()=>{
 const scene=d.document.scenes[0];
 if(grid.gridEntities(scene).some(e=>e.entity_id===copy.entity_id))throw Error('Deleted enemy still present');
 if(scene.objects.some(o=>visualIds.includes(o.object_id)))throw Error('Deleted visual still present');
 if(behavior.behaviors(scene).instances.some(i=>i.instance_id===removedInstance))throw Error('Deleted instance still present');
 if(JSON.stringify(groups.gameplayGroups(scene))!==JSON.stringify(expectedGroups))throw Error('Group members/order changed');
 if(JSON.stringify(behavior.behaviors(scene).behaviors)!==shared)throw Error('Shared behaviour changed');
 if(JSON.stringify(d.document.assets)!==assets||JSON.stringify(d.document.map_assets)!==sourceMap)throw Error('Shared assets changed');
};
checkDeleted();const deletedSource=JSON.stringify(d.document);
d=await r.rpc('project.undo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==fullBeforeDelete)throw Error('Undo did not restore full object and groups');
d=await r.rpc('project.redo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==deletedSource)throw Error('Redo deletion mismatch');checkDeleted();
await r.rpc('project.save',{project_revision:d.project_revision});const deletedArchive=await r.transport('project.export',{root});
const checkRuntime=new BrowserRuntime();await checkRuntime.initialize();const deletedImport=await checkRuntime.transport('project.import',{data_base64:deletedArchive.data_base64});
d=await checkRuntime.rpc('project.load',{path:deletedImport.root});checkDeleted();checkRuntime.close();
// Reproduce the previous partial deletion, then remove the surviving assembly.
const repairRuntime=new BrowserRuntime();await repairRuntime.initialize();const partialImport=await repairRuntime.transport('project.import',{data_base64:archive.data_base64});
let partial=await repairRuntime.rpc('project.load',{path:partialImport.root});
const partialApply=async commands=>partial=await repairRuntime.rpc('project.apply_commands',{project_revision:partial.project_revision,commands});
await partialApply([...groups.gameplayGroups(partial.document.scenes[0]).map(g=>groups.setGroup(partial.document.scenes[0],{...g,members:g.members.filter(m=>m.entity_ref!==copy.entity_id)})),{kind:'scene.entity.remove',scene_id:'main',entity_id:copy.entity_id}]);
if(!behavior.objectBehavior(partial.document.scenes[0],copy.entity_id))throw Error('Partial-delete fixture lost instance');
const {cleanUnusedCells}=await import('/src/checkedCells.ts'),{synchronizeObjectNames}=await import('/src/objectNames.ts');
const partialScene=partial.document.scenes[0];
const partialBefore=JSON.stringify(partial.document),partialRevision=partial.project_revision;
let refused=false;
try { await partialApply(deleteMapObjects(partialScene,[copy.entity_id])); }
catch(error) { refused=String(error).includes('Actor placement is missing'); }
if(!refused||JSON.stringify(partial.document)!==partialBefore||partial.project_revision!==partialRevision)throw Error('Partial-deletion refusal must preserve source');
repairRuntime.close();

r.close();return {passed:true,before,after,sha256:built.package.sha256,bytes:atob(built.package.blob_base64).length,checks:['two ordered enemies move','explicit self destination preserved','undo/redo','archive reopen','identical public build','complete enemy deletion','all group memberships removed','shared behaviour/assets preserved','deletion undo/redo','deleted object absent after fresh-worker reopen','previous partial deletion refused without further mutation']};

}
