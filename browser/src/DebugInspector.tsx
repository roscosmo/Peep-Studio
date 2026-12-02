import type {DocumentResult} from './model';
import type {Preview} from './preview';
import {behaviors} from './behaviorAuthoring';
import {gridEntities} from './gridAuthoring';
import {mapBinding} from './mapAuthoring';
import {directions,directionName,facingValues,objectFacing,objectLogicBindings} from './facingAuthoring';
import {debugVisualObjects} from './debugVisual';
import './DebugInspector.css';

type Values=Record<string,unknown>;
type Row={id:string;name:string;scope?:string;committed:unknown;pending?:unknown;changed:boolean;cellSize?:number;facing?:boolean};
const record=(value:unknown):Values=>value&&typeof value==='object'&&!Array.isArray(value)?value as Values:{};
const own=(value:Values,key:string)=>Object.prototype.hasOwnProperty.call(value,key);
const row=(id:string,name:string,committed:unknown,pending:unknown,scope?:string):Row=>({id,name,scope,committed,pending,changed:pending!==undefined&&JSON.stringify(committed)!==JSON.stringify(pending)});

/** Read-only projection of published snapshots, never authored initial values. */
export function debugInspection(doc:DocumentResult,preview:Preview){
 const scene=doc.document.scenes.find(s=>s.scene_id===preview.scene?.scene_id);
 const committed=record(preview.debugger?.committed),pending=record(preview.debugger?.pending);
 const states=record(committed.machine_states),nextStates=record(pending.machine_states);
 const machines=(preview.machines??[]).map(m=>{
  const name=scene?.machine_logic.machines.find(v=>v.machine_id===m.machine_id)?.display_name??m.machine_id;
  const stateName=(v:unknown)=>scene?.states.find(s=>s.state_id===v)?.display_name??v;
  return row(m.machine_id,name,stateName(states[m.machine_id]??m.state_id),own(nextStates,m.machine_id)?stateName(nextStates[m.machine_id]):undefined);
 });
 const source=preview as Preview&{package_variables?:Values;scoped_variables?:Values[];variables?:Values};
 const variables:Row[]=[];
 const packageValues=record(committed.package_variables??source.package_variables),packageNext=record(pending.package_variables);
 for(const key of new Set([...Object.keys(packageValues),...Object.keys(packageNext)]))variables.push(row('package:'+key,key,packageValues[key],packageNext[key],'Package'));
 const scoped=(value:unknown)=>{
  const result=new Map<string,{name:string;scope:string;value:unknown}>();
  for(const item of Array.isArray(value)?value:[]){
   const v=record(item),scope=record(v.scope),kind=typeof v.scope==='string'?v.scope:String(scope.scope??'Scene');
   if(kind==='package')continue;
   const name=String(scope.variable_id??v.variable_id??'Variable');
   const owner=[scope.scene_id??v.scene_id,scope.machine_id??v.machine_id,scope.state_id??v.state_id,scope.instance_id??v.instance_id].filter(x=>x!==undefined).join(' / ');
   result.set(JSON.stringify([kind,owner,name]),{name,scope:owner?`${kind} · ${owner}`:kind,value:v.value});
  }
  return result;
 };
 const currentScoped=scoped(committed.variables??source.scoped_variables),pendingScoped=scoped(pending.variables);
 for(const key of new Set([...currentScoped.keys(),...pendingScoped.keys()])){
  const current=currentScoped.get(key),next=pendingScoped.get(key),info=next??current!;
  variables.push(row(key,info.name,current?.value,next?.value,info.scope));
 }
 if(!currentScoped.size&&!Array.isArray(committed.variables))for(const [key,value] of Object.entries(record(source.variables)))variables.push(row('scene:'+key,key,value,undefined,'Scene'));
 const definitions=scene?behaviors(scene):undefined;
 const map=mapBinding(scene);
 const instances=(preview.instances??[]).map(instance=>{
  const definition=definitions?.behaviors.find(b=>b.behavior_id===instance.behavior_id);
  const authored=definitions?.instances.find(i=>i.instance_id===instance.instance_id);
  const entity=scene&&gridEntities(scene).find(e=>e.entity_id===authored?.entity.owner_id);
  const nextProperties:Values={};let nextState:unknown;
  if(preview.debugger?.pending)for(const step of preview.debugger.executed){
   if(step.completion!=='completed_pending')continue;
   if(step.instance_id===instance.instance_id&&step.kind==='terminal')nextState=record(step.terminal).target_state??nextState;
   for(const write of Array.isArray(step.spatial_writes)?step.spatial_writes:[step.spatial_write]){
    const w=record(write);if(!w.completed)continue;
    for(const item of Array.isArray(w.after)?w.after:[]){
     const value=record(item),reference=record(value.reference);
     // Compiled map owner IDs differ from authored entity IDs. A recorded
     // executing instance plus its Self binding is the authoritative identity.
     const binding=definition?.properties.find(p=>p.owner==='self'&&p.field===reference.field&&(reference.field!=='property'||p.name===reference.property_id));
     if(reference.owner_id!==authored?.entity.owner_id&&!(step.instance_id===instance.instance_id&&binding))continue;
     const key=binding?.name??(reference.field==='property'?reference.property_id:reference.field==='entity_x'?'x':reference.field==='entity_y'?'y':undefined);
     if(typeof key==='string'&&own(instance.properties,key))nextProperties[key]=value.value;
    }
   }
  }
  const stateName=(value:unknown)=>definition?.states.find(s=>s.state_id===value)?.display_name??value;
  const state=row('state','State',stateName(instance.state_id),nextState===undefined?undefined:stateName(nextState));
  return {id:instance.instance_id,name:entity?.display_name??instance.instance_id,behavior:definition?.machine_logic.machines[0]?.display_name??instance.behavior_id,
   state,
   properties:Object.entries(instance.properties??{}).map(([key,value])=>{
    const binding=definition?.properties.find(p=>p.name===key&&p.owner==='self');
    const cellSize=binding?.field==='entity_x'?map?.cell_width:binding?.field==='entity_y'?map?.cell_height:undefined;
    const facing=binding?.semantic==='facing'||!!(scene&&entity&&objectFacing(scene,entity.entity_id)?.target.property_id===key);
    return {...row(key,cellSize?`${binding?.field==='entity_x'?'X':'Y'} (cells)`:key,value,nextProperties[key]),cellSize,facing};
   })};
 });
 const visual=debugVisualObjects(doc,preview);
 const objects=(scene?gridEntities(scene):[]).map(entity=>{
  const binding=definitions?.instances.find(i=>i.entity.owner_id===entity.entity_id),instance=instances.find(i=>i.id===binding?.instance_id);
  const controllers=objectLogicBindings(scene!,entity.entity_id);
  if(instance)return {id:entity.entity_id,name:entity.display_name,description:instance.behavior,state:instance.state,properties:instance.properties};
  const properties:Row[]=[];
  const attachment=entity.visual_bindings?.[0],artwork=entity.visual_ref??attachment?.object_ref;
  const object=preview.objects?.find(o=>o.object_id===artwork),candidate=artwork?visual?.objects.get(artwork):undefined;
  for(const axis of ['x','y'] as const){
   const camera=preview.world?.camera[axis]??0;
   const value=object?object.effective[axis]+camera:undefined;
   const next=candidate?candidate[axis]+camera:undefined;
   properties.push({...row(axis,`${axis.toUpperCase()} (cells)`,value,next,'Displayed map position'),cellSize:axis==='x'?map?.cell_width:map?.cell_height});
  }
  const facing=objectFacing(scene!,entity.entity_id);
  for(const property of entity.properties??[]){
   let value:unknown,next:unknown;
   // Named operands on actual writes are usable even where the ordinary
   // snapshot does not publish properties for machine-controlled objects.
   for(const step of preview.debugger?.executed??[]){
    if(step.completion!=='completed_pending'||step.instance_id)continue;
    const action=record(step.action),reference=record((scene!.machine_logic.world_references as Values[]|undefined)?.find(r=>r.reference_id===action.reference_ref)?.target);
    if(reference.owner_id!==entity.entity_id||reference.property_id!==property.name)continue;
    for(const write of Array.isArray(step.spatial_writes)?step.spatial_writes:[step.spatial_write]){
     const w=record(write);if(!w.completed)continue;
     const before=(Array.isArray(w.before)?w.before:[]).map(record).find(v=>record(v.reference).property_id===property.name);
     const after=(Array.isArray(w.after)?w.after:[]).map(record).find(v=>record(v.reference).property_id===property.name);
     if(value===undefined)value=before?.value;
     if(after)next=after.value;
    }
   }
   if(!preview.debugger?.pending&&next!==undefined){value=next;next=undefined;}
   properties.push({...row(property.name,property.name,value,next),facing:facing?.target.property_id===property.name});
  }
  if(object)properties.push(row('visible','Visible',object.effective.visible,candidate?.visible));
  const owner=controllers.find(c=>c.kind==='machine'),state=owner?machines.find(m=>m.id===owner.id):undefined;
  return {id:entity.entity_id,name:entity.display_name,description:controllers.map(c=>`${c.label} · ${c.properties.join(', ')}`).join(' / '),state:state?{...state,id:'state',name:'State'}:undefined,properties};
 });
 return {scene:scene?.display_name??preview.scene?.scene_id,machines,variables,instances,objects,pending:!!preview.debugger?.pending};
}

