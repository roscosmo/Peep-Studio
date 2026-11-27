import {publishOrdinaryFlows} from './ordinaryFlows';
import {editWorkspaceView,connectedResponseNodes,type WorkspaceEdit} from './logicWorkspace';
import {updateMoveAction} from './visualAuthoring';
import {claimFlowActionWrites} from './flowActions';
import {definitionFor} from './flowAuthoring';
import type {Command,DocumentResult,Scene,Logic} from './model';
/** Use the same existing binding authoring as ordinary action configuration,
 * deferred until a staged route has a real machine. No placeholder writer. */
export function prepareWorkspaceBindings(source:Scene,doc:DocumentResult,plan:WorkspaceEdit):WorkspaceEdit{
 const graphCommand=plan.commands.filter(c=>c.kind==='scene.machines.set').at(-1);if(!graphCommand&&!plan.projectedGraph)return plan;
 let view={...plan.scene,machine_logic:structuredClone(plan.projectedGraph??graphCommand!.machine_logic as Logic)};const extra:Command[]=[];
 const apply=(commands:Command[])=>{const edit=editWorkspaceView(view,commands);view=edit.scene;extra.push(...edit.forward);};
 for(const route of [...view.machine_logic.routes]){
  if(route.machine_ref.startsWith('behavior.'))continue;
  const newlyAttached=!source.machine_logic?.routes.some(r=>r.route_id===route.route_id&&r.machine_ref===route.machine_ref);
  for(const node of newlyAttached?route.response?.nodes??[]:[])if(node.kind==='actions')for(const [i,action]of ((node.actions??[]) as Record<string,unknown>[]).entries())if(!action._studioDraft)apply(updateMoveAction(view,route.route_id,node.node_id,i,action as Parameters<typeof updateMoveAction>[4]));
  const pending=connectedResponseNodes(route).filter(n=>n.kind==='call').map(n=>String(n.flowchart_ref)),seen=new Set<string>();
  while(pending.length){const alias=pending.pop()!;if(seen.has(alias))continue;seen.add(alias);const definition=definitionFor(doc,view,alias);if(!definition)continue;apply(claimFlowActionWrites(view,definition,route.route_id));pending.push(...definition.nodes.filter(n=>n.kind==='call').map(n=>String(n.flowchart_ref)));}
 }
 const published=publishOrdinaryFlows(view.machine_logic);
 const commands=plan.commands.filter(c=>c!==graphCommand);
 if(JSON.stringify(published.graph)!==JSON.stringify(source.machine_logic))commands.push({kind:'scene.machines.set',scene_id:source.scene_id,machine_logic:published.graph});
 return {...plan,workspace:{...plan.workspace,...(Object.keys(published.records).length?{ordinaryFlows:published.records}:{})},commands:[...commands,...extra]};
}
