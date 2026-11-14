// Full Studio interaction regression. Requires the existing browser dev server on localhost:5174.
// Uses a nonpersistent browser partition and disposable public-API projects only.
const {app,BrowserWindow}=require('electron');
const path=require('node:path');
app.setPath('userData',path.resolve(__dirname,'../dist-test/action-tools/profile'));
app.setPath('crashDumps',path.resolve(__dirname,'../dist-test/action-tools/crashes'));
app.commandLine.appendSwitch('disable-gpu');
setTimeout(()=>{console.error('Action tools UI test timed out');app.exit(1);},60000);
async function exercise(){return (async()=>{
const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};
const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),flows=await import('/src/flowAuthoring.ts');
console.log('probe: initializing worker');const behavior=await import('/src/behaviorAuthoring.ts'),maps=await import('/src/mapAuthoring.ts');const r=new BrowserRuntime();await r.initialize();console.log('probe: worker ready');const {root}=await r.transport('project.allocate');let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const apply=async commands=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.translateBehaviorCommands(d.document.scenes[0],commands)});
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy',display_name:'Enemy',position:{x:2,y:2}}]);
const model=await import('/src/model.ts');
await apply([{kind:'map.create',asset_id:'world',width:8,height:8,tile_width:16,tile_height:16}]);await apply([maps.attachMap(d.document.scenes[0],d.document.map_assets[0])]);const attached=behavior.attachBehavior(d.document.scenes[0],'enemy');await apply(attached.commands);const bid=attached.id;const state=model.createState(behavior.behaviorScene(d.document.scenes[0]),behavior.behaviorKey(bid,'self'),{x:1000,y:300});await apply(state.commands);await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Take turn'));const trigger={id:behavior.behaviorKey(bid,behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic.routes[0].route_id)};
await apply([model.connectRoute(behavior.behaviorScene(d.document.scenes[0]),trigger.id,state.id)]);const placed=flows.placeFlow(d,d.document.scenes[0]);await apply(placed.commands);const def=flows.gridCheckFlow(placed.definition);def.display_name='Unwired probe';await apply([{kind:'project.flowchart.set',definition:def}]);await apply(flows.attachFlow(behavior.behaviorScene(d.document.scenes[0]),placed.id,def,trigger.id,{entityId:'enemy',direction:'left',includeObjects:false}));await apply(flows.connectBlockedOutput(behavior.behaviorScene(d.document.scenes[0]),placed.id,state.id));
const visual=await import('/src/visualAuthoring.ts'),grid=await import('/src/gridAuthoring.ts'),vw=await import('/src/VisualWorkspace.tsx'),mw=await import('/src/MapWorkspace.tsx');
const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;canvas.getContext('2d').fillRect(0,0,16,16);
const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),png=await vw.preparePNG(new File([blob],'tile.png'));
await r.transport('file.write',{root,path:'imports/tile.png',data_base64:png.data_base64});
await apply([{kind:'asset.upsert',asset:visual.spriteAsset('tile','Tile','imports/tile.png',16,16)}]);
const packed=await mw.prepareTileSheet(d,d.document.map_assets[0],d.document.assets[0]);
await r.transport('file.write',{root,path:'imports/tiles.png',data_base64:packed});
await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[maps.addMapSheet(d.document.map_assets[0],d.document.assets[0],'imports/tiles.png',await maps.mapArtworkKey(d.document.assets[0],d.document.compiled_asset_frames))]}]);
await apply([{kind:'scene.map.attach',scene_id:'main',map:{...maps.mapBinding(d.document.scenes[0]),occupancy:[{entity_ref:'enemy'}]}}]);
const pic=visual.placeObject(d.document.scenes[0],{x:32,y:32},d.document.compiled_asset_frames[0]);await apply(pic.commands);
await apply([{kind:'scene.entity.set',scene_id:'main',entity_id:'enemy',changes:{visual_ref:pic.id}}]);
await apply([{kind:'scene.machine.set_entry',scene_id:'main',machine_id:behavior.behaviorKey(bid,'self'),state_id:state.id}]);
let view=behavior.behaviorScene(d.document.scenes[0]);const action=visual.addMoveAction(view,trigger.id,0,'after');await apply(action.commands);
await apply(visual.updateMoveAction(behavior.behaviorScene(d.document.scenes[0]),trigger.id,action.id,0,{kind:'destination.move',destination_ref:'cell_1'}));
const input=model.addTrigger(d.document.scenes[0],d.document.scenes[0].states[0].state_id,'BUTTON_A','press');await apply(input.commands);
await apply([model.connectRoute(d.document.scenes[0],input.id,d.document.scenes[0].states[0].state_id)]);
const send=visual.addMoveAction(d.document.scenes[0],input.id);await apply(send.commands);
await apply(visual.updateMoveAction(d.document.scenes[0],input.id,send.id,0,{kind:'send_event',instance_ref:behavior.behaviors(d.document.scenes[0]).instances[0].instance_id,event_ref:'input_1'}));
const broken=structuredClone(d.document.scenes[0].machine_logic);delete broken.instance_behaviors.behaviors[0].machine_logic.flowchart_links;delete broken.instance_behaviors.behaviors[0].destinations;
d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'scene.machines.set',scene_id:'main',machine_logic:broken}]});
if(!d.execution_issues.some(i=>i.code==='FLOW_CALL_INVALID'))throw Error('Did not reproduce legacy failure');
d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.repairBehaviorReferences(d.document.scenes[0])});
if(JSON.stringify(d.document.scenes[0].machine_logic.instance_behaviors.behaviors[0].machine_logic.routes)!==JSON.stringify(broken.instance_behaviors.behaviors[0].machine_logic.routes))throw Error('Repair changed routes');
let snap=await r.rpc('project.preview_reset',{project_revision:d.project_revision,scene_id:'main',scope_host:{version:1}});
const positions=[snap.objects.find(o=>o.object_id===pic.id).effective.x];
for(let n=0;n<3;n++){snap=await r.rpc('project.preview_input',{project_revision:d.project_revision,preview_revision:snap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});positions.push(snap.objects.find(o=>o.object_id===pic.id).effective.x);}
if(JSON.stringify(positions)!==JSON.stringify([32,16,0,0]))throw Error('Wrong movement/blocking '+JSON.stringify(positions));
r.close();return {legacyRepair:true,positions};
})(); }
app.whenReady().then(async()=>{try{
const win=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{backgroundThrottling:false,partition:'action-tools-test'}});
win.webContents.on('console-message',(_e,_l,msg)=>console.log(msg));await win.loadURL('http://localhost:5174/');
const result=await win.webContents.executeJavaScript('('+exercise.toString()+')()');
console.log(JSON.stringify(result,null,2));app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
