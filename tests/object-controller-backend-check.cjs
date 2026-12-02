const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {AuthoringSidecar}=require('../dist-electron/authoringSidecar');
const {newProjectParameters}=require('../dist-test/src/projectCreation');
const {objectControllerCommand}=require('../dist-test/src/independentObjects');
const {firmwareRoot}=require('./backend-paths.cjs');
const b=new AuthoringSidecar(firmwareRoot,()=>{}),root=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'studio-controller-')),'Test.peepproj');let current;
const scene=()=>current.document.scenes[0];
async function call(op,p={}){const r=await b.request(op,{...(current&&op!=='project.load'?{project_revision:current.project_revision}:{}),...p});if(r.document)current=r;return r;}
(async()=>{try{
 const hello=await call('service.hello');assert(hello.authoring_foundation.commands.includes('scene.entity.set'));
 await call('project.create',newProjectParameters(root,hello));
 await call('project.apply_commands',{commands:[{kind:'scene.entity.add',scene_id:'main',entity_id:'player',display_name:'Player',position:{x:2,y:3}},
 {kind:'scene.machine.set',scene_id:'main',machine:{machine_id:'controls',display_name:'Player controls',states:[],entry_state:null,variable_writes:[],object_writes:[]}}]});
 await call('project.save');const before=structuredClone(current.document),file=path.join(root,current.document.project.scene_sources[0]),disk=fs.readFileSync(file,'utf8');
 await call('project.apply_commands',{commands:[objectControllerCommand(scene(),'player','controls')]});
 const connected=structuredClone(current.document),expected=structuredClone(before);expected.scenes[0].world.entities[0].position_writer='controls';assert.deepEqual(connected,expected);
 assert.equal(fs.readFileSync(file,'utf8'),disk);
 await call('project.undo');assert.deepEqual(current.document,before);await call('project.redo');assert.deepEqual(current.document,connected);
 await call('project.save');await call('project.load',{path:root});assert.deepEqual(current.document,connected);
 await call('project.apply_commands',{commands:[objectControllerCommand(scene(),'player','')]});assert.equal(scene().world.entities[0].position_writer,null);
 assert.deepEqual(scene().machine_logic,connected.scenes[0].machine_logic);
 console.log('Object controller: only position_writer changes; connect/disconnect, undo/redo and explicit Save/reopen passed.');
}finally{b.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
