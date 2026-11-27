"use strict";
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist-test/firefox-preview'),profile=path.join(out,'profile');
const ps=(action,args=[])=>{const r=spawnSync('powershell.exe',['-NoProfile','-File',path.join(root,'tests/firefox-isolated.ps1'),'-Action',action,...args],{cwd:root,encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error(r.stderr||r.stdout);return r.stdout.trim();};
(async()=>{
 fs.mkdirSync(profile,{recursive:true});fs.writeFileSync(path.join(profile,'user.js'),'user_pref("media.autoplay.default", 0);\nuser_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("browser.startup.page", 0);\nuser_pref("datareporting.policy.dataSubmissionEnabled", false);\n');
 const {build}=await import('vite');await build({configFile:false,root,publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/'),'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist-test/browser-host',emptyOutDir:true,lib:{entry:path.join(root,'tests/browser-host-entry.ts'),formats:['es'],fileName:()=> 'host.mjs'}}});
 const reports=[],memory=[];let rootPid,timer,deadline,aborted=false,finish;
 const done=new Promise(resolve=>finish=resolve),mode=process.argv.includes('--session')?'editor-session':process.argv.includes('--mixed')?'mixed':process.argv.includes('--editor')?(process.argv.includes('--complex')?'editor-complex':'editor'):process.argv.includes('--raw')?'raw':'host';
 const save=()=>fs.writeFileSync(path.join(out,mode+'-report.json'),JSON.stringify({mode,reports,memory},null,2));
 const script=`import {BrowserRuntime,PreviewHost,placement,model,preparePNG,sheetAsset} from '/test-host.mjs';
 const report=async(value)=>{const response=await fetch('/report',{method:'POST',body:JSON.stringify(value)});const state=await response.json();if(state.abort)throw Error('Memory or time budget reached');};
 try{
  const runtime=new BrowserRuntime();await runtime.initialize();const root=(await runtime.transport('project.allocate')).root;let doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  await apply(placement.createPlacement(doc.document.scenes[0],doc,{tool:'rectangle',start:{x:20,y:20},end:{x:28,y:28}}).commands);const trigger=model.addTrigger(doc.document.scenes[0],'start','BUTTON_A','press');await apply(trigger.commands);await apply([model.connectRoute(doc.document.scenes[0],trigger.id,'start')]);
  if('${mode}'==='mixed'){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,256,256);ctx.fillStyle='black';let seed=37;for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(seed*1664525+1013904223)>>>0;if(seed&0x80000000)ctx.fillRect(x,y,1,1);}
   const png=await preparePNG(new File([await new Promise(r=>canvas.toBlob(r,'image/png'))],'sheet.png'));await runtime.transport('file.write',{root,path:'imports/sheet.png',data_base64:png.data_base64});await apply([{kind:'asset.upsert',asset:sheetAsset('sheet','Sheet','imports/sheet.png',256,256,{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0})}]);await apply(placement.createPlacement(doc.document.scenes[0],doc,{tool:'sprite',start:{x:80,y:40},end:{x:96,y:56},frameId:doc.document.compiled_asset_frames[0].frame_id}).commands);
  }
  let snapshot;const host=new PreviewHost(runtime);if('${mode}'!=='raw'){await host.unlock();await host.start(doc,'main');}else snapshot=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:'main'});
  await report({phase:'started',userAgent:navigator.userAgent});if('${mode}'!=='raw')snapshot=host.snapshot;
  for(let batch=0;batch<('${mode}'==='mixed'?5:50);batch++){for(let i=0;i<200;i++){
   if('${mode}'==='mixed'){doc=await host.applyVisualEdit('project.apply_commands',{project_revision:doc.project_revision,commands:[{kind:'object.set_defaults',scene_id:'main',object_id:'rectangle_1',properties:{x:20+i%2}}]});await host.advance(250);if(i%20===0){await host.stop();doc=await runtime.rpc('project.undo',{project_revision:doc.project_revision});doc=await runtime.rpc('project.redo',{project_revision:doc.project_revision});await host.start(doc,'main');}}
   else if('${mode}'==='host'){const gen=host.capture('BUTTON_A',true);await host.input('BUTTON_A',true,gen);host.capture('BUTTON_A',false);await host.input('BUTTON_A',false,gen);snapshot=await host.advance(250);}
   else {const raw=async(operation,params)=>snapshot=await runtime.rpc(operation,{project_revision:doc.project_revision,preview_revision:snapshot.preview_revision,...params});await raw('project.preview_input',{logical_source:'BUTTON_A',event_kind:'press'});await raw('project.preview_input',{logical_source:'BUTTON_A',event_kind:'release'});await raw('project.preview_advance',{elapsed_ms:250});}
  }await report({phase:'progress',ticks:(batch+1)*200,measurements:globalThis[Symbol.for('peep-studio.diagnostics.v1')].snapshot()});}
  await host.stop();await report({phase:'stopped'});runtime.close();await new Promise(r=>setTimeout(r,2000));await report({phase:'done'});
 }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({phase:'error',error:String(error)})});}`;
 const editorScript=`import {BrowserRuntime,placement,model,fromBase64} from '/test-host.mjs';
 const sleep=ms=>new Promise(r=>setTimeout(r,ms)),diag=()=>globalThis[Symbol.for('peep-studio.diagnostics.v1')].snapshot();
 let stage='startup';const wait=async fn=>{for(let i=0;i<3000;i++){if(fn())return;await sleep(10);}throw Error('Editor condition timeout: '+stage+' zoom='+document.querySelector('[title="Reset to 100%"]')?.textContent+' buttons='+[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).slice(-25).join('|'));};
 const report=async value=>{const response=await fetch('/report',{method:'POST',body:JSON.stringify(value)});if((await response.json()).abort)throw Error('Memory ceiling reached');};
 try{
  await wait(()=>document.querySelector('button[aria-label="New project"]')&&!document.querySelector('button[aria-label="New project"]').disabled);
  let fileBytes;if(['editor-complex','editor-session'].includes('${mode}')){fileBytes=new Uint8Array(await (await fetch('/fixture.zip')).arrayBuffer());}else{
  const runtime=new BrowserRuntime();await runtime.initialize();const root=(await runtime.transport('project.allocate')).root;let doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});const apply=async commands=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  await apply(placement.createPlacement(doc.document.scenes[0],doc,{tool:'rectangle',start:{x:20,y:20},end:{x:28,y:28}}).commands);const trigger=model.addTrigger(doc.document.scenes[0],'start','BUTTON_A','press');await apply(trigger.commands);await apply([model.connectRoute(doc.document.scenes[0],trigger.id,'start')]);await runtime.rpc('project.save',{project_revision:doc.project_revision});const archive=await runtime.transport('project.export',{root});runtime.close();
  fileBytes=fromBase64(archive.data_base64);}
  const transfer=new DataTransfer();transfer.items.add(new File([fileBytes],'memory-exercise.zip'));const input=document.querySelector('input[type=file][accept=".zip"]');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));await wait(()=>document.querySelector('.scene-overview-card'));
  document.querySelector('.scene-overview-card').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));await wait(()=>document.querySelector('button[aria-label="Go to Scene"]'));
  if(['editor-complex','editor-session'].includes('${mode}')){
   stage='expanded-flow';await wait(()=>document.querySelector('.react-flow__node-flow'));[...document.querySelectorAll('button.tree-state')].find(b=>b.textContent.trim()==='Renamed local flow').click();await sleep(200);
   document.querySelector('button[title="Reset to 100%"]')?.click();for(let i=0;i<4;i++){document.querySelector('button[aria-label="Zoom in"]').click();await sleep(100);}await wait(()=>document.querySelector('.flow-internal:not(.flow-overview)'));
  }
  if('${mode}'==='editor-session'){
   const probe=()=>globalThis[Symbol.for('peep-studio.session-probe.v1')].snapshot(),boot=performance.now(),labels=['Logic','Scene','Map','Assets','Scene flow'];let lastSwitch=-1;
   if(!document.querySelector('button[aria-label="Run"]'))document.querySelector('button[aria-label="Show emulator"]').click();await wait(()=>document.querySelector('button[aria-label="Run"]')&&!document.querySelector('button[aria-label="Run"]').disabled);
   await report({phase:'session-start',userAgent:navigator.userAgent,resources:probe(),measurements:diag()});
   for(const phase of ['idle','preview','stopped']){
    if(phase==='preview'){document.querySelector('button[aria-label="Run"]').click();await wait(()=>document.querySelector('button[aria-label="Pause"]'));}
    if(phase==='stopped'){document.querySelector('button[aria-label="Stop"]').click();await wait(()=>document.querySelector('button[aria-label="Run"]'));}
    const start=performance.now();await report({phase:'phase-'+phase,ageMs:performance.now()-boot,resources:probe(),measurements:diag()});
    for(let sample=0;performance.now()-start<720000;sample++){
     const due=performance.now()+10000;await sleep(10000);const timerDelayMs=Math.max(0,performance.now()-due),label=labels[sample%labels.length],before=performance.now(),button=document.querySelector('button[aria-label="'+label+'"]');if(!button)throw Error('Workspace unavailable '+label);button.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const workspaceChangeMs=performance.now()-before;
     await report({phase:'session-sample',state:phase,workspace:label,ageMs:performance.now()-boot,timerDelayMs,workspaceChangeMs,resources:probe(),...(sample%6===0?{measurements:diag()}:{} )});
    }
   }
   await report({phase:'done',ageMs:performance.now()-boot,resources:probe(),measurements:diag()});
  }else{
  stage='start-preview';if(!document.querySelector('button[aria-label="Run"]'))document.querySelector('button[aria-label="Show emulator"]').click();await wait(()=>document.querySelector('button[aria-label="Run"]')&&!document.querySelector('button[aria-label="Run"]').disabled);document.querySelector('button[aria-label="Run"]').click();await wait(()=>document.querySelector('button[aria-label="Pause"]'));await report({phase:'started',userAgent:navigator.userAgent});
  for(let batch=0;batch<('${mode}'==='editor-complex'?10:25);batch++){for(let i=0;i<200;i++){const a=document.querySelector('button[aria-label="Button A"]');a.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));a.dispatchEvent(new KeyboardEvent('keyup',{key:' ',bubbles:true}));await sleep(0);await wait(()=>{const d=diag();return d.totals.waiting===0&&d.totals.executing===0;});}await report({phase:'progress',ticks:(batch+1)*200,measurements:diag()});}
  document.querySelector('button[aria-label="Stop"]').click();await wait(()=>document.querySelector('button[aria-label="Run"]'));await sleep(5000);await report({phase:'stopped',measurements:diag()});await report({phase:'done'});
  }
 }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({phase:'error',error:String(error),measurements:diag()})});}`;
 const server=http.createServer(async(req,res)=>{try{
  if(req.url==='/report'){let body='';for await(const chunk of req){body+=chunk;if(body.length>256*1024)throw Error('report too large');}const value=JSON.parse(body);reports.push(value);if(reports.length>(mode==='editor-session'?260:54))reports.shift();save();console.log('FIREFOX '+value.phase+' '+(value.ticks??value.error??''));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({abort:aborted}));if(['done','error'].includes(value.phase))finish(value);return;}
  if(req.url==='/session-probe.js'){res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(path.join(root,'tests/browser-session-probe.js'),'utf8'));return;}
  if(req.url==='/fixture.zip'){res.setHeader('Content-Type','application/zip');fs.createReadStream(path.join(root,'dist-test/browser/preview-complex-fixture.zip')).pipe(res);return;}
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(mode.startsWith('editor')?fs.readFileSync(path.join(root,'dist-browser/index.html'),'utf8').replace('<head>',mode==='editor-session'?'<head><script src="/session-probe.js"></script>':'<head>').replace('</body>','<script type="module" src="/exercise.mjs"></script></body>'):'<!doctype html><title>Studio Firefox preview soak</title><script type="module" src="/exercise.mjs"></script>');return;}
  if(req.url==='/exercise.mjs'){res.setHeader('Content-Type','text/javascript');res.end(mode.startsWith('editor')?editorScript:script);return;}
  const file=req.url==='/test-host.mjs'?path.join(root,'dist-test/browser-host/host.mjs'):path.resolve(root,req.url.startsWith('/assets/')?'dist-browser':'browser/public','.'+decodeURIComponent(req.url.split('?')[0]));
  const allowed=[path.join(root,'dist-test/browser-host'),path.join(root,'browser/public'),path.join(root,'dist-browser')].some(base=>{const rel=path.relative(base,file);return !rel.startsWith('..')&&!path.isAbsolute(rel);});if(!allowed)throw Error('Unsafe path');
  res.setHeader('Content-Type',file.endsWith('.wasm')?'application/wasm':file.endsWith('.json')?'application/json':file.endsWith('.css')?'text/css':'text/javascript');fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end();}).pipe(res);
 }catch(error){res.statusCode=500;res.end(String(error));}});
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));rootPid=Number(ps('start',['-ProfileDirectory',profile,'-Url','http://127.0.0.1:'+server.address().port+'/']));if(!Number.isInteger(rootPid)||rootPid<1)throw Error('No isolated Firefox process ID');
  const sample=()=>{const processes=JSON.parse(ps('memory',['-RootPid',String(rootPid)]));const total=processes.reduce((n,p)=>n+p.workingSetBytes,0);memory.push({at:Date.now(),processes,total});save();console.log('FIREFOX memory MB '+Math.round(total/1048576));if(total>1536*1048576){aborted=true;finish({phase:'error',error:'Memory ceiling reached'});}};
  sample();timer=setInterval(sample,5000);deadline=setTimeout(()=>{aborted=true;finish({phase:'error',error:'180 second ceiling reached'});},mode==='editor-session'?2400000:180000);
  const result=await done;if(result.phase!=='done')throw Error(result.error);console.log('PASS Firefox '+mode+' preview soak');
 }finally{clearInterval(timer);clearTimeout(deadline);if(rootPid)ps('stop',['-RootPid',String(rootPid)]);server.close();save();}
})().catch(e=>{console.error(e);process.exitCode=1;});
