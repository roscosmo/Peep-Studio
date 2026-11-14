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
await apply([model.connectRoute(behavior.behaviorScene(d.document.scenes[0]),trigger.id,state.id)]);const placed=flows.placeFlow(d,d.document.scenes[0]);await apply(placed.commands);const def=flows.gridCheckFlow(placed.definition);def.display_name='Unwired probe';await apply([{kind:'project.flowchart.set',definition:def}]);await apply(flows.attachFlow(behavior.behaviorScene(d.document.scenes[0]),placed.id,def,trigger.id,{entityId:'enemy',direction:'left',includeObjects:false}));await apply(flows.connectBlockedOutput(behavior.behaviorScene(d.document.scenes[0]),placed.id,state.id));const brokenGraph=structuredClone(d.document.scenes[0].machine_logic);delete brokenGraph.instance_behaviors.behaviors[0].machine_logic.flowchart_links;delete brokenGraph.instance_behaviors.behaviors[0].destinations;
d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'scene.machines.set',scene_id:'main',machine_logic:brokenGraph}]});
if(!d.execution_issues?.some(i=>i.code==='FLOW_CALL_INVALID'))throw Error('Legacy fixture did not reproduce missing callable');
const routesBefore=JSON.stringify(brokenGraph.instance_behaviors.behaviors[0].machine_logic.routes);
await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});r.close();console.log('probe: fixture built');
await until(()=>document.querySelector('button[title="New project"]')&&!document.querySelector('button[title="New project"]').disabled);
const input=document.querySelector('input[type=file][accept=".zip"]'),transfer=new DataTransfer();transfer.items.add(new File([fromBase64(archive.data_base64)],'probe.zip'));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>document.querySelector('button[aria-label="Logic"]')&&!document.querySelector('button[aria-label="Logic"]').disabled);await until(()=>[...document.querySelectorAll('.tree-state')].some(e=>e.textContent==='Unwired probe'));
document.querySelector('button[aria-label="Logic"]').click();await tick();[...document.querySelectorAll('.tree-state')].find(e=>e.textContent==='Unwired probe').click();await tick();
const selects=()=>[...document.querySelectorAll('.inspector select')];const direction=()=>selects().find(e=>[...e.options].some(o=>o.value==='left'));const object=()=>selects().find(e=>[...e.options].some(o=>o.value==='enemy'));await until(()=>direction());
console.log('probe: controls open');
document.querySelector('.errors-button').click();await tick();
const repair=()=>[...document.querySelectorAll('.problems button')].find(b=>b.textContent==='Repair behaviour flowchart references');
if(!repair())throw Error('Repair action not exposed');
repair().click();await until(()=>!repair());
document.querySelector('button[title="Undo"]').click();await until(()=>repair());
document.querySelector('button[title="Redo"]').click();await until(()=>!repair());
document.querySelector('.problems header button').click();await tick();
const results=[];const count=()=>document.querySelectorAll('.wire-action').length;
async function add(prefix,fraction){const back=[...document.querySelectorAll('.palette button')].find(b=>b.textContent.includes('Logic tools'));back?.click();await tick();document.querySelector('.palette button[aria-label="Action"]').click();await tick();await until(()=>document.querySelector('.react-flow__edge[data-id^="'+prefix+':"] .react-flow__edge-path'));const path=document.querySelector('.react-flow__edge[data-id^="'+prefix+':"] .react-flow__edge-path');if(!path)throw Error('Missing '+prefix+' edges='+[...document.querySelectorAll('.react-flow__edge')].map(e=>e.getAttribute('data-id')).join(',')+' body='+document.body.innerText.slice(-2000));const pt=path.getPointAtLength(path.getTotalLength()*fraction),screen=new DOMPoint(pt.x,pt.y).matrixTransform(path.getScreenCTM());path.dispatchEvent(new MouseEvent('click',{bubbles:true,button:0,clientX:screen.x,clientY:screen.y}));await until(()=>document.querySelector('.inspector h2')?.textContent==='Transition action');await until(()=>!document.querySelector('footer')?.innerText.includes('Updating'));await tick();results.push({phase:prefix,count:count(),inspector:document.querySelector('.inspector')?.textContent});}
await add('route',.35);
const cell=[...document.querySelectorAll('.inspector select')].find(e=>[...e.options].some(o=>o.value==='choose_cell'));if([...cell.options].filter(o=>!o.disabled).map(o=>o.value).join(',')!=='cell_1')throw Error('Checked cell options include unrelated cells');cell.value='cell_1';cell.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>!document.querySelector('footer')?.innerText.includes('Updating'));await tick();results.push({configured:cell.value,error:document.body.innerText.includes('could not be completed')});
await add('blocked',.65);
if([...document.querySelectorAll('.inspector select option')].some(o=>o.value==='cell_1'))throw Error('Blocked branch offered a successful check');
await add('flow-in',.4);

const history=async(title,countExpected)=>{document.querySelector('button[title="'+title+'"]').click();await until(()=>document.querySelector('footer')?.innerText.startsWith(title==='Undo'?'Undone':'Redone'));await tick();if(count()!==countExpected)throw Error(title+' did not restore actions');};
await history('Undo',2);await history('Redo',3);
document.querySelector('button[title="Save"]').click();await until(()=>document.querySelector('footer')?.innerText.includes('Saved'));const {savedProjects}=await import('/src/storage.ts'),{openArchive}=await import('/src/projectArchive.ts'),{toBase64}=await import('/src/runtime.ts');const saved=(await savedProjects())[0],unpacked=await openArchive(fromBase64(saved.archive));
const fresh=new BrowserRuntime();await fresh.initialize();let reopened;try{const loaded=await fresh.transport('project.import',{data_base64:toBase64(unpacked.archive)});reopened=await fresh.rpc('project.load',{path:loaded.root});}finally{fresh.close();}
const rebuilt=behavior.behaviorScene(reopened.document.scenes[0]).machine_logic.routes.find(r=>r.route_id===trigger.id),visual=await import('/src/visualAuthoring.ts');
if(reopened.execution_issues?.some(i=>i.code==='FLOW_CALL_INVALID'))throw Error('Repaired callable still unresolved after reopen');
for(const phase of ['before','after','blocked'])if(visual.moveActions(rebuilt,phase).length!==1)throw Error('Saved branch lost action: '+phase);
results.push({history:true,savedLayout:unpacked.layout.scenes.main.actionPositions,executionIssues:reopened.execution_issues});
const file=document.querySelector('input[type=file][accept=".zip"]'),again=new DataTransfer();again.items.add(new File([fromBase64(saved.archive)],'reopened.zip'));file.files=again.files;file.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>document.querySelector('footer')?.innerText.includes('Opened saved project'));await until(()=>count()===3);results.push({reopened:true});

console.log('ACTION_RESULT',JSON.stringify(results));return results;
})();}
app.whenReady().then(async()=>{try{
const win=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{backgroundThrottling:false,partition:'action-tools-test'}});
win.webContents.on('console-message',(_e,_l,msg)=>console.log(msg));await win.loadURL('http://localhost:5174/');
const result=await win.webContents.executeJavaScript('('+exercise.toString()+')()');
console.log(JSON.stringify(result,null,2));app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
