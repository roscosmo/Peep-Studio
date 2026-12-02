import {useEffect,useRef,useState} from 'react';
import type {DocumentResult} from './model';
import type {Preview} from './preview';

export type Action=Record<string,any>&{kind:string};
export function debugVariableValue(state:Record<string,unknown>,scope:string,id:string){
 if(scope==='package')return (state.package_variables as Record<string,unknown>)?.[id];
 return (state.variables as {variable_id:string;value:unknown;scope?:{scope:string;variable_id:string}}[]|undefined)?.find(v=>v.scope?v.scope.scope===scope&&v.scope.variable_id===id:v.variable_id===id)?.value;
}
export function successfulDebugActions(preview:Preview|null|undefined){
 const debug=preview?.debugger;
 return debug&&['pending','committed'].includes(debug.outcome)?debug.executed.flatMap((step,index)=>step.kind==='action'&&step.completion==='completed_pending'&&step.result==='executed_pending'&&step.action?[{step,index,action:step.action as Action}]:[]):[];
}
export function presentationDuration(doc:DocumentResult,action:Action){
 if(action.kind==='object.play_effect')return Math.max(0,Number(action.duration_ms)||0);
 if(action.kind==='object.play_clip')return doc.document.animations?.find(a=>a.animation_id===action.animation_ref)?.frame_duration_ms.reduce((a,b)=>a+b,0)??0;
 if(action.kind==='presentation.start'){
  const group=doc.document.scenes.flatMap(s=>(s.machine_logic.presentation_groups as {groups:Action[]}|undefined)?.groups??[]).find(g=>g.group_id===action.group_ref);
  return Math.max(0,...(group?.members??[]).flatMap((m:Action)=>[m.animation_ref,...Object.values(m.directional_clips??{})]).map((id:string)=>doc.document.animations?.find(a=>a.animation_id===id)?.frame_duration_ms.reduce((a,b)=>a+b,0)??0));
 }return 0;
}
/** One finite UI audition per executed request. No preview RPCs or game ticks.
 * Re-reading a checkpoint cannot restart it. Cleanup cancels its sole RAF. */
export function useDebugPresentationClock(doc:DocumentResult|null|undefined,preview:Preview|null){
 const records=doc&&preview?.debugger?.outcome==='pending'?successfulDebugActions(preview).filter(r=>presentationDuration(doc,r.action)>0||r.action.kind==='object.cancel_clip'):[];
 const key=JSON.stringify(records.map(r=>[r.index,r.step.scene_id,r.step.instance_id,r.action]));
 const latest=useRef(records);latest.current=records;
 const starts=useRef(new Map<number,{identity:string;at:number}>()),[now,setNow]=useState(0);
 useEffect(()=>{
  const time=performance.now(),current=latest.current,indices=new Set(current.map(r=>r.index));
  for(const i of starts.current.keys())if(!indices.has(i))starts.current.delete(i);
  for(const r of current){const identity=JSON.stringify([r.step.scene_id,r.step.instance_id,r.action]);if(starts.current.get(r.index)?.identity!==identity)starts.current.set(r.index,{identity,at:time});}
  let frame=0,cancelled=false;const deadline=Math.max(time,...current.map(r=>starts.current.get(r.index)!.at+presentationDuration(doc!,r.action)));
  const tick=()=>{if(cancelled)return;const n=performance.now();setNow(n);if(n<deadline)frame=requestAnimationFrame(tick);};
  tick();return()=>{cancelled=true;cancelAnimationFrame(frame);};
 },[key,doc]);
 return new Map(records.map(r=>[r.index,Math.max(0,now-(starts.current.get(r.index)?.at??now))]));
}
export function debugActionFeedback(doc:DocumentResult,preview:Preview|null){
 const last=successfulDebugActions(preview).at(-1),debug=preview?.debugger;
 if(debug&&['pending','committed'].includes(debug.outcome)){
  const target=debug.executed.map((step,index)=>({step,index})).filter(({step})=>step.kind==='target'&&step.completion==='completed_pending'&&['apply','enqueue'].includes(step.operation??'')).at(-1);
  if(target&&target.index>(last?.index??-1)){
   const s=target.step;
   if(s.operation==='enqueue')return `Queued ${s.event_id}`;
   const write=s.spatial_write as {completed?:boolean;after?:{value:unknown}[]}|undefined;
   const value=s.after??(write?.completed?write.after?.[0]?.value:undefined);
   return `${s.property_ref??s.variable_ref??s.argument_ref}${value===undefined?' received':' = '+String(value)}`;
  }
 }
 if(!last)return '';
 const {action:a,step}=last,scene=doc.document.scenes.find(s=>s.scene_id===step.scene_id);
 const name=scene?.objects.find(o=>o.object_id===a.object_ref)?.display_name??a.object_ref??'';
 const named=(verb:string)=>`${verb}${name?' · '+name:''}`;
 if(a.kind==='set_variable'){
  const state=preview!.debugger!.pending??preview!.debugger!.committed;
  const value=debugVariableValue(state,a.variable_scope,a.variable_ref);
  return `${a.variable_ref}${value===undefined?' updated':' = '+String(value)}`;
 }
 if(['property.set','property.add','input.apply'].includes(a.kind)){
  const writes=(step.spatial_writes??[step.spatial_write]) as {completed?:boolean;after?:{reference:{property_id?:string};value:unknown}[]}[];
  const value=writes.filter(w=>w?.completed).flatMap(w=>w.after??[]).find(w=>w.reference.property_id===a.property_ref)?.value;
  return value!==undefined?`${a.property_ref} = ${value}`:`${a.property_ref} ${a.kind==='property.add'?'increased by '+a.value:a.kind==='input.apply'?'received '+a.argument_ref:'= '+a.value}`;
 }
 if(['send_event','send_input','emit_output'].includes(a.kind))return `Queued ${a.event_ref??'event'}`;
 if(a.kind.endsWith('_timer'))return `${a.timer_ref} · ${a.kind==='cancel_timer'?'cancelled':a.kind==='restart_timer'?'restarted':'started'}`;
 const labels:Record<string,string>={'object.set_visibility':a.visible?'Shown':'Hidden','object.set_frame':'Sprite changed','object.clear_frame':'Sprite restored','object.set_inversion':'Inversion '+a.mode,'object.select_visual':'Artwork selected','object.play_clip':'Clip started','object.cancel_clip':'Clip cancelled','object.play_effect':a.effect==='shake'?'Shake started':'Invert effect started','object.set_position':'Position set','object.move_by':'Moved','scene.set_inversion':'Scene inversion '+a.mode,'movement.start_checked':'Animated Move started','destination.move':'Moved to checked cell','facing.set':'Facing '+a.direction,'play_sfx':'SFX played','presentation.start':'Presentation started','interact_ahead':'Interaction requested','request_render':'Redrawn','camera.follow':'Camera following','camera.look_at':'Camera positioned','visibility.world':a.visible?'World shown':'World hidden','visibility.layer':a.visible?'Layer shown':'Layer hidden','visibility.group':a.visible?'Group shown':'Group hidden'};
 return named(labels[a.kind]??(a.kind.startsWith('world.')?'World position updated':a.kind));
}
