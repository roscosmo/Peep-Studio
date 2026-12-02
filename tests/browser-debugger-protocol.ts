import {PreviewHost,type Preview} from '../browser/src/preview';
import type {BrowserRuntime} from '../browser/src/runtime';

// Transport failure/receipt checks complement the real worker fixture. They do
// not claim audible or firmware qualification.
export async function debuggerProtocolCheck(){
 const checks:string[]=[],calls:{operation:string;params:Record<string,unknown>}[]=[];
 const check=(value:unknown,label:string)=>{if(!value)throw Error(label);checks.push(label);};
 let failStop=false,revision=4;
 const base:Preview={project_revision:1,preview_revision:2,scope_input:{generation:3},scope_audio:{pending_stop:{token:7,scopes:['menu']}},debugger:{debug_revision:revision,source_revision:1,mode:'logic',startup_complete:true,outcome:'committed',reason:'settled',next:null,executed:[],pending:null,committed:{},queued_deliveries:[],locations:[],breakpoints:[]}};
 const runtime={rpc:async(operation:string,params:Record<string,unknown>)=>{
  calls.push({operation,params});
  if(failStop&&params.command==='stop')throw Error('Stop transport failed');
  const snapshot=structuredClone(base);snapshot.debugger!.debug_revision=++revision;
  delete snapshot.scope_audio!.pending_stop;
  return snapshot;
 }} as unknown as BrowserRuntime;
 const host=new PreviewHost(runtime);host.snapshot=structuredClone(base);
 const audioHost=host as unknown as {stopAudio:()=>Promise<void>};
 const realStopAudio=audioHost.stopAudio.bind(host);let ended=false;
 audioHost.stopAudio=async()=>{throw Error('Audio has not stopped');};
 let rejected=false;try{await host.debugHost('audio_stop_complete');}catch{rejected=true;}
 check(rejected&&calls.length===0,'failed audio stop never sends a successful receipt');
 audioHost.stopAudio=async()=>{await Promise.resolve();ended=true;};
 await host.debugHost('audio_stop_complete');const receipt=calls.at(-1)!;
 check(ended&&receipt.operation==='project.preview_debug'&&receipt.params.command==='host'&&receipt.params.host_operation==='audio_stop_complete'&&(receipt.params.params as {success:boolean;audio_token:number}).success&&(receipt.params.params as {audio_token:number}).audio_token===7,'actual audio completion precedes debugger receipt');
 check(receipt.params.debug_revision===4,'host receipt uses current debugger cursor');
 host.capture('BUTTON_A',true);await host.debugHost('input_snapshot');
 check(JSON.stringify(calls.at(-1)!.params.params)===JSON.stringify({focus_generation:3,held_sources:['BUTTON_A']}),'scoped input receipt retains actual held inputs and generation');
 host.snapshot!.debugger!.next={scene_id:'main',kind:'action'};const before=calls.length;
 rejected=false;try{await host.debugHost('audio_take');}catch{rejected=true;}
 check(rejected&&calls.length===before,'host receipts never displace a pending gameplay transaction');
 failStop=true;rejected=false;try{await host.stop();}catch{rejected=true;}
 check(rejected&&host.debugging,'failed Stop retains the cursor for recovery');
 failStop=false;audioHost.stopAudio=realStopAudio;await host.stop();check(!host.snapshot,'retried Stop releases execution');
 host.snapshot=structuredClone(base);delete host.snapshot.scope_audio!.pending_stop;
 const transportStart=calls.length;await host.debugInput('BUTTON_A',true,3);
 check(calls.slice(transportStart).some(c=>c.params.host_operation==='input_snapshot')&&calls.slice(transportStart).some(c=>c.params.host_operation==='audio_take'),'settled debugger input services ownership without a console');
 host.snapshot!.scope_input!.generation=4;await host.debugInput('BUTTON_A',false,4);
 const beforeRelease=calls.length;await host.stepDebug('run');
 check(calls.length===beforeRelease&&!host.debugReleasePending,'paired release is never retagged to a new input focus');
 await host.stop();
 const beforeInvalid=calls.length;let blocked:any;
 try{await host.start({project_revision:1,execution_issues:[{code:'TERMINAL_ORDER_UNAVAILABLE',path:'scenes',message:'move requires a clear check after the last world/property/facing write or flow call'}]} as import('../browser/src/model').DocumentResult,'main');}catch(error){blocked=error;}
 check(blocked?.code==='PREVIEW_NOT_READY'&&blocked.details.issues[0].code==='TERMINAL_ORDER_UNAVAILABLE','public movement validation remains a logic readiness error');
 check(!calls.slice(beforeInvalid).some(c=>c.operation==='project.audio_audition'),'invalid logic is reported before audio preparation');
 return checks;
}
