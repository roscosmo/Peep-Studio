'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const w=require('../dist-test/browser-model/logicWorkspace.js'),m=require('../dist-test/browser-model/model.js'),f=require('../dist-test/browser-model/flowAuthoring.js'),g=require('../dist-test/browser-model/goToWorkspace.js');
const state=id=>({state_id:id,display_name:id,object_overrides:[]});
const scene=()=>({scene_id:'main',display_name:'Main',objects:[],states:[state('start')],input_actions:[],machine_logic:{model:'scene_machines_v1',seed:1,machines:[{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}],routes:[],events:[],input_receivers:{},timer_receivers:{}}});
const route=(id,from,to)=>({route_id:id,machine_ref:'main',event_ref:'event',from_states:[from],response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:to}]}});
test('loaded unconnected membership is preserved; a moved rectangle is not an attachment',()=>{
 const s=scene();s.states.push(state('old'));s.machine_logic.machines[0].states.push('old');
 const p=w.planWorkspaceEdit(s,undefined,[]);assert.deepEqual(p.commands,[]);assert.deepEqual(p.scene.machine_logic.machines[0].states,['start','old']);
 const staged=w.planWorkspaceEdit(s,p.workspace,[{kind:'state.add',state:state('draft')}]);assert.equal(staged.commands.length,0);assert.equal(staged.owners.draft,undefined);
});
test('detached groups cannot merge two machines or acquire ownership through their own cycles',()=>{
 const s=scene();s.states.push(state('other'),state('draft'));s.machine_logic.machines.push({machine_id:'other',display_name:'Other',states:['other'],entry_state:'other',variable_writes:[],object_writes:[]});s.machine_logic.routes=[route('join','start','draft'),route('conflict','other','draft')];
 assert.throws(()=>w.stateAttachments(s),/different machines/);s.machine_logic.routes=[route('cycle','draft','draft')];assert.equal(w.stateAttachments(s).draft,undefined);
});
test('unreachable old response terminals do not retain attachment',()=>{
 const s=scene();s.states.push(state('next'));const r=route('wire','start','next');r.response.root='unconnected';s.machine_logic.routes=[r];assert.equal(w.stateAttachments(s).next,undefined);
});
test('new embedded flows remain editor drafts until used by attached logic',()=>{
 const s=scene(),placed=f.placeFlow({},s),p=w.planWorkspaceEdit(s,undefined,placed.commands);assert.deepEqual(p.commands,[]);assert.equal(p.workspace.flows.length,1);assert.equal(p.scene.machine_logic.flowcharts[0].flowchart_id,placed.id);
 const draftScene=w.workspaceScene(s,p.workspace),added=m.addTrigger(draftScene,'start','BUTTON_A','press'),graph=added.commands.at(-1).machine_logic,withTrigger={...draftScene,machine_logic:graph};
 const attached=w.planWorkspaceEdit(s,p.workspace,[...added.commands,...f.attachFlow(withTrigger,placed.id,placed.definition,added.id)]);assert.equal(attached.workspace.flows.length,0);assert.ok(attached.commands.some(c=>c.kind==='scene.machines.set'&&c.machine_logic.flowcharts[0].flowchart_id===placed.id));
});
test('shared Go to Scene has no invented single machine owner',()=>{
 const s=scene();s.machine_logic.routes=[route('a','start','start'),{...route('b','other','other'),machine_ref:'other'}];for(const r of s.machine_logic.routes)r.response.nodes=[{node_id:'end',kind:'return',scene_exit_ref:'leave',target_scene:'garden'}];assert.deepEqual(g.exitMachines(s,'leave'),['main','other']);
});
test('staged data reader rejects duplicate and invalid identities without mutating input',()=>{
 const data={states:[state('a'),state('a')],routes:[],inputs:[],managed:[]};assert.throws(()=>w.readLogicWorkspace(data),/Duplicate/);assert.equal(data.states.length,2);assert.throws(()=>w.readLogicWorkspace({states:[],routes:[],inputs:[],managed:['__proto__']}),/Invalid/);
});
test('Any State routes and already unresolved compatibility routes are never silently staged',()=>{
 const s=scene();s.states.push(state('next'));s.machine_logic.machines[0].states.push('next');s.machine_logic.routes=[{...route('any','start','next'),from_states:[],trigger_scope:'any'},route('unresolved','missing_state','start')];
 assert.deepEqual(w.planWorkspaceEdit(s,undefined,[]).commands,[]);assert.equal(w.stateAttachments(s).next,'main');
});
test('detaching two Scene endings clears both orphan references without overwriting the first edit',()=>{
 const s=scene();s.scene_exits=[{scene_exit_id:'a',display_name:'A',target_scene:'garden'},{scene_exit_id:'b',display_name:'B',target_scene:'garden'}];s.machine_logic.routes=[{...route('r','start','start'),response:{root:'choice',nodes:[{node_id:'choice',kind:'decision',when_true:{next:'a'},when_false:{next:'b'}},{node_id:'a',kind:'return',scene_exit_ref:'a',target_scene:'garden'},{node_id:'b',kind:'return',scene_exit_ref:'b',target_scene:'garden'}]}}];
 const after=structuredClone(s);after.machine_logic.routes[0].response.root='unconnected';const result=g.stageDetachedGoTos(s,after,{version:1,scenes:{}});assert.equal(result.commands.length,3);assert.equal(result.commands[0].kind,'scene.response.set');assert.ok(result.commands[0].route.response.nodes.every(n=>!n.scene_exit_ref));assert.equal(s.machine_logic.routes[0].response.nodes[1].scene_exit_ref,'a');
});
