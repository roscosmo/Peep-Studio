import {behaviors,behaviorSelection,objectBehavior} from './behaviorAuthoring';
import {gridEntities} from './gridAuthoring';
import {mapBinding} from './mapAuthoring';
import {graphCommand,nextId,type Scene,type Command} from './model';
export type Property={name:string;type:'int'|'bool';value:number|boolean};
export type Arguments=Record<string,'int32'|'boolean'>;
export function setProperty(s:Scene,id:string,p:Property,remove=false):Command[]{
 const e=gridEntities(s).find(e=>e.entity_id===id);if(!e)throw Error('Object no longer exists.');
 if(!p.name.trim()||p.name!==p.name.trim())throw Error('Enter a property name.');
 if(p.type==='int'&&(!Number.isInteger(p.value)||Number(p.value)<-2147483648||Number(p.value)>2147483647))throw Error('Enter a whole number within the integer range.');
 if(p.type==='bool'&&typeof p.value!=='boolean')throw Error('Choose True or False.');
 const other=e.properties?.find(x=>x.name.toLowerCase()===p.name.toLowerCase()&&x.name!==p.name);if(other)throw Error(`A property named ${other.name} already exists.`);
 return [{kind:'scene.entity.set',scene_id:s.scene_id,entity_id:id,changes:{properties:[...(e.properties??[]).filter(x=>x.name!==p.name),...(remove?[]:[p])]}}];
}
export function inputArguments(s:Scene,routeId:string):Arguments{
 const selected=behaviorSelection(s,routeId);const r=selected?selected.behavior.machine_logic.routes.find(r=>r.route_id===selected.id):s.machine_logic.routes.find(r=>r.route_id===routeId);
 return selected?.behavior.interface.input_arguments?.[r?.event_ref??'']??{};
}
export function recipientArguments(s:Scene,instance?:string,event?:string):Arguments{const a=behaviors(s);return a.behaviors.find(b=>b.behavior_id===a.instances.find(i=>i.instance_id===instance)?.behavior_ref)?.interface.input_arguments?.[event??'']??{};}
export function propertyChoices(s:Scene,routeId:string){
 const b=behaviorSelection(s,routeId)?.behavior;if(!b)return [];
 const objects=behaviors(s).instances.filter(i=>i.behavior_ref===b.behavior_id).map(i=>gridEntities(s).find(e=>e.entity_id===i.entity.owner_id));
 const names=new Set(objects.flatMap(e=>(e?.properties??[]).filter(p=>['int','bool'].includes(p.type)).map(p=>p.name)));
 return [...names].filter(name=>!b.properties.some(p=>p.name===name&&p.semantic)).map(name=>{const first=objects.flatMap(e=>e?.properties??[]).find(p=>p.name===name)!;return {name,type:first.type==='bool'?'boolean':'int32',missing:objects.filter(e=>!e?.properties?.some(p=>p.name===name&&p.type===first.type)).map(e=>e?.display_name??'Missing object')};});
}
export function bindProperty(s:Scene,routeId:string,name:string,writable=true):Command[]{
 const b=behaviorSelection(s,routeId)?.behavior,choice=propertyChoices(s,routeId).find(p=>p.name===name);if(!b||!choice)throw Error('Choose an object property.');if(choice.missing.length)throw Error(`Add ${name} to ${choice.missing.join(', ')} first.`);
 const all=structuredClone(behaviors(s)),definition=all.behaviors.find(x=>x.behavior_id===b.behavior_id)!;
 const valueType=choice.type==='boolean'?'bool':'int32';
 const old=definition.properties.find(p=>p.name===name);if(old&&(old.owner!=='self'||old.field!=='property'||old.value_type!==valueType))throw Error('This property has a different existing binding.');
 if(!old)definition.properties.push({name,owner:'self',field:'property',value_type:valueType,writable});else if(writable)old.writable=true;
 const refs=structuredClone((s.machine_logic.world_references??[]) as Record<string,any>[]);
 if(writable)for(const i of all.instances.filter(i=>i.behavior_ref===b.behavior_id)){
  const existing=refs.find(r=>r.target.owner_id===i.entity.owner_id&&r.target.property_id===name&&r.target.field==='property');
  if(existing?.writer&&(existing.writer.kind!=='machine'||existing.writer.id!==i.writer_ref))throw Error('Another machine controls this property.');
  if(existing)existing.writer={kind:'machine',id:i.writer_ref};else refs.push({reference_id:nextId('property',refs.map(r=>r.reference_id)),target:{asset_id:mapBinding(s)!.asset_ref,owner_id:i.entity.owner_id,field:'property',property_id:name,value_type:valueType},writer:{kind:'machine',id:i.writer_ref}});
 }
 return [graphCommand(s,{...s.machine_logic,world_references:refs,instance_behaviors:all})];
}
