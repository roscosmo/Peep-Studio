import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FlowInspector} from '../browser/src/FlowInspector';
import {blankFlow,gridCheckFlow} from '../browser/src/flowAuthoring';
import {SceneProperties} from '../browser/src/SceneProperties';
import {BoundaryGrip} from '../browser/src/BoundaryGrip';
import {SceneNode} from '../browser/src/SceneOverview';
import {ReactFlow,ReactFlowProvider} from '@xyflow/react';
import {SceneExitProperties} from '../browser/src/SceneExitProperties';
test('selected unwired Cell clear offers object and direction controls without unrelated definitions',()=>{
 const def=gridCheckFlow(blankFlow('check'));def.display_name='Current check';const unused=blankFlow('unused');unused.display_name='Abandoned blank';
 const scene:any={scene_id:'main',display_name:'Main',states:[],objects:[],world:{entities:[{entity_id:'enemy',display_name:'Enemy'}]},machine_logic:{machines:[],routes:[],flowchart_links:[{flowchart_id:'placed',definition_ref:'check'}]}};
 const doc:any={document:{project:{flowchart_definitions:[def,unused]},scenes:[scene]}};const before=JSON.stringify(doc);
 const html=renderToStaticMarkup(<FlowInspector document={doc} scene={scene} alias="placed" nodeId={def.root} busy={false} edit={()=>{}} gridDraft={{entityId:'enemy',direction:'left',includeObjects:false}} configureGrid={()=>{}}/>);
 assert.match(html,/<option value="enemy" selected="">Enemy/);assert.match(html,/<option value="left" selected="">Left/);assert.ok(!html.includes('Input not connected.'));assert.ok(!html.includes('Abandoned blank'));assert.equal(JSON.stringify(doc),before);
});
const scene:any={scene_id:'main',display_name:'Main',states:[],objects:[],input_actions:[],scene_exits:[{scene_exit_id:'door',display_name:'Door',target_scene:'garden'}],machine_logic:{machines:[],routes:[]}};
const doc:any={document:{project:{entry_scene:'main'},scenes:[scene,{...scene,scene_id:'garden',display_name:'Garden',scene_exits:[]}]}};
test('shared Scene inspector exposes meaningful properties without redundant navigation or boundary forms',()=>{
 const html=renderToStaticMarkup(<SceneProperties scene={scene} doc={doc} busy={false} edit={()=>{}} attachMap={()=>{}} selectStart={()=>{}} selectExit={()=>{}}/>);
 for(const label of ['Package entry','Scene map','Machine starts','Door'])assert.ok(html.includes(label));for(const label of ['Open Scene','Boundary socket','type="range"'])assert.ok(!html.includes(label));
 const grip=renderToStaticMarkup(<BoundaryGrip label="B" point={{x:.5,y:0}} disabled={false} preview={()=>{}} commit={()=>{}}/>);assert.ok(grip.includes('aria-label="Move B socket"'));assert.ok(grip.includes('<span>B</span>'));
});
test('Scene card shows named exits and machine starts without repeated Entry labels or Open buttons',()=>{
 const nodes:any[]=[{id:'main',type:'scene',position:{x:0,y:0},width:320,height:240,data:{scene,ports:{},exits:[{id:'exit:main:door',label:'Door'}],starts:['Rules → Playing'],height:240,busy:false,open:()=>{}}}];
 const html=renderToStaticMarkup(<ReactFlowProvider initialNodes={nodes}><ReactFlow nodes={nodes} nodeTypes={{scene:SceneNode}}/></ReactFlowProvider>);
 assert.ok(html.includes('aria-label="Connect Door"'));assert.ok(html.includes('aria-label="Move Door socket"'));assert.ok(html.includes('Rules → Playing'));assert.ok(!html.includes('Open Scene'));assert.ok(!html.includes('Add Scene exit'));
 const properties=renderToStaticMarkup(<SceneExitProperties doc={doc} scene={scene} id="door" busy={false} rename={()=>{}} edit={()=>{}}/>);assert.ok(properties.includes('Exit name'));assert.ok(properties.includes('Exit destination Scene'));assert.ok(properties.includes('Incoming logic'));assert.ok(!properties.includes('type="range"'));
});
