import type {FlowDefinition,Scene} from './model';
import {nextId} from './model';
import {flowBehavior} from './flowActions';
import {gridEntities,gridDestinations} from './gridAuthoring';
import {behaviors} from './behaviorAuthoring';
import {mapBinding} from './mapAuthoring';
import {facingRefs} from './facingAuthoring';

export type CheckType='variable'|'cell'|'property'|'find'|'facing'|'distance'|'probability'|'machineState';
export type CellSpec={kind:'adjacent'|'cell'|'actor_relative';direction?:string;facing_ref?:string;x?:number;y?:number};
export type ConditionBinding={destination?:Record<string,unknown>;destinationOwned?:boolean;distanceQuery?:Record<string,unknown>;distanceQueryOwned?:boolean;worldReference?:Record<string,unknown>;selfProperty?:Record<string,unknown>;selfPropertyOwned?:boolean};
type ConditionLayout={conditionBindings?:Record<string,ConditionBinding>;checkTypes?:Record<string,CheckType>};
export const conditionBindings=(d:FlowDefinition)=>(d.layout as ConditionLayout|undefined)?.conditionBindings??{};
export function checkType(n:FlowDefinition['nodes'][number],definition?:FlowDefinition):CheckType|undefined {
 const chosen=(definition?.layout as ConditionLayout|undefined)?.checkTypes?.[n.node_id];
 if(chosen)return chosen;
 if(n.kind==='probability')return 'probability';
 if(n.kind==='destination.check')return 'cell';
 if(n.kind==='target')return 'find';if(n.kind!=='decision')return;
 const c=n.condition as Record<string,unknown>;
 if(c?.kind==='facing.compare')return 'facing';
 if(c?.kind==='distance.compare')return 'distance';
 if(c?.machine_ref)return 'machineState';
 if(c?.kind==='destination.clear'||c?.kind==='destination.blocked')return 'cell';
 if(c?.kind==='property.compare'||c?.kind==='world.compare')return 'property';
 const binding=c?.binding as {variable_ref?:string}|undefined;
 if(binding?.variable_ref&&binding.variable_ref!=='unconfigured')return 'variable';
 if(c?.variable_ref&&c.variable_ref!=='unconfigured')return 'variable';
}
export function changeCheckType(d:FlowDefinition,id:string,type:CheckType){
 const copy=structuredClone(d),old=copy.nodes.find(n=>n.node_id===id);if(!old)throw Error('This condition no longer exists.');
 if(old.kind==='destination.check'&&type!=='cell')throw Error('This Cell check supplies a checked destination. Disconnect its checked movement before changing the check type.');
 if(old.kind==='destination.check'&&type==='cell')return copy;
 const yes=old.when_true??old.when_found??{next:'unconnected'},no=old.when_false??old.when_missing??{next:'unconnected'};
 const common={node_id:id,...(old.label?{label:old.label}:{})};
 const node=type==='find'?{...common,kind:'target',target_id:id,actor_ref:'unconfigured',group_ref:'unconfigured',search:{direction:'facing',range:1,stop_on_terrain:true},when_found:{...yes as object,label:'Found'},when_missing:{...no as object,label:'Nothing found'}}:
 type==='probability'?{...common,label:String(old.label??'Probability'),kind:'probability',chance_percent:50,when_true:{...yes as object,label:'True'},when_false:{...no as object,label:'False'}}:
 {...common,kind:'decision',condition:type==='cell'?{kind:'destination.clear',destination_ref:'unconfigured'}:type==='property'?{kind:'property.compare',property_ref:'unconfigured',operator:'eq',value:0}:type==='facing'?{kind:'facing.compare',reference_ref:'unconfigured',operator:'eq',direction:'right'}:type==='distance'?{kind:'distance.compare',query_ref:'unconfigured',operator:'eq',value:true}:type==='machineState'?{machine_ref:'unconfigured',state_ref:'unconfigured'}:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{...yes as object,label:'True'},when_false:{...no as object,label:'False'}};
 copy.nodes=copy.nodes.map(n=>n.node_id===id?node:n);
 const layout=copy.layout as ConditionLayout|undefined;if(layout?.conditionBindings)delete layout.conditionBindings[id];
 copy.layout={...copy.layout as object,checkTypes:{...layout?.checkTypes,[id]:type}};
 return copy;
}
export function patchConditionBinding(d:FlowDefinition,id:string,binding:ConditionBinding,condition:Record<string,unknown>){
 const copy=structuredClone(d);copy.nodes.find(n=>n.node_id===id)!.condition=condition;
 copy.layout={...copy.layout as object,conditionBindings:{...conditionBindings(copy),[id]:binding}};return copy;
}
export function conditionDestinations(s:Scene,d:FlowDefinition):{destination_id:string;entity_ref?:string;cell:CellSpec;include_actors:boolean}[]{const b=flowBehavior(s,d);return [...(b?.destinations??gridDestinations(s)),...Object.values(conditionBindings(d)).flatMap(v=>v.destination?[v.destination as any]:[])] as any;}
export function configureCell(s:Scene,d:FlowDefinition,id:string,entity:string,direction:string,include:boolean){
 return configureCellSpec(s,d,id,entity,{kind:'adjacent',direction},include);
}
export function configureCellSpec(s:Scene,d:FlowDefinition,id:string,entity:string,cell:CellSpec,include:boolean,blocked?:boolean){
 const node=d.nodes.find(n=>n.node_id===id)!,old=conditionBindings(d)[id]?.destination,existing=(node.kind==='destination.check'?node:node.condition) as {destination_ref?:string;kind?:string};
 const all=s.machine_logic.flowcharts??[],used=[...conditionDestinations(s,d),...all.flatMap(f=>Object.values(conditionBindings(f)).flatMap(b=>b.destination?[b.destination]:[]))].map(v=>String(v.destination_id));
 const destination_id=String(old?.destination_id??(existing?.destination_ref!=='unconfigured'?existing?.destination_ref:undefined)??nextId('cell',used)),b=flowBehavior(s,d);
 const destinationOwned=conditionBindings(d)[id]?.destinationOwned??!conditionDestinations(s,{...d,layout:{}}).some(v=>v.destination_id===destination_id);
 const base=conditionDestinations(s,d).find(v=>v.destination_id===destination_id);
 const result=patchConditionBinding(d,id,{destinationOwned,destination:{...base,...old,destination_id,...(!b?{entity_ref:entity}:{}),cell,include_actors:include}}, {kind:(blocked??existing?.kind==='destination.blocked')?'destination.blocked':'destination.clear',destination_ref:destination_id});
 if(node.kind==='destination.check'){const check=result.nodes.find(n=>n.node_id===id)!;delete check.condition;check.destination_ref=destination_id;}
 return result;
}

