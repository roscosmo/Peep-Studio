
import {eightWay,setDirectionPolicy,diagonalInputs} from './inputPolicy';
import type {GoToDraft} from './layout';
import {useState} from 'react';
import type {Command,DocumentResult,Scene} from './model';
import {renameScene,setPackageEntry} from './sceneAuthoring';
import {sceneExits,exitUses,exitName,type ExitNames} from './sceneExits';
import {SceneBackgroundControl} from './SceneBackgroundControl';
import {backgroundGuidance,setSceneBackground} from './sceneBackground';
import {mapBinding} from './mapAuthoring';
export function SceneProperties(p:{backgroundAllowed?:boolean;remove?:()=>void;drafts?:Record<string,GoToDraft>;scene:Scene;doc:DocumentResult;busy:boolean;names?:ExitNames;mapNames?:Record<string,string>;edit:(commands:Command[])=>void;attachMap:(id:string)=>void;selectStart:(id:string)=>void;selectExit:(id:string)=>void}){
 const [error,setError]=useState('');const map=mapBinding(p.scene);
 return <section><h2>Scene</h2>
  <label>Name<input key={p.scene.scene_id+p.scene.display_name} defaultValue={p.scene.display_name} maxLength={96} disabled={p.busy} onBlur={e=>{if(e.target.value.trim()!==p.scene.display_name){try{p.edit([renameScene(p.scene,e.target.value)]);setError('');}catch(cause){setError((cause as Error).message);}}}}/></label>
  {error&&<p role="alert">{error}</p>}
  <label>Map<select aria-label="Scene map" value={map?.asset_ref??''} disabled={p.busy} onChange={e=>p.attachMap(e.target.value)}><option value="">None</option>{p.doc.document.map_assets?.map(m=><option key={m.asset_id} value={m.asset_id}>{p.mapNames?.[m.asset_id]??m.asset_id}</option>)}</select></label>
  {p.backgroundAllowed&&<><SceneBackgroundControl scene={p.scene} busy={p.busy} change={mode=>p.edit([setSceneBackground(p.scene,mode)])}/>{backgroundGuidance(p.scene)&&<p className="field-note" role="status">{backgroundGuidance(p.scene)}</p>}</>}
  <label>Directional input<select aria-label="Directional input" disabled={p.busy} value={eightWay(p.scene)?'eight_way':'four_way'} onChange={e=>p.edit([setDirectionPolicy(p.scene,e.target.value as 'four_way'|'eight_way')])}><option value="four_way">Four-way</option><option value="eight_way">Eight-way</option></select></label>
  <label>Joystick gestures<select aria-label="Joystick gestures" disabled={p.busy} value={String(p.scene.joystick_profile??'legacy_events')} onChange={e=>p.edit([{kind:'scene.set_joystick_profile',scene_id:p.scene.scene_id,joystick_profile:e.target.value}])}><option value="legacy_events">Legacy events</option><option value="neutral_gesture_v1">Return to centre</option></select></label>
  <p className="field-note">{p.scene.joystick_profile==='neutral_gesture_v1'?'One direction press, then return to centre before another. No Hold or Repeat.':'Direction changes can generate further Press events without returning to centre.'}</p>
  {!eightWay(p.scene)&&p.scene.input_actions.some(i=>diagonalInputs.some(d=>d.source===i.logical_source))&&<p className="field-note">Existing diagonal responses are preserved. Enable eight-way input to use them.</p>}
  <label>Package entry<select aria-label="Package entry" disabled={p.busy} value={p.doc.document.project.entry_scene??''} onChange={e=>p.edit([setPackageEntry(p.doc,e.target.value)])}>
   {!p.doc.document.project.entry_scene&&<option value="" disabled>Not connected</option>}
   {!!p.doc.document.project.entry_scene&&!p.doc.document.scenes.some(s=>s.scene_id===p.doc.document.project.entry_scene)&&<option value={p.doc.document.project.entry_scene}>Missing Scene</option>}
   {p.doc.document.scenes.map(s=><option key={s.scene_id} value={s.scene_id}>{s.display_name}</option>)}
  </select></label>
  <section><h3>Machine starts</h3>{!(p.scene.machine_logic?.machines.length)&&<p>No machines</p>}{p.scene.machine_logic?.machines.map(m=><button className="scene-property-row" key={m.machine_id} onClick={()=>p.selectStart(m.machine_id)}>{m.display_name} → {p.scene.states.find(s=>s.state_id===m.entry_state)?.display_name??'Not connected'}</button>)}</section>
  <section><h3>Scene exits</h3>{!sceneExits(p.scene).length&&!Object.keys(p.drafts??{}).length&&<p>No exits</p>}{Object.entries(p.drafts??{}).map(([id,d])=><button className="scene-property-row" key={id} onClick={()=>p.selectExit(id)}>{d.name} → {p.doc.document.scenes.find(s=>s.scene_id===d.target)?.display_name??'Choose Scene…'} · Staged</button>)}{sceneExits(p.scene).map(e=><button className="scene-property-row" key={e.scene_exit_id} onClick={()=>p.selectExit(e.scene_exit_id)}>{exitName(p.scene,e,p.names)} → {p.doc.document.scenes.find(s=>s.scene_id===e.target_scene)?.display_name??'Choose destination…'} · {exitUses(p.scene,e.scene_exit_id).length} responses</button>)}</section>

  {p.remove&&<button className="danger" disabled={p.busy} onClick={p.remove}>Delete Scene</button>}
 </section>;
}
