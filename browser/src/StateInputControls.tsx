import {machineLayersFor,stateMachine} from './logicLayers';
import {toolIcon} from './WorkspaceControls';
import {joystickSectorClip} from './joystickArtwork';
import {useState} from 'react';
import type {Scene} from './model';
import type {Layout} from './layout';
import {eightWay,inputEvents,eventLabels} from './inputPolicy';
import {DeviceControls} from './DeviceControls';
import {inputLayers} from './inputVisibility';
export function StateInputControls({scene,layout,state,layer,layerName,busy,toggle,move,switchLayer}:{scene:Scene;layout:Layout;state:string;layer:string;layerName:string;busy:boolean;toggle:(key:string)=>void;move:(key:string)=>void;switchLayer:(layer:string)=>void}){
 const [event,setEvent]=useState('press');
 const [pending,setPending]=useState<{key:string;label:string;layer:string;state:string}|null>(null);
 const rows=machineLayersFor(layout,scene,stateMachine(scene,state,layout));
 const names=(ids:string[])=>ids.map(id=>rows.find(row=>row.id===id)?.name??id).join(', ');
 const pendingLayers=pending?inputLayers(scene,layout,state,pending.key):[];
 const showPending=pending&&pending.state===state&&pending.layer===layer&&pending.key.endsWith(':'+event)&&!pendingLayers.includes(layer);
 return <section className="state-input-controls" aria-label="Inputs on this layer"><h3>Inputs · {layerName}</h3><p>Choose which input triggers appear on this layer. Dimmed inputs are hidden here; their connections and game behaviour stay unchanged.</p>
 <div className="state-input-gestures" role="group" aria-label="Input gesture">{['press','release','short_press','hold','repeat'].map(kind=><button key={kind} title={eventLabels[kind]} aria-label={`Show ${eventLabels[kind]} inputs`} aria-pressed={event===kind} onClick={()=>setEvent(kind)}><img src={toolIcon('input_'+(kind==='short_press'?'short':kind==='hold'?'long':kind))} alt="" draggable={false}/><span>{kind==='short_press'?'Short':kind==='hold'?'Long':eventLabels[kind]}</span></button>)}</div>
 <div className="state-input-device"><DeviceControls artwork diagonals={eightWay(scene)} input={(source,label,className)=>{const supported=inputEvents(scene,source).includes(event),key=source+':'+event,assigned=inputLayers(scene,layout,state,key),here=assigned.includes(layer),elsewhere=assigned.filter(id=>id!==layer);
 const direction=['RIGHT','DOWN_RIGHT','DOWN','DOWN_LEFT','LEFT','UP_LEFT','UP','UP_RIGHT'].indexOf(source.slice(4)),angle=direction*Math.PI/4;
 const badgePosition=source.startsWith('JOY_')?{left:(50+Math.cos(angle)*33)+'%',top:(50+Math.sin(angle)*33)+'%'}:undefined;
 return <button key={source} className={className+' device-input'} style={source.startsWith('JOY_')?{clipPath:joystickSectorClip(source,eightWay(scene))}:undefined} disabled={busy||!supported} aria-label={`${source} ${eventLabels[event]} on this layer`} aria-pressed={supported&&here} data-elsewhere={supported&&elsewhere.length>0} title={supported?`${label} · ${eventLabels[event]}${assigned.length?' · Shown on: '+names(assigned):' · Not shown on any layer'}`:'This gesture is unavailable for joystick directions'} onClick={()=>{if(!here&&elsewhere.length){setPending({key,label:label+' '+eventLabels[event],layer,state});return;}setPending(null);toggle(key);}}><img className="input-control-artwork" src={toolIcon(source.startsWith('JOY_')?(eightWay(scene)?'joystick_8_direction':'joystick_4_direction'):source.toLowerCase())} alt="" draggable={false}/>{supported&&elsewhere.length>0&&<img className="input-layer-badge" style={badgePosition} src={toolIcon('layers')} alt={'Also shown on '+names(elsewhere)} draggable={false}/>}</button>}} /></div>
 {showPending&&<div className="input-layer-notice" role="status"><p>{pending.label} is shown on:</p><div className="input-layer-links">{pendingLayers.map(id=><button key={id} onClick={()=>{switchLayer(id);setPending(null);}}>{rows.find(row=>row.id===id)?.name??id}</button>)}</div><button disabled={busy} onClick={()=>{toggle(pending.key);setPending(null);}}>Show on {layerName} too</button><button disabled={busy} onClick={()=>{move(pending.key);setPending(null);}}>Move to {layerName}</button><button onClick={()=>setPending(null)}>Cancel</button></div>}
 <small>{event==='press'?'Press fires immediately on down.':event==='short_press'?'Short fires on release before one second.':event==='hold'?'Long fires once after one second held.':event==='release'?'Release fires when the control is released.':'Repeat follows the OS Hold gate.'}</small></section>;
}
