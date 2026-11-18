import {bindProperty,propertyChoices} from './objectProperties';
import {definitionFor,propertyCheckFlow,setArguments,updateFlowDefinition,uses} from './flowAuthoring';
import type {Command,DocumentResult,Scene} from './model';
export function bindCheckProperty(doc:DocumentResult,scene:Scene,alias:string,name:string):Command[]{
 const callers=uses(scene,alias),def=definitionFor(doc,scene,alias);
 if(!def||!callers.length)throw Error('Connect the input to choose its object property.');
 const choice=propertyChoices(scene,callers[0].route.route_id).find(p=>p.name===name);
 if(!choice||choice.missing.length)throw Error('Choose a property present on every instance.');
 const type=choice.type==='boolean'?'bool':'int32';
 const oldType=def.parameters.find(p=>p.parameter_id==='value')?.value_type;
 if(type!==oldType){
  for(const s of doc.document.scenes)for(const link of s.machine_logic.flowchart_links??[])
   if(link.definition_ref===def.flowchart_id&&(s.scene_id!==scene.scene_id||link.flowchart_id!==alias)&&uses(s,link.flowchart_id).length)
    throw Error('This check is shared. Use an independent preset before changing its value type.');
 }
 const bindings=bindProperty(scene,callers[0].route.route_id,name,false);
 const staged={...scene,machine_logic:bindings[0].machine_logic as Scene['machine_logic']};
 const definition=propertyCheckFlow(def,type);
 const oldCondition=def.nodes.find(n=>n.node_id===def.root)?.condition as {operator?:string};
 const operator=oldCondition?.operator??'eq';
 (definition.nodes[0].condition as {operator:string}).operator=type==='bool'&&!['eq','ne'].includes(operator)?'eq':operator;
 return [...bindings,...updateFlowDefinition(staged,alias,definition),...setArguments(staged,alias,{value:name,...(type!==oldType?{limit:type==='bool'?false:0}:{})})];
}
