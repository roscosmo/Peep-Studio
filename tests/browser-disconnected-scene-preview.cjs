const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('dist-test/disconnected-scene-preview');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));
app.whenReady().then(async()=>{let server,w,failed=false;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();w=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const js=s=>w.webContents.executeJavaScript(s),wait=async s=>{for(let i=0;i<200;i++){if(await js(s))return;await new Promise(r=>setTimeout(r,80));}throw Error('Timeout '+s);};
 const archive=fs.readFileSync('Peep Studio production tests/Dungeon.peepproj.zip').toString('base64');
 const result=await js(`(async()=>{
 const {BrowserRuntime}=await import('/src/runtime.ts'),{newSceneCommand,newSceneFoundation}=await import('/src/sceneAuthoring.ts'),{prepareScenePreview,previewSceneIds}=await import('/src/scenePreview.ts'),{PreviewHost}=await import('/src/preview.ts');
 const runtime=new BrowserRuntime();let projection,host;const checks=[];const check=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 try{
  await runtime.initialize();const imported=await runtime.transport('project.import',{data_base64:${JSON.stringify(archive)}});
  let doc=await runtime.rpc('project.load',{path:imported.root});const before=doc.document.scenes.map(s=>s.scene_id);
  doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands:[newSceneCommand()]});
  const added=doc.document.scenes.find(s=>!before.includes(s.scene_id));
  doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands:[...newSceneFoundation(added),{kind:'scene.rename',scene_id:'main',display_name:'Unsaved Main'}]});
  check(doc.dirty,'Fixture has unsaved edits');const original=JSON.stringify(doc);
  projection=await prepareScenePreview(runtime,doc,'main');
  if(!projection.document.document)throw Error('Projection load: '+JSON.stringify(projection.document));
  check(projection.document.document.scenes.length===1&&projection.document.document.scenes[0].display_name==='Unsaved Main','Projection uses current unsaved source, not saved archive source');
  check(JSON.stringify(doc)===original,'Authored document remains unchanged');projection.close();projection=null;
  const {diagnostics}=await import('/src/diagnostics.ts');const workers=diagnostics.snapshot().gauges['worker.instances'];
  host=new PreviewHost(runtime);await host.unlock();let frame=await host.start(doc,'main');check(!!frame.framebuffer,'Emulator starts with disconnected Scene');
  await host.advance(20);await host.pause();await host.resume();await host.stop();
  frame=await host.start(doc,'main','logic');check(!!frame.debugger,'Debugger starts with disconnected Scene');await host.stepDebug('logic');await host.stop();
  check(diagnostics.snapshot().gauges['worker.instances']===workers,'Stop releases isolated preview workers');
  frame=await host.start(doc,added.scene_id);check(!!frame.framebuffer&&frame.scene?.scene_id===added.scene_id,'Blank non-map Scene runs without unrelated imported maps');await host.stop();
  check(!previewSceneIds(doc.document,'main').has(added.scene_id),'Disconnected Scene excluded from execution only');
  const linked=structuredClone(doc.document);linked.scenes.find(s=>s.scene_id==='main').scene_exits=[{scene_exit_id:'to_draft',display_name:'Draft',target_scene:added.scene_id}];
  check(previewSceneIds(linked,'main').has(added.scene_id),'Connected Scene is included even if unfinished');
  const undone=await runtime.rpc('project.undo',{project_revision:doc.project_revision});check(undone.document.scenes.find(s=>s.scene_id==='main').display_name!=='Unsaved Main','Preview did not add authoring undo steps');
  doc=await runtime.rpc('project.redo',{project_revision:undone.project_revision});
  const {createSceneExit}=await import('/src/sceneExits.ts');
  doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands:[createSceneExit(doc,'main',added.scene_id)]});
  let blocked=false;try{await host.start(doc,'main');}catch(e){blocked=true;}check(blocked,'Connected unfinished Scene is validated rather than silently omitted');check(diagnostics.snapshot().gauges['worker.instances']===workers,'Failed start leaves no extra preview worker');
  doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});
  await runtime.rpc('project.save',{project_revision:doc.project_revision});
  const reopened=await runtime.rpc('project.load',{path:imported.root});check(reopened.document.scenes.some(s=>s.scene_id===added.scene_id)&&reopened.document.scenes.find(s=>s.scene_id==='main').display_name==='Unsaved Main','Save/reopen retains disconnected Scene and unsaved edits');
  return checks;
 }finally{await host?.stop();projection?.close();runtime.close();}
})()`);
 console.log(result.map(s=>'PASS '+s).join('\n'));
 }catch(e){console.error(e);failed=true;}finally{w?.destroy();await server?.close();app.exit(failed?1:0);}});
