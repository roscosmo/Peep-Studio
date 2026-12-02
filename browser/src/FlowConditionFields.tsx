import {FacingReferencePicker} from './FacingReferencePicker';
import type {DocumentResult,FlowDefinition,Scene} from './model';
import {checkType,changeCheckType,conditionBindings,conditionDestinations,conditionProperties,configureCell,configureProperty} from './flowConditions';
import {flowBehavior} from './flowActions';
import {gridEntities} from './gridAuthoring';
import {gameplayGroups} from './gameplayGroups';
import {objectFacing} from './facingAuthoring';
import {operators} from './flowAuthoring';
import {mapBinding} from './mapAuthoring';

export function FlowConditionFields({definition:d,nodeId,scene:s,document:doc,change,newVariable}:{definition:FlowDefinition;nodeId:string;scene:Scene;document:DocumentResult;change:(d:FlowDefinition)=>void;newVariable:()=>void}){
 const n=d.nodes.find(n=>n.node_id===nodeId)!,type=checkType(n),condition=n.condition as Record<string,any>|undefined;
 const patch=(fields:Record<string,unknown>)=>{const copy=structuredClone(d);Object.assign(copy.nodes.find(n=>n.node_id===nodeId)!,fields);change(copy);};
 const patchCondition=(fields:Record<string,unknown>)=>patch({condition:{...condition,...fields}});
 const vars=[...(doc.document.project.package_variables??[]).map(v=>({...v,scope:'package'})),...((s.variables??[]) as any[]).map((v:any)=>({...v,scope:'scene'}))];
 const variable=vars.find(v=>v.variable_id===condition?.binding?.variable_ref&&v.scope===(condition?.binding?.variable_scope??'package'));
 const properties=conditionProperties(s,d),property=properties.find(p=>p.id===(condition?.property_ref??condition?.reference_ref));
 const boolean=type==='variable'?variable?.value_type==='bool':property?.type==='bool';
 const dest=conditionDestinations(s,d).find(v=>v.destination_id===condition?.destination_ref) as any,b=flowBehavior(s,d);
 const cell=(entity:string,direction:string,include:boolean)=>change(configureCell(s,d,nodeId,entity,direction,include));
 const search=n.search as {direction:string;range:number;stop_on_terrain:boolean}|undefined;
 return <>
  <label>Check type<select value={type??''} onChange={e=>change(changeCheckType(d,nodeId,e.target.value as NonNullable<typeof type>))}>
   <option value="variable">Variable</option><option value="cell">Cell clear</option><option value="property">Property</option><option value="find">Find object</option>
  </select></label>
  {type==='variable'&&<label>Variable<select value={condition?.binding?.variable_scope==='scene'?'scene:'+condition.binding.variable_ref:condition?.binding?.variable_ref??'unconfigured'} onChange={e=>{if(e.target.value==='__new'){newVariable();return;}const scene=e.target.value.startsWith('scene:'),id=scene?e.target.value.slice(6):e.target.value,v=vars.find(v=>v.scope===(scene?'scene':'package')&&v.variable_id===id);patchCondition({binding:{variable_scope:scene?'scene':'package',variable_ref:id},operator:'eq',value:v?.value_type==='bool'?false:0});}}>
   <option value="unconfigured">Choose variable...</option><option value="__new">New variable...</option>{vars.map(v=><option key={v.scope+v.variable_id} value={v.scope==='scene'?'scene:'+v.variable_id:v.variable_id}>{v.scope==='scene'?'Scene / ':''}{v.variable_id}</option>)}
  </select></label>}
  {type==='cell'&&<>
   {!b&&<label>Object<select value={dest?.entity_ref??''} onChange={e=>cell(e.target.value,dest?.cell.direction??'right',dest?.include_actors??true)}><option value="">Choose object...</option>{gridEntities(s).map(e=><option key={e.entity_id} value={e.entity_id}>{e.display_name}</option>)}</select></label>}
   <label>Direction<select value={dest?.cell.direction??'right'} onChange={e=>cell(dest?.entity_ref??'',e.target.value,dest?.include_actors??true)}>{['up','right','down','left'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label><input type="checkbox" checked={dest?.include_actors??true} onChange={e=>cell(dest?.entity_ref??'',dest?.cell.direction??'right',e.target.checked)}/>Check objects</label>
   {!b&&dest?.entity_ref&&(mapBinding(s)?.occupancy??[]).filter(v=>(v as {entity_ref?:string}).entity_ref===dest.entity_ref).length!==1&&<p className="condition-readiness">{gridEntities(s).find(e=>e.entity_id===dest.entity_ref)?.display_name??dest.entity_ref} needs a Collision declaration in its Map properties before Run.</p>}
  </>}
  {type==='property'&&<label>Property<select value={condition?.property_ref??condition?.reference_ref??'unconfigured'} onChange={e=>{const p=properties.find(p=>p.id===e.target.value);if(p)change(configureProperty(s,d,nodeId,p));}}><option value="unconfigured">Choose property...</option>{properties.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label>}
  {(type==='variable'||type==='property')&&<>
   <label>Comparison<select value={condition?.operator??'eq'} onChange={e=>patchCondition({operator:e.target.value})}>{Object.entries(operators).filter(([id])=>!boolean||['eq','ne'].includes(id)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>Value{boolean?<select value={String(condition?.value??false)} onChange={e=>patchCondition({value:e.target.value==='true'})}><option value="false">False</option><option value="true">True</option></select>:<input type="number" step="1" min="-2147483648" max="2147483647" key={String(condition?.value)} defaultValue={Number(condition?.value??0)} onBlur={e=>{if(e.target.value&&e.target.checkValidity())patchCondition({value:Number(e.target.value)});}}/>}</label>
  </>}
  {type==='find'&&search&&<>
   <label>Object<select value={String(n.actor_ref)} onChange={e=>patch({actor_ref:e.target.value,...(search.direction==='facing'?{facing_ref:objectFacing(s,e.target.value)?.reference_id??'unconfigured'}:{})})}><option value="unconfigured">Choose object...</option>{gridEntities(s).map(e=><option key={e.entity_id} value={e.entity_id}>{e.display_name}</option>)}</select></label>
   <label>Group<select value={String(n.group_ref)} onChange={e=>patch({group_ref:e.target.value})}><option value="unconfigured">Choose group...</option>{gameplayGroups(s).map(g=><option key={g.group_id} value={g.group_id}>{g.display_name}</option>)}</select></label>
   <label>Direction<select value={search.direction} onChange={e=>{const value:FlowDefinition['nodes'][number]={...n,search:{...search,direction:e.target.value}};if(e.target.value==='facing')value.facing_ref=objectFacing(s,String(n.actor_ref))?.reference_id??'unconfigured';else delete value.facing_ref;change({...d,nodes:d.nodes.map(old=>old.node_id===nodeId?value:old)});}}>{['facing','up','right','down','left','up_left','up_right','down_left','down_right'].map(v=><option key={v} value={v}>{v==='facing'?"Object’s current facing":v.replaceAll('_',' ')}</option>)}</select></label>
   {search.direction==='facing'&&<FacingReferencePicker scene={s} actor={String(n.actor_ref)} value={String(n.facing_ref??'')} change={facing_ref=>patch({facing_ref})}/>}
   {search.direction==='facing'&&n.actor_ref!=='unconfigured'&&!objectFacing(s,String(n.actor_ref))&&<p className="condition-readiness">{gridEntities(s).find(e=>e.entity_id===n.actor_ref)?.display_name??String(n.actor_ref)} needs Facing enabled in its Map properties before Run. This check reads its current facing when it executes.</p>}
   <label>Range<input type="number" min="1" max="256" key={search.range} defaultValue={search.range} onBlur={e=>{if(e.target.checkValidity())patch({search:{...search,range:Number(e.target.value)}});}}/></label>
   <label><input type="checkbox" checked={search.stop_on_terrain} onChange={e=>patch({search:{...search,stop_on_terrain:e.target.checked}})}/>Stop at collision tiles</label>
  </>}
 </>;
}
