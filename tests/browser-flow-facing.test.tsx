import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FlowActionFields} from '../browser/src/FlowActionFields';
import {availableFlowActions,setFlowAction,resolveFlowAction,claimFlowActionWrites} from '../browser/src/flowActions';
import {setTargetAuthoring} from '../browser/src/targetCapabilities';
import {publishOrdinaryFlows} from '../browser/src/ordinaryFlows';
const support={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true};
setTargetAuthoring({version:3,target_profile_id:'test',contexts:{ordinary_response:support,typed_callable_flow:support,shared_behavior:support},actions:{variables_objects_world_and_facing:{all_contexts:support}}});
function fixture(ordinary=false){
 const definition:any={flowchart_id:'turn',display_name:'Turn',parameters:[],outputs:[{output_id:'out'}],root:'action',nodes:[{node_id:'action',kind:'actions',actions:[],next:'end'},{node_id:'end',kind:'return',output_ref:'out'}],...(ordinary?{layout:{responseLocal:true}}:{})};
 const scene:any={scene_id:'main',background:{mode:'map'},states:[],objects:[],input_actions:[],world:{entities:[{entity_id:'actor',display_name:'Actor'}]},machine_logic:{machines:[{machine_id:'controller',display_name:'Controller',object_writes:[],variable_writes:[]}],world_references:[{reference_id:'actor_facing',semantic:'facing',target:{owner_id:'actor',property_id:'Facing',field:'property',value_type:'int32'},writer:null}],flowcharts:[definition],routes:[{route_id:'press',machine_ref:'controller',from_states:[],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'turn',arguments:{},continuations:{out:'end'}},{node_id:'end',kind:'return'}]}}]}};
 return {definition,scene,doc:{document:{project:{},scenes:[scene]}} as any};
}
for(const ordinary of [false,true])test(`${ordinary?'ordinary':'callable'} flow offers Facing, binds its writer and preserves the selected object`,()=>{
 const {scene,definition,doc}=fixture(ordinary),before=JSON.stringify(scene);
 assert.ok(availableFlowActions(scene,definition).some(([kind])=>kind==='facing.set'));
 let html=renderToStaticMarkup(<FlowActionFields definition={definition} nodeId="action" scene={scene} document={doc} edit={()=>{}}/>);
 assert.match(html,/<optgroup label="Movement and facing"><option value="facing.set">Set Facing/);
 const commands=setFlowAction(doc,scene,definition,'action',0,{kind:'facing.set',property_ref:'actor_facing',direction:'left'});
 const graph:any=commands.findLast(c=>c.kind==='scene.machines.set')!.machine_logic,updated=graph.flowcharts[0],encoded=updated.nodes[0].actions[0];
 assert.deepEqual(graph.world_references[0].writer,{kind:'machine',id:'controller'});
 if(ordinary){assert.equal(encoded.reference_ref,'actor_facing');assert.ok(!('property_ref' in encoded));assert.equal(publishOrdinaryFlows(graph).graph.routes[0].response!.nodes.find(n=>n.kind==='actions')!.actions![0].reference_ref,'actor_facing');}
 else {assert.equal(updated.parameters[0].type,'facing');assert.equal(updated.parameters[0].access,'write');assert.equal(encoded.facing_ref.parameter_ref,updated.parameters[0].parameter_id);assert.equal(graph.routes[0].response.nodes[0].arguments[updated.parameters[0].parameter_id],'actor_facing');}
 const selected=resolveFlowAction(encoded,updated,{...scene,machine_logic:graph});assert.equal(selected.property_ref,'actor_facing');assert.equal(selected.direction,'left');
 html=renderToStaticMarkup(<FlowActionFields definition={updated} nodeId="action" scene={{...scene,machine_logic:graph}} document={doc} edit={()=>{}}/>);
 assert.match(html,/<option value="actor_facing" selected="">Actor/);assert.match(html,/<option value="left" selected="">left/);
 assert.equal(JSON.stringify(scene),before);
});
test('unwired Facing remains configurable and attachment rejects a competing controller',()=>{
 const {scene,definition,doc}=fixture();scene.machine_logic.routes=[];
 const commands=setFlowAction(doc,scene,definition,'action',0,{kind:'facing.set',property_ref:'actor_facing',direction:'up'});
 const graph:any=commands.findLast(c=>c.kind==='scene.machines.set')!.machine_logic;
 assert.equal(graph.world_references[0].writer,null);
 const {scene:attached}=fixture();attached.machine_logic.world_references[0].writer={kind:'machine',id:'other'};
 assert.throws(()=>claimFlowActionWrites(attached,graph.flowcharts[0],'press'),/Another machine/);
});
