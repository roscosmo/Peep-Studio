const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const source=process.argv[2];if(!source)throw Error('Provide a project ZIP to verify read-only.');
const input=fs.readFileSync(source),hash=crypto.createHash('sha256').update(input).digest('hex');
app.setPath('userData',path.resolve('dist-test/flow-endpoint-project/profile'));app.setPath('crashDumps',path.resolve('dist-test/flow-endpoint-project/crashes'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{let server;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.resolve('dist-test/flow-endpoint-project/vite'),server:{host:'127.0.0.1',port:0,strictPort:false,open:false}});await server.listen();
 const w=new BrowserWindow({show:false,webPreferences:{partition:'flow-endpoint-project',backgroundThrottling:false}});w.webContents.on('console-message',(_e,_l,m)=>{if(m.startsWith('Original build:')||m.startsWith('Cleaned'))console.log(m);});await w.loadURL(server.resolvedUrls.local[0]);
 const result=await w.webContents.executeJavaScript('('+exercise.toString()+')('+JSON.stringify(input.toString('base64'))+')');
 if(crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex')!==hash)throw Error('Source ZIP changed');
 console.log(JSON.stringify({...result,sourceUnchanged:true}));w.destroy();await server.close();app.exit(0);
}catch(e){console.error(e);await server?.close();app.exit(1);}});
async function exercise(base64){
 const {BrowserRuntime,fromBase64,toBase64}=await import('/src/runtime.ts');const {openArchive}=await import('/src/projectArchive.ts');const {repairDisconnectedFlowOutputs}=await import('/src/flowAuthoring.ts');
 const runtime=new BrowserRuntime();await runtime.initialize();const archive=await openArchive(fromBase64(base64));const imported=await runtime.transport('project.import',{data_base64:toBase64(archive.archive)});
 let d=await runtime.rpc('project.load',{path:imported.root});const before=JSON.stringify(d.document);let failed=false;
 try{await runtime.rpc('project.build_package',{project_revision:d.project_revision});}catch(e){failed=String(e).includes('FLOW_CALL_INVALID');console.log('Original build:',String(e));if(!failed)throw e;}
 if(!failed)throw Error('Expected reported build error before cleanup');
 const commands=d.document.scenes.flatMap(repairDisconnectedFlowOutputs);if(!commands.length)throw Error('No cleanup found');
 d=await runtime.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
 const {editableFlowEnds}=await import('/src/flowEnds.ts');
 const expected=JSON.parse(before);let removed=0;
 for(const scene of expected.scenes)for(const b of scene.machine_logic.instance_behaviors?.behaviors??[])for(const route of b.machine_logic.routes){
  if(b.behavior_id==='behavior_1'&&route.route_id==='response_3'){const count=route.response.nodes.length;route.response.nodes=route.response.nodes.filter(n=>!(n.node_id==='end'&&n.kind==='return'&&Object.keys(n).length===2));removed+=count-route.response.nodes.length;}
 }
 const authored=structuredClone(d.document);
 for(const scene of authored.scenes)for(const b of scene.machine_logic.instance_behaviors?.behaviors??[]){
  for(const f of b.machine_logic.flowcharts??[]){const marker=f.layout?.disconnectedFinish;if(!marker)continue;
   const decoded=editableFlowEnds(f);delete decoded.layout.disconnectedFinish;if(!Object.keys(decoded.layout).length)delete decoded.layout;
   Object.keys(f).forEach(k=>delete f[k]);Object.assign(f,decoded);
   for(const route of b.machine_logic.routes)for(const call of route.response?.nodes??[]){if(call.kind!=='call'||call.flowchart_ref!==f.flowchart_id)continue;const end=call.continuations[marker.output];delete call.continuations[marker.output];route.response.nodes=route.response.nodes.filter(n=>n.node_id!==end);}
  }
 }
 if(removed!==1||JSON.stringify(expected)!==JSON.stringify(authored))throw Error('Cleanup changed authored wiring or actions');
 console.log('Cleaned source verified');const after=JSON.stringify(d.document),built=await runtime.rpc('project.build_package',{project_revision:d.project_revision});
 d=await runtime.rpc('project.undo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==before)throw Error('Undo did not restore original');
 d=await runtime.rpc('project.redo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==after)throw Error('Redo changed source');
 await runtime.rpc('project.save',{project_revision:d.project_revision});const saved=await runtime.transport('project.export',{root:imported.root});runtime.close();
 const fresh=new BrowserRuntime();await fresh.initialize();const reopened=await fresh.transport('project.import',{data_base64:saved.data_base64});d=await fresh.rpc('project.load',{path:reopened.root});
 if(JSON.stringify(d.document)!==after)throw Error('Save/reopen changed source');if(d.document.scenes.flatMap(repairDisconnectedFlowOutputs).length)throw Error('Cleanup repeated on reopen');
 const second=await fresh.rpc('project.build_package',{project_revision:d.project_revision});if(second.package.sha256!==built.package.sha256)throw Error('Reopened build differs');fresh.close();
 return {passed:true,removedEndpoints:removed,undoRedo:true,saveReopen:true,buildSha256:built.package.sha256};
}
