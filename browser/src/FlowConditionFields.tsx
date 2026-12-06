import {FirstPassConditionFields} from './FirstPassConditionFields';
import {availableConditions,conditionCatalog,conditionUnavailableReason,mapAuthoringContext} from './authoringAvailability';
import {mapBinding} from './mapAuthoring';
import {InspectorIdentity} from './InspectorIdentity';
import {DirectionField} from './DirectionField';
import {FacingReferencePicker} from './FacingReferencePicker';
import type {DocumentResult,FlowDefinition,Scene} from './model';
import {checkType,changeCheckType,conditionProperties,configureProperty} from './flowConditions';
import {flowExecutionContext} from './flowActions';
import {gridEntities} from './gridAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {objectFacing} from './facingAuthoring';
import {operators} from './flowAuthoring';

export function FlowConditionFields({definition:d,nodeId,scene:s,document:doc,change,newVariable}:{definition:FlowDefinition;nodeId:string;scene:Scene;document:DocumentResult;change:(d:FlowDefinition)=>void;newVariable:()=>void}){
 const n=d.nodes.find(n=>n.node_id===nodeId)!,type=checkType(n,d),condition=n.condition as Record<string,any>|undefined;
 const patch=(fields:Record<string,unknown>)=>{const copy=structuredClone(d);Object.assign(copy.nodes.find(n=>n.node_id===nodeId)!,fields);change(copy);};
 const patchCondition=(fields:Record<string,unknown>)=>patch({condition:{...condition,...fields}});
 const vars=[...(doc.document.project.package_variables??[]).map(v=>({...v,scope:'package'})),...((s.variables??[]) as any[]).map((v:any)=>({...v,scope:'scene'}))];
 const variable=vars.find(v=>v.variable_id===condition?.binding?.variable_ref&&v.scope===(condition?.binding?.variable_scope??'package'));
 const properties=conditionProperties(s,d),property=properties.find(p=>p.id===(condition?.property_ref??condition?.reference_ref));
 const boolean=type==='variable'?variable?.value_type==='bool':property?.type==='bool';
 const context=flowExecutionContext(s,d),choices=availableConditions(s,context),unavailable=type?conditionUnavailableReason(s,type,context):undefined;
 const guidance=[...(type&&mapAuthoringContext(s)&&['property','cell','facing','distance','find'].includes(type)&&!mapBinding(s)?['Attach a map in Scene properties before running this check.']:[]),...(type==='variable'&&!vars.length?['Create a variable here or in the Variables workspace, then choose it for this check.']:[]),...(type==='property'&&!properties.length?['Add an object property, then choose it for this check.']:[]),...(type==='find'&&!gameplayGroups(s).length?['Create a gameplay group in Map, then choose it for this check.']:[]),...(type&&['cell','facing','distance','find'].includes(type)&&!gridEntities(s).length&&context!=='shared_behavior'?['Add an object in Map, then choose it for this check.']:[])];
 const search=n.search as {direction:string;range:number;stop_on_terrain:boolean}|undefined;
 return <>
  <InspectorIdentity icon="condition" kind="Check type"><select aria-label="Check type" disabled={n.kind==='destination.check'} value={type??''} onChange={e=>{if(choices.some(([id])=>id===e.target.value))change(changeCheckType(d,nodeId,e.target.value as NonNullable<typeof type>));}}>
   <option value="" disabled>Unconfigured</option>
   {unavailable&&<option value={type} disabled>{conditionCatalog.find(c=>c[0]===type)?.[1]} · preserved</option>}
   {choices.map(([id,label])=><option key={id} value={id}>{label}</option>)}
  </select></InspectorIdentity>
  {unavailable?<p className="condition-readiness" role="note">{unavailable}</p>:guidance.map(note=><p className="field-note" key={note}>{note}</p>)}
  {type==='variable'&&<InspectorIdentity icon="variables" kind="Variable"><select aria-label="Variable" value={condition?.binding?.variable_scope==='scene'?'scene:'+condition.binding.variable_ref:condition?.binding?.variable_ref??'unconfigured'} onChange={e=>{if(e.target.value==='__new'){newVariable();return;}const scene=e.target.value.startsWith('scene:'),id=scene?e.target.value.slice(6):e.target.value,v=vars.find(v=>v.scope===(scene?'scene':'package')&&v.variable_id===id);patchCondition({binding:{variable_scope:scene?'scene':'package',variable_ref:id},operator:'eq',value:v?.value_type==='bool'?false:0});}}>
   <option value="unconfigured">Choose variable...</option><option value="__new">New variable...</option>{vars.map(v=><option key={v.scope+v.variable_id} value={v.scope==='scene'?'scene:'+v.variable_id:v.variable_id}>{v.scope==='scene'?'Scene / ':''}{v.variable_id}</option>)}
  </select></InspectorIdentity>}
  <FirstPassConditionFields scene={s} definition={d} nodeId={nodeId} type={type} change={change}/>
  {type==='property'&&<InspectorIdentity icon="property" kind="Property"><select aria-label="Property" value={condition?.property_ref??condition?.reference_ref??'unconfigured'} onChange={e=>{const p=properties.find(p=>p.id===e.target.value);if(p)change(configureProperty(s,d,nodeId,p));}}><option value="unconfigured">Choose property...</option>{properties.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></InspectorIdentity>}
  {(type==='variable'||type==='property')&&<>
   <InspectorIdentity icon="comparison" kind="Comparison"><select aria-label="Comparison" value={condition?.operator??'eq'} onChange={e=>patchCondition({operator:e.target.value})}>{Object.entries(operators).filter(([id])=>!boolean||['eq','ne'].includes(id)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></InspectorIdentity>
   <InspectorIdentity icon="value" kind="Value">{boolean?<select aria-label="Value" value={String(condition?.value??false)} onChange={e=>patchCondition({value:e.target.value==='true'})}><option value="false">False</option><option value="true">True</option></select>:<input aria-label="Value" type="number" step="1" min="-2147483648" max="2147483647" key={String(condition?.value)} defaultValue={Number(condition?.value??0)} onBlur={e=>{if(e.target.value&&e.target.checkValidity())patchCondition({value:Number(e.target.value)});}}/>}</InspectorIdentity>
  </>}
  {type==='find'&&search&&<>
   <p className="field-note">Checks along the selected direction, up to the range in cells, for an object in the selected group. A matching object can be used by following actions.</p>
   <InspectorIdentity icon="object" kind="Search from"><select aria-label="Search from" value={String(n.actor_ref)} onChange={e=>patch({actor_ref:e.target.value,...(search.direction==='facing'?{facing_ref:objectFacing(s,e.target.value)?.reference_id??'unconfigured'}:{})})}><option value="unconfigured">Choose object...</option>{gridEntities(s).map(e=><option key={e.entity_id} value={e.entity_id}>{e.display_name}</option>)}</select></InspectorIdentity>
   <InspectorIdentity icon="groups" kind="Search group"><select aria-label="Search group" value={String(n.group_ref)} onChange={e=>patch({group_ref:e.target.value})}><option value="unconfigured">Choose group...</option>{gameplayGroups(s).map(g=><option key={g.group_id} value={g.group_id}>{g.display_name}</option>)}</select></InspectorIdentity>
   <DirectionField value={search.direction} diagonals facing change={direction=>{const value:FlowDefinition['nodes'][number]={...n,search:{...search,direction:direction}};if(direction==='facing')value.facing_ref=objectFacing(s,String(n.actor_ref))?.reference_id??'unconfigured';else delete value.facing_ref;change({...d,nodes:d.nodes.map(old=>old.node_id===nodeId?value:old)});}} />
   {search.direction==='facing'&&<FacingReferencePicker scene={s} actor={String(n.actor_ref)} value={String(n.facing_ref??'')} change={facing_ref=>patch({facing_ref})}/>}
   {search.direction==='facing'&&n.actor_ref!=='unconfigured'&&!objectFacing(s,String(n.actor_ref))&&<p className="condition-readiness">{gridEntities(s).find(e=>e.entity_id===n.actor_ref)?.display_name??String(n.actor_ref)} needs Facing enabled in its Map properties before Run. This check reads its current facing when it executes.</p>}
   <InspectorIdentity icon="range" kind="Range · cells"><input aria-label="Range in cells" type="number" min="1" max="256" key={search.range} defaultValue={search.range} onBlur={e=>{if(e.target.value&&e.target.checkValidity())patch({search:{...search,range:Number(e.target.value)}});}}/></InspectorIdentity>
   <label className="check-field condition-checkbox"><input type="checkbox" checked={search.stop_on_terrain} onChange={e=>patch({search:{...search,stop_on_terrain:e.target.checked}})}/>Stop at collision tiles</label>
  </>}
 </>;
}
