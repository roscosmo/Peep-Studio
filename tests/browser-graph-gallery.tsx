import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ReactFlow,ReactFlowProvider,useNodesState,type Node,type Edge} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../browser/src/styles.css';
import {SceneNode} from '../browser/src/SceneOverview';
import {GraphConnector} from '../browser/src/GraphConnector';
import {GraphRouteLayer,GraphRouteCrossings} from '../browser/src/GraphRouteLayer';
import {GraphZoomControls} from '../browser/src/GraphZoomControls';
import {renderedRoute} from '../browser/src/transitionRouting';
import {FlowCanvas} from '../browser/src/FlowCanvas';
import {BehaviorDecisionNode} from '../browser/src/LogicCanvas';
import type {FlowDefinition,Scene} from '../browser/src/model';

// Disposable component fixture. It never opens a project, connects a worker or authors runtime source.
const nodeTypes={sceneOverview:SceneNode,behaviorDecision:BehaviorDecisionNode},edgeTypes={peep:GraphConnector};
const sceneRows=[['west',30,300],['east',910,300],['north',470,0],['south',470,600]] as const;
const ports={'west:exit:west:next':{x:1,y:.5},'north:exit:north:next':{x:.5,y:1},'south:entry':{x:.5,y:0}};
const nodes:Node[]=sceneRows.map(([id,x,y])=>({id,type:'sceneOverview',position:{x,y},style:{width:320,height:240},data:{scene:{scene_id:id,display_name:id[0].toUpperCase()+id.slice(1)} as Scene,ports,exits:['west','north'].includes(id)?[{id:'exit:'+id+':next',label:id==='west'?'Across':'Down'}]:[],open:()=>{document.body.dataset.opened=id;}}}));
const paths=[{id:'a-horizontal',source:'west',target:'east',sourceHandle:'exit:west:next',targetHandle:'entry',points:[{x:350,y:420},{x:430,y:420},{x:430,y:390},{x:850,y:390},{x:850,y:420},{x:898,y:420}],side:'left' as const},{id:'z-vertical',source:'north',target:'south',sourceHandle:'exit:north:next',targetHandle:'entry',points:[{x:630,y:240},{x:630,y:275},{x:670,y:275},{x:670,y:550},{x:630,y:550},{x:630,y:588}],side:'top' as const}];
const edges:Edge[]=paths.map(({points,side,...edge})=>({...edge,type:'peep',data:{route:renderedRoute(points,side)}}));
function SceneGallery({reverse}:{reverse:boolean}){
 const [items,,onNodesChange]=useNodesState(nodes),[selected,setSelected]=useState('');
 return <GraphRouteLayer scope="gallery-scenes"><div className="scene-overview canvas" data-gallery-scene="" style={{position:'relative',width:'100%',height:840}}><output data-gallery-selected={selected} style={{position:'absolute',left:16,top:12,zIndex:8}}>Selected route: {selected||'none'}</output><ReactFlow nodes={items} edges={(reverse?[...edges].reverse():edges).map(e=>({...e,selected:e.id===selected}))} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onEdgeClick={(_,e)=>setSelected(e.id)} onPaneClick={()=>setSelected('')} nodesDraggable={false} onNodeClick={(_,n)=>{document.body.dataset.clicked=n.id;}} defaultViewport={{x:50,y:20,zoom:.9}} minZoom={.25} maxZoom={3} zoomOnDoubleClick={false} deleteKeyCode={null}><GraphRouteCrossings avoid={nodes.map(n=>({...n.position,width:320,height:240}))}/><GraphZoomControls/></ReactFlow></div></GraphRouteLayer>;
}
const flow:FlowDefinition={flowchart_id:'gallery',display_name:'Crossed routes and genuine join',parameters:[],root:'left',outputs:[{output_id:'across',label:'Across'},{output_id:'down',label:'Down'},{output_id:'joined',label:'Joined'},{output_id:'idle',label:'Unwired'}],nodes:[{node_id:'left',kind:'decision',label:'Blue execution',when_true:{label:'True',next:'across-end'},when_false:{label:'False',next:'join-end'}},{node_id:'top',kind:'decision',label:'Purple value',when_true:{label:'True',next:'down-end'},when_false:{label:'False',next:'join-end'}},{node_id:'across-end',kind:'return',output_ref:'across'},{node_id:'down-end',kind:'return',output_ref:'down'},{node_id:'join-end',kind:'return',output_ref:'joined'},{node_id:'idle-end',kind:'return',output_ref:'idle'}]};
const flowPositions={left:{x:80,y:350},top:{x:500,y:70}},flowSockets={in:{x:0,y:.3},across:{x:1,y:.4},down:{x:.65,y:1},joined:{x:1,y:.85},idle:{x:.3,y:1}};
const flowRoutes={
 'left:when_true':{source:{x:280,y:374},points:[{x:350,y:374},{x:350,y:500},{x:1400,y:500},{x:1400,y:360}]},
 'top:when_true':{source:{x:700,y:94},points:[{x:780,y:94},{x:780,y:780},{x:975,y:780}]},
 'left:when_false':{source:{x:280,y:396},points:[{x:320,y:396},{x:320,y:840},{x:1390,y:840},{x:1390,y:765}]},
 'top:when_false':{source:{x:700,y:116},points:[{x:1450,y:116},{x:1450,y:720},{x:1390,y:720},{x:1390,y:765}]},
};
function FlowGallery(){
 const [selected,setSelected]=useState<string|undefined>();
 return <section data-gallery-flow="" style={{height:840,display:'flex',alignItems:'center',justifyContent:'center',background:'var(--graph-canvas)'}}><output data-gallery-selected={selected??''} style={{position:'absolute',left:16,top:72}}>Selected transition: {selected??'none'}</output><div className="flow-expanded flow-edit-selected" style={{width:604,height:364,transform:'scale(1.8)',transformOrigin:'center'}}><FlowCanvas definition={flow} positions={flowPositions} sockets={flowSockets} routes={flowRoutes} viewport={{width:600,height:360}} dataValues={{'top:when_true':[{id:'found',label:'Found Enemies',type:'Object',origin:'Find'}]}} selectedEdge={selected} selectEdge={setSelected} boundaryConnections={{input:true,outputs:{across:true,down:true,joined:true,idle:false}}} commitRoute={()=>{document.body.dataset.unexpectedEdit='true';}} select={()=>{}} change={()=>{document.body.dataset.unexpectedEdit='true';}} place={()=>{document.body.dataset.unexpectedEdit='true';}} move={()=>{document.body.dataset.unexpectedEdit='true';}}/></div></section>;
}
const behaviorEdges:Edge[]=[{id:'cell-clear',source:'b:source',sourceHandle:'clear',target:'b:target',targetHandle:'in',type:'peep'},{id:'cell-blocked',source:'b:target',sourceHandle:'blocked',target:'b:found',targetHandle:'in',type:'peep'}];
const behaviorNodes:Node[]=[{id:'b:idle',position:{x:40,y:50},type:'behaviorDecision',data:{label:'Cell clear: unused',checkLabel:'Self · ahead'}},{id:'b:source',position:{x:40,y:330},type:'behaviorDecision',data:{label:'Cell clear: clear wired',checkLabel:'Self · left'}},{id:'b:target',position:{x:460,y:330},type:'behaviorDecision',data:{label:'Cell clear: blocked wired',checkLabel:'Self · right'}},{id:'b:found',position:{x:460,y:50},type:'behaviorDecision',data:{label:'Find object',foundLabel:'Found',missingLabel:'Nothing found',checkLabel:'Self · ahead · Enemies',blockedConnected:false}}].map(n=>({...n,data:{...n.data,editCheck:()=>{document.body.dataset.unexpectedEdit='true';},boundaryConnections:{input:behaviorEdges.some(e=>e.target===n.id&&e.targetHandle==='in'),outputs:Object.fromEntries(['clear','blocked'].map(id=>[id,behaviorEdges.some(e=>e.source===n.id&&e.sourceHandle===id)]))}}}));
function BehaviorGallery(){
 const [items,,onNodesChange]=useNodesState(behaviorNodes);
 return <GraphRouteLayer scope="gallery-behavior"><div className="canvas" data-gallery-behavior="" style={{position:'relative',width:'100%',height:840,background:'var(--graph-canvas)'}}><ReactFlow nodes={items} edges={behaviorEdges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} nodesDraggable={false} defaultViewport={{x:70,y:20,zoom:1.5}} minZoom={.25} maxZoom={3} zoomOnDoubleClick={false} deleteKeyCode={null}><GraphRouteCrossings/><GraphZoomControls/></ReactFlow></div></GraphRouteLayer>;
}
function Gallery(){
 const [theme,setTheme]=useState<'light'|'dark'>('light'),[mode,setMode]=useState<'scene'|'flow'|'behavior'>('scene'),[reverse,setReverse]=useState(false);
 useEffect(()=>{document.documentElement.dataset.theme=theme;},[theme]);
 return <main style={{width:'100%',height:'100%',overflow:'hidden'}}><nav style={{height:56,display:'flex',gap:12,alignItems:'center',padding:'0 16px',background:'var(--flow-surface)',color:'var(--flow-text)'}}><strong>Disposable graph component gallery</strong><button data-gallery-mode="scene" onClick={()=>setMode('scene')}>Scene routes</button><button data-gallery-mode="flow" onClick={()=>setMode('flow')}>Flow internals</button><button data-gallery-mode="behavior" onClick={()=>setMode('behavior')}>Collision checks</button><button data-gallery-theme="" onClick={()=>setTheme(theme==='light'?'dark':'light')}>Theme: {theme}</button><button data-gallery-order="" onClick={()=>setReverse(!reverse)}>Edge order: {reverse?'reversed':'normal'}</button></nav>{mode==='scene'?<ReactFlowProvider><SceneGallery reverse={reverse}/></ReactFlowProvider>:mode==='behavior'?<ReactFlowProvider><BehaviorGallery/></ReactFlowProvider>:<FlowGallery/>}</main>;
}
createRoot(document.getElementById('root')!).render(<Gallery/>);
