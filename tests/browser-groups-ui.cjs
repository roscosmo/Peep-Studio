// Full Studio interaction regression. Requires the existing browser dev server on localhost:5174.
// Uses a nonpersistent browser partition and disposable public-API projects only.
const {app,BrowserWindow}=require('electron');
const path=require('node:path');
app.setPath('userData',path.resolve(__dirname,'../dist-test/groups/profile'));
app.setPath('crashDumps',path.resolve(__dirname,'../dist-test/groups/crashes'));
app.commandLine.appendSwitch('disable-gpu');
setTimeout(()=>{console.error('Action tools UI test timed out');app.exit(1);},60000);
async function exercise(){return (async()=>{
const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};
const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),flows=await import('/src/flowAuthoring.ts');
console.log('probe: initializing worker');const behavior=await import('/src/behaviorAuthoring.ts'),maps=await import('/src/mapAuthoring.ts');const r=new BrowserRuntime();await r.initialize();console.log('probe: worker ready');const {root}=await r.transport('project.allocate');let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const drafts=await import('/src/actionDrafts.ts'),groups=await import('/src/gameplayGroups.ts');let layout={scenes:{}};const view=()=>drafts.withActionDrafts(behavior.behaviorScene(d.document.scenes[0]),layout);const apply=async commands=>{const x=drafts.extractActionDrafts(d.document.scenes[0],commands,layout);layout=x.layout;d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:behavior.translateBehaviorCommands(d.document.scenes[0],x.commands)});return d;};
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
if(groups.gameplayGroups(d.document.scenes[0])[0].members.length!==2)throw Error('Duplicate not appended');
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

const original=groups.gameplayGroups(d.document.scenes[0])[0];await apply([groups.setGroup(d.document.scenes[0],{...original,members:[...original.members].reverse()})]);
snap=await r.rpc('project.preview_reset',{project_revision:d.project_revision,scene_id:'main',scope_host:{version:1}});snap=await r.rpc('project.preview_input',{project_revision:d.project_revision,preview_revision:snap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});const reversed=positions();if(reversed[0]!==16||reversed[1]!==48)throw Error('Order was not respected '+JSON.stringify(reversed));
await apply([groups.setGroup(d.document.scenes[0],original)]);await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});r.close();
await until(()=>document.querySelector('button[title="New project"]')&&!document.querySelector('button[title="New project"]').disabled);
const file=document.querySelector('input[type=file][accept=".zip"]'),transfer=new DataTransfer();transfer.items.add(new File([fromBase64(archive.data_base64)],'groups.zip'));file.files=transfer.files;file.dispatchEvent(new Event('change',{bubbles:true}));
const button=text=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
await until(()=>button('Enemies'));button('Enemies').click();await until(()=>document.querySelector('.inspector h2')?.textContent==='Ordered group');
if(document.querySelectorAll('.inspector ol li').length!==2)throw Error('Group membership not visible');
document.querySelector('.inspector button[aria-label="Move enemy later"]').click();await until(()=>document.querySelector('.inspector ol li span')?.textContent==='instance_2');
document.querySelector('button[title="Undo"]').click();await until(()=>document.querySelector('.inspector ol li span')?.textContent==='Enemy');
document.querySelector('button[title="Redo"]').click();await until(()=>document.querySelector('.inspector ol li span')?.textContent==='instance_2');
document.querySelector('button[aria-label="Add group"]').click();await until(()=>document.querySelector('.inspector input')?.value==='New group');
const selectField=text=>[...document.querySelectorAll('.inspector label')].find(e=>e.textContent.startsWith(text))?.querySelector('select');
const member=selectField('Add object');member.value=instance.instance_id;member.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>document.querySelectorAll('.inspector ol li').length===1&&!document.querySelector('.inspector fieldset').disabled);
const groupInput=selectField('Input');groupInput.value='input_1';groupInput.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>selectField('Input')?.value==='input_1'&&!document.querySelector('.inspector fieldset').disabled);
button('Delete group').click();await until(()=>!button('New group'));button('Enemies').click();await until(()=>document.querySelectorAll('.inspector ol li').length===2);
document.querySelector('button[aria-label="Logic"]').click();await until(()=>document.querySelector('.wire-action button'));
const diamond=[...document.querySelectorAll('.wire-action button')].find(e=>e.getAttribute('aria-label')?.includes('Enemies'));if(!diamond)throw Error('Missing group action diamond');diamond.click();await until(()=>document.querySelector('.inspector select')?.value==='studio.group');if(![...document.querySelectorAll('.inspector select')].some(e=>e.value==='enemies'))throw Error('Group selection missing');