function valueText(value:unknown){return value===undefined?'—':typeof value==='object'?JSON.stringify(value):String(value);}
export function debugValueText(row:Row,value:unknown){
 if(value===undefined)return 'Not reported';
 if(row.facing){const direction=directions.find(d=>facingValues[d]===value);return direction?directionName(direction):`Unknown (${valueText(value)})`;}
 if(row.cellSize&&typeof value==='number')return String(value/row.cellSize);
 return valueText(value);
}
function ValuesTable({rows,pending=false,label}:{rows:Row[];pending?:boolean;label:string}){
 const raw=(r:Row,v:unknown)=>v===undefined?'The preview has not published this value':r.cellSize?`${valueText(v)} px`:`Raw value: ${valueText(v)}`;
 return <table aria-label={label}><thead><tr><th>Name</th><th>Committed</th>{pending&&<th>At this step</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.id} data-debug-value={r.id}><th scope="row">{r.name}{r.scope&&<small>{r.scope}</small>}</th><td title={raw(r,r.committed)}>{debugValueText(r,r.committed)}</td>{pending&&<td title={r.changed?raw(r,r.pending):undefined} className={r.changed?'debug-value-changed':''}>{r.changed?debugValueText(r,r.pending):'—'}</td>}</tr>)}</tbody></table>;
}
export function DebugInspector({document:doc,preview}:{document:DocumentResult;preview:Preview|null}){
 if(!preview)return <section className="debug-inspector" aria-label="Debug values"><h2>Debug</h2><p>Preview stopped. Play to inspect runtime values.</p></section>;
 const view=debugInspection(doc,preview);
 return <section className="debug-inspector" aria-label="Debug values"><h2>{view.scene}</h2>{view.pending&&<p>Changes at this step are not committed yet. A dash means unchanged.</p>}
  <h3>Machines · {view.machines.length}</h3>{view.machines.length?<ValuesTable rows={view.machines} pending={view.pending} label="Machine active states"/>:<p>No active machines.</p>}
  <h3>Variables · {view.variables.length}</h3>{view.variables.length?<ValuesTable rows={view.variables} pending={view.pending} label="Runtime variables"/>:<p>No runtime variables.</p>}
  {view.objects.length>0&&<><h3>Objects · {view.objects.length}</h3>{view.objects.map(i=><details key={i.id} open data-debug-object={i.id}><summary>{i.name}{i.state&&` · ${valueText(i.state.changed?i.state.pending:i.state.committed)}`}</summary><small>{i.description}</small><ValuesTable rows={[...(i.state?[i.state]:[]),...i.properties]} pending={view.pending} label={`${i.name} properties`}/></details>)}</>}
 </section>;
}
