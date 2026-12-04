const {app,BrowserWindow}=require('electron');
const path=require('node:path'),assert=require('node:assert/strict');
app.setPath('userData',path.resolve('dist-test/artwork-categories/profile'));
app.setPath('crashDumps',path.resolve('dist-test/artwork-categories/crashes'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/artwork-categories/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const url='/@fs/'+path.resolve('tests/browser-property-ui.ts').replaceAll('\\','/');const js=s=>w.webContents.executeJavaScript(s),delay=()=>new Promise(r=>setTimeout(r,180));
 await js('('+setup.toString()+')('+JSON.stringify(url)+')');await delay();
 assert.deepEqual(await js(`artworkTest.tabs()`),['Sprite sheets1','Sprites2','Screen artwork3']);
 for(const [label,names] of [['Sprite sheets',['sheet']],['Sprites',['small','uncompiled']],['Screen artwork',['full','wide','tall']]]){
  await js(`artworkTest.category(${JSON.stringify(label)})`);await delay();assert.deepEqual(await js('artworkTest.cards()'),names);
 }
 await js(`artworkTest.category('Sprite sheets')`);await delay();
 const geometry=await js(`(()=>{const grid=artworkTest.host.querySelector('.sheet-frames');return {width:grid.style.width,height:grid.style.height,positions:[...grid.querySelectorAll('.sheet-frame')].map(b=>({left:b.style.left,top:b.style.top,rect:b.getBoundingClientRect().toJSON()}))};})()`);
 assert.equal(geometry.height,'64px');assert.equal(geometry.width,'64px');assert.deepEqual(geometry.positions.map(p=>p.top),['0px','0px']);assert.deepEqual(geometry.positions.map(p=>p.left),['0px','32px']);
 const first=geometry.positions[0].rect;let last=geometry.positions[1].rect;
 w.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,x:Math.round(first.x+first.width/2),y:Math.round(first.y+first.height/2)});
 await delay();last=await js(`artworkTest.host.querySelectorAll('.sheet-frame')[1].getBoundingClientRect().toJSON()`);
 w.webContents.sendInputEvent({type:'mouseMove',modifiers:['leftButtonDown'],x:Math.round(last.x+last.width/2),y:Math.round(last.y+last.height/2)});await delay();
 w.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,x:Math.round(last.x+last.width/2),y:Math.round(last.y+last.height/2)});await delay();
 assert.equal(await js(`artworkTest.host.querySelector('.sheet-heading small').textContent`),'2 frames \u00b7 2 selected');
 await js(`artworkTest.select('small')`);await delay();assert.equal(await js('artworkTest.active()'),'Sprites2');
 await js(`artworkTest.select('full')`);await delay();assert.equal(await js('artworkTest.active()'),'Screen artwork3');
 await js(`artworkTest.add()`);await delay();assert.equal(await js('artworkTest.active()'),'Sprites3');assert.ok((await js('artworkTest.cards()')).includes('new'));
 assert.equal(await js('artworkTest.writes'),0);assert.equal(await js('artworkTest.originalUnchanged()'),true);
 require('node:fs').mkdirSync('dist-test/artwork-categories',{recursive:true});require('node:fs').writeFileSync('dist-test/artwork-categories/workspace.png',await w.webContents.capturePage().then(i=>i.toPNG()));
 console.log('PASS: category boundaries, converted dimensions, counts, filtered cards, incomplete artwork, offset sheet bounds, native drag selection, correct description punctuation, selection/import reveal and zero source mutations.');w.destroy();await server.close();app.exit(0);
 }catch(e){console.error(e);w?.destroy();await server?.close();app.exit(1);}
});
async function setup(url){
 const {React,createRoot}=await import(url),{AssetsWorkspace}=await import('/src/AssetsWorkspace.tsx'),{WorkspaceMemoryContext}=await import('/src/workspaceMemory.ts'),{artworkCategory}=await import('/src/artworkCategories.ts');
 const make=(id,width,height,count=1)=>({asset:{asset_id:id,display_name:id,asset_type:'masked_1bpp',source_format:'png',source_path:id+'.png',frames:Array.from({length:count},(_,i)=>({frame_id:id+i,source_rect:{x:i*width,y:0,width,height},pivot_x:0,pivot_y:0}))},frames:Array.from({length:count},(_,i)=>({frame_id:id+i,asset_id:id,width,height,row_stride_bytes:Math.ceil(width/8),opaque:true,pixels_base64:btoa('\0'.repeat(Math.ceil(width/8)*height)),mask_base64:btoa('\0'.repeat(Math.ceil(width/8)*height))}))});
 const entries=[make('sheet',16,32,2),make('small',32,32),make('full',168,144),make('wide',169,24),make('tall',24,145),make('uncompiled',16,16)];entries.at(-1).frames=[];for(const frame of entries[0].asset.frames){frame.source_rect.x+=64;frame.source_rect.y+=512;}
 // Compiled output takes precedence over a larger source rectangle.
 const scaled=make('scaled',336,288);if(artworkCategory(scaled.asset,new Map([['scaled0',{width:84,height:72}]]))!=='sprites')throw Error('Original dimensions used');
 for(const [w,h,expected] of [[167,144,'sprites'],[168,143,'sprites'],[168,144,'screen'],[169,16,'screen'],[16,145,'screen']])if(artworkCategory(make('x',w,h).asset,new Map())!==expected)throw Error('Boundary '+w+'x'+h);
 const original={document:{assets:entries.map(e=>e.asset),compiled_asset_frames:entries.flatMap(e=>e.frames),animations:[],scenes:[]}},snapshot=JSON.stringify(original);
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:99999;background:white';document.body.append(host);const root=createRoot(host),memory=new Map([['assets:tab','sprites']]);
 const noop=()=>{},test=window.artworkTest={writes:0},props={fonts:[],importFont:noop,renameFont:noop,removeFont:noop,placeText:noop,readSound:noop,importSound:noop,animationId:'',selectAnimation:noop,edit:()=>test.writes++,doc:original,selected:'',select:noop,importPNG:noop,busy:false,artworkSources:{},inspector:null,selectedSheet:'',selectSheet:noop,renameSheet:noop,deleteSheet:noop};
 props.select=id=>{props.selected=id;props.selectedSheet='';render();};
 const render=()=>root.render(React.createElement(WorkspaceMemoryContext.Provider,{value:memory},React.createElement(AssetsWorkspace,props)));render();
 test.host=host;test.tabs=()=>[...host.querySelectorAll('.artwork-category-tabs button')].map(b=>b.textContent);test.cards=()=>[...host.querySelectorAll('.sheet-library>.sheet-asset')].map(c=>c.getAttribute('aria-label'));test.active=()=>host.querySelector('.artwork-category-tabs [aria-pressed="true"]').textContent;
 test.category=label=>[...host.querySelectorAll('.artwork-category-tabs button')].find(b=>b.textContent.startsWith(label)).click();test.select=id=>{props.selectedSheet=id;render();};test.add=()=>{const e=make('new',8,8);props.doc={document:{...original.document,assets:[...original.document.assets,e.asset],compiled_asset_frames:[...original.document.compiled_asset_frames,...e.frames]}};render();};test.originalUnchanged=()=>JSON.stringify(original)===snapshot;
}
