const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const output=path.resolve('dist-test/flow-facing-worker');
app.setPath('userData',path.join(output,'profile'));app.setPath('crashDumps',path.join(output,'crashes'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server,win;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(output,'vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();
 win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);await win.loadURL(server.resolvedUrls.local[0]);
 const archive=fs.readFileSync('Peep Studio production tests/Dungeon.peepproj.zip').toString('base64');
 const result=await win.webContents.executeJavaScript('('+exercise.toString()+')('+JSON.stringify(archive)+')');
 fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 win.destroy();await server.close();app.quit();
 }catch(e){console.error(e);win?.destroy();await server?.close();app.exit(1);}});
setTimeout(()=>{console.error('Facing worker check timed out');app.exit(1);},120000).unref();
async function exercise(archive){
 const {BrowserRuntime}=await import('/src/runtime.ts'),fa=await import('/src/flowActions.ts'),{publishOrdinaryFlows}=await import('/src/ordinaryFlows.ts');
 const r=new BrowserRuntime();await r.initialize();const results=[];
 try{for(const ordinary of [false,true]){
 const imported=await r.transport('project.import',{data_base64:archive});let d=await r.rpc('project.load',{path:imported.root});
 const s=d.document.scenes[0],g=structuredClone(s.machine_logic),route=g.routes.find(r=>r.event_ref===s.input_actions.find(a=>a.logical_source==='BUTTON_A'&&a.event_kind==='press').action_id);
 const ref=g.world_references.find(r=>r.semantic==='facing'&&r.writer?.id===route.machine_ref),def={flowchart_id:'facing_probe',display_name:'Facing probe',parameters:[],outputs:[{output_id:'out'}],root:'action',nodes:[{node_id:'action',kind:'actions',actions:[],next:'end'},{node_id:'end',kind:'return',output_ref:'out'}],...(ordinary?{layout:{responseLocal:true}}:{})};
 route.response={root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:def.flowchart_id,arguments:{},continuations:{out:'end'}},{node_id:'end',kind:'return',target_state:route.from_states[0]}]};g.flowcharts=[...(g.flowcharts??[]),def];
 const staged={...s,machine_logic:g};const commands=fa.setFlowAction(d,staged,def,'action',0,{kind:'facing.set',property_ref:ref.reference_id,direction:'left'});
 for(const c of commands)if(c.kind==='scene.machines.set'&&ordinary)c.machine_logic=publishOrdinaryFlows(c.machine_logic).graph;
 d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
 if(d.execution_issues.length)throw Error(JSON.stringify(d.execution_issues));
 let snap=await r.rpc('project.preview_reset',{project_revision:d.project_revision,scene_id:s.scene_id,scope_host:{version:1}});
 snap=await r.rpc('project.preview_input',{project_revision:d.project_revision,preview_revision:snap.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
 const selector=g.presentation_selectors.find(p=>p.rules.some(rule=>rule.when?.reference_ref===ref.reference_id)),rule=selector.rules.find(rule=>rule.when?.direction==='left');
 const expected=rule.visual_ref??d.document.animations.find(a=>a.animation_id===rule.animation_ref).frame_refs[0];
 const actual=snap.objects.find(o=>o.object_id===selector.object_ref)?.effective.visual_ref;
 if(actual!==expected)throw Error('Facing did not select Left artwork: '+JSON.stringify({actual,expected}));
 const authored=JSON.stringify(d.document.scenes[0].machine_logic);d=await r.rpc('project.undo',{project_revision:d.project_revision});d=await r.rpc('project.redo',{project_revision:d.project_revision});
 if(JSON.stringify(d.document.scenes[0].machine_logic)!==authored)throw Error('Undo/redo changed Facing flow');
 const built=await r.rpc('project.build_package',{project_revision:d.project_revision});
 await r.rpc('project.save',{project_revision:d.project_revision});const saved=await r.transport('project.export',{root:imported.root});
 const again=await r.transport('project.import',{data_base64:saved.data_base64});const reopened=await r.rpc('project.load',{path:again.root});const rebuilt=await r.rpc('project.build_package',{project_revision:reopened.project_revision});
 if(built.package.sha256!==rebuilt.package.sha256)throw Error('Facing flow package changed after reopen');
 results.push({mode:ordinary?'ordinary':'callable',selectedFrame:actual,history:true,revisions:[d.project_revision,reopened.project_revision],sha256:built.package.sha256});
 }return results;}finally{r.close();}
}
