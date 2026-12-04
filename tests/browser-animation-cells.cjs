const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.resolve('dist-test/animation-cells/profile'));app.setPath('crashDumps',path.resolve('dist-test/animation-cells/crashes'));
app.whenReady().then(async()=>{let server,w;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/animation-cells/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();w=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const url='/@fs/'+path.resolve('tests/browser-property-ui.ts').replaceAll('\\','/');
 const result=await w.webContents.executeJavaScript('('+exercise.toString()+')('+JSON.stringify(url)+')');
 fs.mkdirSync('dist-test/animation-cells',{recursive:true});fs.writeFileSync('dist-test/animation-cells/combined.png',await w.webContents.capturePage().then(i=>i.toPNG()));
 console.log('PASS: '+result.join('; '));w.destroy();await server.close();app.exit(0);
 }catch(e){console.error(e);w?.destroy();await server?.close();app.exit(1);}
});
async function exercise(url){
 const check=(v,msg)=>{if(!v)throw Error(msg);},tick=()=>new Promise(r=>setTimeout(r,120));
 const {React,createRoot}=await import(url),{BrowserRuntime,fromBase64}=await import('/src/runtime.ts'),{sheetAsset}=await import('/src/visualAuthoring.ts'),{preparePNG}=await import('/src/VisualWorkspace.tsx'),{animationCellGroups,groupedAnimationCommands}=await import('/src/animationCells.ts');
 const {AssetsWorkspace}=await import('/src/AssetsWorkspace.tsx'),{WorkspaceMemoryContext}=await import('/src/workspaceMemory.ts');
 const runtime=new BrowserRuntime();await runtime.initialize();const {root}=await runtime.transport('project.allocate');let d=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,32,32);ctx.fillStyle='black';ctx.fillRect(0,0,16,16);ctx.fillRect(16,16,16,16);
 const file=new File([await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))],'sheet.png'),png=await preparePNG(file);await runtime.transport('file.write',{root,path:'imports/sheet.png',data_base64:png.data_base64});
 const asset=sheetAsset('sheet','Test sheet','imports/sheet.png',32,32,{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0});
 d=await runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'asset.upsert',asset}]});
 const original=JSON.stringify(d.document.assets[0]),ids=asset.frames.map(f=>f.frame_id);
 check(animationCellGroups(d,ids,2,1).groups.every(g=>g.source_rect.width===32&&g.source_rect.height===16),'Horizontal grouping');check(animationCellGroups(d,ids,2,2).groups.length===1,'Two by two grouping');
 for(const [selection,cols,rows] of [[ids,1,3],[ids.slice(0,3),1,2],[ids,0,2],[ids,1.5,2]]){let rejected=false;try{animationCellGroups(d,selection,cols,rows);}catch{rejected=true;}check(rejected,'Incomplete/invalid selection rejected');}
 const host=document.createElement('div'),inspector=document.createElement('aside');host.style.cssText='position:fixed;inset:0 340px 0 0;z-index:99999;background:white';inspector.style.cssText='position:fixed;top:0;bottom:0;right:0;width:330px;overflow:auto;z-index:99999;background:white;padding:14px;box-sizing:border-box';document.body.append(host,inspector);
 const rr=createRoot(host),memory=new Map([['assets:tab','sprites'],['assets:group',ids]]),noop=()=>{};let pending=Promise.resolve(),writes=0,prepared;
 const props={fonts:[],importFont:noop,renameFont:noop,removeFont:noop,placeText:noop,readSound:noop,importSound:noop,animationId:'',selectAnimation:id=>{props.animationId=id;props.selected='';render();},edit:noop,doc:d,selected:ids[0],select:noop,importPNG:noop,busy:false,artworkSources:{},inspector,selectedSheet:'',selectSheet:noop,renameSheet:noop,deleteSheet:noop,createCellAnimation:(selection,cols,rows,after)=>{writes++;prepared=groupedAnimationCommands(d,selection,cols,rows);pending=runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands:prepared.commands}).then(result=>{d=result;props.doc=d;after(prepared.clip.animation_id);render();});}};
 const render=()=>rr.render(React.createElement(WorkspaceMemoryContext.Provider,{value:memory},React.createElement(AssetsWorkspace,props)));render();await tick();
 const input=inspector.querySelector('[aria-label="Rows per animation frame"]'),setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
 setter.call(input,'3');input.dispatchEvent(new Event('input',{bubbles:true}));await tick();check([...inspector.querySelectorAll('button')].find(b=>b.textContent==='Create animation').disabled,'Invalid grouping disables Create');check(writes===0,'Preview does not author source');
 setter.call(input,'2');input.dispatchEvent(new Event('input',{bubbles:true}));await tick();check(inspector.textContent.includes('2 animation frames · 16 × 32 pixels'),'Grouped dimensions and step count');check(inspector.querySelectorAll('[aria-label="Combined animation frames"] figure').length===2,'Two combined preview thumbnails');
 const draft=()=>inspector.querySelector('[aria-label="Animation preview before creation"] .animation-preview-artwork').innerHTML;
 const initial=draft();let advanced=false;for(let i=0;i<10;i++){await tick();if(draft()!==initial){advanced=true;break;}}check(advanced,'Combined animation plays before creation');check(writes===0&&!d.document.animations.length,'Playback creates no animation or source edits');
 inspector.querySelector('[aria-label="Animation preview before creation"] button').click();await tick();const paused=draft();await new Promise(resolve=>setTimeout(resolve,600));check(draft()===paused,'Draft preview pause stops advancement');
 inspector.querySelector('[aria-label="Animation preview before creation"] button').click();await tick();inspector.style.display='none';await tick();const hidden=draft();await new Promise(resolve=>setTimeout(resolve,600));check(draft()===hidden,'Hidden draft preview stops advancement');inspector.style.display='block';await tick();
 [...inspector.querySelectorAll('button')].find(b=>b.textContent==='Create animation').click();await tick();await pending;await tick();
 check(writes===1&&d.document.animations.length===1,'One creation transaction');check(JSON.stringify(d.document.assets.find(a=>a.asset_id==='sheet'))===original,'Original sheet preserved');
 const combined=d.document.compiled_asset_frames.filter(f=>f.asset_id===prepared.asset.asset_id);check(combined.length===2&&combined.every(f=>f.width===16&&f.height===32),'Two native 16 by 32 frames');
 const left=fromBase64(combined[0].pixels_base64),right=fromBase64(combined[1].pixels_base64);check(left[0]===255&&left.at(-1)===0&&right[0]===0&&right.at(-1)===255,'Correct top/bottom tile pixels in each frame');check(inspector.querySelector('.animation-editor'),'New animation inspector opens');
 d=await runtime.rpc('project.undo',{project_revision:d.project_revision});check(!d.document.animations.length&&d.document.assets.length===1&&JSON.stringify(d.document.assets[0])===original,'One Undo removes combined frames and animation, preserving original');d=await runtime.rpc('project.redo',{project_revision:d.project_revision});check(d.document.animations[0].frame_refs.length===2,'Redo restores clip');
 const {newSceneFoundation}=await import('/src/sceneAuthoring.ts');
 if(!d.document.scenes[0].states.length)d=await runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands:newSceneFoundation(d.document.scenes[0])});
 d=await runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'object.add',scene_id:d.document.scenes[0].scene_id,object:{object_id:'animated',kind:'sprite',width:16,height:32,z_order:0,layer:'SCENE',defaults:{x:0,y:0,visible:true,visual_ref:prepared.clip.frame_refs[0]}}},{kind:'object.bind_animation',scene_id:d.document.scenes[0].scene_id,object_id:'animated',animation_ref:prepared.clip.animation_id}]});
 const model=await import('/src/model.ts');const trigger=model.addTrigger(d.document.scenes[0],'start','BUTTON_A','press');d=await runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands:trigger.commands});d=await runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands:[model.connectRoute(d.document.scenes[0],trigger.id,'start')]});
 const built=await runtime.rpc('project.build_package',{project_revision:d.project_revision});check(!!built.package.sha256,'Combined animation package builds');
 const {PreviewHost}=await import('/src/preview.ts'),hostPreview=new PreviewHost(runtime);
 for(const mode of [undefined,'logic']){
  await hostPreview.start(d,d.document.scenes[0].scene_id,mode);if(mode)await hostPreview.stepDebug('run');
  const revision=hostPreview.snapshot.preview_revision,debuggerBefore=JSON.stringify(hostPreview.snapshot.debugger);
  const unused=groupedAnimationCommands(d,ids,1,2);
  d=await hostPreview.applyVisualEdit('project.apply_commands',{project_revision:d.project_revision,commands:unused.commands},{},true);
  if(mode)check(!hostPreview.snapshot,'Required debugger stop is honored');else check(d.preview_update==='preserved'&&hostPreview.snapshot.preview_revision===revision,'Unused animation preserves running preview revision');
  for(const operation of ['undo','redo','undo']){d=await hostPreview.applyVisualEdit('project.'+operation,{project_revision:d.project_revision},{},true);check(mode?!hostPreview.snapshot:d.preview_update==='preserved'&&!!hostPreview.snapshot,'Animation history honors preview outcome');}
  if(!mode){await hostPreview.advance(25);check(!!hostPreview.snapshot,'Emulation continues after creation');}
  await hostPreview.stop();
 }
 await hostPreview.start(d,d.document.scenes[0].scene_id);
 const changed={...d.document.animations.find(clip=>clip.animation_id===prepared.clip.animation_id),frame_duration_ms:[500,500]};
 d=await hostPreview.applyVisualEdit('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'animation.upsert',animation:changed}]},{},true);
 check(d.preview_update==='restart_required'&&!hostPreview.snapshot,'Used animation edit still respects required restart');d=await runtime.rpc('project.undo',{project_revision:d.project_revision});
 await runtime.rpc('project.save',{project_revision:d.project_revision});const archive=await runtime.transport('project.export',{root});const reopenedRuntime=new BrowserRuntime();await reopenedRuntime.initialize();const imported=await reopenedRuntime.transport('project.import',{data_base64:archive.data_base64}),reopened=await reopenedRuntime.rpc('project.load',{path:imported.root});check(JSON.stringify(reopened.document.animations)===JSON.stringify(d.document.animations),'Archive reopen preserves combined animation');check(reopened.document.compiled_asset_frames.filter(f=>f.asset_id===prepared.asset.asset_id).every(f=>f.width===16&&f.height===32),'Archive rebuild preserves combined frame dimensions');
 const rebuilt=await reopenedRuntime.rpc('project.build_package',{project_revision:reopened.project_revision});check(rebuilt.package.sha256===built.package.sha256,'Reopened animation builds identically');
 runtime.close();reopenedRuntime.close();
 return ['real controls, combined thumbnails and playing preview before creation','draft pause and hidden-panel suspension without source edits','16x32 native frame compilation and exact pixels','horizontal and 2x2 grouping','invalid selections preserve all cells','one-step Undo/Redo','original sheet preserved','explicit archive Save/reopen','native package build matches after reopen','unused animation creation preserves emulator and honors required debugger stop','history preserves preview; used animation changes require restart'];
}
