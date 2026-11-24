import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ReactFlowProvider} from '@xyflow/react';
import {LogicCanvas,type Selection} from '../browser/src/LogicCanvas';
import {BehaviorInspector} from '../browser/src/BehaviorInspector';
import {behaviorDocument,behaviorKey,behaviors,behaviorSelection} from '../browser/src/behaviorAuthoring';
import {emptyLayout} from '../browser/src/layout';
import type {DocumentResult} from '../browser/src/model';
export async function behaviorCanvasCheck(input:DocumentResult){
 const layout=emptyLayout();const doc=behaviorDocument(input),scene=doc.document.scenes[0],bid=behaviors(scene).behaviors[0].behavior_id;
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;display:grid;grid-template-columns:1000px 300px;background:#eef4ef';document.body.append(host);
 const root=createRoot(host);const selections:Selection[]=[];
 function Fixture(){const [selection,choose]=useState<Selection>({kind:'machine',id:behaviorKey(bid,'self')}),[trigger,setTrigger]=useState<string|null>(null);const select=(s:Selection)=>{selections.push(s);choose(s);};return <><div style={{height:740}}><ReactFlowProvider><LogicCanvas document={doc} scene={scene} selection={selection} tool="select" preview={null} paused={false} setTool={()=>{}} select={select} addTrigger={id=>{select({kind:'state',id});setTrigger(id);}} apply={()=>{}} addAction={()=>{}} layout={layout} move={()=>{}} resize={()=>{}} positionWire={()=>{}} positionActions={()=>{}} pinEntry={()=>{}} busy={false} focusConnection={null}/></ReactFlowProvider></div><aside className="inspector">{behaviorSelection(scene,selection.id)&&<BehaviorInspector scene={scene} selection={selection} triggerState={trigger} busy={false} edit={()=>{}} select={select} addTrigger={()=>setTrigger(selection.id)} closeTrigger={()=>setTrigger(null)}/>}</aside></>;}
 const waitFor=async(check:()=>boolean,message:string)=>{const deadline=performance.now()+5000;while(!check()){if(performance.now()>deadline)throw Error(message);await new Promise(r=>setTimeout(r,40));}};
 root.render(<Fixture/>);
 try{
  await waitFor(()=>!!host.querySelector('.behavior-check'),'Missing decision on canvas');
  host.querySelector<HTMLButtonElement>('.behavior-check')!.click();
  await waitFor(()=>selections.at(-1)?.kind==='route'&&!!host.querySelector('.behavior-properties')?.textContent?.includes('Move to checked cell'),'Decision selection did not open response inspector');
  const rendered=()=>({decisions:host.querySelectorAll('.react-flow__node-behaviorDecision').length,outputs:host.querySelectorAll('.react-flow__node-behaviorDecision .source').length,branches:host.querySelectorAll('.react-flow__edge').length});
  try{await waitFor(()=>{const r=rendered();return r.decisions>=2&&r.outputs===r.decisions*2&&r.branches>=4;},'Decision alternatives did not finish rendering');}
  catch(error){throw Error(`${(error as Error).message}: ${JSON.stringify(rendered())}`);}
  const {outputs,branches}=rendered();return {outputs,branches,selection:selections.at(-1)};
 }finally{root.unmount();host.remove();}
}

export async function ordinaryFlowCanvasCheck(input:DocumentResult,alias:string){
 const doc=behaviorDocument(input),scene=doc.document.scenes[0],layout=emptyLayout();
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;width:1200px;height:800px;display:flex';document.body.append(host);
 const root=createRoot(host),noop=()=>{};
 root.render(<ReactFlowProvider><LogicCanvas document={doc} scene={scene} selection={{kind:'flow',id:alias}} tool="select" preview={null} paused={false} setTool={noop} select={noop} addTrigger={noop} apply={noop} addAction={noop} layout={layout} move={noop} resize={noop} positionWire={noop} positionActions={noop} pinEntry={noop} busy={false} focusConnection={null}/></ReactFlowProvider>);
 try{
  await new Promise(r=>setTimeout(r,500));
  const card=host.querySelector(`[data-id="f:${alias}"]`);
  const socket=card?.querySelector<HTMLElement>('[data-handleid="blocked"]');
  if(!socket||socket.getBoundingClientRect().width===0)throw Error('Blocked output socket is missing or invisible: '+alias+' card='+!!card);
  if(!card?.querySelector('[data-handleid="out"]'))throw Error('Existing Pass output disappeared');
  if(!host.querySelector('.react-flow__edge[data-id^="blocked:"]'))throw Error('Connected Blocked branch is not drawn');
  return {blockedSocket:true,passSocket:true,blockedWire:true};
 }finally{root.unmount();host.remove();}
}
