import type {Command,Scene,FlowDefinition} from './model';
import {stateTransition} from './stateTransitions';
import {moveActions,actionPhaseForEdge} from './visualAuthoring';
import {flowTransition} from './flowRoutes';

export function transitionActionSlots(scene:Scene,id:string){
 const edge=stateTransition(scene,id);
 if(!edge)return [];
 return edge.kind==='ending'?edge.path.flatMap(n=>n.kind==='actions'?(n.actions as Record<string,unknown>[]).map((action,index)=>({nodeId:n.node_id,index,action})):[]):moveActions(edge.route,actionPhaseForEdge(id));
}
export function reorderTransitionAction(scene:Scene,id:string,index:number,direction:-1|1):Command[]{
 const edge=stateTransition(scene,id),slots=transitionActionSlots(scene,id),a=slots[index],b=slots[index+direction];
 if(!edge||!a||!b)return [];
 const route=structuredClone(edge.route),nodes=route.response!.nodes;
 const first=nodes.find(n=>n.node_id===a.nodeId)!.actions as Record<string,unknown>[],second=nodes.find(n=>n.node_id===b.nodeId)!.actions as Record<string,unknown>[];
 [first[a.index],second[b.index]]=[second[b.index],first[a.index]];
 return [{kind:'scene.response.set',scene_id:scene.scene_id,route}];
}
export function flowTransitionActions(def:FlowDefinition,id:string){
 const edge=flowTransition(def,id);
 return (edge?.actions??[]).flatMap<{node:FlowDefinition['nodes'][number];index:number;action:Record<string,unknown>|null}>(nodeId=>{const node=def.nodes.find(n=>n.node_id===nodeId)!;return node.kind==='actions'?(node.actions as Record<string,unknown>[]).map((action,index)=>({node,index,action})): [{node,index:0,action:null}];});
}
export function reorderFlowTransitionAction(def:FlowDefinition,id:string,index:number,direction:-1|1){
 const slots=flowTransitionActions(def,id),a=slots[index],b=slots[index+direction];
 if(!a||!b)return def;
 const result=structuredClone(def);
 if(a.action&&b.action){
  const first=result.nodes.find(n=>n.node_id===a.node.node_id)!.actions as unknown[],second=result.nodes.find(n=>n.node_id===b.node.node_id)!.actions as unknown[];
  [first[a.index],second[b.index]]=[second[b.index],first[a.index]];
 }else{
  // Keep the chain's first node identity (including junction references), and
  // express mixed send-input/action sequences as individual ordered nodes.
  const edge=flowTransition(def,id)!;
  const ordered=[...slots];[ordered[index],ordered[index+direction]]=[ordered[index+direction],ordered[index]];
  const ids=[...edge.actions],used=new Set(def.nodes.map(n=>n.node_id));
  while(ids.length<ordered.length){let n=1;while(used.has('ordered_action_'+n))n++;const key='ordered_action_'+n;used.add(key);ids.push(key);}
  result.nodes=result.nodes.filter(n=>!edge.actions.includes(n.node_id));
  ordered.forEach((slot,i)=>result.nodes.push({...structuredClone(slot.node),node_id:ids[i],next:i+1<ordered.length?ids[i+1]:edge.target,...(slot.action?{kind:'actions',actions:[structuredClone(slot.action)]}:{})}));
 }
 return result;
}
