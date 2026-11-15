const {app,BrowserWindow}=require('electron');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
app.setPath('userData',path.resolve('dist-test/object-names-profile'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{try{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false,offscreen:true,partition:'object-names'}});await w.loadURL('http://localhost:5174');
 const fixture=JSON.parse(fs.readFileSync('dist-test/browser/callable-duplicate-acceptance.json','utf8'));
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {BrowserRuntime}=await import('/src/runtime.ts');const {objectName,synchronizeObjectNames}=await import('/src/objectNames.ts');const {readLayout,pruneLayout}=await import('/src/layout.ts');const {createPlacement}=await import('/src/placementAuthoring.ts');
 const r=new BrowserRuntime();await r.initialize();try{
 const imp=await r.transport('project.import',{data_base64:${JSON.stringify(fixture.archive)}});let d=await r.rpc('project.load',{path:imp.root});
 const apply=async commands=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
 let asset=structuredClone(d.document.assets[0]);asset.display_name='Darkness overlay';asset.frames.forEach((f,i)=>f.display_name='reticule 2 · '+(i+1));await apply([{kind:'asset.upsert',asset}]);
 const frame=d.document.compiled_asset_frames.find(f=>f.frame_id===asset.frames[0].frame_id);
 const old={object_id:'legacy_overlay',display_name:'reticule 2 · 1',kind:'sprite',width:frame.width,height:frame.height,z_order:20,layer:'SCENE',defaults:{x:0,y:0,visible:true,visual_ref:frame.frame_id}};
 await apply([{kind:'object.add',scene_id:'main',object:old},{kind:'object.add',scene_id:'main',object:{...old,object_id:'custom_overlay',display_name:'My lamp'}}]);
 const find=id=>d.document.scenes[0].objects.find(o=>o.object_id===id);const check=(v,msg)=>{if(!v)throw Error(msg);};
 check(objectName(d,'main',find('legacy_overlay'))==='Darkness overlay · 1','Legacy display failed');check(objectName(d,'main',find('custom_overlay'))==='My lamp','Custom display overwritten');
 const next=synchronizeObjectNames(d,[{kind:'asset.upsert',asset:{...asset,display_name:'Large darkness'}}]);await apply(next.commands);
 check(find('legacy_overlay').display_name==='Large darkness · 1','Asset rename did not propagate');check(find('custom_overlay').display_name==='My lamp','Custom renamed');
 d=await r.rpc('project.undo',{project_revision:d.project_revision});check(find('legacy_overlay').display_name==='reticule 2 · 1','Undo failed');d=await r.rpc('project.redo',{project_revision:d.project_revision});
 const explicit=synchronizeObjectNames(d,[{kind:'object.rename',scene_id:'main',object_id:'legacy_overlay',display_name:'Personal overlay'}],next.modes);await apply(explicit.commands);
 const rename=synchronizeObjectNames(d,[{kind:'asset.upsert',asset:{...asset,display_name:'Final darkness'}}],explicit.modes);await apply(rename.commands);check(find('legacy_overlay').display_name==='Personal overlay','Explicit rename not protected');
 const placement=createPlacement(d.document.scenes[0],d,{tool:'sprite',start:{x:0,y:0},end:{x:0,y:0},frameId:frame.frame_id});const added=synchronizeObjectNames(d,placement.commands,rename.modes);await apply(added.commands);check(find(placement.id).display_name==='Final darkness · 1','New placement used stale name');
 const again=synchronizeObjectNames(d,[{kind:'asset.upsert',asset:{...asset,display_name:'Renamed again'}}],added.modes);await apply(again.commands);check(find(placement.id).display_name==='Renamed again · 1','New placement stopped following');
 const clip={animation_id:'naming_animation',display_name:'Animated lamp',frame_refs:[frame.frame_id],frame_duration_ms:[250],loop_policy:'loop'};await apply([{kind:'animation.upsert',animation:clip}]);
 const ap=createPlacement(d.document.scenes[0],d,{tool:'animation',start:{x:0,y:0},end:{x:0,y:0},animationId:clip.animation_id});const an=synchronizeObjectNames(d,ap.commands,again.modes);await apply(an.commands);check(an.modes.main[ap.id]==='artwork','Animation not automatic');
 const ar=synchronizeObjectNames(d,[{kind:'animation.upsert',animation:{...clip,display_name:'Animated darkness'}}],an.modes);await apply(ar.commands);check(find(ap.id).display_name==='Animated darkness','Animation rename failed');
 const layout=readLayout(JSON.parse(JSON.stringify(pruneLayout({version:1,scenes:{},objectNameModes:ar.modes},d))));check(layout.objectNameModes.main.legacy_overlay==='custom','Layout lost custom mode');check(layout.objectNameModes.main[placement.id]==='artwork','Layout lost auto mode');
 await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root:imp.root});const imported=await r.transport('project.import',{data_base64:archive.data_base64});d=await r.rpc('project.load',{path:imported.root});check(objectName(d,'main',find('legacy_overlay'),layout.objectNameModes)==='Personal overlay','Reopen lost custom name');check(objectName(d,'main',find(placement.id),layout.objectNameModes)==='Renamed again · 1','Reopen lost auto name');return {passed:true};
 }finally{r.close();}})()`);assert.equal(result.passed,true);console.log('PASS legacy/new placement names, asset renaming, custom preservation, undo/redo, naming metadata round-trip and archive save/reopen');app.exit(0);
 }catch(e){console.error(e);app.exit(1);}});
