import type {Logic,Scene,FlowDefinition} from './model';
import {conditionBindings} from './flowConditions';
import {reachableFlowNodes} from './flowWorkspace';
import {gridEntities} from './gridAuthoring';

type Row={id:string;graph:Logic;properties?:Record<string,unknown>[];destinations?:Record<string,unknown>[]};
const rows=(graph:Logic):Row[]=>[{id:'',graph},...((graph.instance_behaviors as {behaviors?:{behavior_id:string;machine_logic:Logic;properties:Record<string,unknown>[];destinations?:Record<string,unknown>[]}[]}|undefined)?.behaviors??[]).map(b=>({id:b.behavior_id,graph:b.machine_logic,properties:b.properties,get destinations(){return b.destinations;},set destinations(value){b.destinations=value;}}))];
const allBindings=(d:FlowDefinition)=>Object.values(conditionBindings(d));
/** Publish only references used by connected checks. Layout/draft edits do not
 * create destinations, world references or Self property declarations. */
export function projectConditionBindings(base:Scene,scene:Scene,graph:Logic){
 const old=rows(base.machine_logic),current=rows(graph);
 current.forEach(row=>{
  const prior=old.find(v=>v.id===row.id),used=(row.graph.flowcharts??[]).flatMap(d=>{const live=reachableFlowNodes(d);return Object.entries(conditionBindings(d)).filter(([id])=>live.has(id)).map(([,b])=>b);});
  const before=(prior?.graph.flowcharts??[]).flatMap(allBindings);
  const refs=[...(row.graph.world_references??[]) as Record<string,any>[]],destinations=[...(row.properties?row.destinations??[]:row.graph.destinations??[]) as Record<string,any>[]];
  const nodes=JSON.stringify((row.graph.flowcharts??[]).map(d=>({nodes:d.nodes,bindings:(d.layout as any)?.actionBindings})))+JSON.stringify(row.graph.routes);
  const drop=(list:Record<string,any>[],oldIds:unknown[],active:unknown[],field:string)=>list.filter(item=>!oldIds.includes(item[field])||active.includes(item[field])||nodes.includes(JSON.stringify(item[field])));
  const activeDest=used.flatMap(b=>b.destination?[b.destination.destination_id]:[]),activeRefs=used.flatMap(b=>b.worldReference?[b.worldReference.reference_id]:[]);
  let nextDest=drop(destinations,before.flatMap(b=>b.destination&&b.destinationOwned!==false?[b.destination.destination_id]:[]),activeDest,'destination_id'),nextRefs=drop(refs,before.flatMap(b=>b.worldReference?[b.worldReference.reference_id]:[]),activeRefs,'reference_id');
  for(const binding of used){
   if(binding.destination&&(row.properties||gridEntities(scene).some(e=>e.entity_id===binding.destination!.entity_ref))){const d=binding.destination;nextDest=[...nextDest.filter(v=>v.destination_id!==d.destination_id),d];}
   if(binding.worldReference){const r=binding.worldReference;nextRefs=[...nextRefs.filter(v=>v.reference_id!==r.reference_id),r];}
   if(binding.selfProperty&&row.properties&&!row.properties.some(p=>p.name===binding.selfProperty!.name))row.properties.push(structuredClone(binding.selfProperty));
  }
  if(nextDest.length||destinations.length){if(row.properties)row.destinations=nextDest;else row.graph.destinations=nextDest;}
  if(nextRefs.length||refs.length)row.graph.world_references=nextRefs;
  if(!row.properties){
   const queries=[...(row.graph.distance_queries??[]) as Record<string,any>[]],active=used.flatMap(b=>b.distanceQuery?[b.distanceQuery.query_id]:[]);
   let next=drop(queries,before.flatMap(b=>b.distanceQuery&&b.distanceQueryOwned!==false?[b.distanceQuery.query_id]:[]),active,'query_id');
   for(const b of used)if(b.distanceQuery){const q=b.distanceQuery,ids=new Set(gridEntities(scene).map(e=>e.entity_id));if(q.entity_ref!==q.target_ref&&ids.has(String(q.entity_ref))&&ids.has(String(q.target_ref)))next=[...next.filter(v=>v.query_id!==q.query_id),q];}
   if(next.length||queries.length)row.graph.distance_queries=next;
  }
  if(row.properties){const active=used.flatMap(b=>b.selfProperty?[b.selfProperty.name]:[]),removed=before.flatMap(b=>b.selfProperty&&b.selfPropertyOwned!==false?[b.selfProperty.name]:[]);for(let i=row.properties.length-1;i>=0;i--)if(removed.includes(row.properties[i].name)&&!active.includes(row.properties[i].name)&&!nodes.includes(JSON.stringify(row.properties[i].name)))row.properties.splice(i,1);}
 });
}
