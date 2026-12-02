import {BrowserRuntime,toBase64} from '../browser/src/runtime';
import {PreviewHost} from '../browser/src/preview';
import {audioImportCommands,pcmWave} from '../browser/src/audioAuthoring';
import {addTrigger,type DocumentResult,type Command} from '../browser/src/model';

export async function debuggerAudioCheck(){
 const runtime=new BrowserRuntime(),host=new PreviewHost(runtime),checks:string[]=[];
 const check=(value:unknown,label:string)=>{if(!value)throw Error(label);checks.push(label);};
 const original=AudioBufferSourceNode.prototype.start;let starts=0;
 AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof original>){starts++;return original.apply(this,args);};
 try{
  const hello=await runtime.initialize(),{root}=await runtime.transport('project.allocate');
  let doc=await runtime.rpc<DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
  const apply=async(commands:Command[])=>doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});
  const samples=Float32Array.from({length:800},(_,i)=>Math.sin(i*Math.PI*2*440/16000)*.1);
  await runtime.transport('file.write',{root,path:'imports/beep.wav',data_base64:toBase64(pcmWave(samples,16000))});
  await apply(audioImportCommands(doc,'beep','imports/beep.wav','Beep',hello.state_scene_audio));
  const added=addTrigger(doc.document.scenes[0],'start','BUTTON_A','press');await apply(added.commands);
  const route=doc.document.scenes[0].machine_logic.routes.find(r=>r.route_id===added.id)!;
  await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'first',nodes:[{node_id:'first',kind:'actions',actions:[{kind:'play_sfx',cue_ref:'beep'}],next:'second'},{node_id:'second',kind:'actions',actions:[{kind:'play_sfx',cue_ref:'beep'}],next:'done'},{node_id:'done',kind:'return',target_state:'start'}]}}}]);
  await host.unlock();await host.start(doc,'main','logic');await host.stepDebug('run');
  check(starts===0,'paused startup does not audition unexecuted SFX');
  await host.debug({command:'input',logical_source:'BUTTON_A',event_kind:'press',...(host.snapshot?.scope_input?{focus_generation:host.snapshot.scope_input.generation}:{})});
  await host.stepDebug('logic');
  check(starts===1&&host.snapshot?.debugger?.next?.node_id==='second'&&host.snapshot.debugger.outcome==='pending','SFX plays immediately after its action while the response is still pending');
  await host.debug({command:'inspect'});await host.debug({command:'inspect'});await host.debug({command:'breakpoints',breakpoints:[]});
  check(starts===1,'inspection and breakpoint changes never replay audition');
  await host.stepDebug('logic');check(starts===2&&host.snapshot?.debugger?.next?.node_id==='done','repeated cue plays once for each executed SFX action');
  await host.stepDebug('run');check(starts===2&&host.snapshot?.debugger?.outcome==='committed','commit suppresses both already auditioned sounds');
  for(let i=0;i<8;i++){
   await host.debug({command:'inspect'});
   await host.debug({command:'advance',elapsed_ms:250});
   await host.stepDebug('run');
  }
  check(starts===2,'idle inspection and time advancement never replay the previous SFX');
  const submit=()=>host.debug({command:'input',logical_source:'BUTTON_A',event_kind:'press',...(host.snapshot?.scope_input?{focus_generation:host.snapshot.scope_input.generation}:{})});
  await submit();await host.stepDebug('logic');check(starts===3,'a new transaction may audition the same cue again');
  await host.debug({command:'abort'});check(starts===3&&host.snapshot?.debugger?.outcome==='aborted','abort does not replay or commit the audition');
  await submit();await host.stepDebug('logic');await host.stepDebug('run');check(starts===5,'abort clears suppression before the next transaction');
  await host.stop();await host.start(doc,'main');await host.input('BUTTON_A',true,host.snapshot?.scope_input?.generation);check(starts===7,'ordinary Run still delivers both committed sounds normally');await host.stop();
  // Use a long voice so Stop cannot pass simply because the test cue ended.
  await host.start(doc,'main','logic');await host.stepDebug('run');await submit();
  const internals=host as unknown as {buffers:Map<string,AudioBuffer>;voices:Map<AudioBufferSourceNode,unknown>;audio:AudioContext};
  internals.buffers.set('beep',internals.audio.createBuffer(1,16000*10,16000));
  await host.stepDebug('logic');check(internals.voices.size>0,'long pending audition is active before Stop');
  const rpc=runtime.rpc.bind(runtime);runtime.rpc=(async(operation:string,params:Record<string,unknown>)=>{if(operation==='project.preview_debug'&&params.command==='stop')throw Error('Injected Stop failure');return rpc(operation,params);}) as typeof runtime.rpc;
  let failed=false;try{await host.stop();}catch{failed=true;}
  check(failed&&host.debugging&&internals.voices.size===0,'failed backend Stop still silences every local voice');
  const beforeLate=starts;await host.stepDebug('run');check(starts===beforeLate,'late debugger execution cannot play after failed Stop');
  runtime.rpc=rpc;await host.stop();
  await host.start(doc,'main','logic');await host.stepDebug('run');await submit();
  host.silence();const beforeHide=starts;await host.stepDebug('run');check(starts===beforeHide,'page teardown blocks pending action audio');await host.stop();
  let resetReached!:()=>void,releaseReset!:()=>void;
  const reached=new Promise<void>(resolve=>resetReached=resolve),release=new Promise<void>(resolve=>releaseReset=resolve);
  runtime.rpc=(async(operation:string,params:Record<string,unknown>)=>{const result=await rpc(operation,params);if(operation==='project.preview_reset'){resetReached();await release;}return result;}) as typeof runtime.rpc;
  const starting=host.start(doc,'main','logic');await reached;host.silence();releaseReset();await starting;
  runtime.rpc=rpc;await host.stepDebug('run');await submit();const beforeDelayed=starts;await host.stepDebug('run');
  check(starts===beforeDelayed,'delayed startup cannot re-enable audio after local cancellation');await host.stop();
  const source=JSON.stringify(doc.document),saved=await runtime.rpc('project.save',{project_revision:doc.project_revision});check(JSON.stringify(saved.document)===source,'audition leaves project source unchanged');
  return {checks,starts};
 }finally{await host.stop();runtime.close();AudioBufferSourceNode.prototype.start=original;}
}
