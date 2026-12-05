const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('dist-test/state-border-drag');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();w=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const js=s=>w.webContents.executeJavaScript(s),wait=async s=>{for(let i=0;i<200;i++){if(await js(s))return;await new Promise(r=>setTimeout(r,80));}throw Error('Timeout '+s);};
 const archive=fs.readFileSync('Peep Studio production tests/Dungeon.peepproj.zip').toString('base64');
 await js(`(()=>{const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(${JSON.stringify(archive)}),c=>c.charCodeAt(0))],'border.zip'));const e=document.querySelector('input[accept=".zip"]');e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('[aria-label="Logic"]')&&!document.querySelector('[aria-label="Logic"]').disabled`);
 await js(`document.querySelector('[aria-label="Logic"]').click()`);await wait(`!!document.querySelector('.machine-layer-choice')`);
 await js(`document.querySelector('.machine-layer-choice>button').click()`);await new Promise(r=>setTimeout(r,500));

 const points=await js(`(()=>{const a=document.querySelector('[data-id="e:main"] .source').getBoundingClientRect(),b=document.querySelector('[data-id="s:start"] .peep-state').getBoundingClientRect();return {from:{x:Math.round(a.x+a.width/2),y:Math.round(a.y+a.height/2)},to:{x:Math.round(b.x+b.width*.43),y:Math.round(b.y)}};})()`);
 w.webContents.sendInputEvent({type:'mouseMove',...points.from});w.webContents.sendInputEvent({type:'mouseDown',...points.from,button:'left',clickCount:1});
 for(let i=1;i<=12;i++){w.webContents.sendInputEvent({type:'mouseMove',x:Math.round(points.from.x+(points.to.x-points.from.x)*i/12),y:Math.round(points.from.y+(points.to.y-points.from.y)*i/12)});await new Promise(r=>setTimeout(r,30));}
 await wait(`!!document.querySelector('[data-id="s:start"] .state-border-cursor')`);
 const preview=await js(`(()=>{const r=document.querySelector('[data-id="s:start"] .state-border-cursor').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width};})()`);
 assert.ok(Math.abs(preview.x-points.to.x)<4&&Math.abs(preview.y-points.to.y)<4,'Preview follows cursor at arbitrary border location');
 assert.ok(preview.width<40,'No large fixed edge target');
 w.webContents.sendInputEvent({type:'mouseUp',...points.to,button:'left',clickCount:1});
 await wait(`!!document.querySelector('[data-id="s:start"] [data-handleid^="entry-free-"]')`);
 const port=await js(`document.querySelector('[data-id="s:start"] [data-handleid^="entry-free-"]').dataset.handleid`);
 assert.match(port,/^entry-free-[0-9]+:top$/);assert.ok(Math.abs(Number(port.split(':')[0].slice(11))-4300)<300,'Entry follows an arbitrary drop position, not a corner or midpoint');

 await wait(`!!document.querySelector('.react-flow__edge[data-id="entry:main"] .react-flow__edge-interaction')`);

 const beforePath=await js(`document.querySelector('.react-flow__edge[data-id="entry:main"] .react-flow__edge-interaction').getAttribute('d')`);
 const grip=await js(`(()=>{const r=document.querySelector('[data-id="s:start"] .state-free-entry-grip').getBoundingClientRect();return {x:Math.round(r.x+r.width-1),y:Math.round(r.y+r.height/2)};})()`);
 w.webContents.sendInputEvent({type:'mouseMove',...grip});w.webContents.sendInputEvent({type:'mouseDown',...grip,button:'left',clickCount:1});
 for(let i=1;i<=8;i++){w.webContents.sendInputEvent({type:'mouseMove',x:grip.x+i*5,y:grip.y});await new Promise(r=>setTimeout(r,30));}
 await wait(`document.querySelector('.react-flow__edge[data-id="entry:main"] .react-flow__edge-interaction').getAttribute('d')!==${JSON.stringify(beforePath)}`);
 assert.equal(await js(`document.querySelector('[data-id="s:start"] [data-handleid^="entry-free-"]').dataset.handleid`),port,'Drag preview does not save until release');
 w.webContents.sendInputEvent({type:'mouseUp',x:grip.x+40,y:grip.y,button:'left',clickCount:1});
 await wait(`document.querySelector('[data-id="s:start"] [data-handleid^="entry-free-"]').dataset.handleid!==${JSON.stringify(port)}`);
 assert.equal(await js(`document.querySelectorAll('.peep-entry.connectablestart,.state-border-cursor.connectablestart').length`),0,'State entries cannot start a connection');
 console.log('PASS connected wire follows entry before mouse release; position commits on release');
 const transition=await js(`(()=>{const a=document.querySelector('[data-id="s:start"] [data-handleid="draft:BUTTON_L:press"]').getBoundingClientRect(),b=document.querySelector('[data-id="s:start"] .peep-state').getBoundingClientRect();return {from:{x:Math.round(a.x+a.width/2),y:Math.round(a.y+a.height/2)},to:{x:Math.round(b.x+b.width*.65),y:Math.round(b.y)}};})()`);
 w.webContents.sendInputEvent({type:'mouseMove',...transition.from});w.webContents.sendInputEvent({type:'mouseDown',...transition.from,button:'left',clickCount:1});
 for(let i=1;i<=12;i++){w.webContents.sendInputEvent({type:'mouseMove',x:Math.round(transition.from.x+(transition.to.x-transition.from.x)*i/12),y:Math.round(transition.from.y+(transition.to.y-transition.from.y)*i/12)});await new Promise(r=>setTimeout(r,30));}
 w.webContents.sendInputEvent({type:'mouseUp',...transition.to,button:'left',clickCount:1});
 await wait(`document.querySelectorAll('[data-id="s:start"] [data-handleid^="entry-free-"]').length===2`);
 console.log('PASS real mouse drags: machine entry and new input transition connect directly to free State border positions');

 }catch(e){console.error(e);process.exitCode=1;}finally{w?.destroy();await server?.close();app.exit(process.exitCode||0);}});
