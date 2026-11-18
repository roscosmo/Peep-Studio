const {app,BrowserWindow}=require('electron');
const path=require('node:path'),assert=require('node:assert/strict');
app.setPath('userData',path.resolve('dist-test/socket-isolation/profile'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/socket-isolation/vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:1400,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});
 await w.loadURL(server.resolvedUrls.local[0]);
 const url='/@fs/'+path.resolve('tests/browser-property-ui.ts').replaceAll('\\','/');
 await w.webContents.executeJavaScript('('+setup.toString()+')('+JSON.stringify(url)+')');
 const wait=()=>new Promise(r=>setTimeout(r,180));
 for(const mode of [true,false]){
  await w.webContents.executeJavaScript('window.socketTest.mode('+mode+')');await wait();
  const p=await w.webContents.executeJavaScript('window.socketTest.point()');
  w.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,x:Math.round(p.x),y:Math.round(p.y)});
  w.webContents.sendInputEvent({type:'mouseMove',x:Math.round(p.x+50),y:Math.round(p.y+40)});await wait();
  const result=await w.webContents.executeJavaScript('window.socketTest.result()');
  if(mode){assert.equal(result.external,0);assert.equal(result.internal,1);}else{assert.equal(result.external,1);assert.equal(result.internal,0);}
  w.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,x:Math.round(p.x+50),y:Math.round(p.y+40)});await wait();
 }
 console.log('PASS: expanded flow starts internal wiring only; compact flow starts external wiring only.');
 w.destroy();await server.close();app.exit(0);
 }catch(e){console.error(e);w?.destroy();await server?.close();app.exit(1);}
});
async function setup(url){
 const {React,createRoot,ReactFlow}=await import(url),{FlowNode}=await import('/src/LogicCanvas.tsx');
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:99999;background:white';document.body.appendChild(host);
 const root=createRoot(host);let external=0;
 const graph={definition:{flowchart_id:'flow',display_name:'Flow',parameters:[],outputs:[{output_id:'out',label:'Out'}],root:'end',nodes:[{node_id:'end',kind:'return',output_ref:'out'}]},positions:{},select:()=>{},change:()=>{},place:()=>{},move:()=>{}};
 window.socketTest={mode:expanded=>{external=0;root.render(React.createElement(ReactFlow,{key:String(expanded),nodes:[{id:'f:flow',type:'testFlow',position:{x:100,y:100},selected:expanded,data:{label:'Flow',graph}}],edges:[],nodeTypes:{testFlow:FlowNode},defaultViewport:{x:0,y:0,zoom:expanded?2:1},onConnectStart:()=>external++}));},point:()=>{const r=host.querySelector('[data-flow-socket="in"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},result:()=>({external,internal:host.querySelectorAll('[data-flow-pending-wire]').length})};
}
