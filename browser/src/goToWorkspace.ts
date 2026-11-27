import {cloneLayout} from './layout';
import type {Command,Scene,DocumentResult,Route} from './model';
import type {Layout,GoToDraft} from './layout';
import {connectedResponseNodes,WORKSPACE_MACHINE,workspaceScene} from './logicWorkspace';
import {sceneExits,exitName} from './sceneExits';
import {finishPendingGoTo,pendingGoToActive,renamePendingWireLayout} from './pendingGoTo';
export function exitMachines(scene:Scene,id:string){return [...new Set(scene.machine_logic.routes.filter(r=>r.machine_ref!==WORKSPACE_MACHINE&&connectedResponseNodes(r).some(n=>n.scene_exit_ref===id)).map(r=>r.machine_ref))];}
/** Snapshot a now detached declaration before using its public deletion command.
 * Routes within a staged group keep their exact response nodes and actions. */
export function stageDetachedGoTos(before:Scene,after:Scene,layout:Layout):{layout:Layout;commands:Command[]}{
 const next=cloneLayout(layout),commands:Command[]=[],rewrites=new Map<string,Route>();
 for(const exit of sceneExits(before))if(exitMachines(before,exit.scene_exit_id).length&&!exitMachines(after,exit.scene_exit_id).length){
  const id=exit.scene_exit_id;
  ((next.goToDrafts??={})[before.scene_id]??={})[id]={name:exitName(before,exit,next.sceneExitNames),target:exit.target_scene,position:next.scenes[before.scene_id]?.exitNodes?.[id]??{x:850,y:100}};
  delete next.goToOwners?.[before.scene_id]?.[id];
  for(const route of after.machine_logic.routes)if(route.machine_ref!==WORKSPACE_MACHINE&&route.response?.nodes.some(n=>n.scene_exit_ref===id)){
   const copy=rewrites.get(route.route_id)??structuredClone(route);for(const node of copy.response!.nodes)if(node.scene_exit_ref===id){delete node.scene_exit_ref;delete node.target_scene;}
   rewrites.set(route.route_id,copy);
  }
  commands.push({kind:'scene_exit.delete',scene_id:before.scene_id,scene_exit_id:id});
 }
 return {layout:next,commands:[...[...rewrites.values()].map(route=>({kind:'scene.response.set',scene_id:before.scene_id,route})),...commands]};
}
export function readyGoToDrafts(scene:Scene,layout:Layout){
 return Object.entries(layout.goToDrafts?.[scene.scene_id]??{}).filter(([id,draft])=>draft.target&&((draft.connections??[]).some(w=>pendingGoToActive(scene,w)&&scene.machine_logic.routes.some(r=>r.route_id===w.routeId&&r.machine_ref!==WORKSPACE_MACHINE))||exitMachines(scene,id).length>0));
}
export function promoteGoToDraft(scene:Scene,layout:Layout,id:string,draft:GoToDraft,publicId:string){
 const next=cloneLayout(layout),commands=finishPendingGoTo(scene,draft,publicId),byRoute=new Map(commands.map(c=>[(c.route as {route_id:string}).route_id,c]));
 // A previously attached group preserves exact branch identities while staged.
 for(const route of scene.machine_logic.routes){const rewritten=structuredClone((byRoute.get(route.route_id)?.route??route) as typeof route);let changed=false;
  for(const node of rewritten.response?.nodes??[])if(node.scene_exit_ref===id){node.scene_exit_ref=publicId;node.target_scene=draft.target;changed=true;}
  if(changed)byRoute.set(route.route_id,{kind:'scene.response.set',scene_id:scene.scene_id,route:rewritten});
 }
 for(const route of next.logicWorkspaces?.[scene.scene_id]?.routes??[])for(const node of route.response?.nodes??[])if(node.scene_exit_ref===id){node.scene_exit_ref=publicId;node.target_scene=draft.target;}
 delete next.goToDrafts![scene.scene_id][id];next.scenes[scene.scene_id]??={machines:{},states:{}};(next.scenes[scene.scene_id].exitNodes??={})[publicId]=draft.position;
 if(id!==publicId){delete next.scenes[scene.scene_id].exitNodes?.[id];const old=scene.scene_id+':'+id;if(next.sceneExitNames?.[old]){next.sceneExitNames[scene.scene_id+':'+publicId]=next.sceneExitNames[old];delete next.sceneExitNames[old];}}
 renamePendingWireLayout(next,scene,id,draft);
 const oldKey=scene.scene_id+':exit:'+scene.scene_id+':'+id,newKey=scene.scene_id+':exit:'+scene.scene_id+':'+publicId;if(next.sceneOverview?.ports[oldKey]){next.sceneOverview.ports[newKey]=next.sceneOverview.ports[oldKey];if(newKey!==oldKey)delete next.sceneOverview.ports[oldKey];}
 return {commands:[...byRoute.values()],layout:next};
}
export function deriveGoToOwners(doc:DocumentResult,layout:Layout){
 const next=cloneLayout(layout);
 for(const source of doc.document.scenes){const scene=workspaceScene(source,next.logicWorkspaces?.[source.scene_id]),owners:Record<string,string>={};
  for(const exit of sceneExits(scene)){const machines=exitMachines(scene,exit.scene_exit_id);if(machines.length===1)owners[exit.scene_exit_id]=machines[0];}
  ((next.goToOwners??={})[scene.scene_id])=owners;
  for(const draft of Object.values(next.goToDrafts?.[scene.scene_id]??{})){const machines=[...new Set((draft.connections??[]).flatMap(w=>{const route=scene.machine_logic.routes.find(r=>r.route_id===w.routeId);return route&&route.machine_ref!==WORKSPACE_MACHINE?[route.machine_ref]:[];}))];if(machines.length===1)draft.machineId=machines[0];else delete draft.machineId;}
 }
 return next;
}
