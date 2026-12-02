import type {BrowserRuntime} from '../browser/src/runtime';
import type {DocumentResult} from '../browser/src/model';
import pin from '../browser/runtime-release.json';
import {PreviewHost,type Preview} from '../browser/src/preview';

/** Opt-in evidence capture for the API159 calendar rejection reported to OS. */
export async function captureCalendarRejection(runtime:BrowserRuntime,document:DocumentResult){
 const scene=document.document.scenes[0],graph=structuredClone(scene.machine_logic);
 graph.timer_receivers.rtc_wait='main';
 graph.routes.push({...structuredClone(graph.routes.find(r=>r.route_id==='on_timer')!),route_id:'on_rtc',event_ref:'rtc_wait'});
 const params={project_revision:document.project_revision,commands:[
  {kind:'event_binding.add',scene_id:'main',event_binding:{binding_id:'rtc_wait',event_type:'time.local_schedule',configuration:{mode:'daily',time_of_day_seconds:43201}}},
  {kind:'scene.machines.set',scene_id:'main',machine_logic:graph},
 ]};
 // Observe the actual public transport envelope; do not reconstruct error fields
 // from PublicError.toString(), which drops envelope metadata.
 const worker=(runtime as unknown as {worker:Worker}).worker,post=worker.postMessage;
 let request:unknown,response:unknown,workerId:number|undefined;
 worker.postMessage=((message:{id:number;kind:string;request?:{operation?:string}})=>{
  if(message.kind==='rpc'&&message.request?.operation==='project.apply_commands'){workerId=message.id;request=structuredClone(message.request);}
  post.call(worker,message);
 }) as Worker['postMessage'];
 const onmessage=worker.onmessage;
 worker.onmessage=function(event){
  if(event.data.id===workerId)response=structuredClone(event.data);
  onmessage?.call(this,event);
 };
 let rejected=false,updated:DocumentResult|undefined;
 try{updated=await runtime.rpc<DocumentResult>('project.apply_commands',params);}catch{rejected=true;}
 finally{worker.postMessage=post;worker.onmessage=onmessage;}
 if(rejected&&pin.api>=165)throw Error('API165 still rejects the original calendar request: '+JSON.stringify(response));
 if(!request||!response)throw Error('Calendar request/response capture was incomplete.');
 const checks:string[]=[],clockEvidence:unknown[]=[];
 if(updated){
  const host=new PreviewHost(runtime);
  try{
   await host.start(updated,'main');
   await host.pauseForDebug();await host.setLocalTime('2026-11-30T12:00:00');
   clockEvidence.push({local_time:host.snapshot!.local_time,committed:host.snapshot!.debugger!.committed.local_ms});
   await host.pauseNext();await host.advanceDebugWait(999);
   if(host.snapshot!.debugger!.next)throw Error('Calendar stopped before its deadline');
   await host.advanceDebugWait(1);
   clockEvidence.push({local_time:host.snapshot!.local_time,committed:host.snapshot!.debugger!.committed.local_ms,pending:host.snapshot!.debugger!.pending?.local_ms});
   if(host.snapshot!.debugger!.next?.kind!=='timer')throw Error('Calendar did not pause at timer checkpoint: '+JSON.stringify(host.snapshot!.debugger));
   checks.push('Calendar Pause next stops at the daily deadline before executing its response');
   const revision=host.snapshot!.debugger!.debug_revision;
   let refused=false;try{await host.setLocalTime(null);}catch{refused=true;}
   if(!refused||host.snapshot!.debugger!.debug_revision!==revision)throw Error('Clock editing altered a pending response');
   checks.push('Clock editing refuses a pending response without changing its cursor');
   await host.advanceDebugWait(10000);
   if(host.snapshot!.debugger!.debug_revision!==revision)throw Error('Calendar inspection advanced time');
   await host.play();await host.pauseForDebug();
   if((host.snapshot!.debugger!.committed.package_variables as Record<string,number>).audit_count!==1)throw Error('Calendar response did not execute once');
   checks.push('Calendar inspection freezes time; Play executes the retained response once');
   await host.setLocalTime('2026-12-01T12:00:02');
   await host.play();await host.advance(1);await host.pauseForDebug();
   if((host.snapshot!.debugger!.committed.package_variables as Record<string,number>).audit_count!==1)throw Error('Setting across a deadline replayed it');
   await host.setLocalTime(null);
   if(host.snapshot!.local_time?.valid!==false)throw Error('Clock unavailable did not reach runtime');
   checks.push('Clock edits skip crossed deadlines and unavailable time reaches the runtime');
   const startupClockRequest={project_revision:updated.project_revision,scene_id:'main',scope_host:{version:1},debug_mode:'logic',local_time:'2031-04-05T07:59:00'};
   await host.stop();
   try{const result=await runtime.rpc<Preview>('project.preview_reset',startupClockRequest);host.snapshot=result;clockEvidence.push({startupClockRequest,result:{local_time:result.local_time,debugger:result.debugger?.committed}});}catch(error){clockEvidence.push({startupClockRequest,error:String(error),details:(error as {details?:unknown}).details});}
  }finally{await host.stop();}
 }
 return {capture:'Fresh reproduction of the original semantic request; transport request ID is new.',rejected,checks,clockEvidence,runtime:pin,request,worker_response:response,scene_before_request:scene,project_before_request:document.document.project};
}
