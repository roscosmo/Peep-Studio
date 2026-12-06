import {facingRefs} from './facingAuthoring';
import {InspectorIdentity} from './InspectorIdentity';
import {DirectionField} from './DirectionField';
import type {FlowDefinition,Scene} from './model';
import {conditionBindings,conditionDestinations,conditionDistances,conditionFacingChoices,configureCellSpec,configureDistance,type CheckType,type CellSpec} from './flowConditions';
import {gridEntities,collisionOccupancyCount} from './gridAuthoring';
import {flowBehavior} from './flowActions';

type Props={scene:Scene;definition:FlowDefinition;nodeId:string;type:CheckType|undefined;change:(value:FlowDefinition)=>void};
export function ConditionChoice({icon,label,value,choices,change}:{icon:string;label:string;value:string;choices:{id:string;label:string}[];change:(id:string)=>void}){
 return <InspectorIdentity icon={icon} kind={label}><select aria-label={label} value={value} onChange={e=>change(e.target.value)}><option value="unconfigured" disabled>Choose {label.toLowerCase()}…</option>{value&&value!=='unconfigured'&&!choices.some(v=>v.id===value)&&<option value={value} disabled>Unavailable · {value}</option>}{choices.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></InspectorIdentity>;
}
function NumberField({icon='value',label,value,min=-2147483648,max=2147483647,change}:{icon?:string;label:string;value:number;min?:number;max?:number;change:(value:number)=>void}){
 return <InspectorIdentity icon={icon} kind={label}><input aria-label={label} type="number" step="1" min={min} max={max} key={value} defaultValue={value} onBlur={e=>{if(e.target.value&&e.target.checkValidity()&&e.target.valueAsNumber!==value)change(e.target.valueAsNumber);}}/></InspectorIdentity>;
}
export function FirstPassConditionFields({scene:s,definition:d,nodeId,type,change}:Props){
 const n=d.nodes.find(v=>v.node_id===nodeId)!,c=(n.condition??{}) as Record<string,any>,b=flowBehavior(s,d),objects=gridEntities(s),choices=objects.map(e=>({id:e.entity_id,label:e.display_name}));
 const patch=(fields:Record<string,unknown>)=>change({...d,nodes:d.nodes.map(node=>node.node_id===nodeId?{...node,...fields}:node)});
 const condition=(fields:Record<string,unknown>)=>patch({condition:{...c,...fields}});
 if(type==='probability')return <><NumberField icon="probability" label="Chance · percent" value={Number(n.chance_percent??50)} min={0} max={100} change={chance_percent=>patch({chance_percent})}/></>;
 if(type==='machineState'){
  const machines=s.machine_logic.machines.filter(m=>m.machine_id!=='studio.workspace'&&!m.machine_id.startsWith('behavior.')),machine=machines.find(m=>m.machine_id===c.machine_ref);
  return <><p role="status" className="field-note">This check is preserved. Preview requires a runtime correction because Machine State checks can choose the wrong branch.</p><ConditionChoice icon="machine" label="Machine" value={c.machine_ref??'unconfigured'} choices={machines.map(m=>({id:m.machine_id,label:m.display_name}))} change={machine_ref=>condition({machine_ref,state_ref:'unconfigured'})}/><ConditionChoice icon="state" label="State" value={c.state_ref??'unconfigured'} choices={(machine?.states??[]).flatMap(id=>{const st=s.states.find(v=>v.state_id===id);return st?[{id,label:st.display_name}]:[];})} change={state_ref=>condition({state_ref})}/></>;
 }
 if(type==='facing'){
  const refs=conditionFacingChoices(s,d),id=c.property_ref??c.reference_ref??'unconfigured';
  return <><ConditionChoice icon="facing" label="Facing" value={id} choices={refs} change={id=>{const ref=refs.find(r=>r.id===id)!;patch({condition:{kind:'facing.compare',[ref.field]:id,operator:c.operator??'eq',direction:c.direction??'right'}});}}/>
   <InspectorIdentity icon="comparison" kind="Comparison"><select aria-label="Comparison" value={c.operator??'eq'} onChange={e=>condition({operator:e.target.value})}><option value="eq">Is facing</option><option value="ne">Is not facing</option></select></InspectorIdentity>
   <DirectionField diagonals value={c.direction??'right'} change={direction=>condition({direction})}/>
   {!refs.length&&<p className="field-note">Enable Facing on an object to check its direction.</p>}</>;
 }
 if(type==='distance'){
  const q=conditionDistances(s,d).find(v=>v.query_id===c.query_ref),set=(v:Parameters<typeof configureDistance>[3])=>change(configureDistance(s,d,nodeId,v));
  const within=c.operator==='ne'?!c.value:c.value!==false;
  return <><ConditionChoice icon="object" label="From object" value={q?.entity_ref??'unconfigured'} choices={choices} change={entity_ref=>set({entity_ref})}/>
   <ConditionChoice icon="object" label="To object" value={q?.target_ref??'unconfigured'} choices={choices.filter(v=>v.id!==q?.entity_ref)} change={target_ref=>set({target_ref})}/>
   <InspectorIdentity icon="comparison" kind="Comparison"><select aria-label="Comparison" value={within?'within':'outside'} onChange={e=>condition({operator:'eq',value:e.target.value==='within'})}><option value="within">Within distance</option><option value="outside">Outside distance</option></select></InspectorIdentity>
   <InspectorIdentity icon="range" kind="Distance metric"><select aria-label="Distance metric" value={q?.metric??'cardinal_steps'} onChange={e=>set({metric:e.target.value})}><option value="cardinal_steps">Cardinal steps</option><option value="eight_direction_steps">Eight-direction steps</option><option value="straight_line_radius">Straight-line radius</option></select></InspectorIdentity>
   <NumberField label="Distance · cells" min={0} max={4294967295} value={q?.radius??1} change={radius=>set({radius})}/>
   <p className="field-note">Includes the boundary distance. Walls and visibility are ignored.</p>
   {q?.entity_ref===q?.target_ref&&q?.entity_ref!=='unconfigured'&&<p role="alert">Choose two different objects.</p>}</>;
 }
 if(type==='cell'){
  const ref=n.kind==='destination.check'?n.destination_ref:c.destination_ref;
  if(ref&&typeof ref!=='string')return <p className="field-note">This existing check uses a Cell binding supplied by its flow call. Its binding and connections are preserved.</p>;
  const dest=conditionDestinations(s,d).find(v=>v.destination_id===ref),cell=dest?.cell??{kind:'adjacent',direction:'right'},entity=dest?.entity_ref??'unconfigured',include=dest?.include_actors??true;
  const set=(spec:CellSpec=cell,object=entity,actors=include,blocked=c.kind==='destination.blocked')=>change(configureCellSpec(s,d,nodeId,object,spec,actors,blocked));
  const refs=conditionFacingChoices(s,d),facing=refs.find(r=>r.id===cell.facing_ref)??(!b?refs.find(r=>facingRefs(s).some((v:any)=>v.reference_id===r.id&&v.target?.owner_id===entity)):refs[0]);
  return <>
   {n.kind!=='destination.check'&&<InspectorIdentity icon="comparison" kind="Cell is"><select aria-label="Cell is" value={c.kind==='destination.blocked'?'blocked':'clear'} onChange={e=>condition({kind:e.target.value==='blocked'?'destination.blocked':'destination.clear'})}><option value="clear">Clear</option><option value="blocked">Blocked</option></select></InspectorIdentity>}
   {!b&&<ConditionChoice icon="object" label="Object" value={entity} choices={choices} change={object=>{const spec={...cell};if(spec.direction==='facing')spec.facing_ref=conditionFacingChoices(s,d).find(r=>facingRefs(s).some((v:any)=>v.reference_id===r.id&&v.target?.owner_id===object))?.id??'unconfigured';set(spec,object);}}/>}
   <InspectorIdentity icon="select_cell" kind="Cell location"><select aria-label="Cell location" value={cell.kind} onChange={e=>set(e.target.value==='adjacent'?{kind:'adjacent',direction:'right'}:{kind:e.target.value as CellSpec['kind'],x:0,y:0})}><option value="adjacent">Adjacent to object</option><option value="cell">Map cell</option><option value="actor_relative" disabled={!b}>Offset from object{!b?' · unavailable':''}</option></select></InspectorIdentity>
   {cell.kind==='adjacent'?<DirectionField diagonals facing value={cell.direction??'right'} change={direction=>set({kind:'adjacent',direction,...(direction==='facing'?{facing_ref:facing?.id??'unconfigured'}:{})})}/>:<><NumberField label={cell.kind==='cell'?'Column':'Column offset'} value={cell.x??0} change={x=>set({...cell,x})}/><NumberField label={cell.kind==='cell'?'Row':'Row offset'} value={cell.y??0} change={y=>set({...cell,y})}/><p className="field-note">Checks this endpoint, not the path to it.</p></>}
   {cell.direction==='facing'&&!facing&&<p className="field-note">Enable Facing on this object to check its facing direction.</p>}
   <label className="check-field condition-checkbox"><input type="checkbox" checked={include} onChange={e=>set(cell,entity,e.target.checked)}/>Include objects as obstacles</label>
   <p className="field-note">Terrain is always checked. Include objects to also treat occupied object cells as blocked.</p>
   {!b&&entity!=='unconfigured'&&collisionOccupancyCount(s,entity)!==1&&<p className="condition-readiness">Enable Collision on this object before Run.</p>}
  </>;
 }
 return null;
}
