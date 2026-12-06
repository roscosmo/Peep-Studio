import type {DocumentResult} from './model';
import {behaviorKey,behaviors} from './behaviorAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {gridEntities} from './gridAuthoring';
export type DebugMode = 'logic' | 'state' | 'run';
export type DebugLocation = {scene_id:string;kind:string;route_id?:string;node_id?:string;action_index?:number;instance_id?:string;behavior_id?:string;operation?:string};
export type DebugCheckpoint = DebugLocation & Record<string,unknown>;
export type DebugSnapshot = {
  debug_revision:number; source_revision:number; mode:DebugMode;
  startup_complete:boolean; outcome:string; reason:string; transaction?:string;
  next:DebugCheckpoint|null; executed:DebugCheckpoint[];
  pending:Record<string,unknown>|null; committed:Record<string,unknown>;
  queued_deliveries:unknown[]; locations:DebugLocation[]; breakpoints:DebugLocation[];
  host_audio_stop_required?:boolean;
};
export type DebugCommand = {command:string; [key:string]:unknown};
export function debugExecutionLabel(document:DocumentResult,next:DebugCheckpoint):string {
  const scene=document.document.scenes.find(s=>s.scene_id===next.scene_id);
  const group=scene?gameplayGroups(scene).find(g=>g.group_id===next.group_id):undefined;
  const instanceId=next.instance_id??next.group_member??next.instance_ref;
  const instance=scene?behaviors(scene).instances.find(i=>i.instance_id===instanceId):undefined;
  const entityId=instance?.entity.owner_id??next.entity_ref;
  const member=scene?gridEntities(scene).find(e=>e.entity_id===entityId)?.display_name:undefined;
  const who=member??(typeof instanceId==='string'?instanceId:undefined);
  if(next.kind==='group'){
    const name=group?.display_name??String(next.group_id??'group');
    if(next.operation==='member')return `${next.eligible===false?'Skip':'Send to'} ${who??'member'} · ${name}`;
    if(next.operation==='member_complete')return `${who??'Member'} complete · ${name}`;
    return next.operation==='complete'?`${name} complete`:`Send to ${name}`;
  }
  const route=scene?.machine_logic.routes.find(r=>r.route_id===next.route_id);
  const responseEvent=(scene?.machine_logic.events as {event_id:string;display_name?:string}[]|undefined)?.find(e=>e.event_id===route?.event_ref);
  if(next.kind==='handler_complete')return `Finish current response${responseEvent?' · '+(responseEvent.display_name??responseEvent.event_id):''} (commit pending changes)`;
  if(next.kind==='terminal'){
    const node=route?.response?.nodes.find(n=>n.node_id===next.node_id);
    const state=scene?.states.find(s=>s.state_id===node?.target_state);
    if(state)return `Enter ${state.display_name} (pending)`;
  }
  const label=next.operation==='scene_entry'?'Scene entry':next.kind==='handler'?'Input response':next.kind==='handler_complete'?'Response complete':next.kind==='terminal'?'State / Stay':next.kind==='action'?`Action ${(next.action_index??0)+1}`:next.kind==='flow_return'?'Return to caller':next.kind==='decision'?'Condition':next.kind==='target'?(next.operation==='apply'?'Receive value':next.operation==='enqueue'?'Send input':'Check group in range'):next.kind==='time'?'Advance time':next.kind==='timer'?'Timer':next.kind==='call'?'Enter flowchart':next.kind==='lifecycle'?'Scene / menu change':'Logic';
  return who?`${who} · ${label}`:label;
}
export function debugLocationLabel(location:DebugLocation):string {
  return [location.instance_id,location.route_id,location.node_id,
    location.action_index===undefined?undefined:`action ${location.action_index+1}`,
    location.operation??location.kind].filter(Boolean).join(' · ');
}
export function sameDebugLocation(a:DebugLocation,b:DebugLocation):boolean {
  return (['scene_id','kind','route_id','node_id','action_index','instance_id','behavior_id','operation'] as const).every(k=>a[k]===b[k]);
}
export function debugSource(document:DocumentResult,location:DebugLocation){
  const scene=document.document.scenes.find(s=>s.scene_id===location.scene_id);
  if(!scene||!location.route_id)return null;
  const behavior=location.behavior_id?behaviors(scene).behaviors.find(b=>b.behavior_id===location.behavior_id):undefined;
  const route=(behavior?.machine_logic??scene.machine_logic)?.routes.find(r=>r.route_id===location.route_id);
  if(!route)return null;
  const nodeId=location.node_id?.split('/')[0];
  return {sceneId:scene.scene_id,routeId:behavior?behaviorKey(behavior.behavior_id,route.route_id):route.route_id,nodeId:route.response?.nodes.some(n=>n.node_id===nodeId)?nodeId:undefined};
}
