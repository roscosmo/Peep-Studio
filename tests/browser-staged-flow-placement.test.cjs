const {test}=require('node:test'),assert=require('node:assert/strict');
const p=require('../dist-test/condition-model/stagedActionPlacement.js'),l=require('../dist-test/condition-model/layout.js'),w=require('../dist-test/condition-model/logicWorkspace.js');
const frame={id:'flow',x:100,y:200,width:300,height:180};
const draft=()=>({position:{x:180,y:270},value:{kind:'unconfigured'},context:'typed_callable_flow'});
test('marker-only Flow drafts recover a layout owner, while stranded old drafts display at State size without mutation',()=>{
 const d=draft(),before=JSON.stringify(d);assert.equal(p.stagedActionView(d,[frame]).flowId,'flow');assert.equal(p.stagedActionView(d,[frame]).scale,.4);
 const orphan=p.stagedActionView(d,[]);assert.equal(orphan.scale,1);assert.deepEqual(orphan.position,{x:171,y:261});assert.equal(JSON.stringify(d),before);
});
test('moving between Flow and State workspace changes size and ownership while preserving centre and configuration',()=>{
 const original=draft(),outside=p.positionStagedAction(original,{x:600,y:400},[frame]);assert.equal(outside.context,undefined);assert.equal(outside.flowId,undefined);assert.deepEqual(outside.position,{x:585,y:385});
 const inside=p.positionStagedAction(outside,{x:200,y:300},[frame]);assert.equal(inside.flowId,'flow');assert.equal(inside.context,'typed_callable_flow');assert.deepEqual(inside.position,{x:194,y:294});assert.deepEqual(inside.value,original.value);
 assert.deepEqual(p.positionStagedAction(inside,{x:800,y:500},[{...frame,id:'other',x:700,y:450}]).flowId,'other');
});
test('moving a Flow carries configured and unconfigured drafts once and retains source/history snapshots',()=>{
 const scene={scene_id:'main',objects:[],states:[],input_actions:[],machine_logic:{machines:[],routes:[],flowcharts:[{flowchart_id:'flow',display_name:'Flow',root:'unconnected',nodes:[],outputs:[],parameters:[],layout:{responseLocal:true}}]}},doc={document:{project:{},scenes:[scene]}};
 const layout=l.emptyLayout();layout.scenes.main={machines:{},states:{},flows:{flow:{x:100,y:200}}};layout.logicWorkspaces={main:{...w.emptyWorkspace(),actions:{old:draft(),owned:{...draft(),flowId:'flow',value:{kind:'play_sfx',cue_ref:'missing'}},outside:{position:{x:700,y:600},value:{kind:'unconfigured'}}}}};
 const before=JSON.stringify(layout),changed=l.moveItem(layout,doc,scene,'flow','flow',{x:200,y:260});
 assert.deepEqual(changed.logicWorkspaces.main.actions.old.position,{x:280,y:330});assert.equal(changed.logicWorkspaces.main.actions.old.flowId,'flow');assert.deepEqual(changed.logicWorkspaces.main.actions.owned.position,{x:280,y:330});assert.deepEqual(changed.logicWorkspaces.main.actions.outside,layout.logicWorkspaces.main.actions.outside);assert.equal(JSON.stringify(layout),before);
 const reopened=l.readLayout(JSON.parse(JSON.stringify(changed)));assert.deepEqual(reopened.logicWorkspaces.main.actions,changed.logicWorkspaces.main.actions);
 const returned=l.moveItem(changed,doc,scene,'flow','flow',{x:100,y:200});assert.deepEqual(returned.logicWorkspaces.main.actions.old.position,layout.logicWorkspaces.main.actions.old.position);
});
test('Flow owner metadata rejects malformed archive fields and remains entirely editor data',()=>{
 const workspace={...w.emptyWorkspace(),actions:{action:{...draft(),flowId:'flow'}}};assert.equal(w.readLogicWorkspace(workspace).actions.action.flowId,'flow');
 for(const flowId of [12,'__proto__','bad/id'])assert.throws(()=>w.readLogicWorkspace({...workspace,actions:{action:{...draft(),flowId}}}),/Invalid staged actions/);
});

test('moving the owning machine carries a Flow and its draft exactly once',()=>{
 const scene={scene_id:'main',objects:[],states:[],input_actions:[],machine_logic:{machines:[{machine_id:'main',display_name:'Main',states:[],entry_state:null}],routes:[],flowcharts:[{flowchart_id:'flow',display_name:'Flow',root:'unconnected',nodes:[],outputs:[],parameters:[],layout:{responseLocal:true}}]}},doc={document:{project:{},scenes:[scene]}};
 const layout=l.emptyLayout();layout.scenes.main={machines:{main:{x:0,y:0}},states:{},flows:{flow:{x:100,y:200}}};layout.logicWorkspaces={main:{...w.emptyWorkspace(),actions:{owned:{...draft(),flowId:'flow'}}}};layout.logicLayers={main:{placements:{'f:flow':'base','a:owned':'base'},placementMachines:{'f:flow':'main','a:owned':'main'},routes:{}}};
 const changed=l.moveItem(layout,doc,scene,'machine','main',{x:100,y:50},{x:0,y:0});assert.deepEqual(changed.logicWorkspaces.main.actions.owned.position,{x:280,y:320});assert.deepEqual(changed.scenes.main.flows.flow,{x:200,y:250});
});
