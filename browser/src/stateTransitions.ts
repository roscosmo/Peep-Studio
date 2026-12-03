import {continuationNext,retargetContinuation} from './continuations';
import type {Command,Route,Scene} from './model';
import {flowPorts,setFlowPort} from './flowGraph';
import {flowPlacements} from './flowPlacements';
import {moveActions,removeMoveAction} from './visualAuthoring';
import {editWorkspaceView} from './logicWorkspace';

type Slot={node?:string;port:string};
export function responsePath(route:Route,start:string|undefined){
 const nodes=route.response?.nodes??[],path:typeof nodes=[],seen=new Set<string>();
 while(start&&start!=='unconnected'&&!seen.has(start)){
  seen.add(start);const node=nodes.find(n=>n.node_id===start);if(!node)return null;path.push(node);
  if(node.kind==='return')return path;
  if(node.kind!=='actions'||typeof node.next!=='string')return null;start=node.next;
 }
 return null;
}
export function flowOutputPath(route:Route,alias:string,output:string){
 const call=route.response?.nodes.find(n=>n.kind==='call'&&n.flowchart_ref===alias);
 return call?responsePath(route,continuationNext((call.continuations as Record<string,unknown>)?.[output])):null;
}
export function pathRoute(route:Route,path:NonNullable<ReturnType<typeof responsePath>>):Route{return {...route,response:{root:path[0].node_id,nodes:path}};}
export function stateTransition(scene:Scene,edgeId:string){
 const [kind,routeId,...parts]=edgeId.split(':'),route=scene.machine_logic.routes.find(r=>r.route_id===routeId);
 if(!route?.response)return null;
 const call=route.response.nodes.find(n=>n.kind==='call'&&flowPlacements(scene).some(f=>f.flowchart_id===n.flowchart_ref)),decision=route.response.nodes.find(n=>n.kind==='target'||n.kind==='decision');
 if(kind==='pending-scene'&&parts.length>=3)return {kind:'pending' as const,edgeId,route,source:call?'f:'+String(call.flowchart_ref):parts.at(-1)!,target:{node_id:parts[1],kind:'draft'},slot:{port:'root'} as Slot,path:[],output:parts[0]};
 if(kind==='flow-in'||kind==='check'){
  const source=parts.at(-1),target=kind==='flow-in'?call:decision;
  return source&&target&&route.from_states.includes(source)?{kind:'input' as const,edgeId,route,source,target,slot:{port:'root'} as Slot,path:[],output:undefined}:null;
 }
 let slot:Slot={port:'root'},output:string|undefined;
 if(kind==='when_true'||kind==='when_false'){
  if(!decision)return null;slot={node:decision.node_id,port:decision.kind==='target'?(kind==='when_true'?'when_found':'when_missing'):kind};
 }else if(['route','scene-ending','blocked','output','pending-scene'].includes(kind)){
  if(call){output=kind==='blocked'?'blocked':kind==='output'?parts.join(':'):kind==='pending-scene'?parts[0]:'out';slot={node:call.node_id,port:'continuation:'+output};}
 }else return null;
 const from=slot.node?route.response.nodes.find(n=>n.node_id===slot.node):undefined;
 const start=from?flowPorts(from).find(p=>p.id===slot.port)?.next:route.response.root,path=responsePath(route,start);
 if(!path)return null;
 return {kind:'ending' as const,edgeId,route,source:call?'f:'+String(call.flowchart_ref):decision&&(kind==='when_true'||kind==='when_false')?'b:'+routeId:parts.at(-1)??route.from_states[0],target:path.at(-1)!,slot,path,output};
}
export function disconnectStateTransition(scene:Scene,edgeId:string):Command[]{
 const edge=stateTransition(scene,edgeId);if(!edge)throw Error('This transition is no longer connected.');
 const route=structuredClone(edge.route),response=route.response!;
 const stateSource=!edge.source.startsWith('f:')&&!edge.source.startsWith('b:');
 if(edge.kind==='input'||stateSource&&route.from_states.length>1){
  route.from_states=route.from_states.filter(id=>id!==edge.source);
  return [{kind:'scene.response.set',scene_id:scene.scene_id,route}];
 }
 if(edge.kind==='pending')return [];
 let slot=edge.slot;
 const counts=new Map<string,number>();for(const id of [response.root,...response.nodes.flatMap(n=>flowPorts(n).map(p=>p.next))])counts.set(id,(counts.get(id)??0)+1);
 let shared=false;
 for(const node of edge.path){
  if((counts.get(node.node_id)??0)>1){shared=true;break;}
  if(node.kind==='return')break;slot={node:node.node_id,port:'next'};
 }
 if(slot.node)setFlowPort(response.nodes.find(n=>n.node_id===slot.node)!,slot.port,'unconnected');else response.root='unconnected';
 if(!shared){
  const end=response.nodes.find(n=>n.node_id===edge.target.node_id)!;
  delete end.target_state;delete end.target_scene;delete end.scene_exit_ref;
  // Retain the existing unfinished primary endpoint; secondary endpoints have
  // no remaining references. Configured actions stay on their own path.
  if(edge.output&&edge.output!=='out'||edgeId.startsWith('when_false:'))response.nodes=response.nodes.filter(n=>n.node_id!==end.node_id);
 }
 return [{kind:'scene.response.set',scene_id:scene.scene_id,route}];
}

