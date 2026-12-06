import {cloneLayout} from './layout';
import {nextId,type Scene,type Route,type Point,type Command,type DocumentResult} from './model';
import {addMoveAction,updateMoveAction,removeMoveAction,moveActions,actionPhaseForEdge,type MoveAction} from './visualAuthoring';
import {actionFractions,actionInsertion,type Layout,placeInsertedAction,actionEdgeForSource,setActionPositions} from './layout';
import {emptyWorkspace,WORKSPACE_MACHINE} from './logicWorkspace';
import {behaviorSelection} from './behaviorAuthoring';
import {targetActionAllowed} from './targetCapabilities';
import {definitionFor,updateFlowDefinition} from './flowAuthoring';
import {flowPorts,wireFlow} from './flowGraph';
import {flowExecutionContext,setFlowAction,type FlowAction} from './flowActions';
export type StagedAction={position:Point;value:Record<string,unknown>;context?:'typed_callable_flow';flowId?:string};
export type ActionOrigin={routeId:string;nodeId:string;index:number;edgeId?:string};
export type ActionTarget={edgeId:string;fraction:number;flow?:{alias:string;source:string;port:string;point:Point}};
export function sameFlowActionSlot(def:import('./model').FlowDefinition,nodeId:string,source:string,port:string){
 if(source==='join'&&port===nodeId)return true;
 const incoming=[...(def.root===nodeId?[{source:'entry',port:'next'}]:[]),...def.nodes.flatMap(n=>flowPorts(n).filter(p=>p.next===nodeId).map(p=>({source:n.node_id,port:p.id})))];
 return incoming.length===1&&incoming[0].source===source&&incoming[0].port===port;
}
export function placeStagedAction(layout:Layout,sceneId:string,point:Point,value:Record<string,unknown>={kind:'studio.unconfigured',_studioDraft:true}){
 const next=cloneLayout(layout),workspace=(next.logicWorkspaces??={})[sceneId]??=emptyWorkspace();
 const actions=workspace.actions??={},id=nextId('draft_action',Object.keys(actions));actions[id]={position:{...point},value:structuredClone(value)};return {id,layout:next};
}
export function actionEditingScene(scene:Scene,id:string,draft:StagedAction,machineId?:string){
 const prefix=machineId?.startsWith('behavior.')?machineId.slice(0,machineId.lastIndexOf('.')+1):'';
 const route:Route={route_id:prefix+id,machine_ref:machineId??WORKSPACE_MACHINE,event_ref:'studio.workspace',from_states:[],response:{root:'action',nodes:[{node_id:'action',kind:'actions',actions:[structuredClone(draft.value)],next:'unconnected'}]}};
 return {scene:{...scene,machine_logic:{...scene.machine_logic,routes:[...scene.machine_logic.routes,route]}},route};
}
export function editedStagedAction(scene:Scene,id:string,commands:Command[]):Record<string,unknown>|null{
 const route=commands.filter(c=>c.kind==='scene.response.set'&&(c.route as Route).route_id===id).at(-1)?.route as Route|undefined;
 if(!route)throw Error('This action needs its destination context for that setting. Its current configuration is preserved.');
 return moveActions(route)[0]?.action??null;
}
/** Compose existing public action operations. Never invent a response to park an action. */
export function insertStagedAction(scene:Scene,layout:Layout,target:ActionTarget,value:Record<string,unknown>,origin?:ActionOrigin,doc?:DocumentResult){
 if(target.flow){
  if(!doc)throw Error('The flowchart context is unavailable.');
  const {alias,source,port,point}=target.flow,definition=definitionFor(doc,scene,alias);if(!definition)throw Error('This flowchart no longer exists.');
  if(!['studio.unconfigured','unconfigured'].includes(String(value.kind))&&!targetActionAllowed(String(value.kind),flowExecutionContext(scene,definition)))throw Error('This action is not supported in this flowchart’s execution context. It remains staged with its configuration preserved.');
  const copy=structuredClone(definition),next=source==='join'?port:source==='entry'?copy.root:flowPorts(copy.nodes.find(n=>n.node_id===source)!).find(p=>p.id===port)?.next;if(!next)throw Error('This flow path no longer exists.');
  const id=nextId('action',copy.nodes.map(n=>n.node_id));copy.nodes.push({node_id:id,kind:'actions',actions:[],next});const wired=wireFlow(copy,source,port,id);
  let staged=structuredClone(scene);const before:Command[]=[];if(origin){before.push(...removeMoveAction(staged,origin.routeId,origin.nodeId,origin.index));for(const c of before)if(c.kind==='scene.response.set'){const r=c.route as Route;staged.machine_logic.routes=staged.machine_logic.routes.map(old=>old.route_id===r.route_id?r:old);}}
  const commands=updateFlowDefinition(staged,alias,wired);for(const c of commands)if(c.kind==='scene.machines.set')staged.machine_logic=c.machine_logic as Scene['machine_logic'];
  return {commands:[...before,...commands,...setFlowAction(doc,staged,wired,id,0,(()=>{const action={...value} as FlowAction;delete action._studioDraft;if(action.kind==='studio.unconfigured')action.kind='unconfigured';return action;})())],selection:{kind:'flow' as const,id:alias,nodeId:id},layout:(current:Layout,_result:DocumentResult)=>{const next=cloneLayout(origin?removeActionPlacement(current,scene,origin):current);next.scenes[scene.scene_id]??={machines:{},states:{}};(next.scenes[scene.scene_id].flows??={})[alias+'.node.'+id]={x:Math.max(0,point.x-20),y:Math.max(40,point.y-24)};return next;}};
 }
 if(value.kind==='unconfigured')value={...value,kind:'studio.unconfigured',_studioDraft:true};
 const routeId=target.edgeId.split(':')[1],phase=actionPhaseForEdge(target.edgeId),route=scene.machine_logic.routes.find(r=>r.route_id===routeId);
 if(!route)throw Error('This transition no longer exists.');
 const context=behaviorSelection(scene,routeId)?'shared_behavior':'ordinary_response';
 if(!['studio.unconfigured','unconfigured'].includes(String(value.kind))&&!targetActionAllowed(String(value.kind),context))throw Error('This action is not supported on that transition. It remains on the workspace.');
 let staged=structuredClone(scene);const commands:Command[]=[];
 const use=(cs:Command[])=>{commands.push(...cs);for(const c of cs)if(c.kind==='scene.response.set'){const updated=c.route as Route;staged.machine_logic.routes=staged.machine_logic.routes.map(r=>r.route_id===updated.route_id?updated:r);}};
 const oldCount=moveActions(route,phase).length;
 let fractions=actionFractions(layout.scenes[scene.scene_id]?.actionPositions?.[target.edgeId],oldCount);
 if(origin){const original=scene.machine_logic.routes.find(r=>r.route_id===origin.routeId);if(!original)throw Error('The original action no longer exists.');const index=moveActions(original,phase).findIndex(a=>a.nodeId===origin.nodeId&&a.index===origin.index);if(origin.routeId===routeId&&index>=0)fractions=fractions.filter((_,i)=>i!==index);use(removeMoveAction(staged,origin.routeId,origin.nodeId,origin.index));}
 const insertion=actionInsertion(fractions,moveActions(staged.machine_logic.routes.find(r=>r.route_id===routeId)!,phase).length,target.fraction);
 const beforeCount=moveActions(staged.machine_logic.routes.find(r=>r.route_id===routeId)!,phase).length;
 const added=addMoveAction(staged,routeId,insertion.index,phase);use(added.commands);
 use(updateMoveAction(staged,routeId,added.id,added.index,value as MoveAction));
 return {commands,selection:{kind:'action' as const,id:routeId,nodeId:added.id,index:added.index},layout:(current:Layout,result:DocumentResult)=>{let next=current;if(origin?.edgeId){const original=scene.machine_logic.routes.find(r=>r.route_id===origin.routeId)!,actions=moveActions(original,actionPhaseForEdge(origin.edgeId)),at=actions.findIndex(a=>a.nodeId===origin.nodeId&&a.index===origin.index);if(at>=0)for(const state of original.from_states){const key=actionEdgeForSource(origin.edgeId,state),values=actionFractions(current.scenes[scene.scene_id]?.actionPositions?.[key],actions.length).filter((_,i)=>i!==at);next=setActionPositions(next,scene.scene_id,key,values);}}return placeInsertedAction(next,result.document.scenes.find(s=>s.scene_id===scene.scene_id)!,routeId,target.edgeId,insertion.index,insertion.positions,beforeCount);}};
}

