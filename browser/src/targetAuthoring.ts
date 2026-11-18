import {graphCommand,linearResponse,nextId,type Scene,type Route,type Command} from './model';
import {behaviors} from './behaviorAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {objectFacing} from './facingAuthoring';
import type {Arguments} from './objectProperties';
type Node=NonNullable<Route['response']>['nodes'][number];
export const targetCheck=(r:Route)=>r.response?.nodes.find(n=>n.kind==='target');
export function targetRecipients(s:Scene,r:Route,send:{instance_ref?:string;target_ref?:string}) {
 const all=behaviors(s),check=targetCheck(r);
 const ids=send.target_ref&&check?.target_id===send.target_ref?gameplayGroups(s).find(g=>g.group_id===check.group_ref)?.members.map(m=>m.instance_ref)??[]:send.instance_ref?[send.instance_ref]:[];
 return [...new Set(ids.map(id=>all.instances.find(i=>i.instance_id===id)?.behavior_ref))].flatMap(id=>{const b=all.behaviors.find(b=>b.behavior_id===id);return b?[b]:[];});
}
export function sendEvents(s:Scene,r:Route,send:{instance_ref?:string;target_ref?:string}) {
 const defs=targetRecipients(s,r,send),first=defs[0];
 return (first?.interface.inputs??[]).filter(id=>defs.every(b=>b.interface.inputs.includes(id))).map(id=>({id,name:(first!.machine_logic.events as {event_id:string;display_name?:string}[]).find(e=>e.event_id===id)?.display_name??id}));
}
export function sentFields(s:Scene,r:Route,send:{instance_ref?:string;target_ref?:string;event_ref?:string}):Arguments {
 const fields:Arguments={};for(const b of targetRecipients(s,r,send))for(const [name,type] of Object.entries(b.interface.input_arguments?.[send.event_ref??'']??{}))fields[name]=type;return fields;
}
export function completeSend(s:Scene,r:Route,send:{instance_ref?:string;target_ref?:string;event_ref?:string;arguments?:Record<string,number|boolean>},nodeId:string) {
 if(send.target_ref&&!linearResponse(r)?.afterActions.some(n=>n.node_id===nodeId))return false;
 const defs=targetRecipients(s,r,send);
 return !!defs.length&&defs.every(b=>b.interface.inputs.includes(send.event_ref??'')&&Object.entries(b.interface.input_arguments?.[send.event_ref??'']??{}).every(([key,type])=>type==='boolean'?typeof send.arguments?.[key]==='boolean':Number.isInteger(send.arguments?.[key])))&&Object.keys(send.arguments??{}).every(k=>defs.every(b=>!!b.interface.input_arguments?.[send.event_ref??'']?.[k]));
}
// Only the shared event signature is changed; receiving responses stay intact.
export function declareSentValue(s:Scene,r:Route,send:{instance_ref?:string;target_ref?:string;event_ref?:string},name:string,type:'int32'|'boolean') {
 const key=name.trim(),defs=targetRecipients(s,r,send),event=send.event_ref??'';
 if(!key||!defs.length||!sendEvents(s,r,send).some(e=>e.id===event))throw Error('Choose a receiver and event, then enter a value name.');
 const existing=defs.flatMap(b=>Object.keys(b.interface.input_arguments?.[event]??{})).find(k=>k.toLowerCase()===key.toLowerCase()),canonical=existing??key;
 for(const b of defs){const fields=b.interface.input_arguments?.[event]??{},match=Object.keys(fields).find(k=>k.toLowerCase()===key.toLowerCase());
  if(match&&(match!==canonical||fields[match]!==type))throw Error('This value already has a different name or type on a receiver. Existing declarations were preserved.');
  if(!match&&Object.keys(fields).length>=8)throw Error('This event already has eight values.');
 }
 const all=structuredClone(behaviors(s));for(const b of all.behaviors.filter(b=>defs.some(d=>d.behavior_id===b.behavior_id)))b.interface.input_arguments={...b.interface.input_arguments,[event]:{...b.interface.input_arguments?.[event],[canonical]:type}};
 const scene={...s,machine_logic:{...s.machine_logic,instance_behaviors:all}};
 return {scene,key:canonical,commands:[graphCommand(s,scene.machine_logic)]};
}
export function addTargetCheck(s:Scene,routeId:string):Command[] {
 const route=s.machine_logic.routes.find(r=>r.route_id===routeId),chain=route&&linearResponse(route);
 if(!route||!chain||chain.calls.length||chain.decision||route.machine_ref.startsWith('behavior.'))throw Error('Choose an ordinary response without an existing check.');
 const response=structuredClone(route.response!),id=nextId('find_object',response.nodes.map(n=>n.node_id));
 response.nodes.push({node_id:id,kind:'target',target_id:'selected',actor_ref:'unconfigured',group_ref:'unconfigured',search:{direction:'right',range:1,stop_on_terrain:true},when_found:{label:'Found',next:response.root},when_missing:{label:'Nothing found',next:'unconnected'}});response.root=id;
 return [{kind:'scene.response.set',scene_id:s.scene_id,route:{...route,response}}];
}
export function updateTarget(s:Scene,routeId:string,changes:Record<string,unknown>):Command[] {
 const route=s.machine_logic.routes.find(r=>r.route_id===routeId)!,response=structuredClone(route.response!),node=response.nodes.find(n=>n.kind==='target');if(!node)throw Error('Target check no longer exists.');Object.assign(node,changes);
 if((node.search as {direction:string}).direction==='facing'){const ref=objectFacing(s,String(node.actor_ref));if(ref)node.facing_ref=ref.reference_id;else node.facing_ref='unconfigured';}else delete node.facing_ref;
 return [{kind:'scene.response.set',scene_id:s.scene_id,route:{...route,response}}];
}
export function connectTarget(s:Scene,routeId:string,found:boolean,target:string|null):Command[] {
 const route=s.machine_logic.routes.find(r=>r.route_id===routeId)!,chain=linearResponse(route);if(!chain||!targetCheck(route))throw Error('This target response contains other branches; they have been preserved.');
 if(target&&!s.machine_logic.machines.find(m=>m.machine_id===route.machine_ref)?.states.includes(target))throw Error('Choose a State in this machine.');
 const response=structuredClone(route.response!),node=response.nodes.find(n=>n.kind==='target')!,old=found?chain.terminal:chain.blockedTerminal;let end:Node|undefined=response.nodes.find(n=>n.node_id===old?.node_id);
 if(!end){end={node_id:nextId('target_end',response.nodes.map(n=>n.node_id)),kind:'return'};response.nodes.push(end);}delete end.target_state;if(target)end.target_state=target;
 const actions=found?chain.afterActions:chain.blockedActions;if(actions.length)response.nodes.find(n=>n.node_id===actions.at(-1)!.node_id)!.next=end.node_id;else (node[found?'when_found':'when_missing'] as {next:string}).next=end.node_id;
 return [{kind:'scene.response.set',scene_id:s.scene_id,route:{...route,response}}];
}
