'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{unzip}=require('../scripts/install-browser-runtime.cjs');
// Public-API reproduction only. Never rewrites or repairs the backend archive.
module.exports=async function(win){
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {BrowserRuntime}=await import('/test-host.mjs');const r=new BrowserRuntime(),fresh=new BrowserRuntime();
  try{
   const hello=await r.initialize();await fresh.initialize();const {root}=await r.transport('project.allocate');let doc=await r.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
   const apply=async commands=>doc=await r.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
   await apply([{kind:'scene.add',display_name:'Previously saved room',scene_schema_version:2}]);const id=doc.document.scenes.find(s=>s.scene_id!=='main').scene_id;
   await r.rpc('project.save',{project_revision:doc.project_revision});const before=await r.transport('project.export',{root});
   await apply([{kind:'scene.delete',scene_id:id}]);await r.rpc('project.save',{project_revision:doc.project_revision});const after=await r.transport('project.export',{root});
   const imported=await fresh.transport('project.import',{data_base64:after.data_base64}),reopened=await fresh.rpc('project.load',{path:imported.root});
   return {api:hello.service_api_version,id,before:before.data_base64,after:after.data_base64,reopenedSceneIds:reopened.document.scenes.map(s=>s.scene_id)};
  }finally{r.close();fresh.close();}
 })()`);
 const before=unzip(Buffer.from(result.before,'base64')),after=unzip(Buffer.from(result.after,'base64')),manifest=JSON.parse(after.get('project.json'));
 const source=[...before].find(([path,bytes])=>path.startsWith('scenes/')&&path.endsWith('.json')&&JSON.parse(bytes).scene_id===result.id)?.[0];assert.ok(source);assert.ok(!result.reopenedSceneIds.includes(result.id));assert.ok(!manifest.scene_sources.includes(source));
 const report={api:result.api,deletedSceneId:result.id,source,manifestExcludesDeletedScene:true,reopenedSceneIds:result.reopenedSceneIds,exportRetainsDeletedSceneFile:after.has(source),retainedBytesUnchanged:after.has(source)&&after.get(source).equals(before.get(source))};
 fs.writeFileSync('dist-test/browser/scene-delete-export.json',JSON.stringify(report,null,2));fs.writeFileSync('dist-test/browser/scene-delete-export.zip',Buffer.from(result.after,'base64'));console.log(JSON.stringify(report,null,2));
};