/** Remove only the deleted diamond's slot; never redistribute its neighbours. */
export function removeActionPlacement(layout:Layout,scene:Scene,origin:ActionOrigin):Layout{
 const route=scene.machine_logic.routes.find(r=>r.route_id===origin.routeId);if(!route)return layout;
 const keys=new Set(Object.keys(layout.scenes[scene.scene_id]?.actionPositions??{}).filter(k=>k.split(':')[1]===origin.routeId));
 for(const state of route.from_states)for(const kind of ['route','blocked','flow-in','check','scene-ending'])keys.add(`${kind}:${route.route_id}:${state}`);
 for(const kind of ['when_true','when_false'])keys.add(`${kind}:${route.route_id}`);
 for(const n of route.response?.nodes??[])if(n.kind==='call')for(const output of Object.keys(n.continuations as object))keys.add(`output:${route.route_id}:${output}`);
 let next=layout;
 for(const key of keys){const actions=moveActions(route,actionPhaseForEdge(key)),index=actions.findIndex(a=>a.nodeId===origin.nodeId&&a.index===origin.index);if(index<0)continue;
  next=setActionPositions(next,scene.scene_id,key,actionFractions(layout.scenes[scene.scene_id]?.actionPositions?.[key],actions.length).filter((_,i)=>i!==index));
 }
 return next;
}
