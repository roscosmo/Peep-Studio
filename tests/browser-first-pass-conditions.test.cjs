const {test}=require('node:test'),assert=require('node:assert/strict');
const c=require('../dist-test/condition-model/flowConditions.js'),o=require('../dist-test/condition-model/ordinaryFlows.js'),p=require('../dist-test/condition-model/flowConditionProjection.js'),w=require('../dist-test/condition-model/flowWorkspace.js'),cap=require('../dist-test/condition-model/targetCapabilities.js');
const flow=()=>({flowchart_id:'flow',display_name:'Check',layout:{responseLocal:true},parameters:[],outputs:[{output_id:'yes',label:'Yes'},{output_id:'no',label:'No'}],root:'check',nodes:[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'score'},operator:'eq',value:1},when_true:{next:'yes',label:'Yes',custom:'preserve'},when_false:{next:'no',label:'No'}},{node_id:'yes',kind:'return',output_ref:'yes'},{node_id:'no',kind:'return',output_ref:'no'}]});
const scene=()=>({scene_id:'main',display_name:'Main',states:[{state_id:'start',display_name:'Start'}],world:{entities:[{entity_id:'player',display_name:'Player'},{entity_id:'enemy',display_name:'Enemy'}],map:{asset_ref:'map',occupancy:[]}},objects:[],input_actions:[],machine_logic:{machines:[{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start'}],events:[],routes:[],flowcharts:[flow()]}});

test('first-pass type changes preserve each branch and never mutate the source',()=>{
 for(const type of ['variable','property','cell','facing','distance','probability','machineState','find']){
  const d=flow(),before=structuredClone(d),changed=c.changeCheckType(d,'check',type),node=changed.nodes[0];
  assert.equal(c.checkType(node,changed),type);assert.equal((node.when_true??node.when_found).next,'yes');assert.equal((node.when_false??node.when_missing).next,'no');assert.equal((node.when_true??node.when_found).custom,'preserve');assert.deepEqual(d,before);
 }
});
test('Cell predicate and complete endpoint forms retain identity and checked capture metadata',()=>{
 const s=scene();let d=c.changeCheckType(flow(),'check','cell');
 d=c.configureCellSpec(s,d,'check','player',{kind:'cell',x:-1,y:3},true,true);const id=d.nodes[0].condition.destination_ref;
 d=c.configureCellSpec(s,d,'check','player',{kind:'actor_relative',x:2,y:0},false);
 assert.equal(d.nodes[0].condition.kind,'destination.blocked');assert.equal(d.nodes[0].condition.destination_ref,id);assert.deepEqual(c.conditionDestinations(s,d)[0].cell,{kind:'actor_relative',x:2,y:0});
 const captured={...d,nodes:[{node_id:'check',kind:'destination.check',destination_ref:id,when_clear:{next:'yes',value_id:'checked_cell'},when_blocked:{next:'no'}},...d.nodes.slice(1)]};
 const moved=c.configureCellSpec(s,captured,'check','player',{kind:'adjacent',direction:'left'},true);
 assert.equal(moved.nodes[0].kind,'destination.check');assert.equal(moved.nodes[0].condition,undefined);assert.equal(moved.nodes[0].when_clear.value_id,'checked_cell');assert.equal(moved.nodes[0].when_blocked.next,'no');
});
test('Distance declarations stage, publish only when connected and survive metadata roundtrip',()=>{
 const source=scene();let d=c.changeCheckType(flow(),'check','distance');d=c.configureDistance(source,d,'check',{entity_ref:'player',target_ref:'enemy',metric:'eight_direction_steps',radius:3});
 const id=d.nodes[0].condition.query_ref;d=c.configureDistance(source,d,'check',{radius:4});assert.equal(d.nodes[0].condition.query_ref,id);
 const view={...source,machine_logic:{...source.machine_logic,flowcharts:[d]}},graph=structuredClone(view.machine_logic);
 p.projectConditionBindings(source,view,graph);assert.equal(graph.distance_queries[0].radius,4);
 const draft=structuredClone(d);draft.root='unconnected';const staged={...source,machine_logic:{...source.machine_logic,flowcharts:[draft]}},projection=structuredClone(staged.machine_logic);
 const records=w.projectFlowNodes(source,staged,projection);p.projectConditionBindings(source,{...staged,machine_logic:projection},projection);assert.equal(projection.distance_queries,undefined);
 const reopened=JSON.parse(JSON.stringify({...source,machine_logic:projection}));w.overlayFlowNodes(reopened,JSON.parse(JSON.stringify(records)));
 assert.equal(c.conditionDistances(reopened,reopened.machine_logic.flowcharts[0])[0].radius,4);assert.equal(reopened.machine_logic.distance_queries,undefined);
});
test('local Flow publication emits probability and State checks as ordinary nodes',()=>{
 for(const type of ['probability','machineState']){
  const d=c.changeCheckType(flow(),'check',type),graph={...scene().machine_logic,flowcharts:[d],routes:[{route_id:'r',machine_ref:'main',from_states:['start'],event_ref:'press',response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'flow',arguments:{},continuations:{yes:'hit',no:'miss'}},{node_id:'hit',kind:'return',target_state:'start'},{node_id:'miss',kind:'return'}]}}]},result=o.publishOrdinaryFlows(graph);
  assert.ok(!result.graph.routes[0].response.nodes.some(n=>n.kind==='call'));
  assert.ok(result.graph.routes[0].response.nodes.some(n=>type==='probability'?n.kind==='probability':n.condition?.machine_ref==='unconfigured'));
 }
});
test('first-pass capability choices inherit ordinary scope and omit deferred-only contexts',()=>{
 const yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true};
 cap.setTargetAuthoring({version:1,contexts:{ordinary_response:yes,shared_behavior:yes,typed_callable_flow:{...yes,build_supported:false}},actions:{},conditions:{variable_world_facing_collision_distance_destination:{ordinary_response:yes,shared_behavior:yes},probability:{ordinary_response:yes,shared_behavior:yes},machine_state_and_local_time_in_ordinary_responses:yes}});
 for(const type of ['facing','distance','probability'])assert.equal(cap.firstPassConditionAllowed(type,'ordinary_response'),true);
 assert.equal(cap.firstPassConditionAllowed('machineState','ordinary_response'),false);assert.equal(cap.firstPassConditionAllowed('machineState','shared_behavior'),false);assert.equal(cap.firstPassConditionAllowed('distance','shared_behavior'),false);assert.equal(cap.firstPassConditionAllowed('probability','shared_behavior'),true);
});

test('known unreliable Machine State previews identify the actual published node and preserve source',()=>{
 const {conditionPreviewIssues}=require('../dist-test/condition-model/conditionSupport.js'),s=scene();s.machine_logic.routes=[{route_id:'route',response:{root:'check',nodes:[{node_id:'check',kind:'decision',condition:{machine_ref:'main',state_ref:'start'}}]}}];
 const document={document:{project:{},scenes:[s,{scene_id:'empty'}]}},before=JSON.stringify(document),issues=conditionPreviewIssues(document);
 assert.equal(issues.length,1);assert.equal(issues[0].path,'scenes[main].machine_logic.routes[route].response.nodes[check]');assert.equal(JSON.stringify(document),before);
});
