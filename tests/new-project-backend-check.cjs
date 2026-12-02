const assert=require('node:assert/strict'), fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {AuthoringSidecar}=require('../dist-electron/authoringSidecar');
const {newProjectParameters}=require('../dist-test/src/projectCreation');
const {buildSceneFlowGraphModel}=require('../dist-test/src/stateGraph');
const {attachMapCommand}=require('../dist-test/src/sceneMapAttachment');
const {firmwareRoot}=require('./backend-paths.cjs');
const b=new AuthoringSidecar(firmwareRoot,()=>{});
const root=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'studio-new-project-')),'New project.peepproj');
(async()=>{try {
  const hello=await b.request('service.hello',{});
  const created=await b.request('project.create',newProjectParameters(root,hello));
  function verify(result){
    const d=result.document;assert.equal(d.project.authoring_mode,'incremental_v1');assert.equal(d.project.entry_scene,'main');
    assert.equal(d.scenes.length,1);const s=d.scenes[0];assert.equal(s.scene_id,'main');assert.equal(s.display_name,'Main');assert.equal(s.schema_version,2);
    assert.deepEqual(s.states,[]);assert.equal(s.entry_state,null);assert.deepEqual(s.objects,[]);assert(!s.machine_logic);
    assert.deepEqual(s.world.entities,[]);assert.equal(s.world.map,null);assert.equal(d.map_assets?.length??0,0);assert.equal(d.assets?.length??0,0);
    const graph=buildSceneFlowGraphModel(d.scenes,d.project.entry_scene,d.project.editor);
    assert.equal(graph.nodes.length,1);assert.equal(graph.packageEntry.targetScene,'main');assert.equal(result.valid,true);
  }
  verify(created);let current=await b.request('project.load',{path:root});verify(current);
  const call=async(operation,params={})=>{const result=await b.request(operation,{project_revision:current.project_revision,...params});if(result.document)current=result;return result;};
  await call('project.apply_commands',{commands:[{kind:'map.create',asset_id:'world',width:8,height:6,tile_width:16,tile_height:16,base_colour:'black'}]});
  await call('project.save');const before=structuredClone(current.document);
  const sceneFile=path.join(root,before.project.scene_sources[0]),savedBytes=fs.readFileSync(sceneFile,'utf8');
  const attach=attachMapCommand(before.scenes[0],before.map_assets[0],hello.authoring_foundation.native_layers);
  await call('project.apply_commands',{commands:[attach]});
  const attached=structuredClone(current.document);
  assert.deepEqual(attached.scenes[0],{...before.scenes[0],world:{...before.scenes[0].world,map:attach.map}});
  assert.deepEqual(attached.map_assets,before.map_assets);assert.deepEqual(attached.project,before.project);
  assert.equal(current.valid,true);assert.equal(current.dirty,true);
  assert.equal(fs.readFileSync(sceneFile,'utf8'),savedBytes,'attachment does not autosave');
  await call('project.undo');assert.deepEqual(current.document,before);
  await call('project.redo');assert.deepEqual(current.document,attached);
  await call('project.save');current=await b.request('project.load',{path:root});assert.deepEqual(current.document,attached);
  assert(!current.document.scenes[0].machine_logic);assert.deepEqual(current.document.scenes[0].objects,[]);assert.deepEqual(current.document.scenes[0].world.entities,[]);
  console.log('Map -> Main: exact Scene-only attachment, inherited black asset, no objects/machines, undo/redo, explicit save/reopen passed.');
  console.log('Public New Project and reopen: one empty Main, egg entry -> Main, no States/machines/maps/objects/assets passed.');
}finally{b.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
