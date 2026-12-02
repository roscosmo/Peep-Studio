import {placeFlow,attachFlow} from '../browser/src/flowAuthoring';
import {saveArchive} from '../browser/src/projectArchive';
import {emptyLayout} from '../browser/src/layout';
export {api166Input} from './browser-api166-input';
import {ReactFlowProvider} from '@xyflow/react';
import {StateCard} from '../browser/src/StateCard';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {EmulatorDock} from '../browser/src/EmulatorDock';
import {SceneProperties} from '../browser/src/SceneProperties';
import {BrowserRuntime} from '../browser/src/runtime';
import {addTrigger,type DocumentResult} from '../browser/src/model';
import {controllerRoutes,rowRoutes,cardHeight,outputPoint} from '../browser/src/stateConnections';
import {inputSources,setDirectionPolicy} from '../browser/src/inputPolicy';
export async function checkInputs(){
 const runtime=new BrowserRuntime(),checks:string[]=[];
 const check=(value:unknown,label:string)=>{if(!value)throw Error(label);checks.push(label);};
 await runtime.initialize();const {root}=await runtime.transport<{root:string}>('project.allocate');
 let doc=await runtime.rpc<DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const scene=()=>doc.document.scenes[0];
 const apply=async(commands:unknown[])=>doc=await runtime.rpc<DocumentResult>('project.apply_commands',{project_revision:doc.project_revision,commands});
 check(inputSources(scene()).length===8,'New Scene offers four directions and four buttons');
 await apply([setDirectionPolicy(scene(),'eight_way')]);
 const added=addTrigger(scene(),'start','JOY_UP_RIGHT','press');await apply(added.commands);
 const route=scene().machine_logic.routes.find(r=>r.route_id===added.id)!;
 await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:'start'}]}}}]);
 check(controllerRoutes([],['BUTTON_A:press'],true).filter(r=>r.source.startsWith('JOY_')).length===8,'Eight-way exposes diagonal triggers');
 check(controllerRoutes([],['JOY_UP_RIGHT:press'],false).every(r=>r.source!=='JOY_UP_RIGHT'),'Four-way hides uncreated diagonal choices');
 await runtime.rpc('project.build_package',{project_revision:doc.project_revision});checks.push('Eight-way diagonal response builds');
 await runtime.rpc('project.save',{project_revision:doc.project_revision});
 const archive=await runtime.transport<{data_base64:string}>('project.export',{root});
 const fresh=new BrowserRuntime();await fresh.initialize();const imported=await fresh.transport<{root:string}>('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc<DocumentResult>('project.load',{path:imported.root});
 check(reopened.document.scenes[0].joystick_policy==='eight_way'&&reopened.document.scenes[0].input_actions.some(i=>i.logical_source==='JOY_UP_RIGHT'),'Policy and diagonal binding survive fresh-worker reopen');fresh.close();
 const before=JSON.stringify(scene().machine_logic);await apply([setDirectionPolicy(scene(),'four_way')]);check(JSON.stringify(scene().machine_logic)===before,'Switching to four-way preserves exact response wiring');
 await apply([setDirectionPolicy(scene(),'eight_way')]);
 const container=document.createElement('div');container.style.cssText='width:340px;background:white;color:black;padding:12px';document.body.replaceChildren(container);const mounted=createRoot(container),inputs:unknown[]=[];
 const render=(document:DocumentResult,previewScene?:string)=>flushSync(()=>mounted.render(<><EmulatorDock document={document} sceneId="main" preview={previewScene?{scene:{scene_id:previewScene}} as any:null} status={{mode:'paused',reason:''}} running={false} busy={false} canRun={true} run={()=>{}} pause={()=>{}} pauseNext={()=>{}} pauseNextArmed={false} stop={()=>{}} hide={()=>{}} input={(source,down)=>inputs.push([source,down])} held={()=>true} releaseInputs={()=>{}} debugInputReady={true}/><SceneProperties scene={document.document.scenes[0]} doc={document} busy={false} edit={()=>{}} attachMap={()=>{}} selectStart={()=>{}} selectExit={()=>{}}/></>));
 render(doc);
 check(document.querySelectorAll('.device-directions button').length===8,'Mounted emulator shows eight direction buttons');
 check(!document.querySelector('[aria-label="Button START"]'),'Mounted emulator removes START');
 const diagonal=document.querySelector('[aria-label="Joystick up_right"]')!;
 diagonal.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));diagonal.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',bubbles:true}));
 check(JSON.stringify(inputs)===JSON.stringify([['JOY_UP_RIGHT',true],['JOY_UP_RIGHT',false]]),'Paused emulator sends diagonal press and release through existing input handlers');
 const four=structuredClone(doc);four.document.scenes[0].joystick_policy='four_way';render(four);
 check(document.querySelectorAll('.device-directions button').length===4,'Four-way hides emulator diagonals');
 check(document.body.textContent?.includes('Existing diagonal responses are preserved'),'Inspector explains retained diagonal responses');
 const mixed=structuredClone(doc);mixed.document.scenes.push({...structuredClone(scene()),scene_id:'other',joystick_policy:'four_way'});render(mixed,'other');
 check(document.querySelectorAll('.device-directions button').length===4,'Emulator follows running Scene instead of selected Scene');
 const routes=controllerRoutes([],['BUTTON_A:press'],true);
 check(rowRoutes(routes).length===0&&cardHeight(routes)===250,'Diagonal triggers use the compact controller instead of event rows');
 const ports=routes.map(r=>outputPoint(r.id,routes,{x:0,y:0,width:300,height:250}));
 check(new Set(ports.map(p=>p.x+':'+p.y)).size===ports.length,'All directional and button sockets remain distinct');
 flushSync(()=>mounted.render(<ReactFlowProvider><StateCard id="input-state" data={{label:'Idle',routes,editable:true,add:()=>{},selectRoute:()=>{}}}/></ReactFlowProvider>));
 check(document.querySelectorAll('.peep-input.direction').length===8&&!document.querySelector('.peep-trigger'),'Mounted State groups all eight directions with the other buttons');
 const lightStroke=getComputedStyle(document.querySelector('.peep-stems path')!).stroke;
 document.documentElement.dataset.theme='dark';
 const darkStroke=getComputedStyle(document.querySelector('.peep-stems path')!).stroke;
 check(lightStroke!==darkStroke&&darkStroke===getComputedStyle(document.querySelector('.peep-state')!).color,'Connector contrast follows the State text colour in both themes');
 runtime.close();return checks;
}


