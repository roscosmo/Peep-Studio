import {InspectorIdentity} from './InspectorIdentity';
import type {ReactNode} from 'react';
import {DeleteLabel} from './DeleteLabel';
import {isOrdinaryFlow} from './ordinaryFlows';
import {FlowConditionFields} from './FlowConditionFields';
import {removeFlowExit} from './flowWireGestures';
import {VariableInspector} from './VariableInspector';
import {FlowActionFields} from './FlowActionFields';
import {flowActions,resolveFlowAction,setFlowAction} from './flowActions';
import {propertyChoices,bindProperty} from './objectProperties';
import {useState} from 'react';
import {declareSentValue} from './targetAuthoring';
import {operators,updateFlowDefinition,uses} from './flowAuthoring';
import {gridDestinations,setGridDestination} from './gridAuthoring';
import {nextId} from './model';
import type {Command,Route} from './model';
import type {FlowDefinition,Scene,DocumentResult} from './model';
import {gridEntities} from './gridAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {objectFacing} from './facingAuthoring';
import {behaviors} from './behaviorAuthoring';
import {removeFlowNode} from './flowGraph';
export function FlowNodeProperties({definition:d,nodeId,scene,document:doc,change,edit,remove,ownership,connected}:{definition:FlowDefinition;ownership?:ReactNode;connected?:boolean;nodeId?:string;scene:Scene;document:DocumentResult;change:(d:FlowDefinition)=>void;edit:(build:(s:Scene,d:DocumentResult)=>Command[],after?:()=>void)=>void;remove:()=>void}){
 const [newVariable,setNewVariable]=useState(false);
 const [valueName,setValueName]=useState(''),[valueType,setValueType]=useState<'int32'|'boolean'>('int32');
 const stored=d.nodes.find(n=>n.node_id===nodeId),draft=stored?.kind==='actions'?flowActions(d,stored.node_id,scene)[0]:undefined;
 const n=stored&&draft?.kind==='send_input'?{...stored,...draft}:stored;
 const patch=(v:Record<string,unknown>)=>{if(n?.kind==='send_input'){edit((s,doc)=>setFlowAction(doc,s,d,n.node_id,0,{...n,...v,kind:'send_input'}));return;}const copy=structuredClone(d);Object.assign(copy.nodes.find(n=>n.node_id===nodeId)!,v);change(copy);};
 if(!n)return <><InspectorIdentity icon="flow" kind="Flow"><input aria-label="Flow name" key={d.flowchart_id+d.display_name} defaultValue={d.display_name} maxLength={96} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==d.display_name)change({...d,display_name:name});}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></InspectorIdentity>{ownership}<p className="field-note">{isOrdinaryFlow(d)?"Only this response":"Reusable flow"}</p>{!isOrdinaryFlow(d)&&!scene.machine_logic.flowchart_links?.some(l=>l.flowchart_id===d.flowchart_id)&&uses(scene,d.flowchart_id).length<=1&&<button onClick={()=>change({...d,layout:{...d.layout as object,responseLocal:true}})}>Use only in this response</button>}<button className="danger" onClick={remove}><DeleteLabel icon="flow">{(connected??(uses(scene,d.flowchart_id).length>0))?'Delete flow · disconnect response':'Delete flow'}</DeleteLabel></button></>;
 const condition=n.condition as Record<string,any>|undefined;
 const variables=doc.document.project.package_variables??[];
 const caller=uses(scene,d.flowchart_id)[0];
 const properties=caller?propertyChoices(scene,caller.route.route_id):[];
 const variable=variables.find(v=>v.variable_id===condition?.binding?.variable_ref);
 const destinations=gridDestinations(scene),destination=destinations.find(x=>x.destination_id===condition?.destination_ref);
 const setCell=(object:string,direction:string,includeObjects:boolean)=>edit(s=>{
   const id=destination?.destination_id??nextId('cell',gridDestinations(s).map(x=>x.destination_id));
   const command=setGridDestination(s,id,object,direction,includeObjects);
   const updated={...s,machine_logic:command.machine_logic as Scene['machine_logic']};
   const copy=structuredClone(d);copy.nodes.find(x=>x.node_id===nodeId)!.condition={kind:'destination.clear',destination_ref:id};
   return updateFlowDefinition(updated,d.flowchart_id,copy);
 });
 const patchCondition=(v:Record<string,unknown>)=>patch({condition:{...condition,...v}});
 const search=n.search as {direction:string;range:number;stop_on_terrain:boolean}|undefined;
 const queries=d.nodes.filter(n=>n.kind==='target'),query=queries.find(q=>q.target_id===n.target_ref);
 const group=gameplayGroups(scene).find(g=>g.group_id===query?.group_ref),all=behaviors(scene);
 const defs=[...new Set(group?.members.map(m=>all.instances.find(i=>i.instance_id===m.instance_ref)?.behavior_ref))].flatMap(id=>all.behaviors.filter(b=>b.behavior_id===id));
 const events=defs[0]?.interface.inputs.filter(id=>defs.every(b=>b.interface.inputs.includes(id)))??[];
 const fields=defs[0]?.interface.input_arguments?.[String(n.event_ref)]??{};
 if(newVariable&&n.kind==='decision')return <><VariableInspector doc={doc} busy={false} edit={(make,after)=>edit((s,document)=>{const commands=make(document),variable=commands.at(-1)!.variable as {variable_id:string;value_type:string};const next=structuredClone(d);next.nodes.find(node=>node.node_id===n.node_id)!.condition={binding:{variable_scope:'package',variable_ref:variable.variable_id},operator:'eq',value:variable.value_type==='bool'?false:0};return [...commands,...updateFlowDefinition(s,next.flowchart_id,next)];},after)} created={()=>setNewVariable(false)}/><button onClick={()=>setNewVariable(false)}>Cancel</button></>;
 return <><h2>{n.kind==='target'?'Condition':n.kind==='return'?'Output':n.kind==='send_input'?'Send event':['decision','destination.check','probability'].includes(n.kind)?'Condition':'Action'}</h2>

 {(['decision','target','destination.check','probability'].includes(n.kind))&&<FlowConditionFields definition={d} nodeId={n.node_id} scene={scene} document={doc} change={change} newVariable={()=>setNewVariable(true)}/>}
 {n.kind==='return'?<label>Name<input key={String(n.output_ref)} defaultValue={d.outputs.find(o=>o.output_id===n.output_ref)?.label??''} onBlur={e=>change({...d,outputs:d.outputs.map(o=>o.output_id===n.output_ref?{...o,label:e.target.value}:o)})}/></label>:null}
 {(n.kind==='actions'||n.kind==='send_input')&&<FlowActionFields key={n.node_id} definition={d} nodeId={n.node_id} scene={scene} document={doc} edit={edit}>{n.kind==='send_input'&&<><label>Found object<select value={String(n.target_ref)} onChange={e=>patch({target_ref:e.target.value,event_ref:'unconfigured',arguments:{}})}><option value="unconfigured">Choose check…</option>{queries.map(q=><option key={q.node_id} value={String(q.target_id)}>{String(q.label??'Check group in range')} · {gridEntities(scene).find(o=>o.entity_id===q.actor_ref)?.display_name}</option>)}</select></label><label>Event<select value={String(n.event_ref)} onChange={e=>patch({event_ref:e.target.value,arguments:{}})}><option value="unconfigured">Choose event…</option>{events.map(id=><option key={id} value={id}>{(defs[0].machine_logic.events as {event_id:string;display_name?:string}[]).find(e=>e.event_id===id)?.display_name??id}</option>)}</select></label>{Object.entries(fields).map(([key,type])=><label key={key}>{key}{type==='boolean'?<select value={String((n.arguments as Record<string,unknown>)?.[key]??'')} onChange={e=>patch({arguments:{...n.arguments as object,[key]:e.target.value==='true'}})}><option value="">Choose value…</option><option value="true">True</option><option value="false">False</option></select>:<input type="number" defaultValue={(n.arguments as Record<string,number>)?.[key]??''} onBlur={e=>{if(e.target.value&&e.target.checkValidity())patch({arguments:{...n.arguments as object,[key]:Number(e.target.value)}});}}/>}</label>)}<fieldset><legend>Send value</legend><label>Name<input value={valueName} onChange={e=>setValueName(e.target.value)}/></label><label>Type<select value={valueType} onChange={e=>setValueType(e.target.value as 'int32'|'boolean')}><option value="int32">Integer</option><option value="boolean">Boolean</option></select></label><button disabled={!valueName.trim()||!events.includes(String(n.event_ref))} onClick={()=>edit(s=>{const route={route_id:'flow_values',response:{root:d.root,nodes:d.nodes}} as Route;const added=declareSentValue(s,route,{target_ref:String(n.target_ref),event_ref:String(n.event_ref)},valueName,valueType);setValueName('');return setFlowAction(doc,added.scene,d,n.node_id,0,{...n,kind:'send_input',arguments:{...n.arguments as object,[added.key]:valueType==='boolean'?false:0}});})}>Add value</button></fieldset></>}</FlowActionFields>}
 <button onClick={()=>change(n.kind==='return'?removeFlowExit(d,String(n.output_ref)):removeFlowNode(d,n.node_id))}><DeleteLabel icon={n.kind==='return'?'exit':n.kind==='actions'||n.kind==='send_input'?'action':'flow'}>Delete {n.kind==='return'?'output node':n.kind==='actions'||n.kind==='send_input'?'action':'node'}</DeleteLabel></button></>;
}
