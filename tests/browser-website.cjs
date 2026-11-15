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
 assert.deepEqual(failures,[],'Missing or incorrectly rooted resources');assert.deepEqual(external,[],'External runtime requests');
 assert.ok(requests.some(x=>x.endsWith('/worker.js')));assert.ok(requests.some(x=>x.endsWith('.wasm')));
 const report={passed:true,base:'/peep-studio/',checks:['built UI','new project','Save to browser','reload','archive reopen','Run/Stop','no missing resources','no external requests'],requests:[...new Set(requests)]};
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/website-acceptance.json',JSON.stringify(report,null,2));console.log('PASS website subfolder: new project, Save, reload, archive reopen, Run/Stop; all resources local');app.exit(0);
 }catch(e){console.error(e);app.exit(1);}finally{server?.close();}});
