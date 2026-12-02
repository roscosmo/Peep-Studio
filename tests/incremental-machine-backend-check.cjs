const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {AuthoringSidecar}=require('../dist-electron/authoringSidecar');
const {newProjectParameters}=require('../dist-test/src/projectCreation');
const {createMachineCommands,createMachineStateCommands,canAuthorMachines}=require('../dist-test/src/machineAuthoring');
const {assignUnassignedState}=require('../dist-test/src/IncrementalStateTools');
const {firmwareRoot}=require('./backend-paths.cjs');const b=new AuthoringSidecar(firmwareRoot,()=>{});
let r;const scene=()=>r.document.scenes[0],root=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'studio-machine-')),'Test.peepproj');
async function call(op,p={}){const out=await b.request(op,{...(r&&op!=='project.load'?{project_revision:r.project_revision}:{}),...p});if(out.document)r=out;return out;}
const edit=commands=>call('project.apply_commands',{commands});
(async()=>{try{const h=await call('service.hello');await call('project.create',newProjectParameters(root,h));assert(canAuthorMachines(h,r.scene_capabilities.main),'machine palette is available in an empty incremental Scene');
 await edit([{kind:'state.add',scene_id:'main',state:{state_id:'free',display_name:'Free',object_overrides:[]}},{kind:'state.set_entry',scene_id:'main',state_id:'free'},
 {kind:'scene.entity.add',scene_id:'main',entity_id:'player',display_name:'Player',position:{x:0,y:0}}]);
 const before=structuredClone(r.document),created=createMachineCommands(scene(),r.document,'Player controls',{x:0,y:0});await edit(created.commands);
 assert.deepEqual(scene().states,before.scenes[0].states);assert.deepEqual(scene().world,before.scenes[0].world);assert.equal(scene().entry_state,'free');
 await edit([assignUnassignedState(scene(),'free',created.machineId)]);
 const next=createMachineStateCommands(scene(),created.machineId,'Playing',{x:0,y:0});await edit(next.commands);
 let machine=scene().machine_logic.machines[0];await edit([{kind:'scene.machine.set',scene_id:'main',machine:{...machine,entry_state:next.stateId}}]);
 machine=scene().machine_logic.machines[0];await edit([{kind:'scene.machine.set',scene_id:'main',machine:{...machine,entry_state:null}}]);
 const connected=structuredClone(r.document);await call('project.undo');assert.equal(scene().machine_logic.machines[0].entry_state,next.stateId);await call('project.redo');assert.deepEqual(r.document,connected);
 await call('project.save');await call('project.load',{path:root});assert.deepEqual(r.document,connected);
 await edit([{kind:'scene.machine.remove',scene_id:'main',machine_id:created.machineId}]);assert.deepEqual(scene().world,before.scenes[0].world);assert.equal(scene().states.length,0);
 await call('project.undo');assert.deepEqual(r.document,connected);
 console.log('Incremental machines: create with existing object/free State, explicit assignment/addition, entry connect/disconnect, remove, undo/redo and Save/reopen passed.');
}finally{b.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
