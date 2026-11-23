const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.resolve('dist-test/internal-flow/profile'));app.setPath('crashDumps',path.resolve('dist-test/internal-flow/crashes'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server;try{const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/internal-flow/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();const w=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{offscreen:true,partition:'internal-flow-test',backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
const result=await w.webContents.executeJavaScript("("+exercise.toString()+")("+JSON.stringify("/@fs/"+path.resolve("tests/browser-property-ui.ts").replaceAll("\\","/"))+")");
fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/internal-flow.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));w.webContents.invalidate();await new Promise(resolve=>setTimeout(resolve,300));fs.writeFileSync('dist-test/browser/internal-flow-canvas.png',(await w.webContents.capturePage()).toPNG());w.destroy();await server.close();app.exit(0);
}catch(e){console.error(e);await server?.close();app.exit(1);}});

async function exercise(testUIUrl){

const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};
const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),flows=await import('/src/flowAuthoring.ts');
console.log('probe: initializing worker');const behavior=await import('/src/behaviorAuthoring.ts'),maps=await import('/src/mapAuthoring.ts');const r=new BrowserRuntime();await r.initialize();console.log('probe: worker ready');const {root}=await r.transport('project.allocate');let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const drafts=await import('/src/actionDrafts.ts'),groups=await import('/src/gameplayGroups.ts'),endpoints=await import('/src/flowEndpoints.ts');let layout={scenes:{}};const view=()=>drafts.withActionDrafts(behavior.behaviorScene(d.document.scenes[0]),layout);const apply=async commands=>{if(!commands.length)return d;const x=drafts.extractActionDrafts(d.document.scenes[0],commands,layout);layout=x.layout;d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:endpoints.cleanFlowEndpointCommands(behavior.translateBehaviorCommands(d.document.scenes[0],x.commands))});return d;};
// Build and reopen an unfinished local flow without registering a shared definition.
const draftFlow=flows.placeFlow(d,d.document.scenes[0]);await apply(draftFlow.commands);
const unfinished={...draftFlow.definition,nodes:[...draftFlow.definition.nodes,{node_id:'find',kind:'target',target_id:'found',actor_ref:'unconfigured',group_ref:'unconfigured',search:{direction:'right',range:1,stop_on_terrain:true},when_found:{label:'Found',next:'unconnected'},when_missing:{label:'Missing',next:'unconnected'}},{node_id:'action',kind:'actions',actions:[],next:'unconnected'},{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{label:'True',next:'unconnected'},when_false:{label:'False',next:'unconnected'}}]};
await apply(flows.updateFlowDefinition(d.document.scenes[0],draftFlow.id,unfinished));
if(d.document.project.flowchart_definitions?.length)throw Error('New flow was made shared');
await r.rpc('project.save',{project_revision:d.project_revision});d=await r.rpc('project.load',{path:root});
if(flows.definitionFor(d,d.document.scenes[0],draftFlow.id)?.nodes.length!==4)throw Error('Unfinished local graph did not survive reopen');
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:{...d.document.scenes[0].machine_logic,flowcharts:[]}}]);
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'enemy',display_name:'Enemy',position:{x:2,y:2}}]);
const model=await import('/src/model.ts');
await apply([{kind:'map.create',asset_id:'world',width:8,height:8,tile_width:16,tile_height:16}]);await apply([maps.attachMap(d.document.scenes[0],d.document.map_assets[0])]);const attached=behavior.attachBehavior(d.document.scenes[0],'enemy');await apply(attached.commands);const bid=attached.id;const state=model.createState(view(),behavior.behaviorKey(bid,'self'),{x:1000,y:300});await apply(state.commands);await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Take turn'));const trigger={id:behavior.behaviorKey(bid,behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic.routes[0].route_id)};
await apply([model.connectRoute(view(),trigger.id,state.id)]);const placed=flows.placeFlow(d,d.document.scenes[0]);await apply(placed.commands);const def=flows.gridCheckFlow(placed.definition);def.display_name='Unwired probe';await apply(flows.updateFlowDefinition(view(),placed.id,def));await apply(flows.attachFlow(view(),placed.id,def,trigger.id,{entityId:'enemy',direction:'left',includeObjects:true}));await apply(flows.connectBlockedOutput(view(),placed.id,state.id));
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

