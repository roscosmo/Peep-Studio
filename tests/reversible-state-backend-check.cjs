const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { AuthoringSidecar } = require('../dist-electron/authoringSidecar');
const { newProjectParameters } = require('../dist-test/src/projectCreation');
const { firmwareRoot } = require('./backend-paths.cjs');
const testArea = path.resolve(__dirname, '../dist-test/api117-projects');
fs.mkdirSync(testArea, { recursive: true });
const root = path.join(fs.mkdtempSync(path.join(testArea, 'state-')), 'Test.peepproj');
const b = new AuthoringSidecar(firmwareRoot, () => {});
let r;
const scene = () => r.document.scenes[0];
async function call(op, params = {}) {
  const out = await b.request(op, { ...(r && op !== 'project.load' ? {project_revision:r.project_revision} : {}), ...params });
  if (out.document) r = out;
  return out;
}
const edit = commands => call('project.apply_commands', {commands});
const command = (kind, fields) => ({kind,scene_id:'main',...fields});
(async()=>{try {
  const hello = await call('service.hello');
  assert(hello.authoring_foundation.state_editing.nullable_scene_entry);
  await call('project.create', newProjectParameters(root,hello));
  await edit([{kind:'map.create',asset_id:'world',width:4,height:4,tile_width:16,tile_height:16},
    command('scene.map.attach',{map:{asset_ref:'world',background_layers:[1,2],collision_layer:3,cell_width:16,cell_height:16,occupancy:[],camera:{mode:'manual',position:{x:0,y:0},clamp:true}}}),
    command('scene.entity.add',{entity_id:'player',display_name:'Player',position:{x:1,y:1}})]);
  const empty = structuredClone(r.document);
  await edit([command('state.add',{state:{state_id:'idle',display_name:'Idle',object_overrides:[]}}),command('state.set_entry',{state_id:'idle'})]);
  const connected = structuredClone(r.document);
  await edit([command('state.set_entry',{state_id:null})]);
  assert.deepEqual(r.document,{...connected,scenes:[{...connected.scenes[0],entry_state:null}]});
  await call('project.undo');assert.deepEqual(r.document,connected);
  await call('project.redo');assert.equal(scene().entry_state,null);
  await edit([command('state.set_entry',{state_id:'idle'})]);
  await call('project.save');
  const sceneFile=path.join(root,r.document.project.scene_sources[0]), disk=fs.readFileSync(sceneFile,'utf8');
  await edit([command('state.delete',{state_id:'idle'})]);
  assert.deepEqual(r.document,empty);assert(r.valid);assert.equal(fs.readFileSync(sceneFile,'utf8'),disk);
  await call('project.undo');assert.deepEqual(r.document,connected);
  await call('project.redo');assert.deepEqual(r.document,empty);
  await call('project.save');await call('project.load',{path:root});assert.deepEqual(r.document,empty);
  await edit([command('state.add',{state:{state_id:'idle',display_name:'Idle',object_overrides:[]}}),command('state.set_entry',{state_id:'idle'}),
    command('scene.machine.set',{machine:{machine_id:'control',display_name:'Control',states:['idle'],entry_state:'idle',variable_writes:[],object_writes:[]}})]);
  const graph=structuredClone(scene().machine_logic);
  graph.events=[{event_id:'tick',display_name:'Tick'}];
  graph.routes=[{route_id:'tick',machine_ref:'control',event_ref:'tick',from_states:['idle'],response:{root:'return',nodes:[{node_id:'return',kind:'return'}]}}];
  await edit([command('scene.machines.set',{machine_logic:graph})]);
  await edit([command('state.set_entry',{state_id:null})]);
  assert.equal(scene().machine_logic.machines[0].entry_state,'idle');
  await edit([command('state.delete',{state_id:'idle'})]);
  assert.deepEqual(scene().machine_logic.machines[0].states,[]);assert.equal(scene().machine_logic.machines[0].entry_state,null);
  assert.deepEqual(scene().machine_logic.routes,graph.routes);
  assert(r.execution_issues.some(i=>i.code==='AUTHORING_STATE_UNRESOLVED'));
  console.log('Unresolved reference paths:',r.execution_issues.filter(i=>i.code==='AUTHORING_STATE_UNRESOLVED').map(i=>i.path));
  assert.deepEqual(scene().world,empty.scenes[0].world);assert.equal(r.document.project.entry_scene,'main');
  await call('project.save');const final=structuredClone(r.document);await call('project.load',{path:root});assert.deepEqual(r.document,final);
  console.log('API117 passed: disconnect/reconnect, last-State deletion, unchanged world/egg entry, undo/redo, explicit Save/reopen, retained routes and unresolved diagnostics.');
}finally{b.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
