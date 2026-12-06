import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ReactFlow,ReactFlowProvider,Handle,Position,type NodeProps,type Edge} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../browser/src/styles.css';
import {ActionEdge} from '../browser/src/LogicCanvas';
import {portPoint,type StatePort} from '../browser/src/stateConnections';
import {incomingArrow} from '../browser/src/graphArrowGeometry';
import type {WireLayout} from '../browser/src/transitionRouting';

const state={x:200,y:120,width:300,height:250},flow={x:750,y:430,width:200,height:120};
const folded:WireLayout={source:{x:200,y:200},points:[{x:220,y:200},{x:220,y:310}]};
function Card({id}:NodeProps){return <div style={{width:'100%',height:'100%',background:'var(--flow-surface)',border:'3px solid var(--flow-border)',borderRadius:16,color:'var(--flow-text)',display:'grid',placeItems:'center'}}>
 {id==='state'?'State':'Flow'}
 <Handle type="source" id="out-left" position={Position.Left} style={{top:80}}/>
 <Handle type="source" id="out-right" position={Position.Right}/>
 <Handle type="target" id="left" position={Position.Left} style={{top:190}}/>
 <Handle type="target" id="right" position={Position.Right}/>
 <Handle type="target" id="bottom" position={Position.Bottom}/>
 </div>;}
const nodes=[{id:'state',type:'card',position:state,style:{width:state.width,height:state.height},data:{}},{id:'flow',type:'card',position:flow,style:{width:flow.width,height:flow.height},data:{}}],nodeTypes={card:Card},edgeTypes={actions:ActionEdge};
function Fixture(){
 const [wire,setWire]=useState<WireLayout|undefined>(folded),[port,setPort]=useState<StatePort>('entry-free-7600:left'),[reverseWire,setReverseWire]=useState<WireLayout|undefined>(),[reversePort,setReversePort]=useState<StatePort>('entry-free-7600:left');
 const [commits,setCommits]=useState(0),[selected,setSelected]=useState(''),[withActions,setWithActions]=useState(false),[actionFractions,setActionFractions]=useState([.2,.4]);
 const target=(p:StatePort)=>{const side=p.split(':')[1] as 'left'|'right'|'bottom';return {...incomingArrow({center:portPoint(p,state),width:16,height:16},side,['route'],'route').tip,side,bounds:state,node:'state'};};
 const snap=(p:{x:number;y:number})=>target(p.x>state.x+state.width-30?'entry-free-5000:right':p.y>state.y+state.height-30?'entry-free-5000:bottom':'entry-free-7600:left');
 const obstacles=[{id:'state',...state},{id:'flow',...flow}];
 const data=(id:string,self:boolean,p:StatePort,w:WireLayout|undefined)=>({actions:[],peers:[id],editable:true,active:selected===id,self,bounds:self?state:undefined,endpointBounds:{source:self?state:flow,target:state},obstacles,socket:{center:portPoint(p,state),width:16,height:16},wire:w,selectWire:()=>setSelected(id),commitPositions:()=>{},commitWire:(next:WireLayout)=>{(self?setWire:setReverseWire)(next);setCommits(n=>n+1);},previewArrow:snap,moveArrow:(point:{x:number;y:number},placement:{wire:WireLayout})=>{const next=snap(point),p=`entry-free-${next.side==='left'?7600:5000}:${next.side}` as StatePort;(self?setPort:setReversePort)(p);(self?setWire:setReverseWire)(placement.wire);setCommits(n=>n+1);}});
 const reverseData={...data('reverse',false,reversePort,reverseWire),...(withActions?{actions:[0,1].map(index=>({routeId:'reverse',nodeId:'actions',index,kind:'object.move_by',label:'Move '+(index+1),selected:false,select:()=>{}})),fractions:actionFractions,moveArrow:(point:{x:number;y:number},placement:{wire:WireLayout;fractions:number[]})=>{data('reverse',false,reversePort,reverseWire).moveArrow(point,placement);setActionFractions(placement.fractions);}}:{})};
 const edges:Edge[]=[{id:'self',type:'actions',source:'state',sourceHandle:'out-left',target:'state',targetHandle:port.split(':')[1],data:data('self',true,port,wire)},{id:'reverse',type:'actions',source:'flow',sourceHandle:'out-right',target:'state',targetHandle:reversePort.split(':')[1],data:reverseData}];
 useEffect(()=>{Object.assign(window,{routingFixture:{wire,port,reverseWire,reversePort,commits,selected},addActions:()=>setWithActions(true),restore:()=>{setWire(folded);setPort('entry-free-7600:left');setCommits(0);},reopen:()=>{setWire(wire&&JSON.parse(JSON.stringify(wire)));setReverseWire(reverseWire&&JSON.parse(JSON.stringify(reverseWire)));}});});
 return <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} defaultViewport={{x:20,y:20,zoom:1}} nodesDraggable={false} minZoom={1} maxZoom={1} zoomOnDoubleClick={false} deleteKeyCode={null}/>;
}
document.documentElement.dataset.theme='light';
createRoot(document.getElementById('fixture')!).render(<ReactFlowProvider><div style={{position:'absolute',inset:0,background:'var(--graph-canvas)'}}><Fixture/></div></ReactFlowProvider>);
