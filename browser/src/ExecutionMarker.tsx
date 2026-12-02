import {useLayoutEffect,useRef,useState} from 'react';
import {useNodesInitialized,useReactFlow,useViewport} from '@xyflow/react';
import type {DocumentResult,Scene} from './model';
import type {Preview} from './preview';
import {debugSource,debugExecutionLabel} from './debugger';
import type {OrdinaryFlows} from './ordinaryFlows';
import './ExecutionMarker.css';
import {debugActionFeedback} from './debugPresentation';

/** Read-only decoration of the OS's next authored operation. No selection,
 * layout, source mutation, frame polling or client-side execution. */
export function ExecutionMarker({document:doc,scene,preview,ordinaryFlows}:{document:DocumentResult;scene:Scene;preview:Preview|null;ordinaryFlows?:OrdinaryFlows}){
 const anchor=useRef<HTMLDivElement>(null),notice=useRef<HTMLSpanElement>(null),focused=useRef('');
 const [box,setBox]=useState<{x:number;y:number;width:number;height:number;label:string;labelX:number;labelY:number}|null>(null);
 const viewport=useViewport(),initialized=useNodesInitialized(),flow=useReactFlow();
 const next=preview?.debugger?.next;
 const feedback=debugActionFeedback(doc,preview);
 const key=next?JSON.stringify([next.scene_id,next.route_id,next.node_id,next.action_index,next.kind,next.operation,next.instance_id,next.group_id,next.group_member,next.instance_ref,next.output_id]):'';
 useLayoutEffect(()=>{
  const root=anchor.current?.closest('.react-flow');
  if(!root||!next||next.scene_id!==scene.scene_id){setBox(null);return;}
  const source=debugSource(doc,next),route=scene.machine_logic?.routes.find(r=>r.route_id===source?.routeId);
  const node=route?.response?.nodes.find(n=>n.node_id===source?.nodeId);
  const nodeElement=(id:string)=>root.querySelector<HTMLElement>(`.react-flow__node[data-id=${CSS.escape(id)}]`);
  const parts=next.node_id?.split('/')??[];
  let alias=node?.kind==='call'?String(node.flowchart_ref):undefined,inner=parts.length>2?parts.slice(2).join('/'):undefined;
  // Response-local flow boxes are editor projections of public response nodes.
  // Resolve their saved publication map rather than guessing name prefixes.
  for(const record of Object.values(ordinaryFlows??{})){
    if(record.scope!==next.behavior_id)continue;
    const call=record.calls.find(c=>c.route===next.route_id&&c.publishedNodes.some(n=>n.node_id===next.node_id));
    if(!call||!route?.response?.nodes.some(n=>n.node_id===call.call.node_id&&n.kind==='call'))continue;
    const index=call.publishedNodes.findIndex(n=>n.node_id===next.node_id);
    alias=record.definition.flowchart_id;inner=record.definition.nodes.filter(n=>!(n.kind==='return'&&n.output_ref))[index]?.node_id;
    break;
  }
  const chart=alias?nodeElement('f:'+alias):null;
  const label=debugExecutionLabel(doc,next);
  let target:Element|null=null;
  // The public return checkpoint names the selected output even when several
  // exits share a continuation. Prefer its boundary socket over the container.
  if(chart&&next.kind==='flow_return'&&typeof next.output_id==='string')target=chart.querySelector(`[data-flow-socket=${CSS.escape(next.output_id)}]`);
  if(!target&&chart&&inner)target=chart.querySelector(`[data-flow-node=${CSS.escape(inner)}]`);
  if(!target&&chart&&inner)target=chart.querySelector(`[data-flow-input=${CSS.escape(inner)}]`);
  const actionIndex=next.kind==='group'||(next.kind==='target'&&['apply','enqueue'].includes(next.operation??''))?0:next.action_index;
  if(!target&&source&&actionIndex!==undefined)target=root.querySelector(`[data-execution-route=${CSS.escape(source.routeId)}][data-execution-node=${CSS.escape(next.node_id??'')}][data-execution-action="${actionIndex}"] button`);
  if(!target&&node?.kind==='decision')target=nodeElement('b:'+source?.routeId);
  if(!target&&node?.kind==='target')target=nodeElement('b:'+source?.routeId);
  if(!target&&chart)target=chart;
  if(!target&&node?.scene_exit_ref)target=nodeElement('x:'+String(node.scene_exit_ref));
  if(!target&&next.kind==='terminal'&&node?.target_state)target=nodeElement('s:'+node.target_state);
  if(!target&&route&&next.kind!=='handler_complete'){
    const machine=preview?.machines?.find(m=>m.machine_id===route.machine_ref);
    const state=route.from_states.find(id=>id===machine?.state_id)??route.from_states[0];
    if(state){
      const card=nodeElement('s:'+state);
      target=next.kind==='handler'?card?.querySelector(`.peep-output[data-handleid=${CSS.escape(route.route_id)}]`)??card:card;
    }
  }
  if(next.kind==='handler_complete')target=null;
  const measure=()=>{
    const area=root.getBoundingClientRect(),rect=target?.getBoundingClientRect();
    const palette=root.closest('.canvas')?.querySelector('.palette')?.getBoundingClientRect();
    const statusX=palette?Math.max(18,palette.right-area.left+12):18;
    const layers=root.closest('.canvas')?.querySelector('.logic-layer-controls')?.getBoundingClientRect();
    const value=rect?{x:rect.x-area.x-5,y:rect.y-area.y-5,width:rect.width+10,height:rect.height+10,label:`Next: ${label}`}:{x:statusX,y:50,width:0,height:0,label:`Next: ${label}`};
    const labelWidth=Math.min(notice.current?.offsetWidth??320,Math.max(0,area.width-24)),labelHeight=notice.current?.offsetHeight??42;
    const top=layers?Math.max(12,layers.bottom-area.top+8):12;
    let labelX=Math.max(12,Math.min(value.x,area.width-labelWidth-12));
    let labelY=Math.max(top,Math.min(value.y-labelHeight-8,area.height-labelHeight-12));
    if(palette&&labelX<palette.right-area.left+8&&labelX+labelWidth>palette.left-area.left&&labelY<palette.bottom-area.top&&labelY+labelHeight>palette.top-area.top){
      labelX=Math.min(palette.right-area.left+12,area.width-labelWidth-12);
      if(labelX<palette.right-area.left+8)labelY=Math.max(labelY,palette.bottom-area.top+8);
    }
    const positioned={...value,labelX:labelX-value.x,labelY:labelY-value.y};
    setBox(old=>old&&Object.keys(positioned).every(k=>old[k as keyof typeof old]===positioned[k as keyof typeof positioned])?old:positioned);
    if(rect&&focused.current!==key&&initialized){
      focused.current=key;
      if(rect.left<area.left+20||rect.right>area.right-20||rect.top<area.top+45||rect.bottom>area.bottom-45){
        const p=flow.screenToFlowPosition({x:rect.x+rect.width/2,y:rect.y+rect.height/2});void flow.setCenter(p.x,p.y,{zoom:viewport.zoom});
      }
    }
  };
  if(chart)chart.setAttribute('data-execution-flow','');
  measure();const frame=requestAnimationFrame(measure),resize=new ResizeObserver(measure);resize.observe(root);if(target)resize.observe(target);
  return()=>{cancelAnimationFrame(frame);resize.disconnect();chart?.removeAttribute('data-execution-flow');};
 },[key,scene,doc,ordinaryFlows,viewport.x,viewport.y,viewport.zoom,initialized,flow,preview]);
 return <div ref={anchor} className="execution-marker-layer" aria-live="polite">{box&&<div className="execution-marker" data-execution-current="" data-execution-kind={next?.kind} data-execution-operation={next?.operation} data-execution-instance={String(next?.instance_id??next?.group_member??next?.instance_ref??'')} style={{left:box.x,top:box.y,width:box.width,height:box.height}}><span ref={notice} style={{left:box.labelX,top:box.labelY}}>{box.label}{feedback&&<small data-execution-result="">Applied: {feedback}</small>}</span></div>}</div>;
}
