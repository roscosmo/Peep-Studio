import {continuationNext,retargetContinuation} from './continuations';
import {cloneLayout} from './layout';
import {linearResponse,type Scene,type Command} from './model';
import {bindSceneExit,bindFlowSceneExit,disconnectSceneEnding} from './sceneExits';
import type {Layout,GoToDraft,PendingGoToWire} from './layout';
const sameOutput=(a:PendingGoToWire,b:PendingGoToWire)=>a.routeId===b.routeId&&(a.output??'out')===(b.output??'out');
export const pendingGoToEdge=(draftId:string,wire:PendingGoToWire,stateId:string)=>`pending-scene:${wire.routeId}:${wire.output??'out'}:${draftId}:${stateId}`;
export function pendingGoToActive(scene:Scene,wire:PendingGoToWire){
 const route=scene.machine_logic?.routes.find(r=>r.route_id===wire.routeId);if(!route||route.machine_ref.startsWith('behavior.'))return false;
 const chain=linearResponse(route);if(!chain)return false;
 if(wire.flowId&&!chain.calls.some(c=>c.flowchart_ref===wire.flowId))return false;
 const end=wire.output==='blocked'?chain.blockedTerminal:chain.terminal;
 return wire.output==='blocked'&&!end?!!chain.calls.find(c=>c.flowchart_ref===wire.flowId&&continuationNext((c.continuations as Record<string,unknown>)?.blocked)==='unconnected'):!!end&&!Object.hasOwn(end,'target_state')&&!end.scene_exit_ref&&!end.target_scene;
}
/** Leave a real unfinished response, never a fabricated Scene destination or Stay. */
export function unfinishGoToSource(scene:Scene,wire:PendingGoToWire):Command[]{
 const route=scene.machine_logic.routes.find(r=>r.route_id===wire.routeId),chain=route&&linearResponse(route);
 if(!route||!chain||route.machine_ref.startsWith('behavior.'))throw Error('Choose an ordinary response ending.');
 if(wire.flowId&&!chain.calls.some(c=>c.flowchart_ref===wire.flowId))throw Error('Connect the flowchart input first.');
 const end=wire.output==='blocked'?chain.blockedTerminal:chain.terminal;
 return [end?disconnectSceneEnding(scene,wire.routeId,end.node_id):{kind:'scene.response.set',scene_id:scene.scene_id,route:structuredClone(route)}];
}
export function connectPendingGoTo(layout:Layout,sceneId:string,draftId:string,wire:PendingGoToWire):Layout{
 const next=cloneLayout(layout),rows=next.goToDrafts?.[sceneId];if(!rows?.[draftId])throw Error('The Go to Scene node no longer exists.');
 for(const draft of Object.values(rows))if(draft.connections)draft.connections=draft.connections.filter(w=>!sameOutput(w,wire));
 (rows[draftId].connections??=[]).push(wire);return next;
}
export function finishPendingGoTo(scene:Scene,draft:GoToDraft,exitId:string):Command[]{
 const staged=structuredClone(scene),commands:Command[]=[];
 for(const wire of draft.connections??[]){
  if(!pendingGoToActive(staged,wire))continue;
  const command=wire.flowId?bindFlowSceneExit(staged,wire.routeId,wire.flowId,wire.output??'out',exitId):bindSceneExit(staged,wire.routeId,exitId);
  commands.push(command);staged.machine_logic.routes=staged.machine_logic.routes.map(r=>r.route_id===wire.routeId?command.route as typeof r:r);
 }
 return commands;
}
export function renamePendingWireLayout(layout:Layout,scene:Scene,draftId:string,draft:GoToDraft){
 const saved=layout.scenes[scene.scene_id];if(!saved)return;
 const rename=<T,>(rows:Record<string,T>|undefined,from:string,to:string)=>{if(rows&&Object.hasOwn(rows,from)){rows[to]=rows[from];delete rows[from];}};
 for(const wire of draft.connections??[]){const route=scene.machine_logic.routes.find(r=>r.route_id===wire.routeId);if(!route)continue;
  for(const state of wire.flowId?route.from_states.slice(0,1):route.from_states){const from=pendingGoToEdge(draftId,wire,state),to=wire.output==='blocked'?`blocked:${wire.routeId}:${state}`:`scene-ending:${wire.routeId}:${state}`;rename(saved.wireRoutes,from,to);rename(saved.actionPositions,from,to);}
 }
}
