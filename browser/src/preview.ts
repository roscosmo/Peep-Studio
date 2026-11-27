import { BrowserRuntime, PublicError, fromBase64 } from "./runtime";
import type { DocumentResult } from "./model";
import {diagnostics,type TraceMeta} from './diagnostics';
type SoundEvent={cue_id:string;volume:number};
export type Preview = {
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
  snapshot: Preview | null = null;
  paused = false;
  held = new Set<string>();
  private audio: AudioContext | null = null;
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
  constructor(private runtime: BrowserRuntime) {}
  unlock() {
    this.audio ??= new AudioContext();
    return this.audio.resume();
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
  private async raw(operation: string, params: Record<string, unknown> = {}) {
    if (!this.snapshot)
      throw Error("Run the project before sending preview input.");
    this.snapshot = await this.runtime.rpc<Preview>(operation, {
      project_revision: this.snapshot.project_revision,
      preview_revision: this.snapshot.preview_revision,
      ...params,
    });
    this.operationSequence++;
    return this.snapshot;
  }
  private async settle(suspended = false) {
    if (!this.snapshot?.scope_input) {
      if(this.snapshot&&!suspended&&this.operationSequence!==this.legacyAudioRevision){
        this.legacyAudioRevision=this.operationSequence;
        for(const event of [...(this.snapshot.entry_events??[]),...(this.snapshot.input?.audio_events??[])])this.playSound(event,"scene");
      }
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
        });
      }
      if (!success) throw Error("Audio stop failed.");
    }
    if (suspended) return this.snapshot;
    await this.raw("project.preview_input_snapshot", {
      focus_generation: this.snapshot.scope_input!.generation,
      held_sources: [...this.held],
    });
    const menu = this.snapshot!.scope_menu?.pending;
    if (menu)
      await this.raw("project.preview_menu_finish", {
        menu_token: menu.token,
        focus_generation: this.snapshot!.scope_input!.generation,
        held_sources: [...this.held],
      });
    const taken = await this.raw("project.preview_audio_take");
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
    return this.snapshot;
  }
  private playSound(command:SoundEvent,scope:string){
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
  }
  async start(document: DocumentResult, sceneId: string) {
    await this.stop();
    this.clearBuffers();
    this.sequence = 0;
    this.legacyAudioRevision = -1;
    for (const cue of document.document.audio_cues ?? []) {
      let r;
      try { r = await this.runtime.rpc("project.audio_audition", {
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
    this.snapshot = await this.runtime.rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: sceneId,
      scope_host: { version: 1 },
    });
    this.operationSequence++;
    return this.settle();
  }
  async applyVisualEdit(operation:string,params:Record<string,unknown>,trace:TraceMeta={}):Promise<DocumentResult> {
    let result:DocumentResult;
    try { result=await this.runtime.rpc<DocumentResult>(operation,params,trace); }
    catch(error){
      if(!(error instanceof PublicError)||error.code!=='PREVIEW_AUDIO_STOP_REQUIRED')throw error;
      // Rejected edits have no source/history effects. Acknowledge actual audio
      // completion before the one contract-directed retry.
      await this.pause();
      result=await this.runtime.rpc<DocumentResult>(operation,params,trace);
    }
    if(result.preview_update==='restart_required'){
      await this.stopAudio();this.clearBuffers();this.snapshot=null;this.paused=false;this.held.clear();
    } else if(this.snapshot)this.acceptEdit(result);
    return result;
  }
  acceptEdit(document: DocumentResult) {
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
    if (!this.snapshot || this.paused) return this.snapshot;
    await this.raw("project.preview_suspend");
    await this.settle(true);
    await this.stopAudio();
    this.held.clear();
    this.paused = true;
    return this.snapshot;
  }
  async resume() {
    if (!this.snapshot || !this.paused) return this.snapshot;
    const scope = this.snapshot.scope_input;
    await this.raw(
      "project.preview_resume",
      scope
        ? { focus_generation: scope.generation, held_sources: [...this.held] }
        : {},
    );
    this.paused = false;
    return this.settle();
  }
  capture(source: string, down: boolean) {
    if (down) this.held.add(source);
    else this.held.delete(source);
    return this.snapshot?.scope_input?.generation;
  }
  async synchronizeInputs() {
    if (!this.snapshot || this.paused) return this.snapshot;
    return this.settle();
  }
  async input(source: string, down: boolean, generation: number | undefined) {
    if (!this.snapshot || this.paused) return this.snapshot;
    if (generation !== this.snapshot.scope_input?.generation)
      return this.settle();
    await this.raw("project.preview_input", {
      logical_source: source,
      event_kind: down ? "press" : "release",
      ...(generation === undefined ? {} : { focus_generation: generation }),
    });
    return this.settle();
  }
  async advance(elapsed: number) {
    if (this.paused) return this.snapshot;
    await this.raw("project.preview_advance", {
      elapsed_ms: Math.min(600000, Math.max(0, Math.round(elapsed))),
    });
    return this.settle();
  }
  async stop() {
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
        this.held.clear();
      }
    }
  }
}

export function visualRestartReason(reason?:string|null):string {
 const reasons:Record<string,string>={
  world_object:'This object belongs to the map.',menu_object:'This object belongs to a menu.',
  inversion_writer:'Game logic controls this object’s inversion.',runtime_override:'Gameplay currently overrides this property.',
  state_override:'The active State overrides this property.',pending_modal:'A menu transition is pending.',
  execution_change:'This edit changes running game content.'
 };
 return `${reasons[reason??'']??'This edit cannot be applied to the running game.'} Edit kept. Run to restart.`;
}
