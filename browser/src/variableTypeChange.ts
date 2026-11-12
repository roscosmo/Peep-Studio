import type {Command,DocumentResult,FlowDefinition,Route,Scene} from "./model";
import {checkParameters,editableFlow,isGridFlow,definitionFor,setArguments,uses} from "./flowAuthoring";
type Type="int32"|"bool";
function convert(value:unknown,type:Type):number|boolean{
 if(type==='bool'&&(value===0||value===1))return value===1;
 if(type==='int32'&&typeof value==='boolean')return value?1:0;
 if(type==='bool'&&typeof value==='boolean')return value;
 throw Error('Only comparisons with 0 or 1 can convert to Boolean. Edit this check first.');
}
function typedDefinition(def:FlowDefinition,type:Type){
 if(!editableFlow(def)||isGridFlow(def)||!def.parameters.some(p=>p.parameter_id==='value'))throw Error(`“${def.display_name}” needs its variable binding updated before conversion.`);
 const next=structuredClone(def),condition=next.nodes.find(n=>n.node_id===next.root)!.condition as {operator:string};
 if(!['eq','ne'].includes(condition.operator)&&type==='bool')throw Error(`“${def.display_name}” uses ${condition.operator}; Boolean checks require = or ≠.`);
 next.parameters=checkParameters(type);return next;
}
export function planVariableTypeChange(doc:DocumentResult,id:string,type:Type){
 const variable=doc.document.project.package_variables?.find(v=>v.variable_id===id);
 if(type==='bool'&&variable?.value_type==='int32'&&variable.initial!==0&&variable.initial!==1)throw Error('Set the initial value to 0 or 1 before converting to Boolean.');
 const definitions=new Map<string,FlowDefinition>(),routes=new Map<Route,{scene:Scene;route:Route}>(),handled=new Set<object>(),labels:string[]=[];
 for(const scene of doc.document.scenes)for(const route of scene.machine_logic.routes)for(const node of route.response?.nodes??[]){
   const args=node.arguments as {value?:{variable_ref?:string;variable_scope?:string};limit?:unknown}|undefined;
   if(node.kind!=='call'||args?.value?.variable_ref!==id||args.value.variable_scope!=='package')continue;
   const def=definitionFor(doc,scene,String(node.flowchart_ref));if(!def)throw Error('A referenced flowchart is missing. Restore it before converting this variable.');
   const next=typedDefinition(def,type);definitions.set(def.flowchart_id,next);
   const limit=convert(args.limit,type);handled.add(args.value);
   let entry=routes.get(route);if(!entry){entry={scene,route:structuredClone(route)};routes.set(route,entry);}
   const call=entry.route.response!.nodes.find(n=>n.node_id===node.node_id)!;
   call.arguments={...args,limit};labels.push(`${scene.display_name??scene.scene_id} / ${def.display_name}`);
 }
 // A shared definition must not be changed underneath calls using other variables.
 for(const scene of doc.document.scenes)for(const route of scene.machine_logic.routes)for(const node of route.response?.nodes??[]){
   if(node.kind!=='call')continue;
   const def=definitionFor(doc,scene,String(node.flowchart_ref));if(!def||!definitions.has(def.flowchart_id))continue;
   const value=(node.arguments as {value?:object}|undefined)?.value;
   if(!value||!handled.has(value))throw Error(`“${def.display_name}” is shared with another binding. Make an independent copy before changing its type.`);
 }
 function inspect(value:unknown,path:string){
   if(!value||typeof value!=='object')return;
   const item=value as Record<string,unknown>;
   if(item.variable_ref===id&&!handled.has(item))throw Error(`Another use needs updating before conversion: ${path}`);
   for(const [key,child] of Object.entries(item))inspect(child,`${path}.${key}`);
 }
 inspect(doc.document,'project');
 const commands:Command[]=[...definitions.values()].map(definition=>({kind:'project.flowchart.set',definition}));
 for(const {scene,route} of routes.values())commands.push({kind:'scene.response.set',scene_id:scene.scene_id,route});
 return {commands,labels};
}
export function bindCheckVariable(doc:DocumentResult,scene:Scene,alias:string,id:string):Command[]{
 const variable=doc.document.project.package_variables?.find(v=>v.variable_id===id),def=definitionFor(doc,scene,alias);
 if(!variable||!def)throw Error('Choose an existing variable and flowchart.');
 const type=variable.value_type,old=def.parameters.find(p=>p.parameter_id==='value')?.value_type;
 if(old===type)return setArguments(scene,alias,{value:{variable_scope:'package',variable_ref:id}});
 const definition=typedDefinition(def,type);
 for(const other of doc.document.scenes)for(const link of other.machine_logic.flowchart_links??[]){
   if(link.definition_ref===def.flowchart_id&&(other.scene_id!==scene.scene_id||link.flowchart_id!==alias)&&uses(other,link.flowchart_id).length)throw Error('This flowchart is shared with another binding. Make an independent copy before changing its input type.');
 }
 const commands:Command[]=[{kind:'project.flowchart.set',definition}];
 const updatedRoutes=new Map<Route,Route>();
 for(const {route,call} of uses(scene,alias)){
   const copy=updatedRoutes.get(route)??structuredClone(route);updatedRoutes.set(route,copy);
   const node=copy.response!.nodes.find(n=>n.node_id===call.node_id)!;
   const args=node.arguments as Record<string,unknown>;
   node.arguments={...args,value:{variable_scope:'package',variable_ref:id},limit:convert(args.limit,type)};
 }
 for(const route of updatedRoutes.values())commands.push({kind:'scene.response.set',scene_id:scene.scene_id,route});
 return commands;
}
