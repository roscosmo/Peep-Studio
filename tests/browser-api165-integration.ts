import {BrowserRuntime} from '../browser/src/runtime';
import {PreviewHost} from '../browser/src/preview';
import {reorderArtwork} from '../browser/src/sceneLayers';
import {addTrigger,type DocumentResult} from '../browser/src/model';

export async function api165Integration(){
 const runtime=new BrowserRuntime(),host=new PreviewHost(runtime),checks:string[]=[];
 const check=(value:unknown,message:string)=>{if(!value)throw Error(message);checks.push(message);};
 try{
  const hello=await runtime.initialize();check(hello.service_api_version===168,'Loaded API168 worker');
  const {root}=await runtime.transport<{root:string}>('project.allocate');
  let doc=await runtime.rpc<DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const apply=async(commands:unknown[])=>doc=await runtime.rpc<DocumentResult>('project.apply_commands',{project_revision:doc.project_revision,commands});
  await apply([{kind:'scene.set_joystick_policy',scene_id:'main',joystick_policy:'eight_way'}]);
  const diagonal=addTrigger(doc.document.scenes[0],'start','JOY_UP_RIGHT','press');await apply(diagonal.commands);
  const diagonalSource=JSON.stringify(doc.document.scenes[0].input_actions);
  await apply([{kind:'scene.set_joystick_policy',scene_id:'main',joystick_policy:'four_way'}]);
  check(JSON.stringify(doc.document.scenes[0].input_actions)===diagonalSource,'Four-way preserves authored diagonal bindings');
  doc=await runtime.rpc<DocumentResult>('project.undo',{project_revision:doc.project_revision});
  check(doc.document.scenes[0].joystick_policy==='eight_way','Direction policy supports Undo');
  doc=await runtime.rpc<DocumentResult>('project.undo',{project_revision:doc.project_revision});
  check(!doc.document.scenes[0].input_actions.some(i=>i.logical_source==='JOY_UP_RIGHT'),'Undo diagonal creation restores original bindings');
  await apply([{kind:'object.add',scene_id:'main',object:{object_id:'front',kind:'filled_rect',width:8,height:8,z_order:10,layer:'SCENE',defaults:{x:0,y:0,visible:true}}},{kind:'object.add',scene_id:'main',object:{object_id:'back',kind:'filled_rect',width:8,height:8,z_order:0,layer:'SCENE',defaults:{x:1,y:1,visible:true}}}]);
  const added=addTrigger(doc.document.scenes[0],'start','BUTTON_A','press');await apply(added.commands);
  const route=doc.document.scenes[0].machine_logic.routes.find(r=>r.route_id===added.id)!;
  await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'end',nodes:[{node_id:'end',kind:'return',target_state:'start'}]}}}]);
  await host.start(doc,'main');await host.advance(123);
  const before=structuredClone(host.snapshot),source=structuredClone(doc.document.scenes[0]);
  const commands=reorderArtwork(source,'back','front').flat();
  check(commands.length>0&&commands.every(c=>c.kind==='object.set_z_order'),'Layers use native z-order edits');
  doc=await host.applyVisualEdit('project.apply_commands',{project_revision:doc.project_revision,commands});
  check(doc.preview_update!=='restart_required'&&!!host.snapshot,'Z-order keeps the live preview');
  check(JSON.stringify(host.snapshot?.machines)===JSON.stringify(before?.machines),'Z-order preserves machine state');
  await host.pauseForDebug();check(host.snapshot!.debugger!.committed.elapsed_ms===123,'Z-order preserves elapsed game time');await host.stop();
  doc=await runtime.rpc<DocumentResult>('project.undo',{project_revision:doc.project_revision});
  check(JSON.stringify(doc.document.scenes[0])===JSON.stringify(source),'Z-order Undo restores exact source');
  doc=await runtime.rpc<DocumentResult>('project.redo',{project_revision:doc.project_revision});
  let reserved=false;try{await apply([{kind:'input_action.add',scene_id:'main',input_action:{action_id:'reserved',logical_source:'BUTTON_START',event_kind:'press'}}]);}catch(error){reserved=String(error).includes('INPUT_SOURCE_SYSTEM_RESERVED');}
  check(reserved,'New START gameplay binding is explicitly rejected');
  const build=await runtime.rpc('project.build_package',{project_revision:doc.project_revision});
  check(!!build,'Ordinary non-map response builds');
  const binding=doc.document.scenes[0].input_actions.find(input=>input.action_id===route.event_ref)!;
  const originalRoute=JSON.stringify(doc.document.scenes[0].machine_logic.routes);
  await apply([{kind:'input_action.update',scene_id:'main',input_action:{...binding,logical_source:'BUTTON_B'}}]);
  check(JSON.stringify(doc.document.scenes[0].machine_logic.routes)===originalRoute,'Explicit input update used by START repair preserves all response wiring');
  doc=await runtime.rpc<DocumentResult>('project.undo',{project_revision:doc.project_revision});
  check(doc.document.scenes[0].input_actions.find(input=>input.action_id===binding.action_id)?.logical_source===binding.logical_source,'Undo restores the original binding');
  doc=await runtime.rpc<DocumentResult>('project.redo',{project_revision:doc.project_revision});
  await runtime.rpc('project.save',{project_revision:doc.project_revision});const archive=await runtime.transport<{data_base64:string}>('project.export',{root});
  const fresh=new BrowserRuntime();try{await fresh.initialize();const imported=await fresh.transport<{root:string}>('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc<DocumentResult>('project.load',{path:imported.root});check(JSON.stringify(reopened.document.scenes)===JSON.stringify(doc.document.scenes),'Native stacking and ordinary response survive fresh-worker Save/reopen');await fresh.rpc('project.build_package',{project_revision:reopened.project_revision});checks.push('Reopened non-map response builds');}finally{fresh.close();}
  return {checks,hello};
 }finally{await host.stop();runtime.close();}
}
