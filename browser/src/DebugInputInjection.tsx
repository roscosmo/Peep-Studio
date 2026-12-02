import {useState} from 'react';
import type {Scene} from './model';
import {inputSources,inputEvents,eventLabels} from './inputPolicy';
export function DebugInputInjection({scene,disabled,inject}:{scene:Scene;disabled:boolean;inject:(source:string,event:string)=>void}){
 const [source,setSource]=useState('BUTTON_A'),[event,setEvent]=useState('press');
 if(!scene)return null;
 const sources=inputSources(scene).filter(s=>!s.startsWith('JOY_')||scene.joystick_profile!=='neutral_gesture_v1');
 const selected=sources.includes(source)?source:'BUTTON_A',events=inputEvents(scene,selected),kind=events.includes(event)?event:'press';
 return <details><summary>Inject logical input</summary><p className="field-note">Debugging only: injects an event without testing physical gesture timing. Use emulator controls to test gestures.</p><label>Source<select disabled={disabled} value={selected} onChange={e=>setSource(e.target.value)}>{sources.map(s=><option key={s}>{s}</option>)}</select></label><label>Event<select disabled={disabled} value={kind} onChange={e=>setEvent(e.target.value)}>{events.map(e=><option key={e} value={e}>{eventLabels[e]}</option>)}</select></label><button disabled={disabled} onClick={()=>inject(selected,kind)}>Inject event</button></details>;
}
