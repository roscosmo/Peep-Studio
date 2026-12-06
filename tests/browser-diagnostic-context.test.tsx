import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticContext} from '../browser/src/diagnosticContext';
import {DiagnosticLinks} from '../browser/src/DiagnosticLinks';
import {publishOrdinaryFlows} from '../browser/src/ordinaryFlows';

function fixture(){
 const graph:any={machines:[{machine_id:'m',display_name:'Drone controller'}],routes:[{route_id:'r',machine_ref:'m',event_ref:'scan',from_states:['idle'],response:{root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'scan_flow',arguments:{},continuations:{out:'end'}},{node_id:'end',kind:'terminal',target_state:'idle'}]}}],events:[{event_id:'scan',display_name:'Scan requested'}],flowcharts:[{flowchart_id:'scan_flow',display_name:'Sensor handler',parameters:[],layout:{responseLocal:true},root:'query',outputs:[{output_id:'out'}],nodes:[{node_id:'query',kind:'target',label:'Look for obstacles',actor_ref:'drone',group_ref:'obstacles',target_id:'found',search:{direction:'facing'},when_found:{next:'exit'},when_missing:{next:'exit'}},{node_id:'exit',kind:'return',output_ref:'out'}]}]};
 const publication=publishOrdinaryFlows(graph);
 const scene:any={scene_id:'factory',display_name:'Assembly floor',machine_logic:publication.graph,states:[{state_id:'idle',display_name:'Listening'}],input_actions:[],objects:[],world:{entities:[{entity_id:'drone',display_name:'Survey drone',position:{x:0,y:0}}],map:{occupancy:[]}}};
 const doc:any={document:{scenes:[scene],project:{}}};
 const workspaces:any={factory:{ordinaryFlows:publication.records}};
 const issue={code:'TARGETED_INPUT_INVALID',message:'Directional target requires registered map occupancy coordinates',path:'scenes[factory].machine_logic.routes[r].response.nodes[scan_flow.query].actor_ref'};
 return {doc,scene,workspaces,issue};
}
test('generated flow errors resolve to authored chain, object and property without game-specific roles',()=>{
 const {doc,scene,workspaces,issue}=fixture(),before=JSON.stringify({doc,workspaces});
 const context=diagnosticContext(doc,issue,workspaces);
 assert.deepEqual(context.chain.map(l=>l.label),['Assembly floor','Drone controller','Listening','Scan requested','Sensor handler','Look for obstacles']);
 assert.equal(context.chain.at(-1)?.nodeId,'query');assert.equal(context.subject?.id,'drone');assert.equal(context.subject?.property,'Collision');
 assert.equal(JSON.stringify({doc,workspaces}),before);
 scene.world.entities[0].display_name='Scout';scene.machine_logic.machines[0].display_name='Scout brain';workspaces.factory.ordinaryFlows.scan_flow.definition.display_name='Search surroundings';
 const renamed=diagnosticContext(doc,issue,workspaces);assert.ok(renamed.summary?.includes('Scout'));assert.ok(renamed.chain.some(l=>l.label==='Scout brain'));assert.ok(renamed.chain.some(l=>l.label==='Search surroundings'));assert.equal(renamed.subject?.id,'drone');
 const html=renderToStaticMarkup(<DiagnosticLinks context={renamed} open={()=>{}}/>);assert.ok(html.includes('Search surroundings'));assert.ok(html.includes('Collision'));assert.ok(!html.includes('scan_flow.query'));
});
test('unknown, absent and stale locations never fabricate a source or repair',()=>{
 const {doc,scene,workspaces,issue}=fixture();
 const unknown=diagnosticContext(doc,{...issue,code:'NEW_REASON',message:'New backend restriction'},workspaces);assert.equal(unknown.summary,undefined);assert.equal(unknown.subject,undefined);assert.equal(unknown.chain.at(-1)?.nodeId,'query');
 scene.machine_logic.routes[0].response.nodes.find((n:any)=>n.node_id==='scan_flow.query').actor_ref='different';
 const stale=diagnosticContext(doc,issue,workspaces);assert.ok(!stale.chain.some(l=>l.kind==='flow'));assert.equal(stale.subject,undefined);
 assert.deepEqual(diagnosticContext(doc,{...issue,path:'scenes'},workspaces),{chain:[]});
 assert.equal(diagnosticContext(doc,{...issue,path:'scenes[factory].machine_logic.routes[missing]'},workspaces).chain.length,1);
});
test('Facing failures identify the same authored actor and numeric route paths resolve',()=>{
 const {doc,workspaces,issue}=fixture();const context=diagnosticContext(doc,{...issue,path:issue.path.replace('routes[r]','routes[0]'),message:'Facing must be a named facing reference owned by the queried actor'},workspaces);
 assert.equal(context.subject?.property,'Facing');assert.equal(context.subject?.id,'drone');assert.ok(context.guidance?.includes('controller'));
});

test('checked result problems use the editor definition name and navigate to the placement, not its trigger',()=>{
 const {doc,scene}=fixture();
 scene.machine_logic.routes[0].response.nodes=[{node_id:'call',kind:'call',flowchart_ref:'placed_check'}];
 scene.machine_logic.flowchart_links=[{flowchart_id:'placed_check',definition_ref:'shared_check'}];
 doc.document.project.flowchart_definitions=[{flowchart_id:'shared_check',display_name:'clear right?',parameters:[],outputs:[],nodes:[],root:''}];
 const issue={code:'CHECKED_DESTINATION_BINDING',message:'Bind each returned value exactly once to a distinct caller identity',path:'scenes[factory].machine_logic.routes[0].response.nodes[0]'};
 const before=JSON.stringify(doc),context=diagnosticContext(doc,issue);
 assert.deepEqual(context.repair,{kind:'flow',id:'placed_check',label:'clear right?',sceneId:'factory',routeId:'r',nodeId:undefined});
 assert.ok(context.summary?.includes('clear right?'));assert.ok(!context.guidance?.includes('caller identity'));
 assert.ok(renderToStaticMarkup(<DiagnosticLinks context={context} open={()=>{}}/>).includes('Show clear right?'));
 assert.equal(JSON.stringify(doc),before);
 doc.document.project.flowchart_definitions[0].display_name='Can the drone move?';
 assert.equal(diagnosticContext(doc,issue).repair?.label,'Can the drone move?');
 scene.machine_logic.flowcharts=[{...doc.document.project.flowchart_definitions[0],flowchart_id:'placed_check',display_name:'Local check'}];
 assert.equal(diagnosticContext(doc,issue).repair?.label,'Local check');
 scene.machine_logic.flowcharts=[];doc.document.project.flowchart_definitions=[];
 const unresolved=diagnosticContext(doc,issue);assert.equal(unresolved.repair,undefined);assert.ok(unresolved.guidance?.includes('could not identify'));
 assert.equal(diagnosticContext(doc,{...issue,message:'Different binding error'}).summary,undefined);
});
