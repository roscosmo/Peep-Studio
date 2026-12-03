import {diagnostics} from './diagnostics';
import {placeFlowDataLabel,flowLabelAttachment} from './flowDataLabels';
import {FlowDataCue} from './FlowDataCue';
import {dataCueDescription,type FlowDatum} from './flowData';
import {GRAPH_ARROW_LENGTH,GRAPH_ARROW_HALF_WIDTH,GRAPH_STRAIGHTEN_SNAP_PX} from './graphVisuals';
import {connectFlowWire,flowArrowHit,extendFlowExit,flowBoundaryDrop,flowWireTarget,reconnectFlowWire,removeFlowExit} from './flowWireGestures';
import {GraphRoutePaint,GraphJumpPaint} from './GraphRoutePaint';
import {internalFlowRoutes,flowRouteFraction} from './flowRoutes';
import {routePoints,renderedRoute,moveSection,insertBend,type WireLayout} from './transitionRouting';
import {reachableFlowNodes} from './flowWorkspace';
import type {ActionTarget} from './stagedActions';
import {nearestActionPath,type ActionPathHit} from './actionDropGeometry';
import {TransitionActionIcon} from './TransitionActionIcon';
import {actionData} from './flowActions';
import {FLOW_SCALE,flowNodePosition} from "./flowGeometry";
import {memo,useEffect,useMemo,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import type {FlowDefinition,Point} from './model';
import {flowPorts,type FlowNode} from './flowGraph';
import {flowSocket,borderSide} from './flowBorder';
import {FlowSocket,type SocketRender} from './FlowSocket';
export type FlowCanvasProps={feedback?:(message:string)=>void;selectedEdge?:string;selectEdge?:(id?:string)=>void;labelPositions?:Record<string,Point>;commitLabel?:(id:string,position:Point)=>void;routes?:Record<string,WireLayout>;commitRoute?:(id:string,wire:WireLayout)=>void;dataValues?:Record<string,FlowDatum[]>;placeWorkspaceAction?:(client:Point)=>void;previewAction?:(nodeId:string,client:Point)=>ActionPathHit|null;dropAction?:(nodeId:string,client:Point,target?:ActionTarget)=>void;definition:FlowDefinition;labels?:Record<string,string>;positions:Record<string,Point>;sockets?:Record<string,Point>;boundaryConnections?:{input:boolean;outputs:Record<string,boolean>};tool?:string;setTool?:(tool:'select')=>void;selected?:string;select:(id:string)=>void;change:(def:FlowDefinition,sockets?:Record<string,Point>)=>void;place:(kind:string,point:Point)=>void;move:(id:string,p:Point)=>void;moveSocket?:(id:string,p:Point)=>void;renderSocket?:SocketRender;socketChanged?:()=>void;viewport?:{width:number;height:number};interactive?:boolean};
export const FlowCanvas=memo(function FlowCanvas(p:FlowCanvasProps){
 diagnostics.count('flow.renders');
 const svg=useRef<SVGSVGElement>(null),cleanup=useRef<()=>void>(()=>{}),suppressClick=useRef(false);
 const [labelDrafts,setLabelDrafts]=useState<Record<string,Point>>({});
 const savedLabelKey=JSON.stringify(p.labelPositions);
 useEffect(()=>setLabelDrafts({}),[savedLabelKey]);
 const [routeDrafts,setRouteDrafts]=useState<Record<string,WireLayout>>({});
 const [hoveredWire,setHoveredWire]=useState<string|null>(null),hoverTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const hoverLine=(id:string|null)=>{clearTimeout(hoverTimer.current);if(id)setHoveredWire(id);else hoverTimer.current=setTimeout(()=>setHoveredWire(null),250);};
 useEffect(()=>()=>clearTimeout(hoverTimer.current),[]);
 const [localSelectedWire,setLocalSelectedWire]=useState<string|null>(null),[error,setError]=useState('');
 const selectedWire=p.selectEdge?p.selectedEdge??null:localSelectedWire;
 const setSelectedWire=(id:string|null)=>{setLocalSelectedWire(id);p.selectEdge?.(id??undefined);};
 useEffect(()=>setLocalSelectedWire(null),[p.selected]);
 const changeWire=(source:string,port:string,to:string|null)=>{try{p.change(reconnectFlowWire(p.definition,source,port,to));setError('');}catch(e){setError((e as Error).message);}};
 type Wire={source:string;port:string;at:Point;start:Point;exit?:string;core?:boolean;moved:boolean;origin?:{source:string;port:string};target?:string};
 const wireRef=useRef<Wire|null>(null);
 const [wire,setWire]=useState<Wire|null>(null),[drafts,setDrafts]=useState<Record<string,Point>>({}),[socketDrafts,setSocketDrafts]=useState<Record<string,Point>>({});
 const interactive=p.interactive!==false;
 // Validate only when the hovered input/source changes, never once per pointer move.
 // Keep this transient state out of authored source, layout and project history.
 const wireTarget=useMemo(()=>{
  if(!wire?.target)return;
  try{connectFlowWire(p.definition,wire,wire.target);return 'valid' as const;}catch{return 'invalid' as const;}
 },[p.definition,wire?.target,wire?.source,wire?.port,wire?.exit,wire?.core]);
 const targetState=(id:string)=>wire?.target===id?wireTarget:undefined;
 const wireSource=(source:string,port:string)=>!!wire&&!wire.core&&(wire.origin?.source??wire.source)===source&&(wire.origin?.port??wire.port)===port;
 const inputAt=(e:{clientX:number;clientY:number})=>{const element=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-flow-input]');if(element&&svg.current?.parentElement?.contains(element))return element.getAttribute('data-flow-input')??undefined;
  const active=wireRef.current,root=svg.current?.parentElement;if(!active||!root)return;const origin=active.origin??active;
  const hit=nearestActionPath(root,{x:e.clientX,y:e.clientY},18,undefined,id=>id.startsWith('internal:')&&!id.endsWith(':'+origin.source+':'+origin.port));
  return hit?.flow?flowWireTarget(p.definition,hit.flow.source,hit.flow.port):undefined;
 };
 // Gesture refusals belong to the existing screen-space status bar, never the
 // zoomed chart. Retain no notice, timer or listener beyond this interaction.
 useEffect(()=>{
  if(!error||!interactive)return;
  p.feedback?.(error);
  const clear=()=>setError(''),key=(event:KeyboardEvent)=>{if(event.key==='Escape')clear();};
  const timer=window.setTimeout(clear,4000);
  window.addEventListener('pointerdown',clear,true);window.addEventListener('keydown',key,true);window.addEventListener('blur',clear);
  return()=>{window.clearTimeout(timer);window.removeEventListener('pointerdown',clear,true);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',clear);p.feedback?.('');};
 },[error,interactive,p.feedback]);
 useEffect(()=>{if(!interactive)setError('');},[interactive]);
 const tool=p.tool??'select',action=(n:FlowNode)=>n.kind==='actions'||n.kind==='send_input',width=(n:FlowNode)=>action(n)?40:200;
 useEffect(()=>{if(!interactive||tool!=='select')setLocalSelectedWire(null);},[interactive,tool]);
 const visible=p.definition.nodes.filter(n=>n.kind!=='return');
 const initial=(id:string,i:number)=>flowNodePosition(p.positions,id,i);
 // One uniform drawing scale; resizing changes extent, never glyph proportions.
 const size=p.viewport?{width:p.viewport.width/FLOW_SCALE,height:p.viewport.height/FLOW_SCALE}:{width:720,height:420};
 const point=(e:{clientX:number;clientY:number})=>{const matrix=svg.current!.getScreenCTM();if(!matrix)throw Error('Flow canvas is not visible.');const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return {x:q.x,y:q.y};};
 const pos=(id:string,i:number)=>drafts[id]??routed.actionPositions[id]??initial(id,i);
 const socket=(id:string)=>{const q=socketDrafts[id]??flowSocket(p.definition,id,p.sockets);return {x:q.x*size.width,y:q.y*size.height};};
 useEffect(()=>()=>cleanup.current(),[]);
 useEffect(()=>{setDrafts(old=>Object.fromEntries(Object.entries(old).filter(([id,q])=>p.positions[id]?.x!==q.x||p.positions[id]?.y!==q.y)));},[p.positions]);
 useEffect(()=>{setSocketDrafts({});},[p.sockets]);
 const savedRouteKey=JSON.stringify(p.routes);
 useEffect(()=>setRouteDrafts({}),[savedRouteKey]);
 const checkSocket=(position:Point,except?:string)=>{for(const id of ['in',...p.definition.outputs.map(o=>o.output_id)]){if(id===except)continue;const other=flowSocket(p.definition,id,p.sockets);if(Math.hypot((position.x-other.x)*size.width,(position.y-other.y)*size.height)*FLOW_SCALE<20)throw Error('Move this exit further from '+(id==='in'?'Entry':p.definition.outputs.find(o=>o.output_id===id)?.label??'the other exit')+'.');}};
 const cancelWire=()=>{wireRef.current=null;setWire(null);};
 const finishWire=(id:string)=>{const active=wireRef.current;if(!active)return;cancelWire();try{p.change(connectFlowWire(p.definition,active,id));setError('');}catch(error){setError((error as Error).message);}};
 const startWire=(source:string,port:string,e:ReactPointerEvent,exit?:string,core=false,origin?:{source:string;port:string})=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();svg.current?.focus();setSelectedWire(null);setError('');
  const old=p.definition.nodes.find(n=>n.node_id===(source==='exit'?'':flowWireTarget(p.definition,source,port)));
  if(!exit&&old?.kind==='return'&&(source==='join'||Number(p.definition.root===old.node_id)+p.definition.nodes.reduce((sum,n)=>sum+flowPorts(n).filter(p=>p.next===old.node_id).length,0)===1))exit=String(old.output_ref);
  const active={source,port,at:point(e),start:{x:e.clientX,y:e.clientY},exit,core,moved:false,origin};wireRef.current=active;setWire(active);
 };
 const startExit=(id:string,e:ReactPointerEvent)=>{const end=p.definition.nodes.find(n=>n.kind==='return'&&n.output_ref===id);if(!end)return;
  const incoming=[...(p.definition.root===end.node_id?[{source:'entry',port:'next'}]:[]),...p.definition.nodes.flatMap(n=>flowPorts(n).filter(p=>p.next===end.node_id).map(p=>({source:n.node_id,port:p.id})))];
  const from=incoming.length>1?{source:'join',port:end.node_id}:incoming[0]??{source:'exit',port:id};startWire(from.source,from.port,e,id,true);
 };
 useEffect(()=>{
  if(!wire)return;
  const cancel=()=>cancelWire();
  const update=(e:PointerEvent)=>{const active=wireRef.current;if(!active)return;const next={...active,at:point(e),target:inputAt(e),moved:active.moved||Math.hypot(e.clientX-active.start.x,e.clientY-active.start.y)>3};wireRef.current=next;setWire(next);};
  const release=(e:PointerEvent)=>{
   const active=wireRef.current;if(!active)return;
   const id=inputAt(e);
   if(!active.moved&&id){cancelWire();if(active.core&&active.exit)p.select(id);else setSelectedWire((active.origin?.source??active.source)+':'+(active.origin?.port??active.port));return;}if(id){finishWire(id);return;}if(!active.moved)return;
   const at=point(e),edge=flowBoundaryDrop(at,size,14/FLOW_SCALE),entry=socket('in'),nearEntry=Math.hypot(at.x-entry.x,at.y-entry.y)<24/FLOW_SCALE;
   cancelWire();
   if(edge&&nearEntry){setError('Entry starts the flow. Connect to a node input or another boundary position.');return;}
   try{if(edge&&!nearEntry){checkSocket(edge,active.exit);if(active.exit)p.moveSocket?.(active.exit,edge);else{const made=extendFlowExit(p.definition,active.source,active.port);p.change(made.definition,{[made.output]:edge});}}
    else if(active.core&&active.exit)p.change(removeFlowExit(p.definition,active.exit));else if(active.source==='exit')p.change(removeFlowExit(p.definition,active.port));else p.change(reconnectFlowWire(p.definition,active.origin?.source??active.source,active.origin?.port??active.port,null));setError('');
   }catch(error){setError((error as Error).message);}
  };
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}};
  window.addEventListener('pointermove',update);window.addEventListener('pointerup',release);window.addEventListener('pointercancel',cancel);
  window.addEventListener('blur',cancel);window.addEventListener('keydown',key,true);
  return ()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key,true);};
 },[wire?.source,wire?.port,p.definition,p.change]);
 useEffect(()=>{if(!interactive)cancelWire();},[interactive]);
 const sourcePoint:(source:string,port:string)=>Point=(source:string,port:string)=>{if(source==='entry')return socket('in');if(source==='exit')return socket(port);if(source==='join')return routed.joins.get(port)?.point??socket('in');const i=visible.findIndex(n=>n.node_id===source),n=visible[i],q=pos(source,i);return {x:q.x+(action(n)?20:width(n)),y:q.y+24+flowPorts(n).findIndex(v=>v.id===port)*22};};
 const routed=diagnostics.measure('flow.routeLayout',()=>internalFlowRoutes(p.definition,{...p.positions,...Object.fromEntries(Object.entries(drafts).filter(([id])=>!action(p.definition.nodes.find(n=>n.node_id===id)!)))},{...p.sockets,...socketDrafts},size,{...p.routes,...routeDrafts})),reached=reachableFlowNodes(p.definition);
 const disconnect=()=>{if(!selectedWire)return;const line=routed.routes.find(r=>r.id===selectedWire);if(line)changeWire(line.source,line.port,null);setSelectedWire(null);};
 const curve=(a:Point,b:Point,source:string)=>{const from=source==='entry'?routed.source('entry','next').side:'right',points=routePoints(a,b,from,'left');return {points,path:renderedRoute(points,'left').path};};
 const lines=routed.routes;
 const incoming=new Set([p.definition.root,...p.definition.nodes.flatMap(n=>flowPorts(n).map(port=>port.next))]),nodeIds=new Set(p.definition.nodes.map(n=>n.node_id));
 const crossingPeers=lines.map(line=>({id:'flow-route-'+line.id,points:line.points,path:line.path,arrow:line.arrow}));
 const lineColor=(id:string)=>p.dataValues?.[id]?.length?'var(--graph-data)':'var(--graph-route)';
 const boundaryLabels=['in',...p.definition.outputs.map(o=>o.output_id)].map(id=>{const b=socket(id),side=borderSide(flowSocket(p.definition,id,{...p.sockets,...socketDrafts})),name=id==='in'?'Entry':p.definition.outputs.find(o=>o.output_id===id)?.label??id,rows=name.match(/.{1,22}(?:\s|$)|.{1,22}/g)??[name],width=Math.min(22,name.length)*7,top=side==='top',bottom=side==='bottom',x=side==='left'?26:side==='right'?size.width-26:Math.max(10,Math.min(size.width-width-10,b.x+24)),raw=top?35:bottom?size.height-24-(rows.length-1)*16:b.y-18-(rows.length-1)*16,y=Math.max(44,Math.min(size.height-14-(rows.length-1)*16,raw));return {id,rows,width,x,y,end:side==='right'};});
 const labels:{id:string;data:FlowDatum[];x:number;y:number;anchor:Point;rect:{x:number;y:number;width:number;height:number}}[]=[];
 for(const line of lines){const data=p.dataValues?.[line.id]??[];if(!interactive||tool!=='select'||!data.length||selectedWire!==line.id&&hoveredWire!==line.id)continue;const at=placeFlowDataLabel(line.points,data,size,[...routed.obstacles,...Object.values(routed.actionPositions).map(q=>({...q,width:40,height:48})),...boundaryLabels.map(l=>({x:l.end?l.x-l.width:l.x,y:l.y-14,width:l.width,height:l.rows.length*16})),...lines.filter(other=>other.id!==line.id).flatMap(other=>other.points.slice(1).map((b,i)=>{const a=other.points[i];return {x:Math.min(a.x,b.x)-2,y:Math.min(a.y,b.y)-2,width:Math.abs(b.x-a.x)+4,height:Math.abs(b.y-a.y)+4};})),...labels.map(l=>l.rect)],[],labelDrafts[line.id]??p.labelPositions?.[line.id]);if(at)labels.push({id:line.id,data,...at});}
 const beginLabel=(id:string,e:ReactPointerEvent)=>{
  if(e.button!==0||tool!=='select'||!p.commitLabel)return;e.preventDefault();e.stopPropagation();setSelectedWire(id);
  const line=lines.find(l=>l.id===id)!,label=labels.find(l=>l.id===id)!,start=point(e),center={x:label.x,y:label.rect.y+label.rect.height/2},pointer=e.pointerId;let next:Point|undefined;
  const clear=()=>setLabelDrafts(old=>{const copy={...old};delete copy[id];return copy;});
  const cancel=()=>{cleanup.current();clear();};
  const update=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;event.preventDefault();const q=point(event);if(!next&&Math.hypot(q.x-start.x,q.y-start.y)<2)return;next=flowLabelAttachment(line.points,{x:center.x+q.x-start.x,y:center.y+q.y-start.y});setLabelDrafts(old=>({...old,[id]:next!}));};
  const finish=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;cleanup.current();if(event.type==='pointercancel'){clear();return;}if(next){suppressClick.current=true;p.commitLabel?.(id,next);}};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}};
  cleanup.current();window.addEventListener('pointermove',update,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('blur',cancel);window.addEventListener('keydown',key,true);
  cleanup.current=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key,true);};
 };
 const beginRoute=(line:typeof lines[number],index:number,e:ReactPointerEvent)=>{
  if(e.button!==0||tool!=='select'||!p.commitRoute)return;e.preventDefault();e.stopPropagation();setSelectedWire(line.id);svg.current?.focus();
  const original=line.points.map(q=>({...q})),start={x:e.clientX,y:e.clientY},pointer=e.pointerId,matrix=svg.current!.getScreenCTM(),snapDistance=GRAPH_STRAIGHTEN_SNAP_PX/((matrix?Math.hypot(matrix.a,matrix.b):1)||1);let next=original,moved=false;
  const saved=()=>({source:next[0],points:next.slice(1,-1)});
  const update=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;event.preventDefault();if(!moved&&Math.hypot(event.clientX-start.x,event.clientY-start.y)<3)return;moved=true;const q=point(event);next=moveSection(original,index,{x:Math.max(12,Math.min(size.width-12,q.x)),y:Math.max(44,Math.min(size.height-12,q.y))},undefined,undefined,undefined,snapDistance);setRouteDrafts(old=>({...old,[line.id]:saved()}));};
  const cancel=()=>{cleanup.current();setRouteDrafts(old=>{const copy={...old};delete copy[line.id];return copy;});};
  const finish=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;if(event.type==='pointercancel'){cancel();return;}cleanup.current();if(moved){suppressClick.current=true;p.commitRoute?.(line.id,saved());}};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}};
  cleanup.current();window.addEventListener('pointermove',update,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);
  cleanup.current=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);};
 };
 const arrows=lines.map(line=>{const end=line.points.at(-1)!,before=line.points.at(-2)!,dx=end.x-before.x,dy=end.y-before.y,length=Math.hypot(dx,dy)||1,v={x:dx/length,y:dy/length},gap=line.arrow?0:Math.min(GRAPH_ARROW_LENGTH*2.5,length*.6),tip={x:end.x-v.x*gap,y:end.y-v.y*gap},center={x:tip.x-v.x*GRAPH_ARROW_LENGTH/2,y:tip.y-v.y*GRAPH_ARROW_LENGTH/2},base={x:tip.x-v.x*GRAPH_ARROW_LENGTH,y:tip.y-v.y*GRAPH_ARROW_LENGTH};return {line,tip,center,path:`M${tip.x} ${tip.y} L${base.x-v.y*GRAPH_ARROW_HALF_WIDTH} ${base.y+v.x*GRAPH_ARROW_HALF_WIDTH} L${base.x+v.y*GRAPH_ARROW_HALF_WIDTH} ${base.y-v.x*GRAPH_ARROW_HALF_WIDTH} Z`};});
 const beginMove=(n:FlowNode,i:number,e:ReactPointerEvent)=>{
  if(e.button!==0)return;e.stopPropagation();e.preventDefault();setSelectedWire(null);p.select(n.node_id);p.setTool?.('select');if(wire)return;
  const q=pos(n.node_id,i),at=point(e),offset={x:at.x-q.x,y:at.y-q.y},pointer=e.pointerId;let next=q,lastClient={x:e.clientX,y:e.clientY},outside=false,target:ActionPathHit|null=null;
  const update=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;event.preventDefault();const r=point(event);lastClient={x:event.clientX,y:event.clientY};const bounds=svg.current!.getBoundingClientRect();outside=action(n)&&(event.clientX<bounds.left-15||event.clientX>bounds.right+15||event.clientY<bounds.top-15||event.clientY>bounds.bottom+15);if(action(n))target=p.previewAction?.(n.node_id,lastClient)??null;next=outside?{x:r.x-offset.x,y:r.y-offset.y}:{x:Math.max(20,Math.min(size.width-width(n)-20,r.x-offset.x)),y:Math.max(50,Math.min(size.height-80,r.y-offset.y))};setDrafts(old=>({...old,[n.node_id]:next}));};
  const finish=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;cleanup.current();if(event.type==='pointercancel')setDrafts(old=>{const copy={...old};delete copy[n.node_id];return copy;});p.previewAction?.(n.node_id,{x:-100000,y:-100000});if(event.type!=='pointercancel'&&(next.x!==q.x||next.y!==q.y)){if(action(n)&&p.dropAction){p.dropAction(n.node_id,lastClient,target??undefined);setDrafts(old=>{const copy={...old};delete copy[n.node_id];return copy;});}else p.move(n.node_id,next);}};
  const cancel=()=>{cleanup.current();setDrafts(old=>{const copy={...old};delete copy[n.node_id];return copy;});p.previewAction?.(n.node_id,{x:-100000,y:-100000});};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}};
  cleanup.current();window.addEventListener('pointermove',update,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);cleanup.current=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);};
 };
 // Caller wiring owns boundary activity when supplied; standalone charts use actual internal links.
 const boundaryConnected=(id:string)=>{
  if(p.boundaryConnections)return id==='in'?p.boundaryConnections.input:p.boundaryConnections.outputs[id]===true;
  if(id==='in')return p.definition.nodes.some(n=>n.node_id===p.definition.root);
  return p.definition.nodes.some(n=>n.kind==='return'&&n.output_ref===id&&(p.definition.root===n.node_id||p.definition.nodes.some(source=>flowPorts(source).some(port=>port.next===n.node_id))));
 };
 const render:SocketRender=p.renderSocket??((id,q,handlers,state)=><button className="flow-boundary-core" data-flow-socket={id} data-flow-socket-kind={state?.kind} data-flow-connected={state?.connected?'true':'false'} style={{left:`${q.x*100}%`,top:`${q.y*100}%`}} aria-label={`${id} socket`} {...handlers}/>);
 return <div className={`flow-internal ${interactive?"nodrag nopan":"flow-overview"}`} style={{width:p.viewport?.width??size.width,height:p.viewport?.height??size.height}} onPointerDown={e=>{if(interactive)e.stopPropagation();}} onClick={e=>{if(interactive||suppressClick.current){e.stopPropagation();suppressClick.current=false;}}}>
 <svg tabIndex={interactive?0:-1} onKeyDown={e=>{if(e.key==='Escape'){setSelectedWire(null);setError('');}if((e.key==='Delete'||e.key==='Backspace')&&selectedWire){e.preventDefault();e.stopPropagation();disconnect();}}} style={{pointerEvents:interactive?"auto":"none"}} ref={svg} preserveAspectRatio="xMinYMin meet" viewBox={`0 0 ${size.width} ${size.height}`} onPointerDown={e=>{if(e.button!==0||e.target!==svg.current)return;setSelectedWire(null);if(tool==='action'&&p.placeWorkspaceAction){suppressClick.current=true;p.placeWorkspaceAction({x:e.clientX,y:e.clientY});p.setTool?.('select');}else if(['variable','condition','grid','property','target'].includes(tool)){const q=point(e);p.place(tool==='condition'?'variable':tool,{x:Math.max(20,Math.min(size.width-220,q.x)),y:Math.max(50,Math.min(size.height-80,q.y))});p.setTool?.('select');}else if(wire)cancelWire();}}>
 <text className="flow-canvas-title" x="18" y="28" pointerEvents="none">{p.definition.display_name}</text>
 {lines.map(line=><g key={line.id} onPointerEnter={()=>hoverLine(line.id)} onPointerLeave={()=>hoverLine(null)} opacity={wire?.moved&&(wire.origin?.source??wire.source)===line.source&&(wire.origin?.port??wire.port)===line.port ? .35 : 1}><GraphRoutePaint id={'flow-route-'+line.id} color={lineColor(line.id)} path={line.path} points={line.points} jumps={false} className="flow-inner-wire" arrow={line.arrow} selected={selectedWire===line.id}/><path data-flow-edge={line.id} data-flow-destination={line.target} data-flow-to={line.wireTarget} data-flow-actions={JSON.stringify(line.actions.map(a=>({nodeId:a.nodeId,fraction:a.fraction})))} data-flow-input={line.actions.length||action(p.definition.nodes.find(n=>n.node_id===line.wireTarget)!||{kind:'return'})?line.wireTarget:undefined} d={line.path} fill="none" stroke="transparent" strokeWidth={24/FLOW_SCALE} onClick={e=>{e.stopPropagation();svg.current?.focus();if(tool==='action'){const q=point(e),previous=line.actions.filter(a=>a.fraction<flowRouteFraction(line.points,q)).at(-1);p.place('action:'+(previous?.nodeId??line.source)+':'+(previous?'next':line.port),{x:q.x-20,y:q.y-24});p.setTool?.('select');}else setSelectedWire(line.id);}}><title>{dataCueDescription(p.dataValues?.[line.id]??[])}</title></path></g>)}
 {interactive&&tool==='select'&&lines.flatMap(line=>line.points.slice(0,-1).map((a,index)=>{const b=line.points[index+1];return <path key={line.id+':segment:'+index} data-flow-segment={line.id} onPointerEnter={()=>hoverLine(line.id)} onPointerLeave={()=>hoverLine(null)} data-flow-segment-index={index} data-flow-input={line.actions.length||action(p.definition.nodes.find(n=>n.node_id===line.wireTarget)!||{kind:'return'})?line.wireTarget:undefined} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} fill="none" stroke="transparent" strokeWidth="14" style={{cursor:a.y===b.y?'ns-resize':'ew-resize'}} onPointerDown={e=>beginRoute(line,index,e)} onDoubleClick={e=>{e.stopPropagation();const q=insertBend(line.points,index);p.commitRoute?.(line.id,{source:q[0],points:q.slice(1,-1)});}}/>;}))}
 {[...routed.joins].map(([id,join])=><circle key={id} className="flow-inner-socket" data-flow-join={id} data-flow-wire-source={wireSource('join',id)||undefined} cx={join.point.x} cy={join.point.y} r={3} fill={lineColor('join:'+id)} pointerEvents="none"/>)}
 {/* Selected labels paint above bridges; they must not change crossing ownership. */}
 {lines.map(line=><GraphJumpPaint key={'jumps:'+line.id} id={'flow-route-'+line.id} color={lineColor(line.id)} path={line.path} points={line.points} peers={crossingPeers} background="var(--flow-canvas-fill,#edf2ee)" arrow={line.arrow} selected={selectedWire===line.id} avoid={[...routed.obstacles,...Object.values(routed.actionPositions).map(p=>({...p,width:40,height:48}))]}/>)}
 {wire?.at&&(()=>{const a=sourcePoint(wire.source,wire.port),route=curve(a,wire.at,wire.source);return <g data-flow-pending-wire="" pointerEvents="none"><GraphRoutePaint id="~flow-pending" color={lineColor(wire.source+':'+wire.port)} path={route.path} points={route.points} jumps={false} pending className="flow-inner-wire"/><GraphJumpPaint id="~flow-pending" color={lineColor(wire.source+':'+wire.port)} path={route.path} points={route.points} peers={crossingPeers} background="var(--flow-canvas-fill,#edf2ee)" pending avoid={routed.obstacles}/></g>;})()}
 {visible.map((n,i)=>{const q=pos(n.node_id,i),ports=flowPorts(n),label=p.labels?.[n.node_id]??n.label??(n.kind==='target'?'Find object':n.kind==='send_input'?'Send event':action(n)?'Action':'Condition');return <g key={n.node_id} transform={`translate(${q.x},${q.y})`}>
 <rect data-flow-staged={!reached.has(n.node_id)?true:undefined} strokeDasharray={!reached.has(n.node_id)?'8 5':undefined} data-flow-node={n.node_id} data-flow-wire-target={targetState(n.node_id)} x={action(n)?6:0} y={action(n)?10:0} width={action(n)?28:200} height={action(n)?28:Math.max(50,ports.length*22+12)} transform={action(n)?'rotate(45 20 24)':undefined} rx={action(n)?3:10} fill={n.kind==='decision'||n.kind==='target'?'var(--flow-condition-fill)':n.kind==='actions'&&(!(n.actions as unknown[])?.length||!!actionData(p.definition).actionDrafts?.[n.node_id])?'var(--flow-unfinished-fill)':'var(--flow-action-fill)'} stroke={p.selected===n.node_id?'var(--flow-selection)':'var(--flow-node-border)'} strokeWidth="2" onPointerDown={e=>beginMove(n,i,e)}/><text x={action(n)?20:15} textAnchor={action(n)?'middle':undefined} y="29" fontSize={action(n)?14:11} fill={action(n)?'var(--flow-text)':'var(--flow-condition-text)'} pointerEvents="none">{action(n)?'':String(label).length>24?<>{String(label).match(/.{1,24}(?:\s|$)|.{1,24}/g)?.slice(0,3).map((line,i)=><tspan key={i} x="15" y={15+i*13}>{line.trim()}</tspan>)}</>:String(label)}</text>{action(n)&&<foreignObject x={12} y={16} width={16} height={16} pointerEvents="none"><span style={{display:'flex',alignItems:'center',justifyContent:'center',width:16,height:16,fontSize:11,color:'var(--flow-text)'}}><TransitionActionIcon kind={n.kind==='send_input'?'send_event':String((n.actions as Record<string,unknown>[])?.[0]?.kind??'studio.unconfigured')}/></span></foreignObject>}<title>{String(label)}</title>{action(n)&&p.selected===n.node_id&&<text x="20" y="62" textAnchor="middle" fontSize="11" fill="currentColor">{String(label)}</text>}
 {!action(n)&&ports.map((port,j)=><g key={port.id}>{!action(n)&&<text x={width(n)-10} y={17+j*22} textAnchor="end" fontSize="10" fill="var(--flow-condition-text)">{port.label}</text>}<circle className="flow-inner-socket" data-flow-output={n.node_id+':'+port.id} data-flow-connected={nodeIds.has(port.next)} data-flow-wire-source={wireSource(n.node_id,port.id)||undefined} cx={width(n)} cy={24+j*22} r={7} fill="var(--flow-output)" onPointerDown={e=>startWire(n.node_id,port.id,e)}/></g>)}
 {!action(n)&&<circle className="flow-inner-socket" data-flow-input={n.node_id} data-flow-connected={incoming.has(n.node_id)} data-flow-wire-target={targetState(n.node_id)} cx="0" cy="24" r="8" fill="var(--flow-input)" onPointerDown={e=>{e.stopPropagation();finishWire(n.node_id);}}/>}
 </g>;})}
 {arrows.filter(a=>!a.line.arrow).map(a=><path key={'direction:'+a.line.id} data-flow-direction={a.line.id} d={a.path} fill={lineColor(a.line.id)} pointerEvents="none"/>)}
 {interactive&&arrows.map(({line,center})=><polygon key={'arrow:'+line.id} data-flow-arrow={line.id} data-flow-input={line.target==='unconnected'?undefined:line.target} points={flowArrowHit(center,arrows.map(a=>a.center),10/FLOW_SCALE).map(p=>p.x+','+p.y).join(' ')} fill="transparent" style={{cursor:'grab'}} onPointerDown={e=>{if(wireRef.current&&line.target!=='unconnected'){e.stopPropagation();finishWire(line.target);}else startWire(line.wireSource,line.wirePort,e,undefined,false,{source:line.source,port:line.port});}}/>)}
 {labels.map(label=><FlowDataCue key={'data:'+label.id} edge={label.id} data={label.data} x={label.x} y={label.y} onPointerEnter={()=>hoverLine(label.id)} onPointerLeave={()=>hoverLine(null)} onPointerDown={interactive&&tool==='select'?e=>beginLabel(label.id,e):undefined}/>)}
 {wire&&(()=>{const edge=flowBoundaryDrop(wire.at,size,14/FLOW_SCALE);return edge?<circle data-flow-exit-preview="" cx={edge.x*size.width} cy={edge.y*size.height} r={8/FLOW_SCALE} fill="none" stroke="var(--graph-route)" strokeWidth="2" strokeDasharray="4 3" pointerEvents="none"/>:null;})()}
 {boundaryLabels.map(({id,rows,x,y,end})=><text key={'label:'+id} data-flow-boundary-label={id} x={x} y={y} textAnchor={end?'end':'start'} fontSize="13" fill="var(--flow-text)" pointerEvents="none">{rows.map((row,i)=><tspan key={i} x={x} dy={i?16:0}>{row.trim()}</tspan>)}</text>)}
 </svg>
 {['in',...p.definition.outputs.map(o=>o.output_id)].map(id=>{const output=p.definition.outputs.find(o=>o.output_id===id),returnNode=p.definition.nodes.find(n=>n.kind==='return'&&n.output_ref===id);return <FlowSocket key={id} id={id} label={output?.label??id} connected={boundaryConnected(id)} position={flowSocket(p.definition,id,p.sockets)} changed={q=>{setSocketDrafts(old=>({...old,[id]:q}));p.socketChanged?.();}} move={q=>{try{checkSocket(q,id);p.moveSocket?.(id,q);setError('');}catch(error){setError((error as Error).message);setSocketDrafts(old=>{const next={...old};delete next[id];return next;});}}} direct={id!=='in'} render={render} internal={{...(returnNode?{'data-flow-input':returnNode.node_id}:{}),'data-flow-wire-source':(id==='in'?wireSource('entry','next'):wire?.core&&wire.exit===id)||undefined,'data-flow-wire-target':returnNode?targetState(returnNode.node_id):undefined,onPointerDown:e=>{e.stopPropagation();if(id==='in')startWire('entry','next',e);else if(returnNode){if(wireRef.current)finishWire(returnNode.node_id);else startExit(id,e);}}}}/>;})}
 </div>;
});
