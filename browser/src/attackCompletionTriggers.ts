import {addNamedEventTrigger} from './NamedEventTrigger';
import type {Scene,Logic} from './model';
export const completionReceiverKey=(value:any)=>`${value?.machine_ref??''}:${value?.event_ref??''}`;
export function attackCompletionBindings(draft:any,kind:string):any[]{return kind==='presentation'?[draft.completion,...(draft.members??[]).map((m:any)=>m.completion).filter(Boolean)]:Object.values(draft.completion??{});}
export function attachAttackCompletionTriggers(scene:Scene,graph:Logic,bindings:any[],receivers:Record<string,string>):Logic{
 let next=graph;
 for(const value of bindings){
  if(!value?.machine_ref||!value?.event_ref)continue; // Instance completion bindings are preserved.
  const state=receivers[completionReceiverKey(value)];
  const existing=next.routes.filter(r=>r.machine_ref===value.machine_ref&&r.event_ref===value.event_ref);
  if(!state){if(existing.some(r=>r.from_states.length))continue;throw Error('Choose a receiving State for the completion event.');}
  if(!next.machines.some(m=>m.machine_id===value.machine_ref&&m.states.includes(state))||!scene.states.some(s=>s.state_id===state))throw Error('The receiving State must belong to the receiving machine. Choose it again.');
  if(existing.some(r=>r.from_states.includes(state)))continue;
  next=addNamedEventTrigger({...scene,machine_logic:next},state,value.event_ref,'')[0].machine_logic as Logic;
 }
 return next;
}
