import {behaviorVisualChoices} from './behaviorVisuals';
import {InspectorIconToggle} from './InspectorIconToggle';
import {behaviorPresentationBinding} from './targetCapabilities';
import {attackLabel} from './objectAttacks';
import {actionObjectChoices} from './actionObjectChoices';
import {ActionKindSelect} from './ActionKindSelect';
import {mapAuthoringContext,type ActionSurface} from './authoringAvailability';
import {conditionDestinations} from './flowConditions';
import {useState} from 'react';
import type {Command,DocumentResult,FlowDefinition,Scene} from './model';
import {availableFlowActions,flowActions,flowBehavior,flowRoute,flowExecutionContext,newFlowAction,resolveFlowAction,setFlowAction,type FlowAction} from './flowActions';
import {propertyChoices} from './objectProperties';
import {facingChoices,objectFacing} from './facingAuthoring';
import {gridDestinations,gridEntities} from './gridAuthoring';
import {mapBinding} from './mapAuthoring';
import {behaviors} from './behaviorAuthoring';

type Choice={id:string;name:string;disabled?:boolean};
export function FlowActionFields({definition:d,nodeId,scene:s,document:doc,edit,children,actionContext,behaviorId,actionSurface,changeKind,routeId}:{routeId?:string;behaviorId?:string;actionContext?:string;actionSurface?:ActionSurface;changeKind?:(kind:string)=>void;definition:FlowDefinition;nodeId:string;scene:Scene;document:DocumentResult;edit:(build:(s:Scene,d:DocumentResult)=>Command[])=>void;children?:React.ReactNode}){
 const [index,setIndex]=useState(0),all=flowActions(d,nodeId,s),i=Math.min(index,Math.max(0,all.length-1)),a=resolveFlowAction(all[i]??{kind:'unconfigured'},d,s),b=flowBehavior(s,d)??behaviors(s).behaviors.find(b=>b.behavior_id===behaviorId),route=flowRoute(s,d)??s.machine_logic.routes.find(r=>r.route_id===routeId);
 const replace=(value:FlowAction)=>edit((s,doc)=>setFlowAction(doc,s,d,nodeId,i,value));
 const patch=(fields:Record<string,unknown>)=>replace({...a,...fields});
 const pick=(label:string,key:string,choices:Choice[],change?:(v:string)=>void)=><label>{label}<select value={String(key==='completion_machine'?a.completion?.machine_ref??'':a[key]??'')} onChange={e=>change?change(e.target.value):patch({[key]:e.target.value})}><option value="">Choose…</option>{a[key]&&!choices.some(c=>c.id===a[key])&&<option value={String(a[key])} disabled>Unavailable · {String(a[key])}</option>}{choices.map(c=><option key={c.id} value={c.id} disabled={c.disabled}>{c.name}</option>)}</select></label>;
 const choices=(values:string[])=>values.map(id=>({id,name:id}));
 const number=(label:string,key:string,min=-2147483648,max=2147483647)=><label>{label}<input type="number" min={min} max={max} step="1" key={nodeId+key+String(a[key])} defaultValue={Number(a[key]??0)} onBlur={e=>{if(e.target.value&&e.target.checkValidity()&&e.target.valueAsNumber!==a[key])patch({[key]:e.target.valueAsNumber});}}/></label>;
 const boolean=(label:string,key:string)=><label className="check-field"><input type="checkbox" checked={!!a[key]} onChange={e=>patch({[key]:e.target.checked})}/>{label}</label>;
 const visibility=()=> <div className="inspector-single-toggle"><InspectorIconToggle label="Visibility" checked={!!a.visible} onIcon="visible" offIcon="visible-not" onText="Show" offText="Hide" onChange={visible=>patch({visible})}/></div>;
 const shared=actionContext==='shared_behavior'||!!b||!!behaviorId;
 const behaviorRef=behaviorId??b?.behavior_id;
 const objects=shared?(behaviorRef?behaviorVisualChoices(s,behaviorRef):[]):actionObjectChoices(doc,s);
 const entities=gridEntities(s).map(o=>({id:o.entity_id,name:o.display_name}));
 const properties=route?propertyChoices(s,route.route_id):[];
 const vars=[...(doc.document.project.package_variables??[]).map(v=>({...v,scope:'package'})),...((s.variables??[]) as any[]).map(v=>({...v,scope:'scene'}))];
 const variable=vars.find(v=>v.variable_id===a.variable_ref&&v.scope===(a.variable_scope??'package'));
 const property=properties.find(p=>p.name===a.property_ref);
 const rows=(v:unknown)=>Array.isArray(v)?v as Record<string,any>[]:[];
 const bindings=behaviors(s);const recipient=b?b.machine_logic:s.machine_logic;
 const namedEvents=rows(recipient.events).filter(e=>!String(e.event_id).startsWith('behavior.'));
 const timers=rows(s.event_bindings).filter(t=>t.event_type==='time.scene_elapsed');
 const point=(label:string,key:string)=><fieldset><legend>{label}</legend>{['x','y'].map(axis=><label key={axis}>{axis.toUpperCase()}<input type="number" step="1" key={String(a[key]?.[axis])} defaultValue={a[key]?.[axis]??0} onBlur={e=>{if(e.target.value&&e.target.checkValidity())patch({[key]:{...a[key],[axis]:e.target.valueAsNumber}});}}/></label>)}</fieldset>;
 return <>
 {all.length>1&&<label>Action in this node<select value={i} onChange={e=>setIndex(Number(e.target.value))}>{all.map((v,j)=><option key={j} value={j}>{j+1}. {availableFlowActions(s,d,actionContext).find(c=>c[0]===v.kind)?.[1]??v.kind}</option>)}</select></label>}

 <ActionKindSelect scene={s} document={doc} context={actionContext??flowExecutionContext(s,d)} behavior={shared} behaviorId={behaviorRef} surface={actionSurface} kind={a.kind} change={kind=>changeKind?changeKind(kind):replace(newFlowAction(kind))}/>

 {a.kind==='send_input'?children:null}
 {a.kind==='send_event'&&<><label>Receiver<select value={a.instance_ref?'instance:'+a.instance_ref:a.machine_ref?'machine:'+a.machine_ref:''} onChange={e=>{const [kind,id]=e.target.value.split(':');replace({kind:'send_event',[kind==='instance'?'instance_ref':'machine_ref']:id});}}><option value="">Choose…</option>{(b?[{machine_id:'self',display_name:b.machine_logic.machines[0]?.display_name??'This behaviour'}]:s.machine_logic.machines.filter(m=>!m.machine_id.startsWith('behavior.'))).map(m=><option key={m.machine_id} value={'machine:'+m.machine_id}>{m.display_name}</option>)}{!b&&bindings.instances.filter(()=>mapAuthoringContext(s)).map(i=><option key={i.instance_id} value={'instance:'+i.instance_id}>{entities.find(e=>e.id===i.entity.owner_id)?.name??i.instance_id}</option>)}</select></label>{pick('Event','event_ref',a.instance_ref?(()=>{const def=bindings.behaviors.find(b=>b.behavior_id===bindings.instances.find(i=>i.instance_id===a.instance_ref)?.behavior_ref);return (def?.interface.inputs??[]).filter(id=>!Object.keys(def?.interface.input_arguments?.[id]??{}).length).map(id=>({id,name:rows(def?.machine_logic.events).find(e=>e.event_id===id)?.display_name??id}));})():namedEvents.map(e=>({id:e.event_id,name:e.display_name??e.event_id})))}</>}

 {a.kind==='emit_output'&&pick('Output','event_ref',(b?.interface.outputs??[]).map(id=>({id,name:namedEvents.find(e=>e.event_id===id)?.display_name??id})))}
 {a.kind==='set_variable'&&<><label>Variable<select value={a.variable_ref?`${a.variable_scope??'package'}:${a.variable_ref}`:''} onChange={e=>{const [scope,id]=e.target.value.split(':');const v=vars.find(v=>v.scope===scope&&v.variable_id===id);patch({variable_scope:scope,variable_ref:id,operation:'assign',value:v?.value_type==='bool'?false:0});}}><option value="">Choose variable…</option>{vars.map(v=><option key={v.scope+v.variable_id} value={`${v.scope}:${v.variable_id}`}>{v.variable_id}</option>)}</select></label>{pick('Operation','operation',[{id:'assign',name:'Set'},{id:'reset',name:'Reset'},...(variable?.value_type==='bool'?[]:[{id:'add',name:'Add'}])],operation=>{const next:FlowAction={...a,operation};if(operation==='reset')delete next.value;else next.value=variable?.value_type==='bool'?false:0;replace(next);})}{a.operation!=='reset'&&(variable?.value_type==='bool'?boolean('Value','value'):number('Value','value'))}</>}
 {a.kind.startsWith('property.')&&<>{pick('Property','property_ref',properties.filter(p=>a.kind!=='property.add'||p.type==='int32').map(p=>({id:p.name,name:p.name,disabled:!!p.missing.length})),id=>patch({property_ref:id,value:properties.find(p=>p.name===id)?.type==='boolean'?false:0}))}{property?.type==='boolean'?boolean('Value','value'):number('Value','value')}</>}
 {a.kind==='facing.set'&&<>{pick('Object','property_ref',facingChoices(s,route?.route_id).map(c=>({id:c.id,name:c.label})))}{pick('Direction','direction',choices(['up','right','down','left','up_left','up_right','down_left','down_right']))}</>}
 {a.kind==='destination.move'&&pick('Checked cell','destination_ref',conditionDestinations(s,d).map(c=>({id:c.destination_id,name:`${'entity_ref' in c?entities.find(e=>e.id===c.entity_ref)?.name??c.entity_ref:'Self'} · ${c.cell.direction}`})))}
 {a.kind==='play_sfx'&&pick('Sound','cue_ref',(doc.document.audio_cues??[]).map(c=>({id:c.cue_id,name:c.display_name??c.cue_id})))}
 {a.kind.startsWith('object.')&&<>{pick('Object','object_ref',objects)}
 {a.kind==='object.move_by'&&<>{number('Horizontal change','dx')}{number('Vertical change','dy')}</>}
 {a.kind==='object.set_position'&&<>{number('X','x')}{number('Y','y')}</>}
 {a.kind==='object.set_visibility'&&<>{visibility()}<small>Hiding changes only the artwork. Collision, targeting, timers and behaviour stay active.</small></>}
 {a.kind==='object.set_inversion'&&pick('Appearance','mode',choices(['normal','inverted','toggle']))}
 {a.kind==='object.set_frame'&&pick('Sprite','frame_ref',(doc.document.compiled_asset_frames??[]).map(f=>({id:f.frame_id,name:doc.document.assets?.flatMap(a=>a.frames).find(x=>x.frame_id===f.frame_id)?.display_name??f.frame_id})))}
 {a.kind==='object.select_visual'&&<label>Base artwork / animation<select value={a.animation_ref?'animation:'+a.animation_ref:a.visual_ref??''} onChange={e=>{const next={...a};delete next.animation_ref;delete next.visual_ref;const value=e.target.value;if(value.startsWith('animation:'))next.animation_ref=value.slice(10);else if(value)next.visual_ref=value;replace(next);}}><option value="">Choose…</option><optgroup label="Animations">{doc.document.animations?.map(c=><option key={c.animation_id} value={'animation:'+c.animation_id}>{c.display_name??c.animation_id}</option>)}</optgroup><optgroup label="Frames">{doc.document.compiled_asset_frames?.map(f=><option key={f.frame_id} value={f.frame_id}>{doc.document.assets?.flatMap(a=>a.frames).find(x=>x.frame_id===f.frame_id)?.display_name??f.frame_id}</option>)}</optgroup></select></label>}
 {a.kind==='object.clear_frame'&&<small>Removes the static override and restores the underlying base artwork or animation.</small>}
 {shared&&behaviorPresentationBinding(a.kind)?.selector_compatible===false&&<small>This visual’s base artwork must not also be controlled by a Facing or other presentation selector.</small>}
 {a.kind==='object.play_clip'&&<>{pick('Animation','animation_ref',(doc.document.animations??[]).map(c=>({id:c.animation_id,name:c.display_name??c.animation_id})))}{pick('When finished','end_policy',[{id:'restore',name:'Restore appearance'},{id:'hold_last',name:'Hold last frame'}])}</>}
 {a.kind==='object.play_effect'&&<>{pick('Effect','effect',choices(['shake','invert']),effect=>{const next:FlowAction={...a,effect};if(effect==='invert')delete next.amplitude;else next.amplitude=2;replace(next);})}{number('Duration (ms)','duration_ms',1,65535)}{number('Interval (ms)','step_ms',1,65535)}{a.effect==='shake'&&number('Amplitude','amplitude',1,127)}</>}
 {!shared&&['object.play_clip','object.play_effect'].includes(a.kind)&&<details><summary>Completion</summary>{pick('Machine','completion_machine',s.machine_logic.machines.filter(m=>!m.machine_id.startsWith('behavior.')).map(m=>({id:m.machine_id,name:m.display_name})),id=>{const next={...a};next.completion={...a.completion,machine_ref:id};replace(next);})}<label>Event<select value={a.completion?.event_ref??''} onChange={e=>patch({completion:{...a.completion,event_ref:e.target.value}})}><option value="">Choose…</option>{namedEvents.map(e=><option key={e.event_id} value={e.event_id}>{e.display_name??e.event_id}</option>)}</select></label>{a.completion&&<button onClick={()=>{const next={...a};delete next.completion;replace(next);}}>Remove completion</button>}</details>}
 </>}
 {a.kind==='scene.set_inversion'&&pick('Appearance','mode',choices(['normal','inverted','toggle']))}
 {a.kind.endsWith('_timer')&&pick('Timer','timer_ref',timers.map(t=>({id:t.binding_id,name:t.display_name??t.binding_id})))}
 {a.kind==='projectile.launch'&&pick('Projectile','projectile_ref',rows((s.machine_logic.projectiles as any)?.projectiles).map(g=>({id:g.projectile_id,name:attackLabel(s,g.projectile_id,g.actor_ref)})))}
 {a.kind==='presentation.start'&&pick('Object attack','group_ref',rows((s.machine_logic.presentation_groups as any)?.groups).map(g=>({id:g.group_id,name:attackLabel(s,g.group_id,g.entity_ref)})))}
 {a.kind.startsWith('world.')&&<>{pick('Object','actor_ref',entities)}{pick('Coordinate','axis',choices(['x','y']))}{['world.copy','world.subtract'].includes(a.kind)?<>{pick('From object','source_actor_ref',entities)}{pick('From coordinate','source_axis',choices(['x','y']))}</>:number('Value','value')}</>}
 {a.kind==='interact_ahead'&&<>{pick('Object','entity_ref',entities.filter(e=>!!objectFacing(s,e.id)),id=>patch({entity_ref:id,facing_ref:objectFacing(s,id)?.reference_id}))}<details><summary>When nothing is found</summary><label>Machine<select value={a.no_target?.machine_ref??''} onChange={e=>patch({no_target:{...a.no_target,machine_ref:e.target.value}})}><option value="">Choose…</option>{s.machine_logic.machines.filter(m=>!m.machine_id.startsWith('behavior.')).map(m=><option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}</select></label><label>Event<select value={a.no_target?.event_ref??''} onChange={e=>patch({no_target:{...a.no_target,event_ref:e.target.value}})}><option value="">Choose…</option>{namedEvents.map(e=><option key={e.event_id} value={e.event_id}>{e.display_name??e.event_id}</option>)}</select></label>{a.no_target&&<button onClick={()=>{const next={...a};delete next.no_target;replace(next);}}>Remove connection</button>}</details></>}
 {a.kind==='camera.follow'&&<>{pick('Follow','target_ref',entities)}{point('Offset','offset')}</>}
 {a.kind==='camera.look_at'&&point('Position','position')}
 {a.kind.startsWith('visibility.')&&<>{a.kind==='visibility.layer'&&<label>Layer<select value={a.layer_ref??''} onChange={e=>patch({layer_ref:Number(e.target.value)})}><option value="">Choose…</option>{doc.document.map_assets?.find(m=>m.asset_id===mapBinding(s)?.asset_ref)?.snapshot.layers.filter(l=>mapBinding(s)?.background_layers.includes(l.id)).map(l=><option key={l.id} value={l.id}>{l.name??l.id}</option>)}</select></label>}{a.kind==='visibility.group'&&pick('Visual group','group_ref',rows(((s.world as any)?.map?.visibility??(s.machine_logic.map_scene as any)?.visibility)?.groups).map(g=>({id:g.group_id,name:attackLabel(s,g.group_id,g.entity_ref)})))}{visibility()}</>}
 </>;
}
