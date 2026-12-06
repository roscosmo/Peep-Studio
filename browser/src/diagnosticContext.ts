import type {DocumentResult,Issue,Scene} from './model';
import type {LogicWorkspace} from './logicWorkspace';
import {gridEntities,collisionOccupancyCount} from './gridAuthoring';
import {flowNodeLabel} from './flowNodeLabels';
import {definitionFor} from './flowAuthoring';

export type DiagnosticLink={label:string;kind:'scene'|'machine'|'state'|'route'|'flow'|'object';sceneId:string;id:string;routeId?:string;nodeId?:string;property?:'Collision'|'Facing'};
export type DiagnosticContext={chain:DiagnosticLink[];subject?:DiagnosticLink;repair?:DiagnosticLink;summary?:string;guidance?:string};
const token=(path:string,key:string)=>path.match(new RegExp('(?:^|\\.)'+key+'\\[([^\\]]+)\\]'))?.[1];
function find<T>(items:T[],key:string|undefined,id:(v:T)=>string):T|undefined{return key===undefined?undefined:items.find(v=>id(v)===key)??(/^\d+$/.test(key)?items[Number(key)]:undefined);}
/** Read-only resolution. Publication IDs are opaque: use the recorded correspondence. */
export function diagnosticContext(doc:DocumentResult,issue:Issue,workspaces:Record<string,LogicWorkspace>={}):DiagnosticContext{
 const path=issue.path??'',scene=find(doc.document.scenes,token(path,'scenes')??token(path,'scene'),s=>s.scene_id);
 if(!scene)return {chain:[]};
 const chain:DiagnosticLink[]=[{label:scene.display_name,kind:'scene',sceneId:scene.scene_id,id:scene.scene_id}];
 const route=find(scene.machine_logic.routes,token(path,'routes'),r=>r.route_id);
 if(!route){
  const entity=find(gridEntities(scene),token(path,'entities'),e=>e.entity_id);
  if(entity)chain.push({label:entity.display_name,kind:'object',sceneId:scene.scene_id,id:entity.entity_id});
  const machine=find(scene.machine_logic.machines,token(path,'machines'),m=>m.machine_id);
  if(machine)chain.push({label:machine.display_name,kind:'machine',sceneId:scene.scene_id,id:machine.machine_id});
  const state=find(scene.states,token(path,'states'),s=>s.state_id);
  if(state)chain.push({label:state.display_name,kind:'state',sceneId:scene.scene_id,id:state.state_id});
  return {chain};
 }
 const link=(kind:DiagnosticLink['kind'],id:string,label:string,nodeId?:string):DiagnosticLink=>({kind,id,label,sceneId:scene.scene_id,routeId:route.route_id,nodeId});
 const machine=scene.machine_logic.machines.find(m=>m.machine_id===route.machine_ref);
 if(machine)chain.push(link('machine',machine.machine_id,machine.display_name));
 for(const id of route.from_states){const state=scene.states.find(s=>s.state_id===id);if(state)chain.push(link('state',id,state.display_name));}
 const input=scene.input_actions.find(i=>i.action_id===route.event_ref),event=(scene.machine_logic.events as {event_id:string;display_name?:string}[]??[]).find(e=>e.event_id===route.event_ref);
 chain.push(link('route',route.route_id,input?`${input.logical_source.replace(/^(BUTTON_|JOY_)/,'')} · ${input.event_kind??'press'}`:event?.display_name??route.event_ref));
 const nodeToken=token(path,'nodes');let node=find(route.response?.nodes??[],nodeToken,n=>n.node_id);
 const matches=Object.values(workspaces[scene.scene_id]?.ordinaryFlows??{}).filter(r=>!r.scope).flatMap(record=>record.calls.filter(c=>c.route===route.route_id).flatMap(call=>{
  const index=call.publishedNodes.findIndex(n=>n.node_id===nodeToken);if(index<0)return [];
  const published=call.publishedNodes[index],live=route.response?.nodes.find(n=>n.node_id===published.node_id),restored=route.response?.nodes.find(n=>n.node_id===call.call.node_id&&n.kind==='call'&&n.flowchart_ref===record.definition.flowchart_id);
  if(!live&&!restored)return [];
  if(live&&JSON.stringify(live)!==JSON.stringify(published))return [];
  const source=record.definition.nodes.filter(n=>!(n.kind==='return'&&n.output_ref))[index];
  return source?[{record,source,published,call}]:[];
 }));
 if(matches.length===1){const {record,source,published,call}=matches[0];node=published;
  chain.push(link('flow',record.definition.flowchart_id,record.definition.display_name));
  let label=String(source.label??'');if(!label){try{label=flowNodeLabel(source,record.definition,scene,call.call.arguments as Record<string,unknown>??{});}catch{label='Logic operation';}}
  chain.push(link('flow',record.definition.flowchart_id,label,source.node_id));
 }else if(node){
  const alias=node.kind==='call'&&typeof node.flowchart_ref==='string'?node.flowchart_ref:undefined;
  const definition=alias?definitionFor(doc,scene,alias):undefined;
  if(alias&&definition)chain.push(link('flow',alias,definition.display_name));
  else chain.push(link('route',route.route_id,String(node.label??({target:'Check group in range',decision:'Condition',actions:'Actions',call:'Flow call'} as Record<string,string>)[node.kind]??'Logic operation'),node.node_id));
 }
 if(issue.code==='CHECKED_DESTINATION_BINDING'&&issue.message==='Bind each returned value exactly once to a distinct caller identity'){
  const repair=chain.at(-1)?.kind==='flow'?chain.at(-1):undefined;
  return {chain,repair,summary:repair?`“${repair.label}” has an incomplete or conflicting result connection.`:'A flowchart has an incomplete or conflicting result connection.',
   guidance:'Each result passed out of this flowchart needs its own result in the following logic. Connect every returned result once, and keep different results separate. Review the flowchart’s outputs and the connections that use them.'+(repair?'':' Studio could not identify the exact flowchart from this report; use the technical details to trace it.')};
 }
 const actor=typeof node?.actor_ref==='string'?gridEntities(scene).find(e=>e.entity_id===node.actor_ref):undefined;
 const occupancy=issue.code==='TARGETED_INPUT_INVALID'&&issue.message==='Directional target requires registered map occupancy coordinates';
 const facing=issue.code==='TARGETED_INPUT_INVALID'&&issue.message==='Facing must be a named facing reference owned by the queried actor';
 if(actor&&(occupancy||facing)){
  const property=occupancy?'Collision':'Facing',subject={...link('object',actor.entity_id,actor.display_name),property} as DiagnosticLink;
  return {chain,subject,summary:occupancy?`${actor.display_name} is not registered for this directional search.`:`This directional search cannot use ${actor.display_name}’s Facing.`,guidance:occupancy?(collisionOccupancyCount(scene,actor.entity_id)===0?'This search requires Collision to be enabled on the referenced object. Enable it, or change the search to remove that dependency.':'Review this object’s map registration and the search’s object binding.'):'Review the referenced object’s Facing and the controller that owns it. The search must use that object’s own Facing.'};
 }
 return {chain};
}
