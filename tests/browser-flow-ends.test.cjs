const {test}=require('node:test');
const assert=require('node:assert/strict');
const {editableFlowEnds,finishFlowEnds}=require('../dist-test/browser-model/flowEnds.js');
const {cleanFlowGraphEndpoints}=require('../dist-test/browser-model/flowEndpoints.js');
const {wireFlow}=require('../dist-test/browser-model/flowGraph.js');
function flow(){return {flowchart_id:'health',parameters:[],outputs:[{output_id:'out'}],root:'check',nodes:[{node_id:'check',kind:'decision',condition:{kind:'property.compare',property_ref:'Health',operator:'le',value:0},when_true:{next:'pass'},when_false:{next:'unconnected'}},{node_id:'pass',kind:'return',output_ref:'out'}]};}
function graph(){return {flowcharts:[flow()],routes:[{response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'health',arguments:{},continuations:{out:'success'}},{node_id:'success',kind:'return',target_state:'defeated'}]}}]};}
test('unwired false branch finishes separately from successful State transition',()=>{
 const original=graph(),g=cleanFlowGraphEndpoints(original),f=g.flowcharts[0],m=f.layout.disconnectedFinish,r=g.routes[0].response,c=r.nodes[0];
 assert.equal(f.nodes[0].when_true.next,'pass');assert.equal(f.nodes[0].when_false.next,m.node);
 assert.deepEqual(r.nodes.find(n=>n.node_id===c.continuations[m.output]),{node_id:c.continuations[m.output],kind:'return'});
 assert.equal(c.continuations.out,'success');assert.equal(r.nodes[1].target_state,'defeated');assert.equal(original.flowcharts[0].nodes[0].when_false.next,'unconnected');
 const visible=editableFlowEnds(f);assert.equal(visible.nodes[0].when_false.next,'unconnected');assert.deepEqual(visible.outputs,original.flowcharts[0].outputs);
 assert.deepEqual(cleanFlowGraphEndpoints(g),g);
});
test('reconnecting the last unwired port removes generated return and caller continuation',()=>{
 const g=cleanFlowGraphEndpoints(graph()),m=g.flowcharts[0].layout.disconnectedFinish;
 g.flowcharts[0]=wireFlow(editableFlowEnds(g.flowcharts[0]),'check','when_false','pass');
 const next=cleanFlowGraphEndpoints(g);
 assert.equal(next.flowcharts[0].nodes.some(n=>n.node_id===m.node),false);assert.equal(next.routes[0].response.nodes[0].continuations[m.output],undefined);
 assert.equal(next.routes[0].response.nodes.length,2);assert.equal(next.flowcharts[0].nodes[0].when_false.next,'pass');
});
test('missing authored IDs and disconnected authored drafts remain intact',()=>{
 const f=flow();f.nodes[0].when_false.next='missing_authored_node';f.nodes.push({node_id:'draft',kind:'actions',actions:[{kind:'play_sfx',cue_ref:'sound'}],next:'unconnected'});
 assert.deepEqual(finishFlowEnds(f),f);
 f.root='unconnected';assert.deepEqual(finishFlowEnds(f),f);
});
test('shared branches use one finish, preserve metadata and work in reusable behaviours',()=>{
 const f=flow();f.nodes[0].when_true.next='unconnected';f.nodes=f.nodes.slice(0,1);f.layout={positions:{check:{x:10,y:20}}};
 const g=graph();g.flowcharts=[f];const all=cleanFlowGraphEndpoints({routes:[],instance_behaviors:{behaviors:[{machine_logic:g}]}}),fixed=all.instance_behaviors.behaviors[0].machine_logic.flowcharts[0];
 assert.equal(fixed.nodes.length,2);assert.equal(fixed.nodes[0].when_false.next,fixed.nodes[0].when_true.next);assert.deepEqual(fixed.layout.positions,f.layout.positions);
});
test('target and action unwired ports finish without inventing missing roots',()=>{
 const f=flow();f.nodes=[{node_id:'check',kind:'target',when_found:{next:'action'},when_missing:{next:'unconnected'}},{node_id:'action',kind:'actions',actions:[],next:'unconnected'}];
 const fixed=finishFlowEnds(f);assert.equal(fixed.nodes[0].when_found.next,'action');assert.equal(fixed.nodes[0].when_missing.next,fixed.nodes[1].next);
});
