const {test}=require('node:test');
const assert=require('node:assert/strict');
const {flowNodeLabel}=require('../dist-test/browser-model/flowNodeLabels.js');
const flow=require('../dist-test/browser-model/flowAuthoring.js');
test('configured property and Boolean checks replace preset names without modifying source',()=>{
 const def=flow.propertyCheckFlow(flow.blankFlow('health'));
 def.nodes[0].condition.operator='le';
 const before=JSON.stringify(def);
 assert.equal(flowNodeLabel(def.nodes[0],def,undefined,{value:'Health',limit:0}),'Health ≤ 0');
 assert.equal(JSON.stringify(def),before);
 const node={node_id:'bool',kind:'decision',label:'Compare variable',condition:{binding:{variable_ref:'movement_enabled'},operator:'eq',value:false}};
 assert.equal(flowNodeLabel(node,def),'if not movement_enabled');
 node.condition.value=true;
 assert.equal(flowNodeLabel(node,def),'if movement_enabled');
});
test('target and send labels describe configured values',()=>{
 const def=flow.blankFlow('attack');
 assert.equal(flowNodeLabel({node_id:'find',kind:'target',actor_ref:'Player',group_ref:'Enemies',search:{direction:'facing',range:1}},def),'Find Enemies · ahead of Player');
 assert.equal(flowNodeLabel({node_id:'send',kind:'send_input',event_ref:'Damage',arguments:{Amount:1}},def),'Send Damage (Amount=1)');
 assert.equal(flowNodeLabel({node_id:'a',kind:'actions',actions:[]},def),'Unconfigured action');
});
