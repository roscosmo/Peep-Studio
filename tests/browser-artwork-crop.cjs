const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
app.setPath('userData',path.resolve('dist-test/artwork-crop/profile'));app.setPath('crashDumps',path.resolve('dist-test/artwork-crop/crashes'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/artwork-crop/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();w=new BrowserWindow({show:false,width:900,height:700,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const url='/@fs/'+path.resolve('tests/browser-property-ui.ts').replaceAll('\\','/');await w.webContents.executeJavaScript('('+setup.toString()+')('+JSON.stringify(url)+')');
 fs.mkdirSync('dist-test/artwork-crop',{recursive:true});
 for(const scale of [1,2])for(const shape of ['tall','wide']){
  await w.webContents.executeJavaScript(`cropTest.render(${scale},${JSON.stringify(shape)})`);await new Promise(r=>setTimeout(r,250));
  const image=await w.webContents.capturePage({x:20,y:20,width:128,height:128}),bytes=image.toBitmap();let green=0,white=0,other=0;
  for(let i=0;i<bytes.length;i+=4){if(bytes[i]===0&&bytes[i+1]===255&&bytes[i+2]===0)green++;else if(bytes[i]===255&&bytes[i+1]===255&&bytes[i+2]===255)white++;else other++;}
  assert.equal(other,0,`No neighbouring red/blue cells at scale ${scale}, ${shape}`);assert.ok(green>7000&&white>7000,'Artwork retains its aspect ratio with clean letterboxing');fs.writeFileSync(`dist-test/artwork-crop/${shape}-${scale}.png`,image.toPNG());
 }
 console.log('PASS: tall and wide colour animation frames exclude neighbouring cells in square previews at 1x and 2x conversion scales.');w.destroy();await server.close();app.exit(0);
 }catch(e){console.error(e);w?.destroy();await server?.close();app.exit(1);}
});
async function setup(url){
 const {React,createRoot}=await import(url),{AnimationPreview}=await import('/src/AnimationPreview.tsx'),{defaultConversion}=await import('/src/artworkConversion.ts');
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:99999;background:white';document.body.append(host);const rr=createRoot(host);
 window.cropTest={render(scale,shape){
  const w=shape==='tall'?16:32,h=shape==='tall'?32:16;
  const canvas=document.createElement('canvas');canvas.width=w*3;canvas.height=h*3;const ctx=canvas.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='blue';ctx.fillRect(w*2,0,w,canvas.height);ctx.fillStyle='#00ff00';ctx.fillRect(w,h,w,h);
  const frame={frame_id:'middle',asset_id:'sheet',width:w*scale,height:h*scale,row_stride_bytes:Math.ceil(w*scale/8),pixels_base64:btoa('\0'.repeat(Math.ceil(w*scale/8)*h*scale)),mask_base64:'',opaque:true},doc={document:{assets:[{asset_id:'sheet',frames:[{frame_id:'middle',source_rect:{x:w*scale,y:h*scale,width:w*scale,height:h*scale}}]}],compiled_asset_frames:[frame]}};
  const source={source_base64:canvas.toDataURL().split(',')[1],settings:{...defaultConversion(),scale}},clip={animation_id:'clip',frame_refs:['middle'],frame_duration_ms:[250]};
  rr.render(React.createElement('div',{className:'animation-preview',style:{position:'absolute',left:20,top:20,margin:0,width:128,height:128,border:0,background:'white'}},React.createElement(AnimationPreview,{clip,doc,sources:{sheet:source},colour:true,playing:false})));
 }};
}
