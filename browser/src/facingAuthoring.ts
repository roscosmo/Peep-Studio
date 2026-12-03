import {graphCommand,nextId,type Command,type Scene,type DocumentResult} from './model';
import {gridEntities,type GridEntity} from './gridAuthoring';
import {mapBinding} from './mapAuthoring';
import {behaviors,behaviorSelection,objectBehavior} from './behaviorAuthoring';
export const directions=['up','right','down','left'] as const;
export type Direction=typeof directions[number];
// Public service.hello.scene_machines.facing.storage_values, not display order.
export const facingValues:Record<Direction,number>={left:0,right:1,up:2,down:3};
export const directionName=(s:string)=>s[0].toUpperCase()+s.slice(1);
export type FacingRef={reference_id:string;semantic?:string;target:{asset_id:string;owner_id:string;field:string;property_id:string;value_type:string};writer?:{kind:string;id:string}|null};
export const facingRefs=(s:Scene)=>(s.machine_logic.world_references??[]) as FacingRef[];
export const objectFacing=(s:Scene,id:string)=>facingRefs(s).find(r=>r.semantic==='facing'&&r.target.owner_id===id);
export const initialFacing=(e:GridEntity,name='Facing'):Direction=>directions.find(d=>facingValues[d]===e.properties?.find(p=>p.name===name)?.value)??'down';
export type ObjectLogicBinding={id:string;label:string;kind:'machine'|'behaviour';properties:string[]};
// An instance's writer_ref is backend authority, not its author-facing controller.
export function objectLogicBindings(s:Scene,entityId:string):ObjectLogicBinding[]{
 const entity=gridEntities(s).find(e=>e.entity_id===entityId),ref=objectFacing(s,entityId);
 if(!entity)return [];
 const instance=objectBehavior(s,entityId),behavior=behaviors(s).behaviors.find(b=>b.behavior_id===instance?.behavior_ref);
 const rows=new Map<string,ObjectLogicBinding>();
 const add=(property:string,usesBehavior:boolean,writer?:string|null)=>{
  const id=usesBehavior?behavior!.behavior_id:writer;if(!id)return;
  const kind=usesBehavior?'behaviour':'machine',key=kind+':'+id;
  const row=rows.get(key)??{id,kind,label:usesBehavior?(behavior!.machine_logic.machines[0]?.display_name??id):(s.machine_logic.machines.find(m=>m.machine_id===id)?.display_name??id),properties:[]};
  row.properties.push(property);rows.set(key,row);
 };
 add('Position',!!behavior?.properties.some(p=>p.owner==='self'&&p.writable&&['entity_x','entity_y'].includes(String(p.field))),entity.position_writer);
 if(ref)add('Facing',!!behavior&&ref.writer?.id===instance?.writer_ref,ref.writer?.id);
 return [...rows.values()];
}
export function facingChoices(s:Scene,routeId?:string){
 const b=routeId?behaviorSelection(s,routeId)?.behavior:undefined,objects=gridEntities(s);
 if(b){
  const instances=behaviors(s).instances.filter(i=>i.behavior_ref===b.behavior_id);
  const refs=instances.map(i=>objectFacing(s,i.entity.owner_id));
  // A reusable write must resolve on every attached object. Never offer a half-bound target.
  if(!instances.length||refs.some(r=>!r))return [];
  const name=refs[0]!.target.property_id;if(refs.some(r=>r!.target.property_id!==name))return [];
  const names=instances.map(i=>objects.find(e=>e.entity_id===i.entity.owner_id)?.display_name??i.entity.owner_id);
  return [{id:name,label:names.length===1?names[0]:`Bound object (${names.join(', ')})`}];
 }
 const machine=routeId?s.machine_logic.routes.find(r=>r.route_id===routeId)?.machine_ref:undefined;
 return facingRefs(s).filter(r=>{
  if(r.semantic!=='facing')return false;
  if(!machine)return true;
  const controller=objectLogicBindings(s,r.target.owner_id).find(c=>c.properties.includes('Facing'));
  return !controller||(controller.kind==='machine'&&controller.id===machine);
 }).map(r=>({id:r.reference_id,label:objects.find(e=>e.entity_id===r.target.owner_id)?.display_name??r.target.owner_id}));
}
export function facingCommands(s:Scene,entityId:string,direction:Direction,writer?:string):Command[]{
 const entity=gridEntities(s).find(e=>e.entity_id===entityId);if(!entity)throw Error('Object no longer exists.');
 const ref=objectFacing(s,entityId),name=ref?.target.property_id??'Facing';
 const previous=entity.properties?.find(p=>p.name===name);if(previous&&previous.type!=='int')throw Error(`${name} already exists with a different type.`);
 const properties=[...(entity.properties??[]).filter(p=>p.name!==name),{name,type:'int',value:facingValues[direction]}];
 const asset=mapBinding(s)?.asset_ref;if(!asset)throw Error('Attach a map before adding Facing.');
 const instance=objectBehavior(s,entityId);
 if(instance&&ref?.writer&&(ref.writer.kind!=='machine'||ref.writer.id!==instance.writer_ref))throw Error('Another machine controls this Facing property. Its ownership has been preserved.');
 const next:FacingRef={...ref,reference_id:ref?.reference_id??nextId('facing',facingRefs(s).map(r=>r.reference_id)),semantic:'facing',target:ref?.target??{asset_id:asset,owner_id:entityId,field:'property',property_id:name,value_type:'int32'},writer:instance?{kind:'machine',id:instance.writer_ref}:writer===undefined?(ref?.writer??null):writer?{kind:'machine',id:writer}:null};
 return [{kind:'scene.entity.set',scene_id:s.scene_id,entity_id:entityId,changes:{properties}},graphCommand(s,{...s.machine_logic,world_references:[...facingRefs(s).filter(r=>r.reference_id!==next.reference_id),next]})];
}
// Removing Facing must not orphan consumers or lose the reference's writer identity.
export function facingDisableReason(s:Scene,entityId:string):string|undefined{
 const entity=gridEntities(s).find(e=>e.entity_id===entityId),ref=objectFacing(s,entityId);
 if(!entity||!ref)return;
 const selector=directionalSelector(s,entity);
 if(selector)return 'Facing is used by directional artwork. Remove its directional mappings before turning Facing off.';
 if(ref.writer)return 'Facing is owned by a controller. Remove its Facing bindings and dependent logic before turning Facing off.';
 const contains=(value:unknown):boolean=>value===ref.reference_id||(Array.isArray(value)?value.some(contains):!!value&&typeof value==='object'&&Object.values(value).some(contains));
 const graph={...s.machine_logic,world_references:facingRefs(s).filter(r=>r!==ref)};
 if(contains(graph))return 'Facing is used by logic, an attack or a projectile. Remove those references before turning Facing off.';
 const instance=objectBehavior(s,entityId),behavior=behaviors(s).behaviors.find(b=>b.behavior_id===instance?.behavior_ref);
 if(behavior?.properties.some(p=>p.semantic==='facing'||p.name===ref.target.property_id))return 'Facing is used by the attached behaviour. Remove that binding before turning Facing off.';
}
export function disableObjectFacing(s:Scene,entityId:string):Command[]{
 const entity=gridEntities(s).find(e=>e.entity_id===entityId),ref=objectFacing(s,entityId);
 if(!entity||!ref)return [];
 const reason=facingDisableReason(s,entityId);if(reason)throw Error(reason);
 const selector=directionalSelector(s,entity);
 if(selector&&!editableDirections(s,entity))throw Error('Facing is used by custom artwork rules. Remove those rules before disabling it.');
 return [{kind:'scene.entity.set',scene_id:s.scene_id,entity_id:entityId,changes:{properties:(entity.properties??[]).filter(p=>p.name!==ref.target.property_id)}},
 graphCommand(s,{...s.machine_logic,world_references:facingRefs(s).filter(r=>r.reference_id!==ref.reference_id),presentation_selectors:selectors(s).filter(x=>x!==selector)})];
}
export function enableBehaviorFacing(s:Scene,id:string):Command[]{
 const all=structuredClone(behaviors(s)),b=all.behaviors.find(b=>b.behavior_id===id);if(!b)throw Error('Behaviour no longer exists.');
 const existing=b.properties.find(p=>p.name==='Facing');if(existing&&existing.semantic!=='facing')throw Error('This behaviour already has a different property named Facing.');
 if(!existing)b.properties.push({name:'Facing',owner:'self',field:'property',value_type:'int32',writable:true,semantic:'facing'});
 let staged:Scene={...s,machine_logic:{...s.machine_logic,instance_behaviors:all}};const commands:Command[]=[];
 for(const instance of all.instances.filter(i=>i.behavior_ref===id)){
  const e=gridEntities(s).find(e=>e.entity_id===instance.entity.owner_id);if(!e)throw Error('A bound object is missing.');
  const existingRef=objectFacing(s,e.entity_id);if(!existingRef)throw Error(`Add Facing in ${e.display_name}'s object properties before using it in this shared behaviour.`);if(existingRef&&existingRef.target.property_id!=='Facing')throw Error('The bound object uses another Facing property. Preserve and resolve that binding first.');
  const p=e.properties?.find(p=>p.name==='Facing');if(p&&(p.type!=='int'||!Object.values(facingValues).includes(Number(p.value))))throw Error(`${e.display_name} has an incompatible Facing value.`);
  const edits=facingCommands(staged,e.entity_id,initialFacing(e));commands.push(edits[0]);staged={...staged,machine_logic:edits[1].machine_logic as Scene['machine_logic']};
 }
 return [...commands,graphCommand(s,staged.machine_logic)];
}
export function facingWriteCommands(s:Scene,routeId:string,action:{reference_ref?:string;property_ref?:string}):Command[]{
 const selected=behaviorSelection(s,routeId);if(selected){if(!facingChoices(s,routeId).some(c=>c.id===action.property_ref))throw Error('Configure Facing on each object attached to this behaviour first.');if(selected.behavior.properties.some(p=>p.name===action.property_ref&&p.semantic==='facing'))return [];if(action.property_ref!=='Facing')throw Error('Choose the object Facing property.');return enableBehaviorFacing(s,selected.behavior.behavior_id);}
 const ref=facingRefs(s).find(r=>r.reference_id===action.reference_ref&&r.semantic==='facing');if(!ref)throw Error('Choose an object with Facing.');
 const controller=objectLogicBindings(s,ref.target.owner_id).find(c=>c.properties.includes('Facing'));
 if(controller?.kind==='behaviour')throw Error(`${controller.label} controls this object's Facing. Edit its Set Facing action there.`);
 const route=s.machine_logic.routes.find(r=>r.route_id===routeId)!;
 if(ref.writer&&(ref.writer.kind!=='machine'||ref.writer.id!==route.machine_ref))throw Error('Another machine controls this Facing property. Change its controller in the object inspector.');
 return ref.writer?[]:[graphCommand(s,{...s.machine_logic,world_references:facingRefs(s).map(r=>r===ref?{...r,writer:{kind:'machine',id:route.machine_ref}}:r)})];
}
type Rule={when?:{kind:string;reference_ref:string;operator:string;direction:Direction};visual_ref?:string;animation_ref?:string};
type Selector={selector_id:string;object_ref:string;rules:Rule[]};
export const selectors=(s:Scene)=>(s.machine_logic.presentation_selectors??[]) as Selector[];
export const directionalSelector=(s:Scene,e:GridEntity)=>selectors(s).find(x=>x.object_ref===(e.visual_ref??e.visual_bindings?.[0]?.object_ref));
export function editableDirections(s:Scene,e:GridEntity){const selector=directionalSelector(s,e),ref=objectFacing(s,e.entity_id);return !selector||selector.rules.every((r,i)=>i===selector.rules.length-1?!r.when:r.when?.kind==='facing.compare'&&r.when.reference_ref===ref?.reference_id&&r.when.operator==='eq'&&directions.includes(r.when.direction))&&new Set(selector.rules.flatMap(r=>r.when?[r.when.direction]:[])).size===selector.rules.length-1;}
export const artworkValue=(r?:{visual_ref?:string;animation_ref?:string})=>r?.animation_ref?`animation:${r.animation_ref}`:r?.visual_ref??'';
export function setDirectionalArtwork(d:DocumentResult,s:Scene,e:GridEntity,dir:Direction,value:string):Command[]{
 const ref=objectFacing(s,e.entity_id),visual=s.objects.find(o=>o.object_id===(e.visual_ref??e.visual_bindings?.[0]?.object_ref));if(!ref||!visual?.defaults.visual_ref)throw Error('Assign base artwork and Facing first.');
 if(!editableDirections(s,e))throw Error('This object has other presentation rules. They have been preserved.');
 const old=directionalSelector(s,e);const rules=(old?.rules??[]).filter(r=>r.when&&r.when.direction!==dir);
 if(value){const animation=value.startsWith('animation:')?d.document.animations?.find(a=>a.animation_id===value.slice(10)):undefined;
 const frames=animation?animation.frame_refs:[value];const base=d.document.compiled_asset_frames?.find(f=>f.frame_id===visual.defaults.visual_ref);
 if(!base||!frames.length||frames.some(id=>{const f=d.document.compiled_asset_frames?.find(f=>f.frame_id===id);return !f||f.width!==base.width||f.height!==base.height;}))throw Error('Directional artwork must match the base artwork size.');
 rules.push({when:{kind:'facing.compare',reference_ref:ref.reference_id,operator:'eq',direction:dir},...(animation?{animation_ref:animation.animation_id}:{visual_ref:value})});}
 const next=selectors(s).filter(x=>x!==old);
 if(rules.length)next.push({selector_id:old?.selector_id??nextId('facing_art',next.map(x=>x.selector_id)),object_ref:visual.object_id,rules:[...rules,...[visual.animation_ref?{animation_ref:visual.animation_ref}:{visual_ref:visual.defaults.visual_ref}]]});
 return [{kind:'scene.presentation_selectors.set',scene_id:s.scene_id,selectors:next}];
}
export function facingArtwork(s:Scene,e:GridEntity){const ref=objectFacing(s,e.entity_id),selector=directionalSelector(s,e);if(!ref||!selector||!editableDirections(s,e))return undefined;const dir=initialFacing(e,ref.target.property_id);return selector.rules.find(r=>!r.when||r.when.direction===dir);}

