
const {test}=require('node:test'),assert=require('node:assert/strict');
const {withActionDrafts,extractActionDrafts}=require('../dist-test/browser-model/actionDrafts.js');
const {readLayout,emptyLayout,EditHistory}=require('../dist-test/browser-model/layout.js');
const visual=require('../dist-test/browser-model/visualAuthoring.js');
function fixture(){
 return {scene_id:'main',objects:[{object_id:'sprite',display_name:'Sprite'}],machine_logic:{machines:[{machine_id:'main',object_writes:[]}],routes:[{route_id:'r',machine_ref:'main',response:{root:'actions',nodes:[{node_id:'actions',kind:'actions',actions:[{kind:'object.move_by',object_ref:'sprite',dx:1,dy:0},{kind:'object.move_by',object_ref:'missing_real_object',dx:2,dy:0}],next:'end'},{node_id:'end',kind:'return'}]}}]}};
}
test('draft insertion preserves action order and broken real references in executable source',()=>{
 const s=fixture(),created=visual.addMoveAction(s,'r',1);
 const extracted=extractActionDrafts(s,created.commands,emptyLayout()),route=extracted.commands[0].route;
 assert.deepEqual(route.response.nodes[0].actions,s.machine_logic.routes[0].response.nodes[0].actions);
 const raw={...s,machine_logic:{...s.machine_logic,routes:[route]}};
 const display=withActionDrafts(raw,readLayout(extracted.layout)),actions=visual.moveActions(display.machine_logic.routes[0]);
 assert.equal(actions.length,3);assert.equal(actions[1].action.kind,'studio.unconfigured');
 assert.equal(actions[2].action.object_ref,'missing_real_object');
 const history=new EditHistory();history.reset(emptyLayout());history.record('backend',extracted.layout);
 history.finish('undo');assert.deepEqual(history.layout,emptyLayout());history.finish('redo');assert.deepEqual(history.layout,extracted.layout);
});
test('partial action stays a draft; valid configuration promotes it, then broken target remains executable and diagnosable',()=>{
 const s=fixture(),created=visual.addMoveAction(s,'r',1);
 s.machine_logic.routes=[created.commands[0].route];
 let changed=visual.updateMoveAction(s,'r',created.id,created.index,{kind:'object.move_by',dx:3,dy:0});
 assert.equal(changed[0].route.response.nodes[0].actions[1]._studioDraft,true);
 changed=visual.updateMoveAction(s,'r',created.id,created.index,{kind:'object.move_by',object_ref:'sprite',dx:3,dy:0});
 s.machine_logic.routes=[changed.at(-1).route];
 assert.equal(visual.moveActions(s.machine_logic.routes[0])[1].action._studioDraft,undefined);
 s.objects=[];
 const extracted=extractActionDrafts(s,[{kind:'scene.response.set',route:s.machine_logic.routes[0]}],emptyLayout());
 assert.equal(extracted.commands[0].route.response.nodes[0].actions[1].object_ref,'sprite');
});
test('reordering a draft around configured actions preserves all slots and execution order',()=>{
 const s=fixture(),created=visual.addMoveAction(s,'r',1);s.machine_logic.routes=[created.commands[0].route];
 const moved=visual.reorderAction(s,'r',created.id,created.index,1),extracted=extractActionDrafts(s,moved.commands,emptyLayout());
 const raw={...s,machine_logic:{...s.machine_logic,routes:[extracted.commands[0].route]}};
 const actions=visual.moveActions(withActionDrafts(raw,extracted.layout).machine_logic.routes[0]);
 assert.equal(actions[2].action._studioDraft,true);
 assert.deepEqual(actions.slice(0,2).map(a=>a.action.object_ref),['sprite','missing_real_object']);
});
