const {test}=require('node:test');
const assert=require('node:assert/strict');
const {cleanFlowEndpoints,cleanFlowEndpointCommands}=require('../dist-test/browser-model/flowEndpoints.js');
const route=()=>({route_id:'r',response:{root:'call',nodes:[
 {node_id:'destination',kind:'return'},
 {node_id:'call',kind:'call',flowchart_ref:'flow',continuations:{out:'end',missing:'output_end_2'}},
 {node_id:'end',kind:'return',target_state:'start'},
 {node_id:'output_end_2',kind:'return'}]}});
test('removes only obsolete generated endpoint, preserving both continuations and source',()=>{
 const r=route(),before=structuredClone(r),clean=cleanFlowEndpoints(r);
 assert.deepEqual(clean.response.nodes,r.response.nodes.slice(1));
 assert.deepEqual(r,before);
 assert.equal(cleanFlowEndpoints(clean),clean);
});
test('preserves disconnected authored checks/actions, named or configured ends, and unknown references',()=>{
 const r=route();
 r.response.nodes.push({node_id:'orphan_action',kind:'actions',actions:[{kind:'play_sfx'}],next:'unconnected'},
 {node_id:'output_end_3',kind:'return',target_state:'other'},
 {node_id:'output_end_4',kind:'return',label:'Keep'},
 {node_id:'my_end',kind:'return'},
 {node_id:'future',kind:'unknown',saved_reference:'destination'});
 assert.equal(cleanFlowEndpoints(r),r);
});
test('keeps a new trigger placeholder without a flow',()=>{
 const r={response:{root:'unconnected',nodes:[{node_id:'destination',kind:'return'}]}};
 assert.equal(cleanFlowEndpoints(r),r);
});
test('normal response and machine edits clean ordinary and behaviour endpoints together',()=>{
 const r=route(),graph={routes:[r],instance_behaviors:{behaviors:[{machine_logic:{routes:[r]}}]}};
 const commands=[{kind:'scene.response.set',route:r},{kind:'scene.machines.set',machine_logic:graph}];
 const cleaned=cleanFlowEndpointCommands(commands);
 assert.equal(cleaned[0].route.response.nodes.length,3);
 assert.equal(cleaned[1].machine_logic.routes[0].response.nodes.length,3);
 assert.equal(cleaned[1].machine_logic.instance_behaviors.behaviors[0].machine_logic.routes[0].response.nodes.length,3);
 assert.equal(graph.routes[0].response.nodes.length,4);
});

// Exact shape reported by the saved Damage response, without user project data.
test('behaviour Damage cleanup removes the abandoned trigger end and preserves subtraction and the flow',()=>{
 const r={route_id:'response_3',response:{root:'action_1',nodes:[
  {node_id:'end',kind:'return'},
  {node_id:'flow_call_1',kind:'call',flowchart_ref:'health',arguments:{},continuations:{out:'output_end_1'}},
  {node_id:'action_1',kind:'input.apply',argument_ref:'Damage',property_ref:'Health',operation:'subtract',next:'flow_call_1'},
  {node_id:'output_end_1',kind:'return'}]}};
 const before=structuredClone(r),clean=cleanFlowEndpoints(r);
 assert.deepEqual(clean.response.nodes,before.response.nodes.slice(1));assert.equal(clean.response.root,'action_1');assert.deepEqual(r,before);
 assert.equal(cleanFlowEndpoints(clean),clean);
});
test('referenced, configured and labelled behaviour ends survive cleanup',()=>{
 for(const extra of [{target_state:'defeated'},{label:'Authored end'},{output_ref:'out'}]){
  const r=route();r.response.nodes.push({node_id:'clear_end',kind:'return',...extra});
  assert.ok(cleanFlowEndpoints(r).response.nodes.some(n=>n.node_id==='clear_end'));
 }
 const r=route();r.response.nodes.push({node_id:'blocked_end',kind:'return'},{node_id:'draft',kind:'actions',actions:[],next:'blocked_end'});
 assert.ok(cleanFlowEndpoints(r).response.nodes.some(n=>n.node_id==='blocked_end'));
});
