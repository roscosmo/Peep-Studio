const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {AuthoringSidecar}=require('../dist-electron/authoringSidecar');
const {StudioProjectSession}=require('../dist-electron/studioProjectSession');
const {newProjectParameters}=require('../dist-test/src/projectCreation');
const {hierarchyMapAttachment,unattachedMaps,mapSceneIds}=require('../dist-test/src/mapHierarchy');
const {firmwareRoot}=require('./backend-paths.cjs');
const backend=new AuthoringSidecar(firmwareRoot,()=>{});
const session=new StudioProjectSession((op,p)=>backend.requestResult(op,p));
const root=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'studio-map-hierarchy-')),'Hierarchy.peepproj');
let current;
async function call(op,params={}){
  const response=await session.request(op,{...(current&&op!=='project.load'?{project_revision:current.project_revision}:{}),
    ...(current&&op.startsWith('studio.')?{layout_revision:current.studio_layout_revision}:{}),...params});
  assert(response.ok,JSON.stringify(response));if(response.result.document)current=response.result;return response.result;
}
function files(dir){return Object.fromEntries(fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()
  ?Object.entries(files(path.join(dir,e.name))).map(([name,bytes])=>[e.name+'/'+name,bytes])
  :[[e.name,fs.readFileSync(path.join(dir,e.name)).toString('base64')]]));}
(async()=>{try{
  const hello=await call('service.hello');
  assert(hello.authoring_foundation.commands.includes('scene.map.attach'));assert(hello.authoring_foundation.commands.includes('scene.map.detach'));
  await call('project.create',newProjectParameters(root,hello));
  await call('project.apply_commands',{commands:[{kind:'scene.add',display_name:'Second room',scene_schema_version:2}]});
  const second=current.document.scenes.find(s=>s.scene_id!=='main').scene_id;
  for(const name of ['Dungeon','Basement'])await call('studio.map.create',{name,dimensions:{width:4,height:4,tileWidth:16,tileHeight:16}});
  await call('project.save');
  const baseline=structuredClone(current.document),savedDisk=files(root),names=structuredClone(current.studio_layout.mapNames);
  assert.deepEqual(unattachedMaps(current.document).map(m=>m.asset_id),['map_1','map_2']);
  async function attach(scene,id){const command=hierarchyMapAttachment(current.document,scene,id,hello.authoring_foundation.native_layers,names,()=>true);await call('project.apply_commands',{commands:[command]});}
  await attach('main','map_1');
  assert.deepEqual(mapSceneIds(current.document,'map_1'),['main']);
  await call('project.undo');assert.deepEqual(current.document,baseline);
  await call('project.redo');await attach(second,'map_1');
  assert.deepEqual(new Set(mapSceneIds(current.document,'map_1')),new Set(['main',second]));
  assert.deepEqual(unattachedMaps(current.document).map(m=>m.asset_id),['map_2']);
  const shared=structuredClone(current.document),revision=current.project_revision;
  assert.equal(hierarchyMapAttachment(current.document,'main','map_2',hello.authoring_foundation.native_layers,names,()=>false),null);
  assert.equal(current.project_revision,revision);assert.deepEqual(current.document,shared);
  await attach('main','map_2');
  assert.equal(current.document.scenes.find(s=>s.scene_id===second).world.map.asset_ref,'map_1');
  await call('project.undo');assert.deepEqual(current.document,shared);
  await call('project.redo');
  const replaced=structuredClone(current.document);
  await call('project.apply_commands',{commands:[{kind:'scene.map.detach',scene_id:'main'}]});
  assert.equal(current.document.scenes.find(s=>s.scene_id==='main').world.map,null);
  assert.deepEqual(unattachedMaps(current.document).map(m=>m.asset_id),['map_2']);
  assert.deepEqual(current.document.map_assets,baseline.map_assets);
  assert.deepEqual(current.studio_layout.mapNames,names);
  await call('project.undo');assert.deepEqual(current.document,replaced);
  await call('project.redo');
  assert.deepEqual(files(root),savedDisk,'attachment edits never autosave');
  for(const s of current.document.scenes){
    const before=baseline.scenes.find(b=>b.scene_id===s.scene_id);
    assert.deepEqual({...s,world:{...s.world,map:null}},before,'only each Scene map reference may change');
    assert.deepEqual(s.objects,[]);assert.deepEqual(s.world.entities,[]);assert(!s.machine_logic);
  }
  const final=structuredClone(current.document);await call('project.save');await call('project.load',{path:root});
  assert.deepEqual(current.document,final);assert.deepEqual(current.studio_layout.mapNames,names);
  assert.deepEqual(unattachedMaps(current.document).map(m=>m.asset_id),['map_2']);assert.deepEqual(mapSceneIds(current.document,'map_1'),[second]);
  console.log('Public hierarchy workflow: attach, shared Scene references, replacement cancellation, detach, undo/redo, manual Save/reopen and unchanged assets/objects/logic passed.');
}finally{backend.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
