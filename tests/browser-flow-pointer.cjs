const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
app.setPath('userData',path.resolve('dist-test/flow-pointer/profile'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/flow-pointer/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:1700,height:1100,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'flow-pointer'}});await w.loadURL(server.resolvedUrls.local[0]);
 const moduleURL='/@fs/'+path.resolve('tests/browser-property-ui.ts').replaceAll('\\','/');
 await w.webContents.executeJavaScript(`(${setup.toString()})(${JSON.stringify(moduleURL)})`);
 const wait=()=>new Promise(r=>setTimeout(r,100)),js=code=>w.webContents.executeJavaScript(code);
 const click=async p=>{w.webContents.sendInputEvent({type:'mouseMove',x:Math.round(p.x),y:Math.round(p.y)});w.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,x:Math.round(p.x),y:Math.round(p.y)});w.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,x:Math.round(p.x),y:Math.round(p.y)});await wait();};
 const drag=async(a,b)=>{w.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,x:Math.round(a.x),y:Math.round(a.y)});for(let i=1;i<=10;i++){w.webContents.sendInputEvent({type:'mouseMove',x:Math.round(a.x+(b.x-a.x)*i/10),y:Math.round(a.y+(b.y-a.y)*i/10)});await new Promise(r=>setTimeout(r,12));}w.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,x:Math.round(b.x),y:Math.round(b.y)});await wait();};
 const at=(x,y)=>js(`window.flowTest.point(${x},${y})`);
 await click(await js(`window.flowTest.button('Condition')`));await click(await at(240,90));
 let state=await js('window.flowTest.state');assert.equal(state.nodes.length,2);assert.ok(Math.abs(state.position.x-240)<1);assert.ok(Math.abs(state.position.y-90)<1);
 await drag(await at(270,110),await at(390,200));state=await js('window.flowTest.state');assert.ok(Math.abs(state.position.x-360)<1);assert.ok(Math.abs(state.position.y-180)<1);
 await drag(await at(0,210),await at(360,204));assert.equal((await js('window.flowTest.state')).root,'check');
 await drag(await at(560,204),await at(720,210));assert.equal((await js('window.flowTest.state')).next,'pass');
 // Unsuccessful wiring never leaves the editor latched.
 await click(await at(0,210));
 assert.equal(await js(`document.querySelectorAll('[data-flow-pending-wire]').length`),0);
 await drag(await at(0,210),{x:1600,y:1000});
 assert.equal(await js(`document.querySelectorAll('[data-flow-pending-wire]').length`),0);
 const start=await at(0,210);
 w.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,x:Math.round(start.x),y:Math.round(start.y)});await wait();
 w.webContents.sendInputEvent({type:'keyDown',keyCode:'Escape'});await wait();
 assert.equal(await js(`document.querySelectorAll('[data-flow-pending-wire]').length`),0);
 w.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,x:Math.round(start.x),y:Math.round(start.y)});await wait();
 assert.equal((await js('window.flowTest.state')).root,'check');
 await drag(await at(730,210),await at(360,420));state=await js('window.flowTest.state');assert.ok(Math.abs(state.socket.x-.5)<.002);assert.equal(state.socket.y,1);assert.equal(state.next,'pass');
 await click(await js(`window.flowTest.button('Output')`));await click(await at(300,15));state=await js('window.flowTest.state');assert.equal(state.outputs.length,2);assert.equal(state.newSocket.y,0);
 assert.equal(await js(`document.querySelectorAll('.flow-internal nav').length`),0);assert.equal(await js(`document.querySelectorAll('[data-flow-node="pass"]').length`),0);
 // Zoom and pan change the SVG transform, not placement coordinates.
 await js(`document.querySelector('#flow-pointer-canvas').style.transform='translate(160px,100px) scale(.75)'`);await wait();
 await drag(await at(380,200),await at(430,230));state=await js('window.flowTest.state');assert.ok(Math.abs(state.position.x-410)<5);assert.ok(Math.abs(state.position.y-210)<5);
 await js(`window.flowTest.resize({width:340,height:140});document.querySelector('#flow-pointer-canvas').style.transform='translate(80px,70px) scale(3)'`);await wait();
 await js(`window.flowTest.verifyMinimum()`);
 const matrix=await js(`(()=>{const m=document.querySelector('#flow-pointer-canvas svg').getScreenCTM();return {x:m.a,y:m.d};})()`);assert.ok(Math.abs(matrix.x-matrix.y)<.0001,'Resize must not stretch glyphs');
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/flow-pointer.png',(await w.webContents.capturePage()).toPNG());console.log(JSON.stringify({passed:true,state}));w.destroy();await server.close();app.exit(0);
 }catch(e){console.error(e);w?.destroy();await server?.close();app.exit(1);}});
