const {test}=require('node:test');
const assert=require('node:assert/strict');
const a=require('../dist-test/browser-model/flowActions.js');
const {removeFlowNode}=require('../dist-test/browser-model/flowGraph.js');
function fixture(){
 const def={flowchart_id:'f',parameters:[],outputs:[{output_id:'out'}],root:'first',nodes:[{node_id:'first',kind:'actions',actions:[],next:'second'},{node_id:'second',kind:'actions',actions:[],next:'end'},{node_id:'end',kind:'return',output_ref:'out'}]};
 const scene={scene_id:'main',objects:[{object_id:'sprite',display_name:'Sprite'},{object_id:'other',display_name:'Other'}],states:[],machine_logic:{flowcharts:[def],events:[],machines:[{machine_id:'main',display_name:'Main',object_writes:[],variable_writes:[]}],routes:[{route_id:'r',machine_ref:'main',response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'f',arguments:{},continuations:{out:'done'}},{node_id:'done',kind:'return',target_state:'original'}]}}]}};
 const doc={document:{project:{package_variables:[]},scenes:[scene]}};
 const edit=(id,value)=>{const commands=a.setFlowAction(doc,scene,scene.machine_logic.flowcharts[0],id,0,value);scene.machine_logic=commands.filter(c=>c.kind==='scene.machines.set').at(-1).machine_logic;return scene.machine_logic.flowcharts[0];};
 return {def,scene,doc,edit};
}
test('unfinished actions stay saved metadata and do not invent executable references',()=>{
 const f=fixture(),wiring=JSON.stringify(f.scene.machine_logic.routes[0].response);
 const def=f.edit('first',{kind:'play_sfx'});
 assert.deepEqual(def.nodes[0].actions,[]);assert.equal(def.layout.actionDrafts.first[0].kind,'play_sfx');
 assert.equal(JSON.stringify(f.scene.machine_logic.routes[0].response),wiring);
 assert.equal(a.flowActions(JSON.parse(JSON.stringify(def)),'first')[0].kind,'play_sfx');
 const complete=f.edit('first',{kind:'play_sfx',cue_ref:'beep'});
 assert.equal(complete.nodes[0].actions[0].cue_ref,'beep');assert.equal(complete.layout.actionDrafts.first,undefined);
 assert.equal(complete.nodes[0].next,'second');
});
test('same target reuses a binding and editing it does not retarget other actions',()=>{
 const f=fixture();f.edit('first',{kind:'object.move_by',object_ref:'sprite',dx:1,dy:0});
 let def=f.edit('second',{kind:'object.move_by',object_ref:'sprite',dx:2,dy:0});assert.equal(def.parameters.length,1);
 def=f.edit('first',{kind:'object.move_by',object_ref:'other',dx:1,dy:0});assert.equal(def.parameters.length,2);
 assert.equal(a.resolveFlowAction(def.nodes[1].actions[0],def,f.scene).object_ref,'sprite');
 assert.equal(a.resolveFlowAction(def.nodes[0].actions[0],def,f.scene).object_ref,'other');
 assert.equal(f.scene.machine_logic.routes[0].response.nodes[1].target_state,'original');
 const removed=removeFlowNode(def,'first');assert.equal(removed.root,'second');assert.equal(removed.parameters.length,1);
 assert.equal(a.resolveFlowAction(removed.nodes[0].actions[0],removed,f.scene).object_ref,'sprite');
});
test('real missing artwork references remain authored for diagnostics',()=>{
 const f=fixture(),def=f.edit('first',{kind:'object.move_by',object_ref:'deleted_sprite',dx:1,dy:0});
 assert.equal(def.nodes[0].actions.length,1);assert.equal(a.resolveFlowAction(def.nodes[0].actions[0],def).object_ref,'deleted_sprite');
});
test('unsupported lifecycle and received-value actions are not offered inside callables',()=>{
 const f=fixture(),kinds=a.availableFlowActions(f.scene,f.def).map(x=>x[0]);
 for(const kind of ['input.apply','menu.open','movement.start','projectile.launch','exit_to_shell'])assert.ok(!kinds.includes(kind));
 assert.ok(kinds.includes('play_sfx'));assert.ok(kinds.includes('object.play_clip'));assert.ok(kinds.includes('set_variable'));
});
