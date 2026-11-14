// Full Studio interaction regression. Requires the existing browser dev server on localhost:5174.
// Uses a nonpersistent browser partition and disposable public-API projects only.
const {app,BrowserWindow}=require('electron');
const path=require('node:path');
app.setPath('userData',path.resolve(__dirname,'../dist-test/draft-actions/profile'));
app.setPath('crashDumps',path.resolve(__dirname,'../dist-test/draft-actions/crashes'));
app.commandLine.appendSwitch('disable-gpu');
setTimeout(()=>{console.error('Action tools UI test timed out');app.exit(1);},60000);
async function exercise(){return (async()=>{
const tick=()=>new Promise(r=>setTimeout(r,80));
const until=async(test)=>{for(let i=0;i<300;i++){if(test())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+document.body.innerText.slice(-1600));};

const {BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),model=await import('/src/model.ts');
const r=new BrowserRuntime();await r.initialize();const {root}=await r.transport('project.allocate');
let d=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
const apply=async commands=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
const scene=d.document.scenes[0],state=model.createState(scene,scene.machine_logic.machines[0].machine_id,{x:800,y:400});await apply(state.commands);
const trigger=model.addTrigger(d.document.scenes[0],d.document.scenes[0].states[0].state_id,'BUTTON_A','press');await apply(trigger.commands);
await apply([model.connectRoute(d.document.scenes[0],trigger.id,state.id)]);
await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root});r.close();
await until(()=>document.querySelector('button[title="New project"]')&&!document.querySelector('button[title="New project"]').disabled);
const input=document.querySelector('input[type=file][accept=".zip"]'),transfer=new DataTransfer();transfer.items.add(new File([fromBase64(archive.data_base64)],'probe.zip'));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>document.querySelector('button[aria-label="Logic"]')&&!document.querySelector('button[aria-label="Logic"]').disabled);
document.querySelector('button[aria-label="Logic"]').click();
await until(()=>document.querySelector('.react-flow__edge[data-id^="route:"] .react-flow__edge-path'));
document.querySelector('.palette button[aria-label="Action"]').click();await tick();
const path=document.querySelector('.react-flow__edge[data-id^="route:"] .react-flow__edge-path'),pt=path.getPointAtLength(path.getTotalLength()*.4),screen=new DOMPoint(pt.x,pt.y).matrixTransform(path.getScreenCTM());
path.dispatchEvent(new MouseEvent('click',{bubbles:true,button:0,clientX:screen.x,clientY:screen.y}));
await until(()=>document.querySelector('.unconfigured-action'));
if(document.querySelector('.unconfigured-action button').textContent!=='?')throw Error('Not a question mark draft');
document.querySelector('button[title="Undo"]').click();await until(()=>!document.querySelector('.unconfigured-action'));
document.querySelector('button[title="Redo"]').click();await until(()=>document.querySelector('.unconfigured-action'));
document.querySelector('.unconfigured-action button').click();
const field=value=>[...document.querySelectorAll('.inspector select')].find(e=>[...e.options].some(o=>o.value===value));
const kind=field('studio.unconfigured');if(kind.value!=='studio.unconfigured')throw Error('Default action type assigned');
kind.value='send_event';kind.dispatchEvent(new Event('change',{bubbles:true}));await until(()=>field('choose_instance'));await tick();
if(!document.querySelector('.unconfigured-action'))throw Error('Partial settings became executable');
document.querySelector('button[title="Save"]').click();await until(()=>document.querySelector('footer')?.innerText.includes('Saved'));
const {savedProjects}=await import('/src/storage.ts'),{openArchive}=await import('/src/projectArchive.ts'),{toBase64}=await import('/src/runtime.ts');
const saved=(await savedProjects())[0],unpacked=await openArchive(fromBase64(saved.archive));
const fresh=new BrowserRuntime();await fresh.initialize();try{
 const loaded=await fresh.transport('project.import',{data_base64:toBase64(unpacked.archive)}),reopened=await fresh.rpc('project.load',{path:loaded.root});
 if(reopened.execution_issues?.length)throw Error(JSON.stringify(reopened.execution_issues));
 const response=reopened.document.scenes[0].machine_logic.routes.find(r=>r.route_id===trigger.id).response;
 if(response.nodes.some(n=>n.actions?.length))throw Error('Draft leaked into executable source');
 let snap=await fresh.rpc('project.preview_reset',{project_revision:reopened.project_revision,scene_id:'main',scope_host:{version:1}});
 snap=await fresh.rpc('project.preview_input',{project_revision:reopened.project_revision,preview_revision:snap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
 if(!snap.machines?.some(m=>m.state_id===state.id))throw Error('Transition did not reach target '+JSON.stringify({...snap,framebuffer:undefined}));
}finally{fresh.close();}
const file=document.querySelector('input[type=file][accept=".zip"]'),again=new DataTransfer();again.items.add(new File([fromBase64(saved.archive)],'reopened.zip'));file.files=again.files;file.dispatchEvent(new Event('change',{bubbles:true}));
await until(()=>document.querySelector('footer')?.innerText.includes('Opened saved project'));await until(()=>document.querySelector('.unconfigured-action'));
document.querySelector('.unconfigured-action button').click();await until(()=>field('choose_instance'));
if(field('send_event').value!=='send_event')throw Error('Partial settings lost');
return {redDraft:true,partialSettingsSaved:true,previewSkipsDraft:true,reopened:true};
})(); }
app.whenReady().then(async()=>{try{
const win=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{backgroundThrottling:false,partition:'draft-actions-test'}});
win.webContents.on('console-message',(_e,_l,msg)=>console.log(msg));await win.loadURL('http://localhost:5174/');
const result=await win.webContents.executeJavaScript('('+exercise.toString()+')()');
console.log(JSON.stringify(result,null,2));app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
