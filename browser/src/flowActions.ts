import {isOrdinaryFlow} from './ordinaryFlows';
import {reachableFlowNodes} from './flowWorkspace';
import type {Command,DocumentResult,FlowDefinition,Scene} from './model';
import {targetActionAllowed,behaviorPresentationAllowed} from './targetCapabilities';
import {nextId} from './model';
import {mapBinding} from './mapAuthoring';
import {behaviors,behaviorSelection} from './behaviorAuthoring';
import {bindProperty,propertyChoices} from './objectProperties';
import {facingChoices,facingWriteCommands} from './facingAuthoring';
import {gridDestinations,gridEntities} from './gridAuthoring';
import {updateFlowDefinition,uses} from './flowAuthoring';

export type FlowAction=Record<string,any> & {kind:string};
type EditorData={actionDrafts?:Record<string,FlowAction[]>;actionBindings?:Record<string,unknown>};
export const actionData=(d:FlowDefinition)=>(d.layout??{}) as EditorData;
export function flowBehavior(s:Scene,d:FlowDefinition){return behaviors(s).behaviors.find(b=>b.machine_logic.flowcharts?.some(f=>f.flowchart_id===d.flowchart_id))??behaviorSelection(s,uses(s,d.flowchart_id)[0]?.route.route_id??'')?.behavior;}
export const flowRoute=(s:Scene,d:FlowDefinition)=>uses(s,d.flowchart_id)[0]?.route??s.machine_logic.routes.find(r=>behaviorSelection(s,r.route_id)?.behavior.behavior_id===flowBehavior(s,d)?.behavior_id&&!!behaviorSelection(s,r.route_id));
export const actionCatalog=[
 ['send_input','Send event to found object','both'],['send_event','Send event','both'],['emit_output','Send behaviour output','behavior'],
 ['set_variable','Change variable','scene'],['property.set','Set property','behavior'],['property.add','Add to property','behavior'],
 ['facing.set','Set Facing','both'],['destination.move','Move to checked cell','both'],
 ['play_sfx','Play SFX','both'],['object.play_effect','Shake / Invert','both'],['object.play_clip','Play one-shot animation','both'],['object.cancel_clip','Cancel one-shot animation','both'],
 ['object.set_position','Set position','scene'],['object.move_by','Move by','scene'],['object.set_visibility','Show / hide object','both'],
 ['object.set_frame','Set object artwork','both'],['object.clear_frame','Restore object artwork','both'],['object.set_inversion','Set inversion','both'],
 ['object.select_visual','Select base artwork / animation','both'],
 ['scene.set_inversion','Set Scene inversion','scene'],['presentation.start','Play object attack','scene'],['projectile.launch','Launch projectile','scene'],
 ['start_timer','Start timer','scene'],['restart_timer','Restart timer','scene'],['cancel_timer','Cancel timer','scene'],
 ['world.set','Set world position','scene'],['world.add','Add to world position','scene'],['world.copy','Copy world position','scene'],
 ['world.subtract','Subtract world position','scene'],['world.min','Limit world position maximum','scene'],['world.max','Limit world position minimum','scene'],
 ['camera.follow','Camera follow','scene'],['camera.look_at','Camera position','scene'],
 ['visibility.world','Show / hide world','scene'],['visibility.layer','Show / hide map layer','scene'],['visibility.group','Show / hide visual group','scene'],
 ['interact_ahead','Interact ahead','scene'],['request_render','Redraw','scene'],
] as const;
export const flowExecutionContext=(s:Scene,d:FlowDefinition)=>isOrdinaryFlow(d)?(flowBehavior(s,d)?'shared_behavior':'ordinary_response'):'typed_callable_flow';
export const availableFlowActions=(s:Scene,d:FlowDefinition,context?:string)=>{
 const behavior=context==='shared_behavior'||!!flowBehavior(s,d),execution=context??flowExecutionContext(s,d);
 return actionCatalog.filter(x=>(x[2]==='both'||x[2]===(behavior?'behavior':'scene'))&&targetActionAllowed(x[0],execution)&&(!behavior||!x[0].startsWith('object.')||behaviorPresentationAllowed(x[0],execution==='typed_callable_flow')));
};
export function newFlowAction(kind:string):FlowAction{
 const base:Record<string,object>={set_variable:{operation:'assign',value:0},'property.set':{value:0},'property.add':{value:1},'facing.set':{direction:'right'},'object.move_by':{dx:0,dy:0},'object.set_position':{x:0,y:0},'object.set_visibility':{visible:true},'object.set_inversion':{mode:'inverted'},'scene.set_inversion':{mode:'inverted'},'object.play_effect':{effect:'shake',duration_ms:250,step_ms:50,amplitude:2},'object.play_clip':{end_policy:'restore'},'camera.follow':{offset:{x:0,y:0}},'camera.look_at':{position:{x:0,y:0}},'visibility.world':{visible:true},'visibility.layer':{visible:true},'visibility.group':{visible:true},'send_event':{},'send_input':{target_ref:'unconfigured',event_ref:'unconfigured',arguments:{}}};
 return {kind,...base[kind],...(kind.startsWith('world.')?{value:0,axis:'x'}:{})};
}
export function resolveFlowAction(a:FlowAction,d:FlowDefinition,s?:Scene):FlowAction{
 const args={...actionData(d).actionBindings,...(s?uses(s,d.flowchart_id)[0]?.call.arguments as object:{})};
 const resolve=(v:any):any=>Array.isArray(v)?v.map(resolve):v&&typeof v==='object'?typeof v.parameter_ref==='string'?(v.member?String(args[v.parameter_ref])+'.'+v.member:args[v.parameter_ref]??v):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,resolve(x)])):v;
 const result=resolve(a);if(result.kind==='facing.set'){const ref=result.facing_ref??result.reference_ref;if(ref!==undefined){result.property_ref=ref;delete result.facing_ref;delete result.reference_ref;}}if(result.binding&&typeof result.binding==='object'&&!result.binding.parameter_ref){Object.assign(result,result.binding);delete result.binding;}
 if(result.kind?.startsWith('world.'))for(const [field,actor,axis] of [['reference_ref','actor_ref','axis'],['source_ref','source_actor_ref','source_axis']]){const ref=result[field];if(typeof ref==='string'&&/\.[xy]$/.test(ref)){result[actor]=ref.slice(0,-2);result[axis]=ref.slice(-1);}}
 return result;
}
export function flowActions(d:FlowDefinition,id:string,s?:Scene):FlowAction[]{
 const n=d.nodes.find(n=>n.node_id===id);if(!n)return [];
 if(n.kind==='send_input')return [n as FlowAction];
 return (actionData(d).actionDrafts?.[id]??n.actions??[]) as FlowAction[];
}
export function isCompleteAction(a:FlowAction){
 const ref=(k:string)=>typeof a[k]==='string'&&!!a[k]&&!a[k].startsWith('unconfigured');
 if(a.kind==='send_input')return ref('target_ref')&&ref('event_ref');
 if(a.kind==='send_event')return (ref('machine_ref')||ref('instance_ref'))&&ref('event_ref');
 if(a.kind==='emit_output')return ref('event_ref');
 if(a.kind==='set_variable')return ref('variable_ref')&&['assign','add','reset'].includes(a.operation)&&(a.operation==='reset'||typeof a.value==='boolean'||Number.isInteger(a.value));
 if(a.kind.startsWith('property.'))return ref('property_ref')&&(typeof a.value==='boolean'||Number.isInteger(a.value));
 if(a.kind==='facing.set')return ref('property_ref')&&!!a.direction;
 if(a.kind==='destination.move')return ref('destination_ref');
 if(a.kind==='movement.start')return ref('move_ref');
 if(a.kind==='play_sfx')return ref('cue_ref');
 if(a.kind.startsWith('object.'))return ref('object_ref')&&(a.kind!=='object.play_clip'||ref('animation_ref'))&&(a.kind!=='object.set_frame'||ref('frame_ref'))&&(a.kind!=='object.select_visual'||(ref('animation_ref')!==ref('visual_ref')));
 if(a.kind==='projectile.launch')return ref('projectile_ref');
 if(a.kind.endsWith('_timer'))return ref('timer_ref');
 if(a.kind==='presentation.start'||a.kind==='visibility.group')return ref('group_ref');
 if(a.kind==='visibility.layer')return Number.isInteger(a.layer_ref);
 if(a.kind==='camera.follow')return ref('target_ref');
 if(a.kind==='interact_ahead')return ref('entity_ref')&&ref('facing_ref');
 if(a.kind.startsWith('world.'))return ref('actor_ref')&&(['world.copy','world.subtract'].includes(a.kind)?ref('source_actor_ref'):Number.isInteger(a.value));
 return ['scene.set_inversion','camera.look_at','visibility.world','request_render'].includes(a.kind);
}
// Owned reference parameters are public callable bindings. Editor drafts stay in
// layout metadata; they never become fabricated executable references.
export function setFlowAction(doc:DocumentResult,s:Scene,d:FlowDefinition,id:string,index:number,value:FlowAction):Command[]{
 let scene=structuredClone(s),copy=structuredClone(d);const node=copy.nodes.find(n=>n.node_id===id);if(!node)throw Error('Action no longer exists.');
 const b=flowBehavior(scene,copy),route=flowRoute(scene,copy),commands:Command[]=[];
 const actions=flowActions(copy,id,scene).map(a=>resolveFlowAction(a,copy,scene));
 actions[index]=structuredClone(value);
 const data=copy.layout={...actionData(copy),actionDrafts:{...actionData(copy).actionDrafts},actionBindings:{...actionData(copy).actionBindings}} as EditorData;
 const advance=(cs:Command[])=>{for(const c of cs){if(c.kind==='scene.machines.set')scene={...scene,machine_logic:c.machine_logic as Scene['machine_logic']};else commands.push(c);}};
 const others=JSON.stringify(copy.nodes.filter(n=>n.node_id!==id));for(const name of Object.keys(data.actionBindings!))if(!others.includes('"parameter_ref":"'+name+'"')){copy.parameters=copy.parameters.filter(p=>p.parameter_id!==name);delete data.actionBindings![name];}
 const parameters=(a:FlowAction,i:number)=>{
  const out=structuredClone(a);
  const bind=(field:string,type:string,actual:unknown,valueType?:string,member?:string,access:'read'|'write'='write')=>{
   if(isOrdinaryFlow(copy)){out[field]=member?String(actual)+'.'+member:structuredClone(actual);return;}
   const prefix=`action_${id}_${i}_${field}`.replace(/[^a-z0-9_.-]/g,'_').slice(0,52);
   const matches=(p:FlowDefinition['parameters'][number])=>p.type===type&&p.access===access&&p.value_type===valueType&&JSON.stringify(data.actionBindings![p.parameter_id])===JSON.stringify(actual);
   let p=copy.parameters.find(matches);
   if(!p){
    if(copy.parameters.length>=8)throw Error('This flow has eight reference slots. Split additional targets into another flow.');
    const parameter_id=copy.parameters.some(p=>p.parameter_id===prefix)?nextId(prefix,copy.parameters.map(p=>p.parameter_id)):prefix;
    p={parameter_id,type,access,...(valueType?{value_type:valueType}:{})};copy.parameters.push(p);
   }
   data.actionBindings![p.parameter_id]=actual;out[field]={parameter_ref:p.parameter_id,...(member?{member}:{})};
  };
  if(a.kind==='facing.set'){
   if(route)advance(facingWriteCommands(scene,route.route_id,b?{property_ref:a.property_ref}:{reference_ref:a.property_ref}));
   delete out.property_ref;
   if(isOrdinaryFlow(copy))out[b?'property_ref':'reference_ref']=a.property_ref;
   else if(b)bind('property_ref','property',a.property_ref,'int32');
   else bind('facing_ref','facing',a.property_ref);
  }else if(a.kind.startsWith('property.')){
   if(route)advance(bindProperty(scene,route.route_id,a.property_ref));
   bind('property_ref','property',a.property_ref,typeof a.value==='boolean'?'bool':'int32');
  }else if(a.kind==='set_variable'){
   const variable=[...(doc.document.project.package_variables??[]).map(v=>({...v,scope:'package'})),...((scene.variables??[]) as any[]).map(v=>({...v,scope:'scene'}))].find(v=>v.variable_id===a.variable_ref&&v.scope===(a.variable_scope??'package'));
   bind('binding','variable',{variable_scope:a.variable_scope??'package',variable_ref:a.variable_ref},variable?.value_type??'int32');delete out.variable_ref;delete out.variable_scope;if(a.operation==='reset')delete out.value;
  }else if(a.kind.startsWith('object.'))bind('object_ref',['object.set_visibility','object.set_inversion','object.set_frame','object.clear_frame','object.select_visual'].includes(a.kind)?'visual':'object',a.object_ref);
  else if(a.kind==='destination.move')bind('destination_ref','destination',a.destination_ref);
  else if(a.kind.startsWith('world.')){
   bind('reference_ref','actor',a.actor_ref,undefined,a.axis??'x');
   if(['world.copy','world.subtract'].includes(a.kind)){
    bind('source_ref','actor',a.source_actor_ref,undefined,a.source_axis??'x','read');delete out.value;
   }
   delete out.actor_ref;delete out.axis;delete out.source_actor_ref;delete out.source_axis;
  }
  return out;
 };
 const sendReady=(a:FlowAction)=>{if(a.kind!=='send_input')return true;const query=copy.nodes.find(n=>n.kind==='target'&&n.target_id===a.target_ref);const groups=((scene.gameplay_groups as any)?.groups??[]) as any[];const members=groups.find(g=>g.group_id===query?.group_ref)?.members??[];const all=behaviors(scene);const defs=members.flatMap((m:any)=>all.behaviors.filter(b=>b.behavior_id===all.instances.find(i=>i.instance_id===m.instance_ref)?.behavior_ref));return defs.length>0&&defs.every((b:any)=>b.interface.inputs.includes(a.event_ref)&&Object.entries(b.interface.input_arguments?.[a.event_ref]??{}).every(([name,type])=>type==='boolean'?typeof a.arguments?.[name]==='boolean':Number.isInteger(a.arguments?.[name])));};
 const ready=(a:FlowAction)=>sendReady(a)&&isCompleteAction(a)&&(!a.completion||(a.completion.machine_ref&&a.completion.event_ref))&&(!a.no_target||(a.no_target.machine_ref&&a.no_target.event_ref));
 const complete=actions.every(ready);
 for(const a of actions){delete a.node_id;delete a.next;if(a.kind==='send_input')delete a.actions;}
 const encoded=actions.flatMap((a,i)=>ready(a)?[parameters(a,i)]:[]);
 if(complete)delete data.actionDrafts![id];else data.actionDrafts![id]=actions;
 if(actions.length>1&&actions.some(a=>a.kind==='send_input'))throw Error('Keep a targeted send on its own action diamond. The existing action sequence was preserved.');
 const replacement=encoded.length===1&&encoded[0].kind==='send_input'?{...encoded[0],node_id:id,next:node.next}:{node_id:id,kind:'actions',actions:encoded,next:node.next};
 copy.nodes=copy.nodes.map(n=>n.node_id===id?replacement:n);
 // Retire only editor-generated parameters no longer referenced by any node.
 const used=JSON.stringify(copy.nodes);for(const name of Object.keys(data.actionBindings!))if(!used.includes('"parameter_ref":"'+name+'"')){copy.parameters=copy.parameters.filter(p=>p.parameter_id!==name);delete data.actionBindings![name];}
 const updated=updateFlowDefinition(scene,d.flowchart_id,copy);
 return [...commands,...updated];
}