export async function wiredLayerArchive(){
 const runtime=new BrowserRuntime();await runtime.initialize();
 try{
 const {root}=await runtime.transport<{root:string}>('project.allocate');
 let doc=await runtime.rpc<DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const scene=()=>doc.document.scenes[0];
 const apply=async(commands:unknown[])=>doc=await runtime.rpc<DocumentResult>('project.apply_commands',{project_revision:doc.project_revision,commands});
 const trigger=addTrigger(scene(),'start','BUTTON_A','short_press');await apply(trigger.commands);
 const route=scene().machine_logic.routes.find(r=>r.route_id===trigger.id)!;
 await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:'start'}]}}}]);
 const flow=placeFlow(doc,scene());await apply(flow.commands);await apply(attachFlow(scene(),flow.id,flow.definition,trigger.id));
 await runtime.rpc('project.save',{project_revision:doc.project_revision});
 const archive=await runtime.transport<{data_base64:string}>('project.export',{root});
 const layout=emptyLayout();layout.logicLayers={main:{layers:[{id:'base',name:'Main'},{id:'layer_1',name:'Alternate'}],routes:{}}};
 layout.scenes.main={machines:{main:{x:0,y:0}},states:{start:{x:80,y:100}},flows:{[flow.id]:{x:500,y:100}}};
 return Array.from(saveArchive(Uint8Array.from(atob(archive.data_base64),c=>c.charCodeAt(0)),layout));
 }finally{runtime.close();}
}
