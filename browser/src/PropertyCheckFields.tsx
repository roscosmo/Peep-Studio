import {InspectorIdentity} from './InspectorIdentity';
import {behaviorSelection} from './behaviorAuthoring';
import {propertyChoices} from './objectProperties';
import {bindCheckProperty} from './propertyChecks';
import {definitionFor,operators,setArguments,updateFlowDefinition,uses} from './flowAuthoring';
import type {Command,DocumentResult,Scene} from './model';
export function PropertyCheckFields({document,scene,alias,edit}:{document:DocumentResult;scene:Scene;alias:string;edit:(build:(s:Scene,d:DocumentResult)=>Command[])=>void}){
 const def=definitionFor(document,scene,alias)!,use=uses(scene,alias)[0];
 const args=use?.call.arguments as {value?:string;limit?:number|boolean}|undefined;
 const boolean=def.parameters.find(p=>p.parameter_id==='value')?.value_type==='bool';
 const condition=def.nodes.find(n=>n.node_id===def.root)!.condition as {operator:string};
 if(use&&!behaviorSelection(scene,use.route.route_id))return <p>This property check needs a reusable behaviour input.</p>;
 return <><InspectorIdentity icon="property" kind="Object property"/>{use?<>
 <InspectorIdentity icon="property" kind="Property"><select aria-label="Property" value={args?.value??''} onChange={e=>edit((s,d)=>bindCheckProperty(d,s,alias,e.target.value))}><option value="">Choose property…</option>{propertyChoices(scene,use.route.route_id).map(p=><option key={p.name} value={p.name} disabled={!!p.missing.length}>{p.name}{p.missing.length?` — missing on ${p.missing.join(', ')}`:''}</option>)}</select></InspectorIdentity>
 <div><InspectorIdentity icon="comparison" kind="Comparison"><select aria-label="Comparison" value={condition.operator} onChange={e=>{const operator=e.target.value;edit((s,d)=>{const next=structuredClone(definitionFor(d,s,alias)!);(next.nodes.find(n=>n.node_id===next.root)!.condition as {operator:string}).operator=operator;return updateFlowDefinition(s,alias,next);});}}>{Object.entries(operators).filter(([id])=>!boolean||['eq','ne'].includes(id)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></InspectorIdentity>
 <InspectorIdentity icon="value" kind="Value">{boolean?<select aria-label="Value" value={String(args?.limit??false)} onChange={e=>edit(s=>setArguments(s,alias,{limit:e.target.value==='true'}))}><option value="false">False</option><option value="true">True</option></select>:<input aria-label="Value" key={`${alias}:${args?.limit}`} type="number" step="1" min="-2147483648" max="2147483647" defaultValue={Number(args?.limit??0)} onBlur={e=>{if(e.target.value!==''&&e.target.checkValidity()&&Number(e.target.value)!==args?.limit){const limit=Number(e.target.value);edit(s=>setArguments(s,alias,{limit}));}}}/>}</InspectorIdentity></div>
 </>:<p>Connect the input to choose its object property.</p>}</>;
}
