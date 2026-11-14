// Full Studio interaction regression. Requires the existing browser dev server on localhost:5174.
// Uses a nonpersistent browser partition and disposable public-API projects only.
const {app,BrowserWindow}=require('electron');
const path=require('node:path');
app.setPath('userData',path.resolve(__dirname,'../dist-test/merge-inputs/profile'));
app.setPath('crashDumps',path.resolve(__dirname,'../dist-test/merge-inputs/crashes'));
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
const visual=await import('/src/visualAuthoring.ts');
const inputRoute=model.addTrigger(d.document.scenes[0],d.document.scenes[0].states[0].state_id,'BUTTON_A','press');await apply(inputRoute.commands);
await apply([model.connectRoute(d.document.scenes[0],inputRoute.id,d.document.scenes[0].states[0].state_id)]);
const action=visual.addMoveAction(d.document.scenes[0],inputRoute.id);await apply(action.commands);

const second=model.createState(behavior.behaviorScene(d.document.scenes[0]),behavior.behaviorKey(bid,'self'),{x:1300,y:500});await apply(second.commands);
const legacy=structuredClone(d.document.scenes[0].machine_logic),lb=legacy.instance_behaviors.behaviors[0];
lb.interface.inputs.push('input_2');lb.machine_logic.events.push({event_id:'input_2',display_name:'TAKE TURN'});
lb.machine_logic.routes.push({...structuredClone(lb.machine_logic.routes[0]),route_id:'second',event_ref:'input_2',from_states:[behavior.behaviorSelection(d.document.scenes[0],second.id).id]});
d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'scene.machines.set',scene_id:'main',machine_logic:legacy}]});
await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});r.close();
await until(()=>document.querySelector('button[title="New project"]')&&!document.querySelector('button[title="New project"]').disabled);
const input=document.querySelector('input[type=file][accept=".zip"]'),transfer=new DataTransfer();transfer.items.add(new File([fromBase64(archive.data_base64)],'probe.zip'));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>document.querySelector('button[aria-label="Logic"]')&&!document.querySelector('button[aria-label="Logic"]').disabled);await until(()=>[...document.querySelectorAll('.tree-state')].some(e=>e.textContent==='Unwired probe'));
document.querySelector('button[aria-label="Logic"]').click();await tick();[...document.querySelectorAll('.tree-state')].find(e=>e.textContent==='Unwired probe').click();await tick();
const selects=()=>[...document.querySelectorAll('.inspector select')];const direction=()=>selects().find(e=>[...e.options].some(o=>o.value==='left'));const object=()=>selects().find(e=>[...e.options].some(o=>o.value==='enemy'));await until(()=>direction());

await until(()=>document.querySelector('.wire-action'));
const selectAction=async()=>{
 const edge=document.querySelector('.react-flow__edge[data-id^="route:'+inputRoute.id+':"]');
 const diamond=document.querySelector('.wire-action[data-machine-id="main"] button');if(!diamond)throw Error('Missing ordinary action diamond');
 diamond.dispatchEvent(new MouseEvent('click',{bubbles:true}));await until(()=>document.querySelector('.inspector h2')?.textContent==='Transition action');
};
await selectAction();
const field=value=>[...document.querySelectorAll('.inspector select')].find(e=>[...e.options].some(o=>o.value===value));
const change=(select,value)=>{select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));};
change(field('send_event'),'send_event');await until(()=>field('choose_instance'));
const instance=behavior.behaviors(d.document.scenes[0]).instances[0].instance_id;
change(field('choose_instance'),instance);
await until(()=>field('choose_instance')?.value===instance&&field('input_1'));
if([...field('input_1').options].find(o=>o.value==='input_1').textContent!=='Take turn')throw Error('Input label missing');

change(field('choose_input'),'input_2');await until(()=>field('choose_input')?.value==='input_2');await tick();
document.querySelector('.errors-button').click();await tick();
document.querySelector('.repair-inputs').click();await until(()=>!document.querySelector('.repair-inputs'));await tick();
document.querySelector('button[title="Undo"]').click();await until(()=>document.querySelector('.repair-inputs'));
document.querySelector('button[title="Redo"]').click();await until(()=>!document.querySelector('.repair-inputs'));
document.querySelector('.problems header button').click();await tick();
await until(()=>field('choose_input')?.value==='input_1');
if(field('choose_input').options.length!==2)throw Error('Duplicate options remain');

document.querySelector('button[title="Save"]').click();await until(()=>document.querySelector('footer')?.innerText.includes('Saved'));
const {savedProjects}=await import('/src/storage.ts'),{openArchive}=await import('/src/projectArchive.ts'),{toBase64}=await import('/src/runtime.ts');
const saved=(await savedProjects())[0],unpacked=await openArchive(fromBase64(saved.archive));
const fresh=new BrowserRuntime();await fresh.initialize();try{
 const loaded=await fresh.transport('project.import',{data_base64:toBase64(unpacked.archive)}),reopened=await fresh.rpc('project.load',{path:loaded.root});
 if(behavior.behaviors(reopened.document.scenes[0]).behaviors[0].interface.inputs.length!==1)throw Error('Duplicate repair lost on reopen');
 const route=reopened.document.scenes[0].machine_logic.routes.find(r=>r.route_id===inputRoute.id),send=visual.moveActions(route)[0].action;
 if(send.kind!=='send_event'||send.instance_ref!==instance||send.event_ref!=='input_1')throw Error('Saved action lost selection '+JSON.stringify(send));
}finally{fresh.close();}
const file=document.querySelector('input[type=file][accept=".zip"]'),again=new DataTransfer();again.items.add(new File([fromBase64(saved.archive)],'reopened.zip'));file.files=again.files;file.dispatchEvent(new Event('change',{bubbles:true}));
await until(()=>document.querySelector('footer')?.innerText.includes('Opened saved project'));await until(()=>document.querySelector('.wire-action[data-machine-id="main"] button'));
await selectAction();await until(()=>field('choose_instance')?.value===instance&&field('choose_input')?.value==='input_1');
return {inspector:'Enemy → Take turn',savedSource:true,reopenedInspector:true};
})(); }
app.whenReady().then(async()=>{try{
const win=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{backgroundThrottling:false,partition:'merge-inputs-test'}});
win.webContents.on('console-message',(_e,_l,msg)=>console.log(msg));await win.loadURL('http://localhost:5174/');
const result=await win.webContents.executeJavaScript('('+exercise.toString()+')()');
console.log(JSON.stringify(result,null,2));app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
