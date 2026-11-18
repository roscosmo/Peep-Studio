import {gridEntities} from "./gridAuthoring";
import {nextId,type Scene,type Command,type Route} from './model';
import {behaviors,objectBehavior} from './behaviorAuthoring';
export type GameplayGroup={group_id:string;display_name:string;input_ref:string;members:{entity_ref:string;instance_ref:string}[];eligible_when?:{property_ref:string;value:boolean}};
export const gameplayGroups=(s:Scene):GameplayGroup[]=>(s.gameplay_groups as {groups:GameplayGroup[]}|undefined)?.groups??[];
export function groupInputs(s:Scene,g:GameplayGroup){
 const all=behaviors(s),defs=g.members.map(m=>all.behaviors.find(b=>b.behavior_id===all.instances.find(i=>i.instance_id===m.instance_ref)?.behavior_ref));
 const first=defs[0];return (first?.interface.inputs??[]).filter(id=>defs.every(b=>b?.interface.inputs.includes(id))).map(id=>({id,name:(first!.machine_logic.events as {event_id:string;display_name:string}[]).find(e=>e.event_id===id)?.display_name??id}));
}
export function setGroup(s:Scene,group:GameplayGroup):Command{return {kind:'scene.gameplay_group.set',scene_id:s.scene_id,group};}
export function newGroup(s:Scene){const group:GameplayGroup={group_id:nextId('group',gameplayGroups(s).map(g=>g.group_id)),display_name:'New group',input_ref:'unconfigured',members:[]};return {group,commands:[setGroup(s,group)]};}
export function duplicateEnemy(s:Scene,entityId:string,position:{x:number;y:number}):Command[]{
 const source=objectBehavior(s,entityId);if(!source)throw Error('Choose an object with a behaviour to duplicate its complete setup.');
 const objects=gridEntities(s),original=objects.find(o=>o.entity_id===entityId);
 if(!original)throw Error('Object no longer exists.');
 const identity=nextId('instance',[...behaviors(s).instances.map(i=>i.instance_id),...objects.map(o=>o.entity_id),...s.objects.map(o=>o.object_id)]);
 const base=(original.display_name.replace(/ \d+$/,'').trim()||'Object').slice(0,90);
 let number=2;const used=new Set(objects.map(o=>o.display_name.toLocaleLowerCase()));
 while(used.has(`${base} ${number}`.toLocaleLowerCase()))number++;
 const name=`${base} ${number}`;
 return [{kind:'scene.actor.duplicate',scene_id:s.scene_id,source_instance_ref:source.instance_id,instance_id:identity,position:{column:position.x,row:position.y},copy_connections:false},
 {kind:'scene.entity.set',scene_id:s.scene_id,entity_id:identity,changes:{display_name:name}}];
}
// Group dispatch is a response node in the public source, presented as an action diamond.
// This projection never reaches the worker; ordinary event sends remain queued sends.
export function projectGroupActions(s:Scene):Scene{return {...s,machine_logic:{...s.machine_logic,routes:s.machine_logic.routes.map(r=>({...r,response:r.response?{...r.response,nodes:r.response.nodes.map(n=>['send_input','input.apply'].includes(n.kind)?{node_id:n.node_id,kind:'actions',actions:[Object.fromEntries(Object.entries(n).filter(([key])=>!['node_id','next'].includes(key)))],next:n.next}:n.kind==='group'?{node_id:n.node_id,kind:'actions',actions:[{kind:'studio.group',group_ref:n.group_ref}],next:n.next}:n)}:undefined}))}};}
export function serializeGroupActions(commands:Command[]):Command[]{
 const result=structuredClone(commands);
 const convert=(r:Route)=>{if(!r.response)return;const used=r.response.nodes.map(n=>n.node_id);
 r.response.nodes=r.response.nodes.flatMap(n=>{
  if(n.kind!=='actions'||!Array.isArray(n.actions)||!n.actions.some(a=>['studio.group','send_input','input.apply'].includes(a.kind)))return [n];
  const chunks:typeof r.response.nodes=[];let pending:Record<string,unknown>[]=[];
  const push=(node:typeof n)=>{const id=chunks.length?nextId('group_segment',used):n.node_id;used.push(id);chunks.push({...node,node_id:id});};
  for(const a of n.actions){if(['studio.group','send_input','input.apply'].includes(a.kind)){if(pending.length){push({node_id:'',kind:'actions',actions:pending});pending=[];}push(a.kind==='studio.group'?{node_id:'',kind:'group',group_ref:a.group_ref}:{...a,node_id:''});}else pending.push(a);}
  if(pending.length)push({node_id:'',kind:'actions',actions:pending});
  chunks.forEach((c,i)=>c.next=chunks[i+1]?.node_id??n.next);return chunks;
 });};
 for(const c of result){if(c.kind==='scene.response.set')convert(c.route as Route);if(c.kind==='scene.machines.set')for(const r of (c.machine_logic as Scene['machine_logic']).routes)convert(r);}
 return result;
}

export function groupMemberChange(scene:Scene,groupId:string,entityId:string,index?:number):Command[] {
 const group=gameplayGroups(scene).find(g=>g.group_id===groupId),instance=objectBehavior(scene,entityId);
 if(!group||!instance)throw Error('Choose an object with a behaviour.');
 if(index===undefined&&group.members.some(m=>m.entity_ref===entityId))return [];
 const members=group.members.filter(m=>m.entity_ref!==entityId);
 if(members.length>=8)throw Error('This group already has eight members.');
 members.splice(Math.max(0,Math.min(index??members.length,members.length)),0,{entity_ref:entityId,instance_ref:instance.instance_id});
 return [setGroup(scene,{...group,members})];
}
export function removeGroupMember(scene:Scene,groupId:string,entityId:string):Command[] {
 const group=gameplayGroups(scene).find(g=>g.group_id===groupId);if(!group)return [];
 return [setGroup(scene,{...group,members:group.members.filter(m=>m.entity_ref!==entityId)})];
}
export const objectDragType='application/x-peep-object';