// Select Map and duplicate through its visible object inspector.
document.querySelector('button[aria-label="Map"]').click();await until(()=>document.querySelector('.map-object[aria-label="Enemy"]')?.getBoundingClientRect().width===64);await tick();
if(document.querySelector('.map-palette button[aria-label="Select"]').getAttribute('aria-pressed')!=='true')throw Error('Map entry did not select Select');
if(!document.querySelector('.map-camera')||document.querySelector('button[aria-label="Camera viewport"]').getAttribute('aria-pressed')!=='true')throw Error('Camera not shown on entry');
const layerButton=name=>[...document.querySelectorAll('.map-layer-controls button')].find(b=>b.textContent.trim()===name);
layerButton('BG1').click();await tick();
if(getComputedStyle(document.querySelector('.map-object')).pointerEvents!=='auto')throw Error('Background layer blocks object clicks');
const enemy=document.querySelector('.map-object[aria-label="Enemy"]');enemy.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1}));enemy.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:1}));
await until(()=>button('Duplicate object'));
if(layerButton('Objects').getAttribute('aria-pressed')!=='true')throw Error('Object selection did not activate its layer');
const paint=document.querySelector('.map-palette button[aria-label="Paint tile"]');paint.click();await tick();layerButton('BG2').click();await tick();
if(getComputedStyle(document.querySelector('.map-object')).pointerEvents!=='none'||layerButton('BG2').getAttribute('aria-pressed')!=='true')throw Error('Paint does not retain its explicit layer');
document.querySelector('.map-palette button[aria-label="Select"]').click();await tick();
const hitTile=()=>{const b=document.querySelector('.map-object[aria-label="Enemy"]').getBoundingClientRect(),c=document.querySelector('.map-stage canvas'),x=b.x+4.5*b.width,y=b.y+4.5*b.height;c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1,clientX:x,clientY:y}));c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:1,clientX:x,clientY:y}));};
hitTile();await tick();if(layerButton('Collision').getAttribute('aria-pressed')!=='true')throw Error('Collision not prioritised');
document.querySelector('button[aria-label="Hide Collision"]').click();await tick();hitTile();await tick();if(layerButton('BG2').getAttribute('aria-pressed')!=='true')throw Error('Hidden collision blocked BG2');
document.querySelector('button[aria-label="Hide BG2"]').click();await tick();hitTile();await tick();if(layerButton('BG1').getAttribute('aria-pressed')!=='true')throw Error('Hidden BG2 blocked BG1');
document.querySelector('button[aria-label="Camera viewport"]').click();await until(()=>!document.querySelector('.map-camera'));
document.querySelector('button[aria-label="Logic"]').click();await tick();document.querySelector('button[aria-label="Map"]').click();await until(()=>document.querySelector('.map-camera')&&document.querySelector('.map-object')?.getBoundingClientRect().width===64);
const currentEnemy=document.querySelector('.map-object[aria-label="Enemy"]');currentEnemy.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1}));currentEnemy.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:1}));
await until(()=>button('Duplicate object'));button('Duplicate object').click();await until(()=>document.body.textContent.includes('Place duplicate on the map'));
// Use the current map transform to place a third object two cells below the original.
const enemyBox=document.querySelector('.map-object[aria-label="Enemy"]').getBoundingClientRect(),mapCanvas=document.querySelector('.map-stage canvas'),cell=enemyBox.width;

mapCanvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1,clientX:enemyBox.x+cell/2,clientY:enemyBox.y+2.5*cell}));
await until(()=>document.querySelectorAll('.map-object').length===3);
if([...document.querySelectorAll('.map-object')].some(e=>!e.querySelector('img')))throw Error('Copied artwork missing');
button('Enemies').click();await until(()=>document.querySelectorAll('.inspector ol li').length===3);
document.querySelector('button[title="Save"]').click();await until(()=>document.querySelector('footer')?.innerText.includes('Saved'));
const {savedProjects}=await import('/src/storage.ts');const saved=(await savedProjects())[0];const reopen=new DataTransfer();reopen.items.add(new File([fromBase64(saved.archive)],'saved-groups.zip'));file.files=reopen.files;file.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>document.querySelector('footer')?.innerText.includes('Opened saved project'));await until(()=>button('Enemies'));button('Enemies').click();await until(()=>document.querySelectorAll('.inspector ol li').length===3);
return {completeDuplication:true,sharedBehavior:true,before,after,reversed,undoRedo:true,saveReopen:true,inspectorReorder:true,mapDuplicate:true,createGroup:true,mapSelectionPriority:true,cameraOnEntry:true};
})(); }
app.whenReady().then(async()=>{try{
const win=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'groups-test'}});
win.webContents.on('console-message',(_e,_l,msg)=>console.log(msg));await win.loadURL('http://localhost:5174/');
const result=await win.webContents.executeJavaScript('('+exercise.toString()+')()');
console.log(JSON.stringify(result,null,2));app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
