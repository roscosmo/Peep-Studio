import React from 'react';
import {createRoot} from 'react-dom/client';
import {ActionInspector} from '../browser/src/VisualInspector';
export async function authorMove(doc:any,scene:any,route:any,nodeId:string){
 const check=(v:any,m:string)=>{if(!v)throw Error(m);},tick=()=>new Promise(r=>setTimeout(r,100));
 const mount=document.createElement('div');document.body.append(mount);const root=createRoot(mount);let commands:any[]=[];
 root.render(<ActionInspector document={doc} scene={scene} route={route} nodeId={nodeId} index={0} selectAction={()=>{}} edit={(make:any)=>{commands=make(scene);}}/>);await tick();
 const select=mount.querySelector('select')!;check([...select.options].some(o=>o.value==='movement.start'),'Animated Move is offered');select.value='movement.start';select.dispatchEvent(new Event('change',{bubbles:true}));await tick();check(!commands.length,'Opening setup preserves instant Move');
 check(mount.textContent?.includes('Create a Moving State'),'Create State in same inspector');
 const duration=mount.querySelector('input[type=number]') as HTMLInputElement;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(duration,'400');duration.dispatchEvent(new Event('input',{bubbles:true}));await tick();
 const apply=[...mount.querySelectorAll('button')].find(b=>b.textContent==='Apply Animated Move')!;apply.click();await tick();check(commands.length>0,'One Apply authors the setup');check(!mount.querySelector('[role=alert]'),'No validation error');root.unmount();mount.remove();return commands;
}
export async function useInstantMove(doc:any,scene:any,route:any,nodeId:string){
 const mount=document.createElement('div');document.body.append(mount);const root=createRoot(mount);let commands:any[]=[];
 root.render(<ActionInspector document={doc} scene={scene} route={route} nodeId={nodeId} index={0} selectAction={()=>{}} edit={(make:any)=>{commands=make(scene);}}/>);await new Promise(r=>setTimeout(r,100));
 const button=[...mount.querySelectorAll('button')].find(b=>b.textContent==='Use instant Move');if(!button)throw Error('Reopened captured movement has no instant conversion control');button.click();await new Promise(r=>setTimeout(r,100));
 if(!commands.length||mount.querySelector('[role=alert]'))throw Error('Instant conversion failed: '+mount.textContent);root.unmount();mount.remove();return commands;
}
