import type {FlowDefinition,Scene,Route,Point} from './model';
import {flowPorts} from './flowGraph';
import {uses} from './flowAuthoring';
import {inputArguments} from './objectProperties';
import {gameplayGroups} from './gameplayGroups';

export type FlowDatum={id:string;label:string;type:'Object'|'Integer'|'Boolean';origin:string};
export const dataCueText=(data:FlowDatum[])=>data.slice(0,2).map(d=>d.label+' / '+d.type).join(' · ')+(data.length>2?' +'+(data.length-2):'');
export const dataCueDescription=(data:FlowDatum[])=>data.map(d=>d.label+' / '+d.type+' — '+d.origin).join('\n');
const intersect=(states:FlowDatum[][])=>states.length?states[0].filter(d=>states.every(s=>s.some(v=>v.id===d.id&&v.type===d.type&&v.origin===d.origin))):[];
export function flowReceivedData(s:Scene,d:FlowDefinition):FlowDatum[]{
 const calls=uses(s,d.flowchart_id);if(!calls.length)return [];
 return intersect(calls.map(({route,call})=>d.parameters.flatMap(p=>{const value=(call.arguments as Record<string,any>|undefined)?.[p.parameter_id],name=value?.received_argument_ref,type=inputArguments(s,route.route_id)[name];return name&&['int32','boolean'].includes(p.type)&&type===p.type?[{id:'received:'+name,label:'Received '+name,type:p.type==='boolean'?'Boolean' as const:'Integer' as const,origin:'Event '+route.event_ref}]:[];})));
}
/** Availability, not a new data runtime: every reachable incoming path must
 * supply the same value before it can be shown on a shared continuation. */
export function flowDataEdges(def:Pick<FlowDefinition,'root'|'nodes'>,initial:FlowDatum[]=[],groupName:(id:string)=>string=id=>id):Record<string,FlowDatum[]>{
 const nodes=new Map(def.nodes.map(n=>[n.node_id,n])),reachable=new Set<string>(),pending=[def.root];while(pending.length){const id=pending.pop()!;if(reachable.has(id)||!nodes.has(id))continue;reachable.add(id);pending.push(...flowPorts(nodes.get(id)!).map(p=>p.next));}
 const incoming=new Map<string,number>();for(const id of reachable)incoming.set(id,0);for(const id of reachable)for(const p of flowPorts(nodes.get(id)!))if(reachable.has(p.next))incoming.set(p.next,incoming.get(p.next)!+1);
 const contributions=new Map<string,FlowDatum[][]>([[def.root,[initial]]]),queue=incoming.get(def.root)===0?[def.root]:[],result:Record<string,FlowDatum[]>={'entry:next':initial};
 while(queue.length){const id=queue.shift()!,n=nodes.get(id)!,data=intersect(contributions.get(id)??[]);
  for(const port of flowPorts(n)){let next=data;
   if(n.kind==='target'){const capture='target:'+String(n.target_id??n.node_id);next=data.filter(d=>d.id!==capture);if(port.id==='when_found'&&n.group_ref&&n.group_ref!=='unconfigured'&&n.actor_ref&&n.actor_ref!=='unconfigured')next=[...next,{id:capture,label:'Found '+groupName(String(n.group_ref)),type:'Object',origin:'Condition '+n.node_id}];}
   result[id+':'+port.id]=next;if(!reachable.has(port.next))continue;const states=contributions.get(port.next)??[];states.push(next);contributions.set(port.next,states);if(states.length===incoming.get(port.next))queue.push(port.next);
  }
 }
 for(const id of reachable){const states=contributions.get(id);if(states&&states.length===incoming.get(id))result['join:'+id]=intersect(states);}
 return result;
}
export function routeAvailableData(s:Scene,r:Route,phase:'before'|'after'|'blocked'):FlowDatum[]{
 const initial=Object.entries(inputArguments(s,r.route_id)).map(([name,type])=>({id:'received:'+name,label:'Received '+name,type:type==='boolean'?'Boolean' as const:'Integer' as const,origin:'Event '+r.event_ref}));
 if(!r.response||phase==='before')return initial;
 const edges=flowDataEdges(r.response,initial,id=>gameplayGroups(s).find(g=>g.group_id===id)?.display_name??id),query=r.response.nodes.find(n=>n.kind==='target'&&edges[n.node_id+':when_found']);
 return query?edges[query.node_id+':'+(phase==='after'?'when_found':'when_missing')]??initial:initial;
}
export function dataCuePoint(points:Point[]){
 let best={x:points[0]?.x??0,y:points[0]?.y??0,length:0,horizontal:true};for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(length>best.length)best={x:(a.x+b.x)/2,y:(a.y+b.y)/2,length,horizontal:a.y===b.y};}return best;
}
