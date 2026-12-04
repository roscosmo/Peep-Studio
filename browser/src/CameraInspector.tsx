import {InspectorIdentity} from './InspectorIdentity';
import {useEffect,useState} from "react";
import {Crosshair} from "lucide-react";
import type {Command,Scene} from "./model";
import {gridEntities} from "./gridAuthoring";
import {cameraCenter,followCamera,sceneCamera,setCamera,type Camera} from "./cameraAuthoring";
export function CameraInspector({scene,busy,edit,picking=false,pick,openMap}:{scene:Scene;busy:boolean;edit:(build:(s:Scene)=>Command[])=>void;picking?:boolean;pick?:()=>void;openMap?:()=>void}){
 const camera=sceneCamera(scene),[mode,setMode]=useState(camera?.mode??"manual");
 useEffect(()=>setMode(camera?.mode??"manual"),[camera?.mode,scene.scene_id]);
 const entities=gridEntities(scene);
 function update(next:Camera){edit(s=>[setCamera(s,next)]);}
 return <><InspectorIdentity icon="camera" kind="Camera"/>{!camera?<p>Attach a map to this Scene first.</p>:<fieldset className="camera-fields" disabled={busy}>
 <label>Mode<select aria-label="Camera mode" value={mode} onChange={e=>{const value=e.target.value as Camera["mode"];setMode(value);if(value==="manual")update({mode:value,position:cameraCenter(scene),clamp:camera.clamp!==false});}}><option value="manual">Fixed</option><option value="follow">Follow object</option></select></label>
 {mode==="follow"&&<div className="camera-target"><label>Object<select aria-label="Camera follow object" value={camera.mode==="follow"?camera.target_ref??"":""} onChange={e=>{if(e.target.value)update(camera.mode==="follow"?{...camera,target_ref:e.target.value}:followCamera(scene,e.target.value));}}><option value="" disabled>Choose object…</option>{camera.target_ref&&!entities.some(e=>e.entity_id===camera.target_ref)&&<option value={camera.target_ref}>Missing object</option>}{entities.map(e=><option key={e.entity_id} value={e.entity_id}>{e.display_name}</option>)}</select></label>{pick&&<button type="button" aria-label="Pick camera target on map" aria-pressed={picking} onClick={pick}><Crosshair size={18}/></button>}</div>}
 {(mode==="manual"||camera.mode==="follow")&&<div className="field-pair">{(["x","y"] as const).map(axis=><label key={axis}>{mode==="follow"?"Offset":"Centre"} {axis.toUpperCase()} (px)<input aria-label={`Camera ${mode==="follow"?"offset":"centre"} ${axis}`} type="number" step={1} key={`${camera.mode}:${camera.position?.[axis]}:${camera.offset?.[axis]}`} defaultValue={(mode==="follow"?camera.offset:camera.position)?.[axis]??0} onBlur={e=>{const value=e.target.valueAsNumber,key=mode==="follow"?"offset":"position";if(Number.isInteger(value)&&value!==(camera[key]?.[axis]??0))update({...camera,[key]:{x:0,y:0,...camera[key],[axis]:value}});}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();}}/></label>)}</div>}
 <label className="check"><input type="checkbox" checked={camera.clamp!==false} onChange={e=>update({...camera,clamp:e.target.checked})}/>Keep inside map</label>
 </fieldset>}{openMap&&<button onClick={openMap}>Open in Map editor</button>}</>;
}