const props=await import('/src/objectProperties.ts'),checks=await import('/src/propertyChecks.ts');
await apply(props.setProperty(d.document.scenes[0],'enemy',{name:'Health',type:'int',value:2}));
await apply(props.setProperty(d.document.scenes[0],'enemy',{name:'Alive',type:'bool',value:true}));
const dead=model.createState(view(),behavior.behaviorKey(bid,'self'),{x:1300,y:300});await apply(dead.commands);
await apply(behavior.addBehaviorInput(d.document.scenes[0],bid,behavior.behaviorSelection(d.document.scenes[0],state.id).id,'','Damage'));
const b=behavior.behaviors(d.document.scenes[0]).behaviors[0],damage=b.machine_logic.routes.at(-1),rid=behavior.behaviorKey(bid,damage.route_id);
const {React,createRoot}=await import(testUIUrl);
const {FlowInspector}=await import('/src/FlowInspector.tsx'),{ActionInspector}=await import('/src/VisualInspector.tsx'),{InputArguments}=await import('/src/InputArguments.tsx');
const host=document.createElement('div');document.body.appendChild(host);const ui=createRoot(host);let pending=Promise.resolve();
const edit=(build,after)=>{pending=apply(build(view(),d)).then(()=>after?.());};
const renderFlow=async()=>{ui.render(React.createElement(FlowInspector,{document:d,scene:view(),alias:f.id,nodeId:"check",busy:false,edit}));await tick();};
const select=async(label,value)=>{const element=[...host.querySelectorAll('label')].find(l=>l.childNodes[0]?.textContent.trim()===label)?.querySelector('select');if(!element)throw Error('Missing inspector control '+label+': '+host.innerText);element.value=value;element.dispatchEvent(new Event('change',{bubbles:true}));await pending;await tick();};

const input=model.addTrigger(d.document.scenes[0],d.document.scenes[0].states[0].state_id,'BUTTON_A','press');await apply(input.commands);
await apply([model.connectRoute(view(),input.id,d.document.scenes[0].states[0].state_id)]);
const target=await import('/src/targetAuthoring.ts'),{TargetFields}=await import('/src/TargetFields.tsx'),facing=await import('/src/facingAuthoring.ts');
await apply([{kind:'scene.entity.add',scene_id:'main',entity_id:'player',display_name:'Player',position:{x:1,y:2}}]);
const objects=await import('/src/mapObjects.ts');await apply([objects.setObjectCollision(d.document.scenes[0],'player',true)]);
await apply(facing.facingCommands(d.document.scenes[0],'player','right','main'));
const enemyInstance=behavior.behaviors(d.document.scenes[0]).instances[0];
await apply([groups.setGroup(d.document.scenes[0],{group_id:'enemies',display_name:'Enemies',input_ref:b.interface.inputs[0],members:[{entity_ref:'enemy',instance_ref:enemyInstance.instance_id}],eligible_when:{property_ref:'Alive',value:true}})]);
const renderTarget=async()=>{ui.render(React.createElement(TargetFields,{scene:view(),route:view().machine_logic.routes.find(r=>r.route_id===input.id),edit}));await tick();};
await renderTarget();host.querySelector('button').click();await tick();await pending;
await r.rpc('project.save',{project_revision:d.project_revision});d=await r.rpc('project.load',{path:root});
await renderTarget();await select('From object','player');await renderTarget();await select('In group','enemies');await renderTarget();await select('Direction','facing');await renderTarget();await select('Nothing found',d.document.scenes[0].states[0].state_id);
const send=visual.addMoveAction(view(),input.id);await apply(send.commands);
const inst=behavior.behaviors(d.document.scenes[0]).instances[0];

