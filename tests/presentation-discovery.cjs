'use strict';
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist-test/debugger');
app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));app.commandLine.appendSwitch('disable-gpu');
let server,win;
app.whenReady().then(async()=>{try{
 fs.mkdirSync(out,{recursive:true});
 server=http.createServer((req,res)=>{try{
  const url=new URL(req.url,'http://localhost'),relative=decodeURIComponent(url.pathname).slice(1)||'index.html';
  const base=relative.startsWith('peepos/')?path.join(root,'browser/public'):path.join(root,'dist-test/debugger-site');
  let file=relative==='test-host.mjs'?path.join(root,'dist-test/presentation-probe/host.mjs'):path.resolve(base,relative);
  if(relative!=='test-host.mjs'&&!file.startsWith(base+path.sep))throw Error('Invalid path');
  if(!fs.existsSync(file))file=path.resolve(root,'browser/public',relative);
  res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
 }catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 win=new BrowserWindow({show:false,width:1500,height:1100,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'debugger-'+Date.now()}});
 win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',event=>console.log('BROWSER',event.message));
 const origin='http://127.0.0.1:'+server.address().port;
 win.webContents.session.webRequest.onBeforeRequest((d,cb)=>cb({cancel:/^https?:/.test(d.url)&&!d.url.startsWith(origin+'/')}));
 await win.loadURL(origin+'/');
 const js=s=>win.webContents.executeJavaScript(s),wait=async (s,interval=100)=>{for(let i=0;i<30000/interval;i++){if(await js(s))return;await new Promise(r=>setTimeout(r,interval));}throw Error('Timeout '+s+' '+await js('document.body.innerText.slice(-1500)'));};
 const result=await js(`import('/test-host.mjs').then(m=>m.probe())`);assert.equal(result.api,require("../browser/runtime-release.json").api);fs.writeFileSync(path.join(out,'presentation-discovery.json'),JSON.stringify(result,null,2));console.log("PASS fresh worker API "+result.api+"; discovery saved");win.destroy();server.close();app.exit(0);
}catch(e){console.error(e);win?.destroy();server?.close();app.exit(1);}});