const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {app,BrowserWindow}=require('electron');
const root=path.resolve(process.argv[2]||'dist-browser');
app.setPath('userData',path.resolve('dist-test/website-profile'));app.setPath('crashDumps',path.resolve('dist-test/website-profile/crashes'));app.commandLine.appendSwitch('disable-gpu');
const requests=[],failures=[];
let server;
app.whenReady().then(async()=>{try{
 server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');requests.push(url.pathname);
  if(url.pathname==='/peep-studio'){res.writeHead(301,{Location:'/peep-studio/'});res.end();return;}
  if(!url.pathname.startsWith('/peep-studio/')){failures.push(url.pathname);res.writeHead(404);res.end();return;}
  const relative=decodeURIComponent(url.pathname.slice('/peep-studio/'.length))||'index.html',file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  try{const bytes=fs.readFileSync(file);const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(bytes);}catch{failures.push(url.pathname);res.writeHead(404);res.end();}
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const w=new BrowserWindow({show:false,width:1400,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'website-'+Date.now()}});
 const external=[];w.webContents.session.webRequest.onBeforeRequest((details,callback)=>{if(/^https?:/.test(details.url)&&!details.url.startsWith(origin+'/')){external.push(details.url);callback({cancel:true});}else callback({});});
 const js=async s=>{try{return await w.webContents.executeJavaScript(s);}catch(e){console.error('Browser evaluation failed:',s.slice(0,180));throw e;}};
 const wait=async s=>{for(let n=0;n<300;n++){if(await js(s))return;await new Promise(r=>setTimeout(r,100));}throw Error('Timeout '+s+' '+await js('document.body.innerText.slice(-1500)'));};
 await w.loadURL(origin+'/peep-studio/');
 const pin=require('../browser/runtime-release.json');
 const discovery=await js(`new Promise((resolve,reject)=>{const worker=new Worker(new URL('peepos/${pin.revision}/worker.js',location.href),{type:'module'});const timer=setTimeout(()=>{worker.terminate();reject(Error('Discovery timeout'));},30000);worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(Error(e.message));};worker.onmessage=({data})=>{clearTimeout(timer);worker.terminate();if(data.error)reject(Error(JSON.stringify(data.error)));else resolve(data.result);};worker.postMessage({id:1,kind:'init'});})`);
 assert.equal(discovery.hello.service_api_version,pin.api);assert.equal(discovery.hello.protocol_version,pin.protocol);assert.equal(discovery.manifest.backend_source_commit,pin.revision);assert.equal(discovery.manifest.contract_snapshot_revision,pin.revision);
 if(pin.api>=154)assert.equal(discovery.hello.target_authoring.package_requirements.minimum_visual_objects_per_scene,0);
 if(pin.api>=159){
  assert.equal(discovery.hello.authoring_foundation.scene_background.command,'scene.background.set');
  assert.equal(discovery.hello.authoring_foundation.actor_editing.visual_alignment.primary_field,'world.entities[].visual_alignment');
  assert.equal(discovery.hello.scene_machines.event_responses.branch_convergence,true);
  assert.equal(discovery.hello.execution_semantics.contracts.terminal_order_v1.callable_flows.multiple_incoming_edges,true);
 }
 if(pin.api>=157){
  assert.ok(discovery.hello.authoring_foundation.scene_lifecycle.commands.includes('scene.delete'));
  assert.equal(discovery.hello.scene_thumbnails.scene_filter.field,'scene_id');
  assert.equal(discovery.hello.targeted_inputs.received_comparisons.response_program_revision,12);
  assert.ok(discovery.hello.execution_semantics.contracts.terminal_order_v1.callable_flows.types.includes('visual'));
  assert.ok(discovery.hello.execution_semantics.contracts.terminal_order_v1.callable_flows.types.includes('facing'));
 }
 if(pin.api>=153){
  const target=discovery.hello.target_authoring;
  assert.equal(target.version,pin.api>=165?3:1);
  assert.equal(target.contexts.typed_callable_flow.build_supported,true);
  assert.equal(target.actions.runtime_camera.all_contexts.author_save,false);
  assert.equal(target.actions.send_and_typed_input.typed_callable_flow.author_save,false);
  assert.ok(target.contexts.actor_output_response.build_projection);
  assert.equal(target.source_reuse.project_typed_flow_links.installed_runtime,false);
  assert.equal(target.source_reuse.project_typed_flow_links.build_supported,true);
 }
 if(pin.api>=152){
  const groups=discovery.hello.scene_machines?.gameplay_groups??discovery.hello.gameplay_groups;
  assert.equal(groups?.device_subset?.continuation,'response_graph');
  assert.equal(groups.device_subset.response_program_revision,10);
  assert.equal(groups.device_subset.explicit_state_destination,true);
  assert.equal(groups.device_subset.actions_after_group,true);
 }
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/website-discovery.json',JSON.stringify(discovery.hello,null,2));

 await wait(`document.querySelector('button[aria-label="New project"]')&&!document.querySelector('button[aria-label="New project"]').disabled`);
 if(process.env.STUDIO_TEST_HEADER==='1'){await require('./browser-header-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_THEME==='1'){await require('./browser-theme-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_GENERATE_FONT==='1'){await require('./browser-system-font-resource.cjs')(w);app.exit(0);return;}
 await js(`document.querySelector('button[aria-label="New project"]').click()`);
 await wait(`document.querySelector('footer')?.textContent.includes('New project')`);
 if(process.env.STUDIO_TEST_STATE_CORNERS_UI==='1'){await require('./browser-state-corners-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_ENTRY_GROUPS_UI==='1'){await require('./browser-state-entry-groups-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_STRAIGHTEN_UI==='1'){await require('./browser-route-drag-ui.cjs')(w);await require('./browser-straighten-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_LAYOUT_DOWNLOAD_UI==='1'){await require('./browser-flow-wire-gestures-ui.cjs')(w);await require('./browser-layout-download-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_GRAPH_STYLE_UI==='1'){await require('./browser-route-drag-ui.cjs')(w);await require('./browser-graph-style-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_PATROL_ROUTE_UI==='1'){await require('./browser-patrol-route-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_ROUTE_DRAG_UI==='1'){await require('./browser-route-drag-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_STATE_TRANSITIONS_UI==='1'){await require('./browser-state-transitions-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_PLACEMENT_LAYERS==='1'){await require('./browser-placement-layers-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_PLACEMENT_INSPECTORS==='1'){await require('./browser-placement-inspectors-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_PLACEMENT_SNAP==='1'){await require('./browser-placement-snap-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_PLACEMENT_DRAG==='1'){await require('./browser-placement-drag-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_FONTS==='1'){await require('./browser-fonts-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_ARTWORK_HISTORY==='1'){await require('./browser-artwork-history-ui.cjs')(w);app.exit(0);return;}
 if(process.env.STUDIO_TEST_SESSION_LIFECYCLE==='1'){await require('./browser-session-lifecycle-ui.cjs')(w);app.exit(0);return;}
 if(process.env.STUDIO_TEST_CRASH_RECOVERY==='1'){await require('./browser-crash-recovery-ui.cjs')(w);app.exit(0);return;}
 if(process.env.STUDIO_TEST_BACKGROUND_UI==='1'){await require('./browser-background-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_API154==='1'){await require('./browser-api154-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_SCENE_DELETE_UI==='1'){await require('./browser-scene-delete-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_FLOW_FEEDBACK_UI==='1'){await require('./browser-flow-feedback-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_FLOW_WIRES_UI==='1'){await require('./browser-flow-wire-gestures-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_FLOW_OVERHAUL_UI==='1'){await require('./browser-condition-joins-ui.cjs')(w);await require('./browser-flow-overhaul-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_CONDITION_JOINS_UI==='1'){await require('./browser-condition-joins-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_FLOW_DRAFT_ACTIONS_UI==='1'){await require('./browser-staged-flow-actions-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_AVAILABILITY_UI==='1'){await require('./browser-availability-workspace-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_STAGED_ACTIONS_UI==='1'){await require('./browser-staged-actions-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_LOGIC_WORKSPACE_UI==='1'){await require('./browser-logic-workspace-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_GOTO_UNFINISHED_UI==='1'){await require('./browser-goto-before-config-ui.cjs')(w);assert.deepEqual(failures,[]);assert.deepEqual(external,[]);app.exit(0);return;}
 if(process.env.STUDIO_TEST_AUTHORING==='1'){
  await require('./browser-scene-authoring-ui.cjs')(w);
  assert.deepEqual(failures,[],'Missing app resources');assert.deepEqual(external,[],'External requests');app.exit(0);return;
 }
 await js(`document.querySelector('button[aria-label="Logic"]').click()`);
 await wait(`document.querySelectorAll('.react-flow__node').length>=2`);
 const before=await js(`document.querySelectorAll('.react-flow__node').length`);
 await js(`document.querySelector('button[title="Save"]').click()`);
 await wait(`document.querySelector('footer')?.textContent.includes('Saved')`);
 const saved=await js(`new Promise((resolve,reject)=>{const req=indexedDB.open('peep-studio-browser',1);req.onsuccess=()=>{const db=req.result,r=db.transaction('projects').objectStore('projects').getAll();r.onsuccess=()=>{db.close();resolve(r.result[0]);};r.onerror=()=>reject(r.error);};req.onerror=()=>reject(req.error);})`);
 assert.ok(saved.archive?.length>100);
 await w.reload();await wait(`!!document.querySelector('input[type=file][accept=".zip"]')`);
 await js(`(()=>{const raw=atob(${JSON.stringify(saved.archive)}),dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],'subfolder-test.zip'));const input=document.querySelector('input[type=file][accept=".zip"]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`document.querySelector('footer')?.textContent.includes('Opened saved project')`);
 await js(`document.querySelector('button[aria-label="Logic"]').click()`);await wait(`document.querySelectorAll('.react-flow__node').length===${before}`);
 await js(`document.querySelector('button[aria-label="Show emulator"]')?.click()`);
 await wait(`[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Run'&&!b.disabled)`);
 await js(`[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Run'&&!b.disabled).click()`);
 await wait(`[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Pause')`);
 await js(`[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Stop').click()`);
 await wait(`document.querySelector('footer')?.textContent.includes('Preview stopped')`);
 const diagnosticsBeforeDrag=await js(`globalThis[Symbol.for('peep-studio.diagnostics.v1')].snapshot()`);
 for(let i=0;i<5;i++){
  const point=await js(`(()=>{const r=document.querySelector('.react-flow__node-state .peep-state-name').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
  w.webContents.sendInputEvent({type:'mouseMove',...point});w.webContents.sendInputEvent({type:'mouseDown',...point,button:'left',clickCount:1});
  for(let step=1;step<=10;step++){w.webContents.sendInputEvent({type:'mouseMove',x:point.x+step*3,y:point.y+step*2});await new Promise(r=>setTimeout(r,12));}
  w.webContents.sendInputEvent({type:'mouseUp',x:point.x+30,y:point.y+20,button:'left',clickCount:1});await new Promise(r=>setTimeout(r,100));
 }
 const diagnosticsAfterDrag=await js(`globalThis[Symbol.for('peep-studio.diagnostics.v1')].snapshot()`);
 assert.ok(diagnosticsAfterDrag.counters['layout.commits']>(diagnosticsBeforeDrag.counters['layout.commits']??0),'Real pointer drag must commit layout');
 for(const key of ['semantic.requests','build.requests','preview.resets','framebuffer.renderRequests','framebuffer.devicePaints'])assert.equal(diagnosticsAfterDrag.counters[key]??0,diagnosticsBeforeDrag.counters[key]??0,'Layout drag triggered '+key);

 if(process.env.STUDIO_TEST_BUILD==='1') {
 const fixtures=await js(`(async()=>{
  const worker=new Worker(new URL('peepos/${pin.revision}/worker.js',location.href),{type:'module'});let seq=0;const pending=new Map();
  worker.onmessage=({data})=>{const p=pending.get(data.id);pending.delete(data.id);data.error?p.reject(Error(JSON.stringify(data.error))):p.resolve(data.result);};
  const send=(kind,request)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});worker.postMessage({id,kind,request});});
  const rpc=async(operation,params={})=>{const e=await send('rpc',{protocol_version:1,id:String(++seq),operation,params});if(!e.ok)throw Error(JSON.stringify(e.error));return e.result;};
  try{await send('init');const {root}=await send('transport',{operation:'project.allocate'});
  let d=await rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const apply=async commands=>d=await rpc('project.apply_commands',{project_revision:d.project_revision,commands});
  const archive=async()=>{await rpc('project.save',{project_revision:d.project_revision});return (await send('transport',{operation:'project.export',root})).data_base64;};
  await apply([{kind:'map.create',asset_id:'world',width:16,height:16,tile_width:16,tile_height:16}]);
  const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;canvas.getContext('2d').fillRect(0,0,16,16);
  await send('transport',{operation:'file.write',root,path:'imports/build-tile.png',data_base64:canvas.toDataURL('image/png').split(',')[1]});
  const source=d.document.map_assets[0].source_path;const prefix=source.split('/').slice(0,-1).map(()=> '..').join('/');
  await apply([{kind:'map.tilesets.set',asset_id:'world',tilesets:[{firstgid:1,name:'Test',image:(prefix?prefix+'/':'')+'imports/build-tile.png',imagewidth:16,imageheight:16,tilewidth:16,tileheight:16,columns:1,tilecount:1}]}]);
  await apply([{kind:'scene.map.attach',scene_id:'main',map:{asset_ref:'world',background_layers:[1,2],collision_layer:3,cell_width:16,cell_height:16,occupancy:[],camera:{mode:'manual',position:{x:0,y:0},clamp:true}}}]);
  await apply([{kind:'object.add',scene_id:'main',object:{object_id:'box',display_name:'Box',kind:'outline_rect',width:8,height:8,z_order:0,layer:'SCENE',defaults:{x:8,y:8,visible:true}}}]);
  const inspect=async()=>{let build=null,error=null;try{build=await rpc('project.build_package',{project_revision:d.project_revision});}catch(e){error=JSON.parse(e.message);}return {archive:await archive(),build,error};};
  const first=await inspect();
  await apply([{kind:'object.set_defaults',scene_id:'main',object_id:'box',properties:{x:16}}]);
  const second=await inspect();
  await apply([{kind:'scene.machine.set_entry',scene_id:'main',machine_id:d.document.scenes[0].machine_logic.machines[0].machine_id,state_id:null}]);
  const unfinished=await archive();return {first,second,unfinished};
  }finally{worker.terminate();}
 })()`);
 const downloads=[];
 w.webContents.session.on('will-download',(_event,item)=>{const file=path.resolve('dist-test/browser/build-'+downloads.length+'.egg');item.setSavePath(file);const record={file,filename:item.getFilename(),done:false};downloads.push(record);item.once('done',(_e,state)=>{record.state=state;record.done=true;});});
 const open=async archive=>{await js(`(()=>{const raw=atob(${JSON.stringify(archive)}),dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],'build-test.zip'));const input=document.querySelector('input[type=file][accept=".zip"]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);await wait(`document.querySelector('footer')?.textContent.includes('Opened saved project')&&!document.querySelector('button[aria-label="Build game"]').disabled`);};
 for(const fixture of [fixtures.first,fixtures.second]){
  await open(fixture.archive);const count=downloads.length;
  await js(`document.querySelector('button[aria-label="Build game"]').click()`);
  if(fixture.error){
   await wait(`document.querySelector('[aria-label="Build problems"]')`);
   assert.equal(downloads.length,count);
   assert.ok((await js(`document.querySelector('[aria-label="Build problems"]').textContent`)).includes(fixture.error.details.issues[0].message));
   continue;
  }
  await wait(`document.querySelector('footer')?.textContent.includes('Game downloaded')`);
  for(let n=0;n<100&&!downloads[count]?.done;n++)await new Promise(r=>setTimeout(r,50));
  assert.equal(downloads[count]?.state,'completed');assert.match(downloads[count].filename,/\.egg$/);
  assert.deepEqual(fs.readFileSync(downloads[count].file),Buffer.from(fixture.build.package.blob_base64,'base64'));
 }
 if(fixtures.first.build&&fixtures.second.build)assert.notEqual(fixtures.first.build.package.sha256,fixtures.second.build.package.sha256);
 const successfulDownloads=downloads.length;
 await open(fixtures.unfinished);await js(`document.querySelector('button[aria-label="Build game"]').click()`);
 await wait(`document.querySelector('[aria-label="Build problems"]')`);
 assert.equal(downloads.length,successfulDownloads,'Failed build must not download stale output');
 assert.equal(await js(`document.querySelector('button[aria-label="Save"]').disabled`),false);
 fs.writeFileSync('dist-test/browser/build-acceptance.json',JSON.stringify({uiPassed:true,successfulDownloads,nativeMapExport:fixtures.first.error??'passed',checks:['actual toolbar','save/reopen','backend diagnostics preserved','unfinished build no download','editing remains available']},null,2));
 console.log('PASS Build toolbar and failure handling; successful native-map downloads: '+successfulDownloads);
 }
 // Exercise the visible export control without writing a browser download.
 await js(`document.querySelector('button[aria-label="Settings"]').click()`);
 await wait(`!!document.querySelector('section[aria-label="Diagnostics"]')`);
 const cancelDiagnosticDownload=(_event,item)=>item.cancel();w.webContents.session.once('will-download',cancelDiagnosticDownload);
 await js(`(()=>{const original=URL.createObjectURL;URL.createObjectURL=function(blob){window.diagnosticTestBlob=blob;return original.call(URL,blob);};document.querySelector('section[aria-label="Diagnostics"] button:nth-of-type(2)').click();URL.createObjectURL=original;})()`);
 const diagnosticReport=await js(`window.diagnosticTestBlob.text().then(JSON.parse)`);
 assert.equal(diagnosticReport.runtime.api,pin.api);assert.equal(diagnosticReport.measurements.version,1);
 assert.ok(diagnosticReport.measurements.counters['preview.resets']>=1);
 assert.ok(diagnosticReport.measurements.operations['rpc.project.load'].count>=1);
 assert.ok(diagnosticReport.measurements.events.every(e=>!('params' in e)&&!('document' in e)&&!('message' in e)));
 await js(`[...document.querySelectorAll('section[aria-label="Diagnostics"] button')].find(b=>b.textContent==='Refresh measurements').click()`);
 fs.writeFileSync('dist-test/browser/diagnostics-acceptance.json',JSON.stringify({passed:true,checks:['visible Settings panel','export JSON','runtime identity','real RPC counters','payload-free event schema','five real pointer layout drags commit','zero semantic/build/framebuffer/reset work during drags'],layout:{before:diagnosticsBeforeDrag.counters,after:diagnosticsAfterDrag.counters},report:diagnosticReport},null,2));
 fs.writeFileSync('dist-test/browser/diagnostics-settings.png',(await w.webContents.capturePage()).toPNG());
 w.webContents.session.removeListener('will-download',cancelDiagnosticDownload);
 if(process.env.STUDIO_TEST_SCENES==='1')await require('./browser-scene-ui.cjs')(w);
 assert.deepEqual(failures,[],'Missing or incorrectly rooted resources');assert.deepEqual(external,[],'External runtime requests');
 assert.ok(requests.some(x=>x.endsWith('/worker.js')));assert.ok(requests.some(x=>x.endsWith('.wasm')));
 const report={passed:true,base:'/peep-studio/',api:discovery.hello.service_api_version,revision:discovery.manifest.backend_source_commit,checks:['built UI','new project','Save to browser','reload','archive reopen','Run/Stop','no missing resources','no external requests'],requests:[...new Set(requests)]};
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/website-acceptance.json',JSON.stringify(report,null,2));console.log('PASS website subfolder: new project, Save, reload, archive reopen, Run/Stop; all resources local');app.exit(0);
 }catch(e){console.error(e);app.exit(1);}finally{server?.close();}});