export function bindFlowActionCalls(graph:Scene['machine_logic'],definition:FlowDefinition){
 const data=actionData(definition);if(!data.actionBindings)return;
 const ids=new Set(definition.parameters.map(p=>p.parameter_id));
 for(const r of graph.routes)for(const n of r.response?.nodes??[])if(n.kind==='call'&&n.flowchart_ref===definition.flowchart_id){
  const args={...n.arguments as object,...data.actionBindings};n.arguments=Object.fromEntries(Object.entries(args).filter(([id])=>ids.has(id)));
 }
}

export function claimFlowActionWrites(s:Scene,d:FlowDefinition,routeId:string):Command[]{
 const route=s.machine_logic.routes.find(r=>r.route_id===routeId);if(!route)return [];
 if(route.machine_ref==='studio.workspace')return []; // Claim against a real owner during explicit attachment.
 if(behaviorSelection(s,routeId))return []; // Behaviour properties are bound explicitly above.
 const graph=structuredClone(s.machine_logic),owner=graph.machines.find(m=>m.machine_id===route.machine_ref)!;const extra:Command[]=[];
 const objectProps:Record<string,string[]>={'object.set_position':['x','y'],'object.move_by':['x','y'],'object.set_visibility':['visible'],'object.set_inversion':['inverted'],'object.set_frame':['visual_ref'],'object.clear_frame':['visual_ref'],'object.select_visual':['visual_ref'],'object.play_clip':['visual_ref'],'object.cancel_clip':['visual_ref']};
 const reachable=reachableFlowNodes(d);
 for(const n of d.nodes.filter(n=>reachable.has(n.node_id)))for(const source of (n.actions??[]) as FlowAction[]){
  const a=resolveFlowAction(source,d,s);
  const conflict=(test:(m:typeof owner)=>boolean)=>{const other=graph.machines.find(m=>m.machine_id!==owner.machine_id&&test(m));if(other)throw Error(`${other.display_name} already controls this property. Its ownership has been preserved.`);};
  if(a.kind.startsWith('visibility.')&&!extra.some(c=>c.kind==='scene.map.attach')){const map=mapBinding(s);if(!map)throw Error('Attach a map before using map visibility.');if(!(map as any).visibility)extra.push({kind:'scene.map.attach',scene_id:s.scene_id,map:{...map,visibility:{}}});}
  if(a.kind==='facing.set')for(const c of facingWriteCommands({...s,machine_logic:graph},routeId,{reference_ref:a.property_ref}))if(c.kind==='scene.machines.set')graph.world_references=(c.machine_logic as Scene['machine_logic']).world_references;
  if(a.kind==='set_variable'){
   const w={scope:a.variable_scope,variable_ref:a.variable_ref};conflict(m=>(m.variable_writes as any[]).some(v=>v.scope===w.scope&&v.variable_ref===w.variable_ref));
   if(!(owner.variable_writes as any[]).some(v=>v.scope===w.scope&&v.variable_ref===w.variable_ref))owner.variable_writes.push(w);
  }
  const ps=objectProps[a.kind];if(ps){conflict(m=>(m.object_writes as any[]).some(w=>w.object_ref===a.object_ref&&w.properties.some((p:string)=>ps.includes(p))));let w=(owner.object_writes as any[]).find(w=>w.object_ref===a.object_ref);if(!w)owner.object_writes.push(w={object_ref:a.object_ref,properties:[]});w.properties=[...new Set([...w.properties,...ps])];}
  if(a.kind==='object.play_effect'){
   if(!(owner.object_writes as any[]).some(w=>w.object_ref===a.object_ref))throw Error('This flow can play effects only on a sprite already controlled by this machine. Place the effect on the outer transition for other sprites.');
   conflict(m=>(m.effect_writes as string[]|undefined)?.includes(a.object_ref)??false);owner.effect_writes=[...new Set([...(owner.effect_writes as string[]??[]),a.object_ref])];
  }
  if(a.kind==='scene.set_inversion'){conflict(m=>(m.scene_writes as string[]|undefined)?.includes('inversion')??false);owner.scene_writes=[...new Set([...(owner.scene_writes as string[]??[]),'inversion'])];}
  if(a.kind==='destination.move'||a.kind.startsWith('world.')){
   const dest=gridDestinations(s).find(x=>x.destination_id===a.destination_ref);const id=dest?.entity_ref??a.actor_ref;
   const entity=gridEntities(s).find(e=>e.entity_id===id);if(entity){if(entity.position_writer&&entity.position_writer!==owner.machine_id)throw Error('Another machine controls this object’s position.');if(!entity.position_writer)extra.push({kind:'scene.entity.set',scene_id:s.scene_id,entity_id:id,changes:{position_writer:owner.machine_id}});}
  }
 }
 return [...extra,{kind:'scene.machines.set',scene_id:s.scene_id,machine_logic:graph}];
}
