import React from 'react';
import {createRoot} from 'react-dom/client';
import {ActionValueFields} from '../browser/src/ActionValueFields';
export async function checkInspector(d:any,scene:any,bid:string,bodyIds:string[],cases:any[],base:string){
const view=()=>scene,tick=()=>new Promise(r=>setTimeout(r,100)),check=(v:any,m:string)=>{if(!v)throw Error(m);};

const mount=document.createElement('div');document.body.append(mount);const ui=createRoot(mount);let edited:any;
const render=async (value:any)=>{ui.render(React.createElement(ActionValueFields,{doc:d,scene:view(),id:'check',actionContext:'shared_behavior',behaviorId:bid,value,change:(v:any)=>edited=v}));await tick();};
await render(cases[0][1]);
const actionSelect=mount.querySelector('select');for(const kind of ['object.set_visibility','object.set_inversion','object.set_frame','object.clear_frame','object.select_visual'])check([...actionSelect.options].some(o=>o.value===kind&&!o.disabled),'Inspector offers '+kind);
check(![...actionSelect.options].some(o=>o.value==='projectile.launch'),'Prefab projectiles remain unavailable');
const targets=[...mount.querySelectorAll('select')][1];check([...targets.options].some(o=>o.value==='self')&&[...targets.options].some(o=>o.value==='body'),'Self and named binding choices');check(![...targets.options].some(o=>bodyIds.includes(o.value)),'No arbitrary scene objects');
await render({kind:'object.select_visual',object_ref:'body',visual_ref:base});
const artwork=[...mount.querySelectorAll('select')].at(-1);artwork.value='animation:damaged_loop';artwork.dispatchEvent(new Event('change',{bubbles:true}));await tick();check(edited?.animation_ref==='damaged_loop'&&!('visual_ref' in edited),'Animation selection removes mutually exclusive frame');
await render({kind:'object.play_clip',object_ref:'body',animation_ref:'damaged_loop',end_policy:'restore'});check(!mount.textContent.includes('Completion'),'No unsupported prefab completion editor');
ui.unmount();mount.remove();
}
