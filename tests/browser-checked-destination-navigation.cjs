const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('dist-test/checked-destination-navigation');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{let server,w,failed=false;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',plugins:[{name:'reported-diagnostic-fixture',enforce:'pre',transform(code,id){
 // Supply the reported API diagnostic on the real imported project. This tests
 // Studio presentation/navigation independently of runtime validation changes.
 if(!id.replaceAll('\\','/').endsWith('/src/runtime.ts'))return;
 return code.replace('return envelope.result;',`if(envelope.result?.document?.scenes)envelope.result.execution_issues=[{code:'CHECKED_DESTINATION_BINDING',message:'Bind each returned value exactly once to a distinct caller identity',path:'scenes[main].machine_logic.routes[response_1].response.nodes[flow_call_1]'}];return envelope.result;`);
 }}],cacheDir:path.join(out,'vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();w=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const js=s=>w.webContents.executeJavaScript(s),wait=async s=>{for(let i=0;i<200;i++){if(await js(s))return;await new Promise(r=>setTimeout(r,80));}throw Error('Timeout '+s);};
 const archive=fs.readFileSync('Peep Studio production tests/Dungeon.peepproj.zip').toString('base64');
 await js(`(()=>{const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(${JSON.stringify(archive)}),c=>c.charCodeAt(0))],'border.zip'));const e=document.querySelector('input[accept=".zip"]');e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('[aria-label="Logic"]')&&!document.querySelector('[aria-label="Logic"]').disabled`);
 await js(`document.querySelector('[aria-label="Assets"]').click()`);
 await js(`document.querySelector('[aria-label="Project problems"]').click()`);
 await wait(`[...document.querySelectorAll('button')].some(e=>e.textContent==='Show clear right?')`);
 await js(`[...document.querySelectorAll('button')].find(e=>e.textContent==='Show clear right?').click()`);
 await wait(`!!document.querySelector('.react-flow__node-flow.selected[data-id="f:flow_1"]')`);
 assert.equal(await js(`!![...document.querySelectorAll('input')].find(e=>e.value==='clear right?')`),true,'Inspector opens actual editor flowchart');
 assert.equal(await js(`document.querySelector('[aria-label="Flow name"]').closest('.inspector-identity').querySelector('h2').textContent`),'Flow');
 assert.equal(await js(`[...document.querySelectorAll('.inspector button')].filter(e=>e.textContent.startsWith('Delete flow')).length`),1,'One flow removal action');
 assert.equal(await js(`!!document.querySelector('.problems')`),false);
 await wait(`(()=>{const e=document.querySelector('.react-flow__node-flow.selected[data-id="f:flow_1"]'),pane=e?.closest('.react-flow');if(!e||!pane)return false;const r=e.getBoundingClientRect(),p=pane.getBoundingClientRect();return r.right>p.left&&r.left<p.right&&r.bottom>p.top&&r.top<p.bottom;})()`);
 console.log('PASS checked destination opens named flow placement and inspector');
 }catch(e){console.error(e);console.error(await w?.webContents.executeJavaScript(`document.body.innerText.slice(-6500)`));failed=true;}finally{w?.destroy();await server?.close();app.exit(failed?1:0);}});
