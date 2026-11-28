'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const t=require('../dist-test/condition-model/stateTransitions.js'),w=require('../dist-test/condition-model/logicWorkspace.js');
const fixture=()=>({scene_id:'main',display_name:'Main',objects:[],states:['start','good','bad'].map(state_id=>({state_id,display_name:state_id,object_overrides:[]})),input_actions:[],machine_logic:{model:'scene_machines_v1',machines:[{machine_id:'main',display_name:'Main',states:['start','good','bad'],entry_state:'start',variable_writes:[],object_writes:[]}],events:[],input_receivers:{},timer_receivers:{},flowcharts:[{flowchart_id:'flow',display_name:'Check',parameters:[],outputs:[{output_id:'out',label:'True'},{output_id:'blocked',label:'False'},{output_id:'third',label:'Other'}],root:'choose',nodes:[{node_id:'choose',kind:'decision',when_true:{next:'return'},when_false:{next:'choose2'}},{node_id:'choose2',kind:'decision',when_true:{next:'blocked_return'},when_false:{next:'third_return'}},{node_id:'return',kind:'return',output_ref:'out'},{node_id:'blocked_return',kind:'return',output_ref:'blocked'},{node_id:'third_return',kind:'return',output_ref:'third'}]}],routes:[{route_id:'a',event_ref:'a',machine_ref:'main',from_states:['start'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',arguments:{},continuations:{out:'action',blocked:'blocked_end',third:'third_end'}},{node_id:'action',kind:'actions',actions:[{kind:'request_render'}],next:'end'},{node_id:'end',kind:'return',target_state:'good'},{node_id:'blocked_end',kind:'return',target_state:'bad'},{node_id:'third_end',kind:'return',target_state:'good'}]}}]}});
test('State ending selection deletes one continuation, preserving trigger, sibling outputs and configured actions',()=>{
 const scene=fixture(),before=JSON.stringify(scene),edge=t.stateTransition(scene,'route:a:start');assert.equal(edge.output,'out');assert.equal(edge.target.target_state,'good');
 const route=t.disconnectStateTransition(scene,edge.edgeId)[0].route;
 assert.equal(route.route_id,'a');assert.equal(route.response.nodes.find(n=>n.node_id==='action').next,'unconnected');assert.deepEqual(route.response.nodes.find(n=>n.node_id==='action').actions,scene.machine_logic.routes[0].response.nodes[1].actions);
 for(const output of ['blocked','third'])assert.deepEqual(t.flowOutputPath(route,'flow',output),t.flowOutputPath(scene.machine_logic.routes[0],'flow',output));
 assert.equal(JSON.stringify(scene),before);
});
test('custom outputs and shared endings disconnect only their own approach',()=>{
 const scene=fixture(),call=scene.machine_logic.routes[0].response.nodes[0];call.continuations.third='blocked_end';scene.machine_logic.routes[0].response.nodes.pop();
 const route=t.disconnectStateTransition(scene,'output:a:third')[0].route;
 assert.equal(route.response.nodes[0].continuations.third,'unconnected');assert.equal(route.response.nodes[0].continuations.blocked,'blocked_end');assert.equal(t.flowOutputPath(route,'flow','blocked').at(-1).target_state,'bad');
});
test('one displayed source of a multi-State response can disconnect without deleting the shared response',()=>{
 const scene=fixture();scene.machine_logic.routes[0].response={root:'end',nodes:[{node_id:'end',kind:'return',target_state:'bad'}]};scene.machine_logic.routes[0].from_states=['start','good'];
 const route=t.disconnectStateTransition(scene,'route:a:good')[0].route;assert.deepEqual(route.from_states,['start']);assert.deepEqual(route.response,scene.machine_logic.routes[0].response);
});
test('last flow input detachment stages the full configured response and explicit reattachment preserves it',()=>{
 const scene=fixture(),original=structuredClone(scene.machine_logic.routes[0]);
 const detached=w.planWorkspaceEdit(scene,undefined,t.disconnectStateTransition(scene,'flow-in:a:start'));
 assert.equal(detached.projectedGraph.routes.length,0);assert.deepEqual(detached.workspace.routes[0].response,original.response);assert.equal(detached.workspace.flows.length,1);
 const base={...scene,states:scene.states.filter(s=>s.state_id==='start'),machine_logic:detached.projectedGraph},view=w.workspaceScene(base,detached.workspace);
 view.machine_logic.routes.push({...original,route_id:'new_a',response:{root:'unconnected',nodes:[{node_id:'end',kind:'return'}]}});
 const reattached=w.planWorkspaceEdit(base,detached.workspace,t.reattachResponse(view,'new_a','a'));
 assert.deepEqual(reattached.projectedGraph.routes[0].response,original.response);assert.equal(reattached.workspace.flows.length,0);assert.ok(reattached.owners.good);
});

test('loaded zero-source compatibility responses are not staged merely by opening or editing layout',()=>{
 const scene=fixture();scene.machine_logic.routes[0].from_states=[];
 const plan=w.planWorkspaceEdit(scene,undefined,[]);assert.equal(plan.projectedGraph.routes.length,1);assert.equal(plan.workspace.routes.length,0);assert.deepEqual(plan.commands,[]);
});

test('unfinished Go to Scene connections have individual identity and require no public source deletion',()=>{
 const scene=fixture();scene.machine_logic.routes[0].response={root:'unconnected',nodes:[{node_id:'end',kind:'return'}]};
 const edge=t.stateTransition(scene,'pending-scene:a:out:draft:start');assert.equal(edge.kind,'pending');assert.equal(edge.target.node_id,'draft');assert.deepEqual(t.disconnectStateTransition(scene,edge.edgeId),[]);assert.equal(scene.machine_logic.routes.length,1);
});
