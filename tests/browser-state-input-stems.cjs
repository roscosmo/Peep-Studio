const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('dist-test/state-input-stems');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();w=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const js=s=>w.webContents.executeJavaScript(s),wait=async s=>{for(let i=0;i<200;i++){if(await js(s))return;await new Promise(r=>setTimeout(r,80));}throw Error('Timeout '+s);};
 const archive=fs.readFileSync('Peep Studio production tests/Dungeon.peepproj.zip').toString('base64');
 await js(`(()=>{const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(${JSON.stringify(archive)}),c=>c.charCodeAt(0))],'border.zip'));const e=document.querySelector('input[accept=".zip"]');e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('[aria-label="Logic"]')&&!document.querySelector('[aria-label="Logic"]').disabled`);
 await js(`document.querySelector('[aria-label="Logic"]').click()`);await wait(`!!document.querySelector('.machine-layer-choice')`);
 await js(`document.querySelector('.machine-layer-choice>button').click()`);await new Promise(r=>setTimeout(r,500));

 const checks=await js(`(()=>{const card=document.querySelector('[data-id="s:start"] .peep-state');return [...card.querySelectorAll('[data-stem-route]')].map(path=>{const source=card.querySelector('[data-input-source="'+path.dataset.stemSource+'"]'),socket=[...card.querySelectorAll('.peep-output')].find(e=>e.dataset.handleid===path.dataset.stemRoute),a=source.getBoundingClientRect(),b=socket.getBoundingClientRect(),matrix=path.getScreenCTM(),start=path.getPointAtLength(0).matrixTransform(matrix),end=path.getPointAtLength(path.getTotalLength()).matrixTransform(matrix);return {source:path.dataset.stemSource,start:Math.hypot(start.x-a.x-a.width/2,start.y-a.y-a.height/2),end:Math.hypot(end.x-b.x-b.width/2,end.y-b.y-b.height/2),scale:getComputedStyle(source.querySelector('.peep-input-artwork')).transform};});})()`);
 assert.ok(checks.length>=6);
 const borderErrors=await js(`(()=>{const card=document.querySelector('[data-id="s:start"] .peep-state'),r=card.getBoundingClientRect(),scale=r.width/300,inset=1.5*scale;return [...card.querySelectorAll('.peep-output')].map(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return Math.min(Math.abs(x-r.left-inset),Math.abs(x-r.right+inset),Math.abs(y-r.top-inset),Math.abs(y-r.bottom+inset));});})()`);
 assert.ok(borderErrors.every(error=>error<.15),'Every exit centre sits on the State border stroke: '+borderErrors);

 for(const c of checks){assert.ok(c.start<.1,c.source+' input centre '+c.start);assert.ok(c.end<.1,c.source+' socket centre '+c.end);if(['BUTTON_L','BUTTON_R'].includes(c.source))assert.match(c.scale,/1.69/);}
 const stemClick=await js(`(()=>{const card=document.querySelector('[data-id="s:start"]'),source=card.querySelector('.peep-input.authored').dataset.inputSource,path=[...card.querySelectorAll('[data-stem-source]')].find(p=>p.dataset.stemSource===source),point=path.getPointAtLength(path.getTotalLength()*.65).matrixTransform(path.getScreenCTM());return {x:Math.round(point.x),y:Math.round(point.y)};})()`);
 w.webContents.sendInputEvent({type:'mouseMove',...stemClick});
 w.webContents.sendInputEvent({type:'mouseDown',...stemClick,button:'left',clickCount:1});
 w.webContents.sendInputEvent({type:'mouseUp',...stemClick,button:'left',clickCount:1});
 await wait(`!!document.querySelector('[data-id="s:start"] .peep-stems path.chosen')`);
 const dashBefore=await js(`getComputedStyle(document.querySelector('[data-id="s:start"] .peep-stems path.chosen')).strokeDashoffset`);
 await new Promise(r=>setTimeout(r,180));
 const dashAfter=await js(`getComputedStyle(document.querySelector('[data-id="s:start"] .peep-stems path.chosen')).strokeDashoffset`);
 assert.notEqual(dashBefore,dashAfter,'Input dashes visibly advance using transition animation, including under reduced motion');
 await js(`(()=>{const route=document.querySelector('[data-id="s:start"] .peep-stems path.chosen').dataset.stemRoute;const edge=[...document.querySelectorAll('.react-flow__edge')].find(e=>e.dataset.id?.includes(':'+route+':'));if(!edge)throw Error('No matching transition');edge.dispatchEvent(new MouseEvent('click',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('[data-state-transition]')`);
 assert.equal(await js(`document.querySelectorAll('.peep-input.chosen,.peep-gesture-exit.chosen,.peep-output.chosen').length`),0,'Selecting a transition clears input selection');
 console.log('PASS transition selection clears input highlight; selected stems animate');
 for(const theme of ['light','dark']){
  await js(`document.documentElement.dataset.theme='${theme}'`);
  const hover=await js(`(()=>{const r=document.querySelector('[data-id="s:start"] [data-input-source="JOY_UP"]').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
  w.webContents.sendInputEvent({type:'mouseMove',...hover});
  await new Promise(r=>setTimeout(r,100));
  assert.equal(await js(`getComputedStyle(document.querySelector('[data-id="s:start"] [data-input-source="JOY_UP"]')).backgroundColor`),'rgba(0, 0, 0, 0)',theme+' hover stays transparent');
  const rect=await js(`(()=>{const r=document.querySelector('[data-id="s:start"] [data-input-source="BUTTON_L"] .peep-input-artwork').getBoundingClientRect();return {x:Math.round(r.x+r.width/2-2),y:Math.round(r.y+r.height/2-4),width:4,height:4};})()`);
  await new Promise(r=>setTimeout(r,150));
  const visible=(await w.webContents.capturePage(rect)).toBitmap();
  await js(`document.querySelectorAll('.peep-stems path').forEach(p=>p.style.visibility='hidden')`);
  await new Promise(r=>setTimeout(r,150));
  const hidden=(await w.webContents.capturePage(rect)).toBitmap();
  assert.deepEqual(visible,hidden,theme+' unused artwork masks its underlying connector');
  await js(`document.querySelectorAll('.peep-stems path').forEach(p=>p.style.visibility='')`);
 }
 console.log('PASS unused icon pixels unaffected by underlying connector in light and dark themes');
 console.log('PASS rendered input stems meet icon and exit centres; shoulders use 1.69 scale');
 }catch(e){console.error(e);process.exitCode=1;}finally{w?.destroy();await server?.close();app.exit(process.exitCode||0);}});
