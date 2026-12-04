const {app,BrowserWindow}=require('electron'),path=require('path'),fs=require('fs'),assert=require('assert/strict');
const out=path.resolve('dist-test/emulator-artwork');
app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),server:{port:0,host:'127.0.0.1',open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:1000,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 await w.loadURL(server.resolvedUrls.local[0]);const js=s=>w.webContents.executeJavaScript(s),delay=ms=>new Promise(r=>setTimeout(r,ms));
 const moduleURL='/@fs/'+path.resolve('tests/browser-emulator-artwork.tsx').replaceAll('\\','/');
 await js(`import(${JSON.stringify(moduleURL)}).then(m=>{window.fixture=m.mountEmulatorFixture();})`);await delay(300);
 const point=async(x,y)=>js(`(()=>{const b=document.querySelector('.device-directions').getBoundingClientRect();return {x:Math.round(b.left+b.width*${x}),y:Math.round(b.top+b.height*${y})}})()`);
 const center=async label=>js(`(()=>{const b=document.querySelector('[aria-label="${label}"]').getBoundingClientRect();return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)}})()`);
 const mouse=async(type,p)=>{w.webContents.sendInputEvent({type,...p,button:'left',clickCount:1,modifiers:type==='mouseMove'?['leftButtonDown']:[]});await delay(40);};
 const clear=()=>js('fixture.events.length=0');const events=()=>js('fixture.events');
 fs.mkdirSync(out,{recursive:true});
 for(const eight of [false,true]){
  await js(`fixture.setEight(${eight})`);await delay(80);
  const directions=eight?['right','down_right','down','down_left','left','up_left','up','up_right']:['right','down','left','up'];
  for(let i=0;i<directions.length;i++){
   const angle=i*Math.PI*2/directions.length,p=await point(.5+Math.cos(angle)*.32,.5+Math.sin(angle)*.32);
   assert.equal(await js(`document.elementFromPoint(${p.x},${p.y}).closest('button')?.getAttribute('aria-label')`),'Joystick '+directions[i]);
   await clear();await mouse('mouseDown',p);assert.equal(await js(`document.querySelector('[aria-label="Joystick ${directions[i]}"]').getAttribute('aria-pressed')`),'true');await mouse('mouseUp',p);
   assert.deepEqual(await events(),[['stick','JOY_'+directions[i].toUpperCase()],['stick',null]]);
  }
  const up=await point(.5,.18),right=await point(.82,.5),neutral=await point(.5,.5),down=await point(.5,.82),outside=await point(.5,1.1);
  await clear();await mouse('mouseDown',up);for(const p of [right,neutral,down,outside])await mouse('mouseMove',p);await mouse('mouseUp',outside);
  assert.deepEqual(await events(),[['stick','JOY_UP'],['stick','JOY_RIGHT'],['stick',null],['stick','JOY_DOWN'],['stick',null]],'Drag does not synthesize neutral between sectors');
  await clear();await mouse('mouseDown',neutral);await mouse('mouseUp',neutral);assert.deepEqual(await events(),[],'Neutral centre is not a direction');
  for(const theme of ['light','dark']){await js(`document.documentElement.dataset.theme='${theme}'`);await delay(50);fs.writeFileSync(path.join(out,`${eight?'eight':'four'}-${theme}.png`),(await w.webContents.capturePage()).toPNG());}
 }
 for(const key of ['A','B','L','R']){await clear();const p=await center('Button '+key);await mouse('mouseDown',p);await mouse('mouseUp',p);assert.deepEqual(await events(),[['BUTTON_'+key,true],['BUTTON_'+key,false]]);}
 await clear();await js(`document.querySelector('[aria-label="Joystick up"]').focus()`);w.webContents.sendInputEvent({type:'keyDown',keyCode:'Space'});await delay(50);w.webContents.sendInputEvent({type:'keyUp',keyCode:'Space'});await delay(50);assert.deepEqual(await events(),[['stick','JOY_UP'],['stick',null]],'Keyboard press/release');
 await clear();w.webContents.sendInputEvent({type:'keyDown',keyCode:'Space'});await delay(50);await js(`document.querySelector('[aria-label="Joystick up"]').dispatchEvent(new FocusEvent('focusout',{bubbles:true}))`);assert.deepEqual(await events(),[['stick','JOY_UP'],['stick',null]],'Keyboard blur releases the stick');w.webContents.sendInputEvent({type:'keyUp',keyCode:'Space'});

 // Two fingers can hold a direction and a face button independently.
 w.webContents.debugger.attach('1.3');const up=await point(.5,.18),a=await center('Button A');await clear();
 const touch=async(type,points)=>{await w.webContents.debugger.sendCommand('Input.dispatchTouchEvent',{type,touchPoints:points.map((p,i)=>({...p,id:i+1,radiusX:3,radiusY:3}))});await delay(50);};
 await touch('touchStart',[up]);await touch('touchStart',[up,a]);assert.equal(await js(`document.querySelector('[aria-label="Joystick up"]').getAttribute('aria-pressed')`),'true');await touch('touchEnd',[]);
 const multi=await events();assert.ok(multi.some(e=>e[0]==='BUTTON_A'&&e[1]===true));assert.ok(multi.some(e=>e[0]==='BUTTON_A'&&e[1]===false));assert.ok(multi.some(e=>e[0]==='stick'&&e[1]===null));
 await clear();await touch('touchStart',[up]);await touch('touchCancel',[]);assert.deepEqual(await events(),[['stick','JOY_UP'],['stick',null]],'Touch cancellation releases');w.webContents.debugger.detach();
 for(const width of [260,320,480]){await js(`fixture.setWidth(${width})`);await delay(60);assert.ok(await js(`(()=>{const c=document.querySelector('.device-artwork-controls'),r=c.getBoundingClientRect();return [...c.querySelectorAll('button')].every(b=>{const q=b.getBoundingClientRect();return q.left>=r.left&&q.right<=r.right&&q.bottom<=r.bottom})})()`),'Controller fits '+width);}
 await js(`document.querySelector('[aria-label="Float emulator"]').click()`);await delay(80);assert.ok(await js(`!!document.querySelector('.device-floating')`));assert.ok(await js(`(()=>{const panel=document.querySelector('.device-panel-content'),r=panel.getBoundingClientRect(),controls=document.querySelector('.device-artwork-controls').getBoundingClientRect();return panel.scrollHeight<=panel.clientHeight+1&&controls.bottom<=r.bottom+1})()`),'Floating controller stays visible without scrolling');fs.writeFileSync(path.join(out,'floating.png'),(await w.webContents.capturePage()).toPNG());
 const resizeHandle=()=>js(`(()=>{const r=document.querySelector('.device-resize-se').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
 let handle=await resizeHandle();await mouse('mouseDown',handle);await mouse('mouseMove',{x:handle.x-500,y:handle.y-500});await mouse('mouseUp',{x:handle.x-500,y:handle.y-500});
 const minimum=await js(`document.querySelector('.device-floating').getBoundingClientRect().toJSON()`);assert.equal(minimum.width,180);assert.ok(minimum.height>220);
 assert.ok(await js(`(()=>{const panel=document.querySelector('.device-floating').getBoundingClientRect();return [...document.querySelectorAll('.device-panel-header button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=panel.left&&r.right<=panel.right})})()`),'All transport actions fit at minimum size');
 fs.writeFileSync(path.join(out,'floating-minimum.png'),(await w.webContents.capturePage()).toPNG());
 handle=await resizeHandle();await mouse('mouseDown',handle);await mouse('mouseMove',{x:handle.x+160,y:handle.y+260});await mouse('mouseUp',{x:handle.x+160,y:handle.y+260});
 for(const [width,height] of [[180,220],[240,240],[430,400],[800,450],[340,480]]){
  await js(`(()=>{const panel=document.querySelector('.device-floating');panel.style.width='${width}px';panel.style.height='${height}px';panel.style.left='20px';panel.style.top='80px';})()`);await delay(80);
  const size=await js(`(()=>{const controls=document.querySelector('.device-artwork-controls').getBoundingClientRect(),screen=document.querySelector('.device-screen').getBoundingClientRect(),content=document.querySelector('.device-panel-content');return {controls:controls.toJSON(),screen:screen.toJSON(),scroll:content.scrollHeight-content.clientHeight}})()`);
  assert.ok(await js(`(()=>{const s=document.querySelector('.device-screen').getBoundingClientRect(),f=document.querySelector('.device-frame').getBoundingClientRect();return Math.abs(f.width-s.width)<2&&Math.abs(f.width/f.height-168/144)<.01})()`),'Screen fills width at native aspect ratio');assert.ok(size.controls.width<=280,'Popout controls stay capped');assert.ok(size.screen.height>size.controls.height,'Display gets more height than controls');assert.ok(size.scroll<=1,'No clipped or scrolling controls');
  fs.writeFileSync(path.join(out,`floating-${width}-${height}.png`),(await w.webContents.capturePage()).toPNG());
 }
 await js(`document.querySelector('[aria-label="Dock emulator"]').click();document.querySelector('[aria-label="Stop"]').click()`);await delay(50);assert.ok(await js(`[...document.querySelectorAll('.device-input')].every(b=>b.disabled)`));
 await js('fixture.unmount()');assert.equal((await events()).at(-1)[0],'release');
 const apiURL='/@fs/'+path.resolve('tests/browser-api166-input.ts').replaceAll('\\','/');const result=await js(`import(${JSON.stringify(apiURL)}).then(m=>m.api166Input())`);fs.writeFileSync(path.join(out,'runtime-inputs.json'),JSON.stringify(result,null,2));
 console.log('PASS: four/eight artwork hit regions, real mouse drags, keyboard, simultaneous touch, cancellation, themes, dock/float, sizing and public runtime input semantics.');
 w.destroy();await server.close();app.exit(0);
}catch(e){console.error(e);if(w)fs.writeFileSync(path.join(out,'failure.png'),(await w.webContents.capturePage()).toPNG());w?.destroy();await server?.close();app.exit(1)}});

