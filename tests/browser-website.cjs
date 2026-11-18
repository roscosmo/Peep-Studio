const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {app,BrowserWindow}=require('electron');
const root=path.resolve(process.argv[2]||'dist-browser');
app.setPath('userData',path.resolve('dist-test/website-profile'));app.commandLine.appendSwitch('disable-gpu');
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
 const js=s=>w.webContents.executeJavaScript(s);
 const wait=async s=>{for(let n=0;n<300;n++){if(await js(s))return;await new Promise(r=>setTimeout(r,100));}throw Error('Timeout '+s+' '+await js('document.body.innerText.slice(-1500)'));};
 await w.loadURL(origin+'/peep-studio/');
 const pin=require('../browser/runtime-release.json');
 const discovery=await js(`new Promise((resolve,reject)=>{const worker=new Worker(new URL('peepos/${pin.revision}/worker.js',location.href),{type:'module'});const timer=setTimeout(()=>{worker.terminate();reject(Error('Discovery timeout'));},30000);worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(Error(e.message));};worker.onmessage=({data})=>{clearTimeout(timer);worker.terminate();if(data.error)reject(Error(JSON.stringify(data.error)));else resolve(data.result);};worker.postMessage({id:1,kind:'init'});})`);
 assert.equal(discovery.hello.service_api_version,pin.api);assert.equal(discovery.hello.protocol_version,pin.protocol);assert.equal(discovery.manifest.backend_source_commit,pin.revision);assert.equal(discovery.manifest.contract_snapshot_revision,pin.revision);
 if(pin.api>=152){
  const groups=discovery.hello.scene_machines?.gameplay_groups??discovery.hello.gameplay_groups;
  assert.equal(groups?.device_subset?.continuation,'response_graph');
  assert.equal(groups.device_subset.response_program_revision,10);
  assert.equal(groups.device_subset.explicit_state_destination,true);
  assert.equal(groups.device_subset.actions_after_group,true);
 }
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/website-discovery.json',JSON.stringify(discovery.hello,null,2));

 await wait(`document.querySelector('button[aria-label="New project"]')&&!document.querySelector('button[aria-label="New project"]').disabled`);
 await js(`document.querySelector('button[aria-label="New project"]').click()`);
 await wait(`document.querySelector('footer')?.textContent.includes('New project')`);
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
 assert.deepEqual(failures,[],'Missing or incorrectly rooted resources');assert.deepEqual(external,[],'External runtime requests');
 assert.ok(requests.some(x=>x.endsWith('/worker.js')));assert.ok(requests.some(x=>x.endsWith('.wasm')));
 const report={passed:true,base:'/peep-studio/',api:discovery.hello.service_api_version,revision:discovery.manifest.backend_source_commit,checks:['built UI','new project','Save to browser','reload','archive reopen','Run/Stop','no missing resources','no external requests'],requests:[...new Set(requests)]};
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/website-acceptance.json',JSON.stringify(report,null,2));console.log('PASS website subfolder: new project, Save, reload, archive reopen, Run/Stop; all resources local');app.exit(0);
 }catch(e){console.error(e);app.exit(1);}finally{server?.close();}});
