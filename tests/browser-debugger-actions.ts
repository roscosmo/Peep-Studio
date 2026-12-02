import {captureCalendarRejection} from './browser-calendar-rejection-evidence';
import {debuggerClockCheck} from './browser-debugger-clock';
import {debugVisualObjects,paintDebugVisual} from '../browser/src/debugVisual';
import {debugActionFeedback} from '../browser/src/debugPresentation';
import {actionCatalog} from '../browser/src/flowActions';
import {setTargetAuthoring,targetActionAllowed} from '../browser/src/targetCapabilities';
import {saveArchive} from '../browser/src/projectArchive';
import {emptyLayout} from '../browser/src/layout';
import {BrowserRuntime,fromBase64,toBase64} from '../browser/src/runtime';
import {PreviewHost} from '../browser/src/preview';
import {type DocumentResult,type Command,addTrigger} from '../browser/src/model';

export async function debuggerActionsCheck(archive:string,captureCalendar=false){
 const r=new BrowserRuntime(),h=new PreviewHost(r),checks:string[]=[],check=(v:unknown,label:string)=>{if(!v)throw Error(label);checks.push(label);};let effectArchive='';
 try{
  const hello=await r.initialize();setTargetAuthoring(hello.target_authoring);
  const {root}=await r.transport('project.import',{data_base64:archive});let d=await r.rpc<DocumentResult>('project.load',{path:root});
  const scene=()=>d.document.scenes[0],apply=async(commands:Command[])=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
  const object=scene().objects.find(o=>o.defaults.x===100)!.object_id;
  await apply([{kind:'animation.upsert',animation:{animation_id:'test_clip',display_name:'Test clip',frame_refs:['sheet.frame_2','sheet.frame_1'],frame_duration_ms:[100,100],loop_policy:'once'}},{kind:'package_variable.add',variable:{variable_id:'audit_count',value_type:'int32',initial:0,minimum:0,maximum:100}}]);
  const trigger=addTrigger(scene(),'start','BUTTON_L','press');await apply(trigger.commands);
  const actions=[
   {kind:'object.set_visibility',object_ref:object,visible:false},{kind:'object.set_visibility',object_ref:object,visible:true},
   {kind:'object.set_frame',object_ref:object,frame_ref:'sheet.frame_2'},{kind:'object.clear_frame',object_ref:object},
   {kind:'object.set_inversion',object_ref:object,mode:'inverted'},{kind:'object.set_inversion',object_ref:object,mode:'toggle'},
   {kind:'object.play_clip',object_ref:object,animation_ref:'test_clip',end_policy:'hold_last'},{kind:'object.cancel_clip',object_ref:object},
   {kind:'object.play_effect',object_ref:object,effect:'invert',duration_ms:200,step_ms:50},
   {kind:'object.play_effect',object_ref:object,effect:'shake',duration_ms:200,step_ms:50,amplitude:2},
   {kind:'scene.set_inversion',mode:'inverted'},{kind:'scene.set_inversion',mode:'normal'},
   {kind:'set_variable',variable_scope:'package',variable_ref:'audit_count',operation:'add',value:3},
   {kind:'world.add',reference_ref:'player.x',value:16},{kind:'request_render'},
   {kind:'presentation.start',group_ref:'test_group'},
   {kind:'world.set',reference_ref:'player.x',value:64},{kind:'world.copy',reference_ref:'player.x',source_ref:'player.y'},
   {kind:'world.subtract',reference_ref:'player.x',source_ref:'player.y'},{kind:'world.min',reference_ref:'player.x',value:16},{kind:'world.max',reference_ref:'player.x',value:64},
   {kind:'start_timer',timer_ref:'audit_timer'},{kind:'restart_timer',timer_ref:'audit_timer'},{kind:'cancel_timer',timer_ref:'audit_timer'},
   {kind:'send_event',machine_ref:'main',event_ref:'presented'},
  ];
  const graph=structuredClone(scene().machine_logic),owner=graph.machines[0];owner.object_writes=[{object_ref:object,properties:['x','y','visible','visual_ref','inverted']}];owner.effect_writes=[object];owner.scene_writes=['inversion'];owner.variable_writes=[{scope:'package',variable_ref:'audit_count'}];
  owner.object_writes.push({object_ref:'object_1',properties:['visible','visual_ref']});
  graph.events.push({event_id:'presented',display_name:'Presented'});
  graph.routes.push({route_id:'on_presented',machine_ref:'main',event_ref:'presented',from_states:['start'],response:{root:'stay',nodes:[{node_id:'stay',kind:'return',target_state:'start'}]}});
  graph.timer_receivers.audit_timer='main';
  graph.presentation_groups={version:1,groups:[{group_id:'test_group',owner_ref:'main',entity_ref:'player',facing_ref:'facing_1',members:[{member_id:'body',object_ref:'object_1',animation_ref:'test_clip',attachment:{forward:1,right:0,anchor_x:0,anchor_y:0},temporary_visible:true}],completion:{machine_ref:'main',event_ref:'presented'}}]};
  for(let batch=0;batch<actions.length;batch+=6){const selected=actions.slice(batch,batch+6);
   graph.routes.find(v=>v.route_id===trigger.id)!.response={root:'actions',nodes:[...selected.map((a,i)=>({node_id:i?'action_'+i:'actions',kind:'actions',actions:[a],next:i===selected.length-1?'done':'action_'+(i+1)})),{node_id:'done',kind:'return',target_state:'start'}]};await apply([...(batch===0?[{kind:'event_binding.add',scene_id:'main',event_binding:{binding_id:'audit_timer',event_type:'time.scene_elapsed',configuration:{delay_ms:500,start_policy:'action'}}}]:[]),{kind:'scene.machines.set',scene_id:'main',machine_logic:graph}]);
   if(d.execution_issues?.length)throw Error(JSON.stringify(d.execution_issues));
   await h.start(d,'main','logic');await h.stepDebug('run');await h.debugInput('BUTTON_L',true,undefined);
   const beforeSource=JSON.stringify(d.document);
   for(let i=0;i<selected.length;i++){
    await h.stepDebug('logic');const a=selected[i],snapshot=h.snapshot!,visual=debugVisualObjects(d,snapshot),v=visual?.objects.get(object),index=snapshot.debugger!.executed.length-1;
    check(snapshot.debugger!.outcome==='pending','action remains pending: '+a.kind);
    check(!!debugActionFeedback(d,snapshot),'action feedback: '+a.kind);
    if(a.kind==='object.set_visibility')check(v?.visible===a.visible,'visibility changes at action');
    if(a.kind==='object.set_frame')check(v?.static_frame_ref==='sheet.frame_2','sprite changes at action');
    if(a.kind==='object.clear_frame')check(v?.static_frame_ref==null&&v?.visual_ref==='sheet.frame_1','sprite restores at action');
    if(a.kind==='object.set_inversion')check(v?.inverted===(a.mode==='inverted'),'object inversion applies at action');
    if(a.kind==='object.play_clip'){
     check(v?.static_frame_ref==='sheet.frame_2','clip first frame appears at action');checks.push(...await debuggerClockCheck(d,snapshot));
     check(debugVisualObjects(d,snapshot,new Map([[index,150]]))?.objects.get(object)?.static_frame_ref==='sheet.frame_1','clip advances on presentation clock');
     check(debugVisualObjects(d,snapshot,new Map([[index,250]]))?.objects.get(object)?.static_frame_ref==='sheet.frame_1','clip holds final frame');
    }
    if(a.kind==='object.cancel_clip')check(v?.static_frame_ref==null&&v?.visual_ref==='sheet.frame_1','cancel clip restores underlying artwork at action');
    if(a.kind==='object.play_effect'){
     check(a.effect==='invert'?v?.inverted===true:v?.x===102,'effect starts at action: '+a.effect);
     const finished=debugVisualObjects(d,snapshot,new Map(snapshot.debugger!.executed.map((_,n)=>[n,300])))?.objects.get(object);
     check(finished?.x===100&&!finished?.inverted,'effect finishes without advancing gameplay: '+a.effect);
    }
    if(a.kind==='scene.set_inversion')check(visual?.sceneInverted===(a.mode==='inverted'),'Scene inversion applies at action');
    if(a.kind==='set_variable')check(debugActionFeedback(d,snapshot)==='audit_count = 3','variable feedback uses actual pending value');
    if(a.kind.startsWith('world.')){const write=snapshot.debugger!.executed.at(-1)!.spatial_write as {after:{value:number}[]};check(debugVisualObjects(d,snapshot,new Map(snapshot.debugger!.executed.map((_,n)=>[n,1000])))?.objects.get('object_1')?.x===write.after[0].value,'world result visible: '+a.kind);}
    if(a.kind==='presentation.start'){
     check(visual?.objects.get('object_1')?.x===32&&visual.objects.get('object_1')?.static_frame_ref==='sheet.frame_2','coordinated presentation captures pending actor origin and facing');
     check(debugVisualObjects(d,snapshot,new Map([[index,250]]))?.objects.get('object_1')?.x===48,'coordinated presentation restores after its finite audition');
    }
    const unchanged=JSON.stringify(visual);await h.debug({command:'inspect'});check(JSON.stringify(debugVisualObjects(d,h.snapshot!))===unchanged,'inspection preserves action preview: '+a.kind);
   }
   await h.debug({command:'abort'});check(!debugVisualObjects(d,h.snapshot!),'abort clears action batch');check(JSON.stringify(d.document)===beforeSource,'action audition leaves source unchanged');await h.stop();
   if(batch===6){await r.rpc('project.save',{project_revision:d.project_revision});const exported=await r.transport('project.export',{root});effectArchive=toBase64(saveArchive(fromBase64(exported.data_base64),emptyLayout()));}

  }
  graph.routes.find(v=>v.route_id===trigger.id)!.response={root:'arm',nodes:[{node_id:'arm',kind:'actions',actions:[{kind:'start_timer',timer_ref:'audit_timer'}],next:'done'},{node_id:'done',kind:'return',target_state:'start'}]};
  graph.routes.push({route_id:'on_timer',machine_ref:'main',event_ref:'audit_timer',from_states:['start'],response:{root:'write',nodes:[{node_id:'write',kind:'actions',actions:[{kind:'set_variable',variable_scope:'package',variable_ref:'audit_count',operation:'add',value:1}],next:'done'},{node_id:'done',kind:'return',target_state:'start'}]}});
  await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:graph}]);await h.start(d,'main','logic');await h.stepDebug('run');await h.debugInput('BUTTON_L',true,undefined);await h.stepDebug('run');
  await h.stepDebug('logic');
  check(!h.snapshot!.debugger!.next&&h.snapshot!.debugger!.committed.elapsed_ms===0,'idle Step does not jump to a future timer');
  await h.advanceDebugWait(9000);check(h.snapshot!.debugger!.committed.elapsed_ms===0,'global Pause freezes clocks before any trigger');
  await h.pauseNext();check(h.pauseNextArmed,'Pause next explicitly arms trigger waiting');
  await h.advanceDebugWait(499);check(!h.snapshot!.debugger!.next&&h.snapshot!.debugger!.committed.elapsed_ms===499,'waiting admits only real elapsed time');
  await h.advanceDebugWait(1);
  check(h.snapshot!.debugger!.next?.kind==='timer'&&h.snapshot!.debugger!.pending?.elapsed_ms===500,'due timer pauses before its logic executes');
  check(!h.pauseNextArmed,'timer disarms Pause next when it stops');
  const cursor=h.snapshot!.debugger!.debug_revision;await h.advanceDebugWait(9000);
  check(h.snapshot!.debugger!.debug_revision===cursor,'inspection time cannot advance the pending timer');
  check((h.snapshot!.debugger!.pending?.package_variables as Record<string,number>).audit_count===0,'waiting never executes a timer response');
  await h.play();await h.pauseForDebug();
  check(h.snapshot!.debugger!.committed.elapsed_ms===500,'Play resumes at the actual elapsed deadline');
  check((h.snapshot!.debugger!.committed.package_variables as Record<string,number>).audit_count===1,'Play executes the due timer exactly once');
  await h.stop();
  await r.rpc('project.save',{project_revision:d.project_revision});const waitingExport=await r.transport('project.export',{root});const waitingArchive=toBase64(saveArchive(fromBase64(waitingExport.data_base64),emptyLayout()));
  const calendarEvidence=captureCalendar?await captureCalendarRejection(r,d):undefined;
  if(calendarEvidence)return {checks,archive:effectArchive,waitingArchive,calendarEvidence,audit:[]};
  await h.start(d,'main');await h.pauseNext();await h.pauseForDebug();const frozen=h.snapshot!.debugger!.committed.elapsed_ms;await h.advanceDebugWait(9000);check(!h.pauseNextArmed&&h.snapshot!.debugger!.committed.elapsed_ms===frozen,'global Pause cancels Pause next immediately');
  await h.pauseNext();await h.debugInput('BUTTON_R',true,h.snapshot!.scope_input?.generation);await h.debugInput('BUTTON_R',false,h.snapshot!.scope_input?.generation);check(h.pauseNextArmed&&h.debugWaiting&&h.debugInputReady,'unhandled press and release leave Pause next waiting');
  await h.debugInput('BUTTON_L',true,h.snapshot!.scope_input?.generation);check(!h.pauseNextArmed&&!!h.snapshot!.debugger!.next,'user input disarms Pause next before executing its response');
  await h.stop();const stopped=h.snapshot;await h.advanceDebugWait(5000);check(h.snapshot===stopped,'Stop prevents waiting-clock work');



  return {checks,archive:effectArchive,waitingArchive,calendarEvidence,audit:actionCatalog.map(([kind,label])=>({kind,label,admitted:['ordinary_response','shared_behavior','typed_callable_flow'].some(context=>targetActionAllowed(kind,context))}))};
 }finally{await h.stop();r.close();}
}
