'use strict';
// Public packaged-worker capability probe. Uses only a disposable allocated project.
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function(win){
 if(require('../browser/runtime-release.json').api>=157)return require('./browser-api157-check.cjs')(win);
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const hello=await testRpc('service.hello',{});
  const allocated=await testSend({kind:'transport',request:{operation:'project.allocate'}});
  const created=await testRpc('project.create',{path:allocated.root,execution_semantics:'terminal_order_v1'});
  const added=await testRpc('project.apply_commands',{project_revision:created.project_revision,commands:[{kind:'scene.add',display_name:'Deletion probe',scene_schema_version:2}]});
  const scene=added.document.scenes.find(s=>s.scene_id!=='main'),refusals=[];
  for(const kind of ['scene.delete','scene.remove']){
   try{await testRpc('project.apply_commands',{project_revision:added.project_revision,commands:[{kind,scene_id:scene.scene_id}]});refusals.push({kind,accepted:true});}
   catch(cause){let error;try{error=JSON.parse(cause.message);}catch{error={message:cause.message};}refusals.push({kind,error});}
  }
  const unchanged=await testRpc('project.apply_commands',{project_revision:added.project_revision,commands:[{kind:'scene.rename',scene_id:scene.scene_id,display_name:scene.display_name}]});
  return {api:hello.service_api_version,scene_commands:hello.state_scene_graph?.scene_commands,scene_creation:hello.scene_creation,refusals,sourceUnchanged:JSON.stringify(added.document)===JSON.stringify(unchanged.document)};
 })()`);
 fs.writeFileSync('dist-test/browser/scene-delete-probe.json',JSON.stringify(result,null,2));
 assert.ok(result.refusals.every(r=>r.error),'A deletion command was accepted: inspect and implement the published capability.');
 assert.ok(result.refusals.every(r=>r.error.code==='COMMAND_EXECUTION_MODEL_MISMATCH'));
 assert.ok(result.sourceUnchanged,'Rejected deletion changed the source.');
 console.log(JSON.stringify(result,null,2));
};
