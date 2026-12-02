import {useState} from 'react';
import type {Scene} from './model';
import type {Layout} from './layout';
import {eightWay,inputEvents,eventLabels} from './inputPolicy';
import {DeviceControls} from './DeviceControls';
import {inputLayers} from './inputVisibility';
export function StateInputControls({scene,layout,state,layer,layerName,busy,toggle}:{scene:Scene;layout:Layout;state:string;layer:string;layerName:string;busy:boolean;toggle:(key:string)=>void}){
 const [event,setEvent]=useState('press');
 return <section className="state-input-controls" aria-label="Inputs on this layer"><h3>Inputs · {layerName}</h3><p>Show inputs on this layer. Hiding keeps their wiring.</p>
 <div className="state-input-gestures" role="group" aria-label="Input gesture">{Object.keys(eventLabels).map(kind=><button key={kind} aria-label={`Show ${eventLabels[kind]} inputs`} aria-pressed={event===kind} onClick={()=>setEvent(kind)}>{kind==='short_press'?'Short':kind==='hold'?'Long':eventLabels[kind]}</button>)}</div>
 <div className="state-input-device"><DeviceControls diagonals={eightWay(scene)} input={(source,label,className)=>{const supported=inputEvents(scene,source).includes(event);return <button key={source} className={className} disabled={busy||!supported} aria-label={`${source} ${eventLabels[event]} on this layer`} aria-pressed={supported&&inputLayers(scene,layout,state,source+':'+event).includes(layer)} title={supported?`${label} · ${eventLabels[event]}`:'This gesture is unavailable for joystick directions'} onClick={()=>toggle(source+':'+event)}>{label}</button>}} /></div>
 <small>{event==='press'?'Press fires immediately on down.':event==='short_press'?'Short fires on release before one second.':event==='hold'?'Long fires once after one second held.':event==='release'?'Release fires when the control is released.':'Repeat follows the OS Hold gate.'}</small></section>;
}
