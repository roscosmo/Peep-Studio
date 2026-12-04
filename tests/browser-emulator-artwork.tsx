import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {EmulatorDock} from '../browser/src/EmulatorDock';
import type {DocumentResult} from '../browser/src/model';
import type {Preview} from '../browser/src/preview';

export function mountEmulatorFixture(){
 const container=document.createElement('div');container.style.cssText='width:320px;margin:30px;';
 document.body.replaceChildren(container);const root=createRoot(container);
 const events:unknown[][]=[],held=new Set<string>();let diagonals=false,running=true;
 const render=()=>flushSync(()=>root.render(<EmulatorDock
  document={{document:{scenes:[{scene_id:'main',joystick_policy:diagonals?'eight_way':'four_way'}]}} as DocumentResult}
  sceneId="main" preview={{scene:{scene_id:'main'},joystick_input:{profile:'neutral_gesture_v1',focus_generation:1}} as Preview}
  status={{mode:running?'running':'stopped',reason:''}} running={running} busy={false} canRun={true}
  run={()=>{running=true;render();}} pause={()=>{running=false;render();}} pauseNext={()=>{}} pauseNextArmed={false}
  stop={()=>{held.clear();running=false;render();}} hide={()=>{}} debugStep={()=>{}}
  input={(source,down)=>{events.push([source,down]);if(down)held.add(source);else held.delete(source);render();}}
  joystick={source=>{events.push(['stick',source]);for(const key of held)if(key.startsWith('JOY_'))held.delete(key);if(source)held.add(source);render();}}
  held={source=>held.has(source)} releaseInputs={()=>{events.push(['release']);held.clear();}}/>));
 render();return {events,render,setEight:(value:boolean)=>{diagonals=value;render();},setWidth:(width:number)=>{container.style.width=width+'px';},unmount:()=>root.unmount()};
}