export type DistanceQuery={query_id:string;entity_ref:string;target_ref:string;metric:string;radius:number};
export function conditionDistances(s:Scene,d:FlowDefinition):DistanceQuery[]{return [...(s.machine_logic.distance_queries??[]) as DistanceQuery[],...Object.values(conditionBindings(d)).flatMap(b=>b.distanceQuery?[b.distanceQuery as DistanceQuery]:[])];}
export function configureDistance(s:Scene,d:FlowDefinition,id:string,changes:Partial<DistanceQuery>){
 const node=d.nodes.find(n=>n.node_id===id)!,c=node.condition as Record<string,unknown>,previous=conditionBindings(d)[id],found=conditionDistances(s,d).find(q=>q.query_id===c.query_ref);
 const used=[...conditionDistances(s,d).map(q=>q.query_id),...(s.machine_logic.flowcharts??[]).flatMap(f=>Object.values(conditionBindings(f)).flatMap(b=>b.distanceQuery?[String(b.distanceQuery.query_id)]:[]))];
 const query_id=previous?.distanceQuery?.query_id??(c.query_ref&&c.query_ref!=='unconfigured'?c.query_ref:nextId('distance',used));
 const query={entity_ref:'unconfigured',target_ref:'unconfigured',metric:'cardinal_steps',radius:1,...found,...previous?.distanceQuery,...changes,query_id};
 return patchConditionBinding(d,id,{distanceQuery:query,distanceQueryOwned:previous?.distanceQueryOwned??!((s.machine_logic.distance_queries??[]) as DistanceQuery[]).some(q=>q.query_id===query_id)},{...c,query_ref:query_id});
}
export function conditionFacingChoices(s:Scene,d:FlowDefinition){
 const b=flowBehavior(s,d);
 return b?b.properties.filter(p=>p.semantic==='facing').map(p=>({id:String(p.name),label:'Self / '+p.name,field:'property_ref' as const})):
 facingRefs(s).filter(r=>r.semantic==='facing').map(r=>({id:r.reference_id,label:(gridEntities(s).find(e=>e.entity_id===r.target.owner_id)?.display_name??r.target.owner_id)+' / Facing',field:'reference_ref' as const}));
}
export type ConditionProperty={id:string;label:string;type:'int32'|'bool';reference?:Record<string,unknown>;self?:Record<string,unknown>};
export function conditionProperties(s:Scene,d:FlowDefinition):ConditionProperty[]{
 const b=flowBehavior(s,d);if(b){
  const entities=behaviors(s).instances.filter(i=>i.behavior_ref===b.behavior_id).map(i=>gridEntities(s).find(e=>e.entity_id===i.entity.owner_id));
  const names=new Set([...b.properties.filter(p=>p.field==='property').map(p=>String(p.name)),...entities.flatMap(e=>(e?.properties??[]).filter(p=>['bool','int'].includes(p.type)).map(p=>p.name))]);
  return [...names].flatMap(name=>{const declared=b.properties.find(p=>p.name===name),sample=entities.flatMap(e=>e?.properties??[]).find(p=>p.name===name),type=(declared?.value_type??sample?.type)==='bool'?'bool':'int32';if(!declared&&entities.some(e=>!e?.properties?.some(p=>p.name===name&&(p.type==='bool')===(type==='bool'))))return [];return [{id:name,label:name,type,self:{name,owner:'self',field:'property',value_type:type,writable:false}}];});
 }
 const refs=[...new Map([...(s.machine_logic.world_references??[]) as Record<string,any>[],...Object.values(conditionBindings(d)).flatMap(b=>b.worldReference?[b.worldReference as Record<string,any>]:[])].map(r=>[r.reference_id,r])).values()];
 const result:ConditionProperty[]=refs.filter(r=>r.target?.field==='property').map(r=>({id:String(r.reference_id),label:`${gridEntities(s).find(e=>e.entity_id===r.target.owner_id)?.display_name??r.target.owner_id} / ${r.target.property_id}`,type:r.target.value_type==='bool'?'bool':'int32',reference:r}));
 const map=mapBinding(s);if(map)for(const entity of gridEntities(s))for(const p of entity.properties??[])if(['int','bool'].includes(p.type)&&!refs.some(r=>r.target?.owner_id===entity.entity_id&&r.target?.property_id===p.name&&r.target?.field==='property'))result.push({id:'entity:'+entity.entity_id+':'+p.name,label:entity.display_name+' / '+p.name,type:p.type==='bool'?'bool':'int32',reference:{target:{asset_id:map.asset_ref,owner_id:entity.entity_id,field:'property',property_id:p.name,value_type:p.type==='bool'?'bool':'int32'}}});
 return result;
}
export function configureProperty(s:Scene,d:FlowDefinition,id:string,p:ConditionProperty){
 let ref=p.reference?.reference_id as string|undefined;
 if(!p.self&&!ref)ref=nextId('property',[...(s.machine_logic.world_references??[]) as Record<string,unknown>[],...(s.machine_logic.flowcharts??[]).flatMap(f=>Object.values(conditionBindings(f)).flatMap(b=>b.worldReference?[b.worldReference]:[]))].map(r=>String(r.reference_id)));
 const previous=conditionBindings(d)[id],selfPropertyOwned=previous?.selfPropertyOwned??!flowBehavior(s,d)?.properties.some(v=>v.name===p.id);
 const binding:ConditionBinding=p.self?{selfProperty:p.self,selfPropertyOwned}:p.reference?.reference_id?(previous?.worldReference?.reference_id===ref?{worldReference:previous.worldReference}:{}):{worldReference:{...p.reference,reference_id:ref}};
 return patchConditionBinding(d,id,binding,p.self?{kind:'property.compare',property_ref:p.id,operator:'eq',value:p.type==='bool'?false:0}:{kind:'world.compare',reference_ref:ref,operator:'eq',value:p.type==='bool'?false:0});
}