const renderSend=async()=>{ui.render(React.createElement(ActionInspector,{document:d,scene:view(),route:view().machine_logic.routes.find(r=>r.route_id===input.id),nodeId:send.id,index:0,selectAction:()=>{},edit}));await tick();};
await renderSend();await select('Action','send_input');await renderSend();await select('Receiving object','__found');await renderSend();await select('Event',damage.event_ref);await renderSend();
const press=async text=>{const b=[...host.querySelectorAll('button')].find(b=>b.textContent.trim()===text);if(!b)throw Error('Missing '+text);b.click();await tick();await pending;};
await press('Add value');
const name=host.querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(name,'Amount');name.dispatchEvent(new Event('input',{bubbles:true}));await tick();
const before=JSON.stringify(behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic);
await press('Add value to event');await renderSend();
if(JSON.stringify(behavior.behaviors(d.document.scenes[0]).behaviors[0].machine_logic)!==before)throw Error('Sender creation rewrote enemy logic');
if(behavior.behaviors(d.document.scenes[0]).behaviors[0].interface.input_arguments?.[damage.event_ref]?.Amount!=='int32')throw Error('Sender value not declared');
const valueDoc=JSON.stringify(d.document);d=await r.rpc('project.undo',{project_revision:d.project_revision});if(behavior.behaviors(d.document.scenes[0]).behaviors[0].interface.input_arguments?.[damage.event_ref]?.Amount)throw Error('Undo retained sender-created declaration');d=await r.rpc('project.redo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==valueDoc)throw Error('Redo did not restore sender declaration and value together');
const sent=visual.moveActions(view().machine_logic.routes.find(r=>r.route_id===input.id)).find(a=>a.nodeId===send.id).action;
if(sent.arguments?.Amount!==1||!visual.moveLabel(sent,view()).includes('Damage (Amount=1)'))throw Error('Sent Amount is missing: '+JSON.stringify({sent,label:visual.moveLabel(sent,view()),route:view().machine_logic.routes.find(r=>r.route_id===input.id),chain:model.linearResponse(view().machine_logic.routes.find(r=>r.route_id===input.id)),group:groups.gameplayGroups(view()),recipients:target.targetRecipients(view(),view().machine_logic.routes.find(r=>r.route_id===input.id),sent)}));



await apply([model.connectRoute(view(),rid,dead.id)]);
const f=flows.placeFlow(d,view());await apply(f.commands);await apply(flows.updateFlowDefinition(view(),f.id,flows.propertyCheckFlow(f.definition)));
await r.rpc('project.save',{project_revision:d.project_revision});d=await r.rpc('project.load',{path:root});
if(!flows.isPropertyFlow(flows.definitionFor(d,view(),f.id)))throw Error('Unfinished check did not reopen');
await apply(flows.attachFlow(view(),f.id,flows.propertyCheckFlow(f.definition),rid));

const receiverBefore=JSON.stringify(d.document);
ui.render(React.createElement(InputArguments,{behavior:behavior.behaviors(d.document.scenes[0]).behaviors[0],event:damage.event_ref,edit}));await tick();
if(!host.innerText.includes('Received values')||host.innerText.includes('Input arguments')||!host.innerText.includes('Amount'))throw Error('Received declaration is not visible');
if(host.querySelector('input[type=number]'))throw Error('Receiver must not ask for a sent amount');
if(JSON.stringify(d.document)!==receiverBefore)throw Error('Inspecting received values changed source');
await renderFlow();await select('Property','Alive');await renderFlow();
if(host.querySelectorAll('.flow-comparison select')[0].options.length!==2)throw Error('Boolean operators must be equality only');
await select('Property','Health');await renderFlow();await select('Comparison','le');
if(behavior.behaviors(d.document.scenes[0]).behaviors[0].properties.find(p=>p.name==='Health').writable)throw Error('Read check claimed write ownership');
if(!flows.isPropertyFlow(flows.definitionFor(d,view(),f.id)))throw Error('Updated property check no longer editable');

await apply(flows.connectBlockedOutput(view(),f.id,state.id));
const subtract=visual.addMoveAction(view(),rid,0,'before');await apply(subtract.commands);

const renderReceivedAction=async()=>{ui.render(React.createElement(ActionInspector,{document:d,scene:view(),route:view().machine_logic.routes.find(r=>r.route_id===rid),nodeId:subtract.id,index:0,selectAction:()=>{},edit}));await tick();};
await renderReceivedAction();await select('Action','input.apply');await renderReceivedAction();await select('Received value','Amount');await renderReceivedAction();await select('Object property','Health');await renderReceivedAction();
if(host.querySelectorAll('select')[3].value!=='subtract')throw Error('Selecting Amount lost the subtract operation');
if(visual.moveLabel(visual.moveActions(view().machine_logic.routes.find(r=>r.route_id===rid)).find(a=>a.nodeId===subtract.id).action,view())!=='Subtract Received Amount from Health')throw Error('Received label is unclear');

const defeat=visual.addMoveAction(view(),rid,0,'after');await apply(defeat.commands);

const renderAction=async()=>{ui.render(React.createElement(ActionInspector,{document:d,scene:view(),route:view().machine_logic.routes.find(r=>r.route_id===rid),nodeId:defeat.id,index:0,selectAction:()=>{},edit}));await tick();};
await renderAction();await select('Action','property.set');await renderAction();await select('Object property','Alive');await renderAction();
if(!host.innerText.includes('Value'))throw Error('Boolean property editor missing');



// Configure a normal internal action through the selected-node inspector.
const {FlowNodeProperties}=await import('/src/FlowNodeProperties.tsx'),flowActions=await import('/src/flowActions.ts');
let healthFlow=structuredClone(flows.definitionFor(d,view(),f.id));
// Leave the non-defeated branch unwired: it must finish, not run the defeat action.
const healthCheck=healthFlow.nodes.find(n=>n.kind==='decision'),oldFalse=healthCheck.when_false.next;
healthCheck.when_false.next='unconnected';healthFlow.nodes=healthFlow.nodes.filter(n=>n.node_id!==oldFalse);
// The fixture originally authored a second border output; remove that test wiring
// so this acceptance exercises a genuinely unwired internal branch.
healthFlow.outputs=healthFlow.outputs.filter(o=>o.output_id!=='blocked');
const withoutBlocked=structuredClone(view().machine_logic.routes.find(r=>r.route_id===rid));
const healthCall=withoutBlocked.response.nodes.find(n=>n.kind==='call'),blockedTerminal=healthCall.continuations.blocked;
delete healthCall.continuations.blocked;withoutBlocked.response.nodes=withoutBlocked.response.nodes.filter(n=>n.node_id!==blockedTerminal);
await apply([{kind:'scene.response.set',scene_id:'main',route:withoutBlocked}]);
healthFlow.nodes.push({node_id:'subtract_inside',kind:'actions',actions:[],next:healthFlow.root});healthFlow.root='subtract_inside';
await apply(flows.updateFlowDefinition(view(),f.id,healthFlow));
const renderInside=async()=>{ui.render(React.createElement(FlowNodeProperties,{definition:flows.definitionFor(d,view(),f.id),nodeId:'subtract_inside',scene:view(),document:d,edit,change:def=>edit(s=>flows.updateFlowDefinition(s,f.id,def)),remove:()=>{}}));await tick();};
await renderInside();await select('Action','property.add');await renderInside();
if(host.innerText.includes('Use received value'))throw Error('Callable exposes unsupported received-value application');
await r.rpc('project.save',{project_revision:d.project_revision});d=await r.rpc('project.load',{path:root});
await renderInside();if(host.querySelector('label select').value!=='property.add')throw Error('Unfinished internal action lost selected kind');
await select('Property','Health');await renderInside();
const amount=host.querySelector('input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(amount,'-1');amount.dispatchEvent(new Event('input',{bubbles:true}));amount.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));await pending;await tick();
await apply(visual.removeMoveAction(view(),rid,subtract.id,0));
const inside=flows.definitionFor(d,view(),f.id);if(inside.nodes.find(n=>n.node_id==='subtract_inside').actions[0].value!==-1)throw Error('Internal subtract was not saved');
const beforeInsideUndo=JSON.stringify(d.document);d=await r.rpc('project.undo',{project_revision:d.project_revision});d=await r.rpc('project.redo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==beforeInsideUndo)throw Error('Internal action history changed source');
await apply(groups.duplicateEnemy(d.document.scenes[0],'enemy',{x:4,y:2}));
await apply(groups.groupMemberChange(d.document.scenes[0],'enemies',grid.gridEntities(d.document.scenes[0]).find(e=>e.entity_id!=='enemy'&&e.entity_id!=='player').entity_id));
const response=d.document.scenes[0].machine_logic.routes.find(x=>x.route_id===input.id).response;
const definition={flowchart_id:'attack_flow',display_name:'Attack',parameters:[],outputs:[{output_id:'out',label:'Done'},{output_id:'blocked',label:'Nothing found'}],root:response.root,nodes:response.nodes.map(n=>n.kind==='return'?{node_id:n.node_id,kind:'return',output_ref:n.node_id==='target_end_1'?'blocked':'out'}:n)};
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:{...d.document.scenes[0].machine_logic,flowcharts:[...(d.document.scenes[0].machine_logic.flowcharts??[]),definition],routes:d.document.scenes[0].machine_logic.routes.map(route=>route.route_id!==input.id?route:{...route,response:{root:'call_attack',nodes:[{node_id:'call_attack',kind:'call',flowchart_ref:'attack_flow',arguments:{},continuations:{out:'done',blocked:'done'}},{node_id:'done',kind:'return',target_state:'start'}]}})}}]);
// Reproduce an older Studio-created disconnected outer output, then repair atomically.
const brokenGraph=structuredClone(d.document.scenes[0].machine_logic);
brokenGraph.routes.find(x=>x.route_id===input.id).response.nodes.find(n=>n.node_id==='call_attack').continuations.blocked='unconnected';
await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:brokenGraph}]);
const brokenSource=JSON.stringify(d.document);
await apply(flows.repairDisconnectedFlowOutputs(d.document.scenes[0]));
const repairedSource=JSON.stringify(d.document);
d=await r.rpc('project.undo',{project_revision:d.project_revision});
if(JSON.stringify(d.document)!==brokenSource)throw Error('Repair undo changed unrelated source');
d=await r.rpc('project.redo',{project_revision:d.project_revision});
if(JSON.stringify(d.document)!==repairedSource)throw Error('Repair redo lost source');
console.log('diagnostics',JSON.stringify(d.execution_issues));
if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));
const source=JSON.stringify(d.document);d=await r.rpc('project.undo',{project_revision:d.project_revision});d=await r.rpc('project.redo',{project_revision:d.project_revision});
if(JSON.stringify(d.document)!==source)throw Error('History lost changes');
await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});
const fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});d=await fresh.rpc('project.load',{path:imported.root});
let snap=await fresh.rpc('project.preview_reset',{project_revision:d.project_revision,scene_id:'main',scope_host:{version:1}});
const hit=async()=>snap=await fresh.rpc('project.preview_input',{project_revision:d.project_revision,preview_revision:snap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
await hit();console.log('first',JSON.stringify(snap.instances));
const first=snap.instances.find(i=>i.instance_id===inst.instance_id);if(first.properties.Health!==1||!first.properties.Alive)throw Error('First hit incorrect');
await hit();console.log('second',JSON.stringify(snap.instances));
const second=snap.instances.find(i=>i.instance_id===inst.instance_id);if(second.properties.Health!==0||second.properties.Alive!==false)throw Error('Defeat incorrect');
const other=snap.instances.find(i=>i.instance_id!==inst.instance_id);if(other.properties.Health!==2||other.properties.Alive!==true)throw Error('Damage leaked to other instance');
await hit();if(snap.instances.some(i=>i.properties.Health!==(i.instance_id===inst.instance_id?0:2)))throw Error('No target changed Health');
const built=await fresh.rpc('project.build_package',{project_revision:d.project_revision});
const {FlowCanvas}=await import('/src/FlowCanvas.tsx');
host.style.cssText='position:fixed;inset:0;z-index:9999;background:#eef3ef';
ui.render(React.createElement(FlowCanvas,{definition,positions:{},select:()=>{},change:()=>{},place:()=>{},move:()=>{}}));await tick();
if(host.querySelector('nav')||host.querySelector('[data-flow-node="pass"]'))throw Error('Obsolete internal palette or output card');
if(!host.querySelector('.flow-boundary-core'))throw Error('Flow border sockets missing');
// Real pointer placement, movement and border wiring are covered by browser-flow-pointer.cjs.
fresh.close();r.close();return {passed:true,first,second,build:built.package.sha256};
}
