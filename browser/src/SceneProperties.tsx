import {DeleteLabel} from './DeleteLabel';
import {InspectorIdentity} from './InspectorIdentity';

import {eightWay,setDirectionPolicy,diagonalInputs} from './inputPolicy';
import type {GoToDraft} from './layout';
import {useEffect,useState} from 'react';
import type {Command,DocumentResult,Scene} from './model';
import {renameScene} from './sceneAuthoring';
import {sceneExits,exitUses,exitName,type ExitNames} from './sceneExits';
import {SceneBackgroundControl} from './SceneBackgroundControl';
import {sceneBackground,backgroundGuidance,mapLogicReferences,type BackgroundMode} from './sceneBackground';
import {mapBinding} from './mapAuthoring';
export function SceneProperties(p:{backgroundAllowed?:boolean;remove?:()=>void;drafts?:Record<string,GoToDraft>;scene:Scene;doc:DocumentResult;busy:boolean;names?:ExitNames;mapNames?:Record<string,string>;edit:(commands:Command[])=>void;attachMap:(id?:string)=>void;setBackground:(mode:BackgroundMode)=>void;selectStart:(id:string)=>void;selectExit:(id:string)=>void}){
 const [confirmFour,setConfirmFour]=useState(false);
 const [detachMode,setDetachMode]=useState<'white'|'black'|null>(null);
 useEffect(()=>setDetachMode(null),[p.scene.scene_id]);
 const references=mapLogicReferences(p.scene,p.doc);
 function changeBackground(mode:BackgroundMode){
  setDetachMode(null);
  if(mode==='map'&&!map){p.attachMap();return;}
  if(mode!=='map'&&map&&references.length){setDetachMode(mode);return;}
  p.setBackground(mode);
 }
 const diagonalIds=new Set(p.scene.input_actions.filter(i=>diagonalInputs.some(d=>d.source===i.logical_source)).map(i=>i.action_id));
 const diagonalUsed=p.scene.machine_logic.routes.some(r=>diagonalIds.has(r.event_ref));
 const [error,setError]=useState('');const map=mapBinding(p.scene);
 return <section><InspectorIdentity icon="scene" kind="Scene"><input aria-label="Scene name" key={p.scene.scene_id+p.scene.display_name} defaultValue={p.scene.display_name} maxLength={96} disabled={p.busy} onBlur={e=>{if(e.target.value.trim()!==p.scene.display_name){try{p.edit([renameScene(p.scene,e.target.value)]);setError('');}catch(cause){setError((cause as Error).message);}}}}/></InspectorIdentity>
  {error&&<p role="alert">{error}</p>}
  {p.backgroundAllowed&&<><SceneBackgroundControl scene={p.scene} busy={p.busy} change={changeBackground}/>{backgroundGuidance(p.scene)&&<p className="field-note" role="status">{backgroundGuidance(p.scene)}</p>}</>}
  <div className={sceneBackground(p.scene)!=='map'?'inspector-field-disabled':undefined}><InspectorIdentity icon="map" kind="Map"><select aria-label="Scene map" value={map?.asset_ref??''} disabled={p.busy||sceneBackground(p.scene)!=='map'} onChange={e=>e.target.value?p.attachMap(e.target.value):changeBackground('white')}><option value="">None</option>{p.doc.document.map_assets?.map(m=><option key={m.asset_id} value={m.asset_id}>{p.mapNames?.[m.asset_id]??m.asset_id}</option>)}</select></InspectorIdentity></div>
  {detachMode&&<div role="alert"><p>This Scene's logic references the map or its objects: {references.join(', ')}. Detaching may leave that logic unable to run. The map and authored logic will be kept.</p><button disabled={p.busy} onClick={()=>{p.setBackground(detachMode);setDetachMode(null);}}>Detach map and use {detachMode==='white'?'White':'Black'}</button><button disabled={p.busy} onClick={()=>setDetachMode(null)}>Keep map attached</button></div>}
  <InspectorIdentity icon={eightWay(p.scene)?"joystick_8_direction":"joystick_4_direction"} kind="Directional input"><select aria-label="Directional input" disabled={p.busy} value={eightWay(p.scene)?'eight_way':'four_way'} onChange={e=>{if(e.target.value==='four_way'&&diagonalUsed){setConfirmFour(true);return;}setConfirmFour(false);p.edit([setDirectionPolicy(p.scene,e.target.value as 'four_way'|'eight_way')]);}}><option value="four_way">Four-way</option><option value="eight_way">Eight-way</option></select></InspectorIdentity>
  {confirmFour&&eightWay(p.scene)&&<div role="alert"><p>Diagonal inputs have responses attached. Switching to four-way disables those inputs; their logic will be preserved.</p><button disabled={p.busy} onClick={()=>{p.edit([setDirectionPolicy(p.scene,'four_way')]);setConfirmFour(false);}}>Switch to four-way</button><button onClick={()=>setConfirmFour(false)}>Keep eight-way</button></div>}
  {p.scene.joystick_profile!=='neutral_gesture_v1'&&<div className="field-note"><p>This Scene uses legacy joystick events. Return to centre supports one Press per gesture; Hold, Repeat and Release responses will no longer fire.</p><button disabled={p.busy} onClick={()=>p.edit([{kind:'scene.set_joystick_profile',scene_id:p.scene.scene_id,joystick_profile:'neutral_gesture_v1'}])}>Use Return to centre</button></div>}
  {!eightWay(p.scene)&&p.scene.input_actions.some(i=>diagonalInputs.some(d=>d.source===i.logical_source))&&<p className="field-note">Existing diagonal responses are preserved. Enable eight-way input to use them.</p>}
  <section><InspectorIdentity icon="scene_exit" kind="Scene exits"/>{!sceneExits(p.scene).length&&!Object.keys(p.drafts??{}).length&&<p>No exits</p>}{Object.entries(p.drafts??{}).map(([id,d])=><button className="scene-property-row" key={id} onClick={()=>p.selectExit(id)}>{d.name} → {p.doc.document.scenes.find(s=>s.scene_id===d.target)?.display_name??'Choose Scene…'} · Staged</button>)}{sceneExits(p.scene).map(e=><button className="scene-property-row" key={e.scene_exit_id} onClick={()=>p.selectExit(e.scene_exit_id)}>{exitName(p.scene,e,p.names)} → {p.doc.document.scenes.find(s=>s.scene_id===e.target_scene)?.display_name??'Choose destination…'} · {exitUses(p.scene,e.scene_exit_id).length} responses</button>)}</section>

  {p.remove&&<button className="danger" disabled={p.busy} onClick={p.remove}><DeleteLabel icon="scene">Delete Scene</DeleteLabel></button>}
 </section>;
}