export function directionalFallbackCommands(d:DocumentResult,s:Scene,e:GridEntity,value:string):Command[]{
 const old=directionalSelector(s,e);if(!old||!editableDirections(s,e))return [];
 if(!value)throw Error('Clear directional artwork before removing the base artwork.');
 const animation=value.startsWith('animation:')?d.document.animations?.find(a=>a.animation_id===value.slice(10)):undefined;
 const fallback=animation?{animation_ref:animation.animation_id}:{visual_ref:value};
 const ids=(rule:{animation_ref?:string;visual_ref?:string})=>rule.animation_ref?d.document.animations?.find(a=>a.animation_id===rule.animation_ref)?.frame_refs??[]:rule.visual_ref?[rule.visual_ref]:[];
 const frames=d.document.compiled_asset_frames??[],first=frames.find(f=>f.frame_id===ids(fallback)[0]);
 if(!first||[...old.rules.slice(0,-1),fallback].some(rule=>!ids(rule).length||ids(rule).some(id=>{const f=frames.find(f=>f.frame_id===id);return !f||f.width!==first.width||f.height!==first.height;})))throw Error('Base and directional artwork must have the same size.');
 return [{kind:'scene.presentation_selectors.set',scene_id:s.scene_id,selectors:selectors(s).map(x=>x===old?{...old,rules:[...old.rules.slice(0,-1),fallback]}:x)}];
}
