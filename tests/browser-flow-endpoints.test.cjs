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
