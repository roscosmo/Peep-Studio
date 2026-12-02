import {continuationNext,retargetContinuation} from './continuations';
import {linearResponse,connectRoute,type Command,type DocumentResult,type Scene,type Route} from './model';
import type {Point} from './model';
import {triggerLabel} from './authoringFeedback';
import {definitionFor} from './flowAuthoring';
export type ExitNames=Record<string,string>;
export const exitNameKey=(sceneId:string,exitId:string)=>sceneId+':'+exitId;
export function exitName(scene:Scene,exit:SceneExit,names:ExitNames={}){return names[exitNameKey(scene.scene_id,exit.scene_exit_id)]??exit.display_name;}
export function namedExit(names:ExitNames,sceneId:string,id:string,name:string):ExitNames{
 const value=name.trim();if(!value||value.length>96)throw Error('Exit name must contain 1–96 characters.');
 return {...names,[exitNameKey(sceneId,id)]:value};
}
export type SceneExit={scene_exit_id:string;display_name:string;target_scene:string};
export const sceneExits=(scene:Scene):SceneExit[]=>Array.isArray(scene.scene_exits)?scene.scene_exits as SceneExit[]:[];
export const exitHandle=(sceneId:string,exitId:string)=>`exit:${sceneId}:${exitId}`;
export const SCENE_CARD_WIDTH=320,SCENE_CARD_HEIGHT=240;
export const sceneCardHeight=(scene:Scene)=>SCENE_CARD_HEIGHT+16*Math.max(0,(scene.machine_logic?.machines.length??1)-1);
export function defaultSceneExitPoint(index:number):Point{
 if(index<2)return {x:index===0?.25:.75,y:1};
 index-=2;
 const side=Math.floor(index/9),n=(index%9+1)/10;
 return side===0?{x:1,y:n}:side===1?{x:n,y:1}:side===2?{x:n,y:0}:{x:0,y:n>=.5?n+.1:n};
}
export function freeSceneExitPoint(occupied:Point[]):Point|undefined{
 const candidates=[{x:.5,y:1},...Array.from({length:35},(_,i)=>defaultSceneExitPoint(i))];
 return candidates.find(p=>!occupied.some(q=>Math.hypot((q.x-p.x)*SCENE_CARD_WIDTH,(q.y-p.y)*SCENE_CARD_HEIGHT)<40));
}
export function exitUses(scene:Scene,id:string,doc?:DocumentResult){
 return (scene.machine_logic?.routes??[]).flatMap(route=>{
  const machine=scene.machine_logic.machines.find(m=>m.machine_id===route.machine_ref);
  const states=(route.from_states??[]).map(id=>(scene.states??[]).find(s=>s.state_id===id)?.display_name??id).join(', ')||'Any State';
  const trigger=scene.input_actions?triggerLabel(scene,route):route.event_ref??'Response',origin=[machine?.display_name??route.machine_ref,states,trigger].join(' / ');
  const base=`scenes[${scene.scene_id}].machine_logic.routes[${route.route_id}]`;
  const refs=[...(route.scene_exit_ref===id?[{nodeId:undefined as string|undefined,path:base}]:[]),...(route.response?.nodes??[]).filter(n=>n.scene_exit_ref===id).map(n=>({nodeId:n.node_id,path:base+`.response.nodes[${n.node_id}]`}))];
  return refs.map(ref=>{
   const paths:string[]=[];
   const walk=(key:string,labels:string[],seen:Set<string>)=>{
    if(key===ref.nodeId){paths.push(labels.join(' → ')||'Direct response');return;}if(seen.has(key))return;
    const n=route.response?.nodes.find(n=>n.node_id===key);if(!n)return;const next=new Set(seen).add(key);
    if(typeof n.next==='string')walk(n.next,labels,next);
    if(n.kind==='call')for(const [output,to]of Object.entries(n.continuations as Record<string,string>??{})){
     const def=doc?definitionFor(doc,scene,String(n.flowchart_ref)):undefined;
     walk(continuationNext(to),[...labels,`${def?.display_name??String(n.flowchart_ref)} · ${def?.outputs.find(o=>o.output_id===output)?.label??output}`],next);
    }
    for(const [branch,fallback]of [['when_true','Pass'],['when_false','Fail'],['when_found','Found'],['when_missing','Not found']]){const edge=n[branch] as {next?:string;label?:string}|undefined;if(edge?.next)walk(edge.next,[...labels,`${n.label??'Condition'} · ${edge.label??fallback}`],next);}
   };
   if(route.response&&ref.nodeId)walk(route.response.root,[],new Set());
   return {routeId:route.route_id,nodeId:ref.nodeId,path:ref.path,machineId:route.machine_ref,origin,branches:paths.length?paths:[route.response?'Unconnected ending':'Direct response']};
  });
 });
}
export function createSceneExit(doc:DocumentResult,source:string,target:string,name='New exit'):Command{
 if(!doc.document.scenes.some(s=>s.scene_id===source)||!doc.document.scenes.some(s=>s.scene_id===target))throw Error('Choose an existing source and destination Scene.');
 const display_name=name.trim();if(!display_name||display_name.length>96)throw Error('Exit name must contain 1–96 characters.');
 return source===target?{kind:'scene.restart.add',scene_id:source,display_name}:{kind:'scene_exit.add',scene_id:source,target_scene:target,display_name};
}
export function retargetSceneExit(doc:DocumentResult,source:string,id:string,target:string):Command{
 if(source===target)throw Error('Create a Restart exit to restart this Scene.');
 const scene=doc.document.scenes.find(s=>s.scene_id===source);
 if(!scene||!sceneExits(scene).some(e=>e.scene_exit_id===id)||!doc.document.scenes.some(s=>s.scene_id===target))throw Error('The Scene exit or destination no longer exists.');
 return {kind:'scene_exit.set_target',scene_id:source,scene_exit_id:id,target_scene:target};
}
export function deleteSceneExit(scene:Scene,id:string):Command{
 if(!sceneExits(scene).some(e=>e.scene_exit_id===id))throw Error('The Scene exit no longer exists.');
 if(exitUses(scene,id).length)throw Error('Disconnect the responses using this exit before removing it.');
 return {kind:'scene_exit.delete',scene_id:scene.scene_id,scene_exit_id:id};
}
/** Select one return node without flattening other branches or preceding actions. */
export function bindSceneExit(scene:Scene,routeId:string,exitId:string,nodeId?:string):Command{
 const route=scene.machine_logic?.routes.find(r=>r.route_id===routeId),exit=sceneExits(scene).find(e=>e.scene_exit_id===exitId);
 if(!route?.response||!exit)throw Error('The response or Scene exit no longer exists.');
 if(route.machine_ref.startsWith('behavior.'))throw Error('Shared behaviour must emit an output to its owner before changing Scene.');
 const chain=linearResponse(route);
 if(!nodeId){if(!chain)throw Error('Choose the response ending to connect.');nodeId=chain.terminal.node_id;}
 let response=structuredClone(route.response);
 if(chain&&!chain.connected&&chain.terminal.node_id===nodeId)response=(connectRoute(scene,routeId,null).route as Route).response!;
 const terminal=response.nodes.find(n=>n.node_id===nodeId);
 if(terminal?.kind!=='return')throw Error('Choose a return ending for the Scene exit.');
 delete terminal.target_state;terminal.scene_exit_ref=exit.scene_exit_id;terminal.target_scene=exit.target_scene;
 return {kind:'scene.response.set',scene_id:scene.scene_id,route:{...route,response}};
}
export function bindFlowSceneExit(scene:Scene,routeId:string,flowId:string,output:string,exitId:string):Command{
 const route=scene.machine_logic.routes.find(r=>r.route_id===routeId),exit=sceneExits(scene).find(e=>e.scene_exit_id===exitId);
 if(!route?.response||!exit||route.machine_ref.startsWith('behavior.'))throw Error('Choose an ordinary response and an existing Scene exit.');
 const response=structuredClone(route.response),call=response.nodes.find(n=>n.kind==='call'&&n.flowchart_ref===flowId),continuations=call?.continuations as Record<string,unknown>|undefined;
 if(!continuations||!Object.hasOwn(continuations,output))throw Error('The flow output no longer exists.');
 if(output==='out'&&linearResponse(route))return bindSceneExit(scene,routeId,exitId);
 let id=continuationNext(continuations[output]),seen=new Set<string>();
 while(id!=='unconnected'){
  if(seen.has(id))throw Error('The response contains a cycle.');seen.add(id);
  const n=response.nodes.find(n=>n.node_id===id);if(n?.kind==='return'){delete n.target_state;n.scene_exit_ref=exitId;n.target_scene=exit.target_scene;return {kind:'scene.response.set',scene_id:scene.scene_id,route:{...route,response}};}
  if(n?.kind!=='actions'||typeof n.next!=='string')throw Error('Choose the response ending after its branches.');id=n.next;
 }
 let i=1;while(response.nodes.some(n=>n.node_id==='scene_end_'+i))i++;const node_id='scene_end_'+i;
 response.nodes.push({node_id,kind:'return',scene_exit_ref:exitId,target_scene:exit.target_scene});
 if(continuationNext(continuations[output])==='unconnected')continuations[output]=retargetContinuation(continuations[output],node_id);else response.nodes.find(n=>seen.has(n.node_id)&&n.next==='unconnected')!.next=node_id;
 return {kind:'scene.response.set',scene_id:scene.scene_id,route:{...route,response}};
}
export function disconnectSceneEnding(scene:Scene,routeId:string,nodeId:string):Command{
 const route=scene.machine_logic?.routes.find(r=>r.route_id===routeId);if(!route?.response)throw Error('The response no longer exists.');
 const response=structuredClone(route.response),terminal=response.nodes.find(n=>n.node_id===nodeId);
 if(terminal?.kind!=='return')throw Error('The response ending no longer exists.');
 delete terminal.target_scene;delete terminal.scene_exit_ref;delete terminal.target_state;
 const primary=response.root===nodeId||linearResponse(route)?.terminal.node_id===nodeId;
 if(response.root===nodeId)response.root='unconnected';
 for(const n of response.nodes){if(n.next===nodeId)n.next='unconnected';for(const key of ['when_true','when_false','when_found','when_missing']){const edge=n[key] as {next?:string}|undefined;if(edge?.next===nodeId)edge.next='unconnected';}if(n.kind==='call'){const continuations=n.continuations as Record<string,unknown>;for(const key of Object.keys(continuations))if(continuationNext(continuations[key])===nodeId)continuations[key]=retargetContinuation(continuations[key],'unconnected');}}
 if(!primary)response.nodes=response.nodes.filter(n=>n.node_id!==nodeId);
 return {kind:'scene.response.set',scene_id:scene.scene_id,route:{...route,response}};
}
