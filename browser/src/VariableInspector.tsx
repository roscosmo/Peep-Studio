import {InspectorIdentity} from './InspectorIdentity';
import {planVariableTypeChange} from "./variableTypeChange";
import {useState} from "react";
import type {Command,DocumentResult,Variable} from "./model";
import {variableFields,variableCommand,type VariableFields} from "./variableAuthoring";
export function VariableInspector({doc,variable,busy,edit,created,sceneId}:{doc:DocumentResult;sceneId?:string;variable?:Variable;busy:boolean;edit:(make:(doc:DocumentResult)=>Command[],after?:()=>void)=>void;created:(id:string)=>void}){
 const [conversion,setConversion]=useState<{fields:VariableFields;labels:string[]}|null>(null);
 const [fields,setFields]=useState(()=>variableFields(variable)),[error,setError]=useState('');
 function store(next:VariableFields,confirmed=false){
   setFields(next);setError('');setConversion(null);
   try{variableCommand(doc,next,variable?.variable_id,sceneId);}catch(e){setError((e as Error).message);return;}
   if(variable&&!sceneId&&next.type!==variable.value_type&&!confirmed){
     try{const plan=planVariableTypeChange(doc,variable.variable_id,next.type);setConversion({fields:next,labels:plan.labels});}
     catch(e){setError((e as Error).message);setFields(variableFields(variable));setConversion(null);}
     return;
   }
   if(variable&&JSON.stringify(next)===JSON.stringify(variableFields(variable)))return;
   let id='';
   edit(d=>{const commands=variableCommand(d,next,variable?.variable_id,sceneId);id=(commands[commands.length-1].variable as Variable).variable_id;return variable&&!sceneId&&next.type!==variable.value_type?[...commands,...planVariableTypeChange(d,variable.variable_id,next.type).commands]:commands;},()=>{if(!variable)created(id);});
 }
 function field(key:keyof VariableFields,label:string){return <label>{label}<input disabled={!!conversion} type="number" step="1" min="-2147483648" max="2147483647" value={fields[key]} onChange={e=>setFields({...fields,[key]:e.target.value})} onBlur={()=>{if(variable&&!conversion)store(fields);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/></label>;}
 return <section className="variable-inspector">{variable?<InspectorIdentity icon="variables" kind="Variable" name={fields.name}/>:<h2>New variable</h2>}
 <form onSubmit={e=>{e.preventDefault();if(!variable)store(fields);}}><fieldset disabled={busy}>
 {!variable&&<label>Name<input value={fields.name} readOnly={!!variable} maxLength={64} onChange={e=>setFields({...fields,name:e.target.value})}/></label>}
 <label>Type<select disabled={!!conversion} value={fields.type} onChange={e=>{const type=e.target.value as VariableFields['type'];const next={...fields,type,initial:type==='bool'?String(Number(fields.initial)!==0):fields.initial==='true'?'1':'0'};if(variable)store(next);else setFields(next);}}><option value="int32">Integer</option><option value="bool">Boolean</option></select></label>
 {fields.type==='bool'?<label>Initial value<select disabled={!!conversion} value={fields.initial} onChange={e=>{const next={...fields,initial:e.target.value};if(variable)store(next);else setFields(next);}}><option value="false">False</option><option value="true">True</option></select></label>:<>{field('initial','Initial value')}<div className="field-pair">{field('minimum','Minimum')}{field('maximum','Maximum')}</div></>}
 {error&&<p role="alert">{error}</p>}
 {conversion&&<div className="variable-conversion"><strong>Convert to {conversion.fields.type==='bool'?'Boolean':'Integer'}?</strong><p>0 ↔ False · 1 ↔ True</p>{conversion.labels.length>0&&<><p>Also converts these checks:</p><ul>{conversion.labels.map((label,i)=><li key={i}>{label}</li>)}</ul></>}<button type="button" onClick={()=>store(conversion.fields,true)}>Convert variable and checks</button><button type="button" onClick={()=>{setConversion(null);setFields(variableFields(variable));}}>Cancel</button></div>}
 {!variable&&<button type="submit" className="primary">Create variable</button>}
 </fieldset></form></section>;
}
