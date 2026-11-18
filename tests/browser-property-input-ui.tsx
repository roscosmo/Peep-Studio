import React from 'react';
import {createRoot} from 'react-dom/client';
import {PropertyFields} from '../browser/src/PropertyFields';
import {InputArguments} from '../browser/src/InputArguments';
import {ActionInspector} from '../browser/src/VisualInspector';
import {behaviors,behaviorScene,behaviorKey,addBehaviorInput,translateBehaviorCommands} from '../browser/src/behaviorAuthoring';
import {withActionDrafts,extractActionDrafts} from '../browser/src/actionDrafts';
import {gridEntities} from '../browser/src/gridAuthoring';
import {addTrigger,connectRoute} from '../browser/src/model';
import {addMoveAction} from '../browser/src/visualAuthoring';
import {PreviewHost} from '../browser/src/preview';
export async function propertyInputUI(r:any,initial:any){
 let d=initial,layout:any={scenes:{}},pending=Promise.resolve(),error:any;
 const raw=()=>d.document.scenes[0],scene=()=>withActionDrafts(behaviorScene(raw()),layout);
 const apply=async(commands:any)=>{const x=extractActionDrafts(raw(),commands,layout);layout=x.layout;d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands:translateBehaviorCommands(raw(),x.commands)});};
 const el=document.createElement('aside');document.body.append(el);const root=createRoot(el);let mode:any;let n=0;
 const edit=(build:any)=>{pending=(async()=>{try{await apply(build(scene(),d));render();}catch(e){error=e;}})();};
 const render=()=>root.render(mode.kind==='property'?<PropertyFields key={mode.id} scene={scene()} object={gridEntities(scene()).find(e=>e.entity_id===mode.id)!} edit={edit}/>:mode.kind==='input'?<InputArguments behavior={behaviors(raw()).behaviors[0]} event={mode.event} edit={edit}/>:<ActionInspector document={d} scene={scene()} route={scene().machine_logic.routes.find(x=>x.route_id===mode.route)!} nodeId={mode.node} index={0} selectAction={()=>{}} edit={edit}/>);
 const settle=async()=>{await new Promise(r=>setTimeout(r,40));await pending;await new Promise(r=>setTimeout(r,40));if(error)throw error;};
 const button=async(text:string)=>{const b=[...el.querySelectorAll('button')].find(e=>e.textContent===text);if(!b)throw Error('Missing '+text);b.click();await settle();};
 const field=async(label:string,value:string,blur=false)=>{const l=[...el.querySelectorAll('label')].find(e=>e.childNodes[0]?.textContent?.trim()===label),input=l?.querySelector('input,select') as HTMLInputElement;if(!input)throw Error('Missing field '+label+' '+el.textContent);const proto=input.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(input,value);input.dispatchEvent(new Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}));await settle();if(blur){input.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));await settle();}};
 const instances=behaviors(raw()).instances,bid=instances[0].behavior_ref;
 try{
 for(const i of instances){mode={kind:'property',id:i.entity.owner_id};render();await settle();await button('Add property');await field('Name','Health');await field('Initial value','5');await button('Add property');}
 const state=behaviors(raw()).behaviors[0].states[0].state_id;await apply(addBehaviorInput(raw(),bid,state,'','Damage'));const def=behaviors(raw()).behaviors[0],route=def.machine_logic.routes.find(x=>(def.machine_logic.events as any[]).find(e=>e.event_id===x.event_ref)?.display_name==='Damage')!;
 mode={kind:'input',event:route.event_ref};render();await settle();await button('Add argument');await field('Name','Amount');await button('Add argument');
 const id=behaviorKey(bid,route.route_id);await apply([connectRoute(scene(),id,behaviorKey(bid,state))]);const a=addMoveAction(scene(),id);await apply(a.commands);mode={kind:'action',route:id,node:a.id};render();await settle();await field('Action','input.apply');await field('Received argument','Amount');await field('Object property','Health');await field('Operation','subtract');
 const input=addTrigger(scene(),'start','BUTTON_A','press');await apply(input.commands);await apply([connectRoute(scene(),input.id,'start')]);const send=addMoveAction(scene(),input.id);await apply(send.commands);mode={kind:'action',route:input.id,node:send.id};render();await settle();await field('Action','send_input');await field('Object',instances[0].instance_id);await field('Input',route.event_ref);
 if(!layout.scenes.main.actionDrafts[input.id+':'+send.id])throw Error('Missing Amount was not retained as a draft');
 await field('Amount','2',true);
 if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));
 const h=new PreviewHost(r);try{await h.unlock();await h.start(d,'main');await h.input('BUTTON_A',true,h.snapshot?.scope_input?.generation);const values=(h.snapshot as any).instances.map((i:any)=>i.properties.Health);if(values[0]!==3||values[1]!==5)throw Error(JSON.stringify(values));return {values,document:d};}finally{await h.stop();}
 }finally{root.unmount();el.remove();}
}
