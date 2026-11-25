import type {ActionTarget} from './stagedActions';
import type {ActionPathHit} from './actionDropGeometry';
import {TransitionActionIcon} from './TransitionActionIcon';
import {actionData} from './flowActions';
import {FLOW_SCALE,flowNodePosition} from "./flowGeometry";
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import type {FlowDefinition,Point} from './model';
import {flowPorts,wireFlow,type FlowNode} from './flowGraph';
import {borderPoint,flowSocket,borderSide} from './flowBorder';
import {FlowSocket,type SocketRender} from './FlowSocket';
export type FlowCanvasProps={placeWorkspaceAction?:(client:Point)=>void;previewAction?:(nodeId:string,client:Point)=>ActionPathHit|null;dropAction?:(nodeId:string,client:Point,target?:ActionTarget)=>void;definition:FlowDefinition;labels?:Record<string,string>;positions:Record<string,Point>;sockets?:Record<string,Point>;tool?:string;setTool?:(tool:'select')=>void;selected?:string;select:(id:string)=>void;change:(def:FlowDefinition)=>void;place:(kind:string,point:Point)=>void;move:(id:string,p:Point)=>void;moveSocket?:(id:string,p:Point)=>void;renderSocket?:SocketRender;socketChanged?:()=>void;viewport?:{width:number;height:number};interactive?:boolean};
export function FlowCanvas(p:FlowCanvasProps){
 const svg=useRef<SVGSVGElement>(null),cleanup=useRef<()=>void>(()=>{}),suppressClick=useRef(false);
 const [wire,setWire]=useState<{source:string;port:string;at?:Point}|null>(null),[drafts,setDrafts]=useState<Record<string,Point>>({}),[socketDrafts,setSocketDrafts]=useState<Record<string,Point>>({});
 const interactive=p.interactive!==false;
 const tool=p.tool??'select',action=(n:FlowNode)=>n.kind==='actions'||n.kind==='send_input',width=(n:FlowNode)=>action(n)?40:200;
 const visible=p.definition.nodes.filter(n=>n.kind!=='return');
 const initial=(id:string,i:number)=>flowNodePosition(p.positions,id,i);
 // One uniform drawing scale; resizing changes extent, never glyph proportions.
 const size=p.viewport?{width:p.viewport.width/FLOW_SCALE,height:p.viewport.height/FLOW_SCALE}:{width:720,height:420};
 const point=(e:{clientX:number;clientY:number})=>{const matrix=svg.current!.getScreenCTM();if(!matrix)throw Error('Flow canvas is not visible.');const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return {x:q.x,y:q.y};};
 const pos=(id:string,i:number)=>drafts[id]??initial(id,i);
 const socket=(id:string)=>{const q=socketDrafts[id]??flowSocket(p.definition,id,p.sockets);return {x:q.x*size.width,y:q.y*size.height};};
 useEffect(()=>()=>cleanup.current(),[]);
 useEffect(()=>{setDrafts(old=>Object.fromEntries(Object.entries(old).filter(([id,q])=>p.positions[id]?.x!==q.x||p.positions[id]?.y!==q.y)));},[p.positions]);
 useEffect(()=>{setSocketDrafts({});},[p.sockets]);
 const finishWire=(id:string)=>{if(!wire)return;setWire(null);p.change(wireFlow(p.definition,wire.source,wire.port,id));};
 useEffect(()=>{
  if(!wire)return;
  const cancel=()=>setWire(null);
  const release=(e:PointerEvent)=>{
   const element=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-flow-input]');
   const id=element&&svg.current?.parentElement?.contains(element)?element.getAttribute('data-flow-input'):null;
   setWire(null);
   if(id)p.change(wireFlow(p.definition,wire.source,wire.port,id));
  };
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}};
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',cancel);
  window.addEventListener('blur',cancel);window.addEventListener('keydown',key,true);
  return ()=>{window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key,true);};
 },[wire?.source,wire?.port,p.definition,p.change]);
 useEffect(()=>{if(!interactive)setWire(null);},[interactive]);
 const startWire=(source:string,port:string,e:ReactPointerEvent)=>{if(e.button!==0)return;e.stopPropagation();setWire({source,port,at:point(e)});};
 const sourcePoint=(source:string,port:string)=>{if(source==='entry')return socket('in');const i=visible.findIndex(n=>n.node_id===source),n=visible[i],q=pos(source,i);return {x:q.x+width(n),y:q.y+24+flowPorts(n).findIndex(v=>v.id===port)*22};};
 const destinationPoint=(id:string)=>{const node=p.definition.nodes.find(n=>n.node_id===id);if(!node)return null;if(node.kind==='return')return socket(String(node.output_ref));const i=visible.indexOf(node),q=pos(id,i);return {x:q.x,y:q.y+24};};
 const curve=(a:Point,b:Point,source:string,target?:string)=>{
  const inward=(id:string)=>{const side=borderSide(flowSocket(p.definition,id,{...p.sockets,...socketDrafts}));return side==='left'?{x:1,y:0}:side==='right'?{x:-1,y:0}:side==='top'?{x:0,y:1}:{x:0,y:-1};};
  const from=source==='entry'?inward('in'):{x:1,y:0};
  const node=p.definition.nodes.find(n=>n.node_id===target);
  const to=node?.kind==='return'?inward(String(node.output_ref)):{x:-1,y:0};
  const length=Math.min(65,Math.hypot(b.x-a.x,b.y-a.y)*.25);
  return `M${a.x} ${a.y} C${a.x+from.x*length} ${a.y+from.y*length} ${b.x+to.x*length} ${b.y+to.y*length} ${b.x} ${b.y}`;
 };
 const beginMove=(n:FlowNode,i:number,e:ReactPointerEvent)=>{
  if(e.button!==0)return;e.stopPropagation();e.preventDefault();p.select(n.node_id);p.setTool?.('select');if(wire)return;
  const q=pos(n.node_id,i),at=point(e),offset={x:at.x-q.x,y:at.y-q.y},pointer=e.pointerId;let next=q,lastClient={x:e.clientX,y:e.clientY},outside=false,target:ActionPathHit|null=null;
  const update=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;event.preventDefault();const r=point(event);lastClient={x:event.clientX,y:event.clientY};const bounds=svg.current!.getBoundingClientRect();outside=action(n)&&(event.clientX<bounds.left-15||event.clientX>bounds.right+15||event.clientY<bounds.top-15||event.clientY>bounds.bottom+15);if(action(n))target=p.previewAction?.(n.node_id,lastClient)??null;next=outside?{x:r.x-offset.x,y:r.y-offset.y}:{x:Math.max(20,Math.min(size.width-width(n)-20,r.x-offset.x)),y:Math.max(50,Math.min(size.height-80,r.y-offset.y))};setDrafts(old=>({...old,[n.node_id]:next}));};
  const finish=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;cleanup.current();if(event.type==='pointercancel')setDrafts(old=>{const copy={...old};delete copy[n.node_id];return copy;});p.previewAction?.(n.node_id,{x:-100000,y:-100000});if(event.type!=='pointercancel'&&(next.x!==q.x||next.y!==q.y)){if(action(n)&&p.dropAction&&(outside||target)){p.dropAction(n.node_id,lastClient,target??undefined);setDrafts(old=>{const copy={...old};delete copy[n.node_id];return copy;});}else p.move(n.node_id,next);}};
  const cancel=()=>{cleanup.current();setDrafts(old=>{const copy={...old};delete copy[n.node_id];return copy;});p.previewAction?.(n.node_id,{x:-100000,y:-100000});};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}};
  cleanup.current();window.addEventListener('pointermove',update,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);cleanup.current=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);};
 };
 const render:SocketRender=p.renderSocket??((id,q,handlers)=><button className="flow-boundary-core" data-flow-socket={id} style={{left:`${q.x*100}%`,top:`${q.y*100}%`}} aria-label={`${id} socket`} {...handlers}/>);
 return <div className={`flow-internal ${interactive?"nodrag nopan":"flow-overview"}`} style={{width:p.viewport?.width??size.width,height:p.viewport?.height??size.height}} onPointerDown={e=>{if(interactive)e.stopPropagation();}} onClick={e=>{if(interactive||suppressClick.current){e.stopPropagation();suppressClick.current=false;}}} onPointerMove={e=>{if(wire)setWire({...wire,at:point(e)});}}>
 <svg style={{pointerEvents:interactive?"auto":"none"}} ref={svg} preserveAspectRatio="xMinYMin meet" viewBox={`0 0 ${size.width} ${size.height}`} onPointerDown={e=>{if(e.button!==0||e.target!==svg.current)return;if(tool==='action'&&p.placeWorkspaceAction){suppressClick.current=true;p.placeWorkspaceAction({x:e.clientX,y:e.clientY});p.setTool?.('select');}else if(tool==='output'){p.place('output',borderPoint({x:point(e).x/size.width,y:point(e).y/size.height}));p.setTool?.('select');}else if(['variable','condition','grid','property','target'].includes(tool)){const q=point(e);p.place(tool==='condition'?'variable':tool,{x:Math.max(20,Math.min(size.width-220,q.x)),y:Math.max(50,Math.min(size.height-80,q.y))});p.setTool?.('select');}else if(wire)setWire(null);}}>
 <text className="flow-canvas-title" x="18" y="28" pointerEvents="none">{p.definition.display_name}</text>
 {[{source:'entry',ports:[{id:'next',next:p.definition.root,label:''}]},...visible.map(n=>({source:n.node_id,ports:flowPorts(n)}))].flatMap(({source,ports})=>ports.map(port=>{const end=destinationPoint(port.next);if(!end)return null;const a=sourcePoint(source,port.id),d=curve(a,end,source,port.next);return <g key={source+port.id}><path d={d} className="flow-inner-wire"/><path data-flow-edge={source+':'+port.id} data-flow-to={port.next} d={d} fill="none" stroke="transparent" strokeWidth="14" onClick={e=>{if(tool==='action'){const q=point(e);p.place('action:'+source+':'+port.id,{x:q.x-20,y:q.y-24});p.setTool?.('select');}}}/></g>;}))}
 {wire?.at&&(()=>{const a=sourcePoint(wire.source,wire.port);return <path data-flow-pending-wire="" d={curve(a,wire.at,wire.source)} className="flow-inner-wire" pointerEvents="none"/>;})()}
 {visible.map((n,i)=>{const q=pos(n.node_id,i),ports=flowPorts(n),label=p.labels?.[n.node_id]??n.label??(n.kind==='target'?'Find object':n.kind==='send_input'?'Send event':action(n)?'Action':'Condition');return <g key={n.node_id} transform={`translate(${q.x},${q.y})`}>
 <rect data-flow-node={n.node_id} x={action(n)?6:0} y={action(n)?10:0} width={action(n)?28:200} height={action(n)?28:Math.max(50,ports.length*22+12)} transform={action(n)?'rotate(45 20 24)':undefined} rx={action(n)?3:10} fill={n.kind==='decision'||n.kind==='target'?'#ffdf64':n.kind==='actions'&&(!(n.actions as unknown[])?.length||!!actionData(p.definition).actionDrafts?.[n.node_id])?'#ffb5b5':'#e9eeee'} stroke={p.selected===n.node_id?'#168ac0':'#5b756a'} strokeWidth="2" onPointerDown={e=>beginMove(n,i,e)}/><text x={action(n)?20:15} textAnchor={action(n)?'middle':undefined} y="29" fontSize={action(n)?14:11} fill="#152c25" pointerEvents="none">{action(n)?'':String(label).length>24?<>{String(label).match(/.{1,24}(?:\s|$)|.{1,24}/g)?.slice(0,3).map((line,i)=><tspan key={i} x="15" y={15+i*13}>{line.trim()}</tspan>)}</>:String(label)}</text>{action(n)&&<foreignObject x={12} y={16} width={16} height={16} pointerEvents="none"><span style={{display:'flex',alignItems:'center',justifyContent:'center',width:16,height:16,fontSize:11,color:'#152c25'}}><TransitionActionIcon kind={n.kind==='send_input'?'send_event':String((n.actions as Record<string,unknown>[])?.[0]?.kind??'studio.unconfigured')}/></span></foreignObject>}<title>{String(label)}</title>{action(n)&&p.selected===n.node_id&&<text x="20" y="62" textAnchor="middle" fontSize="11" fill="currentColor">{String(label)}</text>}
 {ports.map((port,j)=><g key={port.id}>{!action(n)&&<text x={width(n)-10} y={17+j*22} textAnchor="end" fontSize="10" fill="#183f35">{port.label}</text>}<circle data-flow-output={n.node_id+':'+port.id} cx={width(n)} cy={24+j*22} r={action(n)?5:7} fill={action(n)?'transparent':wire?.source===n.node_id&&wire.port===port.id?'#ffa327':'#48a2cf'} onPointerDown={e=>startWire(n.node_id,port.id,e)}/></g>)}
 <circle data-flow-input={n.node_id} cx="0" cy="24" r="8" fill={action(n)?'transparent':'#83d299'} onPointerDown={e=>{e.stopPropagation();finishWire(n.node_id);}}/>
 </g>;})}
 </svg>
 {['in',...p.definition.outputs.map(o=>o.output_id)].map(id=>{const output=p.definition.outputs.find(o=>o.output_id===id),returnNode=p.definition.nodes.find(n=>n.kind==='return'&&n.output_ref===id);return <FlowSocket key={id} id={id} label={output?.label??id} position={flowSocket(p.definition,id,p.sockets)} changed={q=>{setSocketDrafts(old=>({...old,[id]:q}));p.socketChanged?.();}} move={q=>p.moveSocket?.(id,q)} render={render} internal={{...(returnNode?{'data-flow-input':returnNode.node_id}:{}),onPointerDown:e=>{e.stopPropagation();if(id==='in')startWire('entry','next',e);else if(returnNode){if(wire)finishWire(returnNode.node_id);else p.select(returnNode.node_id);}}}}/>;})}
 </div>;
}
