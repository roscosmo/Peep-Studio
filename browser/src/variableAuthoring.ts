import type {Command,DocumentResult,Variable} from "./model";
export type VariableFields={name:string;type:"int32"|"bool";initial:string;minimum:string;maximum:string};
export function variableFields(variable?:Variable):VariableFields{
 return {name:variable?.variable_id??'',type:variable?.value_type??'int32',initial:String(variable?.initial??0),minimum:String(variable?.minimum??0),maximum:String(variable?.maximum??100)};
}
export function variableCommand(doc:DocumentResult,fields:VariableFields,id?:string,sceneId?:string):Command[]{
 const ident=id??fields.name.trim().toLowerCase().replace(/[^a-z0-9_.-]+/g,'_');
 if(!/^[a-z][a-z0-9_.-]{0,63}$/.test(ident))throw Error('Use a name starting with a letter.');
 const scene=sceneId?doc.document.scenes.find(s=>s.scene_id===sceneId):undefined;
 if(sceneId&&!scene)throw Error('Choose an existing Scene.');
 const existing=scene?(scene.variables??[]) as Variable[]:doc.document.project.package_variables??[];
 if(id&&!existing.some(v=>v.variable_id===id))throw Error('This variable no longer exists.');
 if(!id&&existing.some(v=>v.variable_id===ident))throw Error('A variable with that name already exists.');
 let variable:Variable;
 if(fields.type==='bool'){
   if(!['true','false'].includes(fields.initial))throw Error('Choose an initial Boolean value.');
   variable={variable_id:ident,value_type:'bool',initial:fields.initial==='true'};
 }else{
   const values=[fields.initial,fields.minimum,fields.maximum];
   if(values.some(v=>!v.trim()||!Number.isInteger(Number(v))||Number(v)<-2147483648||Number(v)>2147483647))throw Error('Use whole numbers between −2147483648 and 2147483647.');
   const [initial,minimum,maximum]=values.map(Number);
   if(minimum>maximum)throw Error('Minimum must not exceed maximum.');
   if(initial<minimum||initial>maximum)throw Error('Initial value must be within the range.');
   variable={variable_id:ident,value_type:'int32',initial,minimum,maximum};
 }
 return [...(doc.document.project.variable_model==='scoped_v1'?[]:[{kind:'project.variables.enable'}]),{kind:sceneId?(id?'variable.update':'variable.add'):(id?'package_variable.update':'package_variable.add'),...(sceneId?{scene_id:sceneId}:{}),variable}];
}
