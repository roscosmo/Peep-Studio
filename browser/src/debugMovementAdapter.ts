import type {DocumentResult} from './model';
import type {Preview} from './preview';
import {movementGraphView} from './movementEditing';
/** Studio's adapter for the pinned worker's split checked-action checkpoints.
 * Rebuild only the source-location table; movement comes from recorded receipts.
 * The original checkpoint is retained for diagnostics. No RPC/source mutation. */
export function adaptMovementDebug(doc:DocumentResult,preview:Preview):Preview{
 const debug=preview.debugger,scene=doc.document.scenes.find(s=>s.scene_id===preview.scene?.scene_id);if(!debug||!scene)return preview;
 const adapt=(step:any,executed:boolean)=>{
  if(step.studio_movement_adapted||!step.route_id||!step.node_id||step.scene_id!==scene.scene_id)return step;
  const behavior=(scene.machine_logic.instance_behaviors as any)?.behaviors?.find((b:any)=>b.behavior_id===step.behavior_id);
  const graph=behavior?.machine_logic??scene.machine_logic,route=graph.routes.find((r:any)=>r.route_id===step.route_id);if(!route?.response)return step;
  const used=new Set<string>(route.response.nodes.map((n:any)=>n.node_id)),locations=new Map<string,{node:any;index:number}>();
  for(const n of route.response.nodes){if(n.kind!=='actions'||!(n.actions as any[])?.some(a=>['destination.move_checked','movement.start_checked'].includes(a.kind)))continue;
   for(let index=0;index<(n.actions as any[]).length;index++){let id=n.node_id;if(index){let serial=0;while(used.has(n.node_id+'.checked.'+serial))serial++;id=n.node_id+'.checked.'+serial;used.add(id);}locations.set(id,{node:n,index});}
  }
  const location=locations.get(step.node_id);if(!location)return step;
  const source=location.node.actions[location.index],checked=['destination.move_checked','movement.start_checked'].includes(source.kind);
  const result:any={...step,runtime_location:{node_id:step.node_id,action_index:step.action_index,completion:step.completion,kind:step.kind},studio_movement_adapted:true,node_id:location.node.node_id,action_index:location.index,kind:'action'};
  if(!executed)return result;
  if(!checked)return result;
  const point=(v:any)=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
  if(step.completed!==true||!point(step.origin)||!point(step.destination))return result;
  const display=movementGraphView({...graph,animated_moves:behavior?.animated_moves??(graph as any).animated_moves},doc.document.project.flowchart_definitions);
  const action=display.routes.find((r:any)=>r.route_id===route.route_id)?.response?.nodes.find((n:any)=>n.node_id===location.node.node_id)?.actions?.[location.index];
  const move=action?.kind==='movement.start'?display.animated_moves?.moves.find((m:any)=>m.move_id===action.move_ref):undefined;
  const destination=move?.destination_ref??action?.destination_ref;
  const instance=(scene.machine_logic.instance_behaviors as any)?.instances?.find((i:any)=>i.instance_id===step.instance_id);
  const entity=instance?.entity?.owner_id??(scene.machine_logic.destinations as any[])?.find(d=>d.destination_id===destination)?.entity_ref;
  if(!entity)return result;
  result.action={...source,...(source.kind==='destination.move_checked'?{kind:'destination.move',destination_ref:destination}:{}),studio_entity_ref:entity};
  result.completion='completed_pending';result.result='executed_pending';
  result.spatial_writes=[{completed:true,before:['entity_x','entity_y'].map((field,i)=>({reference:{field},value:step.origin[i]})),after:['entity_x','entity_y'].map((field,i)=>({reference:{field},value:step.destination[i]}))}];
  return result;
 };
 return {...preview,debugger:{...debug,next:debug.next?adapt(debug.next,false):debug.next,executed:debug.executed.map(s=>adapt(s,true))}};
}
