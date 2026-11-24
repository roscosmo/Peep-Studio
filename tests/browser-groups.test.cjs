const {test}=require('node:test');const assert=require('node:assert/strict');
const {projectGroupActions,serializeGroupActions,groupInputs,duplicateEnemy}=require('../dist-test/browser-model/gameplayGroups');
const {withActionDrafts,extractActionDrafts}=require('../dist-test/browser-model/actionDrafts');
const {moveActions}=require('../dist-test/browser-model/visualAuthoring');
const scene=()=>({scene_id:'main',objects:[],states:[],machine_logic:{machines:[],routes:[{route_id:'r',machine_ref:'m',event_ref:'a',from_states:[],response:{root:'g',nodes:[{node_id:'g',kind:'group',group_ref:'enemies',next:'end'},{node_id:'end',kind:'return'}]}}]}});
test('ordered group round-trips through ordinary action presentation without changing identity or continuation',()=>{
 const source=scene(),view=withActionDrafts(source,{scenes:{}});assert.equal(moveActions(view.machine_logic.routes[0])[0].action.kind,'studio.group');
 const result=extractActionDrafts(source,[{kind:'scene.response.set',route:view.machine_logic.routes[0]}],{scenes:{}});
 assert.deepEqual(result.commands[0].route,source.machine_logic.routes[0]);assert.equal(source.machine_logic.routes[0].response.nodes[0].kind,'group');
});
test('mixed queued sends and group dispatch preserve exact authored order',()=>{
 const s=scene(),r=s.machine_logic.routes[0];r.response.nodes[0]={node_id:'g',kind:'actions',actions:[{kind:'send_event',event_ref:'damage'},{kind:'studio.group',group_ref:'enemies'},{kind:'send_event',event_ref:'done'}],next:'end'};
 const c=serializeGroupActions([{kind:'scene.response.set',route:r}])[0].route.response;
 let id=c.root,order=[];while(id!=='end'){const n=c.nodes.find(n=>n.node_id===id);order.push(n.kind==='group'?'enemies':n.actions[0].event_ref);id=n.next;}assert.deepEqual(order,['damage','enemies','done']);
});
test('unconfigured group stays in saved draft while broken real references remain diagnosable',()=>{
 const s=scene(),v=projectGroupActions(s);v.machine_logic.routes[0].response.nodes[0].actions.push({kind:'studio.group',group_ref:'choose_group',_studioDraft:true});
 const result=extractActionDrafts(s,[{kind:'scene.response.set',route:v.machine_logic.routes[0]}],{scenes:{}});
 assert.equal(result.commands[0].route.response.nodes[0].group_ref,'enemies');assert.equal(Object.values(result.layout.scenes.main.actionDrafts)[0][0].action.group_ref,'choose_group');
});
test('group inputs intersect actual input identities; duplication explicitly disables copied sends',()=>{
 const s=scene();s.machine_logic.instance_behaviors={version:3,behaviors:[{behavior_id:'patrol',interface:{inputs:['turn']},machine_logic:{events:[{event_id:'turn',display_name:'Take turn'}]}}],instances:[{instance_id:'a',behavior_ref:'patrol',entity:{owner_id:'enemy'}}]};
 assert.deepEqual(groupInputs(s,{members:[{entity_ref:'enemy',instance_ref:'a'}]}),[{id:'turn',name:'Take turn'}]);
 assert.deepEqual(groupInputs(s,{members:[{entity_ref:'missing',instance_ref:'missing'}]}),[]);
 s.world={entities:[{entity_id:'enemy',display_name:'Enemy',position:{x:0,y:0}}]};
 const c=duplicateEnemy(s,'enemy',{x:3,y:4})[0];assert.equal(c.copy_connections,false);assert.deepEqual(c.position,{column:3,row:4});assert.equal(c.source_instance_ref,'a');
});

test('a draft after group dispatch stays after it when the action block splits and reopens',()=>{
 const s=scene(),v=projectGroupActions(s);v.machine_logic.routes[0].response.nodes[0].actions=[{kind:'send_event',event_ref:'damage'},{kind:'studio.group',group_ref:'enemies'},{kind:'studio.unconfigured',_studioDraft:true}];
 const x=extractActionDrafts(s,[{kind:'scene.response.set',route:v.machine_logic.routes[0]}],{scenes:{}});
 s.machine_logic.routes=[x.commands[0].route];const reopened=withActionDrafts(s,x.layout);
 assert.deepEqual(moveActions(reopened.machine_logic.routes[0]).map(a=>a.action.kind),['send_event','studio.group','studio.unconfigured']);
 assert.equal(x.actionRemap['r:g:1'].index,0);
});
