const {app,BrowserWindow}=require('electron');
const path=require('node:path'),assert=require('node:assert/strict');
app.setPath('userData',path.resolve('dist-test/animation-previews/profile'));
app.setPath('crashDumps',path.resolve('dist-test/animation-previews/crashes'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/animation-previews/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:1100,height:800,webPreferences:{offscreen:true,backgroundThrottling:false}});
 await w.loadURL(server.resolvedUrls.local[0]);
 const url='/@fs/'+path.resolve('tests/browser-property-ui.ts').replaceAll('\\','/');
 const js=s=>w.webContents.executeJavaScript(s),delay=ms=>new Promise(r=>setTimeout(r,ms));
 await js('('+setup.toString()+')('+JSON.stringify(url)+')');
 await delay(500);
 let counts=await js('previewCheck.counts');assert.ok(counts.Clip0>2&&counts.Clip1>2,'Unselected visible clips both play');const offscreenInitial=counts.Clip7??0;await delay(250);assert.equal(await js('previewCheck.counts.Clip7??0'),offscreenInitial,'Offscreen clip does not play');
 await js(`previewCheck.host.querySelector('.assets-workspace').scrollTop=10000`);await delay(180);
 const before=await js('({...previewCheck.counts})');await delay(300);counts=await js('previewCheck.counts');assert.equal(counts.Clip0,before.Clip0,'Scrolled-out clip stops');assert.ok(counts.Clip7>(before.Clip7??0),'Newly visible clip plays');
 await js(`previewCheck.host.style.display='none'`);await delay(150);assert.equal(await js('previewCheck.timers.size'),0,'Hidden panel has no playback timers');
 const total=()=>js('Object.values(previewCheck.counts).reduce((a,b)=>a+b,0)');
 const resumed=async action=>{const before=await total();await js(action);for(let n=0;n<30;n++){await delay(100);if(await total()>before)return;}assert.fail('Visible previews did not resume');};
 await resumed(`previewCheck.host.style.display='block'`);
 await js(`previewCheck.hidden=true;document.dispatchEvent(new Event('visibilitychange'))`);await delay(150);assert.equal(await js('previewCheck.timers.size'),0,'Background page has no playback timers');
 await resumed(`previewCheck.hidden=false;document.dispatchEvent(new Event('visibilitychange'))`);
 await js(`previewCheck.host.querySelector('[aria-label="Artwork"]').click()`);await delay(150);assert.equal(await js('previewCheck.timers.size'),0,'Switching asset type removes playback timers');
 await js('previewCheck.root.unmount()');await delay(100);assert.equal(await js('previewCheck.timers.size'),0,'Unmount cleans playback timers');
 console.log('PASS: all visible unselected clips play; offscreen, hidden panel, background page, tab switch and unmount stop playback timers; visibility restores playback.');
 w.destroy();await server.close();app.exit(0);
 }catch(e){console.error(e);w?.destroy();await server?.close();app.exit(1);}
});
async function setup(url){
 const {React,createRoot}=await import(url),{AssetsWorkspace}=await import('/src/AssetsWorkspace.tsx'),{WorkspaceMemoryContext}=await import('/src/workspaceMemory.ts');
 const host=document.createElement('div');host.style.cssText='position:fixed;top:0;left:0;width:700px;height:420px;z-index:99999;background:white';document.body.append(host);
 const counts={},timers=new Set(),check=window.previewCheck={host,counts,timers,hidden:false};
 Object.defineProperty(document,'hidden',{configurable:true,get:()=>check.hidden});
 const originalSet=window.setTimeout.bind(window),originalClear=window.clearTimeout.bind(window);
 window.setTimeout=(fn,ms,...args)=>{if(ms!==40&&ms!==70)return originalSet(fn,ms,...args);const id=originalSet(()=>{timers.delete(id);fn(...args);},ms);timers.add(id);return id;};
 window.clearTimeout=id=>{timers.delete(id);originalClear(id);};
 const observer=new MutationObserver(records=>{for(const r of records){const name=r.target.closest('.animation-asset')?.getAttribute('aria-label');if(name)counts[name]=(counts[name]??0)+1;}});observer.observe(host,{subtree:true,attributes:true,attributeFilter:['src']});
 const frames=[0,255].map((value,i)=>({frame_id:'f'+i,asset_id:'a',width:8,height:8,row_stride_bytes:1,opaque:true,pixels_base64:btoa(String.fromCharCode(...Array(8).fill(value))),mask_base64:'//////////8='}));
 const doc={document:{assets:[],compiled_asset_frames:frames,animations:Array.from({length:8},(_,i)=>({animation_id:'c'+i,display_name:'Clip'+i,frame_refs:['f0','f1'],frame_duration_ms:[40,70]}))}};
 const noop=()=>{},props={fonts:[],importFont:noop,renameFont:noop,removeFont:noop,placeText:noop,readSound:noop,importSound:noop,animationId:'',selectAnimation:noop,edit:noop,doc,selected:'',select:noop,importPNG:noop,busy:false,place:noop,artworkSources:{},inspector:null,selectedSheet:'',selectSheet:noop,renameSheet:noop,deleteSheet:noop};
 const root=createRoot(host);check.root=root;root.render(React.createElement(WorkspaceMemoryContext.Provider,{value:new Map([['assets:tab','animations']])},React.createElement(AssetsWorkspace,props)));
}