/** Detach the actions belonging to this visible wire before disconnecting it.
 * Shared continuations remain owned by the other incoming paths. */
export function disconnectKeepingActions(scene:Scene,edgeId:string){
 const edge=stateTransition(scene,edgeId);if(!edge)throw Error('This transition is no longer connected.');
 const stateSource=!edge.source.startsWith('f:')&&!edge.source.startsWith('b:');
 if(stateSource&&edge.route.from_states.length>1)return {edge,actions:[],commands:disconnectStateTransition(scene,edgeId)};
 const response=edge.route.response!,counts=new Map<string,number>();
 for(const id of [response.root,...response.nodes.flatMap(n=>flowPorts(n).map(p=>p.next))])counts.set(id,(counts.get(id)??0)+1);
 const candidates=edge.kind==='input'?moveActions(edge.route,'before'):edge.kind==='pending'?moveActions(edge.route,edge.output==='blocked'?'blocked':'after'):moveActions(pathRoute(edge.route,edge.path));
 const allowed=new Set<string>();
 for(const item of candidates){if((counts.get(item.nodeId)??0)>1)break;allowed.add(item.nodeId);}
 const actions=candidates.filter(item=>allowed.has(item.nodeId)).map(item=>({...item,action:structuredClone(item.action)}));
 let view=scene;
 // Remove from the end so the remaining indices keep their original identity.
 for(const item of [...actions].reverse())view=editWorkspaceView(view,removeMoveAction(view,edge.route.route_id,item.nodeId,item.index)).scene;
 const disconnected=disconnectStateTransition(view,edgeId);
 if(!disconnected.length&&actions.length)disconnected.push({kind:'scene.response.set',scene_id:scene.scene_id,route:view.machine_logic.routes.find(r=>r.route_id===edge.route.route_id)!});
 // Submit the final response only, avoiding intermediate invalid graphs.
 return {edge,actions,commands:disconnected};
}
/** Explicitly reconnect a staged response through a newly authored trigger. */
export function reattachResponse(scene:Scene,routeId:string,stagedId:string):Command[]{
 const source=scene.machine_logic.routes.find(r=>r.route_id===routeId),staged=scene.machine_logic.routes.find(r=>r.route_id===stagedId);
 if(!source||!staged||!source.from_states.length||staged.from_states.length)throw Error('Choose a staged response and a State trigger.');
 return [{kind:'scene.response.remove',scene_id:scene.scene_id,route_id:stagedId},{kind:'scene.response.set',scene_id:scene.scene_id,route:{...source,response:structuredClone(staged.response)}}];
}
