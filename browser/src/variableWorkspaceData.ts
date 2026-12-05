import type {DocumentResult,Variable} from './model';
export type VariableTags=Record<string,string[]>;
export type VariableRow={key:string;variable:Variable;sceneId?:string;scope:string};
export const variableKey=(id:string,sceneId?:string)=>JSON.stringify([sceneId??null,id]);
export function variableRows(doc:DocumentResult):VariableRow[]{return [
 ...(doc.document.project.package_variables??[]).map(variable=>({key:variableKey(variable.variable_id),variable,scope:'Package'})),
 ...doc.document.scenes.flatMap(s=>((s.variables??[]) as Variable[]).map(variable=>({key:variableKey(variable.variable_id,s.scene_id),variable,sceneId:s.scene_id,scope:'Scene · '+s.display_name})))
];}
export function normalizeTag(value:string){const tag=value.trim();if(!tag||tag.length>64||/[\u0000-\u001f]/.test(tag))throw Error('Tags must contain 1–64 printable characters.');return tag;}
export function readVariableTags(value:unknown):VariableTags{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid variable tags.');
 const result:VariableTags={};for(const [key,tags] of Object.entries(value)){
  const parsed=JSON.parse(key);if(!Array.isArray(parsed)||parsed.length!==2||(parsed[0]!==null&&typeof parsed[0]!=='string')||typeof parsed[1]!=='string'||!Array.isArray(tags)||tags.some(t=>typeof t!=='string')||tags.length>64)throw Error('Invalid variable tags.');
  result[key]=[...new Set(tags.map(normalizeTag))];
 }return result;
}
export type VariableUse={label:string;sceneId?:string;routeId?:string;nodeId?:string;flowId?:string};
export function variableUses(doc:DocumentResult,row:VariableRow):VariableUse[]{
 const result:VariableUse[]=[];
 const has=(value:unknown):boolean=>{if(!value||typeof value!=='object')return false;if(Array.isArray(value))return value.some(has);const v=value as Record<string,unknown>;return (v.variable_ref===row.variable.variable_id&&(v.variable_scope??v.scope??'scene')===(row.sceneId?'scene':'package'))||Object.values(v).some(has);};
 for(const s of doc.document.scenes){if(row.sceneId&&s.scene_id!==row.sceneId)continue;
  for(const r of s.machine_logic?.routes??[])if(has(r))result.push({label:s.display_name+' · '+r.route_id,sceneId:s.scene_id,routeId:r.route_id});
  for(const m of s.machine_logic?.machines??[])if(has(m.variable_writes))result.push({label:s.display_name+' · '+m.display_name+' (write permission)',sceneId:s.scene_id});
  if(has(s.entry_graph))result.push({label:s.display_name+' · Scene entry',sceneId:s.scene_id});
  if(has(s)&&!result.some(use=>use.sceneId===s.scene_id))result.push({label:s.display_name+' · Other references',sceneId:s.scene_id});
 }
 for(const f of doc.document.project.flowchart_definitions??[])if(has(f))result.push({label:'Shared flow · '+f.display_name});
 if(has(doc.document.project)&&!result.some(use=>!use.sceneId))result.push({label:'Shared project references'});
 return result;
}
