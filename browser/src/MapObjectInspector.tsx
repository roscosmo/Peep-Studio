import {DeleteLabel} from './DeleteLabel';
import {InspectorIdentity} from './InspectorIdentity';
import {BehaviorVisualBindings} from './BehaviorVisualBindings';
import {PresentationDescriptors} from './PresentationDescriptors';
import {PropertyFields} from "./PropertyFields";
import {directionalFallbackCommands,objectLogicBindings} from "./facingAuthoring";
import {ObjectFacingSettings,ObjectFacingToggle} from "./FacingFields";
import {InspectorIconToggle} from './InspectorIconToggle';
import {assignObjectAnimation} from "./animationAuthoring";
import {behaviors,objectBehavior,attachBehavior,detachBehavior} from './behaviorAuthoring';
import type {DocumentResult,Scene,Command} from "./model";
import {NumberField} from "./VisualInspector";
import {mapBinding} from "./mapAuthoring";
import {type GridEntity,setGridPosition} from "./gridAuthoring";
import {objectArtwork,setObjectCollision,deleteMapObjects} from "./mapObjects";
export function MapObjectInspector({duplicate,doc,scene,object,edit,busy,openBehavior,preview}:{preview?:import("./preview").Preview|null;duplicate?:()=>void;doc:DocumentResult;scene:Scene;object:GridEntity;busy:boolean;openBehavior?:(id:string)=>void;edit:(make:(scene:Scene,doc:DocumentResult)=>Command[])=>void}){
 const instance=objectBehavior(scene,object.entity_id);
 const visual=scene.objects.find(o=>o.object_id===(object.visual_ref??object.visual_bindings?.[0]?.object_ref));
 const change=(changes:Record<string,unknown>)=>edit(s=>[{kind:"scene.entity.set",scene_id:s.scene_id,entity_id:object.entity_id,changes}]);
 return <fieldset disabled={busy} className="map-object-properties"><InspectorIdentity icon="object" kind="Object"><input aria-label="Object name" key={object.entity_id+object.display_name} defaultValue={object.display_name} maxLength={96} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==object.display_name)change({display_name:name});}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></InspectorIdentity>
 <div className="field-pair"><NumberField label="Column" value={object.position.x} change={x=>edit(s=>[setGridPosition(s,object.entity_id,{...object.position,x})])}/><NumberField label="Row" value={object.position.y} change={y=>edit(s=>[setGridPosition(s,object.entity_id,{...object.position,y})])}/></div>
 <section className="object-property-section"><h3>Properties</h3>
 <div className="object-property-toggles" role="group" aria-label="Object properties">
 <ObjectFacingToggle doc={doc} scene={scene} object={object} edit={edit}/>
 <InspectorIconToggle label="Collision" checked={!!mapBinding(scene)?.occupancy.some(o=>(o as {entity_ref:string}).entity_ref===object.entity_id)} onIcon="collisions" offIcon="collision_off" onChange={checked=>edit(s=>[setObjectCollision(s,object.entity_id,checked)])}/>
 <InspectorIconToggle label="Initially visible" checked={!!visual?.defaults.visible} onIcon="visible" offIcon="visible-not" onText="Visible" offText="Hidden" disabled={!visual} disabledReason={!visual?'No visual':undefined} onChange={visible=>{if(visual)edit(s=>[{kind:'object.set_defaults',scene_id:s.scene_id,object_id:visual.object_id,properties:{visible}}]);}}/>
 </div>
 <ObjectFacingSettings doc={doc} scene={scene} object={object} edit={edit}/>
 <PropertyFields current={preview?.scene?.scene_id===scene.scene_id?preview.instances?.find(i=>i.instance_id===instance?.instance_id)?.properties:undefined} scene={scene} object={object} edit={edit}/></section>
 <section className="object-property-section"><h3>Artwork</h3><label>Default<select aria-label="Default artwork" value={visual?.animation_ref?`animation:${visual.animation_ref}`:visual?.defaults.visual_ref??""} onChange={e=>{const frame=e.target.value;edit((s,d)=>{const fallback=directionalFallbackCommands(d,s,object,frame);return [...(frame.startsWith('animation:')?assignObjectAnimation(d,s,object,frame.slice(10)):objectArtwork(d,s,object,frame)),...fallback];});}}><option value="">No artwork</option><optgroup label="Animations">{doc.document.animations?.map(a=><option key={a.animation_id} value={`animation:${a.animation_id}`}>{a.display_name??a.animation_id}</option>)}</optgroup>{doc.document.assets?.map(a=><optgroup key={a.asset_id} label={a.display_name??a.asset_id}>{a.frames.map(f=><option key={f.frame_id} value={f.frame_id}>{f.display_name??f.frame_id}</option>)}</optgroup>)}</select></label>
 </section>
 <PresentationDescriptors key={scene.scene_id+":"+object.entity_id} entityId={object.entity_id} scene={scene} doc={doc} busy={busy} edit={commands=>edit(()=>commands)}/>
 <section className="object-property-section"><h3>Logic</h3> <div className="object-logic-bindings">{objectLogicBindings(scene,object.entity_id).map(binding=><div className="object-logic-binding" key={binding.kind+binding.id}><strong>{binding.label}</strong><span>{binding.properties.join(', ')}</span></div>)}</div><details className="object-behaviour" ><summary>Behaviour attachment</summary><label>Attached behaviour<select value={instance?.behavior_ref??''} onChange={e=>{const ref=e.target.value;edit(s=>ref?attachBehavior(s,object.entity_id,ref).commands:detachBehavior(s,object.entity_id));}}><option value="">None</option>{behaviors(scene).behaviors.map(b=><option key={b.behavior_id} value={b.behavior_id}>{b.machine_logic.machines[0]?.display_name??b.behavior_id}</option>)}</select></label>
 <div className="field-pair"><button onClick={()=>edit(s=>attachBehavior(s,object.entity_id).commands)}>New behaviour</button>{instance&&<button onClick={()=>openBehavior?.(instance.behavior_ref)}>Edit behaviour</button>}</div>{instance&&<BehaviorVisualBindings key={instance.instance_id} scene={scene} doc={doc} instanceId={instance.instance_id} edit={edit}/>}</details></section>


 {instance&&duplicate&&<button onClick={duplicate}>Duplicate object</button>}
 <button onClick={()=>edit(s=>deleteMapObjects(s,[object.entity_id]))}><DeleteLabel icon="object">Delete object</DeleteLabel></button></fieldset>;
}
