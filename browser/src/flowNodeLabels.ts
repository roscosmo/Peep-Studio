import {conditionBindings,conditionDistances,conditionDestinations,conditionFacingChoices} from './flowConditions';
import {actionData} from './flowActions';
import type {FlowDefinition,Scene} from './model';
import type {FlowNode} from './flowGraph';
import {isUnconfiguredCheck} from './flowGraph';
import {conditionLabel} from './flowAuthoring';
import {gridEntities,destinationLabel} from './gridAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {moveLabel} from './visualAuthoring';

// Presentation only: resolve parameter values without changing authored nodes.
export function flowNodeLabel(node:FlowNode,definition:FlowDefinition,scene?:Scene,args:Record<string,unknown>={}) : string {
 args={...actionData(definition).actionBindings,...args};
 const resolve=(value:unknown):unknown=>{
  if(Array.isArray(value))return value.map(resolve);
  if(value&&typeof value==='object'){
   const record=value as Record<string,unknown>;
   if(typeof record.parameter_ref==='string'){const value=args[record.parameter_ref]??'unconfigured';return record.member?`${String(value)}.${record.member}`:value;}
   return Object.fromEntries(Object.entries(record).map(([key,v])=>[key,resolve(v)]));
  }
  return value;
 };
 const n=resolve(node) as FlowNode;
 if(isUnconfiguredCheck(n,definition))return 'Unconfigured';
 if(n.kind==='probability')return `${Number(n.chance_percent)}% chance`;
 const predicate=(n.kind==='destination.check'?{kind:'destination.clear',destination_ref:n.destination_ref}:n.condition) as Record<string,any>|undefined;
 if(predicate?.kind==='destination.clear'||predicate?.kind==='destination.blocked'){
  const dest=scene?conditionDestinations(scene,definition).find(d=>d.destination_id===predicate.destination_ref):conditionBindings(definition)[n.node_id]?.destination as any;
  const mode=predicate.kind==='destination.blocked'?'blocked':'clear';
  if(dest){const cell=dest.cell,origin=scene?gridEntities(scene).find(e=>e.entity_id===dest.entity_ref)?.display_name??'Self':'Cell';return `${origin} / ${cell.kind==='adjacent'?String(cell.direction).replaceAll('_',' '):`${cell.kind==='cell'?'cell':'offset'} ${cell.x}, ${cell.y}`} / ${mode}`;}
  return scene?`${destinationLabel(scene,String(predicate.destination_ref))} · ${mode}`:`${String(predicate.destination_ref)} · ${mode}`;
 }
 if(predicate?.kind==='facing.compare'){
  const ref=predicate.property_ref??predicate.reference_ref,name=scene?conditionFacingChoices(scene,definition).find(r=>r.id===ref)?.label??ref:ref;
  return `${name} ${predicate.operator==='ne'?'≠':'='} ${String(predicate.direction).replaceAll('_',' ')}`;
 }
 if(predicate?.kind==='distance.compare'){
  const q=scene?conditionDistances(scene,definition).find(q=>q.query_id===predicate.query_ref):conditionBindings(definition)[n.node_id]?.distanceQuery as any;
  if(!q)return 'Configure distance';
  const name=(id:string)=>scene?gridEntities(scene).find(e=>e.entity_id===id)?.display_name??id:id,within=predicate.operator==='ne'?!predicate.value:predicate.value!==false;
  return `${name(q.entity_ref)} → ${name(q.target_ref)} ${within?'≤':'>'} ${q.radius} cells`;
 }
 if(predicate?.machine_ref){const machine=scene?.machine_logic.machines.find(m=>m.machine_id===predicate.machine_ref);return `${machine?.display_name??predicate.machine_ref} / ${scene?.states.find(st=>st.state_id===predicate.state_ref)?.display_name??predicate.state_ref}`;}
 if(n.kind==='decision'){
  const check=n.condition as any,binding=conditionBindings(definition)[n.node_id];
  if(check?.kind==='destination.clear'&&binding?.destination){const dest=binding.destination as any;return `${scene?gridEntities(scene).find(e=>e.entity_id===dest.entity_ref)?.display_name??'Self':'Cell'} / ${dest.cell.direction} / clear`;}
  if(check?.kind==='world.compare'){const ref=binding?.worldReference??((scene?.machine_logic.world_references??[]) as any[]).find(r=>r.reference_id===check.reference_ref),target=(ref as any)?.target;return `${target?`${scene?gridEntities(scene).find(e=>e.entity_id===target.owner_id)?.display_name??target.owner_id:target.owner_id} / ${target.property_id}`:'Choose property'} ${check.operator} ${String(check.value)}`;}
  const c=n.condition as Record<string,unknown>;
  const text=conditionLabel({...definition,parameters:[],root:n.node_id,nodes:[n]},undefined,scene);
  return text.includes('unconfigured')?'Unconfigured':text;
 }
 if(n.kind==='call')return 'Call '+String(n.flowchart_ref);
 if(n.kind==='target'){
  const actor=scene?gridEntities(scene).find(e=>e.entity_id===n.actor_ref):undefined;
  const group=scene?gameplayGroups(scene).find(g=>g.group_id===n.group_ref):undefined;
  if(n.actor_ref==='unconfigured'||n.group_ref==='unconfigured')return 'Check group in range';
  const search=n.search as {direction?:string;range?:number};
  const name=actor?.display_name??String(n.actor_ref??'object');
  return `Check ${group?.display_name??n.group_ref??'group'} · ${search.direction==='facing'?'ahead of':search.direction??'near'} ${name} · ${search.range??1} ${(search.range??1)===1?'cell':'cells'}`;
 }
 if(n.kind==='actions'){
  const actions=n.actions as Record<string,unknown>[];
  return actions?.length?actions.map(a=>{
   const v=a as Record<string,any>,binding=v.binding??v;
   if(v.kind==='set_variable')return `${binding.variable_ref} ${v.operation==='add'?'+=':v.operation==='reset'?'← initial':'='}${v.operation==='reset'?'':` ${v.value}`}`;
   if(v.kind==='property.add')return `${v.property_ref} ${v.value<0?'-=':'+='} ${Math.abs(v.value)}`;
   if(v.kind?.startsWith('world.'))return `${v.reference_ref} ${{'world.set':'=','world.add':'+=','world.copy':'←','world.subtract':'-=','world.min':'≤','world.max':'≥'}[v.kind as string]??v.kind} ${v.source_ref??v.value}`;
   if(v.kind==='send_event'&&v.machine_ref)return `${scene?.machine_logic.machines.find(m=>m.machine_id===v.machine_ref)?.display_name??v.machine_ref} → ${v.event_ref}`;
   if(v.kind==='emit_output')return `Send ${v.event_ref}`;
   if(v.kind.endsWith('_timer'))return `${v.kind.split('_')[0]} ${v.timer_ref}`;
   if(v.kind==='request_render')return 'Redraw';
   if(v.kind==='scene.set_inversion')return `Scene · ${v.mode}`;
   if(v.kind==='camera.follow')return `Camera → ${scene?gridEntities(scene).find(e=>e.entity_id===v.target_ref)?.display_name??v.target_ref:v.target_ref}`;
   if(v.kind==='camera.look_at')return `Camera (${v.position.x}, ${v.position.y})`;
   if(v.kind.startsWith('visibility.'))return `${v.visible?'Show':'Hide'} ${v.group_ref??v.layer_ref??'world'}`;
   if(v.kind==='presentation.start')return `Start ${v.group_ref}`;
   if(v.kind==='interact_ahead')return `Interact ahead · ${v.entity_ref}`;
   if(v.kind==='object.set_visibility')return `${v.visible?'Show':'Hide'} ${scene?.objects.find(o=>o.object_id===v.object_ref)?.display_name??v.object_ref}`;
   if(v.kind==='object.set_inversion')return `${scene?.objects.find(o=>o.object_id===v.object_ref)?.display_name??v.object_ref} · ${v.mode}`;
   return scene?moveLabel(a,scene):String(a.kind);
  }).join('; '):'Unconfigured action';
 }
 if(n.kind==='send_input')return `Send ${n.event_ref??n.input_ref??'event'}${n.arguments?` (${Object.entries(n.arguments as Record<string,unknown>).map(([k,v])=>`${k}=${String(v)}`).join(', ')})`:''}`;
 return String(n.label??n.kind);
}
