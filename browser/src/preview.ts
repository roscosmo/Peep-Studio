import {prepareScenePreview} from './scenePreview';
import {conditionPreviewIssues} from './conditionSupport';
import {behaviors} from './behaviorAuthoring';
import {adaptMovementDebug} from './debugMovementAdapter';
import {joystickSample} from './inputPolicy';
import { BrowserRuntime, PublicError, fromBase64 } from "./runtime";
import type { DocumentResult } from "./model";
import {diagnostics,type TraceMeta} from './diagnostics';
import type {DebugCommand, DebugMode, DebugSnapshot} from './debugger';
type SoundEvent={cue_id:string;volume:number};
export type Preview = {
  local_time?:{valid:boolean;milliseconds_since_2000:number|null;suspended?:boolean};
  scene_inverted?:boolean;
  debugger?:DebugSnapshot;
  input_events?:{audio_events?:SoundEvent[]}[];
  joystick_input?:{profile:string;focus_generation:number;[key:string]:unknown};
  button_input?:{focus_generation:number};
  timer_events?:{audio_events?:SoundEvent[]}[];
  world?: {camera:{x:number;y:number}};
  objects?: {object_id:string;effective:{x:number;y:number;width:number;height:number;visible:boolean;visual_ref?:string;static_frame_ref?:string|null;inverted?:boolean;z_order?:number}}[];
  entry_events?:SoundEvent[];
  input?:{audio_events?:SoundEvent[]};
  scene?: { scene_id: string };
  project_revision: number;
  preview_revision: number;
  next_update_ms?: number;
  machines?: { machine_id: string; state_id: string }[];
  instances?: {instance_id:string;behavior_id:string;state_id:string;properties:Record<string,number|boolean>}[];
  framebuffer?: {
    width: number;
    height: number;
    row_stride_bytes: number;
    data_base64: string;
  };
  scope_input?: { generation: number };
  scope_audio?: {
    pending_stop?: { token: number; scopes: string[] };
    admission?: Record<string, boolean>;
    epochs?: Record<string, number>;
  };
  scope_menu?: { pending?: { token: number } };
  audio_commands?: {
    cue_id: string;
    audio_sequence: number;
    audio_scope: string;
    audio_epoch: number;
    volume: number;
  }[];
};
export class PreviewHost {
  private isolatedPreview:Awaited<ReturnType<typeof prepareScenePreview>>=null;
  private get previewRuntime(){return this.isolatedPreview?.runtime??this.runtime;}
  private closeIsolatedPreview(){this.isolatedPreview?.close();this.isolatedPreview=null;}
  private debugDocument:DocumentResult|null=null;
  snapshot: Preview | null = null;
  paused = false;
  pauseNextArmed = false;
  held = new Set<string>();
  private stickSequence=0;
  private stickFocus:number|undefined;
  private audio: AudioContext | null = null;
  private audioEnabled = false;
  private audioGeneration = 0;
  private buffers = new Map<string, AudioBuffer>();
  private voices = new Map<
    AudioBufferSourceNode,
    { scope: string; ended: Promise<void>; stopping?: boolean }
  >();
  private bufferBytes=0;
  private clearBuffers(){this.buffers.clear();diagnostics.adjustGauge('audio.cachedBufferBytes',-this.bufferBytes);this.bufferBytes=0;}
  private sequence = 0;
  private legacyAudioRevision = -1;
  private operationSequence = 0;
  private debugAudioCursor=0;
  private debugAuditions=new Map<string,number>();
  private debugCueVolumes=new Map<string,number>();
  private clearDebugAuditions(){this.debugAudioCursor=0;this.debugAuditions.clear();}
  private consumeDebugAudition(event:SoundEvent){
    const key=event.cue_id+':'+event.volume,count=this.debugAuditions.get(key)??0;
    if(!count)return false;
    if(count===1)this.debugAuditions.delete(key);else this.debugAuditions.set(key,count-1);
    return true;
  }
  private auditionDebugActions(){
    const evidence=this.snapshot?.debugger?.executed??[];
    if(!['pending','committed'].includes(this.snapshot?.debugger?.outcome??''))return;
    for(const step of evidence.slice(this.debugAudioCursor)){
      const action=step.action as {kind?:string;cue_ref?:string}|undefined;
      if(step.kind!=='action'||step.completion!=='completed_pending'||step.result!=='executed_pending'||action?.kind!=='play_sfx'||typeof action.cue_ref!=='string')continue;
      const volume=this.debugCueVolumes.get(action.cue_ref);
      if(volume===undefined||!this.buffers.has(action.cue_ref))continue;
      // Studio-only feedback, explicitly requested for stepping. The OS still
      // owns execution and commit; no source, pending values or receipts change.
      this.playSound({cue_id:action.cue_ref,volume},'debug-audition');
      const key=action.cue_ref+':'+volume;this.debugAuditions.set(key,(this.debugAuditions.get(key)??0)+1);
    }
    this.debugAudioCursor=evidence.length;
  }
  get debugging(){return !!this.snapshot?.debugger;}
  private debugPressed:{source:string;generation:number|undefined;physical?:boolean}|null=null;
  private debugRelease:{source:string;generation:number|undefined;physical?:boolean}|null=null;
  private pausedHeld=new Map<string,number|undefined>();
  private pausedReleases:{source:string;generation:number|undefined;physical?:boolean}[]=[];
  get debugInputReady(){return this.debugging&&!!this.snapshot?.debugger?.startup_complete&&!this.snapshot.debugger.next&&!this.debugRelease&&!this.debugPressed&&!this.pausedHeld.size&&!this.pausedReleases.length;}
  get debugReleasePending(){return !!this.debugRelease||!!this.pausedReleases.length;}
  constructor(private runtime: BrowserRuntime) {}
  unlock() {
    this.audio ??= new AudioContext();
    return this.audio.resume();
  }
  // Local cancellation must not depend on a worker reply. Also gates late
  // responses so a stopped/page-hidden preview cannot create another voice.
  silence() {
    this.pauseNextArmed=false;
    this.audioEnabled = false;
    this.audioGeneration++;
    for(const [source,voice] of this.voices){
      source.disconnect();
      if(!voice.stopping){source.stop();voice.stopping=true;}
    }
  }
  private async stopAudio(scopes?: string[]) {
    const endings: Promise<void>[] = [];
    for (const [source, voice] of this.voices)
      if (!scopes || scopes.includes(voice.scope)) {
        if (!voice.stopping) {
          source.stop();
          voice.stopping = true;
        }
        endings.push(voice.ended);
      }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all(endings),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(Error("Audio did not acknowledge stopping.")),
            3000,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  private async raw(operation: string, params: Record<string, unknown> = {}, trace:TraceMeta={}) {
    if (!this.snapshot)
      throw Error("Run the project before sending preview input.");
    this.snapshot = await this.previewRuntime.rpc<Preview>(operation, {
      project_revision: this.snapshot.project_revision,
      preview_revision: this.snapshot.preview_revision,
      ...params,
    },trace);
    if(this.debugDocument&&this.snapshot)this.snapshot=adaptMovementDebug(this.debugDocument,this.snapshot);
    this.operationSequence++;
    return this.snapshot;
  }
  private async settle(suspended = false,trace:TraceMeta={}) {
    if(this.debugging)return this.settleDebug();
    const evidence={input_events:this.snapshot?.input_events,timer_events:this.snapshot?.timer_events};
    if (!this.snapshot?.scope_input) {
      if(this.snapshot&&!suspended&&this.operationSequence!==this.legacyAudioRevision){
        this.legacyAudioRevision=this.operationSequence;
        for(const event of [...(this.snapshot.entry_events??[]),...(this.snapshot.input?.audio_events??[]),...(this.snapshot.input_events??[]).flatMap(e=>e.audio_events??[]),...(this.snapshot.timer_events??[]).flatMap(e=>e.audio_events??[])])this.playSound(event,"scene");
      }
      if(!suspended)await this.syncNeutralStick();
      if(this.snapshot)Object.assign(this.snapshot,evidence);
      return this.snapshot;
    }
    const pending = this.snapshot.scope_audio?.pending_stop;
    if (pending) {
      let success = false;
      try {
        await this.stopAudio(pending.scopes);
        success = true;
      } finally {
        await this.raw("project.preview_audio_stop_complete", {
          audio_token: pending.token,
          success,
        },trace);
      }
      if (!success) throw Error("Audio stop failed.");
    }
    if (suspended) return this.snapshot;
    await this.raw("project.preview_input_snapshot", {
      focus_generation: this.snapshot.scope_input!.generation,
      held_sources: [...this.held],
    },trace);
    const menu = this.snapshot!.scope_menu?.pending;
    if (menu)
      await this.raw("project.preview_menu_finish", {
        menu_token: menu.token,
        focus_generation: this.snapshot!.scope_input!.generation,
        held_sources: [...this.held],
      },trace);
    const taken = await this.raw("project.preview_audio_take",{},trace);
    for (const command of taken.audio_commands ?? []) {
      if (command.audio_sequence <= this.sequence) continue;
      this.sequence = command.audio_sequence;
      if (
        !taken.scope_audio?.admission?.[command.audio_scope] ||
        taken.scope_audio.epochs?.[command.audio_scope] !== command.audio_epoch
      )
        continue;
      this.playSound(command,command.audio_scope);
    }
    await this.syncNeutralStick();
    if(this.snapshot)Object.assign(this.snapshot,evidence);
    return this.snapshot;
  }
  private async settleDebug(){
    // Empty action nodes are connection plumbing, not authored operations.
    const evidence=[...(this.snapshot?.debugger?.executed??[])];
    const visited=new Set<string>();
    while(this.debugDocument&&this.snapshot?.debugger?.next){
      const debug=this.snapshot.debugger,next=debug.next!;
      if(next.kind!=='actions'||debug.reason==='breakpoint')break;
      const scene=this.debugDocument.document.scenes.find(s=>s.scene_id===next.scene_id);
      const graph=scene&&(next.behavior_id?behaviors(scene).behaviors.find(b=>b.behavior_id===next.behavior_id)?.machine_logic:scene.machine_logic);
      const node=graph?.routes.find(r=>r.route_id===next.route_id)?.response?.nodes.find(n=>n.node_id===next.node_id);
      if(node?.kind!=='actions'||!Array.isArray(node.actions)||node.actions.length||!node.next)break;
      const key=JSON.stringify(next);if(visited.has(key))break;visited.add(key);
      await this.raw('project.preview_debug',{command:'step',mode:'logic',debug_revision:debug.debug_revision});
      evidence.push(...(this.snapshot?.debugger?.executed??[]));
    }
    if(visited.size&&this.snapshot?.debugger)this.snapshot.debugger={...this.snapshot.debugger,executed:evidence};
    const snapshot=this.snapshot!;
    if(snapshot.debugger?.host_audio_stop_required || snapshot.scope_audio?.pending_stop){
      await this.stopAudio(snapshot.scope_audio?.pending_stop?.scopes);
      if(snapshot.scope_audio?.pending_stop)await this.stopAudio(['debug-audition']);
    }
    // OS effects arrive only on commit. Consume early Studio SFX auditions here
    // so their committed counterparts do not play a second time.
    if(snapshot.debugger?.outcome==='committed'&&!snapshot.debugger.next && this.operationSequence!==this.legacyAudioRevision){
      this.legacyAudioRevision=this.operationSequence;
      if(!snapshot.scope_input){
        for(const event of [...(snapshot.entry_events??[]),...(snapshot.input?.audio_events??[]),...(snapshot.input_events??[]).flatMap(e=>e.audio_events??[]),...(snapshot.timer_events??[]).flatMap(e=>e.audio_events??[])])if(!this.consumeDebugAudition(event))this.playSound(event,'scene');
      }
      for(const command of snapshot.audio_commands??[]){
        if(command.audio_sequence<=this.sequence)continue;
        this.sequence=command.audio_sequence;
        if(snapshot.scope_audio?.admission?.[command.audio_scope]&&snapshot.scope_audio.epochs?.[command.audio_scope]===command.audio_epoch&&!this.consumeDebugAudition(command))this.playSound(command,command.audio_scope);
      }
    }
    return this.snapshot;
  }
  async debug(command:DebugCommand){
    const cursor=this.snapshot?.debugger;
    if(!cursor)throw Error('Pause the preview before stepping.');
    await this.raw('project.preview_debug',{...command,debug_revision:cursor.debug_revision});
    if(['input','button_edge','joystick_sample','advance','startup','suspend','resume'].includes(command.command))this.clearDebugAuditions();
    if(['input','button_edge','joystick_sample','advance','startup','suspend','resume','step','continue'].includes(command.command))this.auditionDebugActions();
    await this.settleDebug();
    if(command.command==='abort'||['aborted','rolled_back','failed'].includes(this.snapshot!.debugger!.outcome)){
      await this.stopAudio(['debug-audition']);this.clearDebugAuditions();
      if(command.command==='abort'){this.debugRelease=null;this.debugPressed=null;}
    }
    const events={input_events:this.snapshot?.input_events,timer_events:this.snapshot?.timer_events};
    if(command.command!=='inspect'&&command.command!=='host'&&command.command!=='stop'){await this.finishDebugOwnership();await this.syncNeutralStick();}
    if(this.snapshot)Object.assign(this.snapshot,events);
    if(command.command!=='host'&&!this.snapshot?.debugger?.next)this.debugAuditions.clear();
    if(this.snapshot?.debugger?.next&&(this.snapshot.debugger.next.kind!=='time'||this.snapshot.debugger.reason==='breakpoint'))this.pauseNextArmed=false;
    return this.snapshot;
  }
  private async finishDebugOwnership(){
    if(!this.snapshot?.scope_input||this.snapshot.debugger?.next||!this.snapshot.debugger?.startup_complete)return;
    const evidence=this.snapshot.debugger;
    const complete=async(operation:string)=>{
      await this.debugHost(operation);
      if(this.snapshot?.debugger?.next){
        await this.raw('project.preview_debug',{command:'continue',debug_revision:this.snapshot.debugger.debug_revision});
        await this.settleDebug();
      }
    };
    if(this.snapshot.scope_audio?.pending_stop)await complete('audio_stop_complete');
    if(this.snapshot!.debugger?.next)return;
    await complete('input_snapshot');
    if(this.snapshot!.debugger?.next)return;
    if(this.snapshot!.scope_menu?.pending)await complete('menu_finish');
    if(this.snapshot!.debugger?.next)return;
    await complete('audio_take');
    if(!this.snapshot!.debugger?.next){
      // Keep the real gameplay evidence visible; transport receipts only update
      // ownership/cursor and committed values, never manufacture execution.
      this.snapshot!.debugger={...this.snapshot!.debugger!,executed:evidence.executed,transaction:evidence.transaction,outcome:evidence.outcome,reason:evidence.reason};
    }
  }
  async debugInput(source:string,down:boolean,generation:number|undefined,physical=false){
    physical=physical&&source.startsWith("BUTTON_");
    if(!this.debugging)return this.snapshot;
    if(physical&&generation!==undefined&&generation!==this.inputGeneration(source))return this.snapshot;
    if(down){
      if(!this.debugInputReady)return this.snapshot;
      this.debugPressed={source,generation,physical};
      return this.debug(physical?{command:'button_edge',logical_source:source,edge:'down',focus_generation:generation??this.snapshot?.button_input?.focus_generation}:{command:'input',logical_source:source,event_kind:'press',...(generation===undefined?{}:{focus_generation:generation})});
    }
    if(this.debugPressed?.source!==source){
      if(this.pausedHeld.has(source)){const release={source,generation:this.pausedHeld.get(source),physical:physical||source.startsWith("BUTTON_")};this.pausedHeld.delete(source);if(this.pauseNextArmed)return this.releaseWhileArmed(release);this.pausedReleases.push(release);}
      return this.snapshot;
    }
    const admitted=this.debugPressed;
    this.debugPressed=null;
    if(this.pauseNextArmed)return this.releaseWhileArmed(admitted);
    // Retain only the release belonging to the admitted press. It does not
    // execute until the next deliberate Step/Play; new presses are blocked.
    this.debugRelease=admitted;
    return this.snapshot;
  }
  private async releaseWhileArmed(release:{source:string;generation:number|undefined;physical?:boolean}){
    if(release.generation!==(release.physical?this.inputGeneration(release.source):this.snapshot?.scope_input?.generation))return this.snapshot;
    return this.debug(release.physical?{command:'button_edge',logical_source:release.source,edge:'up',focus_generation:release.generation??this.snapshot?.button_input?.focus_generation}:{command:'input',logical_source:release.source,event_kind:'release',...(release.generation===undefined?{}:{focus_generation:release.generation})});
  }
  cancelDebugInput(){this.stickFocus=undefined;this.debugPressed=null;this.debugRelease=null;this.pausedHeld.clear();this.pausedReleases=[];this.held.clear();}
  async stepDebug(mode:DebugMode){
    this.pauseNextArmed=false;
    if(!this.snapshot?.debugger)return this.snapshot;
    if(this.snapshot.debugger.next)return this.debug(mode==='run'?{command:'continue'}:{command:'step',mode});
    const release=this.debugRelease??this.pausedReleases.shift();this.debugRelease=null;
    if(release&&release.generation===(release.physical?this.inputGeneration(release.source):this.snapshot.scope_input?.generation)){
      await this.debug(release.physical?{command:'button_edge',logical_source:release.source,edge:'up',focus_generation:release.generation??this.snapshot?.button_input?.focus_generation}:{command:'input',logical_source:release.source,event_kind:'release',...(release.generation===undefined?{}:{focus_generation:release.generation})});
      if(mode==='run'&&this.snapshot?.debugger?.next)return this.debug({command:'continue'});
    }
    return this.snapshot;
  }
  get debugWaiting(){return this.pauseNextArmed&&this.debugging&&!!this.snapshot?.debugger?.startup_complete&&!this.snapshot.debugger.next&&!this.debugReleasePending;}
  /** Admit only elapsed waiting time. Inspection at a checkpoint never ticks. */
  async advanceDebugWait(elapsed:number){
    if(!this.debugWaiting)return this.snapshot;
    await this.debug({command:'advance',elapsed_ms:Math.min(600000,Math.max(0,Math.round(elapsed)))});
    if(this.snapshot?.debugger?.next?.kind==='time'&&this.snapshot.debugger.reason!=='breakpoint')
      await this.debug({command:'step',mode:'logic'});
    return this.snapshot;
  }
  /** Attach inspection to the current live preview without reset or suspension. */
  async pauseForDebug(){
    this.pauseNextArmed=false;
    if(!this.snapshot)return this.snapshot;
    if(!this.debugging){
      const generation=this.snapshot.scope_input?.generation;
      this.pausedHeld=new Map([...this.held].map(source=>[source,this.inputGeneration(source)]));
      await this.raw('project.preview_debug',{command:'start',mode:'logic'});
      await this.settleDebug();
    }
    this.paused=true;
    return this.snapshot;
  }
  async pauseNext(){
    await this.pauseForDebug();
    this.pauseNextArmed=!!this.snapshot?.debugger&&!this.snapshot.debugger.next&&!this.debugReleasePending;
    return this.snapshot;
  }
  /** Clock edits use the public idle-preview operation, never a pending iterator. */
  get clockInputPending(){return this.debugReleasePending||!!this.held.size||!!this.debugPressed||!!this.pausedHeld.size;}
  async setLocalTime(localTime:string|null){
    if(!this.snapshot)throw Error('Start the preview before setting its clock.');
    if((!this.paused&&!this.debugging)||this.pauseNextArmed)throw Error('Pause before setting the clock.');
    if(this.snapshot.debugger?.next||this.clockInputPending)
      throw Error('Finish the pending response and release emulator inputs before setting the clock.');
    const cursor=this.snapshot.debugger;
    if(cursor){await this.raw('project.preview_debug',{command:'stop',debug_revision:cursor.debug_revision});delete this.snapshot!.debugger;}
    try{await this.raw('project.preview_set_local_time',{local_time:localTime});}
    finally{
      if(cursor){await this.raw('project.preview_debug',{command:'start',mode:cursor.mode});if(cursor.breakpoints.length)await this.debug({command:'breakpoints',breakpoints:cursor.breakpoints});}
      this.paused=true;
    }
    return this.snapshot;
  }
  /** Finish the paused response, then return its live state to normal playback. */
  async play(){
    this.pauseNextArmed=false;
    if(!this.debugging)return this.paused?this.resume():this.snapshot;
    const generation=this.audioGeneration;
    if(this.snapshot!.debugger!.next)await this.debug({command:'continue'});
    if(this.snapshot?.debugger?.next)return this.snapshot; // A later breakpoint.
    while(this.debugReleasePending){
      await this.stepDebug('run');
      if(this.snapshot?.debugger?.next)return this.snapshot;
    }
    await this.raw('project.preview_debug',{command:'stop',debug_revision:this.snapshot!.debugger!.debug_revision});
    delete this.snapshot!.debugger;
    this.debugPressed=null;this.debugRelease=null;this.pausedHeld.clear();this.pausedReleases=[];
    this.clearDebugAuditions();this.paused=false;
    this.audioEnabled=generation===this.audioGeneration;
    return this.settle();
  }
  async debugHost(operation:string){
    const snapshot=this.snapshot;
    if(!snapshot?.debugger || snapshot.debugger.next)throw Error('Finish or abort the pending operation first.');
    const scope=snapshot.scope_input;
    let params:Record<string,unknown>={};
    if(operation==='audio_stop_complete'){
      const pending=snapshot.scope_audio?.pending_stop;
      if(!pending)throw Error('No audio stop is waiting.');
      await this.stopAudio(pending.scopes);
      params={audio_token:pending.token,success:true};
    }else if(operation==='input_snapshot'||operation==='menu_finish'){
      if(!scope)throw Error('No scoped input owner.');
      params={focus_generation:scope.generation,held_sources:[...this.held]};
      if(operation==='menu_finish')params.menu_token=snapshot.scope_menu?.pending?.token;
    }
    return this.debug({command:'host',host_operation:operation,params});
  }
  private playSound(command:SoundEvent,scope:string){
      if(!this.audioEnabled){diagnostics.count('audio.blockedAfterSilence');return;}
      const buffer = this.buffers.get(command.cue_id);
      if (!buffer) throw Error(`Sound ${command.cue_id} was not prepared.`);
      const source = this.audio!.createBufferSource(),
        gain = this.audio!.createGain();
      source.buffer = buffer;
      gain.gain.value = command.volume / 255;
      source.connect(gain).connect(this.audio!.destination);
      const ended = new Promise<void>((resolve) => {
        source.onended = () => {
          if(this.voices.delete(source))diagnostics.adjustGauge('audio.liveVoices',-1);
          source.disconnect();
          gain.disconnect();
          resolve();
        };
      });
      this.voices.set(source, { scope, ended });diagnostics.adjustGauge('audio.liveVoices',1);
      source.start();
      diagnostics.count(scope==='debug-audition'?'audio.debugAuditions':'audio.committedSounds');
  }
  async start(document: DocumentResult, sceneId: string, debugMode?:DebugMode) {
    this.debugDocument=document;
    await this.stop();
    if(!document.document)throw new PublicError('PREVIEW_NOT_READY','Finish the reported execution requirements before Run',{issues:document.execution_issues??[],project_revision:document.project_revision});
    this.isolatedPreview=await prepareScenePreview(this.runtime,document,sceneId);
    document=this.isolatedPreview?.document??document;
    try {
    // Public execution diagnostics already describe why this source cannot Run.
    // Surface them before cue compilation can disguise a logic error as audio.
    const conditionIssues=conditionPreviewIssues(document);
    if(conditionIssues.length)throw new PublicError('PREVIEW_NOT_READY',conditionIssues[0].message,{issues:conditionIssues,project_revision:document.project_revision});
    if(document.execution_issues?.length)throw new PublicError('PREVIEW_NOT_READY','Finish the reported execution requirements before Run',{issues:document.execution_issues,project_revision:document.project_revision});
    const audioGeneration=this.audioGeneration;
    if(debugMode){
      const hello=await this.previewRuntime.rpc('service.hello');
      if(hello.preview_debugging?.operation!=='project.preview_debug'||!hello.preview_debugging?.modes?.includes(debugMode))throw Error('This backend does not support logic debugging.');
    }
    this.clearBuffers();
    this.sequence = 0;
    this.legacyAudioRevision = -1;
    this.clearDebugAuditions();
    this.debugCueVolumes=new Map((document.document.audio_cues??[]).map(cue=>[cue.cue_id,cue.volume]));
    for (const cue of document.document.audio_cues ?? []) {
      let r;
      try { r = await this.previewRuntime.rpc("project.audio_audition", {
        project_revision: document.project_revision,
        cue_id: cue.cue_id,
        scope_host: { version: 1 },
      }); } catch(error) {
        // Unused cues are intentionally absent from the compiled package.
        if(error instanceof PublicError && error.code === "AUDIO_CUE_NOT_FOUND")continue;
        throw error;
      }
      const buffer=await this.audio!.decodeAudioData(fromBase64(r.audio.wav_base64).buffer);
      this.buffers.set(cue.cue_id,buffer);const bytes=buffer.length*buffer.numberOfChannels*4;
      this.bufferBytes+=bytes;diagnostics.adjustGauge('audio.cachedBufferBytes',bytes);
    }
    this.snapshot = await this.previewRuntime.rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: sceneId,
      scope_host: { version: 1 },
      ...(debugMode?{debug_mode:debugMode}:{}),
    });
    if(this.debugDocument&&this.snapshot)this.snapshot=adaptMovementDebug(this.debugDocument,this.snapshot);
    this.operationSequence++;
    this.audioEnabled = audioGeneration===this.audioGeneration;
    return await this.settle();
    }catch(error){this.silence();this.clearBuffers();this.closeIsolatedPreview();this.snapshot=null;throw error;}
  }
  async applyVisualEdit(operation:string,params:Record<string,unknown>,trace:TraceMeta={},deferDebuggerStop=false):Promise<DocumentResult> {
    // Visual edits stop pending debugging upfront; asset edits may ask the
    // runtime first and honor PREVIEW_DEBUG_EDIT_REQUIRES_STOP if returned.
    if(this.debugging&&!deferDebuggerStop)await this.stop();
    const isolated=!!this.isolatedPreview;
    if(isolated)await this.stop();
    let result:DocumentResult;
    try { result=await this.runtime.rpc<DocumentResult>(operation,params,trace); }
    catch(error){
      if(!(error instanceof PublicError))throw error;
      if(deferDebuggerStop&&error.code==='PREVIEW_DEBUG_EDIT_REQUIRES_STOP')await this.stop();
      else if(error.code==='PREVIEW_AUDIO_STOP_REQUIRED')await this.pause();
      else throw error;
      // Rejected edits have no source/history effects. Retry only after the
      // runtime's required debugger/audio lifecycle has completed.
      result=await this.runtime.rpc<DocumentResult>(operation,params,trace);
    }
    if(isolated)result={...result,preview_update:'restart_required',preview_update_reason:'execution_change'};
    if(result.preview_update==='restart_required'){
      await this.stopAudio();this.clearBuffers();this.snapshot=null;this.paused=false;this.held.clear();
    } else if(this.snapshot)this.acceptEdit(result);
    return result;
  }
  acceptEdit(document: DocumentResult) {
    this.debugDocument=document;
    if (!this.snapshot) return;
    if(document.preview_update === "visual_updated" && document.preview_snapshot){this.snapshot=document.preview_snapshot;return;}
    if (document.preview_update !== "preserved")
      throw Error("Preview requires restarting after this edit.");
    this.snapshot = {
      ...this.snapshot,
      project_revision: document.project_revision,
      preview_revision: document.preview_revision,
    };
  }
  async pause() {
    if(this.debugging)return this.snapshot;
    if (!this.snapshot || this.paused) return this.snapshot;
    this.silence();
    await this.raw("project.preview_suspend");
    await this.settle(true);
    await this.stopAudio();
    this.held.clear();
    this.paused = true;
    return this.snapshot;
  }
  async resume() {
    if(this.debugging)throw Error('Use Play to resume the paused debugger.');
    if (!this.snapshot || !this.paused) return this.snapshot;
    const audioGeneration=this.audioGeneration;
    const scope = this.snapshot.scope_input;
    await this.raw(
      "project.preview_resume",
      scope
        ? { focus_generation: scope.generation, held_sources: [...this.held] }
        : {},
    );
    this.paused = false;
    this.audioEnabled = audioGeneration===this.audioGeneration;
    return this.settle();
  }
  private inputGeneration(source:string){return this.snapshot?.scope_input?.generation??(source.startsWith("BUTTON_")?this.snapshot?.button_input?.focus_generation:this.snapshot?.joystick_input?.focus_generation);}
  capture(source: string, down: boolean) {
    if (down) this.held.add(source);
    else this.held.delete(source);
    return this.inputGeneration(source);
  }
  async synchronizeInputs() {
    if(this.debugging)return this.snapshot;
    if (!this.snapshot || this.paused) return this.snapshot;
    this.stickFocus=undefined;
    return this.settle();
  }
  async input(source: string, down: boolean, generation: number | undefined,trace:TraceMeta={}) {
    if(this.debugging)return this.snapshot;
    if (!this.snapshot || this.paused) return this.snapshot;
    if (generation !== undefined && generation !== this.inputGeneration(source))
      return this.settle(false,trace);
    await this.raw(source.startsWith("BUTTON_")?"project.preview_button_edge":"project.preview_input", {
      logical_source: source,
      ...(source.startsWith("BUTTON_")?{edge:down?"down":"up",focus_generation:generation??this.snapshot.button_input?.focus_generation}:{event_kind:down?"press":"release"}),
      ...(generation === undefined ? {} : { focus_generation: generation }),
    },trace);
    return this.settle(false,trace);
  }
  private async syncNeutralStick(){
    const stick=this.snapshot?.joystick_input,cursor=this.snapshot?.debugger;
    if(stick?.profile!=='neutral_gesture_v1'||cursor?.next||this.stickFocus===stick.focus_generation||[...this.held].some(s=>s.startsWith('JOY_')))return;
    this.stickFocus=stick.focus_generation;
    const sample=joystickSample(null,++this.stickSequence,stick.focus_generation);
    if(cursor){
      await this.raw('project.preview_debug',{command:'joystick_sample',...sample,debug_revision:cursor.debug_revision});
      await this.settleDebug();
      if(this.snapshot?.debugger&&!this.snapshot.debugger.next)this.snapshot.debugger={...this.snapshot.debugger,executed:cursor.executed,transaction:cursor.transaction,outcome:cursor.outcome,reason:cursor.reason};
    }else await this.raw('project.preview_joystick_sample',sample);
  }
  captureStick(source:string|null){for(const held of [...this.held])if(held.startsWith('JOY_'))this.held.delete(held);if(source)this.held.add(source);return this.snapshot?.joystick_input?.focus_generation;}
  async sampleStick(source:string|null,generation:number|undefined){
    if(!this.snapshot||generation===undefined||generation!==this.snapshot.joystick_input?.focus_generation)return this.snapshot;
    const sample=joystickSample(source,++this.stickSequence,generation);this.stickFocus=generation;
    if(this.debugging){if(this.snapshot.debugger?.next){if(source===null)this.stickFocus=undefined;return this.snapshot;}return this.debug({command:'joystick_sample',...sample});}
    if(this.paused)return this.snapshot;
    await this.raw('project.preview_joystick_sample',sample);return this.settle();
  }
  async advance(elapsed: number,trace:TraceMeta={}) {
    if(this.debugging)return this.snapshot;
    if (this.paused) return this.snapshot;
    await this.raw("project.preview_advance", {
      elapsed_ms: Math.min(600000, Math.max(0, Math.round(elapsed))),
    },trace);
    return this.settle(false,trace);
  }
  async stop() {
    this.silence();
    await this.stopAudio();
    // Retain the cursor if the OS refuses Stop; otherwise the UI would lose the
    // only handle that can release execution ownership.
    if(this.debugging){
      const cursor=this.snapshot!.debugger!;
      await this.raw('project.preview_debug',{command:'stop',debug_revision:cursor.debug_revision});
      if(this.snapshot)delete this.snapshot.debugger;
      if(!cursor.startup_complete)this.snapshot=null;
    }
    try {
      if (this.snapshot && !this.paused) {
        await this.raw("project.preview_suspend");
        await this.settle(true);
      }
    } finally {
      try {
        await this.stopAudio();
      } finally {
        this.clearBuffers();
        this.snapshot = null;
        this.paused = false;
        this.held.clear();this.stickFocus=undefined;
        this.debugPressed=null;this.debugRelease=null;this.pausedHeld.clear();this.pausedReleases=[];
        this.clearDebugAuditions();this.debugCueVolumes.clear();
        this.closeIsolatedPreview();
      }
    }
  }
}

export function visualRestartReason(reason?:string|null):string {
 const reasons:Record<string,string>={
  world_object:'This object belongs to the map.',menu_object:'This object belongs to a menu.',
  inversion_writer:"Game logic controls this object's inversion.",runtime_override:'Gameplay currently overrides this property.',
  state_override:'The active State overrides this property.',pending_modal:'A menu transition is pending.',
  execution_change:'This edit changes running game content.'
 };
 return `${reasons[reason??'']??'This edit cannot be applied to the running game.'} Edit kept. Run to restart.`;
}
