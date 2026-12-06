const {test}=require('node:test'),assert=require('node:assert/strict');
const o=require('../dist-test/condition-model/ordinaryFlows.js');
const w=require('../dist-test/condition-model/logicWorkspace.js');
const {prepareWorkspaceBindings}=require('../dist-test/condition-model/logicWorkspaceBindings.js');
const f=require('../dist-test/condition-model/flowAuthoring.js');
const scene=()=>({scene_id:'main',display_name:'Main',states:[{state_id:'start',display_name:'Start',object_overrides:[]}],input_actions:[],objects:[],machine_logic:{model:'scene_machines_v1',machines:[{machine_id:'main',display_name:'Main',entry_state:'start',states:['start'],variable_writes:[],object_writes:[]}],events:[],routes:[{route_id:'route',machine_ref:'main',event_ref:'event',from_states:['start'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',arguments:{face:'player_facing'},continuations:{out:'end'}},{node_id:'end',kind:'return',target_state:'start'}]}}],input_receivers:{},timer_receivers:{},flowcharts:[{flowchart_id:'flow',display_name:'Check',layout:{responseLocal:true},parameters:[{parameter_id:'face',type:'facing',access:'read'}],outputs:[{output_id:'out',label:'Done'}],root:'query',nodes:[{node_id:'query',kind:'target',actor_ref:'player',group_ref:'enemies',target_id:'enemy',search:{direction:'facing',range:1,stop_on_terrain:true},facing_ref:{parameter_ref:'face'},when_found:{next:'tail'},when_missing:{next:'tail'}},{node_id:'tail',kind:'actions',actions:[],next:'exit'},{node_id:'exit',kind:'return',output_ref:'out'}]}]}});
test('ordinary flow publishes one native DAG, keeps its Facing field, and restores the editor box exactly',()=>{
 const s=scene(),result=o.publishOrdinaryFlows(s.machine_logic),r=result.graph.routes[0];
 assert.equal(result.graph.flowcharts.length,0);assert.ok(!r.response.nodes.some(n=>n.kind==='call'));
 const query=r.response.nodes.find(n=>n.kind==='target');assert.equal(query.facing_ref,'player_facing');assert.equal(query.reference_ref,undefined);
 assert.equal(query.when_found.next,query.when_missing.next);assert.equal(r.response.nodes.filter(n=>n.node_id===query.when_found.next).length,1);
 o.restoreOrdinaryFlows(result.graph,result.records);assert.deepEqual(result.graph,s.machine_logic);assert.equal(s.machine_logic.routes[0].response.root,'call');
});
test('response-local ordinary source round-trips through saved workspace metadata without semantic requests',()=>{
 const s=scene(),result=o.publishOrdinaryFlows(s.machine_logic),source={...s,machine_logic:result.graph},workspace={...w.emptyWorkspace(),ordinaryFlows:result.records};
 const doc={document:{project:{},scenes:[source]}};
 const plan=prepareWorkspaceBindings(source,doc,w.planWorkspaceEdit(source,w.readLogicWorkspace(JSON.parse(JSON.stringify(workspace))),[]));
 assert.deepEqual(plan.commands,[]);assert.deepEqual(w.workspaceScene(source,plan.workspace).machine_logic,s.machine_logic);
});
test('ordinary ownership rejects sharing while explicit callable source remains unchanged',()=>{
 const s=scene();s.machine_logic.routes.push({...structuredClone(s.machine_logic.routes[0]),route_id:'another'});
 assert.throws(()=>o.publishOrdinaryFlows(s.machine_logic),/belongs to one response/);
 delete s.machine_logic.flowcharts[0].layout.responseLocal;assert.deepEqual(o.publishOrdinaryFlows(s.machine_logic).graph,s.machine_logic);
 const placed=f.placeFlow({document:{project:{}}},scene(),true);assert.equal(o.isOrdinaryFlow(placed.definition),true);
 const defaultPlacement=f.placeFlow({document:{project:{}}},scene());assert.equal(o.isOrdinaryFlow(defaultPlacement.definition),true,'Every creation path defaults to one-off logic');
});

test('ordinary condition tools do not depend on reusable callable support',()=>{
 const capability=require('../dist-test/condition-model/targetCapabilities.js'),yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true},no={author_save:false,strict_preview:false,build_supported:false,installed_runtime:false};
 capability.setTargetAuthoring({version:1,contexts:{ordinary_response:yes,shared_behavior:yes,typed_callable_flow:no},actions:{},conditions:{variable_world_facing_collision_distance_destination:{ordinary_response:yes,shared_behavior:yes}}});
 assert.equal(capability.targetConditionAllowed(),true);
 assert.equal(capability.targetConditionAllowed('shared_behavior'),true);
 assert.equal(capability.targetConditionAllowed('typed_callable_flow'),false);
});
test('stale box metadata does not overwrite native source edited elsewhere',()=>{
 const result=o.publishOrdinaryFlows(scene().machine_logic),r=result.graph.routes[0];
 r.response.nodes.find(n=>n.kind==='target').search.range=4;
 o.restoreOrdinaryFlows(result.graph,result.records);
 assert.equal(result.graph.flowcharts.length,0);assert.equal(r.response.nodes.find(n=>n.kind==='target').search.range,4);
});
test('explicit nested reusable calls retain their captured-target argument scope',()=>{
 const s=scene(),d=s.machine_logic.flowcharts[0];d.nodes[1]={node_id:'tail',kind:'call',flowchart_ref:'reusable',arguments:{object:'enemy'},continuations:{done:'exit'}};
 s.machine_logic.flowcharts.push({flowchart_id:'reusable',parameters:[{parameter_id:'object',type:'selected_target'}],outputs:[],nodes:[],root:'unfinished'});
 const graph=o.publishOrdinaryFlows(s.machine_logic).graph,nodes=graph.routes[0].response.nodes;
 assert.equal(nodes.find(n=>n.kind==='call').arguments.object,nodes.find(n=>n.kind==='target').target_id);
 assert.equal(graph.flowcharts[0].flowchart_id,'reusable');
});
