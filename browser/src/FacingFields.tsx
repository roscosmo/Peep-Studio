import type {Command,DocumentResult,Scene} from './model';
import type {GridEntity} from './gridAuthoring';
import {InspectorIconToggle} from './InspectorIconToggle';
import {facingDisableReason} from './facingAuthoring';
import {directions,directionName,initialFacing,objectFacing,facingCommands,disableObjectFacing,editableDirections,directionalSelector,setDirectionalArtwork,artworkValue,type Direction} from './facingAuthoring';
export function DirectionOptions(){return <>{directions.map(d=><option key={d} value={d}>{directionName(d)}</option>)}</>;}
type Props={doc:DocumentResult;scene:Scene;object:GridEntity;edit:(make:(s:Scene,d:DocumentResult)=>Command[])=>void};
export function ObjectFacingToggle({scene,object,edit}:Props){
 const enabled=!!objectFacing(scene,object.entity_id);
 const reason=facingDisableReason(scene,object.entity_id);
 return <InspectorIconToggle label="Facing" checked={enabled} onIcon="facing" offIcon="facing_omnidirectional" disabled={!!reason} disabledReason={reason} onChange={value=>edit(s=>value?facingCommands(s,object.entity_id,initialFacing(object)):disableObjectFacing(s,object.entity_id))}/>;
}
export function ObjectFacingSettings(props:Props){
 const {scene,object,edit}=props,ref=objectFacing(scene,object.entity_id);
 return <div className="object-facing optional-object-property">
 {facingDisableReason(scene,object.entity_id)&&<p className="facing-dependency-note">{facingDisableReason(scene,object.entity_id)}</p>}
 {ref&&<details className="optional-property-settings" open><summary>Facing settings</summary>
 <label>Initial direction<select aria-label="Facing" value={initialFacing(object,ref.target.property_id)} onChange={e=>{const direction=e.target.value as Direction;edit(s=>facingCommands(s,object.entity_id,direction));}}><DirectionOptions/></select></label>
 <DirectionalArtworkFields {...props}/>
 </details>}
 </div>;
}
export function DirectionalArtworkFields({doc,scene,object,edit}:Props){
 const ref=objectFacing(scene,object.entity_id),selector=directionalSelector(scene,object);
 if(!ref)return null;
 return <div className="directional-artwork field-pair">{!editableDirections(scene,object)?<p>Other presentation rules are preserved.</p>:directions.map(dir=><label key={dir}>{directionName(dir)}<select disabled={!object.visual_ref&&!object.visual_bindings?.length} aria-label={`${directionName(dir)} artwork`} value={artworkValue(selector?.rules.find(r=>r.when?.direction===dir))} onChange={e=>{const value=e.target.value;edit((s,d)=>setDirectionalArtwork(d,s,object,dir,value));}}><option value="">Default artwork</option><optgroup label="Animations">{doc.document.animations?.map(a=><option key={a.animation_id} value={`animation:${a.animation_id}`}>{a.display_name??a.animation_id}</option>)}</optgroup>{doc.document.assets?.map(a=><optgroup key={a.asset_id} label={a.display_name??a.asset_id}>{a.frames.map(f=><option key={f.frame_id} value={f.frame_id}>{f.display_name??f.frame_id}</option>)}</optgroup>)}</select></label>)}</div>;
}
