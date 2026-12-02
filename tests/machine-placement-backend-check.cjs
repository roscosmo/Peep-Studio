const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {AuthoringSidecar}=require('../dist-electron/authoringSidecar');
const {StudioProjectSession}=require('../dist-electron/studioProjectSession');
const {firmwareRoot}=require('./backend-paths.cjs');
const {newProjectParameters}=require('../dist-test/src/projectCreation');
const {createMachineCommands,createMachineStateCommands}=require('../dist-test/src/machineAuthoring');
const {placedMachineLayout}=require('../dist-test/src/logicWorkspace');
const base=path.resolve(__dirname,'../dist-test/machine-placement-projects');fs.mkdirSync(base,{recursive:true});
const root=path.join(fs.mkdtempSync(path.join(base,'case-')),'Test.peepproj');
const b=new AuthoringSidecar(firmwareRoot,()=>{}),s=new StudioProjectSession((op,p)=>b.requestResult(op,p));let r;
async function call(op,p={}) {const out=await s.request(op,{...(r&&op!=='project.load'?{project_revision:r.project_revision}:{}),...p});assert(out.ok,JSON.stringify(out));if(out.result.document)r=out.result;return out.result;}
(async()=>{try {
 const h=await call('service.hello');await call('project.create',newProjectParameters(root,h));
 await call('project.apply_commands',{commands:[
  {kind:'map.create',asset_id:'world',width:4,height:4,tile_width:16,tile_height:16},
  {kind:'scene.map.attach',scene_id:'main',map:{asset_ref:'world',background_layers:[1,2],collision_layer:3,cell_width:16,cell_height:16,occupancy:[],camera:{mode:'manual',position:{x:0,y:0},clamp:true}}},
  {kind:'scene.entity.add',scene_id:'main',entity_id:'player',display_name:'Player',position:{x:2,y:3}}]});
 const before=structuredClone(r.document),scene=r.document.scenes[0],point={x:321,y:456};
 const create=createMachineCommands(scene,r.document,'New machine',point);
 const layout=placedMachineLayout({nodes:{},paths:{}},create.machineId,point);
 await call('project.apply_commands',{commands:create.commands,studio_layout_edit:{scene_id:'main',layout_revision:r.studio_layout_revision,layout}});
 assert.deepEqual(r.studio_layout.scenes.main.nodes[`machine:${create.machineId}`],point);
 assert.deepEqual(r.document.scenes[0].world,before.scenes[0].world);assert.deepEqual(r.document.scenes[0].states,[]);
 const created=structuredClone(r.document);await call('project.undo');assert.deepEqual(r.document,before);
 await call('project.redo');assert.deepEqual(r.document,created);assert.deepEqual(r.studio_layout.scenes.main.nodes[`machine:${create.machineId}`],point);
 const machine=r.document.scenes[0].machine_logic.machines[0];
 await call('project.apply_commands',{commands:[{kind:'scene.machine.set',scene_id:'main',machine:{...machine,display_name:'Player controls'}}]});
 await call('project.undo');assert.equal(r.document.scenes[0].machine_logic.machines[0].display_name,'New machine');await call('project.redo');
 const renamed=structuredClone(r.document);await call('project.save');await call('project.load',{path:root});assert.deepEqual(r.document,renamed);
 assert.deepEqual(r.studio_layout.scenes.main.nodes[`machine:${create.machineId}`],point);
 const first=createMachineStateCommands(r.document.scenes[0],create.machineId,'Idle',{x:400,y:600});
 await call('project.apply_commands',{commands:first.commands});
 await call('project.apply_commands',{commands:[{kind:'state.set_entry',scene_id:'main',state_id:first.stateId}]});
 const connected=structuredClone(r.document);
 await call('project.apply_commands',{commands:[{kind:'state.set_entry',scene_id:'main',state_id:null}]});
 assert.equal(r.document.scenes[0].entry_state,null);
 assert.equal(r.document.scenes[0].states.length,1);
 await call('project.undo');assert.deepEqual(r.document,connected);
 await call('project.apply_commands',{commands:[{kind:'scene.machine.remove',scene_id:'main',machine_id:create.machineId}]});
 assert.equal(r.document.scenes[0].machine_logic?.machines.length??0,0);
 assert.equal(r.document.scenes[0].states.length,0);
 assert.equal(r.document.scenes[0].entry_state,null);
 assert.equal(r.document.project.entry_scene,'main');
 assert.deepEqual(r.document.scenes[0].world,before.scenes[0].world);
 assert.deepEqual(r.document.assets,before.assets);
 const deleted=structuredClone(r.document);
 await call('project.undo');assert.deepEqual(r.document,connected);
 await call('project.redo');assert.deepEqual(r.document,deleted);
 await call('project.save');await call('project.load',{path:root});assert.deepEqual(r.document,deleted);
 console.log('Machine placement, State creation, entry connect/disconnect, machine deletion, preserved object/Egg entry, undo/redo and Save/reopen passed.');
}finally{b.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
