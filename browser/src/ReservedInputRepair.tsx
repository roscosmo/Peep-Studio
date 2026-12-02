import type {Command,Scene} from './model';
import {controls} from './stateConnections';

/** Preserve legacy bindings until the author explicitly selects their replacement. */
export function ReservedInputRepair({scene,edit}:{scene:Scene;edit:(commands:Command[])=>void}){
 const reserved=scene.input_actions.filter(input=>input.logical_source==='BUTTON_START');
 if(!reserved.length)return null;
 return <section aria-label="Repair reserved START inputs"><h3>START belongs to PeepOS</h3><p>Choose a replacement gameplay input for each existing binding. Its responses stay connected.</p>{reserved.map(input=><label key={input.action_id}>{input.action_id} · {input.event_kind??'press'}<select aria-label={`Replace START ${input.action_id}`} value="" onChange={e=>{if(e.target.value)edit([{kind:'input_action.update',scene_id:scene.scene_id,input_action:{...input,logical_source:e.target.value}}]);}}><option value="">Choose replacement…</option>{controls.filter(c=>c.source!=='BUTTON_START').map(c=><option key={c.source} value={c.source}>{c.label}</option>)}</select></label>)}</section>;
}