async function setup(url){
 const {React,createRoot}=await import(url),{FlowCanvas}=await import('/src/FlowCanvas.tsx'),{flowMinimumSize}=await import('/src/flowGeometry.ts');
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;background:#edf2ee;z-index:99999';document.body.appendChild(host);
 let viewport;let tool='select',positions={},sockets={},selected,def={flowchart_id:'test',display_name:'Test flow',parameters:[],outputs:[{output_id:'out',label:'Out'}],root:'pass',nodes:[{node_id:'pass',kind:'return',output_ref:'out'}]};
 const root=createRoot(host);const render=()=>{window.flowTest.state={nodes:def.nodes,root:def.root,next:def.nodes.find(n=>n.node_id==='check')?.when_true.next,position:positions.check,socket:sockets.out,newSocket:sockets.extra,outputs:def.outputs};root.render(React.createElement(React.Fragment,null,React.createElement('nav',{style:{position:'absolute',top:4,left:4}},...['Select','Condition','Output'].map(label=>React.createElement('button',{key:label,onClick:()=>{tool=label==='Condition'?'variable':label.toLowerCase();render();}},label))),React.createElement('div',{id:'flow-pointer-canvas',className:'flow-stable',style:{position:'absolute',top:0,left:0,transform:'translate(80px,70px) scale(1.6)',transformOrigin:'top left',border:'2px solid #66877a',borderRadius:18}},React.createElement(FlowCanvas,{definition:def,viewport,positions,sockets,tool,selected,setTool:t=>{tool=t;render();},select:id=>{selected=id;render();},change:value=>{def=value;render();},move:(id,q)=>{positions={...positions,[id]:q};render();},moveSocket:(id,q)=>{sockets={...sockets,[id]:q};render();},place:(kind,q)=>{if(kind==='variable'){def={...def,nodes:[...def.nodes,{node_id:'check',kind:'decision',label:'Check',condition:{},when_true:{label:'True',next:'unconnected'},when_false:{label:'False',next:'unconnected'}}]};positions={...positions,check:q};}else if(kind==='output'){def={...def,outputs:[...def.outputs,{output_id:'extra',label:'Output'}],nodes:[...def.nodes,{node_id:'extra_return',kind:'return',output_ref:'extra'}]};sockets={...sockets,extra:q};}render();}}))));};
 window.flowTest={verifyMinimum:()=>{
 const original=JSON.stringify({def,positions}),m=flowMinimumSize(def,positions);
 const node=positions.check;
 if(m.width<(node.x+208)*.4+12||m.height<(node.y+64)*.4+12)throw Error('Resize minimum excludes check/socket');
 const without=flowMinimumSize({...def,nodes:[]},{});
 if(without.width!==100||without.height!==60)throw Error('Empty flow has oversized minimum');
 if(original!==JSON.stringify({def,positions}))throw Error('Minimum changed authored content');
 },resize:q=>{viewport=q;render();},point:(x,y)=>{const q=new DOMPoint(x,y).matrixTransform(host.querySelector('svg').getScreenCTM());return {x:q.x,y:q.y};},button:label=>{const r=[...host.querySelectorAll('button')].find(b=>b.textContent===label).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};}};render();await new Promise(r=>setTimeout(r,150));
}
